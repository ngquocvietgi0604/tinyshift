import type { LoanEntry, ShiftEntry } from '../types';
import { monthKey, shiftDurationMinutes } from './time';

export type DayStats = {
  date: string;
  shifts: ShiftEntry[];
  loans: LoanEntry[];
  totalMinutes: number;
  shiftCount: number;
  hasLoan: boolean;
  /** Active (unsettled) net loan for this day: lend (+) minus borrow (-). */
  netLoan: number;
};

export type MonthSummary = {
  year: number;
  month: number;
  monthPrefix: string;
  shifts: ShiftEntry[];
  loans: LoanEntry[];
  daysMap: Record<string, DayStats>;
  /** Only days with at least one shift, sorted ascending by date. */
  workedDays: DayStats[];
  totalMinutes: number;
  workedDaysCount: number;
  shiftCount: number;
  hourlyRate: number;
  estimatedPay: number;
  /** Active (unsettled) total borrowed by user (positive number). */
  totalBorrowed: number;
  /** Active (unsettled) total lent to manager (positive number). */
  totalLent: number;
  /** totalLent - totalBorrowed. Positive = add to pay, negative = deduct from pay. */
  netLoan: number;
  settledLoanCount: number;
  /** If hourlyRate > 0: estimatedPay + netLoan. Otherwise equals netLoan. */
  takeHome: number;
};

export function computeMonthSummary(
  allShifts: readonly ShiftEntry[],
  allLoans: readonly LoanEntry[],
  year: number,
  month1Based: number,
  hourlyRate: number,
): MonthSummary {
  const prefix = monthKey(year, month1Based);

  const shifts = allShifts
    .filter((s) => s.date.startsWith(prefix))
    .slice()
    .sort((a, b) => (a.date !== b.date ? a.date.localeCompare(b.date) : a.startMinutes - b.startMinutes || a.createdAt - b.createdAt));

  const loans = allLoans
    .filter((l) => l.date.startsWith(prefix))
    .slice()
    .sort((a, b) => (a.date !== b.date ? b.date.localeCompare(a.date) : b.createdAt - a.createdAt));

  const daysMap: Record<string, DayStats> = {};
  const ensureDay = (date: string): DayStats => {
    if (!daysMap[date]) {
      daysMap[date] = {
        date,
        shifts: [],
        loans: [],
        totalMinutes: 0,
        shiftCount: 0,
        hasLoan: false,
        netLoan: 0,
      };
    }
    return daysMap[date];
  };

  let totalMinutes = 0;
  for (const shift of shifts) {
    const dur = shiftDurationMinutes(shift.startMinutes, shift.endMinutes);
    totalMinutes += dur;
    const day = ensureDay(shift.date);
    day.shifts.push(shift);
    day.totalMinutes += dur;
    day.shiftCount += 1;
  }

  let totalBorrowed = 0;
  let totalLent = 0;
  let settledLoanCount = 0;

  for (const loan of loans) {
    const day = ensureDay(loan.date);
    day.loans.push(loan);
    day.hasLoan = true;
    if (loan.settled) {
      settledLoanCount += 1;
      continue;
    }
    if (loan.direction === 'borrow') {
      totalBorrowed += loan.amount;
      day.netLoan -= loan.amount;
    } else {
      totalLent += loan.amount;
      day.netLoan += loan.amount;
    }
  }

  const workedDays = Object.values(daysMap)
    .filter((d) => d.shiftCount > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  const safeRate = Math.max(0, Math.round(hourlyRate));
  const estimatedPay = safeRate > 0 ? Math.round((totalMinutes / 60) * safeRate) : 0;
  const netLoan = totalLent - totalBorrowed;
  const takeHome = safeRate > 0 ? estimatedPay + netLoan : netLoan;

  return {
    year,
    month: month1Based,
    monthPrefix: prefix,
    shifts,
    loans,
    daysMap,
    workedDays,
    totalMinutes,
    workedDaysCount: workedDays.length,
    shiftCount: shifts.length,
    hourlyRate: safeRate,
    estimatedPay,
    totalBorrowed,
    totalLent,
    netLoan,
    settledLoanCount,
    takeHome,
  };
}
