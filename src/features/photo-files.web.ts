export function vehiclePhotoUri(photo?: string) {
  return photo;
}

export async function storeVehiclePhoto(uri: string) {
  return uri;
}

export function discardVehiclePhoto(_photo?: string) {
  // In the browser preview photos are kept in memory with the vehicle records.
}
