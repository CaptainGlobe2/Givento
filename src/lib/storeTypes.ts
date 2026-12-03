import {
  Product,
  ProductVariant,
  PersonalisationField,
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
} from '../types';
import { WrappingSheet, BouquetItem } from '../types/bouquet';
import { AssistantConfig, AssistantOrderSummary } from '../types/assistant';
import { DEFAULT_ASSISTANT_CONFIG } from './assistantDefaults';
import {
  PRODUCTS as DEFAULT_PRODUCTS,
  CATEGORIES as DEFAULT_CATEGORIES,
  REALMS as DEFAULT_REALMS,
  SUBCATEGORIES as DEFAULT_SUBCATEGORIES,
} from '../data/sampleData';
import { DEFAULT_WRAPPING_SHEETS, DEFAULT_BOUQUET_ITEMS } from '../data/sampleBouquetData';

export type OrderChannel = 'website' | 'whatsapp' | 'instagram' | 'walkin_expo' | 'expo' | 'phone' | 'in_person';

export type OrderStatus =
  | 'Pending WhatsApp Confirmation'
  | 'Received'
  | 'Crafting'
  | 'Packed & Sealed'
  | 'Packed'
  | 'Making'
  | 'Dispatched'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type OrderPaymentStatus =
  | 'Unpaid'
  | 'Advance Paid'
  | 'Fully Paid'
  | 'Cash on Delivery'
  | 'Expo Cash / UPI'
  | 'Pending'
  | 'Paid'
  | 'Failed';

export interface AdminOrderItem {
  productId?: string;
  productName: string;
  category?: string;
  actualPrice?: number;
  quantity: number;
  price: number;
  image?: string;
  variants?: Record<string, string>;
  personalisation?: Record<string, string>;
  customizationDetails?: Record<string, unknown>;
}

export interface AdminOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  status: OrderStatus;
  channel?: OrderChannel;
  paymentMethod: 'whatsapp' | 'cod' | 'razorpay' | 'cash' | 'gpay_direct';
  paymentStatus: OrderPaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paymentMode?: 'test' | 'live';
  razorpayMethod?: string;
  subtotal: number;
  discount?: number;
  giftWrap: boolean;
  giftNote?: string;
  sendAsGift?: boolean;
  recipientName?: string;
  recipientPhone?: string;
  deliveryFee: number;
  deliveryRule?: string;
  total: number;
  items: AdminOrderItem[];
  trackingNumber?: string;
  trackingCourier?: string;
  trackingUrl?: string;
  promiseDate?: string;
  adminNotes?: string;
  createdAt: string;
}

export interface Coupon {
  id?: string;
  code: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  minOrder: number;
  description?: string;
  isActive: boolean;
}

export interface CustomRequest {
  id: string;
  customerName: string;
  customerPhone: string;
  email?: string;
  eventType: string;
  quantity: number;
  budgetRange?: string;
  budget?: string;
  notes: string;
  description?: string;
  status: 'New' | 'Contacted' | 'Quoted' | 'Confirmed' | 'Closed';
  createdAt: string;
}

export interface CustomerUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: 'customer' | 'admin';
  cartCount?: number;
  wishlistCount?: number;
  lastLoginAt: string;
  createdAt: string;
}

export type ExpoStatus = 'upcoming' | 'attended';

export interface ExpoItem {
  id: string;
  status: ExpoStatus;
  title: string;
  presentedBy: string;
  date: string;
  location: string;
  stallNumber?: string;
  description: string;
  studioFeedback?: string;
}

export interface SiteSettings {
  festivalBanner: {
    enabled: boolean;
    text: string;
  };
  deliveryFeeRules: {
    freeDeliveryThreshold: number;
    standardFee: number;
  };
  builderSettings: {
    builderEnabled: boolean;
    maxPieces: number;
  };
  aiAssistantInstructions?: string;
  aiAssistantGuidelines?: string;
  customStudioConfig?: {
    bouquetWishCardPrice?: number;
    resinParagraphTextPrice?: number;
    resinFrameStonesPrice?: number;
    hamperWishParagraphPrice?: number;
    jewelleryCategoryUrl?: string;
    categoryColors?: Record<string, string[]>;
    categoryVariants?: Record<string, ProductVariant[]>;
    categoryCustomFields?: Record<string, PersonalisationField[]>;
  };
  websiteImages?: Record<string, string>;
  expos?: ExpoItem[];
  assistantConfig?: AssistantConfig;
}

