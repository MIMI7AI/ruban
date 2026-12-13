const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
  'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août',
  'sept.', 'oct.', 'nov.', 'déc.'];

export const monthKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth()}`;
};
export const monthLabel = (t: number) => {
  const d = new Date(t);
  return `${MOIS[d.getMonth()]} ${d.getFullYear()}`;
};
export const shortDate = (t: number) => {
  const d = new Date(t);
  return `${d.getDate()} ${MOIS_COURT[d.getMonth()]}`;
};
export const longDate = (t: number) => {
  const d = new Date(t);
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()} · ${h}h${m}`;
};
export const pad3 = (n: number) => String(n).padStart(3, '0');

/** Aperçu sur une ligne, sans les séparateurs. */
export const preview = (text: string, max = 90) => {
  const flat = text.split('\n').filter((l) => l.trim() && l.trim() !== '---').join(' ').replace(/\s+/g, ' ').trim();
  return flat.length > max ? flat.slice(0, max - 1) + '…' : flat;
};
