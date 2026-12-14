import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import Vocabulary from './Vocabulary';
import * as exportWords from '../lib/exportWords';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const SAMPLE_WORDS = [
  {
    id: '1',
    english: 'peel',
    sinhala: 'පොත්ත',
    partOfSpeech: 'noun',
    example: '',
    strength: 0,
    seenCount: 0,
    needsReview: false,
    createdAt: '2026-12-14T08:00:00.000Z',
  },
];

function renderVocabulary(words = SAMPLE_WORDS) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ words }),
    })),
  );
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Vocabulary />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Vocabulary download feature', () => {
  it('disables Download when there are no words', async () => {
    renderVocabulary([]);
    expect(await screen.findByText(/no words yet/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /download/i })).toBeDisabled();
    expect(screen.getByLabelText(/download format/i)).toBeDisabled();
  });

  it('downloads visible words in the chosen format', async () => {
    const user = userEvent.setup();
    const downloadSpy = vi.spyOn(exportWords, 'downloadWords').mockReturnValue('my-words.txt');

    renderVocabulary(SAMPLE_WORDS);
    expect(await screen.findByText(/peel/i)).toBeInTheDocument();

    const formatSelect = screen.getByLabelText(/download format/i);
    await user.selectOptions(formatSelect, 'txt');
    await user.click(screen.getByRole('button', { name: /download/i }));

    expect(downloadSpy).toHaveBeenCalledWith(SAMPLE_WORDS, 'txt', 'all');
  });
});
