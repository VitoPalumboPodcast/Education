function cellId(row, col) {
  return `${row},${col}`;
}

function entryId(entry) {
  return `${entry.axis}-${entry.number}`;
}

function letters(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^A-Z]/g, '');
}

function renderGrid(grid, { solution = false, answers } = {}) {
  const table = document.createElement('table');
  table.className = 'crossword';
  table.setAttribute('aria-label', solution ? 'Soluzione del cruciverba' : 'Griglia del cruciverba');
  const body = table.createTBody();
  for (const [rowIndex, row] of grid.cells.entries()) {
    const rowElement = body.insertRow();
    for (const [colIndex, cell] of row.entries()) {
      const td = rowElement.insertCell();
      if (!cell) {
        td.className = 'block';
        continue;
      }
      if (cell.number) {
        const number = document.createElement('small');
        number.textContent = cell.number;
        td.append(number);
      }
      if (solution) {
        td.append(cell.letter);
        const entered = answers?.get(cellId(rowIndex, colIndex));
        if (entered && entered !== cell.letter) {
          td.classList.add('answer-error');
          td.title = `Hai scritto ${entered}. Risposta corretta ${cell.letter}.`;
          td.setAttribute('aria-label', td.title);
          const mark = document.createElement('span');
          mark.className = 'answer-error-mark';
          mark.setAttribute('aria-hidden', 'true');
          mark.textContent = '×';
          td.append(mark);
        }
      } else if (answers) {
        const input = document.createElement('input');
        const id = cellId(rowIndex, colIndex);
        input.dataset.cell = id;
        input.setAttribute('aria-label', `Riga ${rowIndex + 1}, colonna ${colIndex + 1}${cell.number ? `, definizione ${cell.number}` : ''}`);
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.maxLength = 1;
        input.value = answers.get(id) ?? '';
        td.append(input);
      }
    }
  }
  return table;
}

function renderClues(grid, selectEntry) {
  return [['across', 'Orizzontali'], ['down', 'Verticali']].map(([axis, title]) => {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    const list = document.createElement('dl');
    heading.textContent = title;
    for (const entry of grid.entries.filter(item => item.axis === axis)) {
      const number = document.createElement('dt');
      const clue = document.createElement('dd');
      number.textContent = entry.number;
      const text = `${entry.clue} (${entry.word.length})`;
      if (selectEntry) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'clue-button';
        button.dataset.entry = entryId(entry);
        button.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-label', `${entry.number} ${title.toLowerCase()} – ${text}`);
        button.textContent = text;
        button.addEventListener('click', () => selectEntry(entry));
        clue.append(button);
      } else {
        clue.textContent = text;
      }
      list.append(number, clue);
    }
    section.append(heading, list);
    return section;
  });
}

