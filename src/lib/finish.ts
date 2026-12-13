import { mix } from './color';
import { inkOf, paperOf, type FinishId, type InkId, type PaperId } from './theme';

/** Couleurs effectives du papier et de l'encre selon la finition (« patiné » = vieilli). */
export function finishColors(paper: PaperId, ink: InkId, finish: FinishId) {
  const p = paperOf(paper).color;
  const i = inkOf(ink).color;
  if (finish === 'patine') return { paper: mix(p, '#C9A46A', 0.28), ink: mix(i, '#5A3E24', 0.3), inkOpacity: 0.88 };
  return { paper: p, ink: i, inkOpacity: 1 };
}
