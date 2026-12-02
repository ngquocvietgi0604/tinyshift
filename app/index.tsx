import { Icon as Feather } from '../src/components/Icon';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CuteCalendar } from '../src/components/CuteCalendar';
import { DayShiftsSheet } from '../src/components/DayShiftsSheet';
import { ExportSheet } from '../src/components/ExportSheet';
import { LoanSection } from '../src/components/LoanSection';
import { LoanSheet } from '../src/components/LoanSheet';
import { MonthSummaryCard } from '../src/components/MonthSummaryCard';
import { SettingsSheet } from '../src/components/SettingsSheet';
import { Toast } from '../src/components/Toast';
import { useTinyShift } from '../src/store/store';
import { RADIUS, SPACE, TYPE } from '../src/theme';
import type { LoanEntry } from '../src/types';
import { computeMonthSummary } from '../src/utils/summary';
import { pad2, shiftMonth, toDateKey, todayDateKey } from '../src/utils/time';

const MAX_WIDTH = 640;

export default function HomeScreen() {
  const {
    state,
    palette,
    addShift,
    updateShift,
    deleteShift,
    addLoan,
    updateLoan,
    toggleLoanSettled,
    deleteLoan,
    updateSettings,
    addPreset,
    deletePreset,
    importState,
  } = useTinyShift();

  const insets = useSafeAreaInsets();
  const now = useMemo(() => new Date(), []);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const [viewYear, setViewYear] = useState(currentYear);
  const [viewMonth, setViewMonth] = useState(currentMonth);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loanSheetOpen, setLoanSheetOpen] = useState(false);
  const [loanInitialDate, setLoanInitialDate] = useState(() => todayDateKey());
  const [editingLoan, setEditingLoan] = useState<LoanEntry | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const summary = useMemo(
    () =>
      computeMonthSummary(
        state.shifts,
        state.loans,
        viewYear,
        viewMonth,
        state.settings.hourlyRate,
      ),
    [state.shifts, state.loans, viewYear, viewMonth, state.settings.hourlyRate],
  );

  const isViewingCurrentMonth = viewYear === currentYear && viewMonth === currentMonth;

  const moveMonth = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    const next = shiftMonth(viewYear, viewMonth, delta);
    setViewYear(next.year);
    setViewMonth(next.month);
  };

  const jumpToToday = () => {
    Haptics.selectionAsync().catch(() => {});
    setViewYear(currentYear);
    setViewMonth(currentMonth);
  };

  const openAddLoan = (forDate?: string) => {
    setEditingLoan(null);
    if (forDate) {
      setLoanInitialDate(forDate);
    } else if (isViewingCurrentMonth) {
      setLoanInitialDate(todayDateKey());
    } else {
      setLoanInitialDate(toDateKey(viewYear, viewMonth, 1));
    }
    setLoanSheetOpen(true);
  };

  const openEditLoan = (loan: LoanEntry) => {
    setEditingLoan(loan);
    setLoanInitialDate(loan.date);
    setLoanSheetOpen(true);
  };

  const selectedDayStats = selectedDate ? summary.daysMap[selectedDate] : undefined;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: palette.bg }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + SPACE.xl + 20 },
        ]}
      >
        <View style={styles.inner}>
          <View style={styles.topBar}>
            <View>
              <View style={styles.brandRow}>
                <Text style={[TYPE.title, { color: palette.text }]}>TinyShift</Text>
                <View style={[styles.cuteTag, { backgroundColor: palette.primarySoft }]}>
                  <Text style={[TYPE.tiny, { color: palette.primaryStrong }]}>ghi công ✨</Text>
                </View>
              </View>
              {state.settings.userName.trim().length > 0 && (
                <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                  Xin chào, {state.settings.userName.trim()} 🌸
                </Text>
              )}
            </View>

            <View style={styles.topActions}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setExportOpen(true);
                }}
                style={({ pressed }) => [
                  styles.exportBtn,
                  { backgroundColor: palette.primarySoft, opacity: pressed ? 0.75 : 1 },
                ]}
                accessibilityLabel="Xuất bảng Excel hoặc Ảnh"
              >
                <Feather name="share" size={15} color={palette.primaryStrong} />
                <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>Xuất bảng</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setSettingsOpen(true);
                }}
                style={({ pressed }) => [
                  styles.gearBtn,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
                accessibilityLabel="Cài đặt"
              >
                <Feather name="settings" size={18} color={palette.text} />
              </Pressable>
            </View>
          </View>

          <View style={[styles.monthBar, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Pressable
              onPress={() => moveMonth(-1)}
              style={({ pressed }) => [
                styles.monthArrow,
                { backgroundColor: palette.surfaceSoft, opacity: pressed ? 0.7 : 1 },
              ]}
              accessibilityLabel="Tháng trước"
            >
              <Feather name="chevron-left" size={20} color={palette.text} />
            </Pressable>

            <View style={styles.monthCenter}>
              <Text style={[TYPE.heading, { color: palette.text }]}>
                Tháng {pad2(viewMonth)} / {viewYear}
              </Text>
              {!isViewingCurrentMonth && (
                <Pressable
                  onPress={jumpToToday}
                  style={[styles.todayChip, { backgroundColor: palette.primarySoft }]}
                >
                  <Text style={[TYPE.tiny, { color: palette.primaryStrong }]}>Về hôm nay</Text>
                </Pressable>
              )}
            </View>

            <Pressable
              onPress={() => moveMonth(1)}
              style={({ pressed }) => [
                styles.monthArrow,
                { backgroundColor: palette.surfaceSoft, opacity: pressed ? 0.7 : 1 },
              ]}
              accessibilityLabel="Tháng sau"
            >
              <Feather name="chevron-right" size={20} color={palette.text} />
            </Pressable>
          </View>

          <MonthSummaryCard
            summary={summary}
            palette={palette}
            onPressSettings={() => setSettingsOpen(true)}
          />

          <CuteCalendar
            year={viewYear}
            month={viewMonth}
            daysMap={summary.daysMap}
            palette={palette}
            onSelectDate={(dk) => setSelectedDate(dk)}
          />

          <LoanSection
            summary={summary}
            palette={palette}
            onAddLoan={() => openAddLoan()}
            onEditLoan={openEditLoan}
            onToggleSettled={(id) => {
              toggleLoanSettled(id);
              notify('Đã cập nhật trạng thái khoản vay ✨');
            }}
          />
        </View>
      </ScrollView>

      <DayShiftsSheet
        visible={selectedDate !== null}
        dateKey={selectedDate}
        shifts={selectedDayStats?.shifts ?? []}
        loans={selectedDayStats?.loans ?? []}
        presets={state.settings.quickPresets}
        palette={palette}
        onClose={() => setSelectedDate(null)}
        onAddShift={(input) => {
          addShift(input);
          notify('Đã ghi thêm đợt làm ✨');
        }}
        onUpdateShift={(shift) => {
          updateShift(shift);
          notify('Đã cập nhật đợt làm ✨');
        }}
        onDeleteShift={(id) => {
          deleteShift(id);
          notify('Đã xoá đợt làm');
        }}
        onQuickAddLoanForDate={(dk) => {
          setSelectedDate(null);
          setTimeout(() => openAddLoan(dk), 180);
        }}
      />

      <LoanSheet
        visible={loanSheetOpen}
        initialDate={loanInitialDate}
        editingLoan={editingLoan}
        palette={palette}
        onClose={() => setLoanSheetOpen(false)}
        onSaveNew={(input) => {
          addLoan(input);
          notify('Đã lưu khoản vay / ứng ✨');
        }}
        onSaveEdit={(loan) => {
          updateLoan(loan);
          notify('Đã cập nhật khoản vay / ứng ✨');
        }}
        onDelete={(id) => {
          deleteLoan(id);
          notify('Đã xoá khoản vay / ứng');
        }}
      />

      <ExportSheet
        visible={exportOpen}
        summary={summary}
        userName={state.settings.userName}
        palette={palette}
        onClose={() => setExportOpen(false)}
        onNotify={notify}
      />

      <SettingsSheet
        visible={settingsOpen}
        state={state}
        palette={palette}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onAddPreset={addPreset}
        onDeletePreset={deletePreset}
        onImportState={importState}
        onNotify={notify}
      />

      <Toast message={toast} palette={palette} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.sm,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    gap: SPACE.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  cuteTag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACE.md,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  gearBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    paddingHorizontal: SPACE.sm,
    paddingVertical: 8,
  },
  monthArrow: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  todayChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
});
