import { AdminOrder, AdminOrderItem } from './storeTypes';
import { Expense, ProfitSummary } from '../types';

function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatItemCustomDetails(item: AdminOrderItem): string {
  const parts: string[] = [];

  if (item.variants) {
    Object.entries(item.variants).forEach(([k, v]) => {
      if (v) parts.push(`${k}: ${v}`);
    });
  }
  if (item.personalisation) {
    Object.entries(item.personalisation).forEach(([k, v]) => {
      if (v) parts.push(`${k}: ${v}`);
    });
  }
  if (item.customizationDetails) {
    Object.entries(item.customizationDetails).forEach(([k, v]) => {
      if (v === null || v === undefined || v === '') return;
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        parts.push(`${k}: ${String(v)}`);
      }
    });
  }

  return parts.join(' | ');
}

export function formatOrderCustomDetails(order: AdminOrder): string {
  const entries = (order.items || [])
    .map((it) => {
      const detail = formatItemCustomDetails(it);
      if (!detail) return '';
      return order.items.length > 1 ? `${it.productName} [${detail}]` : detail;
    })
    .filter(Boolean);
  return entries.join('; ');
}

export interface WorkshopReportMetrics {
  totalOrders: number;
  totalRevenue: number;
  totalSubtotal: number;
  totalDiscounts: number;
  totalDeliveryFees: number;
  paidRevenue: number;
  pendingRevenue: number;
  totalExpenses: number;
  uniqueCustomers: number;
  avgOrderValue: number;
  statusBreakdown: Array<{ status: string; count: number; revenue: number }>;
  channelBreakdown: Array<{ channel: string; count: number; revenue: number }>;
}

const PAID_STATUS_SET = new Set(['Fully Paid', 'Advance Paid', 'Paid', 'Expo Cash / UPI']);

export function computeWorkshopReportMetrics(
  orders: AdminOrder[],
  expenses: Expense[] = []
): WorkshopReportMetrics {
  let totalRevenue = 0;
  let totalSubtotal = 0;
  let totalDiscounts = 0;
  let totalDeliveryFees = 0;
  let paidRevenue = 0;
  let pendingRevenue = 0;

  const statusMap = new Map<string, { count: number; revenue: number }>();
  const channelMap = new Map<string, { count: number; revenue: number }>();

  orders.forEach((o) => {
    const total = Number(o.total || 0);
    totalRevenue += total;
    totalSubtotal += Number(o.subtotal ?? o.total ?? 0);
    totalDiscounts += Number(o.discount || 0);
    totalDeliveryFees += Number(o.deliveryFee || 0);

    if (PAID_STATUS_SET.has(o.paymentStatus)) {
      paidRevenue += total;
    } else if (o.status !== 'Cancelled') {
      pendingRevenue += total;
    }

    const statusKey = o.status || 'Unknown';
    const prevS = statusMap.get(statusKey) || { count: 0, revenue: 0 };
    statusMap.set(statusKey, { count: prevS.count + 1, revenue: prevS.revenue + total });

    const channelKey = (o.channel || 'website').toUpperCase();
    const prevC = channelMap.get(channelKey) || { count: 0, revenue: 0 };
    channelMap.set(channelKey, { count: prevC.count + 1, revenue: prevC.revenue + total });
  });

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const uniqueCustomers = new Set(orders.map((o) => o.customerPhone).filter(Boolean)).size;
  const avgOrderValue = orders.length > 0 ? Math.round(totalRevenue / orders.length) : 0;

  return {
    totalOrders: orders.length,
    totalRevenue,
    totalSubtotal,
    totalDiscounts,
    totalDeliveryFees,
    paidRevenue,
    pendingRevenue,
    totalExpenses,
    uniqueCustomers,
    avgOrderValue,
    statusBreakdown: Array.from(statusMap.entries()).map(([status, val]) => ({
      status,
      ...val,
    })),
    channelBreakdown: Array.from(channelMap.entries()).map(([channel, val]) => ({
      channel,
      ...val,
    })),
  };
}

