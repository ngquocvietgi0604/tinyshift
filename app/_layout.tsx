import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SplashIntro } from '../src/components/SplashIntro';
import { TinyShiftProvider, useTinyShift } from '../src/store/store';
import { FONT } from '../src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const FONT_FILES = {
  [FONT.regular]: require('../assets/fonts/BeVietnamPro-Regular.ttf'),
  [FONT.medium]: require('../assets/fonts/BeVietnamPro-Medium.ttf'),
  [FONT.semibold]: require('../assets/fonts/BeVietnamPro-SemiBold.ttf'),
  [FONT.bold]: require('../assets/fonts/BeVietnamPro-Bold.ttf'),
  [FONT.extrabold]: require('../assets/fonts/BeVietnamPro-ExtraBold.ttf'),
};

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <TinyShiftProvider>
        <AppShell />
      </TinyShiftProvider>
    </SafeAreaProvider>
  );
}

function AppShell() {
  const { ready, palette } = useTinyShift();
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  const [introDone, setIntroDone] = useState(false);
  const done = ready && (fontsLoaded || fontError !== null);

  useEffect(() => {
    if (done) SplashScreen.hideAsync().catch(() => {});
  }, [done]);

  const handleIntroFinish = useCallback(() => setIntroDone(true), []);

  if (!done) return null;

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
        <Stack.Screen name="index" />
      </Stack>
      {!introDone && <SplashIntro palette={palette} onFinish={handleIntroFinish} />}
    </View>
  );
}

