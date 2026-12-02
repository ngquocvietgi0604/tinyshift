import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACE, TYPE, type Palette } from '../theme';
import type { MonthSummary } from '../utils/summary';
import { formatDecimalHours, formatDurationLong, formatSignedVnd, formatVnd } from '../utils/time';
import { Mascot } from './Mascot';

type Props = {
  summary: MonthSummary;
  palette: Palette;
  onPressSettings: () => void;
};

export function MonthSummaryCard({ summary, palette, onPressSettings }: Props) {
  const hasWage = summary.hourlyRate > 0;
  const moodText =
    summary.totalMinutes === 0
      ? 'Chạm vào ngày bất kỳ để ghi giờ làm nha!'
      : summary.totalMinutes >= 3600
        ? 'Tháng này chăm chỉ xuất sắc luôn ✨'
        : 'Đang giữ nhịp rất tốt đó, cố lên nha 🌸';

  const netColor = summary.netLoan > 0 ? palette.lend : summary.netLoan < 0 ? palette.borrow : palette.textMuted;
  const netBg = summary.netLoan > 0 ? palette.lendSoft : summary.netLoan < 0 ? palette.borrowSoft : palette.surfaceSoft;

  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <View style={styles.topRow}>
        <Mascot palette={palette} totalMinutes={summary.totalMinutes} size={58} />
        <View style={styles.heroCol}>
          <Text style={[TYPE.caption, { color: palette.textMuted }]} numberOfLines={1}>
            {moodText}
          </Text>
          <Text style={[TYPE.hero, { color: palette.text, marginTop: 2 }]} numberOfLines={1}>
            {formatDurationLong(summary.totalMinutes)}
          </Text>
          <View style={styles.metaRow}>
            <View style={[styles.metaChip, { backgroundColor: palette.primarySoft }]}>
              <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>
                {formatDecimalHours(summary.totalMinutes)} giờ
              </Text>
            </View>
            <Text style={[TYPE.caption, { color: palette.textMuted }]}>
              {summary.workedDaysCount} ngày · {summary.shiftCount} đợt
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: palette.border }]} />

      {hasWage ? (
        <View style={styles.statsGrid}>
          <View style={[styles.statBox, { backgroundColor: palette.surfaceSoft }]}>
            <Text style={[TYPE.caption, { color: palette.textMuted }]}>Tiền công</Text>
            <Text style={[TYPE.bodyStrong, { color: palette.text }]} numberOfLines={1}>
              {formatVnd(summary.estimatedPay)}
            </Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: netBg }]}>
            <Text style={[TYPE.caption, { color: palette.textMuted }]}>Vay / Ứng</Text>
            <Text style={[TYPE.bodyStrong, { color: netColor }]} numberOfLines={1}>
              {formatSignedVnd(summary.netLoan)}
            </Text>
          </View>

          <View style={[styles.statBox, styles.takeHomeBox, { backgroundColor: palette.primary }]}>
            <Text style={[TYPE.caption, { color: palette.onPrimary, opacity: 0.9 }]}>Thực nhận</Text>
            <Text style={[TYPE.bodyStrong, { color: palette.onPrimary }]} numberOfLines={1}>
              {formatVnd(Math.max(0, summary.takeHome))}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.hoursOnlyRow}>
          <View style={[styles.loanMini, { backgroundColor: netBg }]}>
            <Feather
              name={summary.netLoan >= 0 ? 'trending-up' : 'trending-down'}
              size={15}
              color={netColor}
            />
            <Text style={[TYPE.caption, { color: palette.textMuted }]}>Vay/Ứng:</Text>
            <Text style={[TYPE.captionStrong, { color: netColor }]}>{formatSignedVnd(summary.netLoan)}</Text>
          </View>

          <Pressable
            onPress={onPressSettings}
            style={({ pressed }) => [
              styles.rateHint,
              { backgroundColor: palette.surfaceSoft, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Feather name="sliders" size={13} color={palette.primaryStrong} />
            <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>Cài lương/giờ</Text>
          </Pressable>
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
    shadowColor: '#8B5E4B',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  heroCol: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginTop: SPACE.xs,
    flexWrap: 'wrap',
  },
  metaChip: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  divider: {
    height: 1,
    marginVertical: SPACE.md,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  statBox: {
    flex: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 9,
    gap: 2,
  },
  takeHomeBox: {
    flex: 1.15,
  },
  hoursOnlyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  loanMini: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACE.md,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  rateHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACE.md,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
});