const ORDERS_HEADERS = [
  'Order ID',
  'Date',
  'Channel',
  'Customer Name',
  'Phone',
  'Alt / Recipient Phone',
  'Email',
  'City',
  'State',
  'Pincode',
  'Address',
  'Delivery Method',
  'Status',
  'Payment Method',
  'Payment Status',
  'Items Count',
  'Items Summary',
  'Custom & Personalisation Details',
  'Gift / Custom Note',
  'Internal Studio Note',
  'Subtotal (INR)',
  'Discount (INR)',
  'Delivery Fee (INR)',
  'Total Amount (INR)',
  'Promise Date',
  'Tracking Number',
  'Courier',
];

function mapOrderRow(o: AdminOrder): Array<string | number> {
  const itemsSummary = (o.items || [])
    .map((it) => `${it.productName} (x${it.quantity} @ ₹${it.price})`)
    .join('; ');
  const itemsCount = (o.items || []).reduce((sum, it) => sum + (it.quantity || 1), 0);
  const altPhone =
    o.recipientPhone && o.recipientPhone !== o.customerPhone ? o.recipientPhone : '';

  return [
    o.id || '',
    o.createdAt ? o.createdAt.split('T')[0] : '',
    o.channel || 'website',
    o.customerName || '',
    o.customerPhone || '',
    altPhone,
    o.customerEmail || '',
    o.city || '',
    o.state || '',
    o.pincode || '',
    o.address || '',
    o.deliveryRule || 'Standard Delivery',
    o.status || '',
    o.paymentMethod || '',
    o.paymentStatus || '',
    itemsCount,
    itemsSummary,
    formatOrderCustomDetails(o),
    o.giftNote || '',
    o.adminNotes || '',
    o.subtotal ?? o.total ?? 0,
    o.discount ?? 0,
    o.deliveryFee ?? 0,
    o.total ?? 0,
    o.promiseDate || '',
    o.trackingNumber || '',
    o.trackingCourier || '',
  ];
}

const EXPENSES_HEADERS = [
  'Expense ID',
  'Expense Date',
  'Category',
  'Title / Description',
  'Amount (INR)',
  'Notes',
  'Created At',
];

function mapExpenseRow(e: Expense): Array<string | number> {
  return [
    e.id || '',
    e.expenseDate || '',
    e.category || '',
    e.title || '',
    e.amount ?? 0,
    e.notes || '',
    e.createdAt || '',
  ];
}

/**
 * Generates CSV content for Orders
 */
export function generateOrdersCsv(orders: AdminOrder[]): string {
  const rows = orders.map((o) => mapOrderRow(o).map(escapeCsvCell).join(','));
  return [ORDERS_HEADERS.join(','), ...rows].join('\r\n');
}

/**
 * Generates CSV content for Studio Expenses
 */
export function generateExpensesCsv(expenses: Expense[]): string {
  const rows = expenses.map((e) => mapExpenseRow(e).map(escapeCsvCell).join(','));
  return [EXPENSES_HEADERS.join(','), ...rows].join('\r\n');
}

/**
 * Generates CSV content for Comprehensive Profit Summary
 */
