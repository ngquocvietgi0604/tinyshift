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
import type { LoanDirection, LoanEntry, QuickPreset, ShiftEntry } from '../types';
import {
  formatDateVi,
  formatDurationCompact,
  formatDurationLong,
  formatSignedVnd,
  formatTime,
  formatVnd,
  isOvernightShift,
  parseVndInput,
  shiftDurationMinutes,
  weekdayFullVi,
} from '../utils/time';
import { Icon as Feather } from './Icon';
import { TimePickerRow } from './TimePickerRow';

const QUICK_AMOUNTS = [50000, 100000, 200000, 500000] as const;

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
  onAddLoan: (input: { date: string; direction: LoanDirection; amount: number; note: string }) => void;
  onToggleLoanSettled: (id: string) => void;
  onDeleteLoan: (id: string) => void;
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
  onAddLoan,
  onToggleLoanSettled,
  onDeleteLoan,
}: Props) {
  // Shift form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [startMinutes, setStartMinutes] = useState(8 * 60);
  const [endMinutes, setEndMinutes] = useState(12 * 60);
  const [note, setNote] = useState('');

  // Inline Loan form state (scrolled right below shifts!)
  const [showLoanForm, setShowLoanForm] = useState(false);
  const [loanDirection, setLoanDirection] = useState<LoanDirection>('borrow');
  const [loanAmountText, setLoanAmountText] = useState('');
  const [loanNote, setLoanNote] = useState('');

  useEffect(() => {
    if (!visible || !dateKey) return;
    setEditingId(null);
    setNote('');
    setShowLoanForm(false);
    setLoanDirection('borrow');
    setLoanAmountText('');
    setLoanNote('');
    if (shifts.length === 0) {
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

  const handleSaveShift = () => {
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

  const loanAmountNum = parseVndInput(loanAmountText);
  const canSaveLoan = loanAmountNum > 0;

  const handleSaveLoan = () => {
    if (!canSaveLoan) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onAddLoan({
      date: dateKey,
      direction: loanDirection,
      amount: loanAmountNum,
      note: loanNote,
    });
    setLoanAmountText('');
    setLoanNote('');
    setShowLoanForm(false);
  };

  const canSaveShift = shiftDurationMinutes(startMinutes, endMinutes) > 0;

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
                  onPress={handleSaveShift}
                  disabled={!canSaveShift}
                  style={({ pressed }) => [
                    styles.saveBtn,
                    {
                      backgroundColor: canSaveShift ? palette.primary : palette.surfaceAlt,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Feather
                    name="check"
                    size={18}
                    color={canSaveShift ? palette.onPrimary : palette.textMuted}
                  />
                  <Text
                    style={[
                      TYPE.button,
                      { color: canSaveShift ? palette.onPrimary : palette.textMuted },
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

            {/* Inline Borrow / Lend section right below shifts */}
            <View style={[styles.loanCard, { backgroundColor: palette.bg, borderColor: palette.border }]}>
              <View style={styles.sectionHeader}>
                <View style={styles.loanTitleRow}>
                  <View style={[styles.loanIconBadge, { backgroundColor: palette.coinSoft }]}>
                    <Feather name="credit-card" size={15} color={palette.coin} />
                  </View>
                  <Text style={[TYPE.heading, { color: palette.text }]}>Vay / Ứng ngày này</Text>
                </View>

                {!showLoanForm ? (
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setShowLoanForm(true);
                    }}
                    style={[styles.miniLoanBtn, { backgroundColor: palette.coinSoft }]}
                  >
                    <Feather name="plus" size={14} color={palette.coin} />
                    <Text style={[TYPE.captionStrong, { color: palette.coin }]}>Ghi vay</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={() => setShowLoanForm(false)}>
                    <Text style={[TYPE.captionStrong, { color: palette.textMuted }]}>Đóng</Text>
                  </Pressable>
                )}
              </View>

              {loans.length > 0 && (
                <View style={styles.section}>
                  {loans.map((l) => {
                    const isBorrow = l.direction === 'borrow';
                    const accent = isBorrow ? palette.borrow : palette.lend;
                    const softBg = isBorrow ? palette.borrowSoft : palette.lendSoft;
                    return (
                      <View
                        key={l.id}
                        style={[
                          styles.loanItemRow,
                          {
                            backgroundColor: palette.surface,
                            borderColor: palette.border,
                            opacity: l.settled ? 0.6 : 1,
                          },
                        ]}
                      >
                        <View style={[styles.loanDirDot, { backgroundColor: softBg }]}>
                          <Feather
                            name={isBorrow ? 'arrow-down-left' : 'arrow-up-right'}
                            size={14}
                            color={accent}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[TYPE.bodyStrong, { color: palette.text }]} numberOfLines={1}>
                            {l.note || (isBorrow ? 'Tôi vay / Ứng' : 'Quản lý vay')}
                          </Text>
                          <Text
                            style={[
                              TYPE.captionStrong,
                              {
                                color: accent,
                                textDecorationLine: l.settled ? 'line-through' : 'none',
                              },
                            ]}
                          >
                            {formatSignedVnd(isBorrow ? -l.amount : l.amount)}
                          </Text>
                        </View>

                        <Pressable
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            onToggleLoanSettled(l.id);
                          }}
                          style={[
                            styles.settledBtn,
                            { backgroundColor: l.settled ? palette.lendSoft : palette.bg },
                          ]}
                        >
                          <Feather
                            name={l.settled ? 'check-circle' : 'circle'}
                            size={14}
                            color={l.settled ? palette.lend : palette.textMuted}
                          />
                        </Pressable>

                        <Pressable
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            onDeleteLoan(l.id);
                          }}
                          style={[styles.iconAction, { backgroundColor: palette.dangerSoft }]}
                        >
                          <Feather name="trash-2" size={14} color={palette.danger} />
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              )}

              {showLoanForm && (
                <View style={styles.loanForm}>
                  <View style={styles.dirRow}>
                    <Pressable
                      onPress={() => setLoanDirection('borrow')}
                      style={[
                        styles.dirCard,
                        {
                          backgroundColor: loanDirection === 'borrow' ? palette.borrowSoft : palette.surface,
                          borderColor: loanDirection === 'borrow' ? palette.borrow : palette.border,
                        },
                      ]}
                    >
                      <Text style={[TYPE.captionStrong, { color: palette.borrow }]}>Tôi vay / Ứng (-)</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setLoanDirection('lend')}
                      style={[
                        styles.dirCard,
                        {
                          backgroundColor: loanDirection === 'lend' ? palette.lendSoft : palette.surface,
                          borderColor: loanDirection === 'lend' ? palette.lend : palette.border,
                        },
                      ]}
                    >
                      <Text style={[TYPE.captionStrong, { color: palette.lend }]}>Quản lý vay (+)</Text>
                    </Pressable>
                  </View>

                  <TextInput
                    value={loanAmountText}
                    onChangeText={setLoanAmountText}
                    keyboardType="number-pad"
                    placeholder="Số tiền VNĐ (VD: 100000)"
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.input,
                      TYPE.bodyStrong,
                      {
                        backgroundColor: palette.surface,
                        borderColor: palette.border,
                        color: loanDirection === 'borrow' ? palette.borrow : palette.lend,
                      },
                    ]}
                  />

                  <View style={styles.quickAmtRow}>
                    {QUICK_AMOUNTS.map((val) => (
                      <Pressable
                        key={val}
                        onPress={() => setLoanAmountText(String(val))}
                        style={[
                          styles.quickAmtChip,
                          { backgroundColor: palette.surface, borderColor: palette.border },
                        ]}
                      >
                        <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>
                          {val / 1000}k
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <TextInput
                    value={loanNote}
                    onChangeText={setLoanNote}
                    placeholder="Ghi chú (VD: Ứng tiền xăng, sếp mượn...)"
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.input,
                      TYPE.body,
                      {
                        backgroundColor: palette.surface,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                  />

                  <Pressable
                    onPress={handleSaveLoan}
                    disabled={!canSaveLoan}
                    style={({ pressed }) => [
                      styles.saveBtn,
                      {
                        backgroundColor: canSaveLoan
                          ? loanDirection === 'borrow'
                            ? palette.borrow
                            : palette.lend
                          : palette.surfaceAlt,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Feather name="check" size={16} color={canSaveLoan ? '#FFFFFF' : palette.textMuted} />
                    <Text style={[TYPE.button, { color: canSaveLoan ? '#FFFFFF' : palette.textMuted }]}>
                      {canSaveLoan
                        ? `Lưu ${loanDirection === 'borrow' ? '-' : '+'}${formatVnd(loanAmountNum)}`
                        : 'Lưu khoản vay / ứng'}
                    </Text>
                  </Pressable>
                </View>
              )}

              {loans.length === 0 && !showLoanForm && (
                <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                  Không có khoản vay / ứng nào trong ngày này.
                </Text>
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
    paddingVertical: 12,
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
  loanCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.2,
    padding: SPACE.md,
    gap: SPACE.sm,
  },
  loanTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  loanIconBadge: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLoanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACE.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  loanItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACE.sm,
  },
  loanDirDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settledBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loanForm: {
    gap: SPACE.sm,
    marginTop: 4,
  },
  dirRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  dirCard: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingVertical: 10,
    alignItems: 'center',
  },
  quickAmtRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  quickAmtChip: {
    flex: 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingVertical: 6,
    alignItems: 'center',
  },
});
