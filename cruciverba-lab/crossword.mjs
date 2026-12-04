const directions = [
  { axis: 'across', dr: 0, dc: 1 },
  { axis: 'down', dr: 1, dc: 0 }
];
const key = (row, col) => `${row},${col}`;

export function normalizeWord(word) {
  return word.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
}

export function parseEntries(text) {
  const entries = [];
  const seen = new Set();
  for (const [index, line] of text.split('\n').entries()) {
    if (!line.trim()) continue;
    const divider = line.indexOf('|');
    const word = normalizeWord(line.slice(0, divider).trim());
    const clue = line.slice(divider + 1).trim();
    if (divider < 0 || !/^[A-Z]{3,18}$/.test(word) || !clue || clue.length > 180) {
      return { error: `Riga ${index + 1}: scrivi una parola da 3 a 18 lettere, una barra | e una definizione fino a 180 caratteri.` };
    }
    if (seen.has(word)) return { error: `La parola «${word}» compare più di una volta.` };
    seen.add(word);
    entries.push({ word, clue });
  }
  if (entries.length < 2 || entries.length > 24) return { error: 'Inserisci da 2 a 24 parole con definizione.' };
  return { entries };
}

function placements(board, word, bounds) {
  const options = new Map();
  for (const anchor of board.values()) {
    for (let index = 0; index < word.length; index += 1) {
      if (anchor.letter !== word[index]) continue;
      for (const dir of directions) {
        if (anchor[dir.axis]) continue;
        const row = anchor.row - dir.dr * index;
        const col = anchor.col - dir.dc * index;
        const id = `${dir.axis}:${key(row, col)}`;
        if (options.has(id)) continue;
        const lastRow = row + dir.dr * (word.length - 1);
        const lastCol = col + dir.dc * (word.length - 1);
        if (board.has(key(row - dir.dr, col - dir.dc)) || board.has(key(lastRow + dir.dr, lastCol + dir.dc))) continue;

        let hits = 0;
        let valid = true;
        for (let step = 0; step < word.length; step += 1) {
          const r = row + dir.dr * step;
          const c = col + dir.dc * step;
          const cell = board.get(key(r, c));
          if (cell) {
            if (cell.letter !== word[step] || cell[dir.axis]) {
              valid = false;
              break;
            }
            hits += 1;
          } else if (board.has(key(r + dir.dc, c + dir.dr)) || board.has(key(r - dir.dc, c - dir.dr))) {
            valid = false;
            break;
          }
        }
        if (!valid) continue;

        const next = {
          top: Math.min(bounds.top, row), left: Math.min(bounds.left, col),
          bottom: Math.max(bounds.bottom, lastRow), right: Math.max(bounds.right, lastCol)
        };
        const height = next.bottom - next.top + 1;
        const width = next.right - next.left + 1;
        if (height <= 24 && width <= 24) {
          options.set(id, {
            row, col, ...dir, bounds: next, hits, area: height * width,
            score: 18 * hits - height * width * 0.13 - Math.abs(height - width)
          });
        }
      }
    }
  }
  return [...options.values()];
}

function insert(board, entry, position) {
  const { row, col, dr, dc, axis } = position;
  for (const [index, letter] of [...entry.word].entries()) {
    const r = row + dr * index;
    const c = col + dc * index;
    const id = key(r, c);
    const cell = board.get(id) ?? { row: r, col: c, letter };
    cell[axis] = true;
    board.set(id, cell);
  }
  return { ...entry, row, col, axis };
}

function fillGaps(board, bounds, area, extras, placed) {
  const available = extras.slice();
  for (let count = 0; count < 3 && available.length; count += 1) {
    let best;
    for (const [index, entry] of available.entries()) {
      for (const position of placements(board, entry.word, bounds)) {
        if (position.area !== area) continue;
        const gain = entry.word.length - position.hits;
        if (gain > (best?.gain ?? 0)) best = { index, position, gain };
      }
    }
    if (!best) break;
    const [entry] = available.splice(best.index, 1);
    placed.push(insert(board, entry, best.position));
  }
}

export function buildCrossword(entries, { compact = false, extras = [] } = {}) {
  let best;
  const seeds = entries.toSorted((a, b) => b.word.length - a.word.length);
  const normalTrials = Math.min(seeds.length * 3, 42);
  const trialCount = compact ? normalTrials + seeds.length * 120 : normalTrials;
  for (let trial = 0; trial < trialCount; trial += 1) {
    let randomState = trial + 1;
    const random = () => {
      randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
      return randomState / 4294967296;
    };
    const seed = seeds[trial % seeds.length];
    const board = new Map();
    let bounds = { top: 0, left: 0, bottom: 0, right: seed.word.length - 1 };
    const placed = [insert(board, seed, { row: 0, col: 0, ...directions[0] })];
    const remaining = seeds.filter(entry => entry !== seed);
    const compactTrial = trial >= normalTrials;
    const variation = 6 + (Math.floor(trial / seeds.length) % 8) * 4;
    while (remaining.length) {
      let candidate;
      for (const [index, entry] of remaining.entries()) {
        for (const position of placements(board, entry.word, bounds)) {
          const score = compactTrial
            ? entry.word.length - position.hits - position.area + random() * variation
            : position.score + entry.word.length * 0.2 + random() * (trial < seeds.length ? 0.2 : 15);
          if (!candidate || score > candidate.score) candidate = { index, position, score };
        }
      }
      if (!candidate) break;
      const [entry] = remaining.splice(candidate.index, 1);
      bounds = candidate.position.bounds;
      placed.push(insert(board, entry, candidate.position));
    }
    const height = bounds.bottom - bounds.top + 1;
    const width = bounds.right - bounds.left + 1;
    const area = height * width;
    const requiredPlaced = placed.length;
    if (compact && !remaining.length) fillGaps(board, bounds, area, extras, placed);
    const cost = compact ? area - board.size : area;
    if (!best || requiredPlaced > best.requiredPlaced || (requiredPlaced === best.requiredPlaced &&
        (cost < best.cost || (compact && cost === best.cost && area < best.area)))) {
      best = { board, bounds, height, width, placed, remaining, area, cost, requiredPlaced };
    }
  }

  if (!best || best.placed.length < 2) return null;
  const starts = new Map();
  best.placed.sort((a, b) => a.row - b.row || a.col - b.col);
  for (const entry of best.placed) {
    const id = key(entry.row, entry.col);
    if (!starts.has(id)) starts.set(id, starts.size + 1);
    entry.number = starts.get(id);
    entry.row -= best.bounds.top;
    entry.col -= best.bounds.left;
  }
  const cells = Array.from({ length: best.height }, (_, row) =>
    Array.from({ length: best.width }, (_, col) => {
      const id = key(row + best.bounds.top, col + best.bounds.left);
      const cell = best.board.get(id);
      return cell ? { letter: cell.letter, number: starts.get(id) } : null;
    })
  );
  return { cells, entries: best.placed, omitted: best.remaining };
}
