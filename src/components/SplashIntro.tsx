import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { FONT, TYPE, type Palette } from '../theme';

const LOGO_SOURCE = require('../../assets/logo/icon.png');
const USE_NATIVE = Platform.OS !== 'web';

type Props = {
  palette: Palette;
  onFinish: () => void;
};

export function SplashIntro({ palette, onFinish }: Props) {
  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const overlayScale = useRef(new Animated.Value(1)).current;

  const translateY = useRef(new Animated.Value(12)).current;
  const scaleX = useRef(new Animated.Value(0.75)).current;
  const scaleY = useRef(new Animated.Value(0.75)).current;
  const shadowScale = useRef(new Animated.Value(0.6)).current;
  const shadowOpacity = useRef(new Animated.Value(0.18)).current;

  const textOpacity = useRef(new Animated.Value(0)).current;
  const textY = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    const hop = (height: number, upMs: number, downMs: number) =>
      Animated.sequence([
        // Anticipation squash
        Animated.parallel([
          Animated.timing(scaleX, {
            toValue: 1.09,
            duration: 75,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(scaleY, {
            toValue: 0.89,
            duration: 75,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(shadowScale, {
            toValue: 1.12,
            duration: 75,
            useNativeDriver: USE_NATIVE,
          }),
        ]),
        // Jump up + stretch
        Animated.parallel([
          Animated.timing(translateY, {
            toValue: -height,
            duration: upMs,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(scaleX, {
            toValue: 0.93,
            duration: upMs,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(scaleY, {
            toValue: 1.09,
            duration: upMs,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(shadowScale, {
            toValue: 0.68,
            duration: upMs,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(shadowOpacity, {
            toValue: 0.08,
            duration: upMs,
            useNativeDriver: USE_NATIVE,
          }),
        ]),
        // Land + soft squash
        Animated.parallel([
          Animated.timing(translateY, {
            toValue: 0,
            duration: downMs,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(scaleX, {
            toValue: 1.07,
            duration: downMs,
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(scaleY, {
            toValue: 0.91,
            duration: downMs,
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(shadowScale, {
            toValue: 1.08,
            duration: downMs,
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(shadowOpacity, {
            toValue: 0.18,
            duration: downMs,
            useNativeDriver: USE_NATIVE,
          }),
        ]),
        // Settle back
        Animated.parallel([
          Animated.timing(scaleX, {
            toValue: 1,
            duration: 90,
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(scaleY, {
            toValue: 1,
            duration: 90,
            useNativeDriver: USE_NATIVE,
          }),
          Animated.timing(shadowScale, {
            toValue: 1,
            duration: 90,
            useNativeDriver: USE_NATIVE,
          }),
        ]),
      ]);

    const anim = Animated.sequence([
      // Pop-in logo + title
      Animated.parallel([
        Animated.spring(scaleX, {
          toValue: 1,
          friction: 5,
          tension: 120,
          useNativeDriver: USE_NATIVE,
        }),
        Animated.spring(scaleY, {
          toValue: 1,
          friction: 5,
          tension: 120,
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 220,
          easing: Easing.out(Easing.back(1.4)),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(shadowScale, {
          toValue: 1,
          duration: 220,
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 280,
          delay: 80,
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(textY, {
          toValue: 0,
          duration: 280,
          delay: 80,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE,
        }),
      ]),
      // Cute double bounce ("nảy nảy")
      hop(26, 175, 165),
      hop(15, 140, 130),
      Animated.delay(140),
      // Smooth fade into home screen
      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 280,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(overlayScale, {
          toValue: 1.05,
          duration: 280,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE,
        }),
      ]),
    ]);

    anim.start(({ finished }) => {
      if (finished) onFinish();
    });

    return () => {
      anim.stop();
    };
  }, [onFinish, overlayOpacity, overlayScale, scaleX, scaleY, shadowOpacity, shadowScale, textOpacity, textY, translateY]);

  return (
    <Animated.View
      pointerEvents="auto"
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        {
          backgroundColor: '#FFEFE2',
          opacity: overlayOpacity,
          transform: [{ scale: overlayScale }],
        },
      ]}
    >
      <View style={styles.center}>
        <View style={styles.mascotStage}>
          <Animated.View
            style={[
              styles.logoFrame,
              {
                borderColor: palette.border,
                transform: [{ translateY }, { scaleX }, { scaleY }],
              },
            ]}
          >
            <Image source={LOGO_SOURCE} style={styles.logo} resizeMode="cover" />
          </Animated.View>

          <Animated.View
            style={[
              styles.groundShadow,
              {
                opacity: shadowOpacity,
                transform: [{ scaleX: shadowScale }],
              },
            ]}
          />
        </View>

        <Animated.View
          style={[
            styles.textWrap,
            {
              opacity: textOpacity,
              transform: [{ translateY: textY }],
            },
          ]}
        >
          <Text style={[styles.brandTitle, { color: palette.text }]}>TinyShift</Text>
          <Text style={[TYPE.caption, { color: palette.textMuted }]}>
            Ghi công nhẹ nhàng mỗi ngày ✨
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    gap: 18,
  },
  mascotStage: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: 170,
  },
  logoFrame: {
    width: 132,
    height: 132,
    borderRadius: 34,
    borderWidth: 2.5,
    overflow: 'hidden',
    backgroundColor: '#FFEFE2',
    shadowColor: '#8B5E4B',
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  groundShadow: {
    width: 86,
    height: 14,
    borderRadius: 99,
    backgroundColor: '#8B5E4B',
    marginTop: 12,
  },
  textWrap: {
    alignItems: 'center',
    gap: 4,
  },
  brandTitle: {
    fontFamily: FONT.extrabold,
    fontSize: 28,
    letterSpacing: -0.5,
  },
});
