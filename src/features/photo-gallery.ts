import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

let galleryOpen = false;

export function isPhotoGalleryOpen() {
  return galleryOpen;
}

export async function pickPhoto(quality = 0.8): Promise<{ uri: string } | { denied: true; canAskAgain: boolean } | null> {
  if (galleryOpen) return null;
  galleryOpen = Platform.OS !== 'web';
  try {
    // Android's system picker grants access to the selected photo.
    if (Platform.OS === 'ios') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return { denied: true, canAskAgain: permission.canAskAgain };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality,
      base64: Platform.OS === 'web',
    });
    if (result.canceled) return null;
    const asset = result.assets[0];
    if (!asset) return null;
    if (Platform.OS !== 'web') return { uri: asset.uri };

    try {
      if (asset.width === 0 || asset.height === 0 || !asset.base64 || !asset.mimeType?.startsWith('image/')) {
        throw new Error('Unsupported image');
      }
      return { uri: `data:${asset.mimeType};base64,${asset.base64}` };
    } finally {
      URL.revokeObjectURL(asset.uri);
    }
  } finally {
    galleryOpen = false;
  }
}
