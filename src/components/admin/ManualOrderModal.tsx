'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X, RefreshCw, CheckCircle2, Sparkles } from 'lucide-react';
import { AdminOrder, OrderChannel, OrderPaymentStatus, OrderStatus } from '../../lib/storeTypes';
import { Category, Product, ShippingRule } from '../../types';
import { calculateAutoShippingCharge, ManualDeliveryRegion } from '../../lib/orderMetrics';

interface ManualOrderItemDraft {
  productId: string;
  productName: string;
  category: string;
  quantity: number;
  actualPrice: number;
  price: number;
  notes: string;
}

interface ManualOrderModalProps {
  products: Product[];
  categories: Category[];
  shippingRules: ShippingRule[];
  onClose: () => void;
  onSaveOrder: (orderData: Partial<AdminOrder>) => Promise<void>;
}

function generateManualOrderNumber(): string {
  return `GVN-M${Math.floor(100000 + Math.random() * 900000)}`;
}

function createEmptyItem(defaultCategory: string): ManualOrderItemDraft {
  return {
    productId: '',
    productName: '',
    category: defaultCategory,
    quantity: 1,
    actualPrice: 0,
    price: 249,
    notes: '',
  };
}

export default function ManualOrderModal({
  products,
  categories,
  shippingRules,
  onClose,
  onSaveOrder,
}: ManualOrderModalProps) {
  const defaultCategory = categories[0]?.name || 'Bouquets';

  const [orderNumber, setOrderNumber] = useState(generateManualOrderNumber);
  const [channel, setChannel] = useState<OrderChannel>('whatsapp');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Adirampattinam');
  const [stateName, setStateName] = useState('Tamil Nadu');
  const [pincode, setPincode] = useState('614701');
  const [deliveryRegion, setDeliveryRegion] = useState<ManualDeliveryRegion>('auto');
  const [manualShippingOverride, setManualShippingOverride] = useState<number | null>(null);
  const [discount, setDiscount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] =
    useState<AdminOrder['paymentMethod']>('gpay_direct');
  const [paymentStatus, setPaymentStatus] = useState<OrderPaymentStatus>('Fully Paid');
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('Received');
  const [promiseDate, setPromiseDate] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<ManualOrderItemDraft[]>([
    createEmptyItem(defaultCategory),
  ]);
  const [isSaving, setIsSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const categoryOptions = useMemo(() => {
    const names = new Set<string>(categories.map((c) => c.name).filter(Boolean));
    products.forEach((p) => {
      if (p.categoryName) names.add(p.categoryName);
      if (p.realmName) names.add(p.realmName);
    });
    return Array.from(names);
  }, [categories, products]);

  const sellingSubtotal = useMemo(
    () => items.reduce((sum, it) => sum + Number(it.price || 0) * Math.max(1, Number(it.quantity || 1)), 0),
    [items]
  );

  const actualCostTotal = useMemo(
    () =>
      items.reduce(
        (sum, it) => sum + Number(it.actualPrice || 0) * Math.max(1, Number(it.quantity || 1)),
        0
      ),
    [items]
  );

  const autoShipping = useMemo(
    () =>
      calculateAutoShippingCharge({
        subtotal: sellingSubtotal,
        regionMode: deliveryRegion,
        channel,
        city,
        state: stateName,
        pincode,
        address,
        shippingRules,
      }),
    [sellingSubtotal, deliveryRegion, channel, city, stateName, pincode, address, shippingRules]
  );

  const effectiveShippingFee =
    manualShippingOverride !== null ? manualShippingOverride : autoShipping.fee;

  const grandTotal = Math.max(
    0,
    sellingSubtotal - Math.max(0, Number(discount || 0)) + Math.max(0, effectiveShippingFee)
  );
  const estimatedProfit = Math.round(
    sellingSubtotal - Math.max(0, Number(discount || 0)) - actualCostTotal
  );

  const resetFormForNextOrder = (savedId: string) => {
    setSavedBanner(`Order #${savedId} saved! Ready to add another order.`);
    setOrderNumber(generateManualOrderNumber());
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setAddress('');
    setCity('Adirampattinam');
    setStateName('Tamil Nadu');
    setPincode('614701');
    setDeliveryRegion('auto');
    setManualShippingOverride(null);
    setDiscount(0);
    setPromiseDate('');
    setNotes('');
    setItems([createEmptyItem(defaultCategory)]);
    setFormError(null);
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, createEmptyItem(defaultCategory)]);
  };

  const handleRemoveItem = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSelectProduct = (idx: number, productId: string) => {
    setItems((prev) => {
      const next = [...prev];
      const current = { ...next[idx] };
      if (!productId) {
        current.productId = '';
        next[idx] = current;
        return next;
      }
      const found = products.find((p) => p.id === productId || p.slug === productId);
      if (found) {
        current.productId = found.id;
        current.productName = found.name;
        current.category = found.categoryName || found.realmName || defaultCategory;
        current.actualPrice = Number(found.originalPrice ?? 0);
        current.price = Number(found.price ?? found.priceFrom ?? 249);
      }
      next[idx] = current;
      return next;
    });
  };

  const updateItemField = <K extends keyof ManualOrderItemDraft>(
    idx: number,
    field: K,
    value: ManualOrderItemDraft[K]
  ) => {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it))
    );
  };

  const submitOrder = async (keepOpenForNext: boolean) => {
    setFormError(null);
    setSavedBanner(null);

    if (!customerName.trim()) {
      setFormError('Please enter customer name.');
      return;
    }

    const validItems = items.filter((it) => it.productName.trim());
    if (validItems.length === 0) {
      setFormError('Please select a product or type at least one product name.');
      return;
    }

    const cleanOrderId = orderNumber.trim() || generateManualOrderNumber();

    setIsSaving(true);
    try {
      await onSaveOrder({
        id: cleanOrderId,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || '9344013255',
        customerEmail: customerEmail.trim() || undefined,
        channel,
        paymentMethod,
        paymentStatus,
        address:
          address.trim() ||
          (autoShipping.resolvedRegion === 'pickup'
            ? 'Studio Desk / Handover'
            : `${city.trim() || 'Adirampattinam'}`),
        city: city.trim() || 'Adirampattinam',
        state: stateName.trim() || 'Tamil Nadu',
        pincode: pincode.trim() || '614701',
        status: orderStatus,
        subtotal: sellingSubtotal,
        discount: Math.max(0, Number(discount || 0)),
        deliveryFee: Math.max(0, effectiveShippingFee),
        deliveryRule: autoShipping.ruleName,
        total: grandTotal,
        promiseDate: promiseDate || undefined,
        adminNotes: notes.trim() || undefined,
        items: validItems.map((it) => ({
          productId: it.productId || undefined,
          productName: it.productName.trim(),
          category: it.category.trim() || defaultCategory,
          actualPrice: Math.max(0, Number(it.actualPrice || 0)),
          quantity: Math.max(1, Number(it.quantity || 1)),
          price: Math.max(0, Number(it.price || 0)),
          personalisation: it.notes.trim()
            ? { 'Customisation Notes': it.notes.trim() }
            : undefined,
        })),
      });

      if (keepOpenForNext) {
        resetFormForNextOrder(cleanOrderId);
      } else {
        onClose();
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save manual order.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative bg-white border border-[#EFE8E1] rounded-2xl p-5 sm:p-7 max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl my-4 space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Manual Order modal"
          className="absolute top-4 right-4 p-1.5 rounded-full border border-[#EFE8E1] hover:bg-[#faf7f2] transition cursor-pointer"
        >
          <X className="w-5 h-5 text-[#1c1917]" />
        </button>

        <div>
          <h3 className="font-display text-2xl text-[#1c1917]">Manual Order</h3>
          <p className="font-sans text-xs text-[#78716c]">
            Record manual website, WhatsApp, Instagram, Expo, or studio orders with automatic shipping and profit tracking.
          </p>
        </div>

        {savedBanner && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedBanner}</span>
          </div>
        )}

        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            {formError}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitOrder(false);
          }}
          className="space-y-4 text-xs font-sans"
        >
          {/* Order Number & Channel */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block font-semibold text-[#1c1917]">Order Number:</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  className="flex-1 px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs font-mono font-bold text-[#7a1c3b]"
                />
                <button
                  type="button"
                  onClick={() => setOrderNumber(generateManualOrderNumber())}
                  title="Generate new order number"
                  className="p-2 rounded-lg border border-[#EFE8E1] bg-[#faf7f2] hover:bg-white text-[#78716c] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#1c1917]">Order Channel:</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as OrderChannel)}
                className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs"
              >
                <option value="whatsapp">💬 WhatsApp Direct</option>
                <option value="instagram">📸 Instagram DM</option>
                <option value="website">🌐 Website</option>
                <option value="phone">📞 Phone Call</option>
                <option value="walkin_expo">🎪 Expo Stall / Pop-up</option>
                <option value="in_person">Studio Walk-in / In Person</option>
              </select>
            </div>
          </div>

          {/* Customer Information */}
          <div className="p-3.5 bg-[#faf7f2]/70 border border-[#EFE8E1] rounded-xl space-y-3">
            <span className="block font-semibold text-[#7a1c3b] uppercase tracking-wider text-[10px]">
              Customer Information
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block font-semibold text-[#1c1917]">Customer Name:</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ayesha Rahman"
                  className="w-full px-3 py-2 bg-white border border-[#EFE8E1] rounded-lg text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-[#1c1917]">Customer Number:</label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 9840012345"
                  className="w-full px-3 py-2 bg-white border border-[#EFE8E1] rounded-lg text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-[#1c1917]">Email (Optional):</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="customer@email.com"
                  className="w-full px-3 py-2 bg-white border border-[#EFE8E1] rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#1c1917]">
                Address (Door Num, Near by Location):
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. #14, 2nd Cross, Near Bus Stand"
                className="w-full px-3 py-2 bg-white border border-[#EFE8E1] rounded-lg text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block font-semibold text-[#1c1917]">City:</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#EFE8E1] rounded-lg text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-[#1c1917]">State / Dt:</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#EFE8E1] rounded-lg text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-[#1c1917]">Pincode:</label>
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#EFE8E1] rounded-lg text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Product Lines (Select OR Type Name + Category + Actual Price + Selling Price) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-xs text-[#1c1917]">
                Products ({items.length})
              </span>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-xs font-semibold text-[#7a1c3b] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product Row</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {items.map((item, idx) => {
                const lineSelling = Number(item.price || 0) * Math.max(1, Number(item.quantity || 1));
                const lineActual = Number(item.actualPrice || 0) * Math.max(1, Number(item.quantity || 1));
                return (
                  <div
                    key={idx}
                    className="p-3 bg-[#faf7f2] border border-[#EFE8E1] rounded-xl space-y-2 relative"
                  >
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="absolute top-2.5 right-2.5 text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                        title="Remove product row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pr-6">
                      <div className="space-y-1">
                        <label className="block text-[10px] text-[#78716c] font-semibold">
                          Select Existing Product (or leave blank to type custom):
                        </label>
                        <select
                          value={item.productId}
                          onChange={(e) => handleSelectProduct(idx, e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-[#EFE8E1] rounded-lg text-xs"
                        >
                          <option value="">-- Type Custom Product Name --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} · Sell ₹{p.price || p.priceFrom || 0} ({p.stockQuantity ?? 15} left)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] text-[#78716c] font-semibold">
                          Category:
                        </label>
                        <input
                          type="text"
                          list={`manual-order-categories-${idx}`}
                          value={item.category}
                          onChange={(e) => updateItemField(idx, 'category', e.target.value)}
                          placeholder="e.g. Bouquets, Frames"
                          className="w-full px-2.5 py-1.5 bg-white border border-[#EFE8E1] rounded-lg text-xs"
                        />
                        <datalist id={`manual-order-categories-${idx}`}>
                          {categoryOptions.map((cat) => (
                            <option key={cat} value={cat} />
                          ))}
                        </datalist>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-12 sm:col-span-5 space-y-1">
                        <label className="block text-[10px] text-[#78716c] font-semibold">
                          Product Name:
                        </label>
                        <input
                          type="text"
                          required
                          value={item.productName}
                          onChange={(e) => updateItemField(idx, 'productName', e.target.value)}
                          placeholder="Type product name..."
                          className="w-full px-2.5 py-1.5 bg-white border border-[#EFE8E1] rounded-lg text-xs"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-2 space-y-1">
                        <label className="block text-[10px] text-[#78716c] font-semibold">Qty:</label>
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => updateItemField(idx, 'quantity', Math.max(1, Number(e.target.value)))}
                          className="w-full px-2 py-1.5 bg-white border border-[#EFE8E1] rounded-lg text-xs tabular-nums text-center"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-2 space-y-1">
                        <label className="block text-[10px] text-[#78716c] font-semibold">
                          Actual Price (₹):
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={item.actualPrice}
                          onChange={(e) => updateItemField(idx, 'actualPrice', Math.max(0, Number(e.target.value)))}
                          className="w-full px-2 py-1.5 bg-white border border-[#EFE8E1] rounded-lg text-xs tabular-nums"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-3 space-y-1">
                        <label className="block text-[10px] text-[#78716c] font-semibold">
                          Selling Price (₹):
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={item.price}
                          onChange={(e) => updateItemField(idx, 'price', Math.max(0, Number(e.target.value)))}
                          className="w-full px-2 py-1.5 bg-white border border-[#EFE8E1] rounded-lg text-xs tabular-nums font-bold text-[#1c1917]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <div className="sm:col-span-8">
                        <input
                          type="text"
                          value={item.notes}
                          onChange={(e) => updateItemField(idx, 'notes', e.target.value)}
                          placeholder="Customisation / ribbon / card text for this item (optional)"
                          className="w-full px-2.5 py-1 bg-white border border-[#EFE8E1] rounded text-xs"
                        />
                      </div>
                      <div className="sm:col-span-4 text-right text-[11px] font-mono text-[#78716c]">
                        Sell ₹{lineSelling} · Profit{' '}
                        <strong className={lineSelling - lineActual >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                          ₹{lineSelling - lineActual}
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Automatic Shipping Calculation & Discount */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="space-y-1 sm:col-span-2">
              <label className="block font-semibold text-[#1c1917]">
                Shipping Region (Auto-Calculates):
              </label>
              <select
                value={deliveryRegion}
                onChange={(e) => {
                  setDeliveryRegion(e.target.value as ManualDeliveryRegion);
                  setManualShippingOverride(null);
                }}
                className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs"
              >
                <option value="auto">Auto-Detect from City / State / Pin</option>
                <option value="local_adiram">Adirampattinam Local (₹30 · Free ≥ ₹499)</option>
                <option value="tamil_nadu">Tamil Nadu Express (₹50 · Free ≥ ₹899)</option>
                <option value="interstate">Pan-India Courier (₹70 · Free ≥ ₹999)</option>
                <option value="pickup">Studio Direct Pickup (Free ₹0)</option>
              </select>
              <p className="text-[10px] text-[#78716c] flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#c5a059]" />
                <span>{autoShipping.ruleName}</span>
              </p>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block font-semibold text-[#1c1917]">Shipping Charge (₹):</label>
                {manualShippingOverride !== null && (
                  <button
                    type="button"
                    onClick={() => setManualShippingOverride(null)}
                    className="text-[10px] text-[#7a1c3b] underline cursor-pointer"
                  >
                    Reset Auto
                  </button>
                )}
              </div>
              <input
                type="number"
                min={0}
                value={effectiveShippingFee}
                onChange={(e) => setManualShippingOverride(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs tabular-nums font-semibold"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#1c1917]">Discount (₹):</label>
              <input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs tabular-nums"
              />
            </div>
          </div>

          {/* Payment Method, Payment Status, Order Status & Promise Date */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="block font-semibold text-[#1c1917]">Payment Method:</label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as AdminOrder['paymentMethod'])
                }
                className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs"
              >
                <option value="gpay_direct">GPay / UPI Direct</option>
                <option value="whatsapp">WhatsApp Pay</option>
                <option value="cash">Cash</option>
                <option value="razorpay">Razorpay Online</option>
                <option value="cod">Cash on Delivery</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#1c1917]">Payment Status:</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as OrderPaymentStatus)}
                className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs"
              >
                <option value="Fully Paid">Fully Paid</option>
                <option value="Advance Paid">Advance Paid</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Cash on Delivery">Cash on Delivery</option>
                <option value="Expo Cash / UPI">Expo Cash / UPI</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#1c1917]">Order Status:</label>
              <select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs"
              >
                <option value="Pending WhatsApp Confirmation">Pending WhatsApp</option>
                <option value="Received">Received</option>
                <option value="Crafting">Crafting</option>
                <option value="Packed & Sealed">Packed &amp; Sealed</option>
                <option value="Dispatched">Dispatched</option>
                <option value="Delivered">Delivered</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[#1c1917]">Promise Date:</label>
              <input
                type="date"
                value={promiseDate}
                onChange={(e) => setPromiseDate(e.target.value)}
                className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs"
              />
            </div>
          </div>

          {/* Notes + Skip Slip Option */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-[#1c1917]">Notes:</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Order notes / custom instructions (include 'received' if customer already received to skip dispatch slip)"
              className="w-full px-3 py-2 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-xs"
            />
            <label className="flex items-center gap-2 text-xs text-[#7a1c3b] font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={notes.toLowerCase().includes('received')}
                onChange={(e) => {
                  const cleaned = notes
                    .replace(/(^|\s*[·,|]\s*)noted on received\b/gi, '')
                    .replace(/\breceived\b/gi, '')
                    .replace(/\s{2,}/g, ' ')
                    .trim();
                  if (e.target.checked) {
                    setNotes(cleaned ? `${cleaned} · Noted on Received` : 'Noted on Received');
                  } else {
                    setNotes(cleaned);
                  }
                }}
                className="rounded border-[#EFE8E1] accent-[#7a1c3b]"
              />
              <span>Noted on Received (Do not create dispatch slip)</span>
            </label>
          </div>

          {/* Calculated Totals & Profit Banner */}
          <div className="p-3.5 bg-[#fbf3e4]/70 border border-[#c5a059]/35 rounded-xl flex flex-wrap justify-between items-center gap-2 text-xs">
            <div className="space-y-0.5 text-[#57534E]">
              <div>
                Actual Cost: <strong className="text-[#1c1917] font-mono">₹{actualCostTotal}</strong> ·
                Selling: <strong className="text-[#1c1917] font-mono">₹{sellingSubtotal}</strong> ·
                Shipping: <strong className="text-[#1c1917] font-mono">₹{effectiveShippingFee}</strong>
                {discount > 0 ? ` · Disc: -₹${discount}` : ''}
              </div>
              <div>
                Estimated Order Profit:{' '}
                <strong className={estimatedProfit >= 0 ? 'text-emerald-700 font-mono' : 'text-rose-700 font-mono'}>
                  ₹{estimatedProfit}
                </strong>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] uppercase tracking-wider text-[#78716c] block font-semibold">
                Total Amount
              </span>
              <span className="font-display text-xl font-bold text-[#7a1c3b] tabular-nums">
                ₹{grandTotal.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Bottom Action Buttons: Cancel | Save & Add Another Order | Save Order */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#f5f5f4]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2.5 rounded-xl border border-[#EFE8E1] bg-white hover:bg-[#faf7f2] text-xs font-semibold text-[#44403c] transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => void submitOrder(true)}
              disabled={isSaving}
              className="px-4 py-2.5 rounded-xl border border-[#7a1c3b] bg-[#faf7f2] hover:bg-[#f5ece1] text-[#7a1c3b] text-xs font-bold transition cursor-pointer"
            >
              Save &amp; Add Another Order
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl bg-[#7a1c3b] hover:bg-[#5a1230] disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              {isSaving ? 'Saving...' : 'Save Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
