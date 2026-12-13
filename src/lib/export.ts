// Export d'une lettre sur iPhone : image (capture de la page) ou PDF imprimable (A4, Letter, A5).
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import type { ViewInstance } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { pad3 } from './format';
import { letterHtml, PAGE_SIZES, type PageSize } from './letterHtml';
import { letterMarkdown, markdownName } from './markdown';
import type { Letter } from './types';

export { PAGE_SIZES, type PageSize };
export const CAN_EXPORT_IMAGE = true;

export async function exportPdf(letter: Letter, size: PageSize) {
  const page = PAGE_SIZES[size];
  const html = await letterHtml(letter, size);
  const { uri } = await Print.printToFileAsync({ html, width: page.w, height: page.h });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `Lettre ${pad3(letter.number)}` });
}

export async function exportImage(ref: RefObject<ViewInstance | null>, letter: Letter) {
  if (!ref.current) return;
  const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile', fileName: `lettre-${pad3(letter.number)}` });
  await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: `Lettre ${pad3(letter.number)}` });
}

export async function exportMarkdown(letter: Letter) {
  const f = new File(Paths.cache, markdownName(letter));
  f.create({ overwrite: true });
  f.write(letterMarkdown(letter));
  await Sharing.shareAsync(f.uri, { mimeType: 'text/markdown', UTI: 'net.daringfireball.markdown', dialogTitle: `Lettre ${pad3(letter.number)}` });
}
