import {
  Product,
  Category,
  Realm,
  Subcategory,
  BouquetSize,
  Decoration,
  CustomizationType,
  CustomizationOption,
  InventoryTransaction,
  OrderStatusHistory,
  ShippingRule,
  Expense,
  AiConversation,
  AiMessage,
} from '../types';
import { WrappingSheet, BouquetItem } from '../types/bouquet';
import { AssistantConfig, AssistantOrderSummary } from '../types/assistant';
import { DEFAULT_ASSISTANT_CONFIG, mergeAssistantConfig } from './assistantDefaults';
import { decryptApiResponse } from './networkCrypto';
import { supabase } from './supabase';
import {
  type OrderChannel,
  type OrderStatus,
  type OrderPaymentStatus,
  type AdminOrderItem,
  type AdminOrder,
  type Coupon,
  type CustomRequest,
  type CustomerUser,
  type SiteSettings,
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_WRAPPING_SHEETS,
  INITIAL_BOUQUET_ITEMS,
  INITIAL_SUBCATEGORIES,
  INITIAL_BOUQUET_SIZES,
  INITIAL_DECORATIONS,
  INITIAL_SHIPPING_RULES,
  INITIAL_EXPENSES,
  INITIAL_INVENTORY_TRANSACTIONS,
  INITIAL_CUSTOMIZATION_TYPES,
  INITIAL_CUSTOMIZATION_OPTIONS,
  INITIAL_SETTINGS,
  type StockConditionStatus,
  type StockConditionLabel,
  getAvailableStock,
  isProductOutOfStock,
  getStockCondition,
} from './storeTypes';

export type {
  OrderChannel,
  OrderStatus,
  OrderPaymentStatus,
  AdminOrderItem,
  AdminOrder,
  Coupon,
  CustomRequest,
  CustomerUser,
  SiteSettings,
  StockConditionStatus,
  StockConditionLabel,
};

export {
  INITIAL_SUBCATEGORIES,
  INITIAL_BOUQUET_SIZES,
  INITIAL_DECORATIONS,
  INITIAL_SHIPPING_RULES,
  INITIAL_EXPENSES,
  INITIAL_INVENTORY_TRANSACTIONS,
  INITIAL_CUSTOMIZATION_TYPES,
  INITIAL_CUSTOMIZATION_OPTIONS,
  getAvailableStock,
  isProductOutOfStock,
  getStockCondition,
};

let localProducts: Product[] = [...INITIAL_PRODUCTS];
let localCategories: Category[] = [...INITIAL_CATEGORIES];
let localOrders: AdminOrder[] = [];
let localCoupons: Coupon[] = [];
let localRequests: CustomRequest[] = [];
let localWrappingSheets: WrappingSheet[] = [...INITIAL_WRAPPING_SHEETS];
let localBouquetItems: BouquetItem[] = [...INITIAL_BOUQUET_ITEMS];
let localSubcategories: Subcategory[] = [...INITIAL_SUBCATEGORIES];
let localBouquetSizes: BouquetSize[] = [...INITIAL_BOUQUET_SIZES];
let localDecorations: Decoration[] = [...INITIAL_DECORATIONS];
let localShippingRules: ShippingRule[] = [...INITIAL_SHIPPING_RULES];
let localExpenses: Expense[] = [];
let localInventoryTx: InventoryTransaction[] = [];
let localCustomizationTypes: CustomizationType[] = [...INITIAL_CUSTOMIZATION_TYPES];
let localCustomizationOptions: CustomizationOption[] = [...INITIAL_CUSTOMIZATION_OPTIONS];
let localStatusHistory: OrderStatusHistory[] = [];
const localAiConversations: AiConversation[] = [];
const localAiMessages: AiMessage[] = [];
let localSettings: SiteSettings = { ...INITIAL_SETTINGS };
let localUsers: CustomerUser[] = [];
let localAssistantSummaries: AssistantOrderSummary[] = [];
let localRazorpayStatus: {
  keyId: string;
  mode: 'test' | 'live';
  hasKeyId: boolean;
  hasSecret: boolean;
  ready: boolean;
} | null = null;

function persistLocalCache() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('givento_db_products_v4', JSON.stringify(localProducts));
    localStorage.setItem('givento_db_categories', JSON.stringify(localCategories));
    localStorage.setItem('givento_db_orders', JSON.stringify(localOrders));
    localStorage.setItem('givento_db_coupons', JSON.stringify(localCoupons));
    localStorage.setItem('givento_db_requests', JSON.stringify(localRequests));
    localStorage.setItem('givento_db_sheets', JSON.stringify(localWrappingSheets));
    localStorage.setItem('givento_db_bitems', JSON.stringify(localBouquetItems));
    localStorage.setItem('givento_db_subcats', JSON.stringify(localSubcategories));
    localStorage.setItem('givento_db_sizes', JSON.stringify(localBouquetSizes));
    localStorage.setItem('givento_db_decs', JSON.stringify(localDecorations));
    localStorage.setItem('givento_db_ship', JSON.stringify(localShippingRules));
    localStorage.setItem('givento_db_exp', JSON.stringify(localExpenses));
    localStorage.setItem('givento_db_tx', JSON.stringify(localInventoryTx));
    localStorage.setItem('givento_db_cust_types', JSON.stringify(localCustomizationTypes));
    localStorage.setItem('givento_db_cust_opts', JSON.stringify(localCustomizationOptions));
    localStorage.setItem('givento_db_users', JSON.stringify(localUsers));
    localStorage.setItem('givento_db_settings', JSON.stringify(localSettings));
  } catch {
    // ignore storage quota errors
  }
}

const STORE_CHANNEL_NAME = 'givento_store_sync';
const STORE_SYNC_EVENT = 'givento:store-updated';
const STORE_SYNC_STORAGE_KEY = 'givento_store_sync_ts';

export type StoreUpdateScope = 'catalog' | 'orders' | 'users' | 'all';

export function notifyStoreUpdated(scope: StoreUpdateScope = 'all'): void {
  if (typeof window === 'undefined') return;
  const payload = { scope, ts: Date.now() };
  try {
    window.dispatchEvent(new CustomEvent(STORE_SYNC_EVENT, { detail: payload }));
  } catch {
    // ignore
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(STORE_CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // ignore
  }
  try {
    localStorage.setItem(STORE_SYNC_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function subscribeStoreUpdates(
  onUpdate: (scope: StoreUpdateScope) => void,
  options?: { pollMs?: number; minIntervalMs?: number }
): () => void {
  if (typeof window === 'undefined') return () => { };
  const minInterval = options?.minIntervalMs ?? 500;
  let lastRunAt = 0;

  const trigger = (scope: StoreUpdateScope = 'all', bypassThrottle = false) => {
    const now = Date.now();
    if (!bypassThrottle && now - lastRunAt < minInterval) return;
    lastRunAt = now;
    onUpdate(scope);
  };

  const handleCustom = (e: Event) => {
    const detail = (e as CustomEvent<{ scope?: StoreUpdateScope }>).detail;
    trigger(detail?.scope || 'all', true);
  };

  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORE_SYNC_STORAGE_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue) as { scope?: StoreUpdateScope };
        trigger(parsed.scope || 'all', true);
      } catch {
        trigger('all', true);
      }
    }
  };

  const handleFocus = () => trigger('all');
  const handleVisibility = () => {
    if (!document.hidden) trigger('all');
  };

  let bc: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(STORE_CHANNEL_NAME);
      bc.onmessage = (ev) => {
        const scope = (ev.data as { scope?: StoreUpdateScope } | undefined)?.scope || 'all';
        trigger(scope, true);
      };
    }
  } catch {
    // ignore
  }

  window.addEventListener(STORE_SYNC_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);
  window.addEventListener('focus', handleFocus);
  document.addEventListener('visibilitychange', handleVisibility);

  const pollTimer =
    options?.pollMs && options.pollMs > 0
      ? window.setInterval(() => {
        if (!document.hidden) trigger('all');
      }, options.pollMs)
      : null;

  return () => {
    window.removeEventListener(STORE_SYNC_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener('focus', handleFocus);
    document.removeEventListener('visibilitychange', handleVisibility);
    if (bc) {
      try {
        bc.close();
      } catch {
        // ignore
      }
    }
    if (pollTimer !== null) window.clearInterval(pollTimer);
  };
}

