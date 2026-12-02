import type React from 'react';
import type { View } from 'react-native';
import type { Palette } from '../theme';
import type { AppState } from '../types';
import { buildMonthExcelFilename, generateMonthExcelBytes } from './excel';
import type { MonthSummary } from './summary';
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
  todayDateKey,
  weekdayShortVi,
} from './time';

export type ExportOutcome = 'ok' | 'unavailable' | 'denied' | 'cancelled' | 'error';

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function shareOrDownloadFile(blob: Blob, filename: string, title: string): Promise<void> {
  try {
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    if (nav && typeof File !== 'undefined' && typeof nav.share === 'function') {
      const file = new File([blob], filename, { type: blob.type });
      if (typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], title });
        return;
      }
    }
  } catch (err) {
    if (err && typeof err === 'object' && 'name' in err && (err as { name?: string }).name === 'AbortError') {
      return;
    }
  }
  triggerBrowserDownload(blob, filename);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Generates an offline .xlsx file and downloads/shares it in the browser (works on Safari iPhone). */
export async function exportMonthExcel(summary: MonthSummary, userName: string): Promise<ExportOutcome> {
  try {
    const bytes = generateMonthExcelBytes(summary, userName);
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const filename = buildMonthExcelFilename(summary.year, summary.month);
    await shareOrDownloadFile(blob, filename, `Bảng công tháng ${pad2(summary.month)}/${summary.year}`);
    return 'ok';
  } catch {
    return 'error';
  }
}

/**
 * Renders a crisp 2x Retina PNG poster of the month's worked days, shifts, total hours,
 * and borrow/lend adjustments using HTML5 Canvas (works offline on iOS Safari & desktop).
 */
