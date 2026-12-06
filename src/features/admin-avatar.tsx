import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, Type } from './ui';

export function AdminAvatar({ name, uri, size = 64 }: { name: string; uri?: string; size?: number }) {
  const [failedUri, setFailedUri] = useState<string>();
  const initials = name.trim().split(/\s+/).slice(0, 2)
    .map(word => Array.from(word)[0] ?? '').join('').toUpperCase();

  return <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
    {uri && uri !== failedUri
      ? <Image source={{ uri }} style={StyleSheet.absoluteFill} cachePolicy="memory" contentFit="cover" onError={() => setFailedUri(uri)} />
      : <Type weight="bold" style={{ color: colors.purple, fontSize: Math.round(size * 0.36) }}>{initials || 'A'}</Type>}
  </View>;
}

const styles = StyleSheet.create({
  avatar: { backgroundColor: colors.lavender, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
