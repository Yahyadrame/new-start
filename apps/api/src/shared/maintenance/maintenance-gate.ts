type Req = { path: string };
type Res = { status(code: number): { json(body: unknown): unknown } };

/** Ces chemins restent ouverts : sondes, état public, connexion et console de l'équipe. */
const OPEN = ['/health', '/maintenance', '/auth', '/admin'];

/**
 * Pendant la maintenance, tout répond 503 sauf la console. Si l'état est illisible,
 * on laisse passer : une panne de base ne doit pas devenir une maintenance.
 */
export function maintenanceGate(isOn: () => Promise<boolean>) {
  return async (req: Req, res: Res, next: () => void) => {
    if (OPEN.some((p) => req.path === p || req.path.startsWith(`${p}/`))) return next();
    const on = await isOn().catch(() => false);
    if (!on) return next();
    res.status(503).json({
      code: 'MAINTENANCE',
      message: 'New Start fait une pause de maintenance. Reviens dans quelques minutes.',
    });
  };
}
