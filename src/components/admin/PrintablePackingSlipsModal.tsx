'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Printer, X, Edit2, Trash2, RotateCcw } from 'lucide-react';
import { AdminOrder, AdminOrderItem } from '../../lib/storeTypes';

interface PrintablePackingSlipsModalProps {
  orders: AdminOrder[];
  packingSlipFilter: string;
  onChangeFilter: (filter: string) => void;
  onClose: () => void;
}

interface SlipAddressOverride {
  customerName: string;
  doorNum: string;
  nearbyLocation: string;
  city: string;
  dt: string;
  num1: string;
  num2: string;
}

type PrintSheetMode = 'a5_two_copies' | 'a4_two_addresses';

const DEFAULT_FROM_NUMBER = '+91 93440 13255';

const ACTIVE_WORKSHOP_STATUSES = new Set([
  'Received',
  'Crafting',
  'Making',
  'Packed & Sealed',
  'Packed',
]);

/**
 * Returns true only for website / delivery customer orders that need parcel slips.
 * Excludes studio walk-in visitors, expo visitors, direct pickups, cancelled orders,
 * and any order noted with "received" in internal adminNotes.
 */
export function isDeliverySlipEligible(order: AdminOrder): boolean {
  if (order.status === 'Cancelled') {
    return false;
  }

  const adminNote = (order.adminNotes || '').trim().toLowerCase();
  if (adminNote.includes('received')) {
    return false;
  }

  const ch = (order.channel || '').toLowerCase();
  if (ch === 'in_person' || ch === 'walkin_expo' || ch === 'expo') {
    return false;
  }

  const rule = (order.deliveryRule || '').toLowerCase();
  if (
    rule.includes('direct pickup') ||
    rule.includes('studio pickup') ||
    rule.includes('walk-in') ||
    rule.includes('walk in')
  ) {
    return false;
  }

  const addr = (order.address || '').trim().toLowerCase();
  if (addr === 'studio desk / handover' || addr.startsWith('direct pickup')) {
    return false;
  }

  return true;
}

function parseOrderAddressFields(order: AdminOrder): SlipAddressOverride {
  const customerName =
    (order.sendAsGift && order.recipientName ? order.recipientName : order.customerName) || '';

  const addressParts = (order.address || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  const doorNum = addressParts[0] || '';
  const nearbyLocation = addressParts.slice(1).join(', ');
  const city = (order.city || '').trim();
  const dt = [order.state, order.pincode]
    .map((val) => (val || '').trim())
    .filter(Boolean)
    .join(' - ');

  const primaryPhone =
    (order.sendAsGift && order.recipientPhone ? order.recipientPhone : order.customerPhone) || '';
  const secondaryPhone =
    order.sendAsGift &&
    order.recipientPhone &&
    order.customerPhone &&
    order.customerPhone.trim() !== order.recipientPhone.trim()
      ? order.customerPhone
      : '';

  return {
    customerName: customerName.trim(),
    doorNum,
    nearbyLocation,
    city,
    dt,
    num1: primaryPhone.trim(),
    num2: secondaryPhone.trim(),
  };
}

function collectCustomMessages(order: AdminOrder): string[] {
  const messages: string[] = [];

  (order.items || []).forEach((item: AdminOrderItem) => {
    const itemNotes: string[] = [];

    if (item.variants) {
      Object.entries(item.variants).forEach(([k, v]) => {
        if (v) itemNotes.push(`${k}: ${v}`);
      });
    }

    if (item.personalisation) {
      Object.entries(item.personalisation).forEach(([k, v]) => {
        if (v) itemNotes.push(`${k}: ${v}`);
      });
    }

    if (item.customizationDetails) {
      Object.entries(item.customizationDetails).forEach(([k, v]) => {
        if (v === null || v === undefined || v === '') return;
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          itemNotes.push(`${k}: ${String(v)}`);
        }
      });
    }

    if (itemNotes.length > 0) {
      const prefix = order.items.length > 1 ? `${item.productName} — ` : '';
      messages.push(`${prefix}${itemNotes.join(' · ')}`);
    }
  });

  if (order.giftNote && order.giftNote.trim()) {
    messages.push(order.giftNote.trim());
  }

  return messages;
}

