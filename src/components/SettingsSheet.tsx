import * as Haptics from 'expo-haptics';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACE, THEMES, TYPE, type Palette } from '../theme';
import type { ThemeKey } from '../types';
import { Icon as Feather } from './Icon';

const THEME_KEYS: ThemeKey[] = ['peach', 'mint', 'lavender', 'butter', 'sky'];

type Props = {
  visible: boolean;
  currentTheme: ThemeKey;
  palette: Palette;
  onClose: () => void;
  onSelectTheme: (theme: ThemeKey) => void;
};

export function SettingsSheet({ visible, currentTheme, palette, onClose, onSelectTheme }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }]} onPress={onClose} />

        <View style={[styles.sheet, { backgroundColor: palette.surface }]}>
          <View style={[styles.handle, { backgroundColor: palette.borderStrong }]} />

          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[TYPE.title, { color: palette.text }]}>Chọn màu giao diện</Text>
              <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                Chọn tông màu pastel bạn thích ✨
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: palette.surfaceSoft }]}
              accessibilityLabel="Đóng"
            >
              <Feather name="x" size={18} color={palette.text} />
            </Pressable>
          </View>

          <View style={styles.grid}>
            {THEME_KEYS.map((key) => {
              const t = THEMES[key];
              const active = currentTheme === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    onSelectTheme(key);
                  }}
                  style={({ pressed }) => [
                    styles.themeCard,
                    {
                      backgroundColor: t.primarySoft,
                      borderColor: active ? t.primary : t.border,
                      borderWidth: active ? 2 : 1,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View style={[styles.swatchDot, { backgroundColor: t.primary }]}>
                    {active && <Feather name="check" size={14} color="#FFFFFF" />}
                  </View>
                  <Text style={[TYPE.bodyStrong, { color: t.primaryStrong }]}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.sm,
    paddingBottom: SPACE.xl + 12,
  },
  handle: {
    width: 42,
    height: 4.5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: SPACE.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    marginBottom: SPACE.lg,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.sm,
  },
  themeCard: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    paddingVertical: 14,
    paddingHorizontal: SPACE.md,
    borderRadius: RADIUS.md,
  },
  swatchDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
