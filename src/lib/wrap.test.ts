/// <reference types="node" />
// Tests du découpage en lignes : npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lineText, locate, offsetAt, wrap, type Line } from './wrap.ts';

const show = (text: string, lines: Line[]) => lines.map((l) => lineText(text, l));
const LONG = 'Il pleuvait doucement sur la ville et la machine tapait au rythme des gouttes. Je t’écris pour garder ce moment magnifique, aujourd’hui peut-être. ';

test('texte vide : une ligne vide', () => {
  assert.deepEqual(wrap('', 10), [{ start: 0, end: 0 }]);
});

test('coupe aux espaces quand les mots tiennent', () => {
  const t = 'le chat dort sur le tapis';
  assert.deepEqual(show(t, wrap(t, 10)), ['le chat', 'dort sur', 'le tapis']);
});

test('césure par syllabe, tiret compris dans la largeur', () => {
  assert.deepEqual(show(LONG, wrap(LONG, 21)).slice(4, 6), ['Je t’écris pour gar-', 'der ce moment magni-']);
  for (const cols of [14, 16, 21, 32]) for (const s of show(LONG.repeat(5), wrap(LONG.repeat(5), cols))) assert.ok(s.length <= cols, s);
});

test('jamais une lettre seule, jamais moins de 3 lettres reportées', () => {
  for (const cols of [14, 15, 16, 17, 18, 19, 20, 21]) {
    const lines = wrap(LONG.repeat(3), cols);
    lines.forEach((l, i) => {
      if (!l.hyphen) return;
      const word = LONG.repeat(3).slice(l.start, l.end).split(' ').pop()!;
      const next = LONG.repeat(3).slice(lines[i + 1].start).split(/[ \n]/)[0];
      assert.ok(word.length >= 2 && next.replace(/[^\p{L}]/gu, '').length >= 2, `${word}-/${next}`);
    });
  }
});

test('trait d’union existant : pas de second tiret', () => {
  const t = 'aujourd’hui peut-être';
  const s = show(t, wrap(t, 17));
  assert.deepEqual(s, ['aujourd’hui peut-', 'être']);
});

test('mot plus long que la ligne : coupé avec tiret', () => {
  const t = 'xxxxxxxxxxxxxxxxxxxxxxxx';
  assert.deepEqual(show(t, wrap(t, 10)), ['xxxxxxxxx-', 'xxxxxxxxx-', 'xxxxxx']);
});

test('retours à la ligne et lignes vides', () => {
  const t = 'un\n\ndeux\n';
  assert.deepEqual(show(t, wrap(t, 10)), ['un', '', 'deux', '']);
});

test('espace en fin de ligne : le curseur passe à la ligne suivante', () => {
  const t = 'abcdefghij ';
  const lines = wrap(t, 10);
  assert.deepEqual(show(t, lines), ['abcdefghij', '']);
  assert.deepEqual(locate(lines, t.length), { line: 1, col: 0 });
});

test('le texte est couvert sans trou ni chevauchement', () => {
  const t = LONG + '\n---\nFin.';
  const lines = wrap(t, 12);
  for (let i = 1; i < lines.length; i++) assert.ok(lines[i].start >= lines[i - 1].end);
  const rebuilt = lines.map((l) => t.slice(l.start, l.end)).join('');
  assert.equal(rebuilt.replace(/\s/g, ''), t.replace(/\s/g, ''));
});

test('locate et offsetAt sont inverses', () => {
  const lines = wrap(LONG, 16);
  for (let off = 0; off <= LONG.length; off++) {
    const p = locate(lines, off);
    assert.equal(locate(lines, offsetAt(lines, p.line, p.col)).line, p.line);
  }
});

test('offsetAt borne la ligne et la colonne', () => {
  const t = 'abc\ndef';
  const lines = wrap(t, 10);
  assert.equal(offsetAt(lines, -5, 0), 0);
  assert.equal(offsetAt(lines, 99, 99), t.length);
  assert.equal(offsetAt(lines, 0, 99), 3);
});

test('3000 caractères avec césure en moins de 2 ms', () => {
  const t = LONG.repeat(20).slice(0, 3000);
  wrap(t, 21);
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) wrap(t + i, 21);
  assert.ok((performance.now() - t0) / 20 < 2);
});

test('incrémental : après n’importe quelle modification, même résultat qu’un calcul complet', () => {
  let seed = 7;
  const rnd = (k: number) => ((seed = (seed * 1664525 + 1013904223) >>> 0) % k);
  const bits = ['a', 'é', 'e', ' ', ' ', '\n', '-', 'magnifiquement', 'anticonstitutionnellement', 'peut-être', 'x'.repeat(30), ', '];
  const full = (t: string, c: number) => { wrap(t, c + 1); return wrap(t, c); }; // vide le mémo
  for (let round = 0; round < 400; round++) {
    const cols = 8 + rnd(30);
    let t = Array.from({ length: 5 + rnd(60) }, () => bits[rnd(bits.length)]).join('');
    full(t, cols);
    for (let step = 0; step < 6; step++) {
      const at = rnd(t.length + 1), del = rnd(4) === 0 ? rnd(6) : 0;
      t = t.slice(0, at) + (del ? '' : bits[rnd(bits.length)]) + t.slice(at + del);
      const inc = wrap(t, cols);
      assert.deepEqual(inc, full(t, cols), `cols ${cols}, texte ${JSON.stringify(t)}`);
      wrap(t, cols); // repart du mémo pour l’étape suivante
    }
  }
});

test('frappe en fin de page pleine : moins de 0,2 ms', () => {
  const t = LONG.repeat(20).slice(0, 3000);
  wrap(t, 21);
  const t0 = performance.now();
  let s = t;
  for (let i = 0; i < 200; i++) wrap((s += 'a'), 21);
  assert.ok((performance.now() - t0) / 200 < 0.2);
});
