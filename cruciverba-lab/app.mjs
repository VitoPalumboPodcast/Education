import { printPuzzle, renderPuzzle } from './biblioteca/griglia.mjs?v=e1a3694';
import { buildCrossword, parseEntries } from './crossword.mjs';
import { extractEntries, markdownText, readEntryMarkdown } from './material.mjs';

const byId = id => document.getElementById(id);
const source = byId('source');
const entries = byId('entries');
const extract = byId('extract');
let worker;
let puzzle;
let reveal = false;
const answers = new Map();

const planets = 'Il Sistema solare comprende il Sole e i corpi che gli orbitano attorno. Mercurio è il pianeta più vicino al Sole. ' +
  'Venere ha una densa atmosfera. La Terra è il terzo pianeta dal Sole e possiede un satellite naturale, la Luna. ' +
  'Marte è chiamato pianeta rosso. Giove è il pianeta più grande. Saturno è noto per i suoi anelli. ' +
  'Urano ha un asse di rotazione molto inclinato. Nettuno è il pianeta più distante dal Sole.';

function status(id, text, error = false) {
  const element = byId(id);
  element.textContent = text;
  element.classList.toggle('error', error);
}

function updateCount() {
  byId('count').textContent = `${source.value.length.toLocaleString('it-IT')} / 4.000`;
}

function showGrid() {
  renderPuzzle(puzzle, { grid: byId('grid'), clues: byId('clues'), solution: reveal, answers });
  byId('solution').textContent = reveal ? 'Nascondi soluzione' : 'Mostra soluzione';
  byId('solution').setAttribute('aria-pressed', String(reveal));
}

function build() {
  const parsed = parseEntries(entries.value);
  if (parsed.error) {
    status('entry-status', parsed.error, true);
    return;
  }
  const grid = buildCrossword(parsed.entries);
  if (!grid) {
    status('entry-status', 'Queste parole non formano incroci. Prova a sostituirne alcune.', true);
    return;
  }
  puzzle = grid;
  reveal = false;
  answers.clear();
  byId('placeholder').hidden = true;
  byId('preview-actions').hidden = false;
  status('summary', `${grid.entries.length} parole in griglia${grid.omitted.length ? `. Non inserite: ${grid.omitted.map(item => item.word).join(', ')}` : '.'}`);
  status('entry-status', 'Griglia aggiornata.');
  showGrid();
}

function useEntries(items, message) {
  entries.value = items.map(({ word, clue }) => `${word} | ${clue}`).join('\n');
  status('source-status', message);
  build();
}

source.addEventListener('input', updateCount);
byId('example').addEventListener('click', () => {
  source.value = planets;
  updateCount();
  status('source-status', 'Esempio caricato. Scegli come ricavare le parole.');
});
byId('file').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  if (!/\.(txt|md)$/i.test(file.name)) {
    status('source-status', 'Scegli un file .txt o .md.', true);
    return;
  }
  try {
    const raw = await file.text();
    const isMarkdown = /\.md$/i.test(file.name);
    const imported = isMarkdown ? readEntryMarkdown(raw, Number(byId('target').value)) : null;
    if (imported) {
      if (imported.error) {
        status('source-status', imported.error, true);
        return;
      }
      entries.value = imported.entries.map(({ word, clue }) => `${word} | ${clue}`).join('\n');
      const total = imported.total ? ` su ${imported.total}` : '';
      status('source-status', `${imported.entries.length} coppie importate${total}. Rivedile e premi «Crea la griglia».`);
      status('entry-status', '');
      entries.focus();
      return;
    }
    const content = isMarkdown ? markdownText(raw) : raw;
    if (!content.trim()) {
      status('source-status', 'Nel file non ho trovato testo da elaborare.', true);
      return;
    }
    if (!isMarkdown && content.length > source.maxLength) {
      status('source-status', 'Il file supera il limite di 4.000 caratteri. Incolla un estratto.', true);
      return;
    }
    byId('plain-text').open = true;
    source.value = content.slice(0, source.maxLength);
    updateCount();
    status('source-status', content.length > source.maxLength
      ? 'Markdown caricato. Sono stati inseriti i primi 4.000 caratteri di testo.'
      : 'Materiale caricato.');
  } catch {
    status('source-status', 'Impossibile leggere il file.', true);
  }
});
extract.addEventListener('click', () => {
  const items = extractEntries(source.value, Number(byId('target').value));
  if (items.length < 2) {
    status('source-status', source.value.trim()
      ? 'Servono almeno due parole utilizzabili con un indizio. Aggiungi brevi frasi o voci come «TERMINE: definizione».'
      : 'Incolla un testo o carica un file .txt o .md.', true);
    return;
  }
  useEntries(items, 'Indizi ricavati dal testo sotto forma di frasi da completare.');
});
byId('build').addEventListener('click', build);
byId('solution').addEventListener('click', () => {
  reveal = !reveal;
  showGrid();
});
byId('print').addEventListener('click', () => printPuzzle(puzzle));
updateCount();
