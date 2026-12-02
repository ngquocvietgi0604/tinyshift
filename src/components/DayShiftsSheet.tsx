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
import { RADIUS, SPACE, TYPE, type Palette } from '../theme';
import type { LoanEntry, QuickPreset, ShiftEntry } from '../types';
import {
  formatDateVi,
  formatDurationCompact,
  formatDurationLong,
  formatSignedVnd,
  formatTime,
  isOvernightShift,
  shiftDurationMinutes,
  weekdayFullVi,
} from '../utils/time';
import { TimePickerRow } from './TimePickerRow';

type Props = {
  visible: boolean;
  dateKey: string | null;
  shifts: ShiftEntry[];
  loans: LoanEntry[];
  presets: QuickPreset[];
  palette: Palette;
  onClose: () => void;
  onAddShift: (input: { date: string; startMinutes: number; endMinutes: number; note: string }) => void;
  onUpdateShift: (shift: ShiftEntry) => void;
  onDeleteShift: (id: string) => void;
  onQuickAddLoanForDate: (dateKey: string) => void;
};

export function DayShiftsSheet({
  visible,
  dateKey,
  shifts,
  loans,
  presets,
  palette,
  onClose,
  onAddShift,
  onUpdateShift,
  onDeleteShift,
  onQuickAddLoanForDate,
}: Props) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [startMinutes, setStartMinutes] = useState(8 * 60);
  const [endMinutes, setEndMinutes] = useState(12 * 60);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!visible || !dateKey) return;
    setEditingId(null);
    setNote('');
    if (shifts.length === 0) {
      // Empty day: jump straight into adding the first shift
      const first = presets[0];
      setStartMinutes(first ? first.startMinutes : 8 * 60);
      setEndMinutes(first ? first.endMinutes : 12 * 60);
      setShowForm(true);
    } else {
      setShowForm(false);
    }
  }, [visible, dateKey]);

  if (!dateKey) return null;

  const dayTotalMinutes = shifts.reduce(
    (sum, s) => sum + shiftDurationMinutes(s.startMinutes, s.endMinutes),
    0,
  );

  const openNewForm = () => {
    setEditingId(null);
    // Smart default: suggest a slot after the last shift if possible
    const last = shifts[shifts.length - 1];
    if (last) {
      const nextStart = (last.endMinutes + 60) % 1440;
      const nextEnd = (nextStart + 240) % 1440;
      setStartMinutes(nextStart);
      setEndMinutes(nextEnd);
    } else {
      setStartMinutes(8 * 60);
      setEndMinutes(12 * 60);
    }
    setNote('');
    setShowForm(true);
  };

  const openEditForm = (shift: ShiftEntry) => {
    setEditingId(shift.id);
    setStartMinutes(shift.startMinutes);
    setEndMinutes(shift.endMinutes);
    setNote(shift.note);
    setShowForm(true);
  };

  const handleSave = () => {
    const dur = shiftDurationMinutes(startMinutes, endMinutes);
    if (dur <= 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (editingId) {
      const existing = shifts.find((s) => s.id === editingId);
      if (existing) {
        onUpdateShift({ ...existing, startMinutes, endMinutes, note });
      }
    } else {
      onAddShift({ date: dateKey, startMinutes, endMinutes, note });
    }
    setEditingId(null);
    setNote('');
    setShowForm(false);
  };

  const canSave = shiftDurationMinutes(startMinutes, endMinutes) > 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }]} onPress={onClose} />

        <View style={[styles.sheet, { backgroundColor: palette.surface }]}>
          <View style={[styles.handle, { backgroundColor: palette.borderStrong }]} />

          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[TYPE.title, { color: palette.text }]}>
                {weekdayFullVi(dateKey)}, {formatDateVi(dateKey)}
              </Text>
              <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                Tổng ngày: {formatDurationLong(dayTotalMinutes)} ({shifts.length} đợt)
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
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
          >
            {/* Existing shifts list */}
            {shifts.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={[TYPE.heading, { color: palette.text }]}>Các đợt đã ghi</Text>
                  {!showForm && (
                    <Pressable
                      onPress={openNewForm}
                      style={[styles.addShiftBtn, { backgroundColor: palette.primary }]}
                    >
                      <Feather name="plus" size={14} color={palette.onPrimary} />
                      <Text style={[TYPE.captionStrong, { color: palette.onPrimary }]}>
                        Thêm đợt làm
                      </Text>
                    </Pressable>
                  )}
                </View>

                {shifts.map((shift, idx) => {
                  const dur = shiftDurationMinutes(shift.startMinutes, shift.endMinutes);
                  const overnight = isOvernightShift(shift.startMinutes, shift.endMinutes);
                  return (
                    <View
                      key={shift.id}
                      style={[
                        styles.shiftRow,
                        {
                          backgroundColor: palette.bg,
                          borderColor: editingId === shift.id ? palette.primary : palette.border,
                        },
                      ]}
                    >
                      <View style={[styles.indexCircle, { backgroundColor: palette.primarySoft }]}>
                        <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>
                          #{idx + 1}
                        </Text>
                      </View>
                      <Pressable style={{ flex: 1 }} onPress={() => openEditForm(shift)}>
                        <Text style={[TYPE.bodyStrong, { color: palette.text }]}>
                          {formatTime(shift.startMinutes)} → {formatTime(shift.endMinutes)}
                          {overnight ? ' (+1)' : ''}
                        </Text>
                        <Text style={[TYPE.caption, { color: palette.textMuted }]} numberOfLines={1}>
                          {formatDurationCompact(dur)}
                          {shift.note ? ` · ${shift.note}` : ''}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => openEditForm(shift)}
                        hitSlop={6}
                        style={[styles.iconAction, { backgroundColor: palette.surface }]}
                      >
                        <Feather name="edit-2" size={14} color={palette.textMuted} />
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          onDeleteShift(shift.id);
                          if (editingId === shift.id) {
                            setEditingId(null);
                            setShowForm(false);
                          }
                        }}
                        hitSlop={6}
                        style={[styles.iconAction, { backgroundColor: palette.dangerSoft }]}
                      >
                        <Feather name="trash-2" size={14} color={palette.danger} />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Add / Edit Shift Form */}
            {showForm ? (
              <View
                style={[
                  styles.formCard,
                  { backgroundColor: palette.surface, borderColor: palette.borderStrong },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <Text style={[TYPE.heading, { color: palette.primaryStrong }]}>
                    {editingId ? 'Sửa đợt làm' : `Thêm đợt làm #${shifts.length + 1}`}
                  </Text>
                  {shifts.length > 0 && (
                    <Pressable onPress={() => setShowForm(false)}>
                      <Text style={[TYPE.captionStrong, { color: palette.textMuted }]}>Huỷ</Text>
                    </Pressable>
                  )}
                </View>

                {/* Quick presets */}
                {presets.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.presetRow}
                  >
                    {presets.map((p) => (
                      <Pressable
                        key={p.id}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setStartMinutes(p.startMinutes);
                          setEndMinutes(p.endMinutes);
                          if (!note.trim()) setNote(p.label);
                        }}
                        style={[
                          styles.presetChip,
                          { backgroundColor: palette.surfaceSoft, borderColor: palette.border },
                        ]}
                      >
                        <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>
                          {p.label}
                        </Text>
                        <Text style={[TYPE.tiny, { color: palette.textMuted }]}>
                          {formatTime(p.startMinutes)}-{formatTime(p.endMinutes)}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}

                <TimePickerRow
                  startMinutes={startMinutes}
                  endMinutes={endMinutes}
                  onChangeStart={setStartMinutes}
                  onChangeEnd={setEndMinutes}
                  palette={palette}
                />

                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Ghi chú (VD: Ca sáng, làm thay...)"
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    TYPE.body,
                    {
                      backgroundColor: palette.bg,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                />

                <Pressable
                  onPress={handleSave}
                  disabled={!canSave}
                  style={({ pressed }) => [
                    styles.saveBtn,
                    {
                      backgroundColor: canSave ? palette.primary : palette.surfaceAlt,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Feather
                    name="check"
                    size={18}
                    color={canSave ? palette.onPrimary : palette.textMuted}
                  />
                  <Text
                    style={[
                      TYPE.button,
                      { color: canSave ? palette.onPrimary : palette.textMuted },
                    ]}
                  >
                    {editingId ? 'Lưu thay đổi' : 'Lưu đợt làm này'}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={openNewForm}
                style={({ pressed }) => [
                  styles.bigAddBtn,
                  {
                    backgroundColor: palette.primarySoft,
                    borderColor: palette.primary,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Feather name="plus-circle" size={18} color={palette.primaryStrong} />
                <Text style={[TYPE.button, { color: palette.primaryStrong }]}>
                  + Thêm đợt làm khác trong ngày
                </Text>
              </Pressable>
            )}

            {/* Quick loan link for this day */}
            <View style={[styles.loanFooter, { backgroundColor: palette.bg, borderColor: palette.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[TYPE.captionStrong, { color: palette.text }]}>
                  Vay / Ứng ngày {formatDateVi(dateKey)}
                </Text>
                {loans.length === 0 ? (
                  <Text style={[TYPE.caption, { color: palette.textMuted }]}>Chưa có giao dịch nào</Text>
                ) : (
                  loans.map((l) => (
                    <Text
                      key={l.id}
                      style={[
                        TYPE.caption,
                        { color: l.direction === 'borrow' ? palette.borrow : palette.lend },
                      ]}
                    >
                      {formatSignedVnd(l.direction === 'borrow' ? -l.amount : l.amount)}
                      {l.note ? ` · ${l.note}` : ''}
                    </Text>
                  ))
                )}
              </View>
              <Pressable
                onPress={() => onQuickAddLoanForDate(dateKey)}
                style={[styles.miniLoanBtn, { backgroundColor: palette.coinSoft }]}
              >
                <Feather name="plus" size={14} color={palette.coin} />
                <Text style={[TYPE.captionStrong, { color: palette.coin }]}>Vay/Ứng</Text>
              </Pressable>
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
    gap: SPACE.md,
    paddingBottom: SPACE.lg,
  },
  section: {
    gap: SPACE.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  addShiftBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  shiftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    padding: SPACE.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.2,
  },
  indexCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconAction: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACE.md,
    gap: SPACE.md,
  },
  presetRow: {
    gap: SPACE.sm,
    paddingVertical: 2,
  },
  presetChip: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACE.md,
    paddingVertical: 6,
    alignItems: 'center',
  },
  input: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACE.md,
    paddingVertical: 10,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  bigAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  loanFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACE.md,
  },
  miniLoanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACE.md,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
});
