import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { StatusQuote } from './status-quote';

const status = { postId: 'p1', headline: 'Mot du jour', text: 'cosy', expired: false };

afterEach(cleanup);

describe('StatusQuote', () => {
  it('rouvre le statut tant qu’il est visible', () => {
    render(<StatusQuote status={status} agentName="Jade" />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/statuses?post=p1');
    expect(screen.getByText('cosy')).toBeTruthy();
  });

  it('reste lisible mais sans lien une fois expiré', () => {
    render(<StatusQuote status={{ ...status, expired: true }} agentName="Jade" onDark />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText(/expiré/)).toBeTruthy();
  });
});
