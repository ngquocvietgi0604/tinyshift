import { Icon as Feather } from './Icon';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useState } from 'react';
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
import type { LoanDirection, LoanEntry } from '../types';
import {
  daysInMonth,
  formatDateVi,
  formatVnd,
  pad2,
  parseDateKey,
  parseVndInput,
  shiftMonth,
  toDateKey,
  weekdayShortVi,
} from '../utils/time';

const QUICK_AMOUNTS = [50000, 100000, 200000, 500000] as const;

type Props = {
  visible: boolean;
  initialDate: string;
  editingLoan: LoanEntry | null;
  monthLoans: LoanEntry[];
  palette: Palette;
  onClose: () => void;
  onSaveNew: (input: { date: string; direction: LoanDirection; amount: number; note: string }) => void;
  onSaveEdit: (loan: LoanEntry) => void;
  onToggleSettled: (id: string) => void;
  onSelectEditLoan: (loan: LoanEntry) => void;
  onDelete: (id: string) => void;
};

export function LoanSheet({
  visible,
  initialDate,
  editingLoan,
  monthLoans,
  palette,
  onClose,
  onSaveNew,
  onSaveEdit,
  onToggleSettled,
  onSelectEditLoan,
  onDelete,
}: Props) {
  const [direction, setDirection] = useState<LoanDirection>('borrow');
  const [dateKey, setDateKey] = useState(initialDate);
  const [pickerYear, setPickerYear] = useState(() => parseDateKey(initialDate).year);
  const [pickerMonth, setPickerMonth] = useState(() => parseDateKey(initialDate).month);
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (editingLoan) {
      setDirection(editingLoan.direction);
      setDateKey(editingLoan.date);
      const parsed = parseDateKey(editingLoan.date);
      setPickerYear(parsed.year);
      setPickerMonth(parsed.month);
      setAmountText(String(editingLoan.amount));
      setNote(editingLoan.note);
    } else {
      setDirection('borrow');
      setDateKey(initialDate);
      const parsed = parseDateKey(initialDate);
      setPickerYear(parsed.year);
      setPickerMonth(parsed.month);
      setAmountText('');
      setNote('');
    }
  }, [visible, editingLoan, initialDate]);

  const monthDays = useMemo(() => {
    const count = daysInMonth(pickerYear, pickerMonth);
    return Array.from({ length: count }, (_, idx) => toDateKey(pickerYear, pickerMonth, idx + 1));
  }, [pickerYear, pickerMonth]);

  const amountNum = parseVndInput(amountText);
  const canSave = amountNum > 0;

  const movePickerMonth = (delta: number) => {
    const next = shiftMonth(pickerYear, pickerMonth, delta);
    setPickerYear(next.year);
    setPickerMonth(next.month);
  };

  const handleSubmit = () => {
    if (!canSave) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (editingLoan) {
      onSaveEdit({
        ...editingLoan,
        date: dateKey,
        direction,
        amount: amountNum,
        note,
      });
    } else {
      onSaveNew({
        date: dateKey,
        direction,
        amount: amountNum,
        note,
      });
    }
    onClose();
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
            <Text style={[TYPE.title, { color: palette.text, flex: 1 }]}>
              {editingLoan ? 'Sửa khoản Vay / Ứng' : 'Ghi khoản Vay / Ứng'}
            </Text>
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
            {/* Direction toggle */}
            <View style={styles.dirRow}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setDirection('borrow');
                }}
                style={[
                  styles.dirCard,
                  {
                    backgroundColor: direction === 'borrow' ? palette.borrowSoft : palette.bg,
                    borderColor: direction === 'borrow' ? palette.borrow : palette.border,
                  },
                ]}
              >
                <Feather name="arrow-down-left" size={18} color={palette.borrow} />
                <Text style={[TYPE.bodyStrong, { color: palette.borrow }]}>Tôi vay / Ứng</Text>
                <Text style={[TYPE.tiny, { color: palette.textMuted }]}>Trừ (-) vào tháng</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setDirection('lend');
                }}
                style={[
                  styles.dirCard,
                  {
                    backgroundColor: direction === 'lend' ? palette.lendSoft : palette.bg,
                    borderColor: direction === 'lend' ? palette.lend : palette.border,
                  },
                ]}
              >
                <Feather name="arrow-up-right" size={18} color={palette.lend} />
                <Text style={[TYPE.bodyStrong, { color: palette.lend }]}>Quản lý vay</Text>
                <Text style={[TYPE.tiny, { color: palette.textMuted }]}>Cộng (+) vào tháng</Text>
              </Pressable>
            </View>

            {/* Date picker */}
            <View style={styles.fieldBlock}>
              <View style={styles.dateHeader}>
                <Text style={[TYPE.captionStrong, { color: palette.text }]}>
                  Ngày phát sinh: {formatDateVi(dateKey)}
                </Text>
                <View style={styles.monthMiniNav}>
                  <Pressable
                    onPress={() => movePickerMonth(-1)}
                    style={[styles.miniNavBtn, { backgroundColor: palette.surfaceSoft }]}
                  >
                    <Feather name="chevron-left" size={14} color={palette.text} />
                  </Pressable>
                  <Text style={[TYPE.captionStrong, { color: palette.text }]}>
                    T{pad2(pickerMonth)}/{pickerYear}
                  </Text>
                  <Pressable
                    onPress={() => movePickerMonth(1)}
                    style={[styles.miniNavBtn, { backgroundColor: palette.surfaceSoft }]}
                  >
                    <Feather name="chevron-right" size={14} color={palette.text} />
                  </Pressable>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.dateStrip}
              >
                {monthDays.map((dk) => {
                  const selected = dk === dateKey;
                  const { day } = parseDateKey(dk);
                  return (
                    <Pressable
                      key={dk}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setDateKey(dk);
                      }}
                      style={[
                        styles.datePill,
                        {
                          backgroundColor: selected ? palette.primary : palette.bg,
                          borderColor: selected ? palette.primary : palette.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          TYPE.tiny,
                          { color: selected ? palette.onPrimary : palette.textMuted },
                        ]}
                      >
                        {weekdayShortVi(dk)}
                      </Text>
                      <Text
                        style={[
                          TYPE.bodyStrong,
                          { color: selected ? palette.onPrimary : palette.text },
                        ]}
                      >
                        {pad2(day)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Amount */}
            <View style={styles.fieldBlock}>
              <Text style={[TYPE.captionStrong, { color: palette.text }]}>Số tiền (VNĐ)</Text>
              <TextInput
                value={amountText}
                onChangeText={setAmountText}
                keyboardType="number-pad"
                placeholder="VD: 200000"
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  TYPE.title,
                  {
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    color: direction === 'borrow' ? palette.borrow : palette.lend,
                  },
                ]}
              />
              {amountNum > 0 && (
                <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                  Hiển thị: {direction === 'borrow' ? '-' : '+'}
                  {formatVnd(amountNum)}
                </Text>
              )}
              <View style={styles.quickAmtRow}>
                {QUICK_AMOUNTS.map((val) => (
                  <Pressable
                    key={val}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setAmountText(String(val));
                    }}
                    style={[
                      styles.quickAmtChip,
                      { backgroundColor: palette.surfaceSoft, borderColor: palette.border },
                    ]}
                  >
                    <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>
                      {val / 1000}k
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Note */}
            <View style={styles.fieldBlock}>
              <Text style={[TYPE.captionStrong, { color: palette.text }]}>Ghi chú</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={
                  direction === 'borrow'
                    ? 'VD: Ứng tiền xăng, ứng lương...'
                    : 'VD: Sếp mượn trả tiền ship, mua đá...'
                }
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
            </View>

            <View style={styles.actionsRow}>
              {editingLoan && (
                <Pressable
                  onPress={() => {
                    onDelete(editingLoan.id);
                    onClose();
                  }}
                  style={[styles.deleteBtn, { backgroundColor: palette.dangerSoft }]}
                >
                  <Feather name="trash-2" size={18} color={palette.danger} />
                </Pressable>
              )}

              <Pressable
                onPress={handleSubmit}
                disabled={!canSave}
                style={({ pressed }) => [
                  styles.saveBtn,
                  {
                    backgroundColor: canSave
                      ? direction === 'borrow'
                        ? palette.borrow
                        : palette.lend
                      : palette.surfaceAlt,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Feather name="check" size={18} color={canSave ? '#FFFFFF' : palette.textMuted} />
                <Text style={[TYPE.button, { color: canSave ? '#FFFFFF' : palette.textMuted }]}>
                  {editingLoan ? 'Lưu thay đổi' : 'Lưu khoản này'}
                </Text>
              </Pressable>
            </View>

            {!editingLoan && monthLoans.length > 0 && (
              <View style={[styles.historyBlock, { borderTopColor: palette.border }]}>
                <Text style={[TYPE.captionStrong, { color: palette.textMuted }]}>
                  Đã ghi trong tháng ({monthLoans.length})
                </Text>
                {monthLoans.map((item) => {
                  const isBorrow = item.direction === 'borrow';
                  const accent = isBorrow ? palette.borrow : palette.lend;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => onSelectEditLoan(item)}
                      style={[
                        styles.historyRow,
                        {
                          backgroundColor: palette.bg,
                          borderColor: palette.border,
                          opacity: item.settled ? 0.55 : 1,
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[TYPE.bodyStrong, { color: palette.text }]} numberOfLines={1}>
                          {item.note || (isBorrow ? 'Tôi vay / Ứng' : 'Quản lý vay')}
                        </Text>
                        <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                          {formatDateVi(item.date)}
                        </Text>
                      </View>
                      <Text
                        style={[
                          TYPE.bodyStrong,
                          {
                            color: accent,
                            textDecorationLine: item.settled ? 'line-through' : 'none',
                          },
                        ]}
                      >
                        {isBorrow ? '-' : '+'}
                        {formatVnd(item.amount)}
                      </Text>
                      <Pressable
                        onPress={() => onToggleSettled(item.id)}
                        hitSlop={6}
                        style={[
                          styles.settledMini,
                          { backgroundColor: item.settled ? palette.lendSoft : palette.surface },
                        ]}
                      >
                        <Feather
                          name={item.settled ? 'check-circle' : 'circle'}
                          size={14}
                          color={item.settled ? palette.lend : palette.textMuted}
                        />
                      </Pressable>
                    </Pressable>
                  );
                })}
              </View>
            )}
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
  dirRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  dirCard: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    padding: SPACE.md,
    alignItems: 'center',
    gap: 3,
  },
  fieldBlock: {
    gap: 6,
  },
  dateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthMiniNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniNavBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateStrip: {
    gap: 6,
    paddingVertical: 2,
  },
  datePill: {
    width: 44,
    height: 50,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  input: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACE.md,
    paddingVertical: 11,
  },
  quickAmtRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
    marginTop: 2,
  },
  quickAmtChip: {
    flex: 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingVertical: 6,
    alignItems: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
    marginTop: SPACE.xs,
  },
  deleteBtn: {
    width: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  historyBlock: {
    marginTop: SPACE.sm,
    paddingTop: SPACE.md,
    borderTopWidth: 1,
    gap: SPACE.sm,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    paddingVertical: 9,
  },
  settledMini: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
