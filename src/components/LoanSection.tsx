import { Icon as Feather } from './Icon';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACE, TYPE, type Palette } from '../theme';
import type { LoanEntry } from '../types';
import type { MonthSummary } from '../utils/summary';
import { formatShortDateVi, formatSignedVnd, formatVnd } from '../utils/time';

type Props = {
  summary: MonthSummary;
  palette: Palette;
  onAddLoan: () => void;
  onEditLoan: (loan: LoanEntry) => void;
  onToggleSettled: (id: string) => void;
};

export function LoanSection({ summary, palette, onAddLoan, onEditLoan, onToggleSettled }: Props) {
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <View style={[styles.iconBadge, { backgroundColor: palette.coinSoft }]}>
            <Feather name="credit-card" size={16} color={palette.coin} />
          </View>
          <View style={styles.iconBadgeWrap}>
            <Text style={[TYPE.heading, { color: palette.text }]}>Sổ Vay & Ứng Tiền</Text>
            <Text style={[TYPE.caption, { color: palette.textMuted }]}>
              Tự động cộng (+) hoặc trừ (-) vào tháng này
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onAddLoan();
          }}
          style={({ pressed }) => [
            styles.addBtn,
            { backgroundColor: palette.primary, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Feather name="plus" size={15} color={palette.onPrimary} />
          <Text style={[TYPE.captionStrong, { color: palette.onPrimary }]}>Ghi vay</Text>
        </Pressable>
      </View>

      {(summary.totalBorrowed > 0 || summary.totalLent > 0) && (
        <View style={styles.pillsRow}>
          <View style={[styles.summaryPill, { backgroundColor: palette.borrowSoft }]}>
            <Text style={[TYPE.caption, { color: palette.textMuted }]}>Tôi vay / ứng</Text>
            <Text style={[TYPE.captionStrong, { color: palette.borrow }]}>
              -{formatVnd(summary.totalBorrowed)}
            </Text>
          </View>
          <View style={[styles.summaryPill, { backgroundColor: palette.lendSoft }]}>
            <Text style={[TYPE.caption, { color: palette.textMuted }]}>Quản lý vay</Text>
            <Text style={[TYPE.captionStrong, { color: palette.lend }]}>
              +{formatVnd(summary.totalLent)}
            </Text>
          </View>
        </View>
      )}

      {summary.loans.length === 0 ? (
        <View style={[styles.emptyBox, { backgroundColor: palette.bg }]}>
          <Text style={[TYPE.caption, { color: palette.textMuted, textAlign: 'center' }]}>
            Tháng này chưa có khoản vay hay ứng nào 🌸{'\n'}Bấm "+ Ghi vay" khi cần ghi nhớ cộng/trừ nha!
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {summary.loans.map((loan) => {
            const isBorrow = loan.direction === 'borrow';
            const signed = isBorrow ? -loan.amount : loan.amount;
            const accent = isBorrow ? palette.borrow : palette.lend;
            const softBg = isBorrow ? palette.borrowSoft : palette.lendSoft;

            return (
              <Pressable
                key={loan.id}
                onPress={() => onEditLoan(loan)}
                style={({ pressed }) => [
                  styles.loanRow,
                  {
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    opacity: pressed ? 0.8 : loan.settled ? 0.58 : 1,
                  },
                ]}
              >
                <View style={[styles.dirBadge, { backgroundColor: softBg }]}>
                  <Feather
                    name={isBorrow ? 'arrow-down-left' : 'arrow-up-right'}
                    size={16}
                    color={accent}
                  />
                </View>

                <View style={styles.loanInfo}>
                  <View style={styles.loanTopLine}>
                    <Text style={[TYPE.bodyStrong, { color: palette.text, flex: 1 }]} numberOfLines={1}>
                      {loan.note || (isBorrow ? 'Tôi vay / Ứng lương' : 'Quản lý vay / Chi hộ')}
                    </Text>
                    <Text
                      style={[
                        TYPE.bodyStrong,
                        {
                          color: accent,
                          textDecorationLine: loan.settled ? 'line-through' : 'none',
                        },
                      ]}
                    >
                      {formatSignedVnd(signed)}
                    </Text>
                  </View>

                  <View style={styles.loanBottomLine}>
                    <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                      Ngày {formatShortDateVi(loan.date)} · {isBorrow ? 'Trừ lương' : 'Cộng lương'}
                    </Text>
                    <Pressable
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        onToggleSettled(loan.id);
                      }}
                      hitSlop={6}
                      style={[
                        styles.settledChip,
                        {
                          backgroundColor: loan.settled ? palette.lendSoft : palette.surface,
                          borderColor: loan.settled ? palette.lend : palette.borderStrong,
                        },
                      ]}
                    >
                      <Feather
                        name={loan.settled ? 'check-circle' : 'circle'}
                        size={12}
                        color={loan.settled ? palette.lend : palette.textMuted}
                      />
                      <Text
                        style={[
                          TYPE.tiny,
                          { color: loan.settled ? palette.lend : palette.textMuted },
                        ]}
                      >
                        {loan.settled ? 'Đã trả riêng' : 'Tính lương'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACE.lg,
    gap: SPACE.md,
    shadowColor: '#8B5E4B',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    flex: 1,
    minWidth: 0,
  },
  iconBadgeWrap: {
    flex: 1,
    minWidth: 0,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACE.md,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  summaryPill: {
    flex: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emptyBox: {
    borderRadius: RADIUS.md,
    paddingVertical: SPACE.lg,
    paddingHorizontal: SPACE.md,
  },
  list: {
    gap: SPACE.sm,
  },
  loanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACE.md,
  },
  dirBadge: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loanInfo: {
    flex: 1,
    gap: 4,
  },
  loanTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  loanBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  settledChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
});
