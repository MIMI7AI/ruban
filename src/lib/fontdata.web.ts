import { Asset } from 'expo-asset';

let cache: string | null = null;

/** Police de l'encre en base64, pour l'intégrer au PDF (version web). */
export async function inkFontBase64(): Promise<string> {
  if (cache) return cache;
  const asset = Asset.fromModule(require('@expo-google-fonts/special-elite/400Regular/SpecialElite_400Regular.ttf'));
  const buf = new Uint8Array(await (await fetch(asset.uri)).arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  cache = btoa(bin);
  return cache;
}
