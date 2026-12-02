import * as Haptics from 'expo-haptics';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACE, TYPE, type Palette } from '../theme';
import type { DayStats } from '../utils/summary';
import { buildMonthGrid, formatDurationCompact, parseDateKey, todayDateKey } from '../utils/time';

const WEEK_HEADERS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

type Props = {
  year: number;
  month: number;
  daysMap: Record<string, DayStats>;
  palette: Palette;
  onSelectDate: (dateKey: string) => void;
};

export function CuteCalendar({ year, month, daysMap, palette, onSelectDate }: Props) {
  const today = todayDateKey();
  const cells = useMemo(() => buildMonthGrid(year, month), [year, month]);

  const rows = useMemo(() => {
    const out: (string | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      out.push(cells.slice(i, i + 7));
    }
    return out;
  }, [cells]);

  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <View style={styles.weekRow}>
        {WEEK_HEADERS.map((label, idx) => (
          <View key={label} style={styles.weekCell}>
            <Text
              style={[
                TYPE.captionStrong,
                { color: idx === 6 ? palette.primary : palette.textMuted },
              ]}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {rows.map((week, rowIdx) => (
          <View key={rowIdx} style={styles.dayRow}>
            {week.map((dateKey, colIdx) => {
              if (!dateKey) {
                return <View key={`empty-${rowIdx}-${colIdx}`} style={styles.dayCellEmpty} />;
              }

              const stats = daysMap[dateKey];
              const worked = (stats?.totalMinutes ?? 0) > 0;
              const isToday = dateKey === today;
              const isSunday = colIdx === 6;
              const { day } = parseDateKey(dateKey);

              let cellBg = palette.bg;
              if (worked) {
                const mins = stats.totalMinutes;
                cellBg = mins >= 480 ? palette.calHigh : mins >= 240 ? palette.calMedium : palette.calLight;
              }

              return (
                <Pressable
                  key={dateKey}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    onSelectDate(dateKey);
                  }}
                  style={({ pressed }) => [
                    styles.dayCell,
                    {
                      backgroundColor: cellBg,
                      borderColor: isToday ? palette.primary : worked ? palette.borderStrong : palette.border,
                      borderWidth: isToday ? 2 : 1,
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Ngày ${day}`}
                >
                  {stats?.hasLoan && (
                    <View
                      style={[
                        styles.loanDot,
                        {
                          backgroundColor:
                            stats.netLoan > 0
                              ? palette.lend
                              : stats.netLoan < 0
                                ? palette.borrow
                                : palette.coin,
                        },
                      ]}
                    />
                  )}

                  <Text
                    style={[
                      TYPE.captionStrong,
                      {
                        color: isToday
                          ? palette.primaryStrong
                          : isSunday && !worked
                            ? palette.primary
                            : palette.text,
                      },
                    ]}
                  >
                    {day}
                  </Text>

                  {worked ? (
                    <View style={[styles.hourBadge, { backgroundColor: palette.surface }]}>
                      <Text style={[TYPE.tiny, { color: palette.primaryStrong }]} numberOfLines={1}>
                        {formatDurationCompact(stats.totalMinutes)}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.hourPlaceholder} />
                  )}

                  {stats && stats.shiftCount > 1 && (
                    <View style={styles.multiDots}>
                      {Array.from({ length: Math.min(3, stats.shiftCount) }).map((_, i) => (
                        <View key={i} style={[styles.tinyDot, { backgroundColor: palette.primary }]} />
                      ))}
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: palette.calMedium }]} />
          <Text style={[TYPE.caption, { color: palette.textMuted }]}>Có giờ làm</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: palette.primary }]} />
          <Text style={[TYPE.caption, { color: palette.textMuted }]}>Nhiều đợt</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: palette.borrow }]} />
          <Text style={[TYPE.caption, { color: palette.textMuted }]}>Có vay/ứng</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACE.md,
    shadowColor: '#8B5E4B',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: SPACE.sm,
  },
  weekCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 2,
  },
  grid: {
    gap: 6,
  },
  dayRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dayCellEmpty: {
    flex: 1,
    aspectRatio: 0.88,
  },
  dayCell: {
    flex: 1,
    aspectRatio: 0.88,
    borderRadius: RADIUS.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
    paddingHorizontal: 2,
    gap: 2,
  },
  loanDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  hourBadge: {
    borderRadius: RADIUS.pill,
    paddingHorizontal: 4,
    paddingVertical: 1,
    maxWidth: '100%',
  },
  hourPlaceholder: {
    height: 15,
  },
  multiDots: {
    flexDirection: 'row',
    gap: 2,
    position: 'absolute',
    bottom: 3,
  },
  tinyDot: {
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACE.lg,
    marginTop: SPACE.md,
    paddingTop: SPACE.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 4,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