export interface CheckoutCustomerInput {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export interface CheckoutItemInput {
  productId?: string;
  product?: {
    id?: string;
    slug?: string;
  };
  quantity?: number;
  selectedVariants?: Record<string, string>;
  variants?: Record<string, string>;
  personalisationData?: Record<string, string>;
  personalisation?: Record<string, string>;
  photoUrl?: string;
  isCustomBouquet?: boolean;
  customBouquet?: {
    sheetId: string;
    sheetName?: string;
    selectedSizeId?: string;
    items?: Array<{ id: string; quantity?: number }>;
    decorations?: Array<{ id: string }>;
    cardMessage?: string;
    hasPhotos?: boolean;
  };
  customGiftSpec?: import('./customGiftConfig').CustomStudioSelection;
}

export interface StoreSnapshot {
  products: Product[];
  categories: Category[];
  orders: AdminOrder[];
  coupons: Coupon[];
  requests: CustomRequest[];
  wrappingSheets: WrappingSheet[];
  bouquetItems: BouquetItem[];
  subcategories: Subcategory[];
  bouquetSizes: BouquetSize[];
  decorations: Decoration[];
  shippingRules: ShippingRule[];
  expenses: Expense[];
  inventoryTx: InventoryTransaction[];
  statusHistory: OrderStatusHistory[];
  customizationTypes: CustomizationType[];
  customizationOptions: CustomizationOption[];
  settings: SiteSettings;
  users: CustomerUser[];
  assistantSummaries?: AssistantOrderSummary[];
}

export const INITIAL_USERS: CustomerUser[] = [
  {
    id: 'usr-test-1',
    email: 'farhana.nilofar@example.com',
    fullName: 'Farhana Nilofar',
    phone: '9840192834',
    role: 'customer',
    cartCount: 2,
    wishlistCount: 3,
    lastLoginAt: '2026-11-28T09:15:00Z',
    createdAt: '2026-11-15T08:00:00Z',
  },
  {
    id: 'usr-test-2',
    email: 'pooja.v@example.com',
    fullName: 'Pooja V.',
    phone: '9980112233',
    role: 'customer',
    cartCount: 1,
    wishlistCount: 2,
    lastLoginAt: '2026-11-27T14:30:00Z',
    createdAt: '2026-11-14T14:00:00Z',
  },
  {
    id: 'usr-test-3',
    email: 'amina.k@example.com',
    fullName: 'Amina K.',
    role: 'customer',
    cartCount: 0,
    wishlistCount: 4,
    lastLoginAt: '2026-11-26T10:45:00Z',
    createdAt: '2026-11-13T10:00:00Z',
  },
  {
    id: 'usr-test-4',
    email: 'syed.imran@example.com',
    fullName: 'Syed Imran',
    phone: '9444129841',
    role: 'customer',
    cartCount: 1,
    wishlistCount: 1,
    lastLoginAt: '2026-11-25T11:20:00Z',
    createdAt: '2026-11-12T11:00:00Z',
  },
];

export const INITIAL_ORDERS: AdminOrder[] = [
  {
    id: 'GVN-108244',
    customerName: 'Farhana Nilofar',
    customerPhone: '9840192834',
    customerEmail: 'farhana.nilofar@example.com',
    address: 'Old Post Office Street, Beach Road',
    city: 'Adirampattinam',
    state: 'Tamil Nadu',
    pincode: '614701',
    status: 'Pending WhatsApp Confirmation',
    channel: 'website',
    paymentMethod: 'whatsapp',
    paymentStatus: 'Unpaid',
    subtotal: 498,
    giftWrap: true,
    giftNote: 'Wishing you endless happiness on your graduation, dearest sister! 🎓✨',
    deliveryFee: 0,
    deliveryRule: 'Adirampattinam Local Delivery (Free over ₹499)',
    total: 547,
    promiseDate: '2026-12-02',
    adminNotes: 'Awaiting customer confirmation on WhatsApp for ribbon colour choice.',
    items: [
      {
        productId: 'prod-1',
        productName: 'Sunflower Bouquet',
        quantity: 1,
        price: 249,
      },
      {
        productId: 'prod-12',
        productName: 'Resin Name Keychain',
        quantity: 1,
        price: 249,
        personalisation: {
          'Name / Text': 'Farhana (فرحانة)',
          'Flakes': 'Gold Foil & Pressed Petals',
        },
      },
    ],
    createdAt: '2026-11-28T08:30:00Z',
  },
  {
    id: 'GVN-512093',
    customerName: 'Pooja V.',
    customerPhone: '9980112233',
    customerEmail: 'pooja.v@example.com',
    address: '#14, 5th Cross, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    status: 'Received',
    channel: 'whatsapp',
    paymentMethod: 'gpay_direct',
    paymentStatus: 'Advance Paid',
    subtotal: 999,
    giftWrap: true,
    giftNote: 'From your secret bestie! Enjoy the perfume & chocolates ♥',
    deliveryFee: 0,
    deliveryRule: 'Free Express Delivery',
    total: 1048,
    promiseDate: '2026-12-03',
    adminNotes: 'Advance ₹500 received via GPay. Balance ₹548 on dispatch.',
    items: [
      {
        productId: 'prod-8',
        productName: 'Gift for Her Hamper',
        quantity: 1,
        price: 999,
        personalisation: {
          'Hamper Box Style': 'Ivory Ribbon Box',
          'Card Verse': 'To the sweetest friend',
        },
      },
    ],
    createdAt: '2026-11-27T14:15:00Z',
  },
  {
    id: 'GVN-849201',
    customerName: 'Amina K.',
    customerPhone: '9845123456',
    customerEmail: 'amina.k@example.com',
    address: 'Flat 4B, Emerald Heights, Beach Road',
    city: 'Kozhikode',
    state: 'Kerala',
    pincode: '673001',
    status: 'Crafting',
    channel: 'instagram',
    paymentMethod: 'razorpay',
    paymentStatus: 'Fully Paid',
    subtotal: 1148,
    giftWrap: true,
    giftNote: 'Happy Nikah Anniversary sister! Love you both ✨',
    deliveryFee: 0,
    deliveryRule: 'Free Pan-India Courier',
    total: 1197,
    promiseDate: '2026-12-01',
    adminNotes: 'Vow frame calligraphy approved on Instagram DM. Currently curing resin coating.',
    items: [
      {
        productId: 'prod-6',
        productName: 'Nikah Frame',
        quantity: 1,
        price: 899,
        personalisation: {
          'Groom’s Name': 'Faris',
          'Bride’s Name': 'Amina',
          'Nikah Date': '12 Dec 2026',
          'Verse': 'Surah Ar-Rum 30:21',
        },
      },
      {
        productId: 'prod-12',
        productName: 'Resin Name Keychain',
        quantity: 1,
        price: 249,
        personalisation: {
          'Name / Initial': 'Amina / أمينة',
        },
      },
    ],
    createdAt: '2026-11-26T10:30:00Z',
  },
  {
    id: 'GVN-492018',
    customerName: 'Syed Imran',
    customerPhone: '9444129841',
    customerEmail: 'syed.imran@example.com',
    address: 'No. 28, Anna Nagar 2nd Street',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600040',
    status: 'Packed & Sealed',
    channel: 'whatsapp',
    paymentMethod: 'whatsapp',
    paymentStatus: 'Fully Paid',
    subtotal: 920,
    giftWrap: true,
    giftNote: 'Happy 5th Anniversary my dearest! Forever grateful for you ♥',
    deliveryFee: 0,
    deliveryRule: 'Tamil Nadu Free Delivery',
    total: 969,
    promiseDate: '2026-12-01',
    adminNotes: 'Bouquet carefully wrapped in Burgundy Floral sheet with Gold Satin Ribbon.',
    items: [
      {
        productName: 'Your Own Bouquet (Burgundy & Gold Foil)',
        quantity: 1,
        price: 920,
        personalisation: {
          'Wrapping Sheet': 'Burgundy & Gold Foil Luxury Paper',
          'Bouquet Size': 'Medium (Up to 12 items)',
          'Items Inside': '3x Red Satin Roses, 2x Ferrero Rocher, 2x Mini Polaroids',
        },
      },
    ],
    createdAt: '2026-11-25T11:20:00Z',
  },
  {
    id: 'GVN-330419',
    customerName: 'Zainab M.',
    customerPhone: '9744556677',
    customerEmail: 'zainab.m@example.com',
    address: 'Near Old Juma Masjid, Hill Palace',
    city: 'Kochi',
    state: 'Kerala',
    pincode: '682301',
    status: 'Dispatched',
    channel: 'website',
    paymentMethod: 'cod',
    paymentStatus: 'Cash on Delivery',
    subtotal: 574,
    giftWrap: false,
    deliveryFee: 70,
    total: 644,
    trackingCourier: 'Delhivery',
    trackingNumber: 'DEL994820194',
    trackingUrl: 'https://www.delhivery.com/track/package/DEL994820194',
    promiseDate: '2026-11-30',
    adminNotes: 'Dispatched via Delhivery pickup hub.',
    items: [
      {
        productId: 'prod-1',
        productName: 'Sunflower Bouquet',
        quantity: 1,
        price: 249,
      },
      {
        productId: 'prod-2',
        productName: 'Rose Bouquet, 7 flowers',
        quantity: 1,
        price: 325,
      },
    ],
    createdAt: '2026-11-24T09:00:00Z',
  },
  {
    id: 'GVN-772910',
    customerName: 'Kavitha S.',
    customerPhone: '9447118822',
    customerEmail: 'kavitha.s@example.com',
    address: 'Expo Booth Handover, Lulu Atrium Stall #B14',
    city: 'Kochi',
    state: 'Kerala',
    pincode: '682024',
    status: 'Delivered',
    channel: 'walkin_expo',
    paymentMethod: 'cash',
    paymentStatus: 'Expo Cash / UPI',
    subtotal: 399,
    giftWrap: true,
    deliveryFee: 0,
    total: 399,
    promiseDate: '2026-11-22',
    adminNotes: 'Handover at festive expo stall. Paid via cash.',
    items: [
      {
        productId: 'prod-18',
        productName: 'Crochet Alligator Clips',
        quantity: 1,
        price: 150,
      },
      {
        productId: 'prod-12',
        productName: 'Resin Name Keychain',
        quantity: 1,
        price: 249,
        personalisation: {
          'Letter': 'K',
        },
      },
    ],
    createdAt: '2026-11-22T16:45:00Z',
  },
];

export const INITIAL_COUPONS: Coupon[] = [
  { code: 'GIVENTO10', discountType: 'percentage', discountValue: 10, minOrder: 499, isActive: true },
  { code: 'FIRSTLOVE', discountType: 'flat', discountValue: 50, minOrder: 299, isActive: true },
  { code: 'FESTIVEBOUQUET', discountType: 'flat', discountValue: 100, minOrder: 899, isActive: true },
];

export const INITIAL_REQUESTS: CustomRequest[] = [
  {
    id: 'req-1',
    customerName: 'Dr. Rehana S.',
    customerPhone: '9847012345',
    eventType: 'Wedding Favours',
    quantity: 60,
    budgetRange: '₹15,000 – ₹20,000',
    notes: 'Need 60 personalised gold flake resin keychains with Arabic initials for wedding welcome hampers.',
    status: 'Contacted',
    createdAt: '2026-11-22T11:00:00Z',
  },
  {
    id: 'req-2',
    customerName: 'Ananya Rao',
    customerPhone: '9123456789',
    eventType: 'Birthday Return Gifts',
    quantity: 25,
    budgetRange: '₹3,000 – ₹5,000',
    notes: 'Crochet daisy hair clip sets and miniature retro car toys for 5th birthday party.',
    status: 'New',
    createdAt: '2026-11-23T16:20:00Z',
  },
];

export const INITIAL_SUBCATEGORIES: Subcategory[] = [...DEFAULT_SUBCATEGORIES];

export const INITIAL_BOUQUET_SIZES: BouquetSize[] = [
  { id: 'size-sm', name: 'Petite Bouquet (Small)', maxPieces: 6, baseCharge: 0, description: 'Dainty arrangement, holds up to 6 pieces.', isActive: true, sortOrder: 1 },
  { id: 'size-md', name: 'Classic Bouquet (Medium)', maxPieces: 12, baseCharge: 0, description: 'Most loved studio size, holds up to 12 pieces.', isActive: true, sortOrder: 2 },
  { id: 'size-lg', name: 'Grand Statement (Large)', maxPieces: 20, baseCharge: 50, description: 'Lush celebration bouquet, holds up to 20 pieces.', isActive: true, sortOrder: 3 },
];

export const INITIAL_DECORATIONS: Decoration[] = [
  { id: 'dec-ribbon', name: 'Double Satin Ribbon Bow', price: 25, stock: 100, description: 'Hand-tied two-tone satin bow in gold & maroon.', isActive: true },
  { id: 'dec-lights', name: 'Warm Fairy Lights (Battery Included)', price: 49, stock: 45, description: 'Tiny twinkling warm wire lights entwined in flowers.', isActive: true },
  { id: 'dec-card', name: 'Handwritten Calligraphy Card in Wax Envelope', price: 30, stock: 200, description: 'Ink handwritten message on deckle-edge paper.', isActive: true },
  { id: 'dec-crown', name: 'Mini Golden Princess Crown Pick', price: 35, stock: 30, description: 'Cute sparkling golden topper charm.', isActive: true },
];

export const INITIAL_SHIPPING_RULES: ShippingRule[] = [
  { id: 'ship-local', name: 'Adirampattinam Express Local Delivery', region: 'local_adiram', baseCharge: 30, freeThreshold: 499, estimatedDays: 'Same-day or next-day', isActive: true, sortOrder: 1 },
  { id: 'ship-pickup', name: 'Direct Studio Pickup (Adirampattinam)', region: 'pickup', baseCharge: 0, freeThreshold: 0, estimatedDays: 'Ready in 2–4 hours', isActive: true, sortOrder: 2 },
  { id: 'ship-tn', name: 'Tamil Nadu Standard Express', region: 'tamil_nadu', baseCharge: 50, freeThreshold: 899, estimatedDays: '1–2 working days', isActive: true, sortOrder: 3 },
  { id: 'ship-all-india', name: 'Pan-India Insured Courier (Delhivery / DTDC)', region: 'interstate', baseCharge: 70, freeThreshold: 999, estimatedDays: '3–5 working days', isActive: true, sortOrder: 4 },
];

export const INITIAL_EXPENSES: Expense[] = [
  { id: 'exp-1', title: 'Floral Kraft Paper Rolls & Metallic Wires', category: 'raw_materials', amount: 1450, expenseDate: '2026-11-20', notes: 'Studio stock for bouquet wrap', createdAt: '2026-11-20T10:00:00Z' },
  { id: 'exp-2', title: 'Wax Seals & Brass Melting Spoons', category: 'studio_tools', amount: 890, expenseDate: '2026-11-21', notes: 'Burgundy wax beads and sealing stamps', createdAt: '2026-11-21T12:00:00Z' },
  { id: 'exp-3', title: 'Bubble Wrap & Rigid Courier Cartons', category: 'packaging', amount: 1200, expenseDate: '2026-11-22', notes: 'Protective packaging for pan-India courier parceling', createdAt: '2026-11-22T15:30:00Z' },
];

export const INITIAL_INVENTORY_TRANSACTIONS: InventoryTransaction[] = [
  { id: 'tx-1', itemType: 'product', itemId: 'prod-1', itemName: 'Sunflower Bouquet', changeQuantity: 20, reason: 'manual_restock', referenceId: 'Batch #401', createdAt: '2026-11-20T09:00:00Z' },
  { id: 'tx-2', itemType: 'wrapping_sheet', itemId: 's1', itemName: 'Black & gold wrapping sheet', changeQuantity: 15, reason: 'manual_restock', referenceId: 'Batch #S1', createdAt: '2026-11-20T09:30:00Z' },
  { id: 'tx-3', itemType: 'product', itemId: 'prod-1', itemName: 'Sunflower Bouquet', changeQuantity: -1, reason: 'order_confirmed', referenceId: 'GVN-330419', createdAt: '2026-11-24T09:00:00Z' },
];

export const INITIAL_CUSTOMIZATION_TYPES: CustomizationType[] = [
  { id: 'bouquet', code: 'bouquet', name: 'Build Your Own Bouquet', description: 'Custom flower, chocolate, photo and jewellery bouquets', isActive: true },
  { id: 'resin', code: 'resin', name: 'Resin Art & Keepsakes', description: 'Custom hand-poured keychains, bookmarks, coasters, trays', isActive: true },
  { id: 'frame', code: 'frame', name: 'Keepsake & Nikah Frames', description: 'Gold-foiled wedding vows, anniversary and Islamic verse frames', isActive: true },
  { id: 'hamper', code: 'hamper', name: 'Curated Gift Hampers', description: 'Bespoke gift boxes filled with treats, perfumes and keepsakes', isActive: true },
];

export const INITIAL_CUSTOMIZATION_OPTIONS: CustomizationOption[] = [
  { id: 'res-opt-kc', typeId: 'resin', groupName: 'product_type', name: 'Resin Initial Keychain', priceModifier: 199, stock: 50, isActive: true },
  { id: 'res-opt-bm', typeId: 'resin', groupName: 'product_type', name: 'Resin Floral Bookmark', priceModifier: 149, stock: 40, isActive: true },
  { id: 'res-opt-c2', typeId: 'resin', groupName: 'product_type', name: 'Coaster Set (Pair of 2)', priceModifier: 349, stock: 25, isActive: true },
  { id: 'res-opt-tt', typeId: 'resin', groupName: 'product_type', name: 'Trinket & Jewellery Tray', priceModifier: 399, stock: 20, isActive: true },
  { id: 'res-opt-pl', typeId: 'resin', groupName: 'product_type', name: 'Arabic Calligraphy Name Plaque', priceModifier: 499, stock: 15, isActive: true },
  { id: 'res-opt-pg', typeId: 'resin', groupName: 'product_type', name: 'Phone Grip Pop-Socket', priceModifier: 179, stock: 35, isActive: true },
  { id: 'res-shp-init', typeId: 'resin', groupName: 'shape', name: 'Letter Initial (A–Z)', priceModifier: 0, stock: 100, isActive: true },
  { id: 'res-shp-cir', typeId: 'resin', groupName: 'shape', name: 'Circle', priceModifier: 0, stock: 100, isActive: true },
  { id: 'res-shp-hrt', typeId: 'resin', groupName: 'shape', name: 'Heart', priceModifier: 0, stock: 100, isActive: true },
  { id: 'res-shp-sqr', typeId: 'resin', groupName: 'shape', name: 'Square', priceModifier: 0, stock: 100, isActive: true },
  { id: 'res-shp-geo', typeId: 'resin', groupName: 'shape', name: 'Raw Geode Edge', priceModifier: 30, stock: 40, isActive: true },
  { id: 'res-shp-arch', typeId: 'resin', groupName: 'shape', name: 'Boutique Arch', priceModifier: 40, stock: 30, isActive: true },
  { id: 'res-col-clr', typeId: 'resin', groupName: 'color_tint', name: 'Crystal Clear (Glass Effect)', priceModifier: 0, stock: 100, isActive: true },
  { id: 'res-col-pnk', typeId: 'resin', groupName: 'color_tint', name: 'Rose Quartz Blossom', priceModifier: 0, stock: 100, isActive: true },
  { id: 'res-col-emr', typeId: 'resin', groupName: 'color_tint', name: 'Emerald Seafoam', priceModifier: 0, stock: 100, isActive: true },
  { id: 'res-col-nvy', typeId: 'resin', groupName: 'color_tint', name: 'Royal Midnight Navy', priceModifier: 0, stock: 100, isActive: true },
  { id: 'res-col-amb', typeId: 'resin', groupName: 'color_tint', name: 'Sunset Amber', priceModifier: 0, stock: 100, isActive: true },
  { id: 'res-col-prl', typeId: 'resin', groupName: 'color_tint', name: 'Pearlescent Shimmer', priceModifier: 20, stock: 50, isActive: true },
  { id: 'res-flk-gld', typeId: 'resin', groupName: 'flakes', name: '24K Gold Foil Flakes', priceModifier: 20, stock: 100, isActive: true },
  { id: 'res-flk-rgd', typeId: 'resin', groupName: 'flakes', name: 'Rose Gold Leaf', priceModifier: 20, stock: 100, isActive: true },
  { id: 'res-flk-slv', typeId: 'resin', groupName: 'flakes', name: 'Silver Starlight Foil', priceModifier: 15, stock: 80, isActive: true },
  { id: 'res-flk-flw', typeId: 'resin', groupName: 'flakes', name: 'Real Pressed Wildflowers', priceModifier: 35, stock: 45, isActive: true },
  { id: 'res-pkg-pouch', typeId: 'resin', groupName: 'packaging', name: 'Velvet Drawstring Pouch', priceModifier: 0, stock: 200, isActive: true },
  { id: 'res-pkg-box', typeId: 'resin', groupName: 'packaging', name: 'Luxury Givento Gift Box', priceModifier: 45, stock: 60, isActive: true },
  { id: 'frm-stl-nikah', typeId: 'frame', groupName: 'occasion_style', name: 'Nikah & Wedding Vows Frame', priceModifier: 899, stock: 20, isActive: true },
  { id: 'frm-stl-anni', typeId: 'frame', groupName: 'occasion_style', name: 'Anniversary Celebration Frame', priceModifier: 799, stock: 25, isActive: true },
  { id: 'frm-stl-ayat', typeId: 'frame', groupName: 'occasion_style', name: 'Ayatul Kursi & Islamic Verse Frame', priceModifier: 699, stock: 30, isActive: true },
  { id: 'frm-stl-bday', typeId: 'frame', groupName: 'occasion_style', name: 'Birthday Keepsake Photo Frame', priceModifier: 649, stock: 30, isActive: true },
  { id: 'frm-stl-baby', typeId: 'frame', groupName: 'occasion_style', name: 'New Baby Birth Stats Frame', priceModifier: 749, stock: 20, isActive: true },
  { id: 'frm-sz-sm', typeId: 'frame', groupName: 'frame_size', name: '6×8 inches (Desk Stand)', priceModifier: 0, stock: 50, isActive: true },
  { id: 'frm-sz-md', typeId: 'frame', groupName: 'frame_size', name: '8×10 inches (Classic Wall & Desk)', priceModifier: 150, stock: 40, isActive: true },
  { id: 'frm-sz-lg', typeId: 'frame', groupName: 'frame_size', name: '10×12 inches (Grand Celebration Wall)', priceModifier: 300, stock: 25, isActive: true },
  { id: 'frm-fin-gld', typeId: 'frame', groupName: 'border_finish', name: 'Vintage Gold Foil', priceModifier: 0, stock: 60, isActive: true },
  { id: 'frm-fin-blk', typeId: 'frame', groupName: 'border_finish', name: 'Minimalist Matte Black', priceModifier: 0, stock: 60, isActive: true },
  { id: 'frm-fin-wd', typeId: 'frame', groupName: 'border_finish', name: 'Warm Scandinavian Wood', priceModifier: 50, stock: 35, isActive: true },
  { id: 'frm-fin-chm', typeId: 'frame', groupName: 'border_finish', name: 'Champagne Rose Gold', priceModifier: 50, stock: 30, isActive: true },
  { id: 'hmp-bx-ivory', typeId: 'hamper', groupName: 'box_style', name: 'Ivory Satin Ribbon Keepsake Box', priceModifier: 250, stock: 40, isActive: true },
  { id: 'hmp-bx-kraft', typeId: 'hamper', groupName: 'box_style', name: 'Rustic Kraft Box with Botanical Twine', priceModifier: 180, stock: 50, isActive: true },
  { id: 'hmp-bx-maroon', typeId: 'hamper', groupName: 'box_style', name: 'Signature Burgundy & Gold Luxury Trunk', priceModifier: 350, stock: 25, isActive: true },
  { id: 'hmp-rb-gld', typeId: 'hamper', groupName: 'ribbon_color', name: 'Antique Gold Satin', priceModifier: 0, stock: 100, isActive: true },
  { id: 'hmp-rb-mrn', typeId: 'hamper', groupName: 'ribbon_color', name: 'Deep Burgundy Velvet', priceModifier: 20, stock: 80, isActive: true },
  { id: 'hmp-rb-pnk', typeId: 'hamper', groupName: 'ribbon_color', name: 'Blush Pink Satin', priceModifier: 0, stock: 90, isActive: true },
  { id: 'hmp-rb-emr', typeId: 'hamper', groupName: 'ribbon_color', name: 'Emerald Forest Green', priceModifier: 0, stock: 70, isActive: true },
];

export const INITIAL_EXPOS: ExpoItem[] = [
  {
    id: 'expo-upcoming-1',
    status: 'upcoming',
    title: 'Saramandapam, Adirampattinam',
    presentedBy: 'Givento Studio Showcase',
    date: 'Upcoming · Dates soon',
    location: 'Saramandapam, Adirampattinam, Tamil Nadu',
    stallNumber: 'Stall No. 4',
    description:
      'Visit our live stall to explore handcrafted bouquets, Nikah frames, resin keepsakes, and stainless steel jewellery.',
    studioFeedback:
      'Preparing fresh custom gift assortments, new display setups, and live customisation samples.',
  },
  {
    id: 'expo-attended-1',
    status: 'attended',
    title: 'Expo at Adirampattinam',
    presentedBy: 'Adirampattinam Craft Pop-Up',
    date: 'Nov 5, 2026',
    location: 'Adirampattinam, Tamil Nadu',
    stallNumber: 'Stall No. 2',
    description:
      'Showcased custom chocolate bouquets, personalised resin keychains, and waterproof jewellery.',
    studioFeedback:
      'Wonderful turnout and warm local response—custom bouquets and stainless steel chains received the most interest.',
  },
];

export function resolveStoreExpos(expos?: ExpoItem[] | null): ExpoItem[] {
  return Array.isArray(expos) ? expos : INITIAL_EXPOS;
}

export const LEGACY_FESTIVAL_BANNER_TEXT =
  '🌸 Wedding & Surprise Season Orders are OPEN! Express handcrafted dispatch in 48 hours.';

export const PREVIOUS_EXPO_BANNER_TEXT =
  '✨ Upcoming Expo: Adirai Handcraft & Boutique Fair · Adirampattinam, Tamil Nadu — Tap for stall details →';

export const DEFAULT_UPCOMING_EXPO_BANNER_TEXT =
  '✨ Upcoming Expo: Saramandapam, Adirampattinam · Stall No. 4 — Tap for Expo details →';

/**
 * Upgrade legacy default banner copy to short Upcoming Expo text while preserving
 * any custom banner message edited in Admin.
 */
export function normalizeFestivalBanner(
  banner?: SiteSettings['festivalBanner'] | null
): SiteSettings['festivalBanner'] {
  const rawText = (banner?.text ?? '').trim();
  const text =
    !rawText || rawText === LEGACY_FESTIVAL_BANNER_TEXT || rawText === PREVIOUS_EXPO_BANNER_TEXT
      ? DEFAULT_UPCOMING_EXPO_BANNER_TEXT
      : rawText;
  return {
    enabled: banner?.enabled ?? true,
    text,
  };
}

export const INITIAL_SETTINGS: SiteSettings = {
  festivalBanner: {
    enabled: true,
    text: DEFAULT_UPCOMING_EXPO_BANNER_TEXT,
  },
  deliveryFeeRules: {
    freeDeliveryThreshold: 899,
    standardFee: 50,
  },
  builderSettings: {
    builderEnabled: true,
    maxPieces: 12,
  },
  websiteImages: {},
  expos: INITIAL_EXPOS,
  assistantConfig: DEFAULT_ASSISTANT_CONFIG,
};

export const INITIAL_PRODUCTS: Product[] = [...DEFAULT_PRODUCTS];
export const INITIAL_CATEGORIES: Category[] = [...DEFAULT_CATEGORIES];
export const INITIAL_REALMS: Realm[] = [...DEFAULT_REALMS];
export const INITIAL_WRAPPING_SHEETS: WrappingSheet[] = [...DEFAULT_WRAPPING_SHEETS];
export const INITIAL_BOUQUET_ITEMS: BouquetItem[] = [...DEFAULT_BOUQUET_ITEMS];

export function getAvailableStock(product: Pick<Product, 'stockQuantity' | 'inStock'>): number {
  if (typeof product.stockQuantity === 'number' && !Number.isNaN(product.stockQuantity)) {
    return Math.max(0, Math.floor(product.stockQuantity));
  }
  return product.inStock ? 15 : 0;
}

export function isProductOutOfStock(product: Pick<Product, 'stockQuantity' | 'inStock'>): boolean {
  return !product.inStock || getAvailableStock(product) <= 0;
}

export type StockConditionStatus = 'in_stock' | 'limited_stock' | 'out_of_stock';
export type StockConditionLabel = 'In Stock' | 'Limited Stock Only' | 'Out of Stock';

/** Return one of three storefront stock labels without exposing exact stock quantities. */
export function getStockCondition(product: Pick<Product, 'stockQuantity' | 'inStock'>): {
  status: StockConditionStatus;
  label: StockConditionLabel;
} {
  const stock = getAvailableStock(product);
  if (!product.inStock || stock <= 0) {
    return { status: 'out_of_stock', label: 'Out of Stock' };
  }
  if (stock <= 5) {
    return { status: 'limited_stock', label: 'Limited Stock Only' };
  }
  return { status: 'in_stock', label: 'In Stock' };
}

export function mergeColourVariant(
  variants: Product['variants'] | undefined,
  customColors: string[] | undefined
): NonNullable<Product['variants']> {
  const cleanOthers = (variants || []).filter(
    (v) => v.name.trim().toLowerCase() !== 'colour' && v.name.trim().toLowerCase() !== 'color'
  );
  const cleanColors = Array.from(new Set((customColors || []).map((c) => c.trim()).filter(Boolean)));
  if (cleanColors.length === 0) return cleanOthers;
  return [{ name: 'Colour', options: cleanColors }, ...cleanOthers];
}

export function mapRowToProduct(row: Record<string, unknown>): Product {
  const categoryId = String(row.category_id ?? row.categoryId ?? row.realmId ?? 'bouquets');
  const categoryName = String(row.category_name ?? row.categoryName ?? row.realmName ?? 'Bouquets');
  const rawStock = row.stock_quantity ?? row.stockQuantity;
  const stockQuantity = typeof rawStock === 'number' ? Math.max(0, rawStock) : rawStock != null ? Math.max(0, Number(rawStock)) : 15;
  const rawInStock = row.in_stock ?? row.inStock;
  const inStock = rawInStock === undefined ? stockQuantity > 0 : Boolean(rawInStock) && stockQuantity > 0;
  const priceType = String(row.price_type ?? row.priceType ?? 'fixed') as Product['priceType'];
  const rawVariants = Array.isArray(row.variants) ? (row.variants as NonNullable<Product['variants']>) : [];
  const colourVar = rawVariants.find((v) => {
    const n = v.name.trim().toLowerCase();
    return n === 'colour' || n === 'color';
  });
  const rawCustomColors = row.custom_colors ?? row.customColors;
  const customColors = Array.isArray(rawCustomColors)
    ? rawCustomColors.map(String).map((s) => s.trim()).filter(Boolean)
    : (colourVar?.options || []).map(String).map((s) => s.trim()).filter(Boolean);

  return {
    id: String(row.id),
    slug: String(row.slug || row.id),
    name: String(row.name || 'Untitled Craft'),
    categoryId,
    categoryName,
    realmId: String(row.realm_id ?? row.realmId ?? categoryId),
    realmName: String(row.realm_name ?? row.realmName ?? categoryName),
    subcategoryId: row.subcategory_id != null ? String(row.subcategory_id) : (typeof row.subcategoryId === 'string' ? row.subcategoryId : undefined),
    subcategoryName: row.subcategory_name != null ? String(row.subcategory_name) : (typeof row.subcategoryName === 'string' ? row.subcategoryName : undefined),
    priceType,
    price: row.price != null ? Number(row.price) : null,
    priceFrom: row.price_from != null ? Number(row.price_from) : (row.priceFrom != null ? Number(row.priceFrom) : undefined),
    priceTo: row.price_to != null ? Number(row.price_to) : (row.priceTo != null ? Number(row.priceTo) : undefined),
    originalPrice: row.original_price != null ? Number(row.original_price) : (row.originalPrice != null ? Number(row.originalPrice) : undefined),
    from: priceType === 'from' ? true : undefined,
    shortDescription: String(row.short_description ?? row.shortDescription ?? ''),
    description: String(row.description ?? row.short_description ?? ''),
    images: Array.isArray(row.images) ? row.images.map(String) : ['/images/sunflower-bouquet.svg'],
    badge: row.badge != null ? String(row.badge) : undefined,
    inStock,
    rating: row.rating != null ? Number(row.rating) : 4.9,
    reviewCount: row.review_count != null ? Number(row.review_count) : 24,
    featured: Boolean(row.featured),
    isNew: Boolean(row.is_new ?? row.isNew),
    isPersonalised: Boolean(row.is_personalised ?? row.isPersonalised),
    personalisationFields: Array.isArray(row.personalisation_fields ?? row.personalisationFields)
      ? ((row.personalisation_fields ?? row.personalisationFields) as Product['personalisationFields'])
      : [],
    variants: customColors.length > 0 ? mergeColourVariant(rawVariants, customColors) : rawVariants,
    tiltDeg: row.tilt_deg != null ? Number(row.tilt_deg) : (row.tiltDeg != null ? Number(row.tiltDeg) : 0),
    tapeColor: (row.tape_color ?? row.tapeColor ?? 'yellow') as Product['tapeColor'],
    storySnippet: row.story_snippet != null ? String(row.story_snippet) : undefined,
    isAiRecommendable: row.is_ai_recommendable !== undefined ? Boolean(row.is_ai_recommendable) : true,
    bouquetEnabled: Boolean(row.bouquet_enabled ?? row.bouquetEnabled),
    bouquetPrice: row.bouquet_price != null ? Number(row.bouquet_price) : (row.bouquetPrice != null ? Number(row.bouquetPrice) : undefined),
    bouquetGroup: (row.bouquet_group ?? row.bouquetGroup) as Product['bouquetGroup'],
    stockQuantity,
    artCategory: String(row.art_category ?? row.artCategory ?? 'bouquet'),
    colors: Array.isArray(row.colors) && row.colors.length >= 3 ? (row.colors as [string, string, string]) : ['#e0a93a', '#7cc4a6', '#e0607e'],
    customColors: customColors.length > 0 ? customColors : undefined,
  };
}

export function mapProductToRow(p: Product): Record<string, unknown> {
  const stock = getAvailableStock(p);
  const syncedVariants =
    p.customColors !== undefined ? mergeColourVariant(p.variants, p.customColors) : p.variants || [];
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category_id: p.categoryId || p.realmId || 'bouquets',
    category_name: p.categoryName || p.realmName || 'Bouquets',
    subcategory_id: p.subcategoryId || null,
    subcategory_name: p.subcategoryName || null,
    price_type: p.priceType || 'fixed',
    price: p.price ?? null,
    price_from: p.priceFrom ?? null,
    price_to: p.priceTo ?? null,
    original_price: p.originalPrice ?? null,
    short_description: p.shortDescription || '',
    description: p.description || '',
    images: p.images || ['/images/sunflower-bouquet.svg'],
    badge: p.badge || null,
    in_stock: stock > 0 && p.inStock !== false,
    featured: !!p.featured,
    is_new: !!p.isNew,
    is_personalised: !!p.isPersonalised,
    personalisation_fields: p.personalisationFields || [],
    variants: syncedVariants,
    tilt_deg: p.tiltDeg ?? 0,
    tape_color: p.tapeColor || 'yellow',
    story_snippet: p.storySnippet || null,
    is_ai_recommendable: p.isAiRecommendable ?? true,
    bouquet_enabled: !!p.bouquetEnabled,
    bouquet_price: p.bouquetPrice ?? null,
    bouquet_group: p.bouquetGroup || null,
    stock_quantity: stock,
    art_category: p.artCategory || 'bouquet',
    colors: p.colors || ['#e0a93a', '#7cc4a6', '#e0607e'],
    is_hidden: false,
    updated_at: new Date().toISOString(),
  };
}

