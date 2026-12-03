import fs from 'fs';
import os from 'os';
import path from 'path';
import { supabaseServer, isSupabaseAdminConfigured } from './supabaseAdmin';
import {
  Product,
  Category,
  Subcategory,
  BouquetSize,
  Decoration,
  CustomizationType,
  CustomizationOption,
  InventoryTransaction,
  OrderStatusHistory,
  ShippingRule,
  Expense,
} from '../types';
import { WrappingSheet, BouquetItem } from '../types/bouquet';
import { AssistantConfig, AssistantOrderSummary } from '../types/assistant';
import { mergeAssistantConfig } from './assistantDefaults';
import { formatRazorpayAdminNotes, parseRazorpayAdminNotes } from './razorpayMetadata';
import {
  AdminOrder,
  Coupon,
  CustomRequest,
  CustomerUser,
  SiteSettings,
  StoreSnapshot,
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_ORDERS,
  INITIAL_COUPONS,
  INITIAL_REQUESTS,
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
  INITIAL_EXPOS,
  INITIAL_USERS,
  normalizeFestivalBanner,
  getAvailableStock,
  mapRowToProduct,
  mapProductToRow,
  mapRowToCategory,
  mapCategoryToRow,
  mapRowToCoupon,
  mapCouponToRow,
  mergeColourVariant,
} from './storeTypes';

const STORE_FILENAME = '.givento-store.json';

function resolveStoreFilePath(): string {
  const cwdPath = path.join(process.cwd(), STORE_FILENAME);
  try {
    if (fs.existsSync(cwdPath)) {
      fs.accessSync(cwdPath, fs.constants.R_OK | fs.constants.W_OK);
      return cwdPath;
    }
    fs.accessSync(process.cwd(), fs.constants.W_OK);
    return cwdPath;
  } catch {
    return path.join(os.tmpdir(), STORE_FILENAME);
  }
}

function createDefaultSnapshot(): StoreSnapshot {
  return {
    products: INITIAL_PRODUCTS.map((p) => ({
      ...p,
      stockQuantity: getAvailableStock(p),
      inStock: getAvailableStock(p) > 0 && p.inStock !== false,
    })),
    categories: [...INITIAL_CATEGORIES],
    orders: [...INITIAL_ORDERS],
    coupons: [...INITIAL_COUPONS],
    requests: [...INITIAL_REQUESTS],
    wrappingSheets: [...INITIAL_WRAPPING_SHEETS],
    bouquetItems: [...INITIAL_BOUQUET_ITEMS],
    subcategories: [...INITIAL_SUBCATEGORIES],
    bouquetSizes: [...INITIAL_BOUQUET_SIZES],
    decorations: [...INITIAL_DECORATIONS],
    shippingRules: [...INITIAL_SHIPPING_RULES],
    expenses: [...INITIAL_EXPENSES],
    inventoryTx: [...INITIAL_INVENTORY_TRANSACTIONS],
    statusHistory: [],
    customizationTypes: [...INITIAL_CUSTOMIZATION_TYPES],
    customizationOptions: [...INITIAL_CUSTOMIZATION_OPTIONS],
    settings: {
      festivalBanner: { ...INITIAL_SETTINGS.festivalBanner },
      deliveryFeeRules: { ...INITIAL_SETTINGS.deliveryFeeRules },
      builderSettings: { ...INITIAL_SETTINGS.builderSettings },
      expos: INITIAL_EXPOS.map((e) => ({ ...e })),
      websiteImages: {},
      assistantConfig: mergeAssistantConfig(INITIAL_SETTINGS.assistantConfig),
    },
    users: [...INITIAL_USERS],
    assistantSummaries: [],
  };
}

let cachedSnapshot: StoreSnapshot | null = null;
let cachedMtimeMs = 0;
let hydrationPromise: Promise<StoreSnapshot> | null = null;
let lastSupabaseRefreshAt = 0;
let lastSupabaseError: string | null = null;
const SUPABASE_REFRESH_TTL_MS = 1000;

async function runSupabaseSync(
  label: string,
  op: PromiseLike<{ error: { message: string; code?: string } | null }>
): Promise<boolean> {
  try {
    const { error } = await op;
    if (error) {
      lastSupabaseError = `${label}: ${error.message}`;
      console.warn(`[Supabase sync warning] ${lastSupabaseError}`);
      return false;
    }
    lastSupabaseError = null;
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    lastSupabaseError = `${label}: ${msg}`;
    console.warn(`[Supabase sync warning] ${lastSupabaseError}`);
    return false;
  }
}

