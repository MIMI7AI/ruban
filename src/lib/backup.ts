// Copie de secours : disponible dans la version web (installée depuis Safari).
import type { Letter } from './types';

export const CAN_BACKUP = false;
export async function saveBackup(_letters: Letter[]): Promise<void> {}
export async function readBackup(): Promise<Letter[] | null> {
  return null;
}
