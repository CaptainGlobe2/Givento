'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Printer, X, Edit2 } from 'lucide-react';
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

const DEFAULT_FROM_NUMBER = '+91 93440 13255';

const ACTIVE_WORKSHOP_STATUSES = new Set([
  'Received',
  'Crafting',
  'Making',
  'Packed & Sealed',
  'Packed',
]);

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

function formatCustomInfoParts(item: AdminOrderItem): string[] {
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

  return parts;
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
  const [copyMode, setCopyMode] = useState<'three_per_order' | 'three_slips_per_page'>('three_per_order');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, SlipAddressOverride>>({});

  useEffect(() => {
    document.body.classList.add('packing-print-active');
    return () => {
      document.body.classList.remove('packing-print-active');
    };
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (packingSlipFilter === 'all') return true;
      if (packingSlipFilter === 'active') return ACTIVE_WORKSHOP_STATUSES.has(o.status);
      return o.id === packingSlipFilter;
    });
  }, [orders, packingSlipFilter]);

  const slipEntries = useMemo(() => {
    if (copyMode === 'three_per_order') {
      return filteredOrders.flatMap((order) =>
        [1, 2, 3].map((copyNum) => ({
          key: `${order.id}-copy-${copyNum}`,
          order,
        }))
      );
    }
    return filteredOrders.map((order) => ({
      key: order.id,
      order,
    }));
  }, [filteredOrders, copyMode]);

  const a4Pages = useMemo(() => chunkIntoPages(slipEntries, 3), [slipEntries]);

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

  return (
    <div className="packing-print-overlay fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="packing-print-modal-card relative bg-white border border-[#EFE8E1] rounded-2xl p-4 sm:p-6 max-w-4xl w-full max-h-[94vh] overflow-y-auto shadow-2xl my-2 space-y-4">
        {/* Top Toolbar (Hidden on print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f5f5f4] pb-3 print:hidden">
          <div>
            <h3 className="font-display text-2xl text-[#1c1917] flex items-center gap-2">
              <Printer className="w-5 h-5 text-[#7a1c3b]" />
              <span>A4 Dispatch &amp; Product Slips (3 Copies / Page)</span>
            </h3>
            <p className="font-sans text-xs text-[#78716c]">
              Formatted for A4 portrait printing ({a4Pages.length} A4 {a4Pages.length === 1 ? 'sheet' : 'sheets'}).
            </p>
          </div>

          <div className="flex items-center gap-2">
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
              <span>{isEditOpen ? 'Hide Field Editor' : 'Edit Label Fields'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-[#7a1c3b] hover:bg-[#5a1230] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print A4 (Ctrl+P)</span>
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

        {/* Filter & Copy Mode Bar (Hidden on print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-sans print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#78716c] font-medium">Orders:</span>
            <button
              type="button"
              onClick={() => onChangeFilter('active')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                packingSlipFilter === 'active'
                  ? 'bg-[#7a1c3b] text-white font-semibold'
                  : 'bg-[#faf7f2] text-[#44403c] border border-[#EFE8E1]'
              }`}
            >
              Active Orders
            </button>
            <button
              type="button"
              onClick={() => onChangeFilter('all')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                packingSlipFilter === 'all'
                  ? 'bg-[#7a1c3b] text-white font-semibold'
                  : 'bg-[#faf7f2] text-[#44403c] border border-[#EFE8E1]'
              }`}
            >
              All Orders ({orders.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#78716c] font-medium">A4 Layout:</span>
            <button
              type="button"
              onClick={() => setCopyMode('three_per_order')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                copyMode === 'three_per_order'
                  ? 'bg-[#7a1c3b] text-white font-semibold'
                  : 'bg-[#faf7f2] text-[#44403c] border border-[#EFE8E1]'
              }`}
            >
              3 Copies / Order
            </button>
            <button
              type="button"
              onClick={() => setCopyMode('three_slips_per_page')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                copyMode === 'three_slips_per_page'
                  ? 'bg-[#7a1c3b] text-white font-semibold'
                  : 'bg-[#faf7f2] text-[#44403c] border border-[#EFE8E1]'
              }`}
            >
              Batch (3 Orders / Page)
            </button>
          </div>
        </div>

        {/* Optional Address Field Editor (Hidden on print) */}
        {isEditOpen && (
          <div className="bg-[#faf7f2] border border-[#EFE8E1] rounded-xl p-4 space-y-3 text-xs print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE8E1] pb-2">
              <span className="font-semibold text-[#1c1917]">
                Sender &amp; Recipient Label Adjustments (applies to all 3 A4 copies)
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

            {filteredOrders.slice(0, 3).map((order) => {
              const fields = getOrderFields(order);
              return (
                <div key={order.id} className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-semibold text-[#78716c] mb-0.5">
                      To: Customer Name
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
                      placeholder="Optional"
                      className="w-full px-2 py-1 bg-white border border-[#EFE8E1] rounded text-xs font-mono"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* A4 Pages Preview & Print Output */}
        {a4Pages.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#78716c] border border-dashed border-[#EFE8E1] rounded-xl">
            No orders match this filter.
          </div>
        ) : (
          <div className="space-y-6 print:space-y-0">
            {a4Pages.map((pageEntries, pageIdx) => (
              <div
                key={`a4-page-${pageIdx}`}
                className="a4-print-sheet w-full max-w-[210mm] mx-auto bg-white border border-[#EFE8E1] rounded-xl p-3 sm:p-4 shadow-xs flex flex-col gap-[3mm] print:p-0 print:border-0 print:rounded-none print:shadow-none"
              >
                {pageEntries.map(({ key, order }) => {
                  const fields = getOrderFields(order);
                  return (
                    <div
                      key={key}
                      className="packing-slip-copy border border-black/80 rounded-md p-3 bg-white flex flex-col justify-between gap-2 text-black box-border"
                    >
                      {/* SECTION 1: FROM & TO COURIER DETAILS */}
                      <div className="grid grid-cols-12 gap-3 pb-2 border-b border-dashed border-black/45">
                        {/* FROM */}
                        <div className="col-span-4 border-r border-black/25 pr-3 flex flex-col justify-start">
                          <span className="text-[9px] font-bold uppercase tracking-widest text-black/60">
                            From
                          </span>
                          <p className="font-display text-sm font-bold text-black leading-tight mt-0.5">
                            givento.in
                          </p>
                          <p className="text-[11px] font-mono font-semibold text-black mt-1">
                            {fromNumber || DEFAULT_FROM_NUMBER}
                          </p>
                        </div>

                        {/* TO */}
                        <div className="col-span-8 flex flex-col justify-start">
                          <span className="text-[9px] font-bold uppercase tracking-widest text-black/60">
                            To
                          </span>
                          <p className="text-[13px] font-bold text-black leading-tight mt-0.5">
                            {fields.customerName || '—'}
                          </p>

                          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10.5px] leading-snug text-black mt-1">
                            <div>
                              <span className="font-semibold">Door Num:</span>{' '}
                              <span>{fields.doorNum || '—'}</span>
                            </div>
                            <div>
                              <span className="font-semibold">Near by Location:</span>{' '}
                              <span>{fields.nearbyLocation || '—'}</span>
                            </div>
                            <div>
                              <span className="font-semibold">City:</span>{' '}
                              <span>{fields.city || '—'}</span>
                            </div>
                            <div>
                              <span className="font-semibold">Dt:</span>{' '}
                              <span>{fields.dt || '—'}</span>
                            </div>
                            <div>
                              <span className="font-semibold">Num 1:</span>{' '}
                              <span className="font-mono font-semibold">{fields.num1 || '—'}</span>
                            </div>
                            <div>
                              <span className="font-semibold">Num 2:</span>{' '}
                              <span className="font-mono font-semibold">{fields.num2 || '—'}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* SECTION 2: PRODUCT DETAILS & CUSTOM INFO */}
                      <div className="flex-1 flex flex-col justify-between pt-0.5 min-h-0">
                        <div>
                          <span className="text-[9px] font-bold uppercase tracking-widest text-black/60 block mb-1">
                            Product Details &amp; Custom Info
                          </span>

                          <div className="space-y-1 text-[10.5px] leading-snug">
                            {order.items.map((it, idx) => {
                              const customParts = formatCustomInfoParts(it);
                              return (
                                <div
                                  key={`${key}-item-${idx}`}
                                  className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-black/10 pb-0.5 last:border-b-0 last:pb-0"
                                >
                                  <div className="font-semibold text-black">
                                    {it.productName}{' '}
                                    <span className="font-mono font-bold">× {it.quantity}</span>
                                  </div>
                                  {customParts.length > 0 && (
                                    <div className="text-[10px] text-black/85">
                                      {customParts.join(' · ')}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {order.giftNote && (
                          <div className="text-[10px] text-black pt-1 border-t border-black/15 mt-1">
                            <span className="font-semibold">Custom Info:</span> {order.giftNote}
                          </div>
                        )}
                      </div>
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
