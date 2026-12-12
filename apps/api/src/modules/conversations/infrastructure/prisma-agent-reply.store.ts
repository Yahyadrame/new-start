import { Inject, Injectable } from '@nestjs/common';
import type { AgentReply } from '@newstart/ai';
import { ContactVariant, stickerText } from '@newstart/shared';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import {
  FAILURE_TEXT,
  HISTORY_SIZE,
  type AgentReplyStore,
  type ContextOptions,
  type ReplyContext,
  type ReplyOptions,
} from '../application/agent-reply.js';
import { applyVariant } from '../application/agent-variant.js';

/** Une valeur inconnue en base (ancienne ou abîmée) est ignorée plutôt que passée au prompt. */
const parseVariant = (row: { tone: string | null; difficulty: string | null } | null) => {
  const parsed = ContactVariant.safeParse({
    ...(row?.tone && { tone: row.tone }),
    ...(row?.difficulty && { difficulty: row.difficulty }),
  });
  return parsed.success ? parsed.data : null;
};

/** Ce que le contact lit d'un message : les marques sont expliquées dans le prompt `agent.v1`. */
const promptText = (row: {
  text: string;
  sticker?: string | null;
  kind?: string;
  mediaDescription?: string | null;
}) => {
  if (row.kind === 'IMAGE') return `[photo] ${row.mediaDescription ?? ''}`.trim();
  if (row.kind === 'AUDIO') return `[voice message] ${row.text}`.trim();
  return row.sticker ? `[sticker] ${row.text}` : row.text;
};

/** Sans cette ligne, le contact ne saurait pas à quel statut la personne répond. */
const statusContext = (row: { statusPost?: { item: { bodyEn: string } } | null }) =>
  row.statusPost ? `[reply to your status: "${row.statusPost.item.bodyEn}"] ` : '';

/** Thème dont les contacts enseignent les règles (NS-408). */
const TEACHER_TOPIC = 'english';

@Injectable()
export class PrismaAgentReplyStore implements AgentReplyStore {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async context(
    conversationId: string,
    messageId: string,
    { withLaterReplies = false }: ContextOptions = {},
  ): Promise<ReplyContext | null> {
    const message = await this.db.message.findFirst({
      // Un message supprimé avant son tour ne reçoit pas de réponse.
      where: { id: messageId, conversationId, author: 'USER', correction: null, deletedAt: null },
      select: {
        createdAt: true,
        conversation: {
          select: {
            userId: true,
            agentId: true,
            agent: {
              select: {
                name: true,
                persona: true,
                style: true,
                accent: true,
                topic: { select: { slug: true } },
              },
            },
            user: { select: { firstName: true, level: true, goal: true, interests: true } },
          },
        },
      },
    });
    if (!message) return null;
    const rows = await this.db.message.findMany({
      where: {
        conversationId,
        deletedAt: null,
        OR: [
          { author: { in: ['USER', 'AGENT'] }, createdAt: { lte: message.createdAt } },
          ...(withLaterReplies
            ? [{ author: 'AGENT' as const, createdAt: { gt: message.createdAt } }]
            : []),
        ],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: HISTORY_SIZE,
      select: {
        id: true,
        author: true,
        text: true,
        sticker: true,
        kind: true,
        mediaDescription: true,
        statusPost: { select: { item: { select: { bodyEn: true } } } },
      },
    });
    rows.reverse();
    // Les réponses arrivées depuis passent avant le message auquel on répond.
    const target = rows.findIndex((row) => row.id === messageId);
    if (target >= 0) rows.push(...rows.splice(target, 1));
    // Les stickers du contact ne sont pas rejoués : le modèle imiterait la marque « [sticker] ».
    const history = rows.flatMap((row) =>
      row.author === 'SYSTEM' || (row.author === 'AGENT' && row.sticker)
        ? []
        : [{ author: row.author, text: `${statusContext(row)}${promptText(row)}` }],
    );
    const stickerReceived = Boolean(rows.at(-1)?.sticker);
    const photoReceived = rows.at(-1)?.kind === 'IMAGE';
    const { user, userId, agentId } = message.conversation;
    const { topic, ...agent } = message.conversation.agent;
    const variant = await this.db.contactVariant.findUnique({
      where: { userId_agentId: { userId, agentId } },
      select: { tone: true, difficulty: true },
    });
    return applyVariant(
      {
        agent,
        learner: user,
        history,
        ...(stickerReceived && { stickerReceived }),
        ...(photoReceived && { photoReceived }),
        ...(topic?.slug === TEACHER_TOPIC && { teaching: true }),
      },
      parseVariant(variant),
    );
  }

  async saveReply(
    conversationId: string,
    messageId: string,
    { reply, fix, sticker }: AgentReply,
    { correctionOnly = false }: ReplyOptions = {},
  ) {
    const caption = sticker ? stickerText(sticker) : undefined;
    const extra = sticker && caption ? { sticker, text: caption } : undefined;
    // Deux dates explicites : le sticker doit s'afficher après le texte.
    const at = new Date();
    try {
      await this.db.$transaction([
        // `messageId` est unique : une seconde réponse au même message annule toute la transaction.
        this.db.correction.create({
          data: { messageId, better: fix?.better ?? null, whyFr: fix?.why ?? null },
        }),
        ...(correctionOnly
          ? []
          : [
              this.db.message.create({
                data: {
                  conversationId,
                  author: 'AGENT',
                  text: reply,
                  ...(extra && { createdAt: at }),
                },
              }),
              ...(extra
                ? [
                    this.db.message.create({
                      data: {
                        conversationId,
                        author: 'AGENT',
                        ...extra,
                        createdAt: new Date(at.getTime() + 1),
                      },
                    }),
                  ]
                : []),
              this.db.conversation.update({
                where: { id: conversationId },
                data: { lastMessageAt: new Date(), unreadCount: { increment: extra ? 2 : 1 } },
              }),
            ]),
      ]);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return;
      throw e;
    }
  }

  async clearCorrection(messageId: string) {
    await this.db.correction.deleteMany({ where: { messageId } });
  }

  async saveFailure(conversationId: string) {
    await this.db.$transaction([
      this.db.message.create({ data: { conversationId, author: 'SYSTEM', text: FAILURE_TEXT } }),
      this.db.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: new Date() },
      }),
    ]);
  }
}