let inflightCatalogPromise: Promise<boolean> | null = null;
let inflightAdminPromise: Promise<boolean> | null = null;

async function fetchPublicCatalog(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (inflightCatalogPromise) return inflightCatalogPromise;

  inflightCatalogPromise = (async () => {
    try {
      const res = await fetch(`/api/store/catalog?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return false;
      const rawJson = await res.json();
      const data = await decryptApiResponse<Record<string, unknown>>(rawJson);
      if (Array.isArray(data.products)) localProducts = data.products as Product[];
      if (Array.isArray(data.categories)) localCategories = data.categories as Category[];
      if (Array.isArray(data.subcategories)) localSubcategories = data.subcategories as Subcategory[];
      if (Array.isArray(data.wrappingSheets)) localWrappingSheets = data.wrappingSheets as WrappingSheet[];
      if (Array.isArray(data.bouquetItems)) localBouquetItems = data.bouquetItems as BouquetItem[];
      if (Array.isArray(data.bouquetSizes)) localBouquetSizes = data.bouquetSizes as BouquetSize[];
      if (Array.isArray(data.decorations)) localDecorations = data.decorations as Decoration[];
      if (Array.isArray(data.shippingRules)) localShippingRules = data.shippingRules as ShippingRule[];
      if (Array.isArray(data.customizationTypes)) localCustomizationTypes = data.customizationTypes as CustomizationType[];
      if (Array.isArray(data.customizationOptions)) localCustomizationOptions = data.customizationOptions as CustomizationOption[];
      if (data.settings) localSettings = data.settings as SiteSettings;
      persistLocalCache();
      return true;
    } catch {
      return false;
    } finally {
      inflightCatalogPromise = null;
    }
  })();

  return inflightCatalogPromise;
}

async function fetchAdminDataset(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (inflightAdminPromise) return inflightAdminPromise;

  inflightAdminPromise = (async () => {
    try {
      const res = await fetch(`/api/store/admin?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return false;
      const data = await decryptApiResponse<Record<string, unknown>>(await res.json());
      if (Array.isArray(data.products)) localProducts = data.products as Product[];
      if (Array.isArray(data.categories)) localCategories = data.categories as Category[];
      if (Array.isArray(data.orders)) localOrders = data.orders as AdminOrder[];
      if (Array.isArray(data.coupons)) localCoupons = data.coupons as Coupon[];
      if (Array.isArray(data.requests)) localRequests = data.requests as CustomRequest[];
      if (Array.isArray(data.wrappingSheets)) localWrappingSheets = data.wrappingSheets as WrappingSheet[];
      if (Array.isArray(data.bouquetItems)) localBouquetItems = data.bouquetItems as BouquetItem[];
      if (Array.isArray(data.subcategories)) localSubcategories = data.subcategories as Subcategory[];
      if (Array.isArray(data.bouquetSizes)) localBouquetSizes = data.bouquetSizes as BouquetSize[];
      if (Array.isArray(data.decorations)) localDecorations = data.decorations as Decoration[];
      if (Array.isArray(data.shippingRules)) localShippingRules = data.shippingRules as ShippingRule[];
      if (Array.isArray(data.expenses)) localExpenses = data.expenses as Expense[];
      if (Array.isArray(data.inventoryTx)) localInventoryTx = data.inventoryTx as InventoryTransaction[];
      if (Array.isArray(data.statusHistory)) localStatusHistory = data.statusHistory as OrderStatusHistory[];
      if (Array.isArray(data.customizationTypes)) localCustomizationTypes = data.customizationTypes as CustomizationType[];
      if (Array.isArray(data.customizationOptions)) localCustomizationOptions = data.customizationOptions as CustomizationOption[];
      if (Array.isArray(data.users)) localUsers = data.users as CustomerUser[];
      if (Array.isArray(data.assistantSummaries)) localAssistantSummaries = data.assistantSummaries as AssistantOrderSummary[];
      if (data.razorpayStatus && typeof data.razorpayStatus === 'object') {
        localRazorpayStatus = data.razorpayStatus as typeof localRazorpayStatus;
      }
      if (data.settings) localSettings = data.settings as SiteSettings;
      persistLocalCache();
      return true;
    } catch {
      return false;
    } finally {
      inflightAdminPromise = null;
    }
  })();

  return inflightAdminPromise;
}

async function mutateAdminStore<T = unknown>(
  action: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; result?: T }> {
  if (typeof window === 'undefined') return { ok: false };
  const res = await fetch('/api/store/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload }),
  });
  if (res.status === 401) {
    throw new Error('Admin session expired. Please log in again at /admin/login.');
  }
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    result?: T;
    error?: string;
  };
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Failed to persist admin change (${action}).`);
  }
  notifyStoreUpdated('all');
  return { ok: true, result: data.result };
}

export const db = {
  // PRODUCTS
  async getProducts(): Promise<Product[]> {
    await fetchPublicCatalog();
    return localProducts;
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const list = await this.getProducts();
    return list.find((p) => p.slug === slug) || null;
  },

  async getProductById(id: string): Promise<Product | null> {
    const list = await this.getProducts();
    return list.find((p) => p.id === id) || null;
  },

  async addProduct(newProduct: Partial<Product>): Promise<Product> {
    const res = await mutateAdminStore<Product>('addProduct', newProduct as Record<string, unknown>);
    if (res.ok && res.result) {
      localProducts = [res.result, ...localProducts.filter((p) => p.id !== res.result!.id)];
      persistLocalCache();
      return res.result;
    }
    const id = newProduct.id || `prod-${Date.now()}`;
    const stock = typeof newProduct.stockQuantity === 'number' ? Math.max(0, newProduct.stockQuantity) : 15;
    const fallback: Product = {
      id,
      slug: (newProduct.name || 'new-craft').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: newProduct.name || 'Untitled Craft',
      categoryId: newProduct.categoryId || 'bouquets',
      categoryName: newProduct.categoryName || 'Bouquets',
      realmId: newProduct.categoryId || newProduct.realmId || 'bouquets',
      realmName: newProduct.categoryName || newProduct.realmName || 'Bouquets',
      priceType: newProduct.priceType || (newProduct.price != null ? 'fixed' : 'on_request'),
      price: newProduct.price ?? null,
      priceFrom: newProduct.priceFrom,
      shortDescription: newProduct.shortDescription || 'Handmade with care in Adirampattinam.',
      description: newProduct.description || 'Crafted with premium materials by Givento artisans.',
      images: newProduct.images?.length ? newProduct.images : ['/images/sunflower-bouquet.svg'],
      inStock: stock > 0,
      stockQuantity: stock,
      featured: newProduct.featured ?? true,
    };
    localProducts = [fallback, ...localProducts];
    persistLocalCache();
    return fallback;
  },

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
    const res = await mutateAdminStore<Product>('updateProduct', { id, updates });
    if (res.ok && res.result) {
      const idx = localProducts.findIndex((p) => p.id === id);
      if (idx >= 0) localProducts[idx] = res.result;
      persistLocalCache();
      return res.result;
    }
    const index = localProducts.findIndex((p) => p.id === id);
    if (index === -1) return null;
    localProducts[index] = { ...localProducts[index], ...updates };
    persistLocalCache();
    return localProducts[index];
  },

  async deleteProduct(id: string): Promise<boolean> {
    await mutateAdminStore('deleteProduct', { id });
    localProducts = localProducts.filter((p) => p.id !== id);
    persistLocalCache();
    return true;
  },

  // CATEGORIES & REALMS
  async getCategories(): Promise<Category[]> {
    await fetchPublicCatalog();
    return localCategories;
  },

  async getCategoryById(id: string): Promise<Category | null> {
    const cats = await this.getCategories();
    return cats.find((c) => c.id === id) || null;
  },

  async getCategoryBySlug(slug: string): Promise<Category | null> {
    const cats = await this.getCategories();
    return cats.find((c) => c.slug === slug) || null;
  },

  async addCategory(newCategory: Partial<Category>): Promise<Category> {
    const res = await mutateAdminStore<Category>('addCategory', newCategory as Record<string, unknown>);
    if (res.ok && res.result) {
      localCategories.push(res.result);
      persistLocalCache();
      return res.result;
    }
    const id = newCategory.id || (newCategory.name || 'cat').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const cat: Category = {
      id,
      slug: newCategory.slug || id,
      name: newCategory.name || 'New Category',
      description: newCategory.description || '',
      icon: newCategory.icon || '🎀',
      sortOrder: newCategory.sortOrder || localCategories.length + 1,
      isActive: newCategory.isActive !== false,
      groupKey: newCategory.groupKey || id,
      plainName: newCategory.name || 'New Category',
      fantasyName: newCategory.name || 'New Category',
    };
    localCategories.push(cat);
    persistLocalCache();
    return cat;
  },

  async updateCategory(id: string, updates: Partial<Category>): Promise<Category | null> {
    const res = await mutateAdminStore<Category>('updateCategory', { id, updates });
    if (res.ok && res.result) {
      const idx = localCategories.findIndex((c) => c.id === id);
      if (idx >= 0) localCategories[idx] = res.result;
      persistLocalCache();
      return res.result;
    }
    const idx = localCategories.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    localCategories[idx] = { ...localCategories[idx], ...updates };
    persistLocalCache();
    return localCategories[idx];
  },

  async deleteCategory(id: string): Promise<boolean> {
    await mutateAdminStore('deleteCategory', { id });
    localCategories = localCategories.filter((c) => c.id !== id);
    persistLocalCache();
    return true;
  },

  async getRealms(): Promise<Realm[]> {
    return this.getCategories();
  },

  async updateRealm(id: string, updates: Partial<Realm>): Promise<Realm | null> {
    return this.updateCategory(id, updates);
  },

  // ORDERS
  async getOrders(): Promise<AdminOrder[]> {
    await fetchAdminDataset();
    return localOrders;
  },

  async getOrderById(orderId: string, verifyPhone?: string): Promise<AdminOrder | null> {
    if (!orderId) return null;
    const clean = orderId.trim().toUpperCase().replace(/^#/, '');

    if (typeof window !== 'undefined') {
      try {
        const headers: Record<string, string> = {};
        if (supabase) {
          const { data: sessionData } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
          if (sessionData?.session?.access_token) {
            headers.Authorization = `Bearer ${sessionData.session.access_token}`;
          }
        }
        const params = new URLSearchParams({ id: clean });
        if (verifyPhone && verifyPhone.trim()) {
          params.set('phone', verifyPhone.trim());
        }
        const res = await fetch(`/api/store/orders?${params.toString()}`, {
          cache: 'no-store',
          headers,
        });
        if (res.ok) {
          const data = await decryptApiResponse<{ order?: AdminOrder | null }>(await res.json());
          if (data.order) return data.order;
        }
      } catch {
        // fallback to local cache
      }
    }

    const found = localOrders.find((o) => {
      const oid = o.id.toUpperCase();
      return (
        oid === clean ||
        oid === `GVN-${clean}` ||
        oid.replace(/^GVN-/, '') === clean.replace(/^GVN-/, '')
      );
    });
    if (found) return found;

    if (typeof window !== 'undefined') {
      try {
        const userOrders = localStorage.getItem('givento_user_orders');
        if (userOrders) {
          const parsedList: AdminOrder[] = JSON.parse(userOrders);
          if (Array.isArray(parsedList)) {
            const uFound = parsedList.find((o) => {
              const oid = o.id.toUpperCase();
              return (
                oid === clean ||
                oid === `GVN-${clean}` ||
                oid.replace(/^GVN-/, '') === clean.replace(/^GVN-/, '')
              );
            });
            if (uFound) return uFound;
          }
        }
      } catch {
        // ignore
      }
    }

    return null;
  },

  async getUserOrders(email?: string, phone?: string): Promise<AdminOrder[]> {
    let serverOrders: AdminOrder[] = [];
    if (typeof window !== 'undefined' && (email || phone)) {
      try {
        const headers: Record<string, string> = {};
        if (supabase) {
          const { data: sessionData } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
          if (sessionData?.session?.access_token) {
            headers.Authorization = `Bearer ${sessionData.session.access_token}`;
          }
        }
        if (headers.Authorization) {
          const params = new URLSearchParams();
          if (email) params.set('email', email);
          if (phone) params.set('phone', phone);
          const res = await fetch(`/api/store/orders?${params.toString()}`, {
            cache: 'no-store',
            headers,
          });
          if (res.ok) {
            const data = await decryptApiResponse<{ orders?: AdminOrder[] }>(await res.json());
            if (Array.isArray(data.orders)) serverOrders = data.orders;
          }
        }
      } catch {
        // ignore
      }
    }

    let localUserOrders: AdminOrder[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('givento_user_orders');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) localUserOrders = parsed;
        }
        const lastPlaced = localStorage.getItem('givento_last_placed_order');
        if (lastPlaced) {
          const parsed: AdminOrder = JSON.parse(lastPlaced);
          if (parsed && parsed.id && !localUserOrders.some((o) => o.id === parsed.id)) {
            localUserOrders.unshift(parsed);
          }
        }
      } catch {
        // ignore
      }
    }

    const mergedById = new Map<string, AdminOrder>();
    for (const uo of localUserOrders) {
      mergedById.set(uo.id, uo);
    }
    for (const so of serverOrders) {
      const existing = mergedById.get(so.id);
      mergedById.set(so.id, existing ? { ...existing, ...so } : so);
    }

    if (typeof window !== 'undefined' && mergedById.size > 0) {
      await Promise.all(
        Array.from(mergedById.keys()).map(async (id) => {
          const fresh = await this.getOrderById(id);
          if (fresh) mergedById.set(id, fresh);
        })
      );
    }

    return Array.from(mergedById.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async createManualOrder(orderData: Partial<AdminOrder>): Promise<AdminOrder> {
    const res = await mutateAdminStore<AdminOrder>('createManualOrder', orderData as Record<string, unknown>);
    if (res.ok && res.result) {
      localOrders = [res.result, ...localOrders];
      persistLocalCache();
      return res.result;
    }
    return this.createOrder(orderData);
  },

  async updateOrder(id: string, updates: Partial<AdminOrder>): Promise<AdminOrder | null> {
    const res = await mutateAdminStore<AdminOrder>('updateOrder', { id, updates });
    if (res.ok && res.result) {
      const idx = localOrders.findIndex((o) => o.id === id);
      if (idx >= 0) localOrders[idx] = res.result;
      persistLocalCache();
      return res.result;
    }
    const idx = localOrders.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    localOrders[idx] = { ...localOrders[idx], ...updates };
    persistLocalCache();
    return localOrders[idx];
  },

  async createOrder(orderData: Partial<AdminOrder>): Promise<AdminOrder> {
    const id = orderData.id || `GVN-${Math.floor(100000 + Math.random() * 900000)}`;
    const newOrder: AdminOrder = {
      id,
      customerName: orderData.customerName || 'Customer',
      customerPhone: orderData.customerPhone || '',
      customerEmail: orderData.customerEmail,
      address: orderData.address || '',
      city: orderData.city || 'Adirampattinam',
      state: orderData.state || 'Tamil Nadu',
      pincode: orderData.pincode || '614701',
      status: orderData.status || 'Pending WhatsApp Confirmation',
      channel: orderData.channel || 'website',
      paymentMethod: orderData.paymentMethod || 'whatsapp',
      paymentStatus: orderData.paymentStatus || 'Pending',
      subtotal: orderData.subtotal || 0,
      discount: orderData.discount || 0,
      giftWrap: !!orderData.giftWrap,
      giftNote: orderData.giftNote,
      sendAsGift: !!orderData.sendAsGift,
      recipientName: orderData.recipientName,
      recipientPhone: orderData.recipientPhone,
      deliveryFee: orderData.deliveryFee || 0,
      deliveryRule: orderData.deliveryRule || 'Standard Delivery',
      total: orderData.total || orderData.subtotal || 0,
      items: orderData.items || [],
      trackingNumber: orderData.trackingNumber,
      trackingCourier: orderData.trackingCourier,
      trackingUrl: orderData.trackingUrl,
      promiseDate: orderData.promiseDate,
      adminNotes: orderData.adminNotes,
      createdAt: orderData.createdAt || new Date().toISOString(),
    };

    localOrders = [newOrder, ...localOrders];
    persistLocalCache();
    return newOrder;
  },

  async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    trackingCourier?: string,
    trackingNumber?: string,
    notes?: string,
    trackingUrl?: string
  ): Promise<AdminOrder | null> {
    const resolvedUrl =
      trackingUrl ||
      (trackingNumber && trackingCourier?.toLowerCase().includes('delhivery')
        ? `https://www.delhivery.com/track/package/${trackingNumber}`
        : undefined);
    return this.updateOrder(orderId, {
      status,
      ...(trackingCourier ? { trackingCourier } : {}),
      ...(trackingNumber ? { trackingNumber } : {}),
      ...(resolvedUrl ? { trackingUrl: resolvedUrl } : {}),
      ...(notes ? { adminNotes: notes } : {}),
    });
  },

  async updateOrderTracking(
    orderId: string,
    trackingCourier: string,
    trackingNumber: string,
    trackingUrl?: string
  ): Promise<AdminOrder | null> {
    return this.updateOrderStatus(orderId, 'Dispatched', trackingCourier, trackingNumber, undefined, trackingUrl);
  },

  // WhatsApp Builders
  generateStatusWhatsAppUrl(order: AdminOrder): string {
    const phone = order.customerPhone.replace(/\D/g, '');
    const cleanPhone = phone.startsWith('91') ? phone : `91${phone}`;

    let statusMsg = '';
    switch (order.status) {
      case 'Pending WhatsApp Confirmation':
        statusMsg = `We received your order *#${order.id}* from Givento.in!\nBill Total: ₹${order.total}\n\nPlease reply with "CONFIRM" so our artisan can verify your personalisation and start crafting! 🌸`;
        break;
      case 'Received':
        statusMsg = `Great news! Your handcrafted order *#${order.id}* is confirmed! ✨ Our studio artisan has reviewed your personalisation specifications and queued it on our workshop schedule.`;
        break;
      case 'Crafting':
      case 'Making':
        statusMsg = `Your parcel *#${order.id}* is currently on our workshop desk being handcrafted! 🎨 Each detail is being shaped with care and love.`;
        break;
      case 'Packed & Sealed':
      case 'Packed':
        statusMsg = `Your parcel *#${order.id}* is freshly wrapped in boutique floral tissue, tied with satin ribbon, and sealed! 🎀 Ready for courier handover.`;
        break;
      case 'Dispatched':
      case 'Shipped':
        statusMsg = `Your order *#${order.id}* has been dispatched! 🚚\n\nCourier: *${order.trackingCourier || 'Delhivery Express'}*\nTracking Number: *${order.trackingNumber || 'Assigned shortly'}*${order.trackingUrl ? `\nLive Tracking Link: ${order.trackingUrl}` : ''}\n\nExpected arrival in 2–4 business days.`;
        break;
      case 'Delivered':
        statusMsg = `Your Givento parcel *#${order.id}* has been delivered! 🌸 We hope you love opening it as much as we loved crafting it for you. If you share photos on Instagram, tag us *@givento.in*! ♥`;
        break;
      case 'Cancelled':
        statusMsg = `Your order *#${order.id}* has been marked as cancelled. If you need any assistance or would like to make changes, please let us know! 💌`;
        break;
      default:
        statusMsg = `Regarding your order *#${order.id}* on Givento.in: Current status is *${order.status}*.`;
        break;
    }

    const fullMessage = `Hello ${order.customerName}! 🌸\nUpdate from Givento.in:\n\n${statusMsg}\n\nThank you for supporting our handmade craft studio! ✨`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(fullMessage)}`;
  },

  generateReceiptWhatsAppUrl(order: AdminOrder): string {
    const phone = order.customerPhone.replace(/\D/g, '');
    const cleanPhone = phone.startsWith('91') ? phone : `91${phone}`;

    const itemsSummary = order.items
      .map((it, idx) => {
        const itemVariants =
          it.variants && Object.keys(it.variants).length > 0
            ? ` (${Object.entries(it.variants)
              .map(([k, v]) => `${k}: ${v}`)
              .join(', ')})`
            : '';
        return `${idx + 1}. *${it.productName}*${itemVariants} × ${it.quantity} — ₹${it.price * it.quantity}`;
      })
      .join('\n');

    const receiptMessage =
      `🌸 *GIVENTO STUDIO — OFFICIAL ORDER RECEIPT* 🌸\n\n` +
      `Order ID: *#${order.id}*\n` +
      `Date: ${new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })}\n` +
      `Customer Name: *${order.customerName}*\n` +
      `Contact Phone: +91 ${order.customerPhone}\n\n` +
      `📦 *Items Ordered:*\n${itemsSummary}\n\n` +
      `Subtotal: ₹${order.subtotal}\n` +
      (order.deliveryFee > 0 ? `Delivery Fee: ₹${order.deliveryFee}\n` : `Delivery: FREE\n`) +
      (order.discount && order.discount > 0 ? `Discount: -₹${order.discount}\n` : '') +
      `*Grand Total: ₹${order.total}*\n` +
      `Payment Status: *${order.paymentStatus || 'Pending'}*\n` +
      `Order Status: *${order.status}*\n\n` +
      `📍 *Delivery Address:*\n${order.address}, ${order.city} - ${order.pincode}\n` +
      (order.giftNote ? `💌 Gift Card Note: "${order.giftNote}"\n` : '') +
      (order.trackingNumber
        ? `\n🚚 *Tracking:* ${order.trackingCourier || 'Courier'} (${order.trackingNumber})\n${order.trackingUrl ? `Link: ${order.trackingUrl}\n` : ''
        }`
        : '') +
      `\nThank you for choosing Givento Handcrafted Studio! ✨\nIf you have any questions, feel free to reply right here. 🎀`;

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(receiptMessage)}`;
  },

  generateCancellationWhatsAppUrl(order: AdminOrder, reason?: string): string {
    const phone = order.customerPhone.replace(/\D/g, '');
    const cleanPhone = phone.startsWith('91') ? phone : `91${phone}`;

    const cancelMessage =
      `Hello ${order.customerName}! 🌸\n\n` +
      `Important update regarding your Givento order *#${order.id}*:\n\n` +
      `❌ Your order has been *CANCELLED* by our studio.\n` +
      (reason ? `Reason: ${reason}\n` : '') +
      `Order Amount: ₹${order.total}\n\n` +
      `If this cancellation was done by mistake, or if you would like to make changes, update personalisation, or place a new order, please reply directly to this WhatsApp chat and our studio artisan will assist you immediately! 💌\n\n` +
      `Warm regards,\nGivento Studio · Adirampattinam`;

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(cancelMessage)}`;
  },

  generateOrderConfirmationWhatsAppUrl(order: AdminOrder): string {
    const phone = order.customerPhone.replace(/\D/g, '');
    const cleanPhone = phone.startsWith('91') ? phone : `91${phone}`;

    const itemsSummary = order.items
      .map((it, idx) => {
        const itemVariants =
          it.variants && Object.keys(it.variants).length > 0
            ? ` (${Object.entries(it.variants)
              .map(([k, v]) => `${k}: ${v}`)
              .join(', ')})`
            : '';
        return `${idx + 1}. *${it.productName}*${itemVariants} × ${it.quantity} — ₹${it.price * it.quantity}`;
      })
      .join('\n');

    const confirmMessage =
      `Hello ${order.customerName}! 🌸\n\n` +
      `Great news from *Givento Studio*! Your order *#${order.id}* has been officially *CONFIRMED* by our artisan! ✨\n\n` +
      `📦 *Order Details & Bill:*\n${itemsSummary}\n\n` +
      `Subtotal: ₹${order.subtotal}\n` +
      (order.deliveryFee > 0 ? `Delivery Fee: ₹${order.deliveryFee}\n` : `Delivery: FREE\n`) +
      (order.discount && order.discount > 0 ? `Discount: -₹${order.discount}\n` : '') +
      `*Grand Total: ₹${order.total}*\n` +
      `Payment Status: *${order.paymentStatus || 'Pending'}*\n\n` +
      `📍 *Delivery Destination:*\n${order.address}, ${order.city} - ${order.pincode}\n` +
      (order.giftNote ? `💌 Gift Card Note: "${order.giftNote}"\n` : '') +
      `\nOur studio artisans have queued your order on our crafting workbench. We will send you courier tracking updates as soon as it is dispatched! 🎀\n\n` +
      `Thank you for supporting our handmade studio! 🌸`;

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(confirmMessage)}`;
  },

  // COUPONS
  async validateCoupon(
    code: string,
    subtotal: number
  ): Promise<{
    valid: boolean;
    error?: string;
    coupon?: {
      code: string;
      discountType: 'percentage' | 'flat';
      discountValue: number;
      minOrder: number;
      discount: number;
      label: string;
    };
  }> {
    if (typeof window === 'undefined') return { valid: false, error: 'Unavailable' };
    try {
      const res = await fetch('/api/coupon/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal }),
      });
      return await decryptApiResponse(await res.json());
    } catch {
      return { valid: false, error: 'Unable to validate coupon code. Please retry.' };
    }
  },

  async getCoupons(): Promise<Coupon[]> {
    return this.getAdminCoupons();
  },

  async getAdminCoupons(): Promise<Coupon[]> {
    await fetchAdminDataset();
    return localCoupons;
  },

  async addCoupon(coupon: Coupon): Promise<Coupon> {
    const res = await mutateAdminStore<Coupon>('addCoupon', coupon as unknown as Record<string, unknown>);
    if (res.ok && res.result) {
      localCoupons = [res.result, ...localCoupons.filter((c) => c.code !== res.result!.code)];
      persistLocalCache();
      return res.result;
    }
    localCoupons = [coupon, ...localCoupons.filter((c) => c.code !== coupon.code)];
    persistLocalCache();
    return coupon;
  },

  async deleteCoupon(code: string): Promise<boolean> {
    await mutateAdminStore('deleteCoupon', { code });
    localCoupons = localCoupons.filter((c) => c.code.toUpperCase() !== code.toUpperCase());
    persistLocalCache();
    return true;
  },

  async toggleCoupon(code: string): Promise<void> {
    await mutateAdminStore('toggleCoupon', { code });
    const c = localCoupons.find((x) => x.code.toUpperCase() === code.toUpperCase());
    if (c) {
      c.isActive = !c.isActive;
      persistLocalCache();
    }
  },

  // CUSTOM REQUESTS
  async getCustomRequests(): Promise<CustomRequest[]> {
    await fetchAdminDataset();
    return localRequests;
  },

  async updateRequestStatus(id: string, status: CustomRequest['status']): Promise<void> {
    await mutateAdminStore('updateRequestStatus', { id, status });
    const r = localRequests.find((x) => x.id === id);
    if (r) {
      r.status = status;
      persistLocalCache();
    }
  },

  // SETTINGS
  async getSettings(): Promise<SiteSettings> {
    await fetchPublicCatalog();
    return localSettings;
  },

  async updateSettings(settings: SiteSettings): Promise<void> {
    await mutateAdminStore('updateSettings', settings as unknown as Record<string, unknown>);
    localSettings = settings;
    persistLocalCache();
  },

  // SALES SUMMARY
  async getSalesSummary() {
    const totalOrders = localOrders.length;
    const totalRevenue = localOrders.reduce((sum, o) => sum + o.total, 0);
    const activeOrders = localOrders.filter((o) => o.status !== 'Delivered').length;

    const categoryCounts: Record<string, number> = {};
    localProducts.forEach((p) => {
      categoryCounts[p.realmName] = (categoryCounts[p.realmName] || 0) + 1;
    });

    return {
      totalOrders,
      totalRevenue,
      activeOrders,
      categoryCounts,
    };
  },

  // WRAPPING SHEETS
  async getWrappingSheets(): Promise<WrappingSheet[]> {
    await fetchPublicCatalog();
    return localWrappingSheets;
  },

  async createWrappingSheet(
    data: Partial<WrappingSheet> & { name: string; price: number; stock: number; baseColor?: string; trimColor?: string }
  ): Promise<WrappingSheet> {
    const sheet: WrappingSheet = {
      id: `sheet-${Date.now()}`,
      name: data.name,
      price: data.price,
      stock: data.stock,
      base: data.base || data.baseColor || '#2a1226',
      trim: data.trim || data.trimColor || '#f0b43c',
      dots: !!data.dots,
      active: data.active !== false,
      image: data.image || '/images/wrapping-sheet.svg',
    };
    const res = await mutateAdminStore<WrappingSheet>('createWrappingSheet', sheet as unknown as Record<string, unknown>);
    if (res.ok && res.result) {
      localWrappingSheets.unshift(res.result);
      persistLocalCache();
      return res.result;
    }
    localWrappingSheets.unshift(sheet);
    persistLocalCache();
    return sheet;
  },

  async updateWrappingSheet(id: string, updates: Partial<WrappingSheet>): Promise<void> {
    await mutateAdminStore('updateWrappingSheet', { id, updates });
    const s = localWrappingSheets.find((x) => x.id === id);
    if (s) {
      Object.assign(s, updates);
      persistLocalCache();
    }
  },

  async deleteWrappingSheet(id: string): Promise<void> {
    await mutateAdminStore('deleteWrappingSheet', { id });
    localWrappingSheets = localWrappingSheets.filter((x) => x.id !== id);
    persistLocalCache();
  },

  // BOUQUET ITEMS
  async getBouquetItems(): Promise<BouquetItem[]> {
    await fetchPublicCatalog();
    return localBouquetItems;
  },

  async updateBouquetItem(id: string, updates: Partial<BouquetItem>): Promise<void> {
    await mutateAdminStore('updateBouquetItem', { id, updates });
    const item = localBouquetItems.find((x) => x.id === id);
    if (item) {
      Object.assign(item, updates);
      persistLocalCache();
    }
  },

  async decrementBouquetStock(sheetId: string, items: { id: string; quantity: number }[]): Promise<void> {
    const sheet = localWrappingSheets.find((s) => s.id === sheetId);
    if (sheet) sheet.stock = Math.max(0, sheet.stock - 1);
    items.forEach((it) => {
      const bItem = localBouquetItems.find((b) => b.id === it.id);
      if (bItem) bItem.stock = Math.max(0, bItem.stock - it.quantity);
    });
    persistLocalCache();
  },

  async decrementProductStock(productId: string, quantity: number): Promise<boolean> {
    const p = localProducts.find((x) => x.id === productId || x.slug === productId);
    if (!p) return false;
    const current = getAvailableStock(p);
    const newStock = Math.max(0, current - quantity);
    p.stockQuantity = newStock;
    p.inStock = newStock > 0;
    persistLocalCache();
    return true;
  },

  // SUBCATEGORIES
  async getSubcategories(categoryId?: string): Promise<Subcategory[]> {
    await fetchPublicCatalog();
    if (categoryId) {
      return localSubcategories.filter((s) => s.categoryId === categoryId && s.isActive);
    }
    return localSubcategories;
  },

  async createSubcategory(data: Omit<Subcategory, 'id'>): Promise<Subcategory> {
    const res = await mutateAdminStore<Subcategory>('createSubcategory', data as unknown as Record<string, unknown>);
    if (res.ok && res.result) {
      localSubcategories.push(res.result);
      persistLocalCache();
      return res.result;
    }
    const sub: Subcategory = { id: `sub-${Date.now()}`, ...data };
    localSubcategories.push(sub);
    persistLocalCache();
    return sub;
  },

  async updateSubcategory(id: string, updates: Partial<Subcategory>): Promise<void> {
    await mutateAdminStore('updateSubcategory', { id, updates });
    const sub = localSubcategories.find((s) => s.id === id);
    if (sub) {
      Object.assign(sub, updates);
      persistLocalCache();
    }
  },

  async deleteSubcategory(id: string): Promise<void> {
    await mutateAdminStore('deleteSubcategory', { id });
    localSubcategories = localSubcategories.filter((s) => s.id !== id);
    persistLocalCache();
  },

  // BOUQUET SIZES
  async getBouquetSizes(): Promise<BouquetSize[]> {
    await fetchPublicCatalog();
    return localBouquetSizes.filter((b) => b.isActive);
  },

  async updateBouquetSize(id: string, updates: Partial<BouquetSize>): Promise<void> {
    await mutateAdminStore('updateBouquetSize', { id, updates });
    const b = localBouquetSizes.find((x) => x.id === id);
    if (b) {
      Object.assign(b, updates);
      persistLocalCache();
    }
  },

  // DECORATIONS
  async getDecorations(): Promise<Decoration[]> {
    await fetchPublicCatalog();
    return localDecorations.filter((d) => d.isActive);
  },

  async updateDecoration(id: string, updates: Partial<Decoration>): Promise<void> {
    await mutateAdminStore('updateDecoration', { id, updates });
    const d = localDecorations.find((x) => x.id === id);
    if (d) {
      Object.assign(d, updates);
      persistLocalCache();
    }
  },

  async addDecoration(dec: Omit<Decoration, 'id'>): Promise<Decoration> {
    const res = await mutateAdminStore<Decoration>('addDecoration', dec as unknown as Record<string, unknown>);
    if (res.ok && res.result) {
      localDecorations.push(res.result);
      persistLocalCache();
      return res.result;
    }
    const newDec: Decoration = { id: `dec-${Date.now()}`, ...dec };
    localDecorations.push(newDec);
    persistLocalCache();
    return newDec;
  },

  // INVENTORY TRANSACTIONS
  async getInventoryTransactions(): Promise<InventoryTransaction[]> {
    await fetchAdminDataset();
    return localInventoryTx.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async logInventoryTransaction(tx: Omit<InventoryTransaction, 'id' | 'createdAt'>): Promise<InventoryTransaction> {
    const res = await mutateAdminStore<InventoryTransaction>(
      'addInventoryTransaction',
      tx as unknown as Record<string, unknown>
    );
    if (res.ok && res.result) {
      localInventoryTx.unshift(res.result);
      persistLocalCache();
      return res.result;
    }
    const entry: InventoryTransaction = {
      id: `tx-${Date.now()}`,
      ...tx,
      createdAt: new Date().toISOString(),
    };
    localInventoryTx.unshift(entry);
    persistLocalCache();
    return entry;
  },

  async addInventoryTransaction(tx: Omit<InventoryTransaction, 'id' | 'createdAt'>): Promise<InventoryTransaction> {
    return this.logInventoryTransaction(tx);
  },

  async getOrderStatusHistory(orderId: string): Promise<OrderStatusHistory[]> {
    await fetchAdminDataset();
    return localStatusHistory
      .filter((h) => h.orderId === orderId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  // SHIPPING RULES
  async getShippingRules(): Promise<ShippingRule[]> {
    await fetchPublicCatalog();
    return localShippingRules.filter((r) => r.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async updateShippingRule(id: string, updates: Partial<ShippingRule>): Promise<void> {
    await mutateAdminStore('updateShippingRule', { id, updates });
    const r = localShippingRules.find((x) => x.id === id);
    if (r) {
      Object.assign(r, updates);
      persistLocalCache();
    }
  },

  // EXPENSES & PROFIT
  async getExpenses(): Promise<Expense[]> {
    await fetchAdminDataset();
    return localExpenses.sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime());
  },

  async createExpense(data: Omit<Expense, 'id' | 'createdAt'>): Promise<Expense> {
    const res = await mutateAdminStore<Expense>('createExpense', data as unknown as Record<string, unknown>);
    if (res.ok && res.result) {
      localExpenses.unshift(res.result);
      persistLocalCache();
      return res.result;
    }
    const exp: Expense = { id: `exp-${Date.now()}`, ...data, createdAt: new Date().toISOString() };
    localExpenses.unshift(exp);
    persistLocalCache();
    return exp;
  },

  async deleteExpense(id: string): Promise<void> {
    await mutateAdminStore('deleteExpense', { id });
    localExpenses = localExpenses.filter((e) => e.id !== id);
    persistLocalCache();
  },

  async getProfitSummary(filter?: {
    dateRange?: 'all' | 'today' | 'month' | 'quarter' | 'year' | 'custom';
    startDate?: string;
    endDate?: string;
  }) {
    const range = filter?.dateRange || 'all';
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentYear = todayStr.slice(0, 4);
    const currentYearMonth = todayStr.slice(0, 7);

    const isDateInRange = (dateStr?: string): boolean => {
      if (!dateStr) return true;
      const d = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
      if (range === 'today') return d === todayStr;
      if (range === 'month') return d.startsWith(currentYearMonth);
      if (range === 'year') return d.startsWith(currentYear);
      if (range === 'quarter') {
        const itemDate = new Date(d);
        const diffDays = (now.getTime() - itemDate.getTime()) / (1000 * 3600 * 24);
        return diffDays >= 0 && diffDays <= 90;
      }
      if (range === 'custom') {
        if (filter?.startDate && d < filter.startDate) return false;
        if (filter?.endDate && d > filter.endDate) return false;
        return true;
      }
      return true;
    };

    const validOrders = localOrders
      .filter((o) => o.status !== 'Cancelled')
      .filter((o) => isDateInRange(o.createdAt));

    const grossRevenue = validOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const totalDiscounts = validOrders.reduce((sum, o) => sum + (o.discount || 0), 0);
    const netSales = grossRevenue - totalDiscounts;

    const filteredExpenses = localExpenses.filter((e) => isDateInRange(e.expenseDate));
    const expensesByCategory: Record<string, number> = {};
    let loggedCogs = 0;
    let loggedOperating = 0;

    filteredExpenses.forEach((e) => {
      expensesByCategory[e.category] = (expensesByCategory[e.category] || 0) + (e.amount || 0);
      if (e.category === 'raw_materials' || e.category === 'packaging') {
        loggedCogs += e.amount || 0;
      } else {
        loggedOperating += e.amount || 0;
      }
    });

    let estimatedOrderCogsTotal = 0;
    const perOrderProfits = validOrders.map((o) => {
      const salePrice = o.total || 0;
      const deliveryFee = o.deliveryFee || 0;
      const subtotal = o.subtotal || Math.max(0, salePrice - deliveryFee);
      const materialsCost = Math.round(subtotal * 0.35);
      const packingCost = 25;
      const shippingCost = deliveryFee > 0 ? deliveryFee : o.channel === 'walkin_expo' ? 0 : 35;
      const commission = o.paymentMethod === 'razorpay' ? Math.round(salePrice * 0.02) : 0;
      const cogs = materialsCost + packingCost;
      estimatedOrderCogsTotal += cogs;
      const grossProfit = salePrice - cogs - shippingCost - commission;
      const grossMarginPercentage = salePrice > 0 ? Math.round((grossProfit / salePrice) * 100) : 0;

      return {
        orderId: o.id,
        date: o.createdAt ? o.createdAt.split('T')[0] : todayStr,
        customerName: o.customerName || 'Anonymous Customer',
        channel: o.channel || 'website',
        salePrice,
        deliveryFee,
        subtotal,
        materialsCost,
        packingCost,
        shippingCost,
        commission,
        cogs,
        grossProfit,
        grossMarginPercentage,
      };
    });

    const cogs = loggedCogs > 0 ? loggedCogs : estimatedOrderCogsTotal;
    const operatingExpenses = loggedOperating;
    const totalExpenses = cogs + operatingExpenses;
    const grossProfit = grossRevenue - cogs;
    const grossMarginPercentage = grossRevenue > 0 ? Math.round((grossProfit / grossRevenue) * 100) : 0;
    const netProfit = grossProfit - operatingExpenses;
    const profitMarginPercentage = grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 100) : 0;
    const totalOrders = validOrders.length;
    const averageOrderValue = totalOrders > 0 ? Math.round(grossRevenue / totalOrders) : 0;

    const revenueByChannel: Record<string, { revenue: number; orderCount: number; percentage: number }> = {
      website: { revenue: 0, orderCount: 0, percentage: 0 },
      whatsapp: { revenue: 0, orderCount: 0, percentage: 0 },
      instagram: { revenue: 0, orderCount: 0, percentage: 0 },
      walkin_expo: { revenue: 0, orderCount: 0, percentage: 0 },
    };

    validOrders.forEach((o) => {
      const ch = o.channel || 'whatsapp';
      if (!revenueByChannel[ch]) {
        revenueByChannel[ch] = { revenue: 0, orderCount: 0, percentage: 0 };
      }
      revenueByChannel[ch].revenue += o.total || 0;
      revenueByChannel[ch].orderCount += 1;
    });

    Object.keys(revenueByChannel).forEach((k) => {
      revenueByChannel[k].percentage =
        grossRevenue > 0 ? Math.round((revenueByChannel[k].revenue / grossRevenue) * 100) : 0;
    });

    const productStats: Record<string, { name: string; unitsSold: number; totalRevenue: number }> = {};
    validOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const key = it.productId || it.productName;
        if (!productStats[key]) {
          productStats[key] = { name: it.productName, unitsSold: 0, totalRevenue: 0 };
        }
        productStats[key].unitsSold += it.quantity || 1;
        productStats[key].totalRevenue += (it.price || 0) * (it.quantity || 1);
      });
    });

    const topProducts = Object.entries(productStats)
      .map(([productId, st]) => ({ productId, ...st }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 5);

    const sheetCounts: Record<string, number> = {};
    validOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const rawSheet = it.customizationDetails?.sheetName ?? it.variants?.sheet;
        const sName = typeof rawSheet === 'string' ? rawSheet : undefined;
        if (sName) sheetCounts[sName] = (sheetCounts[sName] || 0) + 1;
      });
    });
    const topSheets = Object.entries(sheetCounts)
      .map(([name, usesCount]) => ({ sheetId: name.toLowerCase().replace(/\s+/g, '-'), name, usesCount }))
      .sort((a, b) => b.usesCount - a.usesCount);

    const addonCounts: Record<string, number> = {};
    validOrders.forEach((o) => {
      if (o.giftWrap) {
        addonCounts['Gift Wrap & Handwritten Card'] = (addonCounts['Gift Wrap & Handwritten Card'] || 0) + 1;
      }
    });
    const topAddons = Object.entries(addonCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    return {
      grossRevenue,
      totalDiscounts,
      netSales,
      cogs,
      grossProfit,
      grossMarginPercentage,
      operatingExpenses,
      totalExpenses,
      netProfit,
      profitMargin: profitMarginPercentage,
      profitMarginPercentage,
      averageOrderValue,
      totalOrders,
      expensesByCategory,
      revenueByChannel,
      topProducts,
      topSheets,
      topAddons,
      perOrderProfits,
    };
  },

  // AI GIFT ASSISTANT SESSIONS
  async getAiConversations(): Promise<AiConversation[]> {
    return localAiConversations;
  },

  async createOrGetAiConversation(
    sessionId: string,
    customerName?: string,
    customerPhone?: string
  ): Promise<AiConversation> {
    let conv = localAiConversations.find((c) => c.sessionId === sessionId);
    if (!conv) {
      conv = {
        id: `ai-conv-${Date.now()}`,
        sessionId,
        customerName,
        customerPhone,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      localAiConversations.unshift(conv);
    }
    return conv;
  },

  async getAiMessages(conversationId: string): Promise<AiMessage[]> {
    return localAiMessages
      .filter((m) => m.conversationId === conversationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  },

  async saveAiMessage(
    conversationId: string,
    role: 'user' | 'assistant',
    content: string,
    productIds?: string[]
  ): Promise<AiMessage> {
    const msg: AiMessage = {
      id: `ai-msg-${Date.now()}`,
      conversationId,
      role,
      content,
      recommendedProductIds: productIds || [],
      createdAt: new Date().toISOString(),
    };
    localAiMessages.push(msg);
    return msg;
  },

  // CUSTOMIZATION ENGINE
  async getCustomizationTypes(): Promise<CustomizationType[]> {
    await fetchPublicCatalog();
    return localCustomizationTypes.filter((t) => t.isActive);
  },

  async getCustomizationOptions(typeId?: string): Promise<CustomizationOption[]> {
    await fetchPublicCatalog();
    return localCustomizationOptions.filter((o) => {
      if (!o.isActive) return false;
      if (typeId && o.typeId !== typeId) return false;
      return true;
    });
  },

  async addCustomizationOption(option: Partial<CustomizationOption>): Promise<CustomizationOption> {
    const res = await mutateAdminStore<CustomizationOption>(
      'addCustomizationOption',
      option as Record<string, unknown>
    );
    if (res.ok && res.result) {
      localCustomizationOptions.push(res.result);
      persistLocalCache();
      return res.result;
    }
    const newOption: CustomizationOption = {
      id: option.id || `opt-${Date.now()}`,
      typeId: option.typeId || 'resin',
      groupName: option.groupName || 'general',
      name: option.name || 'Untitled Option',
      priceModifier: option.priceModifier || 0,
      stock: option.stock ?? 50,
      isActive: option.isActive ?? true,
    };
    localCustomizationOptions.push(newOption);
    persistLocalCache();
    return newOption;
  },

  async updateCustomizationOption(
    id: string,
    updates: Partial<CustomizationOption>
  ): Promise<CustomizationOption | null> {
    const res = await mutateAdminStore<CustomizationOption>('updateCustomizationOption', { id, updates });
    if (res.ok && res.result) {
      const idx = localCustomizationOptions.findIndex((o) => o.id === id);
      if (idx >= 0) localCustomizationOptions[idx] = res.result;
      persistLocalCache();
      return res.result;
    }
    const idx = localCustomizationOptions.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    localCustomizationOptions[idx] = { ...localCustomizationOptions[idx], ...updates };
    persistLocalCache();
    return localCustomizationOptions[idx];
  },

  async deleteCustomizationOption(id: string): Promise<boolean> {
    await mutateAdminStore('deleteCustomizationOption', { id });
    localCustomizationOptions = localCustomizationOptions.filter((o) => o.id !== id);
    persistLocalCache();
    return true;
  },

  // CUSTOMER USERS
  async getCustomerUsers(): Promise<CustomerUser[]> {
    await fetchAdminDataset();
    return localUsers;
  },

  async upsertCustomerUser(input: {
    id: string;
    email: string;
    fullName?: string;
    phone?: string;
    role?: 'customer' | 'admin';
    cartCount?: number;
    wishlistCount?: number;
  }): Promise<CustomerUser | null> {
    if (typeof window === 'undefined') return null;
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (res.ok) {
        const data = (await res.json()) as { user?: CustomerUser | null };
        if (data.user) {
          const idx = localUsers.findIndex((u) => u.email.toLowerCase() === data.user!.email.toLowerCase());
          if (idx >= 0) localUsers[idx] = data.user;
          else localUsers.unshift(data.user);
          persistLocalCache();
          notifyStoreUpdated('users');
          return data.user;
        }
      }
    } catch {
      // ignore
    }
    return null;
  },

  // AI GIFT ASSISTANT CONFIG & ORDER SUMMARIES
  async getAssistantConfig(): Promise<AssistantConfig> {
    await fetchPublicCatalog();
    return mergeAssistantConfig(localSettings?.assistantConfig || DEFAULT_ASSISTANT_CONFIG);
  },

  async saveAssistantConfig(config: AssistantConfig): Promise<AssistantConfig> {
    const res = await mutateAdminStore<SiteSettings>(
      'updateAssistantConfig',
      config as unknown as Record<string, unknown>
    );
    if (res.result) {
      localSettings = res.result;
    } else {
      localSettings = { ...localSettings, assistantConfig: config };
    }
    persistLocalCache();
    return mergeAssistantConfig(localSettings.assistantConfig);
  },

  async getAssistantSummaries(): Promise<AssistantOrderSummary[]> {
    await fetchAdminDataset();
    return localAssistantSummaries;
  },

  async saveAssistantSummary(summary: AssistantOrderSummary): Promise<AssistantOrderSummary> {
    if (typeof window === 'undefined') return summary;
    const res = await fetch('/api/assistant/summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(summary),
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Failed to save customization summary.');
    }
    const data = (await res.json()) as { summary?: AssistantOrderSummary };
    const saved = data.summary || summary;
    localAssistantSummaries = [saved, ...localAssistantSummaries.filter((x) => x.id !== saved.id)];
    notifyStoreUpdated('orders');
    return saved;
  },

  async updateAssistantSummaryStatus(
    id: string,
    status: AssistantOrderSummary['status']
  ): Promise<AssistantOrderSummary | null> {
    const res = await mutateAdminStore<AssistantOrderSummary>('updateAssistantSummaryStatus', {
      id,
      status,
    });
    const idx = localAssistantSummaries.findIndex((s) => s.id === id);
    if (res.result && idx >= 0) {
      localAssistantSummaries[idx] = res.result;
    } else if (idx >= 0) {
      localAssistantSummaries[idx] = { ...localAssistantSummaries[idx], status };
    }
    return res.result || localAssistantSummaries[idx] || null;
  },

  async getRazorpayStatus() {
    if (!localRazorpayStatus) {
      await fetchAdminDataset();
    }
    return (
      localRazorpayStatus || {
        keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
        mode: (process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '').startsWith('rzp_live_')
          ? ('live' as const)
          : ('test' as const),
        hasKeyId: Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID),
        hasSecret: false,
        ready: false,
      }
    );
  },
};
