import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACE, TYPE, type Palette } from '../theme';
import { buildMonthTableRows, type MonthSummary } from '../utils/summary';
import {
  formatDecimalHours,
  formatDurationCompact,
  formatDurationLong,
  formatShortDateVi,
  formatSignedVnd,
  formatVnd,
  pad2,
  weekdayShortVi,
} from '../utils/time';
import { Mascot } from './Mascot';

type Props = {
  summary: MonthSummary;
  userName: string;
  palette: Palette;
};

function shortMoney(amount: number): string {
  if (amount === 0) return '-';
  const sign = amount > 0 ? '+' : '-';
  const abs = Math.abs(amount);
  if (abs >= 1000 && abs % 1000 === 0) return `${sign}${abs / 1000}k`;
  return `${sign}${formatVnd(abs)}`;
}

/**
 * Clean, easy-to-read table-layout monthly summary poster (1 row per day:
 * Ngày | Sáng | Chiều | Tối | Tổng | Vay/Ứng + Totals row).
 */
export function ReceiptPoster({ summary, userName, palette }: Props) {
  const monthLabel = `${pad2(summary.month)}/${summary.year}`;
  const tableRows = buildMonthTableRows(summary);
  const loanNotes = summary.loans.filter((l) => !l.settled);

  return (
    <View
      collapsable={false}
      style={[
        styles.poster,
        { backgroundColor: palette.bg, borderColor: palette.borderStrong },
      ]}
    >
      {/* Header */}
      <View style={[styles.headerBanner, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Mascot palette={palette} totalMinutes={summary.totalMinutes} size={46} />
        <View style={{ flex: 1 }}>
          <Text style={[TYPE.title, { color: palette.text }]}>Bảng Công Tháng {monthLabel}</Text>
          <Text style={[TYPE.caption, { color: palette.textMuted }]}>
            {userName.trim() ? `${userName.trim()} · ` : ''}
            {summary.workedDaysCount} ngày · {summary.shiftCount} đợt làm
          </Text>
        </View>
      </View>

      {/* Top 2 KPI pills */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { backgroundColor: palette.primarySoft }]}>
          <Text style={[TYPE.tiny, { color: palette.textMuted }]}>TỔNG GIỜ LÀM</Text>
          <Text style={[TYPE.heading, { color: palette.primaryStrong }]}>
            {formatDurationLong(summary.totalMinutes)}
          </Text>
          <Text style={[TYPE.tiny, { color: palette.textMuted }]}>
            Quy đổi: {formatDecimalHours(summary.totalMinutes)} giờ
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

      {/* Structured Table: 1 row per day */}
      <View style={[styles.tableBox, { backgroundColor: palette.surface, borderColor: palette.borderStrong }]}>
        {/* Table Header */}
        <View style={[styles.tr, styles.thRow, { backgroundColor: palette.primarySoft, borderBottomColor: palette.borderStrong }]}>
          <Text style={[styles.th, styles.colDate, { color: palette.primaryStrong }]}>Ngày</Text>
          <Text style={[styles.th, styles.colShift, { color: palette.primaryStrong }]}>Sáng</Text>
          <Text style={[styles.th, styles.colShift, { color: palette.primaryStrong }]}>Chiều</Text>
          <Text style={[styles.th, styles.colShift, { color: palette.primaryStrong }]}>Tối</Text>
          <Text style={[styles.th, styles.colTotal, { color: palette.primaryStrong }]}>Giờ</Text>
          <Text style={[styles.th, styles.colLoan, { color: palette.primaryStrong }]}>Vay/Ứng</Text>
        </View>

        {tableRows.length === 0 ? (
          <View style={styles.emptyRow}>
            <Text style={[TYPE.caption, { color: palette.textMuted }]}>
              Chưa có dữ liệu chấm công hay vay/ứng trong tháng này.
            </Text>
          </View>
        ) : (
          tableRows.map((row, idx) => (
            <View
              key={row.date}
              style={[
                styles.tr,
                {
                  backgroundColor: idx % 2 === 1 ? palette.bg : palette.surface,
                  borderBottomColor: palette.border,
                },
              ]}
            >
              <View style={styles.colDate}>
                <Text style={[styles.tdBold, { color: palette.text }]}>{formatShortDateVi(row.date)}</Text>
                <Text style={[styles.tdTiny, { color: palette.textMuted }]}>{weekdayShortVi(row.date)}</Text>
              </View>
              <Text style={[styles.td, styles.colShift, { color: palette.text }]} numberOfLines={2}>
                {row.morning.length > 0 ? row.morning.join('\n') : '-'}
              </Text>
              <Text style={[styles.td, styles.colShift, { color: palette.text }]} numberOfLines={2}>
                {row.afternoon.length > 0 ? row.afternoon.join('\n') : '-'}
              </Text>
              <Text style={[styles.td, styles.colShift, { color: palette.text }]} numberOfLines={2}>
                {row.evening.length > 0 ? row.evening.join('\n') : '-'}
              </Text>
              <Text style={[styles.tdBold, styles.colTotal, { color: palette.primaryStrong }]}>
                {row.totalMinutes > 0 ? formatDurationCompact(row.totalMinutes) : '-'}
              </Text>
              <Text
                style={[
                  styles.tdBold,
                  styles.colLoan,
                  {
                    color:
                      row.netLoan < 0
                        ? palette.borrow
                        : row.netLoan > 0
                          ? palette.lend
                          : palette.textMuted,
                  },
                ]}
              >
                {shortMoney(row.netLoan)}
              </Text>
            </View>
          ))
        )}

        {/* Totals Footer Row */}
        <View style={[styles.tr, styles.totalRow, { backgroundColor: palette.surfaceSoft, borderTopColor: palette.borderStrong }]}>
          <Text style={[styles.tdBold, styles.colDate, { color: palette.text }]}>TỔNG</Text>
          <Text style={[styles.tdTiny, styles.colShiftSpan, { color: palette.textMuted }]}>
            {summary.workedDaysCount} ngày · {summary.shiftCount} đợt
          </Text>
          <Text style={[styles.tdBold, styles.colTotal, { color: palette.primaryStrong }]}>
            {formatDurationCompact(summary.totalMinutes)}
          </Text>
          <Text
            style={[
              styles.tdBold,
              styles.colLoan,
              {
                color:
                  summary.netLoan < 0
                    ? palette.borrow
                    : summary.netLoan > 0
                      ? palette.lend
                      : palette.text,
              },
            ]}
          >
            {shortMoney(summary.netLoan)}
          </Text>
        </View>
      </View>

      {/* Loan notes summary if any */}
      {loanNotes.length > 0 && (
        <View style={[styles.notesBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[TYPE.tiny, { color: palette.coin, marginBottom: 4 }]}>GHI CHÚ VAY / ỨNG</Text>
          {loanNotes.map((l) => (
            <Text key={l.id} style={[TYPE.caption, { color: palette.text }]}>
              • {formatShortDateVi(l.date)}: {l.note || (l.direction === 'borrow' ? 'Tôi vay / ứng' : 'Quản lý vay')}{' '}
              <Text style={{ color: l.direction === 'borrow' ? palette.borrow : palette.lend }}>
                ({formatSignedVnd(l.direction === 'borrow' ? -l.amount : l.amount)})
              </Text>
            </Text>
          ))}
        </View>
      )}

      <Text style={[TYPE.tiny, { color: palette.textMuted, textAlign: 'center' }]}>
        TinyShift · Tháng {monthLabel}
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
    padding: SPACE.sm + 2,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
  },
  kpiCard: {
    flex: 1,
    borderRadius: RADIUS.md,
    padding: SPACE.sm + 2,
    gap: 2,
  },
  tableBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tr: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
  },
  thRow: {
    paddingVertical: 8,
  },
  totalRow: {
    borderBottomWidth: 0,
    borderTopWidth: 1,
    paddingVertical: 8,
  },
  th: {
    ...TYPE.tiny,
    textAlign: 'center',
  },
  td: {
    fontSize: 9.5,
    lineHeight: 13,
    textAlign: 'center',
  },
  tdBold: {
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  tdTiny: {
    fontSize: 9,
    textAlign: 'center',
  },
  colDate: {
    width: 40,
    alignItems: 'center',
  },
  colShift: {
    flex: 1,
    paddingHorizontal: 1,
  },
  colShiftSpan: {
    flex: 3,
    textAlign: 'left',
    paddingLeft: 6,
  },
  colTotal: {
    width: 36,
  },
  colLoan: {
    width: 48,
  },
  emptyRow: {
    padding: SPACE.md,
    alignItems: 'center',
  },
  notesBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACE.sm + 2,
    gap: 2,
  },
});
