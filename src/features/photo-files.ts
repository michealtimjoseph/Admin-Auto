import { Directory, File, Paths } from 'expo-file-system';

import { newId } from './model';

const photoDirectory = () => new Directory(Paths.document, 'vehicle-photos');

export function vehiclePhotoUri(photo?: string) {
  return photo ? new File(photoDirectory(), photo).uri : undefined;
}

export async function storeVehiclePhoto(uri: string) {
  const source = new File(uri);
  const directory = photoDirectory();
  directory.create({ idempotent: true });
  const name = newId() + source.extension;
  try {
    await source.copy(new File(directory, name));
    return name;
  } catch (error) {
    discardVehiclePhoto(name);
    throw error;
  }
}

export function discardVehiclePhoto(photo?: string) {
  if (!photo) return;
  try {
    const file = new File(photoDirectory(), photo);
    if (file.exists) file.delete();
  } catch {
    // A cleanup failure must not undo a saved vehicle record.
  }
}
