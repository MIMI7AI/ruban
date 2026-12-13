// Palette et constantes visuelles de Ruban (originales).

export const FONT = 'CourierPrime_400Regular';
export const FONT_BOLD = 'CourierPrime_700Bold';
export const FONT_ITALIC = 'CourierPrime_400Regular_Italic';
/** Police de l'encre tapée (Special Elite, licence Apache 2.0) : chaque lettre est posée dans une case fixe. */
export const INK_FONT = 'SpecialElite_400Regular';

/** Largeur d'une case de frappe, en em. */
export const CHAR_RATIO = 0.575;

/** Limite de caractères par lettre. Mettre `null` pour des lettres sans limite. */
export const PAGE_LIMIT: number | null = 3000;

export const NIGHT = {
  bg: '#14110E',
  bgSoft: '#1E1A16',
  card: '#26211B',
  line: '#3A332B',
  text: '#EDE3D1',
  muted: '#9C8F7C',
  accent: '#E2B46A',
  halo: '#FFD58A',
};

export type PaperId = 'creme' | 'chamois' | 'gris' | 'bleu' | 'sauge' | 'rose';
export const PAPERS: { id: PaperId; label: string; color: string; edge: string }[] = [
  { id: 'creme', label: 'Crème', color: '#E9D3A9', edge: '#D2BB92' },
  { id: 'chamois', label: 'Chamois', color: '#E8D2AC', edge: '#CDB088' },
  { id: 'gris', label: 'Gris', color: '#DEDBD4', edge: '#BDB8AE' },
  { id: 'bleu', label: 'Bleu', color: '#D9E3EA', edge: '#B4C3CE' },
  { id: 'sauge', label: 'Sauge', color: '#DCE4D0', edge: '#B9C5A9' },
  { id: 'rose', label: 'Rose', color: '#F2DDD6', edge: '#D7B8AE' },
];

export type InkId = 'noir' | 'bleunoir' | 'brun' | 'rouge';
export const INKS: { id: InkId; label: string; color: string }[] = [
  { id: 'noir', label: 'Noir', color: '#1F1B17' },
  { id: 'bleunoir', label: 'Bleu-noir', color: '#1E2A46' },
  { id: 'brun', label: 'Brun', color: '#4B3122' },
  { id: 'rouge', label: 'Rouge', color: '#8F2B22' },
];

export type FlowerId = 'aucune' | 'orange' | 'rouge' | 'jaune' | 'bleue' | 'violette' | 'rose';
export const FLOWERS: { id: FlowerId; label: string; petal: string; heart: string }[] = [
  { id: 'aucune', label: 'Aucune', petal: 'transparent', heart: 'transparent' },
  { id: 'orange', label: 'Orange', petal: '#E8843C', heart: '#7A3B12' },
  { id: 'rouge', label: 'Rouge', petal: '#C9443A', heart: '#5E1A14' },
  { id: 'jaune', label: 'Jaune', petal: '#EAC24C', heart: '#8A5A12' },
  { id: 'bleue', label: 'Bleue', petal: '#5D86C6', heart: '#F1D27A' },
  { id: 'violette', label: 'Violette', petal: '#8E6CBA', heart: '#F0D47E' },
  { id: 'rose', label: 'Rose', petal: '#E79BB5', heart: '#9A3F5E' },
];

export type FinishId = 'original' | 'patine';
export const FINISHES: { id: FinishId; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: 'patine', label: 'Patiné' },
];

export type MachineId = 'anthracite' | 'chalk';
export const MACHINES: Record<MachineId, {
  label: string; tube: [string, string, string, string]; caps: string; pill: [string, string, string]; guide: string; shine: string;
}> = {
  anthracite: { label: 'Anthracite', tube: ['#3C3934', '#24221F', '#0E0D0C', '#1A1816'], caps: '#121110',
    pill: ['#4A4642', '#35322F', '#262422'], guide: '#1B1917', shine: '#7A736A' },
  chalk: { label: 'Chalk', tube: ['#F2EEE6', '#D9D3C7', '#ADA597', '#C4BDAF'], caps: '#9C9486',
    pill: ['#F4F0E8', '#E2DCD0', '#C9C2B4'], guide: '#6E675C', shine: '#FFFFFF' },
};

export const SCALES = [
  { value: 1, label: '100 %' },
  { value: 1.12, label: '112 %' },
  { value: 1.25, label: '125 %' },
];

export const paperOf = (id: PaperId) => PAPERS.find((p) => p.id === id) ?? PAPERS[0];
export const inkOf = (id: InkId) => INKS.find((i) => i.id === id) ?? INKS[0];
export const flowerOf = (id: FlowerId) => FLOWERS.find((f) => f.id === id) ?? FLOWERS[0];

/** Ligne spéciale qui s'affiche comme un séparateur de tirets. */
export const SEPARATOR = '---';
