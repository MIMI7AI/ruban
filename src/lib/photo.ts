// Tampon photo : choisir une image et la garder dans les fichiers de l'appli.
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { uuid } from './id';

export async function pickStampPhoto(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 0.8,
  });
  if (res.canceled || !res.assets?.length) return null;
  const src = res.assets[0].uri;
  if (Platform.OS === 'web') return src;
  const dir = new Directory(Paths.document, 'photos');
  dir.create({ idempotent: true, intermediates: true });
  const dest = new File(dir, `${uuid()}.jpg`);
  await new File(src).copy(dest);
  return dest.uri;
}

export function deletePhoto(uri: string | null | undefined) {
  if (!uri || Platform.OS === 'web') return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {}
}

export async function photoBase64(uri: string): Promise<string | null> {
  try {
    return await new File(uri).base64();
  } catch {
    return null;
  }
}
