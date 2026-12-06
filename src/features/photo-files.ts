import { Directory, File, Paths } from 'expo-file-system';

import { newId } from './model';

type PhotoFolder = 'vehicle-photos' | 'account-photos';
const photoDirectory = (folder: PhotoFolder) => new Directory(Paths.document, folder);

export function photoUri(photo?: string, folder: PhotoFolder = 'vehicle-photos') {
  return photo ? new File(photoDirectory(folder), photo).uri : undefined;
}

export async function storePhoto(uri: string, folder: PhotoFolder = 'vehicle-photos') {
  const source = new File(uri);
  const directory = photoDirectory(folder);
  directory.create({ idempotent: true });
  const name = newId() + source.extension;
  try {
    await source.copy(new File(directory, name));
    return name;
  } catch (error) {
    discardPhoto(name, folder);
    throw error;
  }
}

export function discardPhoto(photo?: string, folder: PhotoFolder = 'vehicle-photos') {
  if (!photo) return;
  try {
    const file = new File(photoDirectory(folder), photo);
    if (file.exists) file.delete();
  } catch {
    // A cleanup failure must not undo a saved record.
  }
}
