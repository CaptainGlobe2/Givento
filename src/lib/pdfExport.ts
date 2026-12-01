import { AdminOrder } from './storeTypes';
import { Expense, ProfitSummary } from '../types';
import {
  computeWorkshopReportMetrics,
  formatItemCustomDetails,
  triggerBlobDownload,
} from './csvExport';

export interface PdfJpegPage {
  jpegBytes: Uint8Array;
  width: number;
  height: number;
}

const A4_PT_W = 595.28;
const A4_PT_H = 841.89;
const PAGE_PX_W = 1240;
const PAGE_PX_H = 1754;
const MARGIN_X = 56;
const CONTENT_W = PAGE_PX_W - MARGIN_X * 2;
const TOP_START_Y = 56;
const FOOTER_RESERVE_Y = PAGE_PX_H - 64;

function formatInr(val: number | undefined | null): string {
  return `₹${Math.round(Number(val || 0)).toLocaleString('en-IN')}`;
}

function base64DataUrlToBytes(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Packages raw JPEG page images into a valid multi-page binary PDF 1.4 document.
 */
export function buildPdfBytesFromJpegPages(pages: PdfJpegPage[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // index 0 is free xref entry
  let totalBytes = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    totalBytes += bytes.length;
  };

  const pushAscii = (text: string) => {
    pushBytes(encoder.encode(text));
  };

  const beginObject = (id: number) => {
    offsets[id] = totalBytes;
    pushAscii(`${id} 0 obj\n`);
  };

  const endObject = () => {
    pushAscii('\nendobj\n');
  };

  // PDF 1.4 Header with binary comment bytes
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const pageKids: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    pageKids.push(`${3 + i * 3} 0 R`);
  }

  // Object 1: Catalog
  beginObject(1);
  pushAscii('<< /Type /Catalog /Pages 2 0 R >>');
  endObject();

  // Object 2: Pages Tree
  beginObject(2);
  pushAscii(`<< /Type /Pages /Kids [${pageKids.join(' ')}] /Count ${pages.length} >>`);
  endObject();

  // Objects 3..: Page, Image XObject, Content Stream per page
  for (let i = 0; i < pages.length; i++) {
    const pageObjId = 3 + i * 3;
    const imgObjId = 4 + i * 3;
    const contentObjId = 5 + i * 3;
    const page = pages[i];
    const imgName = `Im${i + 1}`;
    const drawOps = `q\n${A4_PT_W.toFixed(2)} 0 0 ${A4_PT_H.toFixed(2)} 0 0 cm\n/${imgName} Do\nQ\n`;

    beginObject(pageObjId);
    pushAscii(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_PT_W.toFixed(2)} ${A4_PT_H.toFixed(2)}] ` +
        `/Resources << /XObject << /${imgName} ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>`
    );
    endObject();

    beginObject(imgObjId);
    pushAscii(
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(page.jpegBytes);
    pushAscii('\nendstream');
    endObject();

    beginObject(contentObjId);
    pushAscii(`<< /Length ${drawOps.length} >>\nstream\n${drawOps}endstream`);
    endObject();
  }

  const objectCount = 3 + pages.length * 3;
  const xrefOffset = totalBytes;
  pushAscii(`xref\n0 ${objectCount}\n`);
  pushAscii('0000000000 65535 f \n');
  for (let id = 1; id < objectCount; id++) {
    const padded = String(offsets[id] ?? 0).padStart(10, '0');
    pushAscii(`${padded} 00000 n \n`);
  }

  pushAscii(`trailer\n<< /Size ${objectCount} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const buffer = new ArrayBuffer(totalBytes);
  const out = new Uint8Array(buffer);
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const clean = String(text || '').replace(/\r/g, '');
  if (!clean.trim()) return [];
  const paragraphs = clean.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          // Break extra-long tokens cleanly
          let slice = '';
          for (const ch of word) {
            if (ctx.measureText(slice + ch).width > maxWidth && slice) {
              lines.push(slice);
              slice = ch;
            } else {
              slice += ch;
            }
          }
          current = slice;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

class ReportCanvasBuilder {
  private canvases: HTMLCanvasElement[] = [];
  private currentCanvas!: HTMLCanvasElement;
  public ctx!: CanvasRenderingContext2D;
  public y = TOP_START_Y;
  private readonly fontSans = '"Segoe UI", system-ui, -apple-system, sans-serif';

  constructor() {
    this.startPage(false);
  }

  private startPage(isContinuation: boolean) {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_PX_W;
    canvas.height = PAGE_PX_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to initialize canvas 2D context for PDF report.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PAGE_PX_W, PAGE_PX_H);

    this.canvases.push(canvas);
    this.currentCanvas = canvas;
    this.ctx = ctx;

    if (isContinuation) {
      ctx.fillStyle = '#FAF7F2';
      ctx.fillRect(0, 0, PAGE_PX_W, 56);
      ctx.strokeStyle = '#EFE8E1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 56);
      ctx.lineTo(PAGE_PX_W, 56);
      ctx.stroke();

      ctx.fillStyle = '#7A1C3B';
      ctx.font = `700 18px ${this.fontSans}`;
      ctx.fillText('GIVENTO.IN — DETAILED WORKSHOP & ORDERS REPORT', MARGIN_X, 36);
      this.y = 84;
    } else {
      this.y = TOP_START_Y;
    }
  }

  public ensureSpace(neededHeight: number) {
    if (this.y + neededHeight > FOOTER_RESERVE_Y) {
      this.startPage(true);
    }
  }

  public drawSectionTitle(title: string) {
    this.ensureSpace(46);
    this.ctx.fillStyle = '#7A1C3B';
    this.ctx.fillRect(MARGIN_X, this.y, 6, 24);

    this.ctx.fillStyle = '#1C1917';
    this.ctx.font = `700 22px ${this.fontSans}`;
    this.ctx.fillText(title, MARGIN_X + 16, this.y + 19);

    this.y += 38;
  }

  public fillRoundedRect(x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  public finalizePdfBytes(): Uint8Array<ArrayBuffer> {
    const total = this.canvases.length;
    const timestamp = new Date().toLocaleString();

    const jpegPages: PdfJpegPage[] = this.canvases.map((canvas, idx) => {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#EFE8E1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(MARGIN_X, PAGE_PX_H - 48);
        ctx.lineTo(PAGE_PX_W - MARGIN_X, PAGE_PX_H - 48);
        ctx.stroke();

        ctx.fillStyle = '#78716C';
        ctx.font = `500 15px ${this.fontSans}`;
        ctx.fillText(`givento.in Studio Report · Generated ${timestamp}`, MARGIN_X, PAGE_PX_H - 22);

        const pageLabel = `Page ${idx + 1} of ${total}`;
        const labelW = ctx.measureText(pageLabel).width;
        ctx.fillText(pageLabel, PAGE_PX_W - MARGIN_X - labelW, PAGE_PX_H - 22);
      }

      return {
        jpegBytes: base64DataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92)),
        width: canvas.width,
        height: canvas.height,
      };
    });

    return buildPdfBytesFromJpegPages(jpegPages);
  }
}