export function generateProfitSummaryCsv(summary: ProfitSummary): string {
  const lines: string[] = [];

  lines.push('--- GIVENTO.IN STUDIO FINANCIAL & PROFIT SUMMARY ---');
  lines.push(`Generated On,${escapeCsvCell(new Date().toLocaleString())}`);
  lines.push('');
  lines.push('KEY FINANCIAL METRICS,AMOUNT (INR)');
  lines.push(`Gross Revenue (Sales),${escapeCsvCell(summary.grossRevenue || 0)}`);
  lines.push(`Cost of Goods Sold (COGS - Materials & Packaging),${escapeCsvCell(summary.cogs || 0)}`);
  lines.push(`Gross Artisan Profit,${escapeCsvCell(summary.grossProfit || 0)}`);
  lines.push(`Gross Profit Margin (%),${escapeCsvCell((summary.grossMarginPercentage ?? 0) + '%')}`);
  lines.push(`Operating Overhead Expenses (Marketing Tools Expo Misc),${escapeCsvCell(summary.operatingExpenses || 0)}`);
  lines.push(`Total Expenses (COGS + Overheads),${escapeCsvCell(summary.totalExpenses || 0)}`);
  lines.push(`Net Artisan Profit,${escapeCsvCell(summary.netProfit || 0)}`);
  lines.push(`Net Profit Margin (%),${escapeCsvCell((summary.profitMarginPercentage ?? summary.profitMargin ?? 0) + '%')}`);
  lines.push(`Average Order Value (AOV),${escapeCsvCell(summary.averageOrderValue || 0)}`);
  lines.push(`Total Fulfilled Orders,${escapeCsvCell(summary.totalOrders || 0)}`);
  lines.push('');

  lines.push('SALES PERFORMANCE BY CHANNEL');
  lines.push('Channel,Order Count,Gross Revenue (INR),Revenue Share (%)');
  if (summary.revenueByChannel) {
    Object.entries(summary.revenueByChannel).forEach(([ch, val]: [string, { revenue: number; orderCount?: number; percentage?: number } | number]) => {
      const rev = typeof val === 'object' ? val.revenue : val;
      const count = typeof val === 'object' ? val.orderCount : '';
      const pct = typeof val === 'object' ? val.percentage : (summary.grossRevenue > 0 ? Math.round((rev / summary.grossRevenue) * 100) : 0);
      lines.push(`${escapeCsvCell(ch.toUpperCase())},${escapeCsvCell(count)},${escapeCsvCell(rev)},${escapeCsvCell(pct + '%')}`);
    });
  }
  lines.push('');

  lines.push('EXPENSES BREAKDOWN BY CATEGORY');
  lines.push('Category,Total Spent (INR)');
  if (summary.expensesByCategory) {
    Object.entries(summary.expensesByCategory).forEach(([cat, amt]) => {
      lines.push(`${escapeCsvCell(cat)},${escapeCsvCell(amt)}`);
    });
  }
  lines.push('');

  if (summary.perOrderProfits && summary.perOrderProfits.length > 0) {
    lines.push('PER-ORDER PROFITABILITY LEDGER');
    lines.push('Order ID,Date,Customer Name,Channel,Sale Price (INR),Delivery Fee (INR),Materials Cost (INR),Packing Cost (INR),Shipping Cost (INR),Commission (INR),Net Order Profit (INR),Margin (%)');
    summary.perOrderProfits.forEach((po) => {
      lines.push([
        escapeCsvCell(po.orderId),
        escapeCsvCell(po.date),
        escapeCsvCell(po.customerName),
        escapeCsvCell(po.channel),
        escapeCsvCell(po.salePrice),
        escapeCsvCell(po.deliveryFee),
        escapeCsvCell(po.materialsCost),
        escapeCsvCell(po.packingCost),
        escapeCsvCell(po.shippingCost),
        escapeCsvCell(po.commission),
        escapeCsvCell(po.grossProfit ?? po.orderProfit),
        escapeCsvCell((po.grossMarginPercentage ?? po.marginPercentage ?? 0) + '%'),
      ].join(','));
    });
  }

  return lines.join('\r\n');
}

