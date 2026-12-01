import { AdminOrder } from './storeTypes';
import { Expense, Product, ShippingRule } from '../types';

export interface OrderFinancialRow {
  orderNum: string;
  date: string;
  customerName: string;
  phone: string;
  altPhone: string;
  email: string;
  category: string;
  actualPrice: number;
  sellingPrice: number;
  discount: number;
  shipping: number;
  totalAmount: number;
  profit: number;
  payment: string;
  paymentStatus: string;
  paymentMethod: string;
  orderStatus: string;
  notes: string;
  channel: string;
  itemsCount: number;
  itemsSummary: string;
  customDetails: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  deliveryMethod: string;
  promiseDate: string;
  trackingNumber: string;
  courier: string;
}

export function buildProductLookupMaps(products: Product[]): {
  byId: Map<string, Product>;
  byName: Map<string, Product>;
} {
  const byId = new Map<string, Product>();
  const byName = new Map<string, Product>();
  products.forEach((p) => {
    if (p.id) byId.set(p.id, p);
    if (p.name) byName.set(p.name.trim().toLowerCase(), p);
  });
  return { byId, byName };
}

export function resolveProductForOrderItem(
  item: { productId?: string; productName: string },
  maps: { byId: Map<string, Product>; byName: Map<string, Product> }
): Product | undefined {
  if (item.productId && maps.byId.has(item.productId)) {
    return maps.byId.get(item.productId);
  }
  return maps.byName.get(item.productName.trim().toLowerCase());
}

