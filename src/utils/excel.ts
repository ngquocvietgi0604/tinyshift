import type { ShiftEntry } from '../types';
import type { MonthSummary } from './summary';
import {
  formatDateVi,
  formatDecimalHours,
  formatDurationCompact,
  formatDurationLong,
  formatTime,
  formatVnd,
  isOvernightShift,
  pad2,
  weekdayFullVi,
} from './time';

// Pure-TypeScript OOXML (.xlsx) generator using STORE-mode ZIP (method 0).
// Single worksheet: 1 row per day with Morning / Afternoon / Evening shift columns + Loans column + Totals.

function encodeUtf8(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i += 1) {
    let code = str.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = ((code - 0xd800) << 10) + (next - 0xdc00) + 0x10000;
        i += 1;
      }
    }
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return new Uint8Array(bytes);
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

type ZipEntry = { name: string; data: Uint8Array };

function buildZip(entries: ZipEntry[]): Uint8Array {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encodeUtf8(entry.name);
    const data = entry.data;
    const crc = crc32(data);
    const size = data.length;

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    localParts.push(local, data);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    centralParts.push(central);
    offset += local.length + data.length;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const part of localParts) {
    out.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    out.set(part, pos);
    pos += part.length;
  }
  out.set(eocd, pos);
  return out;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colLetter(colIndex1Based: number): string {
  let n = colIndex1Based;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

type CellSpec =
  | { kind: 'str'; value: string; style?: number }
  | { kind: 'num'; value: number; style?: number };

const S = {
  DEFAULT: 0,
  TITLE: 1,
  HEADER: 2,
  CELL: 3,
  CELL_CENTER: 4,
  NUM_DEC: 5,
  TOTAL_LABEL: 6,
  TOTAL_CENTER: 7,
  TOTAL_DEC: 8,
  BORROW_MONEY: 9,
  LEND_MONEY: 10,
  TOTAL_BORROW: 11,
  TOTAL_LEND: 12,
} as const;

function buildSheetXml(rows: CellSpec[][], colWidths: number[]): string {
  const colsXml = colWidths
    .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const rowsXml = rows
    .map((cells, rIdx) => {
      const rNum = rIdx + 1;
      const cellsXml = cells
        .map((cell, cIdx) => {
          const ref = `${colLetter(cIdx + 1)}${rNum}`;
          const styleAttr = cell.style ? ` s="${cell.style}"` : '';
          if (cell.kind === 'num') {
            return `<c r="${ref}"${styleAttr} t="n"><v>${cell.value}</v></c>`;
          }
          return `<c r="${ref}"${styleAttr} t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell.value)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rNum}">${cellsXml}</row>`;
    })
    .join('');

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<cols>${colsXml}</cols>` +
    `<sheetData>${rowsXml}</sheetData>` +
    `</worksheet>`
  );
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="165" formatCode="+#,##0&quot;đ&quot;;-#,##0&quot;đ&quot;;0&quot;đ&quot;"/>
    <numFmt numFmtId="166" formatCode="0.00"/>
  </numFmts>
  <fonts count="5">
    <font><sz val="11"/><color rgb="FF2D262B"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FFC85547"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF2D262B"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFD85A6A"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF2E966C"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFE8E2"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFF4E8"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFE7CFC0"/></left>
      <right style="thin"><color rgb="FFE7CFC0"/></right>
      <top style="thin"><color rgb="FFE7CFC0"/></top>
      <bottom style="thin"><color rgb="FFE7CFC0"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="13">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
    <xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
    <xf numFmtId="166" fontId="2" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>
    <xf numFmtId="165" fontId="3" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>
    <xf numFmtId="165" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>
    <xf numFmtId="165" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>
    <xf numFmtId="165" fontId="4" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>
  </cellXfs>
</styleSheet>`;

const CONTENT_TYPES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

const ROOT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

const WORKBOOK_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Bang cong" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

const WORKBOOK_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

export function buildMonthExcelFilename(year: number, month: number): string {
  return `TinyShift_Thang_${pad2(month)}_${year}.xlsx`;
}

function classifyShiftSlot(shift: ShiftEntry): 'morning' | 'afternoon' | 'evening' {
  const noteLower = shift.note.toLowerCase();
  if (noteLower.includes('sáng')) return 'morning';
  if (noteLower.includes('chiều')) return 'afternoon';
  if (noteLower.includes('tối') || noteLower.includes('đêm')) return 'evening';
  // Fallback by start time: < 12:00 morning, 12:00..17:59 afternoon, >= 18:00 evening
  if (shift.startMinutes < 12 * 60) return 'morning';
  if (shift.startMinutes < 18 * 60) return 'afternoon';
  return 'evening';
}

function formatShiftRange(shift: ShiftEntry): string {
  const endText = isOvernightShift(shift.startMinutes, shift.endMinutes)
    ? `${formatTime(shift.endMinutes)} (+1)`
    : formatTime(shift.endMinutes);
  return `${formatTime(shift.startMinutes)}-${endText}`;
}

/**
 * Generates a clean 1-sheet .xlsx binary (Uint8Array):
 * Each active day (has work shifts and/or loans) is 1 single row with:
 * STT | Ngày | Thứ | Ca sáng | Ca chiều | Ca tối | Tổng giờ | Quy đổi (h) | Vay / Ứng (VNĐ) | Ghi chú
 */
export function generateMonthExcelBytes(summary: MonthSummary, userName = ''): Uint8Array {
  const monthLabel = `${pad2(summary.month)}/${summary.year}`;
  const ownerSuffix = userName.trim() ? ` - ${userName.trim()}` : '';

  const rows: CellSpec[][] = [
    [{ kind: 'str', value: `TINYSHIFT - BẢNG CHẤM CÔNG THÁNG ${monthLabel}${ownerSuffix}`, style: S.TITLE }],
    [
      {
        kind: 'str',
        value: `Tổng giờ làm: ${formatDurationLong(summary.totalMinutes)} (${formatDecimalHours(summary.totalMinutes)} giờ) · ${summary.workedDaysCount} ngày · Vay/Ứng: Vay -${formatVnd(summary.totalBorrowed)} / Cho vay +${formatVnd(summary.totalLent)}`,
      },
    ],
    [],
    [
      { kind: 'str', value: 'STT', style: S.HEADER },
      { kind: 'str', value: 'Ngày', style: S.HEADER },
      { kind: 'str', value: 'Thứ', style: S.HEADER },
      { kind: 'str', value: 'Ca sáng', style: S.HEADER },
      { kind: 'str', value: 'Ca chiều', style: S.HEADER },
      { kind: 'str', value: 'Ca tối', style: S.HEADER },
      { kind: 'str', value: 'Tổng giờ', style: S.HEADER },
      { kind: 'str', value: 'Quy đổi (h)', style: S.HEADER },
      { kind: 'str', value: 'Vay / Ứng (VNĐ)', style: S.HEADER },
      { kind: 'str', value: 'Ghi chú', style: S.HEADER },
    ],
  ];

  // Combine every day that has either shifts OR loans, sorted ascending by date (1 row per day!)
  const activeDays = Object.values(summary.daysMap)
    .filter((d) => d.shiftCount > 0 || d.hasLoan)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (activeDays.length === 0) {
    rows.push([{ kind: 'str', value: 'Chưa có dữ liệu chấm công hay vay/ứng trong tháng này.', style: S.CELL }]);
  } else {
    activeDays.forEach((day, idx) => {
      const morning: string[] = [];
      const afternoon: string[] = [];
      const evening: string[] = [];
      const notes: string[] = [];

      for (const shift of day.shifts) {
        const range = formatShiftRange(shift);
        const slot = classifyShiftSlot(shift);
        if (slot === 'morning') morning.push(range);
        else if (slot === 'afternoon') afternoon.push(range);
        else evening.push(range);

        const cleanNote = shift.note.trim();
        if (
          cleanNote &&
          cleanNote.toLowerCase() !== 'ca sáng' &&
          cleanNote.toLowerCase() !== 'ca chiều' &&
          cleanNote.toLowerCase() !== 'ca tối'
        ) {
          notes.push(cleanNote);
        }
      }

      for (const loan of day.loans) {
        const prefix = loan.direction === 'borrow' ? 'Vay' : 'Cho vay';
        const amtText = `${loan.direction === 'borrow' ? '-' : '+'}${formatVnd(loan.amount)}`;
        const settledTag = loan.settled ? ' [Đã trả riêng]' : '';
        const detail = loan.note ? `${prefix}: ${loan.note} (${amtText})${settledTag}` : `${prefix} ${amtText}${settledTag}`;
        notes.push(detail);
      }

      const loanCell: CellSpec =
        day.netLoan !== 0
          ? { kind: 'num', value: day.netLoan, style: day.netLoan < 0 ? S.BORROW_MONEY : S.LEND_MONEY }
          : { kind: 'str', value: '', style: S.CELL_CENTER };

      rows.push([
        { kind: 'num', value: idx + 1, style: S.CELL_CENTER },
        { kind: 'str', value: formatDateVi(day.date), style: S.CELL_CENTER },
        { kind: 'str', value: weekdayFullVi(day.date), style: S.CELL_CENTER },
        { kind: 'str', value: morning.join(', '), style: S.CELL_CENTER },
        { kind: 'str', value: afternoon.join(', '), style: S.CELL_CENTER },
        { kind: 'str', value: evening.join(', '), style: S.CELL_CENTER },
        {
          kind: 'str',
          value: day.totalMinutes > 0 ? formatDurationCompact(day.totalMinutes) : '',
          style: S.CELL_CENTER,
        },
        day.totalMinutes > 0
          ? { kind: 'num', value: Number((day.totalMinutes / 60).toFixed(2)), style: S.NUM_DEC }
          : { kind: 'str', value: '', style: S.CELL_CENTER },
        loanCell,
        { kind: 'str', value: notes.join(' · '), style: S.CELL },
      ]);
    });
  }

  // Totals row
  const loanSummaryNote =
    summary.totalBorrowed > 0 || summary.totalLent > 0
      ? `Tôi vay -${formatVnd(summary.totalBorrowed)} · Quản lý vay +${formatVnd(summary.totalLent)}`
      : '';

  rows.push([
    { kind: 'str', value: '', style: S.TOTAL_LABEL },
    { kind: 'str', value: 'TỔNG CỘNG', style: S.TOTAL_LABEL },
    { kind: 'str', value: `${summary.workedDaysCount} ngày`, style: S.TOTAL_CENTER },
    { kind: 'str', value: '', style: S.TOTAL_LABEL },
    { kind: 'str', value: '', style: S.TOTAL_LABEL },
    { kind: 'str', value: `${summary.shiftCount} đợt`, style: S.TOTAL_CENTER },
    { kind: 'str', value: formatDurationCompact(summary.totalMinutes), style: S.TOTAL_CENTER },
    { kind: 'num', value: Number((summary.totalMinutes / 60).toFixed(2)), style: S.TOTAL_DEC },
    {
      kind: 'num',
      value: summary.netLoan,
      style: summary.netLoan < 0 ? S.TOTAL_BORROW : S.TOTAL_LEND,
    },
    { kind: 'str', value: loanSummaryNote, style: S.TOTAL_LABEL },
  ]);

  const sheet1Xml = buildSheetXml(rows, [6, 13, 11, 15, 15, 15, 11, 12, 18, 34]);

  return buildZip([
    { name: '[Content_Types].xml', data: encodeUtf8(CONTENT_TYPES_XML) },
    { name: '_rels/.rels', data: encodeUtf8(ROOT_RELS_XML) },
    { name: 'xl/workbook.xml', data: encodeUtf8(WORKBOOK_XML) },
    { name: 'xl/_rels/workbook.xml.rels', data: encodeUtf8(WORKBOOK_RELS_XML) },
    { name: 'xl/styles.xml', data: encodeUtf8(STYLES_XML) },
    { name: 'xl/worksheets/sheet1.xml', data: encodeUtf8(sheet1Xml) },
  ]);
}
