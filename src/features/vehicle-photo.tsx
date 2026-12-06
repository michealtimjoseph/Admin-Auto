import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, Icon } from './ui';

export function VehiclePhoto({ uri, label, thumbnail = false }: { uri?: string; label?: string; thumbnail?: boolean }) {
  const [failedUri, setFailedUri] = useState<string>();
  return <View style={[styles.frame, thumbnail && styles.thumbnail]}>
    {uri && failedUri !== uri
      ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory"
        accessible={!!label} accessibilityLabel={label} onError={() => setFailedUri(uri)} />
      : <Icon name="car" size={thumbnail ? 28 : 41} color={colors.purple} />}
  </View>;
}

const styles = StyleSheet.create({
  frame: { width: '100%', maxWidth: 540, aspectRatio: 16 / 9, backgroundColor: colors.lavender, borderRadius: 13, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  thumbnail: { width: 52, height: 52, aspectRatio: 1 },
});
