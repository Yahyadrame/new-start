import { Inject, Injectable } from '@nestjs/common';
import type { ConversationItem, SendMessage } from '@newstart/shared';
import type { MessageCursor } from '../application/message-cursor.js';
import { streakUpdate } from '../../../shared/progress/streak.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import {
  mediaKindOf,
  type ConversationsStore,
  type MessageRow,
  type SearchRow,
} from '../application/conversations.js';
import { findByClientId, messageSelect, recordMessage } from './record-message.js';

const select = {
  id: true,
  lastMessageAt: true,
  unreadCount: true,
  agent: {
    select: {
      slug: true,
      name: true,
      initials: true,
      roleFr: true,
      category: true,
      topic: { select: { slug: true } },
      accent: true,
      bioFr: true,
      interests: true,
      level: true,
    },
  },
  messages: {
    where: { deletedAt: null },
    select: { author: true, text: true, kind: true },
    orderBy: { createdAt: 'desc' },
    take: 1,
  },
} as const;

type Row = Omit<ConversationItem, 'agent' | 'lastMessage' | 'lastMessageAt'> & {
  agent: Omit<ConversationItem['agent'], 'topic'> & { topic: { slug: string } | null };
  lastMessageAt: Date;
  messages: {
    author: 'USER' | 'AGENT' | 'SYSTEM';
    text: string;
    kind: 'TEXT' | 'AUDIO' | 'IMAGE';
  }[];
};

const toItem = ({ messages: [last], lastMessageAt, agent, ...row }: Row): ConversationItem => ({
  ...row,
  agent: { ...agent, topic: agent.topic?.slug ?? null },
  lastMessage: last ? { author: last.author, text: last.text, ...mediaKindOf(last.kind) } : null,
  lastMessageAt: lastMessageAt.toISOString(),
});

