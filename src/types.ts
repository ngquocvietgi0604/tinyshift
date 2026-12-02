export type ThemeKey = 'peach' | 'mint' | 'lavender' | 'butter' | 'sky';

export type ShiftEntry = {
  id: string;
  /** Local date key in YYYY-MM-DD format. */
  date: string;
  /** Minutes since 00:00 (0..1439). */
  startMinutes: number;
  /** Minutes since 00:00 (0..1439). If endMinutes < startMinutes, treated as overnight (+1 day). */
  endMinutes: number;
  note: string;
  createdAt: number;
};

/**
 * borrow: Tôi vay / ứng lương từ quản lý -> TRỪ (-) vào tổng tiền tháng.
 * lend:   Quản lý vay tôi / tôi chi hộ   -> CỘNG (+) vào tổng tiền tháng.
 */
export type LoanDirection = 'borrow' | 'lend';

export type LoanEntry = {
  id: string;
  /** Local date key in YYYY-MM-DD format. */
  date: string;
  direction: LoanDirection;
  /** Positive integer amount in VND. */
  amount: number;
  note: string;
  /** True when repaid separately in cash (kept in history, excluded from monthly take-home). */
  settled: boolean;
  createdAt: number;
};

export type QuickPreset = {
  id: string;
  label: string;
  startMinutes: number;
  endMinutes: number;
};

export type ReminderSettings = {
  /** Master ON/OFF toggle for daily push notifications (default: false). */
  enabled: boolean;
  /** Daily reminder hour (0..23). */
  hour: number;
  /** Daily reminder minute (0..59). */
  minute: number;
  /** Custom notification title. */
  title: string;
  /** Custom notification body text. */
  message: string;
};

export type Settings = {
  /** Hourly rate in VND. 0 means hours-only mode (estimated wage hidden). */
  hourlyRate: number;
  theme: ThemeKey;
  /** Optional display name shown on exported Excel & summary image. */
  userName: string;
  quickPresets: QuickPreset[];
  /** Daily push notification reminder settings. */
  reminder: ReminderSettings;
};

export type AppState = {
  version: 1;
  shifts: ShiftEntry[];
  loans: LoanEntry[];
  /** Month keys (YYYY-MM) marked as salary received. */
  paidMonths: string[];
  settings: Settings;
};
