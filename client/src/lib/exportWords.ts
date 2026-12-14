import type { SavedWord } from './types';

export type ExportFormat = 'csv' | 'txt' | 'json';

function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Build a UTF-8 CSV (with BOM so Excel renders Sinhala characters properly). */
export function wordsToCsv(words: SavedWord[]): string {
  const header = ['English', 'Sinhala', 'Part of Speech', 'Example', 'Strength', 'Needs Review'];
  const rows = words.map((w) => [
    csvCell(w.english),
    csvCell(w.sinhala),
    csvCell(w.partOfSpeech || ''),
    csvCell(w.example || ''),
    String(w.strength),
    w.needsReview ? 'Yes' : 'No',
  ]);
  return '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

/** Build a plain-text study sheet suitable for reading or printing. */
export function wordsToTxt(words: SavedWord[]): string {
  const lines = [`My Words (${words.length})`, '================', ''];
  words.forEach((w, i) => {
    const pos = w.partOfSpeech ? ` (${w.partOfSpeech})` : '';
    const flag = w.needsReview ? ' [review]' : '';
    lines.push(`${i + 1}. ${w.english}${pos} — ${w.sinhala}${flag}`);
    if (w.example) lines.push(`   Example: ${w.example}`);
    lines.push(`   Strength: ${w.strength}/5`);
    lines.push('');
  });
  return lines.join('\n').trimEnd() + '\n';
}

/** Build a clean JSON backup of the learner's words. */
export function wordsToJson(words: SavedWord[]): string {
  return (
    JSON.stringify(
      words.map((w) => ({
        english: w.english,
        sinhala: w.sinhala,
        partOfSpeech: w.partOfSpeech,
        example: w.example,
        strength: w.strength,
        needsReview: w.needsReview,
        createdAt: w.createdAt,
      })),
      null,
      2,
    ) + '\n'
  );
}

export function buildWordExport(
  words: SavedWord[],
  format: ExportFormat,
  filter: string = 'all',
): { content: string; mime: string; filename: string } {
  const suffix = filter && filter !== 'all' ? `-${filter}` : '';
  if (format === 'csv') {
    return {
      content: wordsToCsv(words),
      mime: 'text/csv;charset=utf-8',
      filename: `my-words${suffix}.csv`,
    };
  }
  if (format === 'txt') {
    return {
      content: wordsToTxt(words),
      mime: 'text/plain;charset=utf-8',
      filename: `my-words${suffix}.txt`,
    };
  }
  return {
    content: wordsToJson(words),
    mime: 'application/json;charset=utf-8',
    filename: `my-words${suffix}.json`,
  };
}

/** Trigger a browser file download for the given words. */
export function downloadWords(
  words: SavedWord[],
  format: ExportFormat,
  filter: string = 'all',
): string {
  const { content, mime, filename } = buildWordExport(words, format, filter);
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return filename;
}
