import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';
import Page from './page';

afterEach(cleanup);

describe('page hors connexion', () => {
  it('explique la situation et recharge au clic sur Réessayer', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    render(<Page />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(fr.offline.page.title);
    fireEvent.click(screen.getByRole('button', { name: fr.offline.page.retry }));
    expect(reload).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
