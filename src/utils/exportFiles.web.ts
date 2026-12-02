import type React from 'react';
import type { View } from 'react-native';
import type { Palette } from '../theme';
import type { AppState } from '../types';
import { buildMonthExcelFilename, generateMonthExcelBytes } from './excel';
import { buildMonthTableRows, type MonthSummary } from './summary';
import {
  formatDecimalHours,
  formatDurationCompact,
  formatDurationLong,
  formatShortDateVi,
  formatSignedVnd,
  formatVnd,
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

function shortMoney(amount: number): string {
  if (amount === 0) return '-';
  const sign = amount > 0 ? '+' : '-';
  const abs = Math.abs(amount);
  if (abs >= 1000 && abs % 1000 === 0) return `${sign}${abs / 1000}k`;
  return `${sign}${formatVnd(abs)}`;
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

/** Generates an offline 1-sheet .xlsx file and downloads/shares it. */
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
 * Renders a super clean, table-layout 2x Retina PNG poster:
 * Ngày | Sáng | Chiều | Tối | Giờ | Vay/Ứng + TỔNG CỘNG footer + Ghi chú vay/ứng.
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
    const width = 560;
    const pad = 20;
    const innerW = width - pad * 2;
    const tableRows = buildMonthTableRows(summary);
    const activeLoans = summary.loans.filter((l) => !l.settled);
    const fontFamily = '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

    const headerH = 74;
    const kpiH = 78;
    const thH = 34;
    const rowHeights = tableRows.map((r) => {
      const maxLines = Math.max(1, r.morning.length, r.afternoon.length, r.evening.length);
      return Math.max(38, 16 + maxLines * 15);
    });
    const totalRowH = 36;
    const tableBodyH = tableRows.length === 0 ? 48 : rowHeights.reduce((a, b) => a + b, 0);
    const tableH = thH + tableBodyH + totalRowH;
    const notesH = activeLoans.length > 0 ? 36 + activeLoans.length * 22 + 10 : 0;

    let totalH = pad + headerH + 12 + kpiH + 12 + tableH;
    if (notesH > 0) totalH += 12 + notesH;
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

    // Header banner
    drawRoundedRect(ctx, pad, y, innerW, headerH, 16);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const logoImg = await loadImage('/apple-touch-icon.png');
    const logoSize = 48;
    const logoX = pad + 13;
    const logoY = y + (headerH - logoSize) / 2;
    ctx.save();
    drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 13);
    ctx.clip();
    if (logoImg) ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
    else {
      ctx.fillStyle = palette.primarySoft;
      ctx.fillRect(logoX, logoY, logoSize, logoSize);
    }
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = palette.text;
    ctx.font = `800 20px ${fontFamily}`;
    ctx.fillText(`Bảng Công Tháng ${monthLabel}`, pad + 74, y + 36);

    ctx.fillStyle = palette.textMuted;
    ctx.font = `500 12px ${fontFamily}`;
    const subLine = `${userName.trim() ? `${userName.trim()} · ` : ''}${summary.workedDaysCount} ngày đi làm · ${summary.shiftCount} đợt`;
    ctx.fillText(subLine, pad + 74, y + 56);

    y += headerH + 12;

    // 2 KPI cards
    const gap = 10;
    const halfW = (innerW - gap) / 2;

    drawRoundedRect(ctx, pad, y, halfW, kpiH, 14);
    ctx.fillStyle = palette.primarySoft;
    ctx.fill();
    ctx.fillStyle = palette.textMuted;
    ctx.font = `700 10px ${fontFamily}`;
    ctx.fillText('TỔNG GIỜ LÀM', pad + 14, y + 22);
    ctx.fillStyle = palette.primaryStrong;
    ctx.font = `800 17px ${fontFamily}`;
    ctx.fillText(formatDurationLong(summary.totalMinutes), pad + 14, y + 46);
    ctx.fillStyle = palette.textMuted;
    ctx.font = `500 11px ${fontFamily}`;
    ctx.fillText(`Quy đổi: ${formatDecimalHours(summary.totalMinutes)} giờ`, pad + 14, y + 65);

    const rightX = pad + halfW + gap;
    drawRoundedRect(ctx, rightX, y, halfW, kpiH, 14);
    ctx.fillStyle =
      summary.netLoan > 0 ? palette.lendSoft : summary.netLoan < 0 ? palette.borrowSoft : palette.surface;
    ctx.fill();
    ctx.fillStyle = palette.textMuted;
    ctx.font = `700 10px ${fontFamily}`;
    ctx.fillText('TỔNG VAY / ỨNG', rightX + 14, y + 22);
    ctx.fillStyle =
      summary.netLoan > 0 ? palette.lend : summary.netLoan < 0 ? palette.borrow : palette.text;
    ctx.font = `800 17px ${fontFamily}`;
    ctx.fillText(formatSignedVnd(summary.netLoan), rightX + 14, y + 46);
    ctx.fillStyle = palette.textMuted;
    ctx.font = `500 10.5px ${fontFamily}`;
    ctx.fillText(
      fitText(ctx, `Vay -${formatVnd(summary.totalBorrowed)} · Cho +${formatVnd(summary.totalLent)}`, halfW - 24),
      rightX + 14,
      y + 65,
    );

    y += kpiH + 12;

    // Structured Table
    // Columns sum to innerW = 520: Date(66) | Sáng(108) | Chiều(108) | Tối(108) | Giờ(56) | Vay/Ứng(74)
    const cols = [
      { label: 'Ngày', w: 66 },
      { label: 'Ca sáng', w: 108 },
      { label: 'Ca chiều', w: 108 },
      { label: 'Ca tối', w: 108 },
      { label: 'Tổng giờ', w: 56 },
      { label: 'Vay/Ứng', w: 74 },
    ];
    const colX: number[] = [];
    let accX = pad;
    for (const c of cols) {
      colX.push(accX);
      accX += c.w;
    }

    ctx.save();
    drawRoundedRect(ctx, pad, y, innerW, tableH, 14);
    ctx.clip();

    // Table background
    ctx.fillStyle = palette.surface;
    ctx.fillRect(pad, y, innerW, tableH);

    // Table header row
    ctx.fillStyle = palette.primarySoft;
    ctx.fillRect(pad, y, innerW, thH);

    ctx.fillStyle = palette.primaryStrong;
    ctx.font = `700 11px ${fontFamily}`;
    ctx.textAlign = 'center';
    cols.forEach((c, i) => {
      ctx.fillText(c.label, colX[i] + c.w / 2, y + 21);
    });

    // Rows
    let ry = y + thH;
    if (tableRows.length === 0) {
      ctx.fillStyle = palette.textMuted;
      ctx.font = `400 12px ${fontFamily}`;
      ctx.fillText('Chưa có dữ liệu chấm công hay vay/ứng trong tháng này.', pad + innerW / 2, ry + 28);
      ry += 48;
    } else {
      tableRows.forEach((row, idx) => {
        const rh = rowHeights[idx];
        ctx.fillStyle = idx % 2 === 1 ? palette.bg : palette.surface;
        ctx.fillRect(pad, ry, innerW, rh);

        // Horizontal divider
        ctx.beginPath();
        ctx.moveTo(pad, ry);
        ctx.lineTo(pad + innerW, ry);
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Date + weekday
        ctx.fillStyle = palette.text;
        ctx.font = `700 11.5px ${fontFamily}`;
        ctx.fillText(formatShortDateVi(row.date), colX[0] + cols[0].w / 2, ry + 16);
        ctx.fillStyle = palette.textMuted;
        ctx.font = `600 9.5px ${fontFamily}`;
        ctx.fillText(weekdayShortVi(row.date), colX[0] + cols[0].w / 2, ry + 30);

        // Morning / Afternoon / Evening
        const shiftsArr = [row.morning, row.afternoon, row.evening];
        shiftsArr.forEach((arr, sIdx) => {
          const ci = sIdx + 1;
          const cx = colX[ci] + cols[ci].w / 2;
          if (arr.length === 0) {
            ctx.fillStyle = palette.borderStrong;
            ctx.font = `500 11px ${fontFamily}`;
            ctx.fillText('-', cx, ry + rh / 2 + 4);
          } else {
            ctx.fillStyle = palette.text;
            ctx.font = `500 10.5px ${fontFamily}`;
            const startLineY = ry + (rh - (arr.length - 1) * 14) / 2 + 4;
            arr.forEach((txt, li) => {
              ctx.fillText(fitText(ctx, txt, cols[ci].w - 8), cx, startLineY + li * 14);
            });
          }
        });

        // Total hours
        ctx.fillStyle = row.totalMinutes > 0 ? palette.primaryStrong : palette.borderStrong;
        ctx.font = `700 11.5px ${fontFamily}`;
        ctx.fillText(
          row.totalMinutes > 0 ? formatDurationCompact(row.totalMinutes) : '-',
          colX[4] + cols[4].w / 2,
          ry + rh / 2 + 4,
        );

        // Loan net
        ctx.fillStyle =
          row.netLoan < 0 ? palette.borrow : row.netLoan > 0 ? palette.lend : palette.borderStrong;
        ctx.font = `700 11px ${fontFamily}`;
        ctx.fillText(shortMoney(row.netLoan), colX[5] + cols[5].w / 2, ry + rh / 2 + 4);

        ry += rh;
      });
    }

    // Total footer row
    ctx.fillStyle = palette.surfaceSoft;
    ctx.fillRect(pad, ry, innerW, totalRowH);
    ctx.beginPath();
    ctx.moveTo(pad, ry);
    ctx.lineTo(pad + innerW, ry);
    ctx.strokeStyle = palette.borderStrong;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.font = `800 11px ${fontFamily}`;
    ctx.fillText('TỔNG', colX[0] + cols[0].w / 2, ry + 22);

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.textMuted;
    ctx.font = `600 11px ${fontFamily}`;
    ctx.fillText(`${summary.workedDaysCount} ngày đi làm · ${summary.shiftCount} đợt`, colX[1] + 10, ry + 22);

    ctx.textAlign = 'center';
    ctx.fillStyle = palette.primaryStrong;
    ctx.font = `800 12px ${fontFamily}`;
    ctx.fillText(formatDurationCompact(summary.totalMinutes), colX[4] + cols[4].w / 2, ry + 22);

    ctx.fillStyle =
      summary.netLoan < 0 ? palette.borrow : summary.netLoan > 0 ? palette.lend : palette.text;
    ctx.font = `800 11.5px ${fontFamily}`;
    ctx.fillText(shortMoney(summary.netLoan), colX[5] + cols[5].w / 2, ry + 22);

    // Vertical column grid lines (skip inside total span cols 2 & 3)
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    for (let i = 1; i < cols.length; i += 1) {
      const endLineY = i === 2 || i === 3 ? ry : y + tableH;
      ctx.beginPath();
      ctx.moveTo(colX[i], y);
      ctx.lineTo(colX[i], endLineY);
      ctx.stroke();
    }

    ctx.restore();

    // Outer table border
    drawRoundedRect(ctx, pad, y, innerW, tableH, 14);
    ctx.strokeStyle = palette.borderStrong;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    y += tableH;

    // Loan notes box
    if (activeLoans.length > 0) {
      y += 12;
      drawRoundedRect(ctx, pad, y, innerW, notesH, 14);
      ctx.fillStyle = palette.surface;
      ctx.fill();
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = palette.coin;
      ctx.font = `700 10.5px ${fontFamily}`;
      ctx.fillText('GHI CHÚ VAY / ỨNG', pad + 14, y + 22);

      let ny = y + 40;
      activeLoans.forEach((l) => {
        const isBorrow = l.direction === 'borrow';
        ctx.fillStyle = palette.text;
        ctx.font = `500 11.5px ${fontFamily}`;
        const label = `• ${formatShortDateVi(l.date)}: ${l.note || (isBorrow ? 'Tôi vay / ứng' : 'Quản lý vay')}`;
        ctx.fillText(fitText(ctx, label, innerW - 140), pad + 14, ny);

        ctx.textAlign = 'right';
        ctx.fillStyle = isBorrow ? palette.borrow : palette.lend;
        ctx.font = `700 11.5px ${fontFamily}`;
        ctx.fillText(formatSignedVnd(isBorrow ? -l.amount : l.amount), pad + innerW - 14, ny);
        ctx.textAlign = 'left';
        ny += 22;
      });
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = palette.textMuted;
    ctx.font = `600 10.5px ${fontFamily}`;
    ctx.fillText(`TinyShift · Tháng ${monthLabel}`, width / 2, totalH - 12);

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