function readSnapshotFromDisk(): StoreSnapshot | null {
  const filePath = resolveStoreFilePath();
  try {
    if (!fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    if (cachedSnapshot && stat.mtimeMs === cachedMtimeMs) {
      return cachedSnapshot;
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreSnapshot>;
    const defaults = createDefaultSnapshot();
    const merged: StoreSnapshot = {
      products: Array.isArray(parsed.products) && parsed.products.length > 0 ? parsed.products : defaults.products,
      categories: Array.isArray(parsed.categories) && parsed.categories.length > 0 ? parsed.categories : defaults.categories,
      orders: Array.isArray(parsed.orders) ? parsed.orders : defaults.orders,
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : defaults.coupons,
      requests: Array.isArray(parsed.requests) ? parsed.requests : defaults.requests,
      wrappingSheets: Array.isArray(parsed.wrappingSheets) && parsed.wrappingSheets.length > 0 ? parsed.wrappingSheets : defaults.wrappingSheets,
      bouquetItems: Array.isArray(parsed.bouquetItems) && parsed.bouquetItems.length > 0 ? parsed.bouquetItems : defaults.bouquetItems,
      subcategories: Array.isArray(parsed.subcategories) && parsed.subcategories.length > 0 ? parsed.subcategories : defaults.subcategories,
      bouquetSizes: Array.isArray(parsed.bouquetSizes) && parsed.bouquetSizes.length > 0 ? parsed.bouquetSizes : defaults.bouquetSizes,
      decorations: Array.isArray(parsed.decorations) && parsed.decorations.length > 0 ? parsed.decorations : defaults.decorations,
      shippingRules: Array.isArray(parsed.shippingRules) && parsed.shippingRules.length > 0 ? parsed.shippingRules : defaults.shippingRules,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : defaults.expenses,
      inventoryTx: Array.isArray(parsed.inventoryTx) ? parsed.inventoryTx : defaults.inventoryTx,
      statusHistory: Array.isArray(parsed.statusHistory) ? parsed.statusHistory : defaults.statusHistory,
      customizationTypes: Array.isArray(parsed.customizationTypes) && parsed.customizationTypes.length > 0 ? parsed.customizationTypes : defaults.customizationTypes,
      customizationOptions: Array.isArray(parsed.customizationOptions) && parsed.customizationOptions.length > 0 ? parsed.customizationOptions : defaults.customizationOptions,
      settings: parsed.settings
        ? {
            ...defaults.settings,
            ...parsed.settings,
            festivalBanner: normalizeFestivalBanner(parsed.settings.festivalBanner),
            expos: Array.isArray(parsed.settings.expos) ? parsed.settings.expos : defaults.settings.expos,
            assistantConfig: mergeAssistantConfig(parsed.settings.assistantConfig),
          }
        : defaults.settings,
      users: Array.isArray(parsed.users) ? parsed.users : defaults.users,
      assistantSummaries: Array.isArray(parsed.assistantSummaries) ? parsed.assistantSummaries : [],
    };
    cachedSnapshot = merged;
    cachedMtimeMs = stat.mtimeMs;
    return merged;
  } catch {
    return null;
  }
}

function writeSnapshotToDisk(snapshot: StoreSnapshot): void {
  cachedSnapshot = snapshot;
  const filePath = resolveStoreFilePath();
  try {
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
    cachedMtimeMs = fs.statSync(filePath).mtimeMs;
  } catch {
    try {
      fs.writeFileSync(filePath, JSON.stringify(snapshot, null, 2), 'utf8');
      cachedMtimeMs = fs.statSync(filePath).mtimeMs;
    } catch {
      // in-memory cache still remains updated
    }
  }
}

async function hydrateSnapshotFromSupabase(base: StoreSnapshot): Promise<StoreSnapshot> {
  if (!supabaseServer) return base;

  const snap: StoreSnapshot = {
    ...base,
    settings: {
      ...base.settings,
      festivalBanner: { ...base.settings.festivalBanner },
      deliveryFeeRules: { ...base.settings.deliveryFeeRules },
      builderSettings: { ...base.settings.builderSettings },
      websiteImages: base.settings.websiteImages ? { ...base.settings.websiteImages } : {},
      expos: Array.isArray(base.settings.expos)
        ? base.settings.expos.map((e) => ({ ...e }))
        : INITIAL_EXPOS.map((e) => ({ ...e })),
    },
  };

  try {
    const [
      prodRes,
      catRes,
      coupRes,
      sheetRes,
      userRes,
      subRes,
      sizeRes,
      decRes,
      shipRes,
      custTypeRes,
      custOptRes,
      expRes,
      invRes,
      orderRes,
      reqRes,
      settingsRes,
      histRes,
      summariesRes,
    ] = await Promise.all([
      supabaseServer.from('products').select('*').order('created_at', { ascending: false }),
      supabaseServer.from('categories').select('*').order('sort_order', { ascending: true }),
      supabaseServer.from('coupons').select('*'),
      supabaseServer.from('wrapping_sheets').select('*'),
      supabaseServer.from('customer_users').select('*').order('last_login_at', { ascending: false }),
      supabaseServer.from('subcategories').select('*').order('sort_order', { ascending: true }),
      supabaseServer.from('bouquet_sizes').select('*').order('sort_order', { ascending: true }),
      supabaseServer.from('decorations').select('*'),
      supabaseServer.from('shipping_rules').select('*').order('sort_order', { ascending: true }),
      supabaseServer.from('customization_types').select('*'),
      supabaseServer.from('customization_options').select('*'),
      supabaseServer.from('expenses').select('*').order('expense_date', { ascending: false }),
      supabaseServer.from('inventory_transactions').select('*').order('created_at', { ascending: false }),
      supabaseServer.from('orders').select('*').order('created_at', { ascending: false }),
      supabaseServer.from('custom_requests').select('*').order('created_at', { ascending: false }),
      supabaseServer.from('site_settings').select('*').eq('key', 'store_settings').maybeSingle(),
      supabaseServer.from('order_status_history').select('*').order('created_at', { ascending: false }),
      supabaseServer.from('site_settings').select('*').eq('key', 'assistant_summaries').maybeSingle(),
    ]);

    if (!prodRes.error && Array.isArray(prodRes.data) && prodRes.data.length > 0) {
      snap.products = prodRes.data.map((r) => mapRowToProduct(r as Record<string, unknown>));
    }
    if (!catRes.error && Array.isArray(catRes.data) && catRes.data.length > 0) {
      snap.categories = catRes.data.map((r) => mapRowToCategory(r as Record<string, unknown>));
    }
    if (!coupRes.error && Array.isArray(coupRes.data) && coupRes.data.length > 0) {
      snap.coupons = coupRes.data.map((r) => mapRowToCoupon(r as Record<string, unknown>));
    }
    if (!sheetRes.error && Array.isArray(sheetRes.data) && sheetRes.data.length > 0) {
      snap.wrappingSheets = sheetRes.data.map((d: Record<string, unknown>) => ({
        id: String(d.id),
        name: String(d.name),
        price: Number(d.price),
        stock: Number(d.stock),
        base: String(d.base_color),
        trim: String(d.trim_color),
        dots: !!d.has_dots,
        image: typeof d.image_url === 'string' ? d.image_url : undefined,
        active: !!d.is_active,
      }));
    }
    if (!userRes.error && Array.isArray(userRes.data) && userRes.data.length > 0) {
      snap.users = userRes.data.map((row: Record<string, unknown>) => ({
        id: String(row.id || ''),
        email: String(row.email || ''),
        fullName: String(row.full_name || 'Customer'),
        phone: row.phone ? String(row.phone) : undefined,
        role: row.role === 'admin' ? 'admin' : 'customer',
        lastLoginAt: String(row.last_login_at || row.created_at || new Date().toISOString()),
        createdAt: String(row.created_at || new Date().toISOString()),
      }));
    }
    if (!subRes.error && Array.isArray(subRes.data) && subRes.data.length > 0) {
      snap.subcategories = subRes.data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        categoryId: String(r.category_id || ''),
        name: String(r.name || ''),
        slug: String(r.slug || r.id),
        description: r.description ? String(r.description) : undefined,
        isActive: r.is_active !== false,
        sortOrder: Number(r.sort_order ?? 1),
      }));
    }
    if (!sizeRes.error && Array.isArray(sizeRes.data) && sizeRes.data.length > 0) {
      snap.bouquetSizes = sizeRes.data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        name: String(r.name || ''),
        maxPieces: Number(r.max_pieces ?? 12),
        baseCharge: Number(r.base_charge ?? 0),
        description: r.description ? String(r.description) : undefined,
        isActive: r.is_active !== false,
        sortOrder: Number(r.sort_order ?? 1),
      }));
    }
    if (!decRes.error && Array.isArray(decRes.data) && decRes.data.length > 0) {
      snap.decorations = decRes.data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        name: String(r.name || ''),
        price: Number(r.price ?? 0),
        stock: Number(r.stock ?? 0),
        imageUrl: r.image_url ? String(r.image_url) : undefined,
        description: r.description ? String(r.description) : undefined,
        isActive: r.is_active !== false,
      }));
    }
    if (!shipRes.error && Array.isArray(shipRes.data) && shipRes.data.length > 0) {
      snap.shippingRules = shipRes.data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        name: String(r.name || ''),
        region: String(r.region || 'interstate') as ShippingRule['region'],
        baseCharge: Number(r.base_charge ?? 0),
        freeThreshold: Number(r.free_threshold ?? 999),
        estimatedDays: String(r.estimated_days || '3-5 working days'),
        isActive: r.is_active !== false,
        sortOrder: Number(r.sort_order ?? 1),
      }));
    }
    if (!custTypeRes.error && Array.isArray(custTypeRes.data) && custTypeRes.data.length > 0) {
      snap.customizationTypes = custTypeRes.data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        code: String(r.code || r.id),
        name: String(r.name || ''),
        description: r.description ? String(r.description) : undefined,
        isActive: r.is_active !== false,
      }));
    }
    if (!custOptRes.error && Array.isArray(custOptRes.data) && custOptRes.data.length > 0) {
      snap.customizationOptions = custOptRes.data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        typeId: String(r.type_id || 'resin'),
        groupName: String(r.group_name || 'general'),
        name: String(r.name || ''),
        priceModifier: Number(r.price_modifier ?? 0),
        stock: Number(r.stock ?? 0),
        isActive: r.is_active !== false,
      }));
    }
    if (!expRes.error && Array.isArray(expRes.data) && expRes.data.length > 0) {
      snap.expenses = expRes.data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        title: String(r.title || ''),
        category: String(r.category || 'raw_materials') as Expense['category'],
        amount: Number(r.amount ?? 0),
        expenseDate: String(r.expense_date || ''),
        notes: r.notes ? String(r.notes) : undefined,
        createdAt: String(r.created_at || new Date().toISOString()),
      }));
    }
    if (!invRes.error && Array.isArray(invRes.data) && invRes.data.length > 0) {
      snap.inventoryTx = invRes.data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        itemType: String(r.item_type || 'product') as InventoryTransaction['itemType'],
        itemId: String(r.item_id || ''),
        itemName: String(r.item_name || ''),
        changeQuantity: Number(r.change_quantity ?? 0),
        reason: String(r.reason || 'manual_restock') as InventoryTransaction['reason'],
        referenceId: r.reference_id ? String(r.reference_id) : undefined,
        createdAt: String(r.created_at || new Date().toISOString()),
      }));
    }
    if (!orderRes.error && Array.isArray(orderRes.data) && orderRes.data.length > 0) {
      snap.orders = orderRes.data.map((r: Record<string, unknown>) => {
        const notesStr = r.admin_notes ? String(r.admin_notes) : undefined;
        const rzpMeta = parseRazorpayAdminNotes(notesStr);
        return {
          id: String(r.id),
          customerName: String(r.customer_name || 'Customer'),
          customerPhone: String(r.customer_phone || ''),
          customerEmail: r.customer_email ? String(r.customer_email) : undefined,
          address: String(r.address || ''),
          city: String(r.city || 'Adirampattinam'),
          state: String(r.state || 'Tamil Nadu'),
          pincode: String(r.pincode || '614701'),
          status: String(r.status || 'Pending WhatsApp Confirmation') as AdminOrder['status'],
          channel: r.channel ? (String(r.channel) as AdminOrder['channel']) : 'website',
          paymentMethod: String(r.payment_method || 'whatsapp') as AdminOrder['paymentMethod'],
          paymentStatus: String(r.payment_status || 'Pending') as AdminOrder['paymentStatus'],
          razorpayOrderId: r.razorpay_order_id ? String(r.razorpay_order_id) : rzpMeta.razorpayOrderId,
          razorpayPaymentId: r.razorpay_payment_id ? String(r.razorpay_payment_id) : rzpMeta.razorpayPaymentId,
          paymentMode: rzpMeta.paymentMode,
          razorpayMethod: rzpMeta.razorpayMethod,
          subtotal: Number(r.subtotal ?? 0),
          discount: r.discount != null ? Number(r.discount) : 0,
          giftWrap: !!r.gift_wrap,
          giftNote: r.gift_note ? String(r.gift_note) : undefined,
          sendAsGift: !!r.send_as_gift,
          recipientName: r.recipient_name ? String(r.recipient_name) : undefined,
          recipientPhone: r.recipient_phone ? String(r.recipient_phone) : undefined,
          deliveryFee: Number(r.delivery_fee ?? 0),
          deliveryRule: r.delivery_rule ? String(r.delivery_rule) : undefined,
          total: Number(r.total ?? r.subtotal ?? 0),
          items: Array.isArray(r.items) ? (r.items as AdminOrder['items']) : [],
          trackingNumber: r.tracking_number ? String(r.tracking_number) : undefined,
          trackingCourier: r.tracking_courier ? String(r.tracking_courier) : undefined,
          trackingUrl: r.tracking_url ? String(r.tracking_url) : undefined,
          promiseDate: r.promise_date ? String(r.promise_date) : undefined,
          adminNotes: notesStr,
          createdAt: String(r.created_at || new Date().toISOString()),
        };
      });
    }
    if (!reqRes.error && Array.isArray(reqRes.data) && reqRes.data.length > 0) {
      snap.requests = reqRes.data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        customerName: String(r.customer_name || ''),
        customerPhone: String(r.customer_phone || ''),
        email: r.email ? String(r.email) : undefined,
        eventType: String(r.event_type || ''),
        quantity: Number(r.quantity ?? 1),
        budgetRange: r.budget_range ? String(r.budget_range) : undefined,
        notes: String(r.notes || ''),
        status: String(r.status || 'New') as CustomRequest['status'],
        createdAt: String(r.created_at || new Date().toISOString()),
      }));
    }
    if (!settingsRes.error && settingsRes.data?.value && typeof settingsRes.data.value === 'object') {
      const remoteSettings = settingsRes.data.value as Partial<SiteSettings>;
      snap.settings = {
        ...snap.settings,
        ...remoteSettings,
        festivalBanner: normalizeFestivalBanner(remoteSettings.festivalBanner ?? snap.settings.festivalBanner),
        expos: Array.isArray(remoteSettings.expos) ? remoteSettings.expos : snap.settings.expos,
        assistantConfig: mergeAssistantConfig(
          remoteSettings.assistantConfig ?? snap.settings.assistantConfig
        ),
      };
    }
    const catDefaults = snap.settings.customStudioConfig;
    const hydrateCat = (c: Category): Category => {
      const savedColors = catDefaults?.categoryColors?.[c.id] || catDefaults?.categoryColors?.[c.slug];
      const savedVariants = catDefaults?.categoryVariants?.[c.id] || catDefaults?.categoryVariants?.[c.slug];
      const savedFields = catDefaults?.categoryCustomFields?.[c.id] || catDefaults?.categoryCustomFields?.[c.slug];
      return {
        ...c,
        ...(savedColors ? { defaultColors: savedColors } : {}),
        ...(savedVariants ? { defaultVariants: savedVariants } : {}),
        ...(savedFields ? { defaultPersonalisationFields: savedFields } : {}),
      };
    };
    snap.categories = snap.categories.map(hydrateCat);
    if (!histRes.error && Array.isArray(histRes.data) && histRes.data.length > 0) {
      snap.statusHistory = histRes.data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        orderId: String(r.order_id || ''),
        previousStatus: r.previous_status ? String(r.previous_status) : undefined,
        newStatus: String(r.new_status || ''),
        notes: r.notes ? String(r.notes) : undefined,
        changedBy: String(r.changed_by || 'Admin'),
        createdAt: String(r.created_at || new Date().toISOString()),
      }));
    }
    if (!summariesRes.error && Array.isArray(summariesRes.data?.value)) {
      snap.assistantSummaries = summariesRes.data.value as AssistantOrderSummary[];
    }

    lastSupabaseRefreshAt = Date.now();
  } catch {
    // fallback to base snapshot
  }

  return snap;
}

