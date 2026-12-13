import type { CodeHash } from './code';
import { FINISHES, FLOWERS, INKS, MACHINES, PAPERS, SCALES, type FinishId, type FlowerId, type InkId, type MachineId, type PaperId } from './theme';

export type Letter = {
  id: string;
  number: number;
  text: string;
  paper: PaperId;
  ink: InkId;
  flower: FlowerId;
  finish: FinishId;
  machine: MachineId;
  /** Taille du ruban (taille des lettres) : 1, 1.12 ou 1.25. */
  scale: number;
  /** Tampon photo : chemin local de l'image, ou null. */
  photo: string | null;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
};

export type LetterStyle = Pick<Letter, 'paper' | 'ink' | 'flower' | 'finish' | 'machine' | 'scale'>;
export type LetterPatch = Partial<Pick<Letter, 'text' | 'photo'> & LetterStyle>;

export type LightMode = 'veilleuse' | 'jour';
export type Ambiance = 'aucune' | 'pluie' | 'feu';

export type Settings = {
  sound: boolean;
  bell: boolean;
  haptics: boolean;
  mode: LightMode;
  /** fond sonore pendant l'écriture */
  ambiance: Ambiance;
  faceId: boolean;
  /** Code d'accès de la version web (empreinte), ou null. */
  code: CodeHash | null;
  /** Réglages appliqués aux nouvelles lettres. */
  defaults: LetterStyle;
};

export const DEFAULT_STYLE: LetterStyle = {
  paper: 'creme', ink: 'noir', flower: 'aucune', finish: 'original', machine: 'anthracite', scale: 1,
};

export const DEFAULT_SETTINGS: Settings = {
  sound: true, bell: true, haptics: true, mode: 'veilleuse', ambiance: 'aucune', faceId: false, code: null, defaults: DEFAULT_STYLE,
};

/** Les lettres de la corbeille sont effacées après ce délai. */
export const TRASH_DAYS = 30;

const pick = <T extends string>(v: unknown, ids: readonly { id: T }[], fallback: T): T =>
  ids.some((x) => x.id === v) ? (v as T) : fallback;
const time = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : fallback);

/** Lettre venue de l'extérieur (copie de secours) : chaque champ est vérifié, rien d'inattendu ne passe. */
export function sanitizeLetter(x: unknown): Letter | null {
  if (!x || typeof x !== 'object') return null;
  const l = x as Record<string, unknown>;
  if (typeof l.id !== 'string' || !/^[0-9a-f-]{8,64}$/i.test(l.id) || typeof l.text !== 'string') return null;
  const now = Date.now();
  const photo = typeof l.photo === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(l.photo) ? l.photo : null;
  return {
    id: l.id,
    number: Math.max(1, Math.trunc(Number(l.number)) || 1),
    text: l.text.slice(0, 20000),
    paper: pick(l.paper, PAPERS, DEFAULT_STYLE.paper),
    ink: pick(l.ink, INKS, DEFAULT_STYLE.ink),
    flower: pick(l.flower, FLOWERS, DEFAULT_STYLE.flower),
    finish: pick(l.finish, FINISHES, DEFAULT_STYLE.finish),
    machine: pick(l.machine, (Object.keys(MACHINES) as MachineId[]).map((id) => ({ id })), DEFAULT_STYLE.machine),
    scale: SCALES.some((s) => s.value === l.scale) ? (l.scale as number) : 1,
    photo,
    createdAt: time(l.createdAt, now),
    updatedAt: time(l.updatedAt, now),
    deletedAt: l.deletedAt == null ? null : time(l.deletedAt, now),
  };
}
