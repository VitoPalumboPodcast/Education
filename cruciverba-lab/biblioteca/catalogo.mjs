import { printPuzzle, renderPuzzle } from './griglia.mjs?v=e1a3694';

const byId = id => document.getElementById(id);
const year = byId('year');
const subject = byId('subject');
const list = byId('catalog');
const selectedAnswers = new Map();
let catalog = [];
let current;
let reveal = false;

const yearLabel = value => `${value}ª superiore`;

function options(select, values, label = value => value) {
  for (const value of values) select.add(new Option(label(value), value));
}

function renderList() {
  const visible = catalog.filter(puzzle => (!year.value || puzzle.year === Number(year.value)) &&
    (!subject.value || puzzle.subject === subject.value));
  const items = visible.map(puzzle => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    const title = document.createElement('strong');
    const info = document.createElement('span');
    link.href = `?cruciverba=${encodeURIComponent(puzzle.id)}`;
    if (puzzle === current) link.setAttribute('aria-current', 'true');
    title.textContent = puzzle.title;
    info.textContent = `${yearLabel(puzzle.year)} · ${puzzle.subject}`;
    link.append(title, info);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
      event.preventDefault();
      if (puzzle !== current) history.pushState(null, '', link.href);
      openFromUrl(true);
    });
    item.append(link);
    return item;
  });
  list.replaceChildren(...items);
  byId('results').textContent = visible.length === 0 ? 'Nessun cruciverba per questi filtri.' :
    visible.length === 1 ? '1 cruciverba' : `${visible.length} cruciverba`;
}

function drawGrid() {
  if (!selectedAnswers.has(current.id)) selectedAnswers.set(current.id, new Map());
  renderPuzzle(current, { grid: byId('grid'), clues: byId('clues'), solution: reveal, answers: selectedAnswers.get(current.id) });
  byId('solution').textContent = reveal ? 'Nascondi soluzione' : 'Mostra soluzione';
  byId('solution').setAttribute('aria-pressed', String(reveal));
}

function openFromUrl(focus = false) {
  const id = new URLSearchParams(location.search).get('cruciverba');
  current = catalog.find(puzzle => puzzle.id === id);
  reveal = false;
  byId('placeholder').hidden = Boolean(current);
  byId('preview-actions').hidden = !current;
  byId('puzzle-title').textContent = current?.title ?? 'Cruciverba';
  byId('summary').textContent = current ?
    `${yearLabel(current.year)} · ${current.subject} · ${current.entries.length} parole` :
    id ? 'Questo cruciverba non è disponibile.' : '';
  byId('clues').replaceChildren();
  byId('grid').replaceChildren();
  if (current) {
    drawGrid();
    if (focus) {
      byId('puzzle-title').tabIndex = -1;
      byId('puzzle-title').focus();
    }
  }
  renderList();
}

year.addEventListener('change', renderList);
subject.addEventListener('change', renderList);
window.addEventListener('popstate', () => openFromUrl());
byId('solution').addEventListener('click', () => {
  if (!current) return;
  reveal = !reveal;
  drawGrid();
});
byId('print').addEventListener('click', () => {
  if (current) printPuzzle(current, current.title);
});

try {
  const response = await fetch(new URL('./catalogo.json', import.meta.url));
  if (!response.ok) throw new Error('Catalogo non disponibile');
  catalog = await response.json();
  options(year, [...new Set(catalog.map(puzzle => puzzle.year))].sort((a, b) => a - b), yearLabel);
  options(subject, [...new Set(catalog.map(puzzle => puzzle.subject))].sort((a, b) => a.localeCompare(b, 'it')));
  openFromUrl();
} catch {
  byId('results').textContent = 'Impossibile caricare il catalogo. Ricarica la pagina per riprovare.';
}
