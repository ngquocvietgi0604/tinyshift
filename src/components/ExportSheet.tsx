import { Icon as Feather } from './Icon';
import * as Haptics from 'expo-haptics';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { RADIUS, SPACE, TYPE, type Palette } from '../theme';
import {
  captureReceiptPng,
  exportMonthExcel,
  saveImageToGallery,
  shareImageFile,
} from '../utils/exportFiles';
import type { MonthSummary } from '../utils/summary';
import { pad2 } from '../utils/time';
import { ReceiptPoster } from './ReceiptPoster';

type Props = {
  visible: boolean;
  summary: MonthSummary;
  userName: string;
  palette: Palette;
  onClose: () => void;
  onNotify: (message: string) => void;
};

export function ExportSheet({ visible, summary, userName, palette, onClose, onNotify }: Props) {
  const [mode, setMode] = useState<'image' | 'excel'>('image');
  const [busy, setBusy] = useState(false);
  const posterRef = useRef<React.ComponentRef<typeof View> | null>(null);

  const monthLabel = `${pad2(summary.month)}/${summary.year}`;

  const handleSaveImage = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const uri = await captureReceiptPng(posterRef, summary, userName, palette);
      if (!uri) {
        onNotify('Không chụp được ảnh, thử lại nhé!');
        return;
      }
      const res = await saveImageToGallery(uri);
      if (res === 'ok') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        onNotify('Đã tải ảnh bảng công ✨');
        onClose();
      } else if (res === 'denied') {
        onNotify('Cần cấp quyền Thư viện ảnh để lưu nha!');
      } else {
        onNotify('Chưa lưu được vào Thư viện, hãy dùng nút Chia sẻ nhé!');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleShareImage = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const uri = await captureReceiptPng(posterRef, summary, userName, palette);
      if (!uri) {
        onNotify('Không tạo được ảnh, thử lại nhé!');
        return;
      }
      const res = await shareImageFile(uri, summary.year, summary.month);
      if (res === 'ok') {
        onNotify('Đã mở chia sẻ ảnh bảng công 🌸');
      } else {
        onNotify('Thiết bị không hỗ trợ chia sẻ tệp.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleExportExcel = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await exportMonthExcel(summary, userName);
      if (res === 'ok') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        onNotify(`Đã xuất file Excel tháng ${monthLabel} ✨`);
      } else if (res === 'unavailable') {
        onNotify('Thiết bị không hỗ trợ chia sẻ file.');
      } else {
        onNotify('Xuất Excel gặp lỗi, thử lại nhé!');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }]} onPress={onClose} />

        <View style={[styles.sheet, { backgroundColor: palette.surface }]}>
          <View style={[styles.handle, { backgroundColor: palette.borderStrong }]} />

          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[TYPE.title, { color: palette.text }]}>Xuất bảng tháng {monthLabel}</Text>
              <Text style={[TYPE.caption, { color: palette.textMuted }]}>
                Chọn tải Ảnh tổng kết hoặc file Excel (.xlsx)
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: palette.surfaceSoft }]}
            >
              <Feather name="x" size={18} color={palette.text} />
            </Pressable>
          </View>

          {/* Segmented switcher */}
          <View style={[styles.segmentTrack, { backgroundColor: palette.surfaceAlt }]}>
            <Pressable
              onPress={() => setMode('image')}
              style={[
                styles.segmentBtn,
                mode === 'image' && { backgroundColor: palette.surface },
              ]}
            >
              <Feather
                name="image"
                size={15}
                color={mode === 'image' ? palette.primaryStrong : palette.textMuted}
              />
              <Text
                style={[
                  TYPE.bodyStrong,
                  { color: mode === 'image' ? palette.primaryStrong : palette.textMuted },
                ]}
              >
                Xuất Ảnh (.png)
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setMode('excel')}
              style={[
                styles.segmentBtn,
                mode === 'excel' && { backgroundColor: palette.surface },
              ]}
            >
              <Feather
                name="file-text"
                size={15}
                color={mode === 'excel' ? palette.primaryStrong : palette.textMuted}
              />
              <Text
                style={[
                  TYPE.bodyStrong,
                  { color: mode === 'excel' ? palette.primaryStrong : palette.textMuted },
                ]}
              >
                Xuất Excel (.xlsx)
              </Text>
            </Pressable>
          </View>

          {mode === 'image' ? (
            <>
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.previewScroll}
              >
                <View ref={posterRef} collapsable={false}>
                  <ReceiptPoster summary={summary} userName={userName} palette={palette} />
                </View>
              </ScrollView>

              <View style={styles.footerActions}>
                <Pressable
                  onPress={handleSaveImage}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    { backgroundColor: palette.primary, opacity: pressed || busy ? 0.8 : 1 },
                  ]}
                >
                  {busy ? (
                    <ActivityIndicator color={palette.onPrimary} size="small" />
                  ) : (
                    <>
                      <Feather name="download" size={17} color={palette.onPrimary} />
                      <Text style={[TYPE.button, { color: palette.onPrimary }]}>Tải ảnh về máy</Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  onPress={handleShareImage}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    {
                      backgroundColor: palette.primarySoft,
                      opacity: pressed || busy ? 0.8 : 1,
                    },
                  ]}
                >
                  <Feather name="share-2" size={17} color={palette.primaryStrong} />
                  <Text style={[TYPE.button, { color: palette.primaryStrong }]}>Chia sẻ</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.excelPanel}>
              <View style={[styles.excelInfoCard, { backgroundColor: palette.bg, borderColor: palette.border }]}>
                <View style={[styles.excelIcon, { backgroundColor: palette.lendSoft }]}>
                  <Feather name="grid" size={24} color={palette.lend} />
                </View>
                <Text style={[TYPE.heading, { color: palette.text, textAlign: 'center' }]}>
                  TinyShift_Thang_{pad2(summary.month)}_{summary.year}.xlsx
                </Text>
                <Text style={[TYPE.caption, { color: palette.textMuted, textAlign: 'center' }]}>
                  File Excel gọn 1 trang tính duy nhất (mỗi ngày 1 dòng) mở trực tiếp bằng Excel, Google Sheets hoặc Zalo:
                </Text>

                <View style={styles.sheetBullets}>
                  <View style={[styles.bulletRow, { backgroundColor: palette.surface }]}>
                    <Feather name="check-circle" size={15} color={palette.lend} />
                    <Text style={[TYPE.caption, { color: palette.text, flex: 1 }]}>
                      <Text style={TYPE.captionStrong}>Cột Ca sáng / Ca chiều / Ca tối:</Text> Gom tất cả các đợt trong cùng 1 ngày về đúng 1 dòng + Tổng giờ.
                    </Text>
                  </View>
                  <View style={[styles.bulletRow, { backgroundColor: palette.surface }]}>
                    <Feather name="check-circle" size={15} color={palette.lend} />
                    <Text style={[TYPE.caption, { color: palette.text, flex: 1 }]}>
                      <Text style={TYPE.captionStrong}>Cột Vay / Ứng & Tổng cộng:</Text> Gộp ngay trên cùng 1 bảng theo từng ngày kèm dòng tổng giờ & tổng vay cuối bảng.
                    </Text>
                  </View>
                </View>
              </View>

              <Pressable
                onPress={handleExportExcel}
                disabled={busy}
                style={({ pressed }) => [
                  styles.excelExportBtn,
                  { backgroundColor: palette.lend, opacity: pressed || busy ? 0.8 : 1 },
                ]}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Feather name="share" size={17} color="#FFFFFF" />
                    <Text style={[TYPE.button, { color: '#FFFFFF' }]}>Xuất & Chia sẻ Excel (.xlsx)</Text>
                  </>
                )}
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACE.lg,
    paddingTop: SPACE.sm,
    paddingBottom: SPACE.xl,
  },
  handle: {
    width: 42,
    height: 4.5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: SPACE.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    marginBottom: SPACE.md,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    padding: 4,
    gap: 4,
    marginBottom: SPACE.md,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: RADIUS.sm + 2,
  },
  previewScroll: {
    paddingBottom: SPACE.md,
  },
  footerActions: {
    flexDirection: 'row',
    gap: SPACE.sm,
    paddingTop: SPACE.sm,
  },
  primaryBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  excelExportBtn: {
    width: '100%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    paddingVertical: 13,
    paddingHorizontal: SPACE.lg,
    borderRadius: RADIUS.md,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  excelPanel: {
    gap: SPACE.md,
    paddingBottom: SPACE.md,
  },
  excelInfoCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACE.lg,
    alignItems: 'center',
    gap: SPACE.sm,
  },
  excelIcon: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  sheetBullets: {
    width: '100%',
    gap: SPACE.sm,
    marginTop: SPACE.sm,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACE.sm,
    borderRadius: RADIUS.md,
    padding: SPACE.md,
  },
});
