import { CHAR_RATIO } from './theme';

export type PaperMetrics = {
  width: number;
  fontSize: number;
  charW: number;
  lineH: number;
  marginX: number;
  cols: number;
};

/** Colonne de frappe étroite, centrée, interligne serré comme une vraie machine. */
export function paperMetrics(screenW: number, scale = 1): PaperMetrics {
  const fontSize = Math.round(Math.min(screenW, 520) * 0.0475 * scale * 2) / 2; // 18,5 sur un iPhone de 390 pt
  const charW = fontSize * CHAR_RATIO;
  const lineH = Math.round(fontSize * 1.04); // simple interligne de machine
  const cols = Math.max(14, Math.min(32, Math.floor((Math.min(screenW, 520) * 0.6) / charW)));
  const marginX = (screenW - cols * charW) / 2;
  return { width: screenW, fontSize, charW, lineH, marginX, cols };
}
