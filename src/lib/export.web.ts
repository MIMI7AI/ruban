// Export d'une lettre depuis le navigateur : impression (« Enregistrer en PDF » dans le menu Partager d'iOS).
import type { RefObject } from 'react';
import type { ViewInstance } from 'react-native';
import { letterHtml, PAGE_SIZES, type PageSize } from './letterHtml';
import { letterMarkdown, markdownName } from './markdown';
import type { Letter } from './types';

export { PAGE_SIZES, type PageSize };
export const CAN_EXPORT_IMAGE = false;

export async function exportPdf(letter: Letter, size: PageSize) {
  const html = await letterHtml(letter, size);
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(html);
  doc.close();
  await new Promise((r) => setTimeout(r, 400));
  await doc.fonts?.ready;
  frame.contentWindow!.focus();
  frame.contentWindow!.print();
  setTimeout(() => frame.remove(), 60_000);
}

export async function exportImage(_ref: RefObject<ViewInstance | null>, _letter: Letter) {
  throw new Error('Export en image indisponible dans la version web');
}

/** Fichier .md : feuille de partage d'iOS (Enregistrer dans Fichiers) si elle accepte le fichier, sinon téléchargement. */
export async function exportMarkdown(letter: Letter) {
  const file = new File([letterMarkdown(letter)], markdownName(letter), { type: 'text/markdown' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
