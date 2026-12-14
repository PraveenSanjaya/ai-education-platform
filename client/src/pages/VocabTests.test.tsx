import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import VocabTests from './VocabTests';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

function renderVocabTests(words: { id: string; english: string; sinhala: string; needsReview: boolean }[]) {
  localStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.includes('/words')) {
        return { ok: true, status: 200, json: async () => ({ words }) };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    }),
  );
  return render(
    <MemoryRouter>
      <AuthProvider>
        <VocabTests />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('VocabTests empty state', () => {
  it('shows an Add words prompt and disables test buttons when the user has 0 saved words', async () => {
    renderVocabTests([]);
    expect(await screen.findByText(/don't have any saved words yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /add words/i })).toHaveAttribute('href', '/words');
    const buttons = screen.getAllByRole('button', { name: /add words first/i });
    expect(buttons).toHaveLength(4);
    buttons.forEach((b) => expect(b).toBeDisabled());
  });

  it('enables standard tests and disables Mistakes review when the user has words but 0 mistakes', async () => {
    renderVocabTests([{ id: '1', english: 'book', sinhala: 'පොත', needsReview: false }]);
    const mistakesBtn = await screen.findByRole('button', { name: /no mistakes to review yet/i });
    expect(mistakesBtn).toBeDisabled();
    const startButtons = screen.getAllByRole('button', { name: /start 10 questions/i });
    expect(startButtons).toHaveLength(3);
    startButtons.forEach((b) => expect(b).not.toBeDisabled());
  });
});
