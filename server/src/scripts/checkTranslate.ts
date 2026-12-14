import { translateToSinhalaDetailed } from '../services/translate.js';

async function main() {
  const word = process.argv.slice(2).join(' ').trim();
  if (!word) {
    console.error('Usage: npm run check:translate -w server -- <english-word>');
    process.exit(1);
  }
  const result = await translateToSinhalaDetailed(word);
  if (result.ok) {
    console.log(`${word} -> ${result.text}`);
    return;
  }
  console.error(
    `Translation failed (${result.reason})${result.detail ? `: ${result.detail}` : ''}`,
  );
  process.exit(1);
}

main();
