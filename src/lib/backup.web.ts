// Copie de secours, version web : un fichier .json avec toutes les lettres (photos comprises).
import { sanitizeLetter, type Letter } from './types';

export const CAN_BACKUP = true;

export async function saveBackup(letters: Letter[]) {
  const d = new Date();
  const name = `ruban-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const blob = new Blob([JSON.stringify({ app: 'ruban', version: 1, letters }, null, 1)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  // Sur iPhone : la feuille de partage permet « Enregistrer dans Fichiers ».
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Copie de Ruban' }); return; } catch { /* annulé : on télécharge */ }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

export function readBackup(): Promise<Letter[] | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f || f.size > 100 * 1024 * 1024) return resolve(null);
      try {
        const data = JSON.parse(await f.text());
        if (data?.app !== 'ruban' || !Array.isArray(data.letters)) return resolve(null);
        resolve(data.letters.map(sanitizeLetter).filter((l: Letter | null): l is Letter => !!l));
      } catch {
        resolve(null);
      }
    };
    input.click();
  });
}
