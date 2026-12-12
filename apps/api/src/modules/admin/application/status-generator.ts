import { HttpException } from '@nestjs/common';
import type { LlmProvider } from '@newstart/ai';
import { statusItemSchema, type AdminStatusGenerate } from '@newstart/shared';
import { z } from 'zod';
import { statusHash, type StatusItemRow } from '../../../seed/statuses.js';
import type { AdminStatusesStore } from './admin-statuses.js';

const KIND_HELP = {
  WORD: 'un mot utile, avec une phrase d’exemple',
  EXPRESSION: 'une expression courante, avec une phrase d’exemple',
  GRAMMAR: 'une petite règle de grammaire, avec un exemple',
  PRONUNCIATION: 'un conseil de prononciation, avec un exemple',
  TIP: 'un conseil pour progresser en anglais',
} as const;

const draftsSchema = z.object({ items: z.array(z.unknown()) });
const verdictSchema = z.object({ ok: z.array(z.number().int()) });

const failed = (status: number, message: string) =>
  new HttpException({ code: 'AI_UNAVAILABLE', message }, status);

/** Écrit des brouillons de statuts avec l'IA, puis les fait contrôler par une seconde requête. */
export class StatusGenerator {
  constructor(
    private readonly llm: LlmProvider,
    private readonly store: AdminStatusesStore,
  ) {}

  async generate(
    adminId: string,
    { kind, topicSlug, level, count }: AdminStatusGenerate,
  ): Promise<{ asked: number; kept: number; added: number }> {
    const topic = topicSlug ? `sur le thème « ${topicSlug} »` : 'de la vie courante';
    const written = await this.ask(
      'Tu écris des statuts courts pour une appli qui apprend l’anglais à des francophones. ' +
        'Réponds en JSON : {"items":[{"headline":"titre court en français","bodyEn":"texte en anglais","bodyFr":"traduction française"}]}. ' +
        'Titre : 80 caractères au plus ; textes : 280 au plus. Anglais naturel, jamais de contenu sexuel.',
      `Écris ${count} statuts de type « ${kind} » (${KIND_HELP[kind]}), ${topic}, pour le niveau ${level} du CECRL.`,
      draftsSchema,
    );
    const rows = written.items.flatMap((raw): StatusItemRow[] => {
      const parsed = statusItemSchema.safeParse({
        ...(typeof raw === 'object' ? raw : {}),
        kind,
        topicSlug,
        agentSlug: null,
        level,
      });
      return parsed.success ? [{ ...parsed.data, hash: statusHash(parsed.data) }] : [];
    });
    const kept = rows.length === 0 ? [] : await this.review(rows, level);
    const added = kept.length === 0 ? 0 : await this.store.addDrafts(kept);
    await this.store.log(
      adminId,
      'generate',
      `${added} brouillons ajoutés (${kind}, ${topicSlug ?? 'général'}, ${level}) sur ${count} demandés`,
    );
    return { asked: count, kept: kept.length, added };
  }

  /** Seconde requête : ne garde que les textes dont l'anglais est correct et le niveau adapté. */
  private async review(rows: StatusItemRow[], level: string): Promise<StatusItemRow[]> {
    const list = rows.map((r, i) => `${i}. ${r.bodyEn} = ${r.bodyFr}`).join('\n');
    const { ok } = await this.ask(
      'Tu relis des statuts pour apprenants francophones. Réponds en JSON : {"ok":[numéros à garder]}. ' +
        'Garde seulement ceux dont l’anglais est correct et naturel, la traduction fidèle, et le niveau adapté.',
      `Niveau visé : ${level}.\n${list}`,
      verdictSchema,
    );
    const keep = new Set(ok);
    return rows.filter((_, i) => keep.has(i));
  }

  private async ask<T>(system: string, user: string, schema: z.ZodType<T>): Promise<T> {
    let text: string;
    try {
      const res = await this.llm.complete({
        system,
        messages: [{ role: 'user', content: user }],
        json: true,
        maxTokens: 4000,
      });
      // L'adaptateur factice ne doit jamais remplir la banque.
      if (res.fake) throw failed(503, 'Aucun fournisseur IA n’est configuré.');
      text = res.text;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw failed(502, 'Le fournisseur IA ne répond pas. Réessaie dans un instant.');
    }
    try {
      return schema.parse(JSON.parse(text));
    } catch {
      throw failed(502, 'La réponse de l’IA est illisible. Réessaie.');
    }
  }
}
