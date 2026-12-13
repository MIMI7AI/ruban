import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

let cache: string | null = null;

/** Police de l'encre en base64, pour l'intégrer au PDF. */
export async function inkFontBase64(): Promise<string> {
  if (cache) return cache;
  const asset = Asset.fromModule(require('@expo-google-fonts/special-elite/400Regular/SpecialElite_400Regular.ttf'));
  await asset.downloadAsync();
  cache = await new File(asset.localUri ?? asset.uri).base64();
  return cache;
}