export function renderPuzzle(puzzle, { grid, clues, answers, solution }) {
  const table = renderGrid(puzzle, { answers, solution });
  if (solution) {
    const errors = table.querySelectorAll('.answer-error').length;
    const blanks = puzzle.cells.flat().filter(Boolean).length - answers.size;
    const feedback = document.createElement('p');
    feedback.className = 'note solution-feedback';
    feedback.setAttribute('role', 'status');
    const errorCount = errors === 1 ? '1 errore' : `${errors} errori`;
    const blankCount = blanks === 1 ? '1 casella lasciata vuota' : `${blanks} caselle lasciate vuote`;
    feedback.textContent = `${errorCount} · ${blankCount}.${errors ? ' Il segno × indica le lettere da correggere.' : ''}`;
    grid.replaceChildren(feedback, table);
    clues.replaceChildren(...renderClues(puzzle));
    return;
  }

  grid.replaceChildren(table);
  const cells = new Map(Array.from(table.querySelectorAll('input'), input => [input.dataset.cell, input]));
  const entriesByCell = new Map();
  const cellsByEntry = new Map();
  const arrows = {
    ArrowLeft: [0, -1, 'across'], ArrowRight: [0, 1, 'across'],
    ArrowUp: [-1, 0, 'down'], ArrowDown: [1, 0, 'down']
  };
  let active;
  for (const entry of puzzle.entries) {
    const line = Array.from({ length: entry.word.length }, (_, index) => {
      const row = entry.row + (entry.axis === 'down' ? index : 0);
      const col = entry.col + (entry.axis === 'across' ? index : 0);
      const input = cells.get(cellId(row, col));
      if (!entriesByCell.has(input)) entriesByCell.set(input, []);
      entriesByCell.get(input).push(entry);
      return input;
    });
    cellsByEntry.set(entry, line);
  }

  function activate(entry) {
    if (!entry || active === entry) return;
    if (active) {
      for (const input of cellsByEntry.get(active)) input.parentElement.classList.remove('entry-selected');
      clues.querySelector(`[data-entry="${entryId(active)}"]`).setAttribute('aria-pressed', 'false');
    }
    active = entry;
    for (const input of cellsByEntry.get(active)) input.parentElement.classList.add('entry-selected');
    clues.querySelector(`[data-entry="${entryId(active)}"]`).setAttribute('aria-pressed', 'true');
  }

  function setAnswer(input, letter) {
    input.value = letter;
    if (letter) answers.set(input.dataset.cell, letter);
    else answers.delete(input.dataset.cell);
  }

  const hint = document.createElement('p');
  hint.className = 'note clue-help';
  hint.textContent = 'Seleziona una definizione, poi digita la parola.';
  clues.replaceChildren(hint, ...renderClues(puzzle, entry => {
    activate(entry);
    const first = cellsByEntry.get(entry)[0];
    first.focus();
    first.select();
  }));
  for (const [id, input] of cells) {
    input.addEventListener('focus', () => {
      const entries = entriesByCell.get(input);
      if (!entries.includes(active)) activate(entries.find(entry => entry.axis === 'across') ?? entries[0]);
      input.select();
    });
    input.addEventListener('input', event => {
      if (event.isComposing) return;
      const letter = letters(input.value).slice(-1);
      if (input.value && !letter) {
        input.value = answers.get(id) ?? '';
        input.select();
        return;
      }
      setAnswer(input, letter);
      if (!letter) return;
      const line = cellsByEntry.get(active);
      line[line.indexOf(input) + 1]?.focus();
    });
    input.addEventListener('keydown', event => {
      const arrow = arrows[event.key];
      if (arrow) {
        const [dr, dc, axis] = arrow;
        const [row, col] = id.split(',').map(Number);
        const next = cells.get(cellId(row + dr, col + dc));
        if (!next) return;
        event.preventDefault();
        activate(entriesByCell.get(next).find(entry => entry.axis === axis));
        next.focus();
      } else if (event.key === 'Backspace' && !input.value) {
        const line = cellsByEntry.get(active);
        const previous = line[line.indexOf(input) - 1];
        if (!previous) return;
        event.preventDefault();
        setAnswer(previous, '');
        previous.focus();
      }
    });
    input.addEventListener('paste', event => {
      const text = letters(event.clipboardData?.getData('text') ?? '');
      if (!text) return;
      event.preventDefault();
      const line = cellsByEntry.get(active);
      const start = line.indexOf(input);
      const pasted = text.slice(0, line.length - start);
      for (const [index, letter] of [...pasted].entries()) setAnswer(line[start + index], letter);
      line[Math.min(start + pasted.length, line.length - 1)].focus();
    });
  }
}

export function printPuzzle(puzzle, title = 'Cruciverba') {
  if (!puzzle) return;
  const heading = document.createElement('h1');
  const clues = document.createElement('div');
  const answerSheet = document.createElement('section');
  const answerHeading = document.createElement('h1');
  heading.textContent = title;
  answerHeading.textContent = 'Soluzione';
  clues.className = 'clues';
  clues.append(...renderClues(puzzle));
  answerSheet.className = 'answer-sheet';
  answerSheet.append(answerHeading, renderGrid(puzzle, { solution: true }));
  document.getElementById('printout').replaceChildren(heading, renderGrid(puzzle), clues, answerSheet);
  window.print();
}
