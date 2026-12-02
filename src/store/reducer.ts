import type { AppState, LoanEntry, QuickPreset, ReminderSettings, Settings, ShiftEntry, ThemeKey } from '../types';
import { clampMinutes } from '../utils/time';

export const DEFAULT_PRESETS: QuickPreset[] = [
  { id: 'preset-morning', label: 'Ca sáng', startMinutes: 8 * 60, endMinutes: 12 * 60 },
  { id: 'preset-afternoon', label: 'Ca chiều', startMinutes: 13 * 60 + 30, endMinutes: 17 * 60 + 30 },
  { id: 'preset-evening', label: 'Ca tối', startMinutes: 18 * 60, endMinutes: 22 * 60 },
];

export const DEFAULT_REMINDER: ReminderSettings = {
  enabled: false,
  hour: 21,
  minute: 0,
  title: 'Nhắc chấm công 🌸',
  message: 'Đến giờ chấm công hôm nay rồi, đừng quên ghi lại nha!',
};

export function initialState(): AppState {
  return {
    version: 1,
    shifts: [],
    loans: [],
    paidMonths: [],
    settings: {
      hourlyRate: 0,
      theme: 'peach',
      userName: '',
      quickPresets: DEFAULT_PRESETS,
      reminder: { ...DEFAULT_REMINDER },
    },
  };
}

export type AppAction =
  | { type: 'hydrate'; saved: unknown }
  | { type: 'addShift'; shift: ShiftEntry }
  | { type: 'updateShift'; shift: ShiftEntry }
  | { type: 'deleteShift'; id: string }
  | { type: 'addLoan'; loan: LoanEntry }
  | { type: 'updateLoan'; loan: LoanEntry }
  | { type: 'toggleLoanSettled'; id: string }
  | { type: 'deleteLoan'; id: string }
  | { type: 'toggleMonthPaid'; monthKey: string }
  | { type: 'updateSettings'; patch: Partial<Settings> }
  | { type: 'addPreset'; preset: QuickPreset }
  | { type: 'deletePreset'; id: string }
  | { type: 'resetAll' };

function isThemeKey(v: unknown): v is ThemeKey {
  return v === 'peach' || v === 'mint' || v === 'lavender' || v === 'butter' || v === 'sky';
}

