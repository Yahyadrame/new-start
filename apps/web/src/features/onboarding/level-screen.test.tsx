import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fr from '../../shared/i18n/fr.json';

afterEach(cleanup);
const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const auth = vi.hoisted(() => ({ ensureSession: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => nav }));
vi.mock('../../shared/auth/session', () => auth);
vi.mock('./quiz', () => ({
  Quiz: ({ onDone }: { onDone: (level: string) => void }) => (
    <button type="button" onClick={() => onDone('B1')}>
      fin du quiz
    </button>
  ),
}));
vi.mock('./level-test', () => ({
  LevelTest: ({ quizLevel }: { quizLevel: string }) => <p>Jade {quizLevel}</p>,
}));
const { LevelScreen } = await import('./level-screen');

describe('LevelScreen', () => {
  it('enchaîne le quiz puis Jade avec le niveau trouvé', () => {
    auth.ensureSession.mockResolvedValue({});
    render(<LevelScreen />);
    expect(screen.getByRole('img', { name: fr.level.stepLabel })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'fin du quiz' }));
    expect(screen.getByText('Jade B1')).toBeTruthy();
  });

  it("depuis le profil, remplace l'étape d'inscription par un retour", () => {
    auth.ensureSession.mockResolvedValue({});
    render(<LevelScreen retake />);
    expect(screen.queryByRole('img', { name: fr.level.stepLabel })).toBeNull();
    expect(screen.getByRole('link', { name: fr.signup.back }).getAttribute('href')).toBe(
      '/profile/learning',
    );
  });

  it("renvoie vers l'inscription sans session", async () => {
    auth.ensureSession.mockResolvedValue(null);
    render(<LevelScreen />);
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith('/signup'));
  });
});
