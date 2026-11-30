import fs from 'fs';
import os from 'os';
import path from 'path';
import { supabase, isSupabaseConfigured } from './supabase';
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
  INITIAL_USERS,
  getAvailableStock,
  mapRowToProduct,
  mapProductToRow,
  mapRowToCategory,
  mapCategoryToRow,
  mapRowToCoupon,
  mapCouponToRow,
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
    },
    users: [...INITIAL_USERS],
  };
}

let cachedSnapshot: StoreSnapshot | null = null;
let cachedMtimeMs = 0;
let hydrationPromise: Promise<StoreSnapshot> | null = null;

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
      settings: parsed.settings ? { ...defaults.settings, ...parsed.settings } : defaults.settings,
      users: Array.isArray(parsed.users) ? parsed.users : defaults.users,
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

async function ensureStoreInitialized(): Promise<StoreSnapshot> {
  const fromDisk = readSnapshotFromDisk();
  if (fromDisk) return fromDisk;

  if (cachedSnapshot) return cachedSnapshot;
  if (hydrationPromise) return hydrationPromise;

  hydrationPromise = (async () => {
    const snap = createDefaultSnapshot();

    if (isSupabaseConfigured && supabase) {
      try {
        const [prodRes, catRes, coupRes, sheetRes, userRes] = await Promise.all([
          supabase.from('products').select('*').order('created_at', { ascending: false }),
          supabase.from('categories').select('*').order('sort_order', { ascending: true }),
          supabase.from('coupons').select('*'),
          supabase.from('wrapping_sheets').select('*'),
          supabase.from('customer_users').select('*').order('last_login_at', { ascending: false }),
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
      } catch {
        // fallback to defaults
      }
    }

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
      variants: newProduct.variants || [],
      tiltDeg: newProduct.tiltDeg ?? (Math.random() - 0.5) * 4,
      tapeColor: newProduct.tapeColor || 'yellow',
      isAiRecommendable: newProduct.isAiRecommendable ?? true,
      bouquetEnabled: newProduct.bouquetEnabled,
      bouquetPrice: newProduct.bouquetPrice,
      bouquetGroup: newProduct.bouquetGroup,
      stockQuantity: stock,
      artCategory: newProduct.artCategory || 'bouquet',
      colors: newProduct.colors || ['#e0a93a', '#7cc4a6', '#e0607e'],
    };

    snap.products = [product, ...snap.products];
    writeSnapshotToDisk(snap);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('products').upsert([mapProductToRow(product)], { onConflict: 'id' });
      } catch {
        // best-effort sync
      }
    }

    return product;
  },

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
    const snap = await ensureStoreInitialized();
    const index = snap.products.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const current = snap.products[index];
    const nextStock =
      updates.stockQuantity !== undefined
        ? Math.max(0, Math.floor(Number(updates.stockQuantity)))
        : getAvailableStock(current);
    const nextInStock =
      updates.stockQuantity !== undefined
        ? nextStock > 0
        : updates.inStock !== undefined
          ? Boolean(updates.inStock)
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

    const updated: Product = {
      ...current,
      ...updates,
      priceType: nextPriceType,
      price: nextPrice,
      priceFrom: nextPriceFrom,
      from: nextPriceType === 'from' ? true : undefined,
      stockQuantity: nextStock,
      inStock: nextInStock,
    };
    snap.products[index] = updated;
    writeSnapshotToDisk(snap);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('products').update(mapProductToRow(updated)).eq('id', id);
      } catch {
        // best-effort sync
      }
    }

    return updated;
  },

  async deleteProduct(id: string): Promise<boolean> {
    const snap = await ensureStoreInitialized();
    const before = snap.products.length;
    snap.products = snap.products.filter((p) => p.id !== id);
    writeSnapshotToDisk(snap);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('products').delete().eq('id', id);
      } catch {
        // best-effort sync
      }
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

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase
          .from('products')
          .update({ stock_quantity: newStock, in_stock: newStock > 0, updated_at: new Date().toISOString() })
          .eq('id', p.id);
      } catch {
        // ignore
      }
    }

    return true;
  },

  // CATEGORIES
  async getCategories(): Promise<Category[]> {
    const snap = await ensureStoreInitialized();
    return [...snap.categories].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  },

  async getCategoryBySlug(slug: string): Promise<Category | null> {
    const snap = await ensureStoreInitialized();
    return (
      snap.categories.find(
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
    const cat: Category = {
      id,
      slug: newCategory.slug || id,
      name: (newCategory.name || 'New Category').trim(),
      description: newCategory.description || '',
      icon: newCategory.icon || '🎀',
      sortOrder: newCategory.sortOrder || snap.categories.length + 1,
      isActive: newCategory.isActive !== false,
      groupKey: newCategory.groupKey || id,
      plainName: newCategory.plainName || newCategory.name || 'New Category',
      fantasyName: newCategory.fantasyName || newCategory.name || 'New Category',
      tagColor: newCategory.tagColor || 'peach',
    };

    snap.categories.push(cat);
    writeSnapshotToDisk(snap);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('categories').upsert([mapCategoryToRow(cat)], { onConflict: 'id' });
      } catch {
        // ignore
      }
    }

    return cat;
  },

  async updateCategory(id: string, updates: Partial<Category>): Promise<Category | null> {
    const snap = await ensureStoreInitialized();
    const idx = snap.categories.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const updated: Category = { ...snap.categories[idx], ...updates };
    snap.categories[idx] = updated;
    writeSnapshotToDisk(snap);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('categories').update(mapCategoryToRow(updated)).eq('id', id);
      } catch {
        // ignore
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

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('categories').delete().eq('id', id);
      } catch {
        // ignore
      }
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

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('orders').insert([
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
            payment_method: newOrder.paymentMethod,
            payment_status: newOrder.paymentStatus,
            subtotal: newOrder.subtotal,
            gift_wrap: newOrder.giftWrap,
            gift_note: newOrder.giftNote || null,
            send_as_gift: !!newOrder.sendAsGift,
            recipient_name: newOrder.recipientName || null,
            recipient_phone: newOrder.recipientPhone || null,
            delivery_fee: newOrder.deliveryFee,
            total: newOrder.total,
            created_at: newOrder.createdAt,
          },
        ]);
      } catch {
        // ignore
      }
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

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase
          .from('orders')
          .update({
            status: updated.status,
            payment_status: updated.paymentStatus,
            tracking_number: updated.trackingNumber || null,
            tracking_courier: updated.trackingCourier || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', id);
      } catch {
        // ignore
      }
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

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('coupons').upsert([mapCouponToRow(clean)], { onConflict: 'code' });
      } catch {
        // ignore
      }
    }

    return clean;
  },

  async toggleCoupon(code: string): Promise<void> {
    const snap = await ensureStoreInitialized();
    const c = snap.coupons.find((x) => x.code.toUpperCase() === code.toUpperCase());
    if (c) {
      c.isActive = !c.isActive;
      writeSnapshotToDisk(snap);
      if (isSupabaseConfigured && supabase) {
        try {
          await supabase.from('coupons').update({ is_active: c.isActive }).eq('code', c.code);
        } catch {
          // ignore
        }
      }
    }
  },

  async deleteCoupon(code: string): Promise<boolean> {
    const snap = await ensureStoreInitialized();
    snap.coupons = snap.coupons.filter((c) => c.code.toUpperCase() !== code.toUpperCase());
    writeSnapshotToDisk(snap);
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('coupons').delete().eq('code', code.toUpperCase());
      } catch {
        // ignore
      }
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
    return entry;
  },

  async updateRequestStatus(id: string, status: CustomRequest['status']): Promise<void> {
    const snap = await ensureStoreInitialized();
    const r = snap.requests.find((x) => x.id === id);
    if (r) {
      r.status = status;
      writeSnapshotToDisk(snap);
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
    return settings;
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

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('customer_users').upsert(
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
        );
      } catch {
        // ignore if table not yet migrated
      }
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
    return sheet;
  },

  async updateWrappingSheet(id: string, updates: Partial<WrappingSheet>): Promise<void> {
    const snap = await ensureStoreInitialized();
    const s = snap.wrappingSheets.find((x) => x.id === id);
    if (s) {
      Object.assign(s, updates);
      writeSnapshotToDisk(snap);
    }
  },

  async deleteWrappingSheet(id: string): Promise<void> {
    const snap = await ensureStoreInitialized();
    snap.wrappingSheets = snap.wrappingSheets.filter((x) => x.id !== id);
    writeSnapshotToDisk(snap);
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
    const sub: Subcategory = { id: `sub-${Date.now()}`, ...data };
    snap.subcategories.push(sub);
    writeSnapshotToDisk(snap);
    return sub;
  },

  async updateSubcategory(id: string, updates: Partial<Subcategory>): Promise<void> {
    const snap = await ensureStoreInitialized();
    const sub = snap.subcategories.find((s) => s.id === id);
    if (sub) {
      Object.assign(sub, updates);
      writeSnapshotToDisk(snap);
    }
  },

  async deleteSubcategory(id: string): Promise<void> {
    const snap = await ensureStoreInitialized();
    snap.subcategories = snap.subcategories.filter((s) => s.id !== id);
    writeSnapshotToDisk(snap);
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
    }
  },

  async addDecoration(dec: Omit<Decoration, 'id'>): Promise<Decoration> {
    const snap = await ensureStoreInitialized();
    const newDec: Decoration = { id: `dec-${Date.now()}`, ...dec };
    snap.decorations.push(newDec);
    writeSnapshotToDisk(snap);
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
    return exp;
  },

  async deleteExpense(id: string): Promise<void> {
    const snap = await ensureStoreInitialized();
    snap.expenses = snap.expenses.filter((e) => e.id !== id);
    writeSnapshotToDisk(snap);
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
    return newOption;
  },

  async updateCustomizationOption(id: string, updates: Partial<CustomizationOption>): Promise<CustomizationOption | null> {
    const snap = await ensureStoreInitialized();
    const idx = snap.customizationOptions.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    snap.customizationOptions[idx] = { ...snap.customizationOptions[idx], ...updates };
    writeSnapshotToDisk(snap);
    return snap.customizationOptions[idx];
  },

  async deleteCustomizationOption(id: string): Promise<boolean> {
    const snap = await ensureStoreInitialized();
    const idx = snap.customizationOptions.findIndex((o) => o.id === id);
    if (idx === -1) return false;
    snap.customizationOptions.splice(idx, 1);
    writeSnapshotToDisk(snap);
    return true;
  },
};
