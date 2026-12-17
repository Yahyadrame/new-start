/** Une offre d'abonnement avec tous ses prix, telle que l'équipe la lit. */
export type AdminPlan = {
  code: string;
  nameFr: string;
  periodDays: number;
  renews: boolean;
  /** Un prix par devise, en unité mineure (1 FCFA, ou 1 centime de dollar). */
  prices: { currency: string; amountMinor: number }[];
};
