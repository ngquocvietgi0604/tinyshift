import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACE, TYPE, type Palette } from '../theme';
import type { MonthSummary } from '../utils/summary';
import {
  formatDecimalHours,
  formatDurationCompact,
  formatDurationLong,
  formatShortDateVi,
  formatSignedVnd,
  formatTime,
  formatVnd,
  isOvernightShift,
  pad2,
  weekdayShortVi,
} from '../utils/time';
import { Mascot } from './Mascot';

type Props = {
  summary: MonthSummary;
  userName: string;
  palette: Palette;
};

/**
 * Cute monthly summary poster captured to PNG for download / Zalo sharing.
 * Automatically fills in every worked day (with all split shifts), total hours,
 * and total borrow/lend adjustments for the month.
 */
export function ReceiptPoster({ summary, userName, palette }: Props) {
  const monthLabel = `${pad2(summary.month)}/${summary.year}`;
  const hasWage = summary.hourlyRate > 0;
  const activeLoans = summary.loans.filter((l) => !l.settled);

  return (
    <View
      collapsable={false}
      style={[
        styles.poster,
        { backgroundColor: palette.bg, borderColor: palette.borderStrong },
      ]}
    >
      {/* Cute header */}
      <View style={[styles.headerBanner, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Mascot palette={palette} totalMinutes={summary.totalMinutes} size={50} />
        <View style={{ flex: 1 }}>
          <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>TINYSHIFT ✨</Text>
          <Text style={[TYPE.title, { color: palette.text }]}>Bảng Công Tháng {monthLabel}</Text>
          {userName.trim().length > 0 && (
            <Text style={[TYPE.caption, { color: palette.textMuted }]}>Nhân viên: {userName.trim()}</Text>
          )}
        </View>
      </View>

      {/* Top Totals */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { backgroundColor: palette.primarySoft }]}>
          <Text style={[TYPE.tiny, { color: palette.textMuted }]}>TỔNG GIỜ LÀM</Text>
          <Text style={[TYPE.heading, { color: palette.primaryStrong }]}>
            {formatDurationLong(summary.totalMinutes)}
          </Text>
          <Text style={[TYPE.tiny, { color: palette.textMuted }]}>
            {formatDecimalHours(summary.totalMinutes)}h · {summary.workedDaysCount} ngày · {summary.shiftCount} đợt
          </Text>
        </View>

        <View
          style={[
            styles.kpiCard,
            {
              backgroundColor:
                summary.netLoan > 0
                  ? palette.lendSoft
                  : summary.netLoan < 0
                    ? palette.borrowSoft
                    : palette.surface,
            },
          ]}
        >
          <Text style={[TYPE.tiny, { color: palette.textMuted }]}>TỔNG VAY / ỨNG</Text>
          <Text
            style={[
              TYPE.heading,
              {
                color:
                  summary.netLoan > 0
                    ? palette.lend
                    : summary.netLoan < 0
                      ? palette.borrow
                      : palette.text,
              },
            ]}
          >
            {formatSignedVnd(summary.netLoan)}
          </Text>
          <Text style={[TYPE.tiny, { color: palette.textMuted }]}>
            Vay -{formatVnd(summary.totalBorrowed)} · Cho +{formatVnd(summary.totalLent)}
          </Text>
        </View>
      </View>

      {/* Worked days list */}
      <View style={[styles.sectionCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[TYPE.captionStrong, { color: palette.primaryStrong, marginBottom: 6 }]}>
          CÁC NGÀY ĐI LÀM ({summary.workedDaysCount} NGÀY)
        </Text>
        {summary.workedDays.length === 0 ? (
          <Text style={[TYPE.caption, { color: palette.textMuted }]}>Chưa có ngày làm nào trong tháng.</Text>
        ) : (
          summary.workedDays.map((day, idx) => (
            <View
              key={day.date}
              style={[
                styles.dayRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: palette.border },
              ]}
            >
              <View style={styles.dayDateCol}>
                <Text style={[TYPE.captionStrong, { color: palette.text }]}>
                  {formatShortDateVi(day.date)}
                </Text>
                <Text style={[TYPE.tiny, { color: palette.textMuted }]}>
                  {weekdayShortVi(day.date)}
                </Text>
              </View>

              <View style={styles.dayShiftsCol}>
                {day.shifts.map((s) => (
                  <Text key={s.id} style={[TYPE.caption, { color: palette.text }]} numberOfLines={1}>
                    {formatTime(s.startMinutes)}–{formatTime(s.endMinutes)}
                    {isOvernightShift(s.startMinutes, s.endMinutes) ? ' (+1)' : ''}
                    {s.note ? ` · ${s.note}` : ''}
                  </Text>
                ))}
              </View>

              <View style={[styles.dayDurBadge, { backgroundColor: palette.surfaceSoft }]}>
                <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>
                  {formatDurationCompact(day.totalMinutes)}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Loans detail */}
      {activeLoans.length > 0 && (
        <View style={[styles.sectionCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[TYPE.captionStrong, { color: palette.coin, marginBottom: 6 }]}>
            CHI TIẾT VAY / ỨNG ({activeLoans.length} KHOẢN)
          </Text>
          {activeLoans.map((l, idx) => {
            const isBorrow = l.direction === 'borrow';
            return (
              <View
                key={l.id}
                style={[
                  styles.loanRow,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: palette.border },
                ]}
              >
                <Text style={[TYPE.caption, { color: palette.textMuted, width: 44 }]}>
                  {formatShortDateVi(l.date)}
                </Text>
                <Text style={[TYPE.caption, { color: palette.text, flex: 1 }]} numberOfLines={1}>
                  {l.note || (isBorrow ? 'Tôi vay / ứng' : 'Quản lý vay')}
                </Text>
                <Text
                  style={[
                    TYPE.captionStrong,
                    { color: isBorrow ? palette.borrow : palette.lend },
                  ]}
                >
                  {formatSignedVnd(isBorrow ? -l.amount : l.amount)}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Footer total */}
      {hasWage && (
        <View style={[styles.footerBanner, { backgroundColor: palette.primary }]}>
          <View>
            <Text style={[TYPE.tiny, { color: palette.onPrimary, opacity: 0.9 }]}>
              Công {formatVnd(summary.estimatedPay)} {formatSignedVnd(summary.netLoan)}
            </Text>
            <Text style={[TYPE.captionStrong, { color: palette.onPrimary }]}>THỰC NHẬN DỰ KIẾN</Text>
          </View>
          <Text style={[TYPE.title, { color: palette.onPrimary }]}>
            {formatVnd(Math.max(0, summary.takeHome))}
          </Text>
        </View>
      )}

      <Text style={[TYPE.tiny, { color: palette.textMuted, textAlign: 'center', marginTop: 2 }]}>
        Tạo bằng TinyShift · Tháng {monthLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  poster: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACE.md,
    gap: SPACE.sm,
  },
  headerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACE.md,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  kpiCard: {
    flex: 1,
    borderRadius: RADIUS.md,
    padding: SPACE.md,
    gap: 2,
  },
  sectionCard: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACE.md,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    paddingVertical: 6,
  },
  dayDateCol: {
    width: 44,
  },
  dayShiftsCol: {
    flex: 1,
    gap: 1,
  },
  dayDurBadge: {
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  loanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    paddingVertical: 5,
  },
  footerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.md,
  },
});