export function mapRowToCategory(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    slug: String(row.slug || row.id),
    name: String(row.name || row.fantasy_name || row.plain_name || 'Category'),
    description: row.description != null ? String(row.description) : undefined,
    icon: row.icon != null ? String(row.icon) : '✨',
    sortOrder: row.sort_order != null ? Number(row.sort_order) : (row.sortOrder != null ? Number(row.sortOrder) : 1),
    isActive: row.is_active !== undefined ? Boolean(row.is_active) : (row.isActive !== undefined ? Boolean(row.isActive) : true),
    groupKey: row.group_key != null ? String(row.group_key) : (typeof row.groupKey === 'string' ? row.groupKey : 'more'),
    plainName: row.plain_name != null ? String(row.plain_name) : (typeof row.plainName === 'string' ? row.plainName : undefined),
    fantasyName: row.fantasy_name != null ? String(row.fantasy_name) : (typeof row.fantasyName === 'string' ? row.fantasyName : undefined),
    tagColor: (row.tag_color ?? row.tagColor) as Category['tagColor'],
    tiltDeg: row.tilt_deg != null ? Number(row.tilt_deg) : undefined,
    highlightItem: row.highlight_item != null ? String(row.highlight_item) : undefined,
  };
}

export function mapCategoryToRow(c: Category): Record<string, unknown> {
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    fantasy_name: c.fantasyName || c.name,
    plain_name: c.plainName || c.name,
    description: c.description || null,
    icon: c.icon || '🎀',
    sort_order: c.sortOrder ?? 1,
    is_active: c.isActive !== false,
    group_key: c.groupKey || 'more',
    tag_color: c.tagColor || 'peach',
    tilt_deg: c.tiltDeg ?? 0,
    highlight_item: c.highlightItem || null,
  };
}

export function mapRowToCoupon(row: Record<string, unknown>): Coupon {
  return {
    code: String(row.code || '').toUpperCase(),
    discountType: row.discount_type === 'flat' || row.discountType === 'flat' ? 'flat' : 'percentage',
    discountValue: Number(row.discount_value ?? row.discountValue ?? 0),
    minOrder: Number(row.min_order_amount ?? row.minOrder ?? 0),
    isActive: row.is_active !== undefined ? Boolean(row.is_active) : (row.isActive !== undefined ? Boolean(row.isActive) : true),
  };
}

export function mapCouponToRow(c: Coupon): Record<string, unknown> {
  return {
    code: c.code.toUpperCase(),
    discount_type: c.discountType,
    discount_value: c.discountValue,
    min_order_amount: c.minOrder,
    is_active: c.isActive,
  };
}
