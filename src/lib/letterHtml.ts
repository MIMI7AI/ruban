// Modèle HTML d'une lettre, commun au PDF sur iPhone et à l'impression depuis le navigateur.
import { finishColors } from './finish';
import { inkFontBase64 } from './fontdata';
import { longDate, pad3 } from './format';
import { photoBase64 } from './photo';
import { SEPARATOR, flowerOf } from './theme';
import type { Letter } from './types';

export type PageSize = 'A4' | 'Letter' | 'A5';
export const PAGE_SIZES: Record<PageSize, { label: string; w: number; h: number; pt: number }> = {
  A4: { label: 'A4', w: 595, h: 842, pt: 12.5 },
  Letter: { label: 'Letter', w: 612, h: 792, pt: 12.5 },
  A5: { label: 'A5', w: 420, h: 595, pt: 10.5 },
};

/** Échappe tout ce qui pourrait sortir du texte vers le HTML. */
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const B64 = /^[A-Za-z0-9+/=\s]+$/;

function flowerSvg(id: Letter['flower']) {
  if (id === 'aucune') return '';
  const f = flowerOf(id);
  const petals = [0, 72, 144, 216, 288]
    .map((a) => `<ellipse cx="0" cy="-12" rx="8.5" ry="13" fill="${f.petal}" opacity="0.92" transform="rotate(${a})"/>`).join('');
  return `<svg class="flower" width="44" height="70" viewBox="0 0 60 96">
    <path d="M30 40 C 28 58, 34 70, 27 94" stroke="#6E7B4A" stroke-width="2.2" fill="none"/>
    <g transform="translate(30 30) rotate(-12)">${petals}<circle r="5.2" fill="${f.heart}"/></g></svg>`;
}

export async function letterHtml(letter: Letter, size: PageSize) {
  const page = PAGE_SIZES[size];
  const c = finishColors(letter.paper, letter.ink, letter.finish);
  const font = await inkFontBase64().catch(() => null);
  const raw = letter.photo ? await photoBase64(letter.photo) : null;
  const photo = raw && B64.test(raw) ? raw : null; // jamais de texte libre dans l'attribut src
  const scale = [1, 1.12, 1.25].includes(letter.scale) ? letter.scale : 1;
  const body = letter.text
    .split('\n')
    .map((l) => (l.trim() === SEPARATOR ? '<div class="sep"></div>' : `<div class="l">${esc(l) || '&nbsp;'}</div>`))
    .join('');
  const patina = letter.finish === 'patine'
    ? 'background-image: linear-gradient(90deg, rgba(122,79,30,.22), rgba(122,79,30,0) 12%, rgba(122,79,30,0) 88%, rgba(122,79,30,.22));'
    : '';
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><style>
    ${font ? `@font-face { font-family: 'Encre'; src: url(data:font/ttf;base64,${font}) format('truetype'); }` : ''}
    @page { size: ${page.w}pt ${page.h}pt; margin: 0; }
    html, body { margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .bg { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: -1; background-color: ${c.paper}; ${patina} }
    .page { position: relative; box-sizing: border-box; padding: ${size === 'A5' ? 40 : 56}pt ${size === 'A5' ? 44 : 64}pt;
      -webkit-box-decoration-break: clone; box-decoration-break: clone;
      font-family: 'Encre', 'Courier New', monospace; font-size: ${(page.pt * scale).toFixed(1)}pt; line-height: 1.3;
      color: ${c.ink}; }
    .l, .head { opacity: ${c.inkOpacity}; }
    .head { display: flex; justify-content: space-between; font-size: 8.5pt; letter-spacing: 1.5pt; opacity: .55; margin-bottom: 28pt; }
    .l { white-space: pre-wrap; overflow-wrap: break-word; -webkit-hyphens: auto; hyphens: auto; text-shadow: .4pt .2pt .6pt ${c.ink}99; }
    .sep { border-top: 1.4pt dashed ${c.ink}; opacity: .55; margin: 9pt 0; }
    .stamp { float: right; width: 92pt; margin: 0 0 14pt 18pt; padding: 5pt; background: #FBF6EC; transform: rotate(-4deg);
      outline: 1.2pt dotted ${c.paper}; outline-offset: -1pt; box-shadow: 1pt 2pt 3pt rgba(0,0,0,.2); }
    .stamp img { width: 100%; display: block; }
    .flower { float: right; margin: -24pt -10pt 0 8pt; transform: rotate(16deg); }
  </style></head><body><div class="bg"></div><div class="page">
    <div class="head"><span>LETTRE ${esc(pad3(Math.trunc(Number(letter.number)) || 0))}</span><span>${esc(longDate(letter.createdAt))}</span></div>
    ${flowerSvg(letter.flower)}
    ${photo ? `<div class="stamp"><img src="data:image/jpeg;base64,${photo}"/></div>` : ''}
    ${body}
  </div></body></html>`;
}

