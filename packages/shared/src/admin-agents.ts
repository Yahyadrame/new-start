import { z } from 'zod';

/** `PATCH /admin/agents/:slug` : active ou coupe un contact. */
export const adminAgentPatch = z.object({ isActive: z.boolean() });

export type AdminAgentItem = {
  slug: string;
  name: string;
  initials: string;
  category: string;
  level: string;
  isActive: boolean;
  isPremium: boolean;
  /** Conversations ouvertes avec ce contact. */
  conversations: number;
};

export type AdminTopicItem = { slug: string; nameFr: string; adultOnly: boolean; agents: number };

/** `GET /admin/agents` : les contacts, leur nombre de conversations, et les thèmes. */
export type AdminAgentsOverview = {
  agents: AdminAgentItem[];
  topics: AdminTopicItem[];
  /** Toutes les conversations, pour en tirer une part. */
  totalConversations: number;
};
