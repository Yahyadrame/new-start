/**
 * Compte les appels d'une personne sur la journée (UTC).
 * ponytail: en mémoire, repart de zéro au redémarrage ; à persister si l'API passe à plusieurs instances.
 */
export class DailyCounter {
  private day = '';
  private readonly used = new Map<string, number>();

  constructor(
    private readonly limit: number,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Réserve un appel ; faux quand la limite du jour est atteinte. */
  take(userId: string): boolean {
    const today = this.now().toISOString().slice(0, 10);
    if (today !== this.day) {
      this.day = today;
      this.used.clear();
    }
    const used = this.used.get(userId) ?? 0;
    if (used >= this.limit) return false;
    this.used.set(userId, used + 1);
    return true;
  }
}