export async function captureReceiptPng(
  _viewRef: React.RefObject<React.ComponentRef<typeof View> | null>,
  summary: MonthSummary,
  userName: string,
  palette: Palette,
): Promise<string | null> {
  try {
    if (typeof document === 'undefined') return null;

    const scale = 2;
    const width = 440;
    const pad = 20;
    const innerW = width - pad * 2;
    const activeLoans = summary.loans.filter((l) => !l.settled);
    const hasWage = summary.hourlyRate > 0;
    const fontFamily = '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

    const headerH = userName.trim() ? 86 : 74;
    const kpiH = 88;
    const dayRowHeights = summary.workedDays.map((d) => Math.max(36, 14 + d.shifts.length * 18));
    const daysCardH =
      summary.workedDays.length === 0
        ? 68
        : 40 + dayRowHeights.reduce((a, b) => a + b, 0) + 12;
    const loansCardH = activeLoans.length > 0 ? 40 + activeLoans.length * 28 + 12 : 0;
    const footerH = hasWage ? 66 : 0;

    let totalH = pad + headerH + 12 + kpiH + 12 + daysCardH;
    if (loansCardH > 0) totalH += 12 + loansCardH;
    if (footerH > 0) totalH += 12 + footerH;
    totalH += 34;

    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = totalH * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.scale(scale, scale);

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, totalH);

    let y = pad;
    const monthLabel = `${pad2(summary.month)}/${summary.year}`;

    // Header card
    drawRoundedRect(ctx, pad, y, innerW, headerH, 18);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Cute Mochi Cat logo badge
    const logoImg = await loadImage('/apple-touch-icon.png');
    const logoSize = 50;
    const logoX = pad + 12;
    const logoY = y + (headerH - logoSize) / 2;
    ctx.save();
    drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 14);
    ctx.clip();
    if (logoImg) {
      ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
    } else {
      ctx.fillStyle = palette.primarySoft;
      ctx.fillRect(logoX, logoY, logoSize, logoSize);
    }
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = palette.primaryStrong;
    ctx.font = `700 11px ${fontFamily}`;
    ctx.fillText('TINYSHIFT ✨', pad + 74, y + 26);

    ctx.fillStyle = palette.text;
    ctx.font = `800 19px ${fontFamily}`;
    ctx.fillText(`Bảng Công Tháng ${monthLabel}`, pad + 74, y + 49);

    if (userName.trim()) {
      ctx.fillStyle = palette.textMuted;
      ctx.font = `500 12px ${fontFamily}`;
      ctx.fillText(fitText(ctx, `Nhân viên: ${userName.trim()}`, innerW - 90), pad + 74, y + 70);
    }

    y += headerH + 12;

    // 2 KPI cards
    const gap = 10;
    const halfW = (innerW - gap) / 2;

    drawRoundedRect(ctx, pad, y, halfW, kpiH, 16);
    ctx.fillStyle = palette.primarySoft;
    ctx.fill();
    ctx.fillStyle = palette.textMuted;
    ctx.font = `700 10px ${fontFamily}`;
    ctx.fillText('TỔNG GIỜ LÀM', pad + 14, y + 24);
    ctx.fillStyle = palette.primaryStrong;
    ctx.font = `800 16px ${fontFamily}`;
    ctx.fillText(fitText(ctx, formatDurationLong(summary.totalMinutes), halfW - 24), pad + 14, y + 49);
    ctx.fillStyle = palette.textMuted;
    ctx.font = `500 11px ${fontFamily}`;
    ctx.fillText(
      `${formatDecimalHours(summary.totalMinutes)}h · ${summary.workedDaysCount} ngày · ${summary.shiftCount} đợt`,
      pad + 14,
      y + 70,
    );

    const rightX = pad + halfW + gap;
    drawRoundedRect(ctx, rightX, y, halfW, kpiH, 16);
    ctx.fillStyle =
      summary.netLoan > 0 ? palette.lendSoft : summary.netLoan < 0 ? palette.borrowSoft : palette.surface;
    ctx.fill();
    ctx.fillStyle = palette.textMuted;
    ctx.font = `700 10px ${fontFamily}`;
    ctx.fillText('TỔNG VAY / ỨNG', rightX + 14, y + 24);
    ctx.fillStyle =
      summary.netLoan > 0 ? palette.lend : summary.netLoan < 0 ? palette.borrow : palette.text;
    ctx.font = `800 16px ${fontFamily}`;
    ctx.fillText(fitText(ctx, formatSignedVnd(summary.netLoan), halfW - 24), rightX + 14, y + 49);
    ctx.fillStyle = palette.textMuted;
    ctx.font = `500 10.5px ${fontFamily}`;
    ctx.fillText(
      fitText(ctx, `Vay -${formatVnd(summary.totalBorrowed)} · Cho +${formatVnd(summary.totalLent)}`, halfW - 24),
      rightX + 14,
      y + 70,
    );

    y += kpiH + 12;

    // Worked days card
    drawRoundedRect(ctx, pad, y, innerW, daysCardH, 16);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = palette.primaryStrong;
    ctx.font = `700 11px ${fontFamily}`;
    ctx.fillText(`CÁC NGÀY ĐI LÀM (${summary.workedDaysCount} NGÀY)`, pad + 14, y + 24);

    if (summary.workedDays.length === 0) {
      ctx.fillStyle = palette.textMuted;
      ctx.font = `400 12px ${fontFamily}`;
      ctx.fillText('Chưa có ngày làm nào trong tháng.', pad + 14, y + 50);
    } else {
      let rowY = y + 36;
      summary.workedDays.forEach((day, idx) => {
        const rh = dayRowHeights[idx];
        if (idx > 0) {
          ctx.beginPath();
          ctx.moveTo(pad + 14, rowY);
          ctx.lineTo(pad + innerW - 14, rowY);
          ctx.strokeStyle = palette.border;
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.fillStyle = palette.text;
        ctx.font = `700 12px ${fontFamily}`;
        ctx.fillText(formatShortDateVi(day.date), pad + 14, rowY + 17);
        ctx.fillStyle = palette.textMuted;
        ctx.font = `600 10px ${fontFamily}`;
        ctx.fillText(weekdayShortVi(day.date), pad + 14, rowY + 31);

        ctx.fillStyle = palette.text;
        ctx.font = `500 12px ${fontFamily}`;
        day.shifts.forEach((s, sIdx) => {
          const line =
            `${formatTime(s.startMinutes)}–${formatTime(s.endMinutes)}` +
            `${isOvernightShift(s.startMinutes, s.endMinutes) ? ' (+1)' : ''}` +
            `${s.note ? ` · ${s.note}` : ''}`;
          ctx.fillText(fitText(ctx, line, innerW - 142), pad + 64, rowY + 18 + sIdx * 18);
        });

        const durText = formatDurationCompact(day.totalMinutes);
        const badgeW = 54;
        const badgeX = pad + innerW - 14 - badgeW;
        const badgeY = rowY + (rh - 22) / 2;
        drawRoundedRect(ctx, badgeX, badgeY, badgeW, 22, 11);
        ctx.fillStyle = palette.surfaceSoft;
        ctx.fill();
        ctx.fillStyle = palette.primaryStrong;
        ctx.font = `700 11px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.fillText(durText, badgeX + badgeW / 2, badgeY + 15);
        ctx.textAlign = 'left';

        rowY += rh;
      });
    }

    y += daysCardH;

    // Loans card
    if (activeLoans.length > 0) {
      y += 12;
      drawRoundedRect(ctx, pad, y, innerW, loansCardH, 16);
      ctx.fillStyle = palette.surface;
      ctx.fill();
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = palette.coin;
      ctx.font = `700 11px ${fontFamily}`;
      ctx.fillText(`CHI TIẾT VAY / ỨNG (${activeLoans.length} KHOẢN)`, pad + 14, y + 24);

      let lY = y + 36;
      activeLoans.forEach((l, idx) => {
        if (idx > 0) {
          ctx.beginPath();
          ctx.moveTo(pad + 14, lY);
          ctx.lineTo(pad + innerW - 14, lY);
          ctx.strokeStyle = palette.border;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        const isBorrow = l.direction === 'borrow';
        ctx.fillStyle = palette.textMuted;
        ctx.font = `500 11.5px ${fontFamily}`;
        ctx.fillText(formatShortDateVi(l.date), pad + 14, lY + 18);

        ctx.fillStyle = palette.text;
        ctx.font = `500 12px ${fontFamily}`;
        const label = l.note || (isBorrow ? 'Tôi vay / ứng' : 'Quản lý vay');
        ctx.fillText(fitText(ctx, label, innerW - 165), pad + 64, lY + 18);

        ctx.fillStyle = isBorrow ? palette.borrow : palette.lend;
        ctx.font = `700 12px ${fontFamily}`;
        ctx.textAlign = 'right';
        ctx.fillText(formatSignedVnd(isBorrow ? -l.amount : l.amount), pad + innerW - 14, lY + 18);
        ctx.textAlign = 'left';

        lY += 28;
      });

      y += loansCardH;
    }

    // Take-home footer banner
    if (hasWage) {
      y += 12;
      drawRoundedRect(ctx, pad, y, innerW, footerH, 16);
      ctx.fillStyle = palette.primary;
      ctx.fill();

      ctx.fillStyle = palette.onPrimary;
      ctx.globalAlpha = 0.9;
      ctx.font = `500 11px ${fontFamily}`;
      ctx.fillText(
        `Công ${formatVnd(summary.estimatedPay)} ${formatSignedVnd(summary.netLoan)}`,
        pad + 16,
        y + 24,
      );
      ctx.globalAlpha = 1;
      ctx.font = `700 12px ${fontFamily}`;
      ctx.fillText('THỰC NHẬN DỰ KIẾN', pad + 16, y + 46);

      ctx.font = `800 20px ${fontFamily}`;
      ctx.textAlign = 'right';
      ctx.fillText(formatVnd(Math.max(0, summary.takeHome)), pad + innerW - 16, y + 42);
      ctx.textAlign = 'left';

      y += footerH;
    }

    ctx.fillStyle = palette.textMuted;
    ctx.font = `600 10.5px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Tạo bằng TinyShift · Tháng ${monthLabel}`, width / 2, totalH - 12);

    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export async function saveImageToGallery(dataUrl: string): Promise<ExportOutcome> {
  try {
    const blob = await dataUrlToBlob(dataUrl);
    const filename = `TinyShift_BangCong_${todayDateKey()}.png`;
    await shareOrDownloadFile(blob, filename, 'Bảng công TinyShift');
    return 'ok';
  } catch {
    return 'error';
  }
}

export async function shareImageFile(dataUrl: string, year: number, month: number): Promise<ExportOutcome> {
  try {
    const blob = await dataUrlToBlob(dataUrl);
    const filename = `TinyShift_Thang_${pad2(month)}_${year}.png`;
    await shareOrDownloadFile(blob, filename, `Bảng công tháng ${pad2(month)}/${year}`);
    return 'ok';
  } catch {
    return 'error';
  }
}

export async function exportJsonBackup(state: AppState): Promise<ExportOutcome> {
  try {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const filename = `TinyShift_Backup_${todayDateKey()}.json`;
    await shareOrDownloadFile(blob, filename, 'Sao lưu dữ liệu TinyShift');
    return 'ok';
  } catch {
    return 'error';
  }
}
