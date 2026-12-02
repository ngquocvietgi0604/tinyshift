import { ImageFormat, makeImageFromView } from '@shopify/react-native-skia';
import { Directory, File, Paths } from 'expo-file-system';
import { requestPermissionsAsync, saveToLibraryAsync } from 'expo-media-library/legacy';
import * as Sharing from 'expo-sharing';
import type React from 'react';
import type { View } from 'react-native';
import type { Palette } from '../theme';
import type { AppState } from '../types';
import { buildMonthExcelFilename, generateMonthExcelBytes } from './excel';
import type { MonthSummary } from './summary';
import { pad2, todayDateKey } from './time';

function exportDir(): Directory {
  const dir = new Directory(Paths.cache, 'tinyshift-exports');
  dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export type ExportOutcome = 'ok' | 'unavailable' | 'denied' | 'cancelled' | 'error';

/** Generates an offline .xlsx file for the month and opens the OS share/save sheet. */
export async function exportMonthExcel(summary: MonthSummary, userName: string): Promise<ExportOutcome> {
  try {
    if (!(await Sharing.isAvailableAsync())) return 'unavailable';
    const bytes = generateMonthExcelBytes(summary, userName);
    const filename = buildMonthExcelFilename(summary.year, summary.month);
    const file = new File(exportDir(), filename);
    file.writeSync(bytes);
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      UTI: 'org.openxmlformats.spreadsheetml.sheet',
      dialogTitle: `Xuất Excel tháng ${pad2(summary.month)}/${summary.year}`,
    });
    return 'ok';
  } catch {
    return 'error';
  }
}

/** Captures the cute monthly receipt React Native View into a crisp PNG file in cache. */
export async function captureReceiptPng(
  viewRef: React.RefObject<React.ComponentRef<typeof View> | null>,
  summary: MonthSummary,
  _userName: string,
  _palette: Palette,
): Promise<string | null> {
  try {
    const snapshot = await makeImageFromView(
      viewRef as unknown as React.RefObject<React.Component<unknown, unknown> | null>,
    );
    if (!snapshot) return null;
    const pngBytes = snapshot.encodeToBytes(ImageFormat.PNG);
    const filename = `TinyShift_Thang_${pad2(summary.month)}_${summary.year}.png`;
    const file = new File(exportDir(), filename);
    file.writeSync(pngBytes);
    return file.uri;
  } catch {
    return null;
  }
}

/** Saves the captured monthly summary PNG directly into the device's Photo Gallery. */
export async function saveImageToGallery(uri: string): Promise<ExportOutcome> {
  try {
    const perm = await requestPermissionsAsync(true);
    if (!perm.granted) return 'denied';
    await saveToLibraryAsync(uri);
    return 'ok';
  } catch {
    return 'error';
  }
}

/** Shares the captured monthly summary PNG via Zalo / Messenger / etc. */
export async function shareImageFile(uri: string, year: number, month: number): Promise<ExportOutcome> {
  try {
    if (!(await Sharing.isAvailableAsync())) return 'unavailable';
    await Sharing.shareAsync(uri, {
      mimeType: 'image/png',
      UTI: 'public.png',
      dialogTitle: `Bảng công tháng ${pad2(month)}/${year}`,
    });
    return 'ok';
  } catch {
    return 'error';
  }
}

/** Exports full local app data to a portable JSON backup file. */
export async function exportJsonBackup(state: AppState): Promise<ExportOutcome> {
  try {
    if (!(await Sharing.isAvailableAsync())) return 'unavailable';
    const file = new File(exportDir(), `TinyShift_Backup_${todayDateKey()}.json`);
    file.writeSync(JSON.stringify(state, null, 2));
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: 'Sao lưu dữ liệu TinyShift',
    });
    return 'ok';
  } catch {
    return 'error';
  }
}