/**
 * Generates and downloads a detailed multi-page A4 PDF report containing studio KPIs,
 * status/channel breakdowns, itemized order records with customizations/notes, and expenses.
 */
export function exportWorkshopReportPdf(
  filename: string,
  orders: AdminOrder[],
  expenses: Expense[] = [],
  profitSummary?: ProfitSummary | null
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const doc = new ReportCanvasBuilder();
  const metrics = computeWorkshopReportMetrics(orders, expenses);
  const sans = '"Segoe UI", system-ui, -apple-system, sans-serif';

  // 1. Brand Header Banner
  doc.fillRoundedRect(MARGIN_X, doc.y, CONTENT_W, 108, 14, '#7A1C3B');
  doc.ctx.fillStyle = '#FFFFFF';
  doc.ctx.font = `700 30px ${sans}`;
  doc.ctx.fillText('GIVENTO.IN — WORKSHOP & ORDERS REPORT', MARGIN_X + 28, doc.y + 48);

  doc.ctx.fillStyle = '#FBF3E4';
  doc.ctx.font = `500 17px ${sans}`;
  doc.ctx.fillText(
    `Studio Financial, Order Details & Customizations Ledger · Generated ${new Date().toLocaleString()}`,
    MARGIN_X + 28,
    doc.y + 82
  );
  doc.y += 132;

  // 2. KPI Summary Cards (2 rows x 3 cards)
  doc.drawSectionTitle('Workshop Summary');
  const kpiCards: Array<{ label: string; value: string; sub?: string }> = [
    { label: 'Total Orders', value: String(metrics.totalOrders), sub: `${metrics.uniqueCustomers} Unique Customers` },
    { label: 'Orders Revenue', value: formatInr(metrics.totalRevenue), sub: `Avg Order: ${formatInr(metrics.avgOrderValue)}` },
    { label: 'Paid / Collected', value: formatInr(metrics.paidRevenue), sub: `Pending / COD: ${formatInr(metrics.pendingRevenue)}` },
    { label: 'Delivery Fees', value: formatInr(metrics.totalDeliveryFees), sub: `Discounts: ${formatInr(metrics.totalDiscounts)}` },
    { label: 'Studio Expenses', value: formatInr(metrics.totalExpenses), sub: `${expenses.length} Recorded Entries` },
    profitSummary
      ? {
          label: 'Net Artisan Profit',
          value: formatInr(profitSummary.netProfit),
          sub: `Margin: ${profitSummary.profitMarginPercentage ?? profitSummary.profitMargin ?? 0}% · COGS ${formatInr(profitSummary.cogs)}`,
        }
      : {
          label: 'Net Estimate (Rev - Exp)',
          value: formatInr(metrics.totalRevenue - metrics.totalExpenses),
          sub: 'Based on recorded orders & expenses',
        },
  ];

  const cardGap = 16;
  const cardW = (CONTENT_W - cardGap * 2) / 3;
  const cardH = 86;

  for (let row = 0; row < 2; row++) {
    doc.ensureSpace(cardH + 16);
    for (let col = 0; col < 3; col++) {
      const kpi = kpiCards[row * 3 + col];
      const cx = MARGIN_X + col * (cardW + cardGap);
      const cy = doc.y;
      doc.fillRoundedRect(cx, cy, cardW, cardH, 10, '#FAF7F2', '#EFE8E1');

      doc.ctx.fillStyle = '#78716C';
      doc.ctx.font = `700 13px ${sans}`;
      doc.ctx.fillText(kpi.label.toUpperCase(), cx + 16, cy + 26);

      doc.ctx.fillStyle = '#1C1917';
      doc.ctx.font = `700 24px ${sans}`;
      doc.ctx.fillText(kpi.value, cx + 16, cy + 54);

      if (kpi.sub) {
        doc.ctx.fillStyle = '#6A5B60';
        doc.ctx.font = `500 13px ${sans}`;
        doc.ctx.fillText(kpi.sub, cx + 16, cy + 74);
      }
    }
    doc.y += cardH + 16;
  }

  doc.y += 10;

  // 3. Status & Channel Breakdown Side-by-Side
  if (metrics.statusBreakdown.length > 0 || metrics.channelBreakdown.length > 0) {
    const colW = (CONTENT_W - 24) / 2;
    const maxRows = Math.max(metrics.statusBreakdown.length, metrics.channelBreakdown.length);
    const boxH = 52 + Math.max(1, maxRows) * 26;
    doc.ensureSpace(boxH + 24);

    // Status Box
    doc.fillRoundedRect(MARGIN_X, doc.y, colW, boxH, 10, '#FFFFFF', '#EFE8E1');
    doc.ctx.fillStyle = '#7A1C3B';
    doc.ctx.font = `700 15px ${sans}`;
    doc.ctx.fillText('ORDER STATUS BREAKDOWN', MARGIN_X + 16, doc.y + 28);
    metrics.statusBreakdown.forEach((s, idx) => {
      const ry = doc.y + 56 + idx * 26;
      doc.ctx.fillStyle = '#1C1917';
      doc.ctx.font = `600 14px ${sans}`;
      doc.ctx.fillText(`${s.status}`, MARGIN_X + 16, ry);
      const rightText = `${s.count} orders · ${formatInr(s.revenue)}`;
      const rw = doc.ctx.measureText(rightText).width;
      doc.ctx.fillStyle = '#44403C';
      doc.ctx.fillText(rightText, MARGIN_X + colW - 16 - rw, ry);
    });

    // Channel Box
    const rx = MARGIN_X + colW + 24;
    doc.fillRoundedRect(rx, doc.y, colW, boxH, 10, '#FFFFFF', '#EFE8E1');
    doc.ctx.fillStyle = '#7A1C3B';
    doc.ctx.font = `700 15px ${sans}`;
    doc.ctx.fillText('SALES CHANNEL BREAKDOWN', rx + 16, doc.y + 28);
    metrics.channelBreakdown.forEach((c, idx) => {
      const ry = doc.y + 56 + idx * 26;
      doc.ctx.fillStyle = '#1C1917';
      doc.ctx.font = `600 14px ${sans}`;
      doc.ctx.fillText(`${c.channel}`, rx + 16, ry);
      const rightText = `${c.count} orders · ${formatInr(c.revenue)}`;
      const rw = doc.ctx.measureText(rightText).width;
      doc.ctx.fillStyle = '#44403C';
      doc.ctx.fillText(rightText, rx + colW - 16 - rw, ry);
    });

    doc.y += boxH + 26;
  }

  // 4. Detailed Orders Ledger
  doc.drawSectionTitle(`Detailed Orders Ledger (${orders.length})`);

  if (orders.length === 0) {
    doc.ensureSpace(48);
    doc.ctx.fillStyle = '#78716C';
    doc.ctx.font = `500 16px ${sans}`;
    doc.ctx.fillText('No orders recorded.', MARGIN_X, doc.y + 20);
    doc.y += 40;
  } else {
    orders.forEach((order, idx) => {
      const innerW = CONTENT_W - 32;
      const lineH = 21;

      const phoneLine =
        order.recipientPhone && order.recipientPhone !== order.customerPhone
          ? `${order.customerPhone} (Recipient: ${order.recipientPhone})`
          : order.customerPhone || 'No phone';
      const addressFull = [
        order.address,
        order.city,
        [order.state, order.pincode].filter(Boolean).join(' - '),
      ]
        .filter(Boolean)
        .join(', ');

      doc.ctx.font = `500 15px ${sans}`;
      const customerLines = wrapTextLines(
        doc.ctx,
        `Customer: ${order.customerName}  |  Phone: ${phoneLine}${order.customerEmail ? `  |  Email: ${order.customerEmail}` : ''}`,
        innerW
      );
      const addressLines = wrapTextLines(
        doc.ctx,
        `Address: ${addressFull}  (${order.deliveryRule || 'Standard Delivery'})`,
        innerW
      );

      const itemBlockLines: string[][] = (order.items || []).map((it) => {
        const qty = it.quantity || 1;
        const unitPrice = it.price || 0;
        const custom = formatItemCustomDetails(it);
        const text = `• ${it.productName} × ${qty} @ ${formatInr(unitPrice)} = ${formatInr(qty * unitPrice)}${custom ? `  [Custom: ${custom}]` : ''}`;
        return wrapTextLines(doc.ctx, text, innerW);
      });

      const extraLines: string[] = [];
      if (order.giftNote) {
        extraLines.push(...wrapTextLines(doc.ctx, `Gift / Custom Note: "${order.giftNote}"`, innerW));
      }
      if (order.adminNotes) {
        extraLines.push(...wrapTextLines(doc.ctx, `Internal Studio Note: ${order.adminNotes}`, innerW));
      }
      if (order.trackingCourier || order.trackingNumber || order.promiseDate) {
        const trackParts = [
          order.trackingCourier ? `Courier: ${order.trackingCourier}` : '',
          order.trackingNumber ? `Tracking: ${order.trackingNumber}` : '',
          order.promiseDate ? `Promise Date: ${order.promiseDate}` : '',
        ].filter(Boolean);
        extraLines.push(...wrapTextLines(doc.ctx, trackParts.join('  |  '), innerW));
      }

      const itemLinesCount = itemBlockLines.reduce((acc, arr) => acc + arr.length, 0);
      const cardHeight =
        44 + // Header strip
        16 +
        customerLines.length * lineH +
        addressLines.length * lineH +
        8 +
        Math.max(1, itemLinesCount) * lineH +
        extraLines.length * lineH +
        38; // Bottom totals bar

      doc.ensureSpace(cardHeight + 14);
      const startY = doc.y;

      doc.fillRoundedRect(MARGIN_X, startY, CONTENT_W, cardHeight, 10, '#FFFFFF', '#D6D3D1');
      // Header bar inside order card
      doc.fillRoundedRect(MARGIN_X, startY, CONTENT_W, 40, 10, '#FAF7F2');
      doc.ctx.fillStyle = '#EFE8E1';
      doc.ctx.fillRect(MARGIN_X, startY + 39, CONTENT_W, 1);

      const dateStr = order.createdAt ? order.createdAt.split('T')[0] : '';
      const ch = (order.channel || 'website').toUpperCase();
      doc.ctx.fillStyle = '#7A1C3B';
      doc.ctx.font = `700 16px ${sans}`;
      doc.ctx.fillText(`#${idx + 1} · ${order.id} · ${dateStr} · ${ch}`, MARGIN_X + 16, startY + 26);

      const statusBadge = `${order.status}  |  ${order.paymentStatus} (${order.paymentMethod})`;
      doc.ctx.font = `600 14px ${sans}`;
      const badgeW = doc.ctx.measureText(statusBadge).width;
      doc.ctx.fillStyle = '#44403C';
      doc.ctx.fillText(statusBadge, MARGIN_X + CONTENT_W - 16 - badgeW, startY + 26);

      let cy = startY + 60;
      doc.ctx.fillStyle = '#1C1917';
      doc.ctx.font = `600 15px ${sans}`;
      for (const ln of customerLines) {
        doc.ctx.fillText(ln, MARGIN_X + 16, cy);
        cy += lineH;
      }

      doc.ctx.fillStyle = '#44403C';
      doc.ctx.font = `500 15px ${sans}`;
      for (const ln of addressLines) {
        doc.ctx.fillText(ln, MARGIN_X + 16, cy);
        cy += lineH;
      }

      cy += 6;
      doc.ctx.fillStyle = '#1C1917';
      doc.ctx.font = `600 15px ${sans}`;
      for (const lines of itemBlockLines) {
        for (const ln of lines) {
          doc.ctx.fillText(ln, MARGIN_X + 16, cy);
          cy += lineH;
        }
      }

      if (extraLines.length > 0) {
        doc.ctx.fillStyle = '#7A1C3B';
        doc.ctx.font = `500 14px ${sans}`;
        for (const ln of extraLines) {
          doc.ctx.fillText(ln, MARGIN_X + 16, cy);
          cy += lineH;
        }
      }

      // Bottom price breakdown bar
      const footerY = startY + cardHeight - 14;
      doc.ctx.strokeStyle = '#F5EFE8';
      doc.ctx.lineWidth = 1;
      doc.ctx.beginPath();
      doc.ctx.moveTo(MARGIN_X + 16, footerY - 22);
      doc.ctx.lineTo(MARGIN_X + CONTENT_W - 16, footerY - 22);
      doc.ctx.stroke();

      doc.ctx.fillStyle = '#6A5B60';
      doc.ctx.font = `500 14px ${sans}`;
      const priceParts = [
        `Subtotal: ${formatInr(order.subtotal ?? order.total)}`,
        order.discount ? `Discount: -${formatInr(order.discount)}` : '',
        `Delivery: ${formatInr(order.deliveryFee)}`,
      ]
        .filter(Boolean)
        .join('   ·   ');
      doc.ctx.fillText(priceParts, MARGIN_X + 16, footerY);

      const totalStr = `Total: ${formatInr(order.total)}`;
      doc.ctx.font = `700 17px ${sans}`;
      const totW = doc.ctx.measureText(totalStr).width;
      doc.ctx.fillStyle = '#7A1C3B';
      doc.ctx.fillText(totalStr, MARGIN_X + CONTENT_W - 16 - totW, footerY);

      doc.y = startY + cardHeight + 14;
    });
  }

  // 5. Studio Expenses Table
  if (expenses.length > 0) {
    doc.y += 10;
    doc.drawSectionTitle(`Studio Expenses Ledger (${expenses.length})`);

    // Table header
    doc.ensureSpace(44);
    doc.fillRoundedRect(MARGIN_X, doc.y, CONTENT_W, 34, 6, '#FAF7F2', '#EFE8E1');
    doc.ctx.fillStyle = '#1C1917';
    doc.ctx.font = `700 14px ${sans}`;
    doc.ctx.fillText('Date', MARGIN_X + 14, doc.y + 22);
    doc.ctx.fillText('Category', MARGIN_X + 145, doc.y + 22);
    doc.ctx.fillText('Description / Notes', MARGIN_X + 340, doc.y + 22);
    const amtHdr = 'Amount (INR)';
    doc.ctx.fillText(amtHdr, MARGIN_X + CONTENT_W - 14 - doc.ctx.measureText(amtHdr).width, doc.y + 22);
    doc.y += 42;

    expenses.forEach((exp) => {
      const desc = exp.notes ? `${exp.title} — ${exp.notes}` : exp.title;
      doc.ctx.font = `500 14px ${sans}`;
      const descLines = wrapTextLines(doc.ctx, desc, CONTENT_W - 490);
      const rowH = Math.max(28, descLines.length * 20 + 10);

      doc.ensureSpace(rowH);
      doc.ctx.fillStyle = '#44403C';
      doc.ctx.fillText(exp.expenseDate || '', MARGIN_X + 14, doc.y + 18);
      doc.ctx.fillText(exp.category || '', MARGIN_X + 145, doc.y + 18);

      doc.ctx.fillStyle = '#1C1917';
      descLines.forEach((ln, li) => {
        doc.ctx.fillText(ln, MARGIN_X + 340, doc.y + 18 + li * 20);
      });

      const amt = formatInr(exp.amount);
      doc.ctx.font = `700 14px ${sans}`;
      doc.ctx.fillText(amt, MARGIN_X + CONTENT_W - 14 - doc.ctx.measureText(amt).width, doc.y + 18);

      doc.y += rowH;
      doc.ctx.strokeStyle = '#F5EFE8';
      doc.ctx.beginPath();
      doc.ctx.moveTo(MARGIN_X, doc.y);
      doc.ctx.lineTo(MARGIN_X + CONTENT_W, doc.y);
      doc.ctx.stroke();
    });
  }

  const pdfBytes = doc.finalizePdfBytes();
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  triggerBlobDownload(filename, blob);
}
