import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const localFont = vi.hoisted(() =>
  vi.fn((o: { src: string; variable: string }) => ({ variable: `class${o.variable}` })),
);
vi.mock('next/font/local', () => ({ default: localFont }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ replace: vi.fn() }),
}));
const { default: RootLayout, metadata, viewport } = await import('./layout');
// Les polices se déclarent au chargement du module : on garde les appels avant tout nettoyage de mocks.
const fontCalls = [...localFont.mock.calls];

describe('RootLayout', () => {
  it('déclare la page en français avec les polices, le script de thème et le contenu', () => {
    const html = renderToStaticMarkup(<RootLayout>contenu</RootLayout>);
    expect(html).toContain('lang="fr"');
    expect(html).toContain('class--font-inter class--font-space-grotesk');
    expect(fontCalls).toHaveLength(2);
    for (const [options] of fontCalls) expect(options.src).toMatch(/\.woff2$/);
    expect(html).toContain('ns-theme');
    expect(html).toContain('contenu');
    expect(metadata.title).toBe('new start');
  });

  it('laisse la page se redimensionner avec le clavier au lieu de passer dessous', () => {
    expect(viewport.interactiveWidget).toBe('resizes-content');
  });

  it('donne la couleur de la barre du navigateur pour chaque thème', () => {
    expect(viewport.themeColor).toEqual([
      { media: '(prefers-color-scheme: light)', color: '#F2F2F2' },
      { media: '(prefers-color-scheme: dark)', color: '#000000' },
    ]);
  });
});
