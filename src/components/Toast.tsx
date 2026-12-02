import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACE, TYPE, type Palette } from '../theme';

type Props = {
  message: string | null;
  palette: Palette;
};

export function Toast({ message, palette }: Props) {
  if (!message) return null;
  return (
    <View pointerEvents="none" style={styles.wrap}>
      <View style={[styles.pill, { backgroundColor: palette.text }]}>
        <Feather name="check-circle" size={16} color={palette.accent} />
        <Text style={[TYPE.captionStrong, { color: '#FFFFFF' }]}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: SPACE.lg,
    right: SPACE.lg,
    bottom: 28,
    alignItems: 'center',
    zIndex: 50,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
});
