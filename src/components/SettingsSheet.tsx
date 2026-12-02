import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import type { ReminderSettings, ThemeKey } from '../types';
import {
  getPushSupportState,
  sendTestPush,
  syncReminderPush,
  type PushSupportState,
} from '../utils/notifications';
import { pad2 } from '../utils/time';
import { Icon as Feather } from './Icon';
import { TimeWheelPicker } from './TimePickerRow';

const THEME_KEYS: ThemeKey[] = ['peach', 'mint', 'lavender', 'butter', 'sky'];

const QUICK_TIMES = [
  { label: '08:00', hour: 8, minute: 0 },
  { label: '12:00', hour: 12, minute: 0 },
  { label: '18:00', hour: 18, minute: 0 },
  { label: '20:00', hour: 20, minute: 0 },
  { label: '21:00', hour: 21, minute: 0 },
  { label: '22:00', hour: 22, minute: 0 },
];

const DEFAULT_TITLE = 'Nhắc chấm công 🌸';
const DEFAULT_MESSAGE = 'Đến giờ chấm công hôm nay rồi, đừng quên ghi lại nha!';

type Props = {
  visible: boolean;
  currentTheme: ThemeKey;
  reminder: ReminderSettings;
  palette: Palette;
  onClose: () => void;
  onSelectTheme: (theme: ThemeKey) => void;
  onUpdateReminder: (next: ReminderSettings) => void;
  onNotify: (msg: string) => void;
};