function chunkIntoPages<T>(items: T[], perPage: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += perPage) {
    pages.push(items.slice(i, i + perPage));
  }
  return pages;
}

export default function PrintablePackingSlipsModal({
  orders,
  packingSlipFilter,
  onChangeFilter,
  onClose,
}: PrintablePackingSlipsModalProps) {
  const [fromNumber, setFromNumber] = useState(DEFAULT_FROM_NUMBER);
  const [sheetMode, setSheetMode] = useState<PrintSheetMode>('a5_two_copies');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, SlipAddressOverride>>({});
  const [deletedSlipKeys, setDeletedSlipKeys] = useState<string[]>([]);

  useEffect(() => {
    document.body.classList.add('packing-print-active');
    return () => {
      document.body.classList.remove('packing-print-active');
    };
  }, []);

  const deliveryOrders = useMemo(() => orders.filter(isDeliverySlipEligible), [orders]);
  const excludedCount = orders.length - deliveryOrders.length;

  const filteredOrders = useMemo(() => {
    return deliveryOrders.filter((o) => {
      if (packingSlipFilter === 'all') return true;
      if (packingSlipFilter === 'active') return ACTIVE_WORKSHOP_STATUSES.has(o.status);
      return o.id === packingSlipFilter;
    });
  }, [deliveryOrders, packingSlipFilter]);

  const slipEntries = useMemo(() => {
    const raw =
      sheetMode === 'a5_two_copies'
        ? filteredOrders.flatMap((order) =>
            [1, 2].map((copyNum) => ({
              key: `${order.id}-copy-${copyNum}`,
              order,
            }))
          )
        : filteredOrders.map((order) => ({
            key: order.id,
            order,
          }));

    if (deletedSlipKeys.length === 0) return raw;
    const deletedSet = new Set(deletedSlipKeys);
    return raw.filter((entry) => !deletedSet.has(entry.key));
  }, [filteredOrders, sheetMode, deletedSlipKeys]);

  const sheetPages = useMemo(() => chunkIntoPages(slipEntries, 2), [slipEntries]);
  const isA5Mode = sheetMode === 'a5_two_copies';
  const paperLabel = isA5Mode ? 'A5' : 'A4';

  const getOrderFields = (order: AdminOrder): SlipAddressOverride => {
    return overrides[order.id] ?? parseOrderAddressFields(order);
  };

  const updateOrderField = (
    order: AdminOrder,
    field: keyof SlipAddressOverride,
    value: string
  ) => {
    setOverrides((prev) => ({
      ...prev,
      [order.id]: {
        ...(prev[order.id] ?? parseOrderAddressFields(order)),
        [field]: value,
      },
    }));
  };

  const handleSelectSheetMode = (mode: PrintSheetMode) => {
    setSheetMode(mode);
    setDeletedSlipKeys([]);
    if (
      mode === 'a4_two_addresses' &&
      packingSlipFilter !== 'active' &&
      packingSlipFilter !== 'all'
    ) {
      const activeCount = deliveryOrders.filter((o) => ACTIVE_WORKSHOP_STATUSES.has(o.status)).length;
      onChangeFilter(activeCount >= 2 ? 'active' : 'all');
    }
  };

  const handleDeleteSlip = (slipKey: string) => {
    setDeletedSlipKeys((prev) => (prev.includes(slipKey) ? prev : [...prev, slipKey]));
  };

  return (
    <div className="packing-print-overlay fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      {/* Dynamic @page size: A5 landscape for 1 address (2 copies) or A4 landscape for 2 addresses */}
      <style>{`@media print { @page { size: ${isA5Mode ? 'A5 landscape' : 'A4 landscape'}; margin: 4mm; } }`}</style>

      <div className="packing-print-modal-card relative bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-6 max-w-6xl w-full max-h-[94vh] overflow-y-auto shadow-2xl my-2 space-y-4">
        {/* Top Toolbar (Hidden on print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f5f5f4] pb-3 print:hidden">
          <div>
            <h3 className="font-display text-2xl text-[#1c1917] flex items-center gap-2">
              <Printer className="w-5 h-5 text-[#7a1c3b]" />
              <span>
                {isA5Mode
                  ? 'A5 Vertical Dispatch Slips (2 Copies / 1 Address)'
                  : 'A4 Dual Dispatch Sheet (2 Addresses / Sheet)'}
              </span>
            </h3>
            <p className="font-sans text-xs text-[#78716c]">
              Website &amp; delivery orders only ({sheetPages.length} {paperLabel}{' '}
              {sheetPages.length === 1 ? 'sheet' : 'sheets'}
              {excludedCount > 0 ? ` · ${excludedCount} studio visit / received-noted skipped` : ''}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {deletedSlipKeys.length > 0 && (
              <button
                type="button"
                onClick={() => setDeletedSlipKeys([])}
                className="px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Deleted ({deletedSlipKeys.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsEditOpen((prev) => !prev)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                isEditOpen
                  ? 'bg-[#fbf3e4] border-[#c5a059] text-[#7a1c3b]'
                  : 'bg-[#faf7f2] border-[#EFE8E1] text-[#1c1917] hover:bg-white'
              }`}
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>{isEditOpen ? 'Hide Editor' : 'Edit Address Fields'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              disabled={sheetPages.length === 0}
              className="px-4 py-2 bg-[#7a1c3b] hover:bg-[#5a1230] disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print {paperLabel} (Ctrl+P)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close print preview"
              className="p-1.5 rounded-full border border-[#EFE8E1] hover:bg-[#faf7f2] transition cursor-pointer"
            >
              <X className="w-5 h-5 text-[#1c1917]" />
            </button>
          </div>
        </div>

        {/* Paper Size & Order Filter Bar (Hidden on print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-sans print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#78716c] font-medium">Delivery Orders:</span>
            <button
              type="button"
              onClick={() => {
                onChangeFilter('active');
                setDeletedSlipKeys([]);
              }}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                packingSlipFilter === 'active'
                  ? 'bg-[#7a1c3b] text-white font-semibold'
                  : 'bg-[#faf7f2] text-[#44403c] border border-[#EFE8E1]'
              }`}
            >
              Active Delivery Orders
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeFilter('all');
                setDeletedSlipKeys([]);
              }}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                packingSlipFilter === 'all'
                  ? 'bg-[#7a1c3b] text-white font-semibold'
                  : 'bg-[#faf7f2] text-[#44403c] border border-[#EFE8E1]'
              }`}
            >
              All Delivery Orders ({deliveryOrders.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#78716c] font-medium">Sheet Option:</span>
            <button
              type="button"
              onClick={() => handleSelectSheetMode('a5_two_copies')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                sheetMode === 'a5_two_copies'
                  ? 'bg-[#7a1c3b] text-white font-semibold'
                  : 'bg-[#faf7f2] text-[#44403c] border border-[#EFE8E1]'
              }`}
            >
              A5 · 1 Address (2 Slips)
            </button>
            <button
              type="button"
              onClick={() => handleSelectSheetMode('a4_two_addresses')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                sheetMode === 'a4_two_addresses'
                  ? 'bg-[#7a1c3b] text-white font-semibold'
                  : 'bg-[#faf7f2] text-[#44403c] border border-[#EFE8E1]'
              }`}
            >
              A4 · 2 Addresses / Sheet
            </button>
          </div>
        </div>

        {/* Optional Address Field Editor (Hidden on print) */}
        {isEditOpen && (
          <div className="bg-[#faf7f2] border border-[#EFE8E1] rounded-xl p-4 space-y-3 text-xs print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE8E1] pb-2">
              <span className="font-semibold text-[#1c1917]">
                Edit Address Fields (updates print slips live — field labels stay hidden when printed)
              </span>
              <div className="flex items-center gap-2">
                <label className="text-[11px] font-medium text-[#78716c]">From Number:</label>
                <input
                  type="text"
                  value={fromNumber}
                  onChange={(e) => setFromNumber(e.target.value)}
                  className="px-2.5 py-1 bg-white border border-[#EFE8E1] rounded-md text-xs font-mono text-[#1c1917] w-40"
                />
              </div>
            </div>

            {filteredOrders.slice(0, 4).map((order) => {
              const fields = getOrderFields(order);
              return (
                <div key={order.id} className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                      Customer Name
                    </label>
                    <input
                      type="text"
                      value={fields.customerName}
                      onChange={(e) => updateOrderField(order, 'customerName', e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-[#EFE8E1] rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                      Door Num
                    </label>
                    <input
                      type="text"
                      value={fields.doorNum}
                      onChange={(e) => updateOrderField(order, 'doorNum', e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-[#EFE8E1] rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                      Near by Location
                    </label>
                    <input
                      type="text"
                      value={fields.nearbyLocation}
                      onChange={(e) => updateOrderField(order, 'nearbyLocation', e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-[#EFE8E1] rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                      City
                    </label>
                    <input
                      type="text"
                      value={fields.city}
                      onChange={(e) => updateOrderField(order, 'city', e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-[#EFE8E1] rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                      Dt (District / Pin)
                    </label>
                    <input
                      type="text"
                      value={fields.dt}
                      onChange={(e) => updateOrderField(order, 'dt', e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-[#EFE8E1] rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                      Num 1
                    </label>
                    <input
                      type="text"
                      value={fields.num1}
                      onChange={(e) => updateOrderField(order, 'num1', e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-[#EFE8E1] rounded text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                      Num 2
                    </label>
                    <input
                      type="text"
                      value={fields.num2}
                      onChange={(e) => updateOrderField(order, 'num2', e.target.value)}
                      placeholder="Alternate phone"
                      className="w-full px-2 py-1 bg-white border border-[#EFE8E1] rounded text-xs font-mono"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Print Sheets Preview & Output — Zero Gap Between Left & Right Slips */}
        {sheetPages.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#78716c] border border-dashed border-[#EFE8E1] rounded-xl space-y-2">
            <p>No slips selected for printing.</p>
            {deletedSlipKeys.length > 0 && (
              <button
                type="button"
                onClick={() => setDeletedSlipKeys([])}
                className="px-3 py-1.5 rounded-lg bg-[#faf7f2] border border-[#EFE8E1] text-[#7a1c3b] font-semibold cursor-pointer"
              >
                Restore Deleted Slips ({deletedSlipKeys.length})
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6 print:space-y-0">
            {sheetPages.map((pageEntries, pageIdx) => (
              <div
                key={`sheet-${pageIdx}`}
                data-sheet-mode={sheetMode}
                className={`print-sheet w-full mx-auto bg-white border border-[#EFE8E1] rounded-xl p-2 shadow-xs grid grid-cols-2 gap-0 items-stretch print:p-0 print:border-0 print:rounded-none print:shadow-none ${
                  isA5Mode ? 'max-w-[210mm]' : 'max-w-[297mm]'
                }`}
              >
                {pageEntries.map(({ key, order }, colIdx) => {
                  const fields = getOrderFields(order);
                  const addressLine1 = [fields.doorNum, fields.nearbyLocation]
                    .filter(Boolean)
                    .join(', ');
                  const addressLine2 = [fields.city, fields.dt].filter(Boolean).join(', ');
                  const phoneLine = [fields.num1, fields.num2].filter(Boolean).join(' / ');
                  const customMessages = collectCustomMessages(order);

                  return (
                    <div
                      key={key}
                      className={`packing-slip-vertical relative border border-black/80 bg-white flex flex-col justify-between text-black box-border ${
                        colIdx === 1 ? '-ml-px' : ''
                      } ${isA5Mode ? 'p-2.5' : 'p-4'}`}
                    >
                      {/* Non-printed Delete Slip action button */}
                      <button
                        type="button"
                        onClick={() => handleDeleteSlip(key)}
                        title="Delete this slip from print sheet"
                        className="print:hidden absolute top-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-semibold transition cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete Slip</span>
                      </button>

                      {/* TOP SECTION: ADDRESS (Medium Size Text, Pure Info Without Field Labels) */}
                      <div className={`border-b border-dashed border-black/45 ${isA5Mode ? 'space-y-1.5 pb-2' : 'space-y-2.5 pb-2.5'}`}>
                        {/* From */}
                        <div className={`leading-snug pr-20 ${isA5Mode ? 'text-[11px]' : 'text-[12.5px]'}`}>
                          <span className="text-[8.5px] font-bold uppercase tracking-widest text-black/60 block">
                            From
                          </span>
                          <p className={`font-bold text-black mt-0.5 ${isA5Mode ? 'text-[12px]' : 'text-[13.5px]'}`}>
                            givento.in
                          </p>
                          <p className={`font-mono font-medium text-black ${isA5Mode ? 'text-[11px]' : 'text-[12.5px]'}`}>
                            {fromNumber || DEFAULT_FROM_NUMBER}
                          </p>
                        </div>

                        {/* To */}
                        <div className={`leading-snug pt-1.5 border-t border-black/15 ${isA5Mode ? 'text-[11px]' : 'text-[12.5px]'}`}>
                          <span className="text-[8.5px] font-bold uppercase tracking-widest text-black/60 block">
                            To
                          </span>
                          {fields.customerName && (
                            <p className={`font-bold text-black mt-0.5 ${isA5Mode ? 'text-[12.5px]' : 'text-[14px]'}`}>
                              {fields.customerName}
                            </p>
                          )}
                          {addressLine1 && <p className="text-black mt-0.5">{addressLine1}</p>}
                          {addressLine2 && <p className="text-black">{addressLine2}</p>}
                          {phoneLine && (
                            <p className="font-mono font-semibold text-black mt-0.5">{phoneLine}</p>
                          )}
                        </div>
                      </div>

                      {/* MIDDLE SECTION: ORDERED PRODUCT DETAILS WITH QTY & PRICE */}
                      <div className={isA5Mode ? 'py-2' : 'py-2.5 flex-1'}>
                        <span className="text-[8.5px] font-bold uppercase tracking-widest text-black/60 block mb-1">
                          Order Details
                        </span>

                        <table className={`w-full text-left border-collapse leading-snug ${isA5Mode ? 'text-[10px]' : 'text-[11.5px]'}`}>
                          <thead>
                            <tr className="border-b border-black/25 text-[9px] uppercase text-black/70">
                              <th className="pb-0.5 font-semibold">Item</th>
                              <th className="pb-0.5 font-semibold text-center w-8">Qty</th>
                              <th className="pb-0.5 font-semibold text-right w-14">Price</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {order.items.map((it, idx) => (
                              <tr key={`${key}-item-${idx}`}>
                                <td className="py-0.5 pr-1.5 font-medium text-black align-top">
                                  {it.productName}
                                </td>
                                <td className="py-0.5 text-center font-mono font-bold align-top">
                                  {it.quantity}
                                </td>
                                <td className="py-0.5 text-right font-mono font-semibold align-top whitespace-nowrap">
                                  ₹{((it.price || 0) * (it.quantity || 1)).toLocaleString('en-IN')}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        <div className={`flex items-center justify-between pt-1 mt-1 border-t border-black/25 font-bold text-black ${isA5Mode ? 'text-[10.5px]' : 'text-[11.5px]'}`}>
                          <span>Total</span>
                          <span className="font-mono">
                            ₹{(order.total || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      {/* BOTTOM SECTION: CUSTOM MESSAGE (Small Size Text) */}
                      {customMessages.length > 0 && (
                        <div className={`pt-1.5 border-t border-dashed border-black/35 leading-tight text-black/85 space-y-0.5 ${isA5Mode ? 'text-[8.5px]' : 'text-[9.5px]'}`}>
                          {customMessages.map((msg, idx) => (
                            <p key={`${key}-msg-${idx}`}>{msg}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
