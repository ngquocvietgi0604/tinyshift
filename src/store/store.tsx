import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { THEMES, type Palette } from '../theme';
import type { AppState, LoanDirection, LoanEntry, QuickPreset, Settings, ShiftEntry } from '../types';
import { syncReminderPush } from '../utils/notifications';
import { appReducer, initialState } from './reducer';

const STORAGE_KEY = 'tinyshift:state:v1';
const SAVE_DEBOUNCE_MS = 250;

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

type TinyShiftContextValue = {
  ready: boolean;
  state: AppState;
  palette: Palette;
  addShift: (input: { date: string; startMinutes: number; endMinutes: number; note: string }) => void;
  updateShift: (shift: ShiftEntry) => void;
  deleteShift: (id: string) => void;
  addLoan: (input: { date: string; direction: LoanDirection; amount: number; note: string }) => void;
  updateLoan: (loan: LoanEntry) => void;
  toggleLoanSettled: (id: string) => void;
  deleteLoan: (id: string) => void;
  toggleMonthPaid: (monthKey: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  addPreset: (input: Omit<QuickPreset, 'id'>) => void;
  deletePreset: (id: string) => void;
  importState: (raw: unknown) => void;
  resetAll: () => void;
};

const TinyShiftContext = createContext<TinyShiftContextValue | null>(null);

export function TinyShiftProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, undefined, initialState);
  const [ready, setReady] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestRef = useRef(state);
  latestRef.current = state;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => {
        if (json) {
          dispatch({ type: 'hydrate', saved: JSON.parse(json) as unknown });
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const syncedNativeRef = useRef(false);
  useEffect(() => {
    if (!ready || Platform.OS === 'web' || syncedNativeRef.current) return;
    syncedNativeRef.current = true;
    if (latestRef.current.settings.reminder.enabled) {
      syncReminderPush(latestRef.current.settings.reminder).catch(() => {});
    }
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(latestRef.current)).catch(() => {});
    }, SAVE_DEBOUNCE_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [state, ready]);

  const addShift = useCallback((input: { date: string; startMinutes: number; endMinutes: number; note: string }) => {
    dispatch({
      type: 'addShift',
      shift: {
        id: createId('sh'),
        date: input.date,
        startMinutes: input.startMinutes,
        endMinutes: input.endMinutes,
        note: input.note.trim(),
        createdAt: Date.now(),
      },
    });
  }, []);

  const updateShift = useCallback((shift: ShiftEntry) => {
    dispatch({ type: 'updateShift', shift: { ...shift, note: shift.note.trim() } });
  }, []);

  const deleteShift = useCallback((id: string) => {
    dispatch({ type: 'deleteShift', id });
  }, []);

  const addLoan = useCallback((input: { date: string; direction: LoanDirection; amount: number; note: string }) => {
    dispatch({
      type: 'addLoan',
      loan: {
        id: createId('ln'),
        date: input.date,
        direction: input.direction,
        amount: Math.max(0, Math.round(input.amount)),
        note: input.note.trim(),
        settled: false,
        createdAt: Date.now(),
      },
    });
  }, []);

  const updateLoan = useCallback((loan: LoanEntry) => {
    dispatch({
      type: 'updateLoan',
      loan: { ...loan, amount: Math.max(0, Math.round(loan.amount)), note: loan.note.trim() },
    });
  }, []);

  const toggleLoanSettled = useCallback((id: string) => {
    dispatch({ type: 'toggleLoanSettled', id });
  }, []);

  const deleteLoan = useCallback((id: string) => {
    dispatch({ type: 'deleteLoan', id });
  }, []);

  const toggleMonthPaid = useCallback((monthKey: string) => {
    dispatch({ type: 'toggleMonthPaid', monthKey });
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    dispatch({ type: 'updateSettings', patch });
  }, []);

  const addPreset = useCallback((input: Omit<QuickPreset, 'id'>) => {
    dispatch({
      type: 'addPreset',
      preset: { id: createId('pr'), ...input, label: input.label.trim() || 'Ca làm' },
    });
  }, []);

  const deletePreset = useCallback((id: string) => {
    dispatch({ type: 'deletePreset', id });
  }, []);

  const importState = useCallback((raw: unknown) => {
    dispatch({ type: 'hydrate', saved: raw });
  }, []);

  const resetAll = useCallback(() => {
    dispatch({ type: 'resetAll' });
  }, []);

  const palette = THEMES[state.settings.theme];

  const value = useMemo<TinyShiftContextValue>(
    () => ({
      ready,
      state,
      palette,
      addShift,
      updateShift,
      deleteShift,
      addLoan,
      updateLoan,
      toggleLoanSettled,
      deleteLoan,
      toggleMonthPaid,
      updateSettings,
      addPreset,
      deletePreset,
      importState,
      resetAll,
    }),
    [
      ready,
      state,
      palette,
      addShift,
      updateShift,
      deleteShift,
      addLoan,
      updateLoan,
      toggleLoanSettled,
      deleteLoan,
      toggleMonthPaid,
      updateSettings,
      addPreset,
      deletePreset,
      importState,
      resetAll,
    ],
  );

  return <TinyShiftContext.Provider value={value}>{children}</TinyShiftContext.Provider>;
}

export function useTinyShift(): TinyShiftContextValue {
  const ctx = useContext(TinyShiftContext);
  if (!ctx) throw new Error('useTinyShift must be used inside TinyShiftProvider');
  return ctx;
}
