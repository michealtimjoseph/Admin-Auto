export function photoUri(photo?: string, _folder?: string) {
  return photo;
}

export async function storePhoto(uri: string, _folder?: string) {
  return uri;
}

export function discardPhoto(_photo?: string, _folder?: string) {
  // In the browser preview photos are kept in memory with the workspace records.
}
