export function pad2(n: number): string {
  return String(Math.floor(Math.abs(n))).padStart(2, '0');
}

export function toDateKey(year: number, month1Based: number, day: number): string {
  return `${year}-${pad2(month1Based)}-${pad2(day)}`;
}

export function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateKey.split('-').map((part) => Number.parseInt(part, 10));
  return {
    year: Number.isFinite(y) ? y : 2026,
    month: Number.isFinite(m) ? m : 1,
    day: Number.isFinite(d) ? d : 1,
  };
}

export function todayDateKey(now: Date = new Date()): string {
  return toDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function monthKey(year: number, month1Based: number): string {
  return `${year}-${pad2(month1Based)}`;
}

export function shiftMonth(year: number, month1Based: number, delta: number): { year: number; month: number } {
  const zeroBased = month1Based - 1 + delta;
  const nextYear = year + Math.floor(zeroBased / 12);
  const nextMonth = ((zeroBased % 12) + 12) % 12 + 1;
  return { year: nextYear, month: nextMonth };
}

export function daysInMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate();
}

/**
 * Returns a Monday-first grid of date keys (or null for leading/trailing empty cells),
 * always padded to full 7-day rows.
 */
export function buildMonthGrid(year: number, month1Based: number): (string | null)[] {
  const totalDays = daysInMonth(year, month1Based);
  const firstJsDay = new Date(year, month1Based - 1, 1).getDay(); // 0=Sun..6=Sat
  const leadingEmpty = (firstJsDay + 6) % 7; // 0=Mon..6=Sun
  const cells: (string | null)[] = [];
  for (let i = 0; i < leadingEmpty; i += 1) cells.push(null);
  for (let d = 1; d <= totalDays; d += 1) cells.push(toDateKey(year, month1Based, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function clampMinutes(minutes: number): number {
  const rounded = Math.round(minutes);
  return ((rounded % 1440) + 1440) % 1440;
}

export function splitMinutes(minutes: number): { hour: number; minute: number } {
  const safe = clampMinutes(minutes);
  return { hour: Math.floor(safe / 60), minute: safe % 60 };
}

export function joinMinutes(hour: number, minute: number): number {
  return clampMinutes(hour * 60 + minute);
}

export function formatTime(minutes: number): string {
  const { hour, minute } = splitMinutes(minutes);
  return `${pad2(hour)}:${pad2(minute)}`;
}

export function isOvernightShift(startMinutes: number, endMinutes: number): boolean {
  return endMinutes < startMinutes;
}

/**
 * Exact duration in integer minutes.
 * If endMinutes < startMinutes, assumes overnight shift crossing midnight (+1440 min).
 */
export function shiftDurationMinutes(startMinutes: number, endMinutes: number): number {
  const start = clampMinutes(startMinutes);
  const end = clampMinutes(endMinutes);
  if (end === start) return 0;
  return end > start ? end - start : 1440 - start + end;
}

/** Compact label for calendar cells, e.g. "4g25", "8g", "45p". */
export function formatDurationCompact(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}p`;
  if (m === 0) return `${h}g`;
  return `${h}g${pad2(m)}`;
}

/** Friendly label, e.g. "4 giờ 25 phút", "8 giờ", "0 phút". */
export function formatDurationLong(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m} phút`;
  if (m === 0) return `${h} giờ`;
  return `${h} giờ ${m} phút`;
}

/** Decimal hours string rounded to 2 decimal places (without trailing zeros), e.g. "4.5", "4.42", "8". */
export function formatDecimalHours(totalMinutes: number): string {
  const hours = Math.max(0, totalMinutes) / 60;
  return Number(hours.toFixed(2)).toString();
}

export function formatDateVi(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  return `${pad2(day)}/${pad2(month)}/${year}`;
}

export function formatShortDateVi(dateKey: string): string {
  const { month, day } = parseDateKey(dateKey);
  return `${pad2(day)}/${pad2(month)}`;
}

const WEEKDAYS_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;
const WEEKDAYS_FULL = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'] as const;

export function weekdayShortVi(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  return WEEKDAYS_SHORT[new Date(year, month - 1, day).getDay()];
}

export function weekdayFullVi(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  return WEEKDAYS_FULL[new Date(year, month - 1, day).getDay()];
}

export function formatVnd(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  const formatted = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${formatted}đ`;
}

export function formatSignedVnd(amount: number): string {
  const rounded = Math.round(amount);
  if (rounded === 0) return '0đ';
  return `${rounded > 0 ? '+' : '-'}${formatVnd(Math.abs(rounded))}`;
}

export function parseVndInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}
