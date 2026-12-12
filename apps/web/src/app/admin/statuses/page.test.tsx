import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(cleanup);
vi.mock('../../../features/admin-statuses', () => ({
  AdminStatusesScreen: () => <p>écran admin statuts</p>,
}));
const { default: Page } = await import('./page');

describe('/admin/statuses', () => {
  it('affiche l’écran d’administration des statuts', () => {
    expect(render(<Page />).getByText('écran admin statuts')).toBeTruthy();
  });
});