export function formatOrderItemCustomString(item: AdminOrder['items'][number]): string {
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

export function computeOrderFinancialRow(
  o: AdminOrder,
  products: Product[] = [],
  existingMaps?: { byId: Map<string, Product>; byName: Map<string, Product> }
): OrderFinancialRow {
  const maps = existingMaps ?? buildProductLookupMaps(products);
  const categories = new Set<string>();
  let actualPrice = 0;
  let itemSellingSum = 0;
  let itemsCount = 0;

  const customParts: string[] = [];
  const itemSummaryParts: string[] = [];

  (o.items || []).forEach((it) => {
    const qty = Math.max(1, Number(it.quantity || 1));
    const matched = resolveProductForOrderItem(it, maps);

    const cat = it.category || matched?.categoryName || matched?.realmName || '';
    if (cat.trim()) categories.add(cat.trim());

    const unitActual =
      typeof it.actualPrice === 'number' && !Number.isNaN(it.actualPrice)
        ? it.actualPrice
        : Number(matched?.originalPrice ?? 0);
    const unitSelling = Number(it.price ?? matched?.price ?? matched?.priceFrom ?? 0);

    actualPrice += Math.round(unitActual * qty);
    itemSellingSum += Math.round(unitSelling * qty);
    itemsCount += qty;

    itemSummaryParts.push(`${it.productName} (x${qty} @ ₹${unitSelling})`);
    const customStr = formatOrderItemCustomString(it);
    if (customStr) {
      customParts.push(o.items.length > 1 ? `${it.productName} [${customStr}]` : customStr);
    }
  });

  const sellingPrice = itemSellingSum > 0 ? itemSellingSum : Number(o.subtotal ?? o.total ?? 0);
  const discount = Number(o.discount || 0);
  const shipping = Number(o.deliveryFee || 0);
  const totalAmount = Number(o.total ?? Math.max(0, sellingPrice - discount + shipping));
  const profit = o.status === 'Cancelled' ? 0 : Math.round(sellingPrice - discount - actualPrice);

  const notes = [
    o.giftNote ? `Gift: ${o.giftNote.trim()}` : '',
    o.adminNotes ? o.adminNotes.trim() : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const altPhone =
    o.recipientPhone && o.recipientPhone !== o.customerPhone ? o.recipientPhone : '';

  const phoneDisplay = altPhone ? `${o.customerPhone} / ${altPhone}` : o.customerPhone || '';

  return {
    orderNum: o.id || '',
    date: o.createdAt ? o.createdAt.split('T')[0] : '',
    customerName: o.customerName || '',
    phone: phoneDisplay,
    altPhone,
    email: o.customerEmail || '',
    category: Array.from(categories).join(', ') || 'General',
    actualPrice,
    sellingPrice,
    discount,
    shipping,
    totalAmount,
    profit,
    payment: `${o.paymentStatus || 'Pending'} (${o.paymentMethod || 'whatsapp'})`,
    paymentStatus: o.paymentStatus || 'Pending',
    paymentMethod: o.paymentMethod || 'whatsapp',
    orderStatus: o.status || '',
    notes,
    channel: o.channel || 'website',
    itemsCount,
    itemsSummary: itemSummaryParts.join('; '),
    customDetails: customParts.join('; '),
    address: o.address || '',
    city: o.city || '',
    state: o.state || '',
    pincode: o.pincode || '',
    deliveryMethod: o.deliveryRule || 'Standard Delivery',
    promiseDate: o.promiseDate || '',
    trackingNumber: o.trackingNumber || '',
    courier: o.trackingCourier || '',
  };
}

export interface DashboardSummaryTotals {
  totalRevenue: number;
  totalActualProductCost: number;
  totalSellingSubtotal: number;
  totalDiscounts: number;
  totalShippingCollected: number;
  totalExpense: number;
  totalProductProfit: number;
  netProfitAfterExpenses: number;
  totalOrders: number;
  uniqueCustomers: number;
  avgOrderValue: number;
}

export function computeDashboardTotals(
  orders: AdminOrder[],
  products: Product[],
  expenses: Expense[]
): DashboardSummaryTotals {
  const maps = buildProductLookupMaps(products);
  const nonCancelled = orders.filter((o) => o.status !== 'Cancelled');

  let totalRevenue = 0;
  let totalActualProductCost = 0;
  let totalSellingSubtotal = 0;
  let totalDiscounts = 0;
  let totalShippingCollected = 0;
  let totalProductProfit = 0;

  nonCancelled.forEach((o) => {
    const row = computeOrderFinancialRow(o, products, maps);
    totalRevenue += row.totalAmount;
    totalActualProductCost += row.actualPrice;
    totalSellingSubtotal += row.sellingPrice;
    totalDiscounts += row.discount;
    totalShippingCollected += row.shipping;
    totalProductProfit += row.profit;
  });

  const totalExpense = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const uniqueCustomers = new Set(orders.map((o) => o.customerPhone).filter(Boolean)).size;
  const avgOrderValue =
    nonCancelled.length > 0 ? Math.round(totalRevenue / nonCancelled.length) : 0;

  return {
    totalRevenue,
    totalActualProductCost,
    totalSellingSubtotal,
    totalDiscounts,
    totalShippingCollected,
    totalExpense,
    totalProductProfit,
    netProfitAfterExpenses: totalProductProfit - totalExpense,
    totalOrders: orders.length,
    uniqueCustomers,
    avgOrderValue,
  };
}

export type ManualDeliveryRegion = 'auto' | 'local_adiram' | 'tamil_nadu' | 'interstate' | 'pickup';

const DEFAULT_MANUAL_SHIPPING_RULES: ShippingRule[] = [
  {
    id: 'ship-adiram',
    region: 'local_adiram',
    name: 'Adirampattinam Local Delivery',
    baseCharge: 30,
    freeThreshold: 499,
    estimatedDays: 'Same day / Next day',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'ship-tn',
    region: 'tamil_nadu',
    name: 'Tamil Nadu Express',
    baseCharge: 50,
    freeThreshold: 899,
    estimatedDays: '1-2 business days',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'ship-interstate',
    region: 'interstate',
    name: 'All India Express Courier',
    baseCharge: 70,
    freeThreshold: 999,
    estimatedDays: '2-4 business days',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'ship-pickup',
    region: 'pickup',
    name: 'Direct Studio Pickup (Adirampattinam)',
    baseCharge: 0,
    freeThreshold: 0,
    estimatedDays: 'Ready on scheduled time',
    isActive: true,
    sortOrder: 4,
  },
];

export function calculateAutoShippingCharge(params: {
  subtotal: number;
  regionMode: ManualDeliveryRegion;
  channel: string;
  city: string;
  state: string;
  pincode: string;
  address: string;
  shippingRules: ShippingRule[];
}): { fee: number; ruleName: string; resolvedRegion: ShippingRule['region'] } {
  const rules =
    params.shippingRules && params.shippingRules.length > 0
      ? params.shippingRules.filter((r) => r.isActive)
      : DEFAULT_MANUAL_SHIPPING_RULES;

  let region: ShippingRule['region'];
  if (params.regionMode !== 'auto') {
    region = params.regionMode;
  } else if (params.channel === 'in_person' || params.channel === 'walkin_expo') {
    region = 'pickup';
  } else {
    const loc = `${params.address} ${params.city} ${params.state}`.toLowerCase();
    const pin = params.pincode.trim();
    if (loc.includes('pickup') || loc.includes('studio handover') || loc.includes('studio desk')) {
      region = 'pickup';
    } else if (loc.includes('adiram') || pin === '614701') {
      region = 'local_adiram';
    } else if (loc.includes('tamil nadu') || loc.includes('tamilnadu') || pin.startsWith('60') || pin.startsWith('61') || pin.startsWith('62') || pin.startsWith('63') || pin.startsWith('64')) {
      region = 'tamil_nadu';
    } else {
      region = 'interstate';
    }
  }

  const matched =
    rules.find((r) => r.region === region) ||
    DEFAULT_MANUAL_SHIPPING_RULES.find((r) => r.region === region) ||
    DEFAULT_MANUAL_SHIPPING_RULES[0];

  const isFree =
    region === 'pickup' ||
    matched.baseCharge === 0 ||
    (matched.freeThreshold > 0 && params.subtotal >= matched.freeThreshold);

  return {
    fee: isFree ? 0 : matched.baseCharge,
    ruleName: isFree && region !== 'pickup' ? `${matched.name} (Free ≥ ₹${matched.freeThreshold})` : matched.name,
    resolvedRegion: region,
  };
}