export function triggerBlobDownload(filename: string, blob: Blob): void {
  if (typeof window === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Triggers a CSV file download in the browser
 */
export function triggerCsvDownload(filename: string, csvContent: string): void {
  // Prepend BOM for Excel compatibility with UTF-8 characters
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(filename, blob);
}

// ============================================================
// NATIVE EXCEL (.XLSX) WORKBOOK GENERATOR (ZERO DEPENDENCIES)
// ============================================================

export type XlsxCellValue = string | number | boolean | null | undefined;

export interface XlsxSheet {
  name: string;
  headers: string[];
  rows: XlsxCellValue[][];
}

const XML_CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

function escapeXml(val: string): string {
  return val
    .replace(XML_CONTROL_CHARS_RE, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colIndexToLetter(index: number): string {
  let col = '';
  let n = index + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col;
}

function sanitizeSheetName(raw: string, usedNames: Set<string>): string {
  const cleaned = (raw || 'Sheet')
    .replace(/[\[\]:*?\/\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 31) || 'Sheet';

  let candidate = cleaned;
  let counter = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    const suffix = ` (${counter++})`;
    candidate = `${cleaned.slice(0, 31 - suffix.length)}${suffix}`;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function buildWorksheetXml(headers: string[], rows: XlsxCellValue[][]): string {
  const allRows: XlsxCellValue[][] = [headers, ...rows];
  const colWidths = headers.map((h, colIdx) => {
    let maxLen = h.length;
    for (const row of rows) {
      const len = String(row[colIdx] ?? '').length;
      if (len > maxLen) maxLen = len;
    }
    return Math.min(48, Math.max(12, maxLen + 3));
  });

  const colsXml = colWidths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const sheetRowsXml = allRows
    .map((row, rowIdx) => {
      const rowNum = rowIdx + 1;
      const isHeader = rowIdx === 0;
      const cellsXml = row
        .map((cell, colIdx) => {
          const ref = `${colIndexToLetter(colIdx)}${rowNum}`;
          const styleAttr = isHeader ? ' s="1"' : '';
          if (typeof cell === 'number' && Number.isFinite(cell) && !isHeader) {
            return `<c r="${ref}" t="n"${styleAttr}><v>${cell}</v></c>`;
          }
          const text = escapeXml(cell === null || cell === undefined ? '' : String(cell));
          return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${text}</t></is></c>`;
        })
        .join('');
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join('');

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    (colsXml ? `<cols>${colsXml}</cols>` : '') +
    `<sheetData>${sheetRowsXml}</sheetData>` +
    '</worksheet>'
  );
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntryRecord {
  nameBytes: Uint8Array;
  data: Uint8Array;
  crc: number;
  offset: number;
}

function createZipArchive(entries: Array<{ path: string; content: string }>): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  const records: ZipEntryRecord[] = [];
  let localTotalSize = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.path);
    const data = encoder.encode(entry.content);
    records.push({
      nameBytes,
      data,
      crc: crc32(data),
      offset: localTotalSize,
    });
    localTotalSize += 30 + nameBytes.length + data.length;
  }

  let centralDirSize = 0;
  for (const rec of records) {
    centralDirSize += 46 + rec.nameBytes.length;
  }

  const buffer = new ArrayBuffer(localTotalSize + centralDirSize + 22);
  const view = new DataView(buffer);
  const out = new Uint8Array(buffer);

  let pos = 0;
  for (const rec of records) {
    // Local file header
    view.setUint32(pos, 0x04034b50, true);
    view.setUint16(pos + 4, 20, true); // version needed
    view.setUint16(pos + 6, 0x0800, true); // UTF-8 filename flag
    view.setUint16(pos + 8, 0, true); // compression: store (0)
    view.setUint16(pos + 10, dosTime, true);
    view.setUint16(pos + 12, dosDate, true);
    view.setUint32(pos + 14, rec.crc, true);
    view.setUint32(pos + 18, rec.data.length, true);
    view.setUint32(pos + 22, rec.data.length, true);
    view.setUint16(pos + 26, rec.nameBytes.length, true);
    view.setUint16(pos + 28, 0, true);
    pos += 30;
    out.set(rec.nameBytes, pos);
    pos += rec.nameBytes.length;
    out.set(rec.data, pos);
    pos += rec.data.length;
  }

  const centralDirOffset = pos;
  for (const rec of records) {
    // Central directory header
    view.setUint32(pos, 0x02014b50, true);
    view.setUint16(pos + 4, 20, true);
    view.setUint16(pos + 6, 20, true);
    view.setUint16(pos + 8, 0x0800, true);
    view.setUint16(pos + 10, 0, true);
    view.setUint16(pos + 12, dosTime, true);
    view.setUint16(pos + 14, dosDate, true);
    view.setUint32(pos + 16, rec.crc, true);
    view.setUint32(pos + 20, rec.data.length, true);
    view.setUint32(pos + 24, rec.data.length, true);
    view.setUint16(pos + 28, rec.nameBytes.length, true);
    view.setUint16(pos + 30, 0, true);
    view.setUint16(pos + 32, 0, true);
    view.setUint16(pos + 34, 0, true);
    view.setUint16(pos + 36, 0, true);
    view.setUint32(pos + 38, 0, true);
    view.setUint32(pos + 42, rec.offset, true);
    pos += 46;
    out.set(rec.nameBytes, pos);
    pos += rec.nameBytes.length;
  }

  // End of central directory
  view.setUint32(pos, 0x06054b50, true);
  view.setUint16(pos + 4, 0, true);
  view.setUint16(pos + 6, 0, true);
  view.setUint16(pos + 8, records.length, true);
  view.setUint16(pos + 10, records.length, true);
  view.setUint32(pos + 12, centralDirSize, true);
  view.setUint32(pos + 16, centralDirOffset, true);
  view.setUint16(pos + 20, 0, true);

  return out;
}

/**
 * Builds valid binary Excel (.xlsx) bytes from worksheet definitions
 */
export function buildXlsxBytes(sheets: XlsxSheet[]): Uint8Array<ArrayBuffer> {
  const usedNames = new Set<string>();
  const normalizedSheets = sheets.map((s) => ({
    ...s,
    safeName: sanitizeSheetName(s.name, usedNames),
  }));

  const contentTypeOverrides = normalizedSheets
    .map(
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('');

  const contentTypesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    contentTypeOverrides +
    '</Types>';

  const rootRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const workbookSheetsXml = normalizedSheets
    .map(
      (s, idx) =>
        `<sheet name="${escapeXml(s.safeName)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`
    )
    .join('');

  const workbookXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheets>${workbookSheetsXml}</sheets>` +
    '</workbook>';

  const workbookRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    normalizedSheets
      .map(
        (_, idx) =>
          `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
      )
      .join('') +
    `<Relationship Id="rId${normalizedSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    '</Relationships>';

  const stylesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2">' +
    '<font><sz val="11"/><color rgb="FF1C1917"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>' +
    '</fonts>' +
    '<fills count="3">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF7A1C3B"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="2">' +
    '<border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left/><right/><top/><bottom style="thin"><color rgb="FFD6D3D1"/></bottom><diagonal/></border>' +
    '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="2">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
    '</cellXfs>' +
    '</styleSheet>';

  const entries: Array<{ path: string; content: string }> = [
    { path: '[Content_Types].xml', content: contentTypesXml },
    { path: '_rels/.rels', content: rootRelsXml },
    { path: 'xl/workbook.xml', content: workbookXml },
    { path: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { path: 'xl/styles.xml', content: stylesXml },
    ...normalizedSheets.map((s, idx) => ({
      path: `xl/worksheets/sheet${idx + 1}.xml`,
      content: buildWorksheetXml(s.headers, s.rows),
    })),
  ];

  return createZipArchive(entries);
}

/**
 * Triggers a native Excel (.xlsx) workbook download in the browser
 */
export function triggerXlsxDownload(filename: string, sheets: XlsxSheet[]): void {
  const bytes = buildXlsxBytes(sheets);
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(filename, blob);
}

/**
 * Exports a detailed multi-sheet Givento Workshop Report in Excel (.xlsx) format
 */
export function exportWorkshopReportExcel(
  filename: string,
  orders: AdminOrder[],
  expenses: Expense[] = [],
  profitSummary?: ProfitSummary | null
): void {
  const metrics = computeWorkshopReportMetrics(orders, expenses);

  const overviewRows: XlsxCellValue[][] = [
    ['Report Generated On', new Date().toLocaleString(), ''],
    ['Total Orders', metrics.totalOrders, ''],
    ['Total Orders Revenue (INR)', metrics.totalRevenue, ''],
    ['Paid / Collected Revenue (INR)', metrics.paidRevenue, ''],
    ['Pending / COD Receivables (INR)', metrics.pendingRevenue, ''],
    ['Total Discounts Given (INR)', metrics.totalDiscounts, ''],
    ['Total Delivery Fees (INR)', metrics.totalDeliveryFees, ''],
    ['Unique Customers', metrics.uniqueCustomers, ''],
    ['Average Order Value (INR)', metrics.avgOrderValue, ''],
    ['Total Recorded Expenses (INR)', metrics.totalExpenses, ''],
  ];

  if (profitSummary) {
    overviewRows.push(
      ['', '', ''],
      ['PROFIT & ACCOUNTING SUMMARY', 'Amount / Value', 'Notes'],
      ['Gross Revenue (INR)', profitSummary.grossRevenue || 0, ''],
      ['Cost of Goods Sold - COGS (INR)', profitSummary.cogs || 0, 'Materials & packaging'],
      ['Gross Artisan Profit (INR)', profitSummary.grossProfit || 0, ''],
      ['Operating Overhead Expenses (INR)', profitSummary.operatingExpenses || 0, ''],
      ['Net Artisan Profit (INR)', profitSummary.netProfit || 0, ''],
      ['Net Profit Margin (%)', profitSummary.profitMarginPercentage ?? profitSummary.profitMargin ?? 0, '%']
    );
  }

  if (metrics.statusBreakdown.length > 0) {
    overviewRows.push(
      ['', '', ''],
      ['ORDER STATUS BREAKDOWN', 'Orders Count', 'Revenue (INR)'],
      ...metrics.statusBreakdown.map((s) => [s.status, s.count, s.revenue])
    );
  }

  if (metrics.channelBreakdown.length > 0) {
    overviewRows.push(
      ['', '', ''],
      ['SALES CHANNEL BREAKDOWN', 'Orders Count', 'Revenue (INR)'],
      ...metrics.channelBreakdown.map((c) => [c.channel, c.count, c.revenue])
    );
  }

  const itemizedRows: XlsxCellValue[][] = [];
  orders.forEach((o) => {
    const orderDate = o.createdAt ? o.createdAt.split('T')[0] : '';
    (o.items || []).forEach((it) => {
      const qty = it.quantity || 1;
      const unitPrice = it.price || 0;
      itemizedRows.push([
        o.id || '',
        orderDate,
        o.customerName || '',
        o.customerPhone || '',
        o.city || '',
        it.productName || '',
        qty,
        unitPrice,
        qty * unitPrice,
        formatItemCustomDetails(it),
        o.status || '',
        o.paymentStatus || '',
      ]);
    });
  });

  const sheets: XlsxSheet[] = [
    {
      name: 'Overview',
      headers: ['Metric / Section', 'Value / Count', 'Details / Revenue'],
      rows: overviewRows,
    },
    {
      name: 'Orders Details',
      headers: ORDERS_HEADERS,
      rows: orders.map(mapOrderRow),
    },
    {
      name: 'Itemized Products',
      headers: [
        'Order ID',
        'Order Date',
        'Customer Name',
        'Phone',
        'City',
        'Product Name',
        'Quantity',
        'Unit Price (INR)',
        'Line Total (INR)',
        'Custom & Personalisation Details',
        'Order Status',
        'Payment Status',
      ],
      rows: itemizedRows,
    },
    {
      name: 'Expenses',
      headers: EXPENSES_HEADERS,
      rows: expenses.map(mapExpenseRow),
    },
  ];

  if (profitSummary?.perOrderProfits && profitSummary.perOrderProfits.length > 0) {
    sheets.push({
      name: 'Order Profits',
      headers: [
        'Order ID',
        'Date',
        'Customer Name',
        'Channel',
        'Sale Price (INR)',
        'Delivery Fee (INR)',
        'Materials Cost (INR)',
        'Packing Cost (INR)',
        'Shipping Cost (INR)',
        'Commission (INR)',
        'Net Order Profit (INR)',
        'Margin (%)',
      ],
      rows: profitSummary.perOrderProfits.map((po) => [
        po.orderId,
        po.date,
        po.customerName,
        po.channel,
        po.salePrice,
        po.deliveryFee,
        po.materialsCost,
        po.packingCost,
        po.shippingCost,
        po.commission,
        po.grossProfit ?? po.orderProfit ?? 0,
        po.grossMarginPercentage ?? po.marginPercentage ?? 0,
      ]),
    });
  }

  triggerXlsxDownload(filename, sheets);
}
