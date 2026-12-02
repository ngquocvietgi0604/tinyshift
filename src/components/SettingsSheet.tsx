import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { RADIUS, SPACE, THEMES, TYPE, type Palette } from '../theme';
import type { AppState, QuickPreset, Settings, ThemeKey } from '../types';
import { exportJsonBackup } from '../utils/exportFiles';
import { formatTime, formatVnd, parseVndInput } from '../utils/time';

const THEME_KEYS: ThemeKey[] = ['peach', 'mint', 'lavender'];

type Props = {
  visible: boolean;
  state: AppState;
  palette: Palette;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<Settings>) => void;
  onAddPreset: (input: Omit<QuickPreset, 'id'>) => void;
  onDeletePreset: (id: string) => void;
  onImportState: (raw: unknown) => void;
  onNotify: (msg: string) => void;
};

export function SettingsSheet({
  visible,
  state,
  palette,
  onClose,
  onUpdateSettings,
  onAddPreset,
  onDeletePreset,
  onImportState,
  onNotify,
}: Props) {
  const { settings } = state;
  const [rateText, setRateText] = useState(settings.hourlyRate > 0 ? String(settings.hourlyRate) : '');
  const [nameText, setNameText] = useState(settings.userName);
  const [showRestoreBox, setShowRestoreBox] = useState(false);
  const [restoreJson, setRestoreJson] = useState('');

  // Quick add preset state
  const [newPresetLabel, setNewPresetLabel] = useState('');
  const [newPresetStart, setNewPresetStart] = useState('08:00');
  const [newPresetEnd, setNewPresetEnd] = useState('12:00');

  useEffect(() => {
    if (!visible) return;
    setRateText(settings.hourlyRate > 0 ? String(settings.hourlyRate) : '');
    setNameText(settings.userName);
    setShowRestoreBox(false);
    setRestoreJson('');
  }, [visible, settings.hourlyRate, settings.userName]);

  const handleSaveProfile = () => {
    const parsedRate = parseVndInput(rateText);
    onUpdateSettings({ hourlyRate: parsedRate, userName: nameText.trim() });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onNotify('Đã lưu cài đặt ✨');
  };

  const parseHHMM = (raw: string): number | null => {
    const match = raw.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;
    const h = Number.parseInt(match[1], 10);
    const m = Number.parseInt(match[2], 10);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  };

  const handleAddPreset = () => {
    const s = parseHHMM(newPresetStart);
    const e = parseHHMM(newPresetEnd);
    if (s === null || e === null || s === e) {
      onNotify('Nhập giờ dạng HH:MM (VD 08:30) nhé!');
      return;
    }
    onAddPreset({
      label: newPresetLabel.trim() || 'Ca mới',
      startMinutes: s,
      endMinutes: e,
    });
    setNewPresetLabel('');
    onNotify('Đã thêm mẫu ca nhanh ✨');
  };

  const handleExportBackup = async () => {
    const res = await exportJsonBackup(state);
    if (res === 'ok') onNotify('Đã xuất file sao lưu JSON ✨');
    else onNotify('Không thể chia sẻ file sao lưu.');
  };

  const handleRestoreFromText = () => {
    try {
      const parsed = JSON.parse(restoreJson) as unknown;
      onImportState(parsed);
      setShowRestoreBox(false);
      setRestoreJson('');
      onNotify('Đã khôi phục dữ liệu thành công 🌸');
    } catch {
      onNotify('Mã JSON sao lưu không hợp lệ!');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }]} onPress={onClose} />

        <View style={[styles.sheet, { backgroundColor: palette.surface }]}>
          <View style={[styles.handle, { backgroundColor: palette.borderStrong }]} />

          <View style={styles.header}>
            <Text style={[TYPE.title, { color: palette.text, flex: 1 }]}>Cài đặt TinyShift</Text>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: palette.surfaceSoft }]}
            >
              <Feather name="x" size={18} color={palette.text} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
          >
            {/* Theme picker */}
            <View style={styles.block}>
              <Text style={[TYPE.heading, { color: palette.text }]}>Màu Pastel Cute</Text>
              <View style={styles.themeRow}>
                {THEME_KEYS.map((key) => {
                  const t = THEMES[key];
                  const active = settings.theme === key;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        onUpdateSettings({ theme: key });
                      }}
                      style={[
                        styles.themeChip,
                        {
                          backgroundColor: t.primarySoft,
                          borderColor: active ? t.primary : t.border,
                          borderWidth: active ? 2 : 1,
                        },
                      ]}
                    >
                      <View style={[styles.swatchDot, { backgroundColor: t.primary }]} />
                      <Text style={[TYPE.captionStrong, { color: t.primaryStrong }]}>{t.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Rate & Name */}
            <View style={styles.block}>
              <Text style={[TYPE.heading, { color: palette.text }]}>Lương & Thông tin bảng công</Text>
              <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                Để trống hoặc 0 nếu bạn chỉ muốn đếm tổng giờ làm.
              </Text>

              <TextInput
                value={rateText}
                onChangeText={setRateText}
                keyboardType="number-pad"
                placeholder="Lương theo giờ (VD: 25000)"
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  TYPE.body,
                  { backgroundColor: palette.bg, borderColor: palette.border, color: palette.text },
                ]}
              />
              {parseVndInput(rateText) > 0 && (
                <Text style={[TYPE.caption, { color: palette.primaryStrong }]}>
                  Đơn giá: {formatVnd(parseVndInput(rateText))} / giờ
                </Text>
              )}

              <TextInput
                value={nameText}
                onChangeText={setNameText}
                placeholder="Tên của bạn (in lên Excel & Ảnh, tuỳ chọn)"
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  TYPE.body,
                  { backgroundColor: palette.bg, borderColor: palette.border, color: palette.text },
                ]}
              />

              <Pressable
                onPress={handleSaveProfile}
                style={[styles.saveBtn, { backgroundColor: palette.primary }]}
              >
                <Text style={[TYPE.button, { color: palette.onPrimary }]}>Lưu thông tin</Text>
              </Pressable>
            </View>

            {/* Quick Presets */}
            <View style={styles.block}>
              <Text style={[TYPE.heading, { color: palette.text }]}>Mẫu ca bấm nhanh</Text>
              <View style={styles.presetList}>
                {settings.quickPresets.map((p) => (
                  <View
                    key={p.id}
                    style={[styles.presetRow, { backgroundColor: palette.bg, borderColor: palette.border }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[TYPE.bodyStrong, { color: palette.text }]}>{p.label}</Text>
                      <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                        {formatTime(p.startMinutes)} → {formatTime(p.endMinutes)}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => onDeletePreset(p.id)}
                      style={[styles.trashBtn, { backgroundColor: palette.dangerSoft }]}
                    >
                      <Feather name="trash-2" size={14} color={palette.danger} />
                    </Pressable>
                  </View>
                ))}
              </View>

              <View style={styles.addPresetRow}>
                <TextInput
                  value={newPresetLabel}
                  onChangeText={setNewPresetLabel}
                  placeholder="Tên ca"
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.miniInput,
                    { flex: 1.3, backgroundColor: palette.bg, borderColor: palette.border, color: palette.text },
                  ]}
                />
                <TextInput
                  value={newPresetStart}
                  onChangeText={setNewPresetStart}
                  placeholder="08:00"
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.miniInput,
                    { flex: 0.9, backgroundColor: palette.bg, borderColor: palette.border, color: palette.text },
                  ]}
                />
                <TextInput
                  value={newPresetEnd}
                  onChangeText={setNewPresetEnd}
                  placeholder="12:00"
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.miniInput,
                    { flex: 0.9, backgroundColor: palette.bg, borderColor: palette.border, color: palette.text },
                  ]}
                />
                <Pressable
                  onPress={handleAddPreset}
                  style={[styles.plusBtn, { backgroundColor: palette.primarySoft }]}
                >
                  <Feather name="plus" size={18} color={palette.primaryStrong} />
                </Pressable>
              </View>
            </View>

            {/* Offline Backup */}
            <View style={styles.block}>
              <Text style={[TYPE.heading, { color: palette.text }]}>Sao lưu dữ liệu (Offline)</Text>
              <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                Dữ liệu nằm hoàn toàn trên máy bạn. Xuất file JSON để lưu giữ khi đổi điện thoại.
              </Text>
              <View style={styles.backupRow}>
                <Pressable
                  onPress={handleExportBackup}
                  style={[styles.backupBtn, { backgroundColor: palette.surfaceSoft }]}
                >
                  <Feather name="download" size={15} color={palette.primaryStrong} />
                  <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>Xuất JSON</Text>
                </Pressable>
                <Pressable
                  onPress={() => setShowRestoreBox((v) => !v)}
                  style={[styles.backupBtn, { backgroundColor: palette.surfaceSoft }]}
                >
                  <Feather name="upload" size={15} color={palette.primaryStrong} />
                  <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>Khôi phục</Text>
                </Pressable>
              </View>

              {showRestoreBox && (
                <View style={{ gap: SPACE.sm }}>
                  <TextInput
                    value={restoreJson}
                    onChangeText={setRestoreJson}
                    multiline
                    numberOfLines={4}
                    placeholder="Dán nội dung file TinyShift_Backup.json vào đây..."
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.input,
                      TYPE.caption,
                      {
                        minHeight: 84,
                        textAlignVertical: 'top',
                        backgroundColor: palette.bg,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={handleRestoreFromText}
                    style={[styles.saveBtn, { backgroundColor: palette.lend }]}
                  >
                    <Text style={[TYPE.button, { color: '#FFFFFF' }]}>Áp dụng dữ liệu sao lưu</Text>
                  </Pressable>
                </View>
              )}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.sm,
    paddingBottom: SPACE.xl,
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
    marginBottom: SPACE.md,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: SPACE.lg,
    paddingBottom: SPACE.xl,
  },
  block: {
    gap: SPACE.sm,
  },
  themeRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  themeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  swatchDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  input: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACE.md,
    paddingVertical: 10,
  },
  saveBtn: {
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  presetList: {
    gap: 6,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACE.md,
    paddingVertical: 9,
  },
  trashBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPresetRow: {
    flexDirection: 'row',
    gap: 6,
  },
  miniInput: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    fontSize: 13,
  },
  plusBtn: {
    width: 38,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backupRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  backupBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
  },
});
