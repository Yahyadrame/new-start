import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(cleanup);
vi.mock('../../../features/admin-statuses', () => ({
  AdminAnnouncements: () => <p>écran admin annonces</p>,
}));
const { default: Page } = await import('./page');

describe('/admin/announcements', () => {
  it('affiche la page des annonces', () => {
    expect(render(<Page />).getByText('écran admin annonces')).toBeTruthy();
  });
});
