import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../features/chats', () => ({ AnnouncementsScreen: () => <p>fil officiel</p> }));
const { default: Page } = await import('./page');

afterEach(cleanup);

describe('page /chats/new-start', () => {
  it('affiche le compte officiel', () => {
    render(<Page />);
    expect(screen.getByText('fil officiel')).toBeTruthy();
  });
});