export function sanitizeSavedState(raw: unknown): AppState {
  const base = initialState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;

  const shifts: ShiftEntry[] = Array.isArray(obj.shifts)
    ? obj.shifts
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x) => ({
          id: typeof x.id === 'string' && x.id ? x.id : `s-${Math.random().toString(36).slice(2, 9)}`,
          date: typeof x.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.date) ? x.date : '2026-01-01',
          startMinutes: clampMinutes(typeof x.startMinutes === 'number' ? x.startMinutes : 480),
          endMinutes: clampMinutes(typeof x.endMinutes === 'number' ? x.endMinutes : 720),
          note: typeof x.note === 'string' ? x.note : '',
          createdAt: typeof x.createdAt === 'number' ? x.createdAt : Date.now(),
        }))
    : [];

  const loans: LoanEntry[] = Array.isArray(obj.loans)
    ? obj.loans
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x) => ({
          id: typeof x.id === 'string' && x.id ? x.id : `l-${Math.random().toString(36).slice(2, 9)}`,
          date: typeof x.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.date) ? x.date : '2026-01-01',
          direction: x.direction === 'lend' ? 'lend' : 'borrow',
          amount: typeof x.amount === 'number' && Number.isFinite(x.amount) ? Math.max(0, Math.round(x.amount)) : 0,
          note: typeof x.note === 'string' ? x.note : '',
          settled: Boolean(x.settled),
          createdAt: typeof x.createdAt === 'number' ? x.createdAt : Date.now(),
        }))
    : [];

  const rawSettings = obj.settings && typeof obj.settings === 'object' ? (obj.settings as Record<string, unknown>) : {};
  const quickPresets: QuickPreset[] = Array.isArray(rawSettings.quickPresets)
    ? rawSettings.quickPresets
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x) => ({
          id: typeof x.id === 'string' && x.id ? x.id : `p-${Math.random().toString(36).slice(2, 9)}`,
          label: typeof x.label === 'string' && x.label.trim() ? x.label.trim() : 'Ca làm',
          startMinutes: clampMinutes(typeof x.startMinutes === 'number' ? x.startMinutes : 480),
          endMinutes: clampMinutes(typeof x.endMinutes === 'number' ? x.endMinutes : 720),
        }))
    : DEFAULT_PRESETS;

  const paidMonths: string[] = Array.isArray(obj.paidMonths)
    ? Array.from(
        new Set(
          obj.paidMonths.filter((m): m is string => typeof m === 'string' && /^\d{4}-\d{2}$/.test(m)),
        ),
      )
    : [];

  const rawReminder =
    rawSettings.reminder && typeof rawSettings.reminder === 'object'
      ? (rawSettings.reminder as Record<string, unknown>)
      : {};
  const reminder: ReminderSettings = {
    enabled: Boolean(rawReminder.enabled),
    hour:
      typeof rawReminder.hour === 'number' && Number.isFinite(rawReminder.hour)
        ? Math.max(0, Math.min(23, Math.floor(rawReminder.hour)))
        : DEFAULT_REMINDER.hour,
    minute:
      typeof rawReminder.minute === 'number' && Number.isFinite(rawReminder.minute)
        ? Math.max(0, Math.min(59, Math.floor(rawReminder.minute)))
        : DEFAULT_REMINDER.minute,
    title:
      typeof rawReminder.title === 'string' && rawReminder.title.trim()
        ? rawReminder.title.trim().slice(0, 80)
        : DEFAULT_REMINDER.title,
    message:
      typeof rawReminder.message === 'string' && rawReminder.message.trim()
        ? rawReminder.message.trim().slice(0, 240)
        : DEFAULT_REMINDER.message,
  };

  return {
    version: 1,
    shifts,
    loans,
    paidMonths,
    settings: {
      hourlyRate:
        typeof rawSettings.hourlyRate === 'number' && Number.isFinite(rawSettings.hourlyRate)
          ? Math.max(0, Math.round(rawSettings.hourlyRate))
          : 0,
      theme: isThemeKey(rawSettings.theme) ? rawSettings.theme : 'peach',
      userName: typeof rawSettings.userName === 'string' ? rawSettings.userName : '',
      quickPresets: quickPresets.length > 0 ? quickPresets : DEFAULT_PRESETS,
      reminder,
    },
  };
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'hydrate':
      return sanitizeSavedState(action.saved);

    case 'addShift':
      return { ...state, shifts: [...state.shifts, action.shift] };

    case 'updateShift':
      return {
        ...state,
        shifts: state.shifts.map((s) => (s.id === action.shift.id ? action.shift : s)),
      };

    case 'deleteShift':
      return { ...state, shifts: state.shifts.filter((s) => s.id !== action.id) };

    case 'addLoan':
      return { ...state, loans: [action.loan, ...state.loans] };

    case 'updateLoan':
      return {
        ...state,
        loans: state.loans.map((l) => (l.id === action.loan.id ? action.loan : l)),
      };

    case 'toggleLoanSettled':
      return {
        ...state,
        loans: state.loans.map((l) => (l.id === action.id ? { ...l, settled: !l.settled } : l)),
      };

    case 'deleteLoan':
      return { ...state, loans: state.loans.filter((l) => l.id !== action.id) };

    case 'toggleMonthPaid': {
      const exists = state.paidMonths.includes(action.monthKey);
      return {
        ...state,
        paidMonths: exists
          ? state.paidMonths.filter((m) => m !== action.monthKey)
          : [...state.paidMonths, action.monthKey],
      };
    }

    case 'updateSettings':
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.patch,
        },
      };

    case 'addPreset':
      return {
        ...state,
        settings: {
          ...state.settings,
          quickPresets: [...state.settings.quickPresets, action.preset],
        },
      };

    case 'deletePreset':
      return {
        ...state,
        settings: {
          ...state.settings,
          quickPresets: state.settings.quickPresets.filter((p) => p.id !== action.id),
        },
      };

    case 'resetAll':
      return initialState();

    default:
      return state;
  }
}
