import { describe, expect, it, vi } from 'vitest';

const notFound = vi.fn(() => {
  throw new Error('404');
});
vi.mock('next/navigation', () => ({ notFound, useRouter: () => ({}) }));
const { default: Page } = await import('./page');

const params = (episodeId: string) => ({ params: Promise.resolve({ episodeId }) });

describe('/series/[episodeId]', () => {
  it('passe l’épisode demandé à l’écran', async () => {
    const page = await Page(params('s1e02'));
    expect(page.props.episode.id).toBe('s1e02');
  });

  it('répond 404 pour un épisode inconnu', async () => {
    await expect(Page(params('s9e99'))).rejects.toThrow('404');
  });
});
