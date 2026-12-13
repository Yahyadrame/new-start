import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../features/onboarding', () => ({
  LevelScreen: ({ retake }: { retake?: boolean }) => <p>{retake ? 'refaire' : 'inscription'}</p>,
}));
const { default: RetakeLevelPage } = await import('./page');

describe('/profile/level', () => {
  it('ouvre le test de niveau en mode « refaire »', () => {
    render(<RetakeLevelPage />);
    expect(screen.getByText('refaire')).toBeTruthy();
  });
});
