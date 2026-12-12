import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(cleanup);
vi.mock('../../features/statuses', () => ({
  StatusesScreen: () => <p>écran statuts</p>,
}));
const { default: Page } = await import('./page');

describe('/statuses', () => {
  it('affiche l’écran Statuts', () => {
    expect(render(<Page />).getByText('écran statuts')).toBeTruthy();
  });
});