export function SettingsSheet({
  visible,
  currentTheme,
  reminder,
  palette,
  onClose,
  onSelectTheme,
  onUpdateReminder,
  onNotify,
}: Props) {
  const [hour, setHour] = useState(reminder.hour);
  const [minute, setMinute] = useState(reminder.minute);
  const [title, setTitle] = useState(reminder.title);
  const [message, setMessage] = useState(reminder.message);
  const [busy, setBusy] = useState<'toggle' | 'save' | 'test' | null>(null);
  const [supportInfo, setSupportInfo] = useState<{ state: PushSupportState; detail?: string } | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 3500);
    return () => clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    if (!visible) {
      setFeedback(null);
      return;
    }
    getPushSupportState()
      .then((info) => setSupportInfo(info))
      .catch(() => setSupportInfo(null));
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    setHour(reminder.hour);
    setMinute(reminder.minute);
    setTitle(reminder.title);
    setMessage(reminder.message);
  }, [visible, reminder.hour, reminder.minute, reminder.title, reminder.message]);

  const buildDraft = (enabled: boolean): ReminderSettings => ({
    enabled,
    hour,
    minute,
    title: title.trim() || DEFAULT_TITLE,
    message: message.trim() || DEFAULT_MESSAGE,
  });

  const isDirty =
    hour !== reminder.hour ||
    minute !== reminder.minute ||
    (title.trim() || DEFAULT_TITLE) !== reminder.title ||
    (message.trim() || DEFAULT_MESSAGE) !== reminder.message;

  const handleToggleEnabled = async () => {
    if (busy) return;
    Haptics.selectionAsync().catch(() => {});
    const targetEnabled = !reminder.enabled;
    const next = buildDraft(targetEnabled);

    setBusy('toggle');
    try {
      const result = await syncReminderPush(next);
      if (result.ok) {
        onUpdateReminder(next);
        setFeedback({ ok: true, text: result.message });
        onNotify(result.message);
        if (result.supportState) {
          setSupportInfo({ state: result.supportState });
        }
      } else {
        if (result.supportState) {
          setSupportInfo({ state: result.supportState, detail: result.message });
        }
        setFeedback({ ok: false, text: result.message });
        onNotify(result.message);
      }
    } finally {
      setBusy(null);
    }
  };

  const handleSaveChanges = async () => {
    if (busy) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const next = buildDraft(reminder.enabled);
    setTitle(next.title);
    setMessage(next.message);

    if (!reminder.enabled) {
      onUpdateReminder(next);
      const msg = 'Đã lưu giờ & nội dung (đang tắt thông báo)';
      setFeedback({ ok: true, text: msg });
      onNotify(msg);
      return;
    }

    setBusy('save');
    try {
      const result = await syncReminderPush(next);
      if (result.ok) {
        onUpdateReminder(next);
        setFeedback({ ok: true, text: result.message });
        onNotify(result.message);
      } else {
        setFeedback({ ok: false, text: result.message });
        onNotify(result.message);
      }
    } finally {
      setBusy(null);
    }
  };

  const handleSendTest = async () => {
    if (busy) return;
    Haptics.selectionAsync().catch(() => {});
    const draft = buildDraft(reminder.enabled);
    setBusy('test');
    try {
      const result = await sendTestPush(draft);
      if (result.supportState && !result.ok) {
        setSupportInfo({ state: result.supportState, detail: result.message });
      }
      setFeedback({ ok: result.ok, text: result.message });
      onNotify(result.message);
    } finally {
      setBusy(null);
    }
  };

  const showHint =
    supportInfo && supportInfo.state !== 'ready' && Boolean(supportInfo.detail);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }]}
          onPress={onClose}
        />

        <View style={[styles.sheet, { backgroundColor: palette.surface }]}>
          <View style={[styles.handle, { backgroundColor: palette.borderStrong }]} />

          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[TYPE.title, { color: palette.text }]}>Cài đặt</Text>
              <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                Thông báo nhắc hàng ngày & màu giao diện ✨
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

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollBody}
          >
            {/* Section 1: Daily Push Notification */}
            <View style={[styles.sectionCard, { backgroundColor: palette.bg, borderColor: palette.border }]}>
              <View style={styles.toggleRow}>
                <View
                  style={[
                    styles.bellBadge,
                    { backgroundColor: reminder.enabled ? palette.lendSoft : palette.surfaceSoft },
                  ]}
                >
                  <Feather
                    name={reminder.enabled ? 'bell' : 'bell-off'}
                    size={18}
                    color={reminder.enabled ? palette.lend : palette.textMuted}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={[TYPE.bodyStrong, { color: palette.text }]}>
                    Thông báo đẩy mỗi ngày
                  </Text>
                  <Text style={[TYPE.caption, { color: reminder.enabled ? palette.lend : palette.textMuted }]}>
                    {reminder.enabled
                      ? `Đang bật · ${pad2(reminder.hour)}:${pad2(reminder.minute)} hàng ngày`
                      : 'Đang tắt · Không gửi thông báo'}
                  </Text>
                </View>

                <Pressable
                  onPress={handleToggleEnabled}
                  disabled={busy !== null}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: reminder.enabled }}
                  style={[
                    styles.switchTrack,
                    {
                      backgroundColor: reminder.enabled ? palette.lend : palette.borderStrong,
                      opacity: busy === 'toggle' ? 0.65 : 1,
                    },
                  ]}
                >
                  {busy === 'toggle' ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <View
                      style={[
                        styles.switchThumb,
                        { alignSelf: reminder.enabled ? 'flex-end' : 'flex-start' },
                      ]}
                    />
                  )}
                </Pressable>
              </View>

              {showHint && (
                <View
                  style={[
                    styles.hintBox,
                    { backgroundColor: palette.primarySoft, borderColor: palette.borderStrong },
                  ]}
                >
                  <Text style={[TYPE.caption, { color: palette.primaryStrong }]}>
                    {supportInfo?.detail}
                  </Text>
                </View>
              )}

              {/* Time selector (swipe wheel like shift time picker) */}
              <View style={styles.fieldGroup}>
                <Text style={[TYPE.captionStrong, { color: palette.textMuted }]}>
                  Giờ thông báo hàng ngày
                </Text>

                <TimeWheelPicker
                  hour={hour}
                  minute={minute}
                  onChangeHour={setHour}
                  onChangeMinute={setMinute}
                  palette={palette}
                  cardBg={palette.surface}
                  compact
                />

                <View style={styles.chipRow}>
                  {QUICK_TIMES.map((qt) => {
                    const active = hour === qt.hour && minute === qt.minute;
                    return (
                      <Pressable
                        key={qt.label}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setHour(qt.hour);
                          setMinute(qt.minute);
                        }}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? palette.primarySoft : palette.surface,
                            borderColor: active ? palette.primary : palette.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            TYPE.captionStrong,
                            { color: active ? palette.primaryStrong : palette.textMuted },
                          ]}
                        >
                          {qt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Title & custom message */}
              <View style={styles.fieldGroup}>
                <Text style={[TYPE.captionStrong, { color: palette.textMuted }]}>
                  Tiêu đề thông báo
                </Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder={DEFAULT_TITLE}
                  placeholderTextColor={palette.textMuted}
                  maxLength={80}
                  style={[
                    TYPE.body,
                    styles.textInput,
                    { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text },
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[TYPE.captionStrong, { color: palette.textMuted }]}>
                  Nội dung thông báo
                </Text>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  placeholder="Nhập lời nhắc bạn muốn hiện mỗi ngày..."
                  placeholderTextColor={palette.textMuted}
                  multiline
                  maxLength={240}
                  style={[
                    TYPE.body,
                    styles.textInput,
                    styles.multilineInput,
                    { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text },
                  ]}
                />
              </View>

              {feedback && (
                <View
                  style={[
                    styles.feedbackBox,
                    {
                      backgroundColor: feedback.ok ? palette.lendSoft : palette.borrowSoft,
                      borderColor: feedback.ok ? palette.lend : palette.borrow,
                    },
                  ]}
                >
                  <Feather
                    name={feedback.ok ? 'check-circle' : 'bell-off'}
                    size={15}
                    color={feedback.ok ? palette.lend : palette.borrow}
                  />
                  <Text
                    style={[
                      TYPE.captionStrong,
                      { flex: 1, color: feedback.ok ? palette.lend : palette.borrow },
                    ]}
                  >
                    {feedback.text}
                  </Text>
                </View>
              )}

              <View style={styles.actionRow}>
                {isDirty && (
                  <Pressable
                    onPress={handleSaveChanges}
                    disabled={busy !== null}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      {
                        backgroundColor: palette.primary,
                        opacity: pressed || busy === 'save' ? 0.78 : 1,
                      },
                    ]}
                  >
                    {busy === 'save' ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Feather name="check" size={15} color="#FFFFFF" />
                        <Text style={[TYPE.captionStrong, { color: '#FFFFFF' }]}>
                          {reminder.enabled ? 'Cập nhật lịch' : 'Lưu nội dung'}
                        </Text>
                      </>
                    )}
                  </Pressable>
                )}

                <Pressable
                  onPress={handleSendTest}
                  disabled={busy !== null}
                  style={({ pressed }) => [
                    styles.testBtn,
                    {
                      backgroundColor: palette.surface,
                      borderColor: palette.borderStrong,
                      opacity: pressed || busy === 'test' ? 0.75 : 1,
                    },
                  ]}
                >
                  {busy === 'test' ? (
                    <ActivityIndicator size="small" color={palette.primaryStrong} />
                  ) : (
                    <>
                      <Feather name="send" size={14} color={palette.primaryStrong} />
                      <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>
                        Gửi thử
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>

            {/* Section 2: Pastel Theme Picker */}
            <View style={styles.themeSection}>
              <Text style={[TYPE.bodyStrong, { color: palette.text }]}>Màu giao diện</Text>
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
    maxHeight: '88%',
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.sm,
    paddingBottom: SPACE.lg,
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
  scrollBody: {
    gap: SPACE.lg,
    paddingBottom: SPACE.lg,
  },
  sectionCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.2,
    padding: SPACE.md,
    gap: SPACE.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  bellBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchTrack: {
    width: 52,
    height: 30,
    borderRadius: 15,
    padding: 3,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  hintBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 8,
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 9,
  },
  fieldGroup: {
    gap: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  textInput: {
    borderRadius: RADIUS.md,
    borderWidth: 1.2,
    paddingHorizontal: SPACE.md,
    paddingVertical: 10,
  },
  multilineInput: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: SPACE.md,
    borderRadius: RADIUS.md,
  },
  testBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: SPACE.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.2,
  },
  themeSection: {
    gap: SPACE.sm,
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
    paddingVertical: 12,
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
