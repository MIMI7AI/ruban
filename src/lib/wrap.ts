// Retour à la ligne façon machine à écrire : cases fixes, coupure aux espaces,
// et césure française en fin de ligne (« ma-/gnifique ») plutôt que de renvoyer tout le mot.
import fr from 'hyphen/fr/index.js';

/** hyphen : la ligne se termine par un tiret de césure (affiché, absent du texte). */
export type Line = { start: number; end: number; hyphen?: boolean };

const LEFT = 2; // lettres minimum avant le tiret
const RIGHT = 3; // lettres minimum reportées à la ligne suivante
const SOFT = '­';

const syllables = new Map<string, number[]>();
/** Positions de césure d'un mot (après un « - » déjà présent, ou entre deux syllabes). */
function cuts(word: string): number[] {
  let c = syllables.get(word);
  if (c) return c;
  c = [];
  const marked = fr.hyphenateSync(word, { hyphenChar: SOFT, minWordLength: 5 });
  for (let i = 0, n = 0; i < marked.length; i++) {
    if (marked[i] === SOFT) c.push(n);
    else if (++n && word[n - 1] === '-') c.push(n);
  }
  if (syllables.size > 4000) syllables.clear();
  syllables.set(word, c);
  return c;
}

let memo: { text: string; cols: number; lines: Line[] } | null = null;

/** Coupe le texte en lignes de `cols` cases au plus (le tiret de césure compte pour une case).
 *  Incrémental : après une frappe, seules la ligne touchée, la précédente et les suivantes sont recalculées. */
export function wrap(text: string, cols: number): Line[] {
  if (memo && memo.cols === cols) {
    if (memo.text === text) return memo.lines;
    const prev = memo.text, old = memo.lines, m = Math.min(prev.length, text.length);
    let d = 0;
    while (d < m && prev.charCodeAt(d) === text.charCodeAt(d)) d++;
    // le mot touché peut changer la coupure de la ligne d'avant : on repart du début de cette ligne
    let w = d;
    while (w > 0 && text[w - 1] !== ' ' && text[w - 1] !== '\n') w--;
    const k = Math.max(0, lineOf(old, w) - 1);
    const lines = old.slice(0, k);
    flow(text, cols, old[k].start, lines);
    memo = { text, cols, lines };
    return lines;
  }
  const lines: Line[] = [];
  flow(text, cols, 0, lines);
  memo = { text, cols, lines };
  return lines;
}

/** Ajoute à `lines` les lignes du texte à partir de `from` (un début de ligne). */
function flow(text: string, cols: number, from: number, lines: Line[]) {
  const n = text.length;
  let para = from === 0 ? 0 : text.lastIndexOf('\n', from - 1) + 1;
  let s = from;
  for (;;) {
    const nl = text.indexOf('\n', s);
    const end = nl === -1 ? n : nl;
    if (s === end) lines.push({ start: s, end: s });
    while (s < end) {
      if (end - s <= cols) { lines.push({ start: s, end }); break; }
      const edge = s + cols; // première case hors de la ligne
      if (text[edge] === ' ') { // le mot s'arrête pile à la marge
        lines.push({ start: s, end: edge });
        s = edge + 1;
        if (s === end) lines.push({ start: s, end: s });
        continue;
      }
      // mot qui déborde : [ws, we[, commencé peut-être sur la ligne précédente (dès wf)
      let ws = edge;
      while (ws > s && text[ws - 1] !== ' ') ws--;
      let wf = ws;
      while (wf > para && text[wf - 1] !== ' ') wf--;
      let we = edge;
      while (we < end && text[we] !== ' ') we++;
      let cut = -1, dash = false;
      for (const c of cuts(text.slice(wf, we))) {
        const at = wf + c, explicit = text[at - 1] === '-';
        if (at - s > cols - (explicit ? 0 : 1)) break;
        if (at - ws >= LEFT && we - at >= RIGHT && at - s >= LEFT) { cut = at; dash = !explicit; }
      }
      if (cut > 0) {
        lines.push(dash ? { start: s, end: cut, hyphen: true } : { start: s, end: cut });
        s = cut;
      } else if (ws > s) { // pas de syllabe qui tienne : le mot passe à la ligne
        lines.push({ start: s, end: ws - 1 });
        s = ws;
      } else { // mot plus long que la ligne : coupé net, avec tiret
        lines.push({ start: s, end: s + cols - 1, hyphen: true });
        s += cols - 1;
      }
    }
    if (nl === -1) return;
    para = s = nl + 1;
  }
}

/** Indice de la ligne qui contient la position `offset`. */
function lineOf(lines: Line[], offset: number) {
  let lo = 0, hi = lines.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (lines[mid].start <= offset) lo = mid; else hi = mid - 1;
  }
  return lo;
}

/** Texte affiché d'une ligne (avec son tiret de césure). */
export const lineText = (text: string, l: Line) => text.slice(l.start, l.end) + (l.hyphen ? '-' : '');

/** Position (ligne, colonne) d'un curseur. */
export function locate(lines: Line[], offset: number): { line: number; col: number } {
  const line = lineOf(lines, offset), l = lines[line];
  return { line, col: Math.min(offset, l.end) - l.start };
}

/** Décalage dans le texte pour une ligne/colonne touchée. */
export function offsetAt(lines: Line[], line: number, col: number): number {
  const l = lines[Math.max(0, Math.min(lines.length - 1, line))];
  return l.start + Math.max(0, Math.min(col, l.end - l.start));
}
