import { buildWordExport, wordsToCsv, wordsToJson, wordsToTxt } from './exportWords';
import type { SavedWord } from './types';

const SAMPLE: SavedWord[] = [
  {
    id: '1',
    english: 'peel',
    sinhala: 'පොත්ත',
    partOfSpeech: 'noun',
    example: 'Peel the orange, please.',
    strength: 2,
    seenCount: 3,
    needsReview: false,
    createdAt: '2026-12-14T08:00:00.000Z',
  },
  {
    id: '2',
    english: 'procession',
    sinhala: 'පෙරහැර',
    partOfSpeech: 'noun',
    example: '',
    strength: 0,
    seenCount: 1,
    needsReview: true,
    createdAt: '2026-12-14T08:05:00.000Z',
  },
];

describe('exportWords', () => {
  it('formats CSV with UTF-8 BOM, escaped commas, and Sinhala text', () => {
    const csv = wordsToCsv(SAMPLE);
    expect(csv.startsWith('\uFEFFEnglish,Sinhala,Part of Speech,Example,Strength,Needs Review')).toBe(
      true,
    );
    expect(csv).toContain('peel,පොත්ත,noun,"Peel the orange, please.",2,No');
    expect(csv).toContain('procession,පෙරහැර,noun,,0,Yes');
  });

  it('neutralizes leading formula characters in CSV cells', () => {
    const csv = wordsToCsv([{ ...SAMPLE[0], example: '=SUM(A1:A2)' }]);
    expect(csv).toContain("'=SUM(A1:A2)");
  });

  it('formats a readable TXT study sheet', () => {
    const txt = wordsToTxt(SAMPLE);
    expect(txt).toContain('My Words (2)');
    expect(txt).toContain('1. peel (noun) — පොත්ත');
    expect(txt).toContain('Example: Peel the orange, please.');
    expect(txt).toContain('2. procession (noun) — පෙරහැර [review]');
  });

  it('formats JSON with expected word fields', () => {
    const parsed = JSON.parse(wordsToJson(SAMPLE));
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({ english: 'peel', sinhala: 'පොත්ත', strength: 2 });
  });

  it('builds filenames reflecting the active filter', () => {
    expect(buildWordExport(SAMPLE, 'csv', 'all').filename).toBe('my-words.csv');
    expect(buildWordExport(SAMPLE, 'txt', 'mistakes').filename).toBe('my-words-mistakes.txt');
    expect(buildWordExport(SAMPLE, 'json', 'learned').filename).toBe('my-words-learned.json');
  });
});
