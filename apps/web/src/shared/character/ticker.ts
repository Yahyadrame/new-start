type Tick = (t: number, dt: number) => void;

const tickers = new Set<Tick>();
let last = 0;
let frameId: number | undefined;

function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  tickers.forEach((tick) => tick(now / 1000, dt));
  frameId = tickers.size > 0 ? requestAnimationFrame(frame) : undefined;
}

/** Une seule boucle d'images pour tous les personnages. Elle s'arrête quand plus personne n'écoute. */
export function addTicker(tick: Tick): () => void {
  tickers.add(tick);
  if (frameId === undefined) {
    last = performance.now();
    frameId = requestAnimationFrame(frame);
  }
  return () => {
    tickers.delete(tick);
  };
}
