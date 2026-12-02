import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { Palette } from '../theme';

type Props = {
  palette: Palette;
  totalMinutes?: number;
  size?: number;
};

const LOGO_SRC = require('../../assets/logo/icon.png');

/** Cute Mochi Cat mascot avatar using TinyShift's custom logo. */
export function Mascot({ palette, size = 56 }: Props) {
  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
          borderColor: palette.borderStrong,
        },
      ]}
    >
      <Image source={LOGO_SRC} style={styles.img} resizeMode="cover" />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    borderWidth: 1.5,
    backgroundColor: '#FFEFE2',
  },
  img: {
    width: '100%',
    height: '100%',
  },
});