async function ensureStoreInitialized(): Promise<StoreSnapshot> {
  const fromDisk = readSnapshotFromDisk();

  if (isSupabaseAdminConfigured && supabaseServer) {
    const now = Date.now();
    if (fromDisk && now - lastSupabaseRefreshAt < SUPABASE_REFRESH_TTL_MS) {
      return fromDisk;
    }
    if (hydrationPromise) return hydrationPromise;

    hydrationPromise = (async () => {
      const base = fromDisk || cachedSnapshot || createDefaultSnapshot();
      const hydrated = await hydrateSnapshotFromSupabase(base);
      writeSnapshotToDisk(hydrated);
      return hydrated;
    })();

    try {
      return await hydrationPromise;
    } finally {
      hydrationPromise = null;
    }
  }

  if (fromDisk) return fromDisk;
  if (cachedSnapshot) return cachedSnapshot;
  if (hydrationPromise) return hydrationPromise;

  hydrationPromise = (async () => {
    const base = createDefaultSnapshot();
    const snap = await hydrateSnapshotFromSupabase(base);
    writeSnapshotToDisk(snap);
    return snap;
  })();

  try {
    return await hydrationPromise;
  } finally {
    hydrationPromise = null;
  }
}

export const serverStore = {
  getSyncStatus() {
    return {
      supabaseAdminConfigured: isSupabaseAdminConfigured,
      lastSupabaseError,
    };
  },

  async getSnapshot(): Promise<StoreSnapshot> {
    return ensureStoreInitialized();
  },

  // PRODUCTS
  async getProducts(): Promise<Product[]> {
    const snap = await ensureStoreInitialized();
    return snap.products;
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const snap = await ensureStoreInitialized();
    return snap.products.find((p) => p.slug === slug) || null;
  },

  async getProductById(id: string): Promise<Product | null> {
    const snap = await ensureStoreInitialized();
    return snap.products.find((p) => p.id === id) || null;
  },

  async addProduct(newProduct: Partial<Product>): Promise<Product> {
    const snap = await ensureStoreInitialized();
    const id = newProduct.id || `prod-${Date.now()}`;
    const baseSlug = (newProduct.slug || newProduct.name || 'new-craft')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || id;
    const slugExists = snap.products.some((p) => p.slug === baseSlug);
    const slug = slugExists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const stock =
      typeof newProduct.stockQuantity === 'number' && !Number.isNaN(newProduct.stockQuantity)
        ? Math.max(0, Math.floor(newProduct.stockQuantity))
        : 15;
    const inStock = newProduct.inStock !== undefined ? Boolean(newProduct.inStock) && stock > 0 : stock > 0;
    const cat = snap.categories.find(
      (c) => c.id === (newProduct.categoryId || newProduct.realmId) || c.slug === (newProduct.categoryId || newProduct.realmId)
    );
    const categoryId = cat?.id || newProduct.categoryId || newProduct.realmId || 'bouquets';
    const categoryName = cat?.name || newProduct.categoryName || newProduct.realmName || 'Bouquets';

    const resolvedPrice =
      newProduct.price != null && Number(newProduct.price) > 0
        ? Number(newProduct.price)
        : newProduct.priceFrom != null && Number(newProduct.priceFrom) > 0
          ? Number(newProduct.priceFrom)
          : null;
    const resolvedPriceType =
      newProduct.priceType || (resolvedPrice != null ? 'fixed' : 'on_request');

    const product: Product = {
      id,
      slug,
      name: (newProduct.name || 'Untitled Craft').trim(),
      categoryId,
      categoryName,
      realmId: categoryId,
      realmName: categoryName,
      subcategoryId: newProduct.subcategoryId,
      subcategoryName: newProduct.subcategoryName,
      priceType: resolvedPriceType,
      price: resolvedPriceType === 'on_request' ? null : resolvedPrice,
      priceFrom:
        resolvedPriceType === 'from'
          ? (newProduct.priceFrom ?? resolvedPrice ?? undefined)
          : undefined,
      originalPrice:
        newProduct.originalPrice != null && Number(newProduct.originalPrice) > 0
          ? Number(newProduct.originalPrice)
          : undefined,
      from: resolvedPriceType === 'from' ? true : newProduct.from,
      shortDescription: newProduct.shortDescription || 'Handmade with care in Adirampattinam.',
      description: newProduct.description || newProduct.shortDescription || 'Crafted with premium materials by Givento artisans.',
      images: newProduct.images?.length ? newProduct.images : ['/images/sunflower-bouquet.svg'],
      badge: newProduct.badge,
      inStock,
      rating: newProduct.rating ?? 4.9,
      reviewCount: newProduct.reviewCount ?? 1,
      featured: newProduct.featured ?? true,
      isNew: newProduct.isNew ?? true,
      isPersonalised: newProduct.isPersonalised ?? false,
      personalisationFields: newProduct.personalisationFields || [],
      variants: mergeColourVariant(newProduct.variants, newProduct.customColors),
      tiltDeg: newProduct.tiltDeg ?? (Math.random() - 0.5) * 4,
      tapeColor: newProduct.tapeColor || 'yellow',
      isAiRecommendable: newProduct.isAiRecommendable ?? true,
      bouquetEnabled: newProduct.bouquetEnabled,
      bouquetPrice: newProduct.bouquetPrice,
      bouquetGroup: newProduct.bouquetGroup,
      stockQuantity: stock,
      artCategory: newProduct.artCategory || 'bouquet',
      colors: newProduct.colors || ['#e0a93a', '#7cc4a6', '#e0607e'],
      customColors: newProduct.customColors,
    };

    snap.products = [product, ...snap.products];
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();

    if (supabaseServer) {
      await runSupabaseSync(
        'products.upsert',
        supabaseServer.from('products').upsert([mapProductToRow(product)], { onConflict: 'id' })
      );
    }

    return product;
  },

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
    const snap = await ensureStoreInitialized();
    const index = snap.products.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const current = snap.products[index];
    const currentStock = getAvailableStock(current);
    const nextStock =
      updates.stockQuantity !== undefined
        ? Math.max(0, Math.floor(Number(updates.stockQuantity)))
        : updates.inStock === true && currentStock <= 0
          ? 10
          : currentStock;
    const nextInStock =
      updates.stockQuantity !== undefined
        ? nextStock > 0
        : updates.inStock !== undefined
          ? Boolean(updates.inStock) && nextStock > 0
          : current.inStock;

    const nextPriceType = updates.priceType ?? current.priceType;
    const rawUpdatedPrice =
      updates.price !== undefined
        ? updates.price
        : updates.priceFrom !== undefined
          ? updates.priceFrom
          : current.price ?? current.priceFrom ?? null;
    const nextPrice = nextPriceType === 'on_request' ? null : rawUpdatedPrice != null ? Number(rawUpdatedPrice) : null;
    const nextPriceFrom =
      nextPriceType === 'from'
        ? Number(updates.priceFrom ?? updates.price ?? current.priceFrom ?? current.price ?? 0) || undefined
        : updates.priceType === 'fixed' || updates.priceType === 'on_request'
          ? undefined
          : current.priceFrom;

    const nextOriginalPrice =
      'originalPrice' in updates
        ? updates.originalPrice != null && Number(updates.originalPrice) > 0
          ? Number(updates.originalPrice)
          : undefined
        : current.originalPrice;

    const nextCustomColors =
      updates.customColors !== undefined ? updates.customColors : current.customColors;
    const nextVariants =
      updates.customColors !== undefined || updates.variants !== undefined
        ? mergeColourVariant(updates.variants ?? current.variants, nextCustomColors)
        : current.variants;

    const updated: Product = {
      ...current,
      ...updates,
      priceType: nextPriceType,
      price: nextPrice,
      priceFrom: nextPriceFrom,
      originalPrice: nextOriginalPrice,
      from: nextPriceType === 'from' ? true : undefined,
      stockQuantity: nextStock,
      inStock: nextInStock,
      customColors: nextCustomColors,
      variants: nextVariants,
    };
    snap.products[index] = updated;
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();

    if (supabaseServer) {
      await runSupabaseSync(
        'products.update',
        supabaseServer.from('products').update(mapProductToRow(updated)).eq('id', id)
      );
    }

    return updated;
  },

  async deleteProduct(id: string): Promise<boolean> {
    const snap = await ensureStoreInitialized();
    const before = snap.products.length;
    snap.products = snap.products.filter((p) => p.id !== id);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();

    if (supabaseServer) {
      await runSupabaseSync('products.delete', supabaseServer.from('products').delete().eq('id', id));
    }

    return snap.products.length < before;
  },

  async decrementProductStock(productId: string, quantity: number, referenceId = 'Storefront Order Confirmation'): Promise<boolean> {
    const snap = await ensureStoreInitialized();
    const idx = snap.products.findIndex((x) => x.id === productId || x.slug === productId);
    if (idx === -1) return false;

    const p = snap.products[idx];
    const current = getAvailableStock(p);
    const newStock = Math.max(0, current - quantity);
    const updated: Product = {
      ...p,
      stockQuantity: newStock,
      inStock: newStock > 0,
    };
    snap.products[idx] = updated;

    const tx: InventoryTransaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      itemType: 'product',
      itemId: p.id,
      itemName: p.name,
      changeQuantity: -quantity,
      reason: 'order_confirmed',
      referenceId,
      createdAt: new Date().toISOString(),
    };
    snap.inventoryTx.unshift(tx);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();

    if (supabaseServer) {
      await Promise.all([
        runSupabaseSync(
          'products.stock',
          supabaseServer
            .from('products')
            .update({ stock_quantity: newStock, in_stock: newStock > 0, updated_at: new Date().toISOString() })
            .eq('id', p.id)
        ),
        runSupabaseSync(
          'inventory_transactions.insert',
          supabaseServer.from('inventory_transactions').insert([
            {
              id: tx.id,
              item_type: tx.itemType,
              item_id: tx.itemId,
              item_name: tx.itemName,
              change_quantity: tx.changeQuantity,
              reason: tx.reason,
              reference_id: tx.referenceId || null,
              created_at: tx.createdAt,
            },
          ])
        ),
      ]);
    }

    return true;
  },

  // CATEGORIES
  async getCategories(): Promise<Category[]> {
    const snap = await ensureStoreInitialized();
    const cfg = snap.settings.customStudioConfig;
    return [...snap.categories]
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))
      .map((c) => {
        const savedColors = cfg?.categoryColors?.[c.id] || cfg?.categoryColors?.[c.slug];
        const savedVariants = cfg?.categoryVariants?.[c.id] || cfg?.categoryVariants?.[c.slug];
        const savedFields = cfg?.categoryCustomFields?.[c.id] || cfg?.categoryCustomFields?.[c.slug];
        return {
          ...c,
          ...(c.defaultColors === undefined && savedColors ? { defaultColors: savedColors } : {}),
          ...(c.defaultVariants === undefined && savedVariants ? { defaultVariants: savedVariants } : {}),
          ...(c.defaultPersonalisationFields === undefined && savedFields
            ? { defaultPersonalisationFields: savedFields }
            : {}),
        };
      });
  },

  async getCategoryBySlug(slug: string): Promise<Category | null> {
    const list = await this.getCategories();
    return (
      list.find(
        (c) =>
          c.slug.toLowerCase() === slug.toLowerCase() ||
          c.id.toLowerCase() === slug.toLowerCase() ||
          c.groupKey?.toLowerCase() === slug.toLowerCase()
      ) || null
    );
  },

  async addCategory(newCategory: Partial<Category>): Promise<Category> {
    const snap = await ensureStoreInitialized();
    const rawId =
      newCategory.id ||
      (newCategory.slug || newCategory.name || 'cat')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') ||
      `cat-${Date.now()}`;
    const id = snap.categories.some((c) => c.id === rawId) ? `${rawId}-${Date.now().toString().slice(-4)}` : rawId;
    const baseSlug = (newCategory.slug || id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || id;
    const slug = snap.categories.some((c) => c.slug === baseSlug) ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const cleanDefaultColors = Array.isArray(newCategory.defaultColors)
      ? Array.from(new Set(newCategory.defaultColors.map((x) => x.trim()).filter(Boolean)))
      : undefined;
    const cleanDefaultVariants = Array.isArray(newCategory.defaultVariants)
      ? newCategory.defaultVariants.filter((v) => v.name.trim() && v.options.length > 0)
      : undefined;
    const cleanDefaultFields = Array.isArray(newCategory.defaultPersonalisationFields)
      ? newCategory.defaultPersonalisationFields.filter((f) => f.label.trim())
      : undefined;
    const cat: Category = {
      id,
      slug,
      name: (newCategory.name || 'New Category').trim(),
      description: newCategory.description || '',
      icon: newCategory.icon || '🎀',
      sortOrder: newCategory.sortOrder || snap.categories.length + 1,
      isActive: newCategory.isActive !== false,
      groupKey: newCategory.groupKey || id,
      plainName: newCategory.plainName || newCategory.name || 'New Category',
      fantasyName: newCategory.fantasyName || newCategory.name || 'New Category',
      tagColor: newCategory.tagColor || 'peach',
      ...(cleanDefaultColors ? { defaultColors: cleanDefaultColors } : {}),
      ...(cleanDefaultVariants ? { defaultVariants: cleanDefaultVariants } : {}),
      ...(cleanDefaultFields ? { defaultPersonalisationFields: cleanDefaultFields } : {}),
    };

    snap.categories.push(cat);
    const hasConfigChanges =
      cleanDefaultColors !== undefined ||
      cleanDefaultVariants !== undefined ||
      cleanDefaultFields !== undefined;
    if (hasConfigChanges) {
      snap.settings = {
        ...snap.settings,
        customStudioConfig: {
          ...(snap.settings.customStudioConfig || {}),
          ...(cleanDefaultColors !== undefined
            ? {
              categoryColors: {
                ...(snap.settings.customStudioConfig?.categoryColors || {}),
                [id]: cleanDefaultColors,
              },
            }
            : {}),
          ...(cleanDefaultVariants !== undefined
            ? {
              categoryVariants: {
                ...(snap.settings.customStudioConfig?.categoryVariants || {}),
                [id]: cleanDefaultVariants,
              },
            }
            : {}),
          ...(cleanDefaultFields !== undefined
            ? {
              categoryCustomFields: {
                ...(snap.settings.customStudioConfig?.categoryCustomFields || {}),
                [id]: cleanDefaultFields,
              },
            }
            : {}),
        },
      };
    }
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();

    if (supabaseServer) {
      await runSupabaseSync(
        'categories.upsert',
        supabaseServer.from('categories').upsert([mapCategoryToRow(cat)], { onConflict: 'id' })
      );
      if (hasConfigChanges) {
        await runSupabaseSync(
          'site_settings.upsert',
          supabaseServer.from('site_settings').upsert(
            [{ key: 'store_settings', value: snap.settings, updated_at: new Date().toISOString() }],
            { onConflict: 'key' }
          )
        );
      }
    }

    return cat;
  },

  async updateCategory(id: string, updates: Partial<Category>): Promise<Category | null> {
    const snap = await ensureStoreInitialized();
    const idx = snap.categories.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const cleanDefaultColors =
      updates.defaultColors !== undefined
        ? Array.from(new Set(updates.defaultColors.map((x) => x.trim()).filter(Boolean)))
        : undefined;
    const cleanDefaultVariants =
      updates.defaultVariants !== undefined
        ? updates.defaultVariants.filter((v) => v.name.trim() && v.options.length > 0)
        : undefined;
    const cleanDefaultFields =
      updates.defaultPersonalisationFields !== undefined
        ? updates.defaultPersonalisationFields.filter((f) => f.label.trim())
        : undefined;
    const updated: Category = {
      ...snap.categories[idx],
      ...updates,
      ...(cleanDefaultColors !== undefined ? { defaultColors: cleanDefaultColors } : {}),
      ...(cleanDefaultVariants !== undefined ? { defaultVariants: cleanDefaultVariants } : {}),
      ...(cleanDefaultFields !== undefined ? { defaultPersonalisationFields: cleanDefaultFields } : {}),
    };
    snap.categories[idx] = updated;
    const hasConfigChanges =
      cleanDefaultColors !== undefined ||
      cleanDefaultVariants !== undefined ||
      cleanDefaultFields !== undefined;
    if (hasConfigChanges) {
      snap.settings = {
        ...snap.settings,
        customStudioConfig: {
          ...(snap.settings.customStudioConfig || {}),
          ...(cleanDefaultColors !== undefined
            ? {
              categoryColors: {
                ...(snap.settings.customStudioConfig?.categoryColors || {}),
                [id]: cleanDefaultColors,
              },
            }
            : {}),
          ...(cleanDefaultVariants !== undefined
            ? {
              categoryVariants: {
                ...(snap.settings.customStudioConfig?.categoryVariants || {}),
                [id]: cleanDefaultVariants,
              },
            }
            : {}),
          ...(cleanDefaultFields !== undefined
            ? {
              categoryCustomFields: {
                ...(snap.settings.customStudioConfig?.categoryCustomFields || {}),
                [id]: cleanDefaultFields,
              },
            }
            : {}),
        },
      };
    }
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();

    if (supabaseServer) {
      await runSupabaseSync(
        'categories.update',
        supabaseServer.from('categories').update(mapCategoryToRow(updated)).eq('id', id)
      );
      if (hasConfigChanges) {
        await runSupabaseSync(
          'site_settings.upsert',
          supabaseServer.from('site_settings').upsert(
            [{ key: 'store_settings', value: snap.settings, updated_at: new Date().toISOString() }],
            { onConflict: 'key' }
          )
        );
      }
    }

    return updated;
  },

  async deleteCategory(id: string): Promise<boolean> {
    const snap = await ensureStoreInitialized();
    const idx = snap.categories.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    snap.categories.splice(idx, 1);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();

    if (supabaseServer) {
      await runSupabaseSync('categories.delete', supabaseServer.from('categories').delete().eq('id', id));
    }

    return true;
  },

  // ORDERS
  async getOrders(): Promise<AdminOrder[]> {
    const snap = await ensureStoreInitialized();
    return [...snap.orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async getOrderById(orderId: string): Promise<AdminOrder | null> {
    const snap = await ensureStoreInitialized();
    const clean = orderId.trim().toUpperCase().replace(/^#/, '');
    return (
      snap.orders.find((o) => {
        const oid = o.id.toUpperCase();
        return oid === clean || oid === `GVN-${clean}` || oid.replace(/^GVN-/, '') === clean.replace(/^GVN-/, '');
      }) || null
    );
  },

  async getUserOrders(email?: string, phone?: string): Promise<AdminOrder[]> {
    const orders = await this.getOrders();
    const cleanEmail = email?.trim().toLowerCase();
    const cleanPhone = phone?.replace(/\D/g, '').slice(-10);

    if (cleanEmail || cleanPhone) {
      return orders.filter((o) => {
        const matchEmail = cleanEmail && o.customerEmail?.toLowerCase() === cleanEmail;
        const matchPhone = cleanPhone && o.customerPhone.replace(/\D/g, '').endsWith(cleanPhone);
        return Boolean(matchEmail || matchPhone);
      });
    }
    return orders;
  },

  async createOrder(orderData: Partial<AdminOrder>): Promise<AdminOrder> {
    const snap = await ensureStoreInitialized();
    const id = orderData.id || `GVN-${Math.floor(100000 + Math.random() * 900000)}`;
    const parsedRzp = parseRazorpayAdminNotes(orderData.adminNotes);
    const rzpOrderId = orderData.razorpayOrderId || parsedRzp.razorpayOrderId;
    const rzpPaymentId = orderData.razorpayPaymentId || parsedRzp.razorpayPaymentId;
    const payMode = orderData.paymentMode || parsedRzp.paymentMode;
    const rzpMethod = orderData.razorpayMethod || parsedRzp.razorpayMethod;
    const resolvedNotes =
      orderData.adminNotes ||
      (orderData.paymentMethod === 'razorpay' && (rzpOrderId || rzpPaymentId)
        ? formatRazorpayAdminNotes({
            razorpayOrderId: rzpOrderId,
            razorpayPaymentId: rzpPaymentId,
            paymentMode: payMode || 'test',
            razorpayMethod: rzpMethod,
          })
        : undefined);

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
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: rzpPaymentId,
      paymentMode: payMode,
      razorpayMethod: rzpMethod,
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
      adminNotes: resolvedNotes,
      createdAt: orderData.createdAt || new Date().toISOString(),
    };

    snap.orders.unshift(newOrder);
    snap.statusHistory.unshift({
      id: `hist-${Date.now()}`,
      orderId: newOrder.id,
      newStatus: newOrder.status,
      notes: `Order placed via ${newOrder.channel}. Total: ₹${newOrder.total}`,
      changedBy: 'System',
      createdAt: new Date().toISOString(),
    });
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();

    if (supabaseServer) {
      await runSupabaseSync(
        'orders.upsert',
        supabaseServer.from('orders').upsert(
          [
            {
              id: newOrder.id,
              customer_name: newOrder.customerName,
              customer_phone: newOrder.customerPhone,
              customer_email: newOrder.customerEmail || null,
              address: newOrder.address,
              city: newOrder.city,
              state: newOrder.state,
              pincode: newOrder.pincode,
              status: newOrder.status,
              channel: newOrder.channel || 'website',
              payment_method: newOrder.paymentMethod,
              payment_status: newOrder.paymentStatus,
              subtotal: newOrder.subtotal,
              discount: newOrder.discount || 0,
              gift_wrap: newOrder.giftWrap,
              gift_note: newOrder.giftNote || null,
              send_as_gift: !!newOrder.sendAsGift,
              recipient_name: newOrder.recipientName || null,
              recipient_phone: newOrder.recipientPhone || null,
              delivery_fee: newOrder.deliveryFee,
              delivery_rule: newOrder.deliveryRule || null,
              total: newOrder.total,
              items: newOrder.items || [],
              tracking_number: newOrder.trackingNumber || null,
              tracking_courier: newOrder.trackingCourier || null,
              tracking_url: newOrder.trackingUrl || null,
              promise_date: newOrder.promiseDate || null,
              admin_notes: newOrder.adminNotes || null,
              created_at: newOrder.createdAt,
              updated_at: new Date().toISOString(),
            },
          ],
          { onConflict: 'id' }
        )
      );
    }

    return newOrder;
  },

  async createManualOrder(orderData: Partial<AdminOrder>): Promise<AdminOrder> {
    const newOrder = await this.createOrder({
      ...orderData,
      id: orderData.id || `GVN-M${Math.floor(100000 + Math.random() * 900000)}`,
      customerName: orderData.customerName || 'Walk-in Customer',
      customerPhone: orderData.customerPhone || '9344013255',
      address: orderData.address || 'Studio Desk / Handover',
      status: orderData.status || 'Received',
      channel: orderData.channel || 'whatsapp',
      paymentMethod: orderData.paymentMethod || 'whatsapp',
      paymentStatus: orderData.paymentStatus || 'Paid',
    });

    for (const item of newOrder.items) {
      if (item.productId) {
        await this.decrementProductStock(item.productId, item.quantity, `Manual Order #${newOrder.id}`);
      }
    }
    return newOrder;
  },

  async updateOrder(id: string, updates: Partial<AdminOrder>): Promise<AdminOrder | null> {
    const snap = await ensureStoreInitialized();
    const idx = snap.orders.findIndex((o) => o.id === id);
    if (idx === -1) return null;

    const prevStatus = snap.orders[idx].status;
    const updated: AdminOrder = { ...snap.orders[idx], ...updates };
    snap.orders[idx] = updated;

    if (updates.status && updates.status !== prevStatus) {
      snap.statusHistory.unshift({
        id: `hist-${Date.now()}`,
        orderId: id,
        previousStatus: prevStatus,
        newStatus: updates.status,
        notes: updates.adminNotes || `Status updated to ${updates.status}`,
        changedBy: 'Admin',
        createdAt: new Date().toISOString(),
      });
    }

    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();

    if (supabaseServer) {
      const historyEntry = updates.status && updates.status !== prevStatus ? snap.statusHistory[0] : null;
      await Promise.all([
        runSupabaseSync(
          'orders.update',
          supabaseServer
            .from('orders')
            .update({
              status: updated.status,
              payment_status: updated.paymentStatus,
              tracking_number: updated.trackingNumber || null,
              tracking_courier: updated.trackingCourier || null,
              tracking_url: updated.trackingUrl || null,
              promise_date: updated.promiseDate || null,
              admin_notes: updated.adminNotes || null,
              updated_at: new Date().toISOString(),
            })
            .eq('id', id)
        ),
        historyEntry
          ? runSupabaseSync(
            'order_status_history.insert',
            supabaseServer.from('order_status_history').insert([
              {
                id: historyEntry.id,
                order_id: historyEntry.orderId,
                previous_status: historyEntry.previousStatus || null,
                new_status: historyEntry.newStatus,
                notes: historyEntry.notes || null,
                changed_by: historyEntry.changedBy || 'Admin',
                created_at: historyEntry.createdAt,
              },
            ])
          )
          : Promise.resolve(true),
      ]);
    }

    return updated;
  },

  // COUPONS
  async getCoupons(): Promise<Coupon[]> {
    const snap = await ensureStoreInitialized();
    return snap.coupons;
  },

  async addCoupon(coupon: Coupon): Promise<Coupon> {
    const snap = await ensureStoreInitialized();
    const clean: Coupon = { ...coupon, code: coupon.code.trim().toUpperCase() };
    const idx = snap.coupons.findIndex((c) => c.code.toUpperCase() === clean.code);
    if (idx >= 0) snap.coupons[idx] = clean;
    else snap.coupons.unshift(clean);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();

    if (supabaseServer) {
      await runSupabaseSync(
        'coupons.upsert',
        supabaseServer.from('coupons').upsert([mapCouponToRow(clean)], { onConflict: 'code' })
      );
    }

    return clean;
  },

  async toggleCoupon(code: string): Promise<void> {
    const snap = await ensureStoreInitialized();
    const c = snap.coupons.find((x) => x.code.toUpperCase() === code.toUpperCase());
    if (c) {
      c.isActive = !c.isActive;
      writeSnapshotToDisk(snap);
      lastSupabaseRefreshAt = Date.now();
      if (supabaseServer) {
        await runSupabaseSync(
          'coupons.toggle',
          supabaseServer.from('coupons').update({ is_active: c.isActive }).eq('code', c.code)
        );
      }
    }
  },

  async deleteCoupon(code: string): Promise<boolean> {
    const snap = await ensureStoreInitialized();
    snap.coupons = snap.coupons.filter((c) => c.code.toUpperCase() !== code.toUpperCase());
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'coupons.delete',
        supabaseServer.from('coupons').delete().eq('code', code.toUpperCase())
      );
    }
    return true;
  },

  // REQUESTS
  async getCustomRequests(): Promise<CustomRequest[]> {
    const snap = await ensureStoreInitialized();
    return snap.requests;
  },

  async createCustomRequest(req: Omit<CustomRequest, 'id' | 'status' | 'createdAt'>): Promise<CustomRequest> {
    const snap = await ensureStoreInitialized();
    const entry: CustomRequest = {
      id: `req-${Date.now()}`,
      ...req,
      status: 'New',
      createdAt: new Date().toISOString(),
    };
    snap.requests.unshift(entry);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'custom_requests.insert',
        supabaseServer.from('custom_requests').insert([
          {
            id: entry.id,
            customer_name: entry.customerName,
            customer_phone: entry.customerPhone,
            email: entry.email || null,
            event_type: entry.eventType,
            quantity: entry.quantity,
            budget_range: entry.budgetRange || null,
            notes: entry.notes,
            status: entry.status,
            created_at: entry.createdAt,
          },
        ])
      );
    }
    return entry;
  },

  async updateRequestStatus(id: string, status: CustomRequest['status']): Promise<void> {
    const snap = await ensureStoreInitialized();
    const r = snap.requests.find((x) => x.id === id);
    if (r) {
      r.status = status;
      writeSnapshotToDisk(snap);
      lastSupabaseRefreshAt = Date.now();
      if (supabaseServer) {
        await runSupabaseSync(
          'custom_requests.update',
          supabaseServer.from('custom_requests').update({ status }).eq('id', id)
        );
      }
    }
  },

  // SETTINGS
  async getSettings(): Promise<SiteSettings> {
    const snap = await ensureStoreInitialized();
    return snap.settings;
  },

  async updateSettings(settings: SiteSettings): Promise<SiteSettings> {
    const snap = await ensureStoreInitialized();
    snap.settings = settings;
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'site_settings.upsert',
        supabaseServer.from('site_settings').upsert(
          [
            {
              key: 'store_settings',
              value: settings,
              updated_at: new Date().toISOString(),
            },
          ],
          { onConflict: 'key' }
        )
      );
    }
    return settings;
  },

  async updateAssistantConfig(assistantConfig: AssistantConfig): Promise<SiteSettings> {
    const snap = await ensureStoreInitialized();
    const updatedSettings: SiteSettings = {
      ...snap.settings,
      assistantConfig: mergeAssistantConfig(assistantConfig),
    };
    return this.updateSettings(updatedSettings);
  },

  async getAssistantSummaries(): Promise<AssistantOrderSummary[]> {
    const snap = await ensureStoreInitialized();
    return [...(snap.assistantSummaries || [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async addAssistantSummary(summary: AssistantOrderSummary): Promise<AssistantOrderSummary> {
    const snap = await ensureStoreInitialized();
    const existing = Array.isArray(snap.assistantSummaries) ? snap.assistantSummaries : [];
    const next = [summary, ...existing.filter((x) => x.id !== summary.id)].slice(0, 200);
    snap.assistantSummaries = next;
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'site_settings.assistant_summaries',
        supabaseServer.from('site_settings').upsert(
          [
            {
              key: 'assistant_summaries',
              value: next,
              updated_at: new Date().toISOString(),
            },
          ],
          { onConflict: 'key' }
        )
      );
    }
    return summary;
  },

  async updateAssistantSummaryStatus(
    id: string,
    status: AssistantOrderSummary['status']
  ): Promise<AssistantOrderSummary | null> {
    const snap = await ensureStoreInitialized();
    const list = Array.isArray(snap.assistantSummaries) ? [...snap.assistantSummaries] : [];
    const idx = list.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], status };
    snap.assistantSummaries = list;
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'site_settings.assistant_summaries',
        supabaseServer.from('site_settings').upsert(
          [
            {
              key: 'assistant_summaries',
              value: list,
              updated_at: new Date().toISOString(),
            },
          ],
          { onConflict: 'key' }
        )
      );
    }
    return list[idx];
  },

  // USERS
  async getUsers(): Promise<CustomerUser[]> {
    const snap = await ensureStoreInitialized();
    return [...snap.users].sort(
      (a, b) => new Date(b.lastLoginAt).getTime() - new Date(a.lastLoginAt).getTime()
    );
  },

  async upsertUser(input: {
    id: string;
    email: string;
    fullName?: string;
    phone?: string;
    role?: 'customer' | 'admin';
    cartCount?: number;
    wishlistCount?: number;
  }): Promise<CustomerUser | null> {
    const email = input.email.trim().toLowerCase();
    if (!email) return null;

    const snap = await ensureStoreInitialized();
    const now = new Date().toISOString();
    const idx = snap.users.findIndex((u) => u.id === input.id || u.email.toLowerCase() === email);
    const existing = idx >= 0 ? snap.users[idx] : null;

    const record: CustomerUser = {
      id: input.id || existing?.id || `usr-${Date.now()}`,
      email,
      fullName: (input.fullName || existing?.fullName || email.split('@')[0] || 'Customer').trim(),
      phone: input.phone !== undefined ? input.phone.trim() || undefined : existing?.phone,
      role: input.role || existing?.role || 'customer',
      cartCount: input.cartCount !== undefined ? input.cartCount : existing?.cartCount ?? 0,
      wishlistCount: input.wishlistCount !== undefined ? input.wishlistCount : existing?.wishlistCount ?? 0,
      lastLoginAt: now,
      createdAt: existing?.createdAt || now,
    };

    if (idx >= 0) snap.users[idx] = record;
    else snap.users.unshift(record);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();

    if (supabaseServer) {
      await runSupabaseSync(
        'customer_users.upsert',
        supabaseServer.from('customer_users').upsert(
          {
            id: record.id,
            email: record.email,
            full_name: record.fullName,
            phone: record.phone || null,
            role: record.role,
            last_login_at: record.lastLoginAt,
            created_at: record.createdAt,
            updated_at: now,
          },
          { onConflict: 'email' }
        )
      );
    }

    return record;
  },

  // WRAPPING SHEETS, BOUQUET ITEMS, SUBCATEGORIES, SIZES, DECORATIONS, SHIPPING, EXPENSES, INVENTORY, CUSTOMIZATION
  async getWrappingSheets(): Promise<WrappingSheet[]> {
    const snap = await ensureStoreInitialized();
    return snap.wrappingSheets;
  },

  async createWrappingSheet(sheet: WrappingSheet): Promise<WrappingSheet> {
    const snap = await ensureStoreInitialized();
    snap.wrappingSheets.unshift(sheet);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'wrapping_sheets.upsert',
        supabaseServer.from('wrapping_sheets').upsert(
          [
            {
              id: sheet.id,
              name: sheet.name,
              price: sheet.price,
              stock: sheet.stock,
              base_color: sheet.base,
              trim_color: sheet.trim,
              has_dots: !!sheet.dots,
              image_url: sheet.image || null,
              is_active: sheet.active !== false,
            },
          ],
          { onConflict: 'id' }
        )
      );
    }
    return sheet;
  },

  async updateWrappingSheet(id: string, updates: Partial<WrappingSheet>): Promise<void> {
    const snap = await ensureStoreInitialized();
    const s = snap.wrappingSheets.find((x) => x.id === id);
    if (s) {
      Object.assign(s, updates);
      writeSnapshotToDisk(snap);
      lastSupabaseRefreshAt = Date.now();
      if (supabaseServer) {
        await runSupabaseSync(
          'wrapping_sheets.update',
          supabaseServer
            .from('wrapping_sheets')
            .update({
              name: s.name,
              price: s.price,
              stock: s.stock,
              base_color: s.base,
              trim_color: s.trim,
              has_dots: !!s.dots,
              image_url: s.image || null,
              is_active: s.active !== false,
            })
            .eq('id', id)
        );
      }
    }
  },

  async deleteWrappingSheet(id: string): Promise<void> {
    const snap = await ensureStoreInitialized();
    snap.wrappingSheets = snap.wrappingSheets.filter((x) => x.id !== id);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync('wrapping_sheets.delete', supabaseServer.from('wrapping_sheets').delete().eq('id', id));
    }
  },

  async getBouquetItems(): Promise<BouquetItem[]> {
    const snap = await ensureStoreInitialized();
    return snap.bouquetItems;
  },

  async updateBouquetItem(id: string, updates: Partial<BouquetItem>): Promise<void> {
    const snap = await ensureStoreInitialized();
    const item = snap.bouquetItems.find((x) => x.id === id);
    if (item) {
      Object.assign(item, updates);
      writeSnapshotToDisk(snap);
    }
  },

  async decrementBouquetStock(sheetId: string, items: { id: string; quantity: number }[]): Promise<void> {
    const snap = await ensureStoreInitialized();
    const sheet = snap.wrappingSheets.find((s) => s.id === sheetId);
    if (sheet) {
      sheet.stock = Math.max(0, sheet.stock - 1);
    }
    for (const it of items) {
      const bItem = snap.bouquetItems.find((b) => b.id === it.id);
      if (bItem) {
        bItem.stock = Math.max(0, bItem.stock - it.quantity);
        if (bItem.productId) {
          await this.decrementProductStock(bItem.productId, it.quantity, 'Custom Bouquet Order');
        }
      }
    }
    writeSnapshotToDisk(snap);
  },

  async getSubcategories(categoryId?: string): Promise<Subcategory[]> {
    const snap = await ensureStoreInitialized();
    if (categoryId) {
      return snap.subcategories.filter((s) => s.categoryId === categoryId && s.isActive);
    }
    return snap.subcategories;
  },

  async createSubcategory(data: Omit<Subcategory, 'id'>): Promise<Subcategory> {
    const snap = await ensureStoreInitialized();
    const rawSlug =
      (data.slug || data.name || 'sub')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `sub-${Date.now()}`;
    const slug = snap.subcategories.some((s) => s.slug === rawSlug)
      ? `${rawSlug}-${Date.now().toString().slice(-4)}`
      : rawSlug;
    const sub: Subcategory = { id: `sub-${Date.now()}`, ...data, slug };
    snap.subcategories.push(sub);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'subcategories.upsert',
        supabaseServer.from('subcategories').upsert(
          [
            {
              id: sub.id,
              category_id: sub.categoryId,
              name: sub.name,
              slug: sub.slug,
              description: sub.description || null,
              is_active: sub.isActive !== false,
              sort_order: sub.sortOrder ?? 1,
            },
          ],
          { onConflict: 'id' }
        )
      );
    }
    return sub;
  },

  async updateSubcategory(id: string, updates: Partial<Subcategory>): Promise<void> {
    const snap = await ensureStoreInitialized();
    const sub = snap.subcategories.find((s) => s.id === id);
    if (sub) {
      Object.assign(sub, updates);
      writeSnapshotToDisk(snap);
      lastSupabaseRefreshAt = Date.now();
      if (supabaseServer) {
        await runSupabaseSync(
          'subcategories.update',
          supabaseServer
            .from('subcategories')
            .update({
              category_id: sub.categoryId,
              name: sub.name,
              slug: sub.slug,
              description: sub.description || null,
              is_active: sub.isActive !== false,
              sort_order: sub.sortOrder ?? 1,
            })
            .eq('id', id)
        );
      }
    }
  },

  async deleteSubcategory(id: string): Promise<void> {
    const snap = await ensureStoreInitialized();
    snap.subcategories = snap.subcategories.filter((s) => s.id !== id);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync('subcategories.delete', supabaseServer.from('subcategories').delete().eq('id', id));
    }
  },

  async getBouquetSizes(): Promise<BouquetSize[]> {
    const snap = await ensureStoreInitialized();
    return snap.bouquetSizes.filter((b) => b.isActive);
  },

  async updateBouquetSize(id: string, updates: Partial<BouquetSize>): Promise<void> {
    const snap = await ensureStoreInitialized();
    const b = snap.bouquetSizes.find((x) => x.id === id);
    if (b) {
      Object.assign(b, updates);
      writeSnapshotToDisk(snap);
      lastSupabaseRefreshAt = Date.now();
      if (supabaseServer) {
        await runSupabaseSync(
          'bouquet_sizes.update',
          supabaseServer
            .from('bouquet_sizes')
            .update({
              name: b.name,
              max_pieces: b.maxPieces,
              base_charge: b.baseCharge,
              description: b.description || null,
              is_active: b.isActive,
              sort_order: b.sortOrder,
            })
            .eq('id', id)
        );
      }
    }
  },

  async getDecorations(): Promise<Decoration[]> {
    const snap = await ensureStoreInitialized();
    return snap.decorations.filter((d) => d.isActive);
  },

  async updateDecoration(id: string, updates: Partial<Decoration>): Promise<void> {
    const snap = await ensureStoreInitialized();
    const d = snap.decorations.find((x) => x.id === id);
    if (d) {
      Object.assign(d, updates);
      writeSnapshotToDisk(snap);
      lastSupabaseRefreshAt = Date.now();
      if (supabaseServer) {
        await runSupabaseSync(
          'decorations.update',
          supabaseServer
            .from('decorations')
            .update({
              name: d.name,
              price: d.price,
              stock: d.stock,
              image_url: d.imageUrl || null,
              description: d.description || null,
              is_active: d.isActive,
            })
            .eq('id', id)
        );
      }
    }
  },

  async addDecoration(dec: Omit<Decoration, 'id'>): Promise<Decoration> {
    const snap = await ensureStoreInitialized();
    const newDec: Decoration = { id: `dec-${Date.now()}`, ...dec };
    snap.decorations.push(newDec);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'decorations.upsert',
        supabaseServer.from('decorations').upsert(
          [
            {
              id: newDec.id,
              name: newDec.name,
              price: newDec.price,
              stock: newDec.stock,
              image_url: newDec.imageUrl || null,
              description: newDec.description || null,
              is_active: newDec.isActive !== false,
            },
          ],
          { onConflict: 'id' }
        )
      );
    }
    return newDec;
  },

  async getShippingRules(): Promise<ShippingRule[]> {
    const snap = await ensureStoreInitialized();
    return snap.shippingRules.filter((r) => r.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async updateShippingRule(id: string, updates: Partial<ShippingRule>): Promise<void> {
    const snap = await ensureStoreInitialized();
    const r = snap.shippingRules.find((x) => x.id === id);
    if (r) {
      Object.assign(r, updates);
      writeSnapshotToDisk(snap);
      lastSupabaseRefreshAt = Date.now();
      if (supabaseServer) {
        await runSupabaseSync(
          'shipping_rules.update',
          supabaseServer
            .from('shipping_rules')
            .update({
              name: r.name,
              region: r.region,
              base_charge: r.baseCharge,
              free_threshold: r.freeThreshold ?? null,
              estimated_days: r.estimatedDays,
              is_active: r.isActive,
              sort_order: r.sortOrder,
            })
            .eq('id', id)
        );
      }
    }
  },

  async getInventoryTransactions(): Promise<InventoryTransaction[]> {
    const snap = await ensureStoreInitialized();
    return [...snap.inventoryTx].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async addInventoryTransaction(tx: Omit<InventoryTransaction, 'id' | 'createdAt'>): Promise<InventoryTransaction> {
    const snap = await ensureStoreInitialized();
    const entry: InventoryTransaction = {
      id: `tx-${Date.now()}`,
      ...tx,
      createdAt: new Date().toISOString(),
    };
    snap.inventoryTx.unshift(entry);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'inventory_transactions.insert',
        supabaseServer.from('inventory_transactions').insert([
          {
            id: entry.id,
            item_type: entry.itemType,
            item_id: entry.itemId,
            item_name: entry.itemName,
            change_quantity: entry.changeQuantity,
            reason: entry.reason,
            reference_id: entry.referenceId || null,
            created_at: entry.createdAt,
          },
        ])
      );
    }
    return entry;
  },

  async getOrderStatusHistory(orderId: string): Promise<OrderStatusHistory[]> {
    const snap = await ensureStoreInitialized();
    return snap.statusHistory
      .filter((h) => h.orderId === orderId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async getExpenses(): Promise<Expense[]> {
    const snap = await ensureStoreInitialized();
    return [...snap.expenses].sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime());
  },

  async createExpense(data: Omit<Expense, 'id' | 'createdAt'>): Promise<Expense> {
    const snap = await ensureStoreInitialized();
    const exp: Expense = { id: `exp-${Date.now()}`, ...data, createdAt: new Date().toISOString() };
    snap.expenses.unshift(exp);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'expenses.insert',
        supabaseServer.from('expenses').insert([
          {
            id: exp.id,
            title: exp.title,
            category: exp.category,
            amount: exp.amount,
            expense_date: exp.expenseDate,
            notes: exp.notes || null,
            created_at: exp.createdAt,
          },
        ])
      );
    }
    return exp;
  },

  async deleteExpense(id: string): Promise<void> {
    const snap = await ensureStoreInitialized();
    snap.expenses = snap.expenses.filter((e) => e.id !== id);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync('expenses.delete', supabaseServer.from('expenses').delete().eq('id', id));
    }
  },

  async getCustomizationTypes(): Promise<CustomizationType[]> {
    const snap = await ensureStoreInitialized();
    return snap.customizationTypes.filter((t) => t.isActive);
  },

  async getCustomizationOptions(typeId?: string): Promise<CustomizationOption[]> {
    const snap = await ensureStoreInitialized();
    return snap.customizationOptions.filter((o) => {
      if (!o.isActive) return false;
      if (typeId && o.typeId !== typeId) return false;
      return true;
    });
  },

  async addCustomizationOption(option: Partial<CustomizationOption>): Promise<CustomizationOption> {
    const snap = await ensureStoreInitialized();
    const newOption: CustomizationOption = {
      id: option.id || `opt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      typeId: option.typeId || 'resin',
      groupName: option.groupName || 'general',
      name: option.name || 'Untitled Option',
      priceModifier: option.priceModifier || 0,
      stock: option.stock ?? 50,
      isActive: option.isActive ?? true,
    };
    snap.customizationOptions.push(newOption);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'customization_options.upsert',
        supabaseServer.from('customization_options').upsert(
          [
            {
              id: newOption.id,
              type_id: newOption.typeId,
              group_name: newOption.groupName,
              name: newOption.name,
              price_modifier: newOption.priceModifier,
              stock: newOption.stock,
              is_active: newOption.isActive,
            },
          ],
          { onConflict: 'id' }
        )
      );
    }
    return newOption;
  },

  async updateCustomizationOption(id: string, updates: Partial<CustomizationOption>): Promise<CustomizationOption | null> {
    const snap = await ensureStoreInitialized();
    const idx = snap.customizationOptions.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    snap.customizationOptions[idx] = { ...snap.customizationOptions[idx], ...updates };
    const updated = snap.customizationOptions[idx];
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'customization_options.update',
        supabaseServer
          .from('customization_options')
          .update({
            type_id: updated.typeId,
            group_name: updated.groupName,
            name: updated.name,
            price_modifier: updated.priceModifier,
            stock: updated.stock,
            is_active: updated.isActive,
          })
          .eq('id', id)
      );
    }
    return updated;
  },

  async deleteCustomizationOption(id: string): Promise<boolean> {
    const snap = await ensureStoreInitialized();
    const idx = snap.customizationOptions.findIndex((o) => o.id === id);
    if (idx === -1) return false;
    snap.customizationOptions.splice(idx, 1);
    writeSnapshotToDisk(snap);
    lastSupabaseRefreshAt = Date.now();
    if (supabaseServer) {
      await runSupabaseSync(
        'customization_options.delete',
        supabaseServer.from('customization_options').delete().eq('id', id)
      );
    }
    return true;
  },
};