@Injectable()
export class PrismaConversationsStore implements ConversationsStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async list(userId: string): Promise<ConversationItem[]> {
    const rows = await this.db.conversation.findMany({
      where: { userId },
      orderBy: { lastMessageAt: 'desc' },
      select,
    });
    return rows.map(toItem);
  }

  async search(userId: string, like: string, limit: number): Promise<SearchRow[]> {
    const rows = await this.db.$queryRaw<
      {
        id: string;
        conversationId: string;
        author: 'USER' | 'AGENT';
        text: string;
        createdAt: Date;
        slug: string;
        name: string;
        initials: string;
      }[]
    >`SELECT m."id", m."conversationId", m."author"::text AS "author", m."text", m."createdAt",
             a."slug", a."name", a."initials"
        FROM "Message" m
        JOIN "Conversation" c ON c."id" = m."conversationId"
        JOIN "Agent" a ON a."id" = c."agentId"
       WHERE c."userId" = ${userId}::uuid
         AND m."author" <> 'SYSTEM'
         AND m."text" ILIKE ${`%${like}%`}
       ORDER BY m."createdAt" DESC, m."id" DESC
       LIMIT ${limit}`;
    return rows.map((r) => ({
      messageId: r.id,
      conversationId: r.conversationId,
      author: r.author,
      text: r.text,
      createdAt: r.createdAt,
      agent: { slug: r.slug, name: r.name, initials: r.initials },
    }));
  }

  async birthYear(userId: string) {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      select: { birthYear: true },
    });
    return user?.birthYear;
  }

  async agentRule(slug: string) {
    const agent = await this.db.agent.findFirst({
      where: { slug, isActive: true },
      select: { topic: { select: { adultOnly: true } } },
    });
    return agent && { adultOnly: agent.topic?.adultOnly ?? false };
  }

  async open(userId: string, slug: string): Promise<ConversationItem> {
    const agent = await this.db.agent.findUniqueOrThrow({
      where: { slug },
      select: { id: true, firstMessage: true },
    });
    const row = await this.db.conversation.upsert({
      where: { userId_agentId: { userId, agentId: agent.id } },
      create: {
        userId,
        agentId: agent.id,
        unreadCount: 1,
        messages: { create: { author: 'AGENT', text: agent.firstMessage } },
      },
      update: {},
      select,
    });
    return toItem(row);
  }

  async messages(
    userId: string,
    conversationId: string,
    before: MessageCursor | null,
    limit: number,
  ): Promise<MessageRow[] | null> {
    const owned = await this.db.conversation.findFirst({
      where: { id: conversationId, userId },
      select: { id: true },
    });
    if (!owned) return null;
    return this.db.message.findMany({
      where: {
        conversationId,
        ...(before && {
          OR: [
            { createdAt: { lt: before.createdAt } },
            { createdAt: before.createdAt, id: { lt: before.id } },
          ],
        }),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
      select: messageSelect,
    });
  }

  async editMessage(userId: string, messageId: string, text: string) {
    const found = await this.db.message.findFirst({
      where: { id: messageId, author: 'USER', deletedAt: null, conversation: { userId } },
      select: { text: true, conversationId: true, kind: true },
    });
    if (!found) return null;
    if (found.kind !== 'TEXT') return { media: true as const };
    if (found.text === text) {
      const row = await this.db.message.findUniqueOrThrow({
        where: { id: messageId },
        select: messageSelect,
      });
      return { row, conversationId: found.conversationId, changed: false };
    }
    const [, row] = await this.db.$transaction([
      this.db.correction.deleteMany({ where: { messageId } }),
      this.db.message.update({
        where: { id: messageId },
        data: { text, editedAt: new Date() },
        select: messageSelect,
      }),
    ]);
    return { row, conversationId: found.conversationId, changed: true };
  }

  async setReaction(userId: string, messageId: string, emoji: string | null) {
    const found = await this.db.message.findFirst({
      where: { id: messageId, deletedAt: null, conversation: { userId } },
      select: { id: true },
    });
    if (!found) return null;
    return this.db.message.update({
      where: { id: messageId },
      data: { reaction: emoji },
      select: messageSelect,
    });
  }

  async deleteMessage(userId: string, messageId: string) {
    const found = await this.db.message.findFirst({
      where: { id: messageId, deletedAt: null, conversation: { userId } },
      select: { id: true, mediaKey: true, mediaProvider: true },
    });
    if (!found) return null;
    await this.db.$transaction([
      this.db.correction.deleteMany({ where: { messageId } }),
      this.db.message.update({
        where: { id: messageId },
        data: {
          text: '',
          translationFr: null,
          mediaPeaks: [],
          mediaDescription: null,
          deletedAt: new Date(),
        },
      }),
    ]);
    const { mediaKey: key, mediaProvider: provider } = found;
    if (!key || !provider) return { unusedFile: null };
    // La colonne reste remplie : l'effacement du compte reprend un fichier que le stockage aurait gardé.
    const others = await this.db.message.count({
      where: { mediaKey: key, deletedAt: null, conversation: { userId } },
    });
    return { unusedFile: others ? null : { key, provider } };
  }

  async markRead(userId: string, conversationId: string) {
    const owned = await this.db.conversation.findFirst({
      where: { id: conversationId, userId },
      select: { id: true },
    });
    if (!owned) return false;
    await this.db.$transaction([
      this.db.message.updateMany({
        where: { conversationId, author: { not: 'USER' }, readAt: null },
        data: { readAt: new Date() },
      }),
      this.db.conversation.update({ where: { id: conversationId }, data: { unreadCount: 0 } }),
    ]);
    return true;
  }

  async send(
    userId: string,
    conversationId: string,
    { clientId, text, replyToId, statusPostId, forwarded, sticker }: SendMessage,
    dailyLimit = Number.POSITIVE_INFINITY,
  ) {
    const owned = await this.db.conversation.findFirst({
      where: { id: conversationId, userId },
      select: { id: true, agentId: true },
    });
    if (!owned) return null;
    const known = await findByClientId(this.db, conversationId, clientId);
    if (known) return { row: known, created: false };
    // Un message cité d'une autre conversation (ou inconnu) est ignoré : la réponse part sans citation.
    const quoted = replyToId
      ? await this.db.message.findFirst({
          where: { id: replyToId, conversationId },
          select: { id: true },
        })
      : null;
    const status = statusPostId
      ? await this.db.statusPost.findFirst({
          where: { id: statusPostId, agentId: owned.agentId },
          select: { id: true },
        })
      : null;
    const streak = await streakUpdate(this.db, userId);
    if (streak.lastActiveDay) {
      const today = await this.db.dailyActivity.findUnique({
        where: { userId_day: { userId, day: streak.lastActiveDay } },
        select: { messagesSent: true },
      });
      // ponytail: lecture puis écriture, deux envois simultanés peuvent dépasser la limite de 1 ; un verrou si ça compte
      if ((today?.messagesSent ?? 0) >= dailyLimit) return { limited: true as const };
    }
    return recordMessage(
      this.db,
      userId,
      {
        conversationId,
        clientId,
        author: 'USER',
        text,
        replyToId: quoted?.id ?? null,
        ...(status && { statusPostId: status.id }),
        forwarded: forwarded === true,
        sticker: sticker ?? null,
      },
      streak,
      { messagesSent: 1 },
    );
  }
}
