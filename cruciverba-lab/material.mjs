import { normalizeWord, parseEntries } from './crossword.mjs';

const commonWords = new Set(('abbiamo alcune alcuni allora anche ancora avere aveva bene circa come compie con ' +
  'cosa così degli delle della dello dentro dopo dove devono essere esempio fanno fatto fino gli grande hanno ' +
  'infatti invece loro luogo maggior mentre nella nelle nello ogni oltre oppure perché posso prima proprio ' +
  'quale quali quando quanta quanto quasi quella quelle quelli quello questa queste questi questo quindi ' +
  'rispetto sarà senza sempre secondo sono spesso stata state stati stato stessa stesso sulla sulle così tra ' +
  'tutte tutti tutto una uno viene vengono volta volte molto molti molte più poi può quindi solo sotto ' +
  'soprattutto tende verso qualunque qualsiasi attraverso suoi sue tua tuo mie miei noi voi per degli dalle').split(' ')
  .map(normalizeWord));

const tableDivider = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/;

function unwrapMarkdown(text) {
  const content = text.trim();
  return content.match(/^(`{3,}|~{3,})[ \t]*(?:md|markdown|text)?[ \t]*\n([\s\S]*?)\n\1[ \t]*$/i)?.[2] ?? content;
}

export function readEntryMarkdown(source, limit = 10) {
  const text = unwrapMarkdown(source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'));
  const heading = [...text.matchAll(/^##[ \t]+Parole e definizioni[ \t]*$/gim)].at(-1);
  const body = heading ? text.slice(heading.index + heading[0].length) : text;
  const pairs = unwrapMarkdown(body.replace(/<!--[\s\S]*?-->/g, ''));
  if (!heading && (!pairs || pairs.split('\n').some(line => line.trim() && !/^\s*\p{L}{3,18}\s*\|/u.test(line)))) {
    return readEntryTables(text, limit);
  }
  if (!pairs) return { error: 'Il modello è vuoto. Inserisci le coppie sotto «Parole e definizioni» e ricarica il file.' };
  return parseEntries(pairs);
}

function markdownLines(source) {
  const lines = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
    .replace(/^---[ \t]*\n([\s\S]*?)\n(?:---|\.\.\.)[ \t]*(?:\n|$)/,
      (block, metadata) => /^[\w-]+:[ \t]*/m.test(metadata) ? '' : block).split('\n');
  let fence;
  return lines.map(raw => {
    const marker = raw.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
      return null;
    }
    return fence ? null : raw;
  });
}

function stripInlineMarkdown(text) {
  return text.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\](?:\([^)]*\)|\[[^\]]*\])/g, '$1')
    .replace(/\*\*([^*]+)\*\*|__([^_]+)__|~~([^~]+)~~/g, '$1$2$3')
    .replace(/\*([^*]+)\*|(?<!\p{L})_([^_]+)_(?!\p{L})/gu, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

function tableCells(row) {
  return row.trim().replace(/^\||(?<!\\)\|$/g, '').split(/(?<!\\)\|/)
    .map(cell => stripInlineMarkdown(cell.replace(/\\\|/g, '|')));
}

function readEntryTables(source, limit) {
  const lines = markdownLines(source.replace(/<!--[\s\S]*?-->/g, ''));
  const entries = new Map();
  let foundTable = false;
  for (let index = 0; index + 1 < lines.length; index += 1) {
    if (!lines[index]?.includes('|') || !tableDivider.test(lines[index + 1] ?? '')) continue;
    const headings = tableCells(lines[index]).map(heading => heading.toLowerCase());
    const answerIndex = headings.findIndex(heading => /^(?:parol[ae]|termin[ei]|rispost[ae]|soluzion[ei])(?:\s|$)/.test(heading));
    const clueIndex = headings.findIndex(heading => /^(?:definizion[ei]|indizi[o]?|domand[ae])(?:\s|$)/.test(heading));
    const gridIndex = headings.indexOf('in griglia');
    if (answerIndex === -1 || clueIndex === -1) continue;

    foundTable = true;
    index += 1;
    while (lines[index + 1]?.includes('|') && !tableDivider.test(lines[index + 2] ?? '')) {
      const cells = tableCells(lines[++index]);
      const word = [cells[gridIndex], cells[answerIndex]].filter(Boolean).map(normalizeWord)
        .find(candidate => /^[A-Z]{3,18}$/.test(candidate));
      const clue = cells[clueIndex];
      if (word && clue && clue.length <= 180 && !entries.has(word)) entries.set(word, { word, clue });
    }
  }
  if (!foundTable) return null;
  const all = [...entries.values()];
  if (all.length < 2) return { error: 'Le tabelle devono contenere almeno due coppie valide di parole e definizioni.' };
  if (all.length <= 24) return { entries: all };
  return {
    entries: Array.from({ length: limit }, (_, index) => all[Math.floor(index * all.length / limit)]),
    total: all.length
  };
}

export function markdownText(source) {
  const lines = markdownLines(source);
  const text = [];
  for (const [index, raw] of lines.entries()) {
    if (raw === null || tableDivider.test(raw) || (raw.includes('|') && tableDivider.test(lines[index + 1] ?? '')) ||
        /^\s*(?:[-*_]\s*){3,}$/.test(raw) || /^\s*\[[^\]]+\]:\s*\S/.test(raw)) continue;
    const line = stripInlineMarkdown(raw.trim()
      .replace(/^(?:>\s*)+/, '')
      .replace(/^(?:#{1,6}\s+|[-+*]\s+|\d+[.)]\s+)/, '')
      .replace(/^\[[ xX]\]\s+/, ''));
    text.push(line.replace(/^\|\s*|\s*\|$/g, '').replace(/\s*\|\s*/g, ': '));
  }
  return text.join('\n').trim();
}

export function extractEntries(source, limit) {
  const sentences = markdownText(source).match(/[^.!?;\n]+[.!?;]?/g) ?? [];
  const terms = new Map();
  for (const sentence of sentences) {
    const line = sentence.trim();
    const tokens = [...line.matchAll(/\p{L}+/gu)];
    if (tokens.length < 2) continue;
    const glossary = line.match(/^(\p{L}{3,18})\s*:\s*(.+)$/u);
    const glossaryWord = glossary && normalizeWord(glossary[1]);
    const glossaryLine = glossaryWord && /^[A-Z]+$/.test(glossaryWord) && !commonWords.has(glossaryWord);
    for (const token of glossaryLine ? tokens.slice(0, 1) : tokens) {
      const word = normalizeWord(token[0]);
      if (!/^[A-Z]{3,18}$/.test(word) || (word.length === 3 && !glossaryLine) || commonWords.has(word)) continue;
      const previous = terms.get(word);
      const sameLine = tokens.filter(item => normalizeWord(item[0]) === word);
      const defined = Boolean(glossaryLine && sameLine.length === 1);
      if (previous && (!defined || previous.defined)) {
        previous.score += 4;
        continue;
      }
      let clue = line;
      for (const occurrence of sameLine.reverse()) {
        clue = clue.slice(0, occurrence.index) + '_____' + clue.slice(occurrence.index + occurrence[0].length);
      }
      if (clue.length > 180) {
        const blank = clue.indexOf('_____');
        const start = Math.max(0, blank - 75);
        const end = Math.min(clue.length, start + 168);
        clue = (start ? '…' : '') + clue.slice(start, end).trim() + (end < clue.length ? '…' : '');
      }
      if (defined && glossary[2].length <= 180) clue = glossary[2];
      const isProperName = token[0][0] === token[0][0].toUpperCase() && token.index > 0;
      terms.set(word, { word, clue, defined, score: Math.min(word.length, 11) + (isProperName ? 3 : 0) + (defined ? 12 : 0) });
    }
  }
  return [...terms.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}
