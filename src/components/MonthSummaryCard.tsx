import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACE, TYPE, type Palette } from '../theme';
import type { MonthSummary } from '../utils/summary';
import { formatDecimalHours, formatDurationLong, formatSignedVnd } from '../utils/time';
import { Icon as Feather } from './Icon';
import { Mascot } from './Mascot';

type Props = {
  summary: MonthSummary;
  isPaid: boolean;
  palette: Palette;
  onTogglePaid: () => void;
};

export function MonthSummaryCard({ summary, isPaid, palette, onTogglePaid }: Props) {
  const moodText = isPaid
    ? 'Tháng này đã nhận lương rồi, xịn quá 🎉'
    : summary.totalMinutes === 0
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
          <Text style={[TYPE.caption, { color: isPaid ? palette.lend : palette.textMuted }]} numberOfLines={1}>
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

      <Pressable
        onPress={() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          onTogglePaid();
        }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isPaid }}
        style={({ pressed }) => [
          styles.paidBtn,
          {
            backgroundColor: isPaid ? palette.lendSoft : palette.bg,
            borderColor: isPaid ? palette.lend : palette.border,
            opacity: pressed ? 0.78 : 1,
          },
        ]}
      >
        <Feather
          name={isPaid ? 'check-circle' : 'circle'}
          size={17}
          color={isPaid ? palette.lend : palette.textMuted}
        />
        <Text
          style={[
            TYPE.captionStrong,
            { color: isPaid ? palette.lend : palette.textMuted },
          ]}
        >
          {isPaid ? 'Đã nhận lương tháng này' : 'Đánh dấu đã nhận lương'}
        </Text>
      </Pressable>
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
  paidBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: SPACE.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.2,
  },
});
