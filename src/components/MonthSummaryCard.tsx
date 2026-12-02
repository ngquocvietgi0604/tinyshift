import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACE, TYPE, type Palette } from '../theme';
import type { MonthSummary } from '../utils/summary';
import { formatDecimalHours, formatDurationLong, formatSignedVnd } from '../utils/time';
import { Mascot } from './Mascot';

type Props = {
  summary: MonthSummary;
  palette: Palette;
};

export function MonthSummaryCard({ summary, palette }: Props) {
  const moodText =
    summary.totalMinutes === 0
      ? 'Chạm vào ngày bất kỳ để ghi giờ làm nha!'
      : summary.totalMinutes >= 3600
        ? 'Tháng này chăm chỉ xuất sắc luôn ✨'
        : 'Đang giữ nhịp rất tốt đó, cố lên nha 🌸';

  const hasLoan = summary.netLoan !== 0;
  const netColor = summary.netLoan > 0 ? palette.lend : palette.borrow;
  const netBg = summary.netLoan > 0 ? palette.lendSoft : palette.borrowSoft;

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
            {hasLoan && (
              <View style={[styles.metaChip, { backgroundColor: netBg }]}>
                <Text style={[TYPE.captionStrong, { color: netColor }]}>
                  {formatSignedVnd(summary.netLoan)}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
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
});
