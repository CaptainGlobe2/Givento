import { IS_GIFT_ASSISTANT_LIVE } from './assistantDefaults';
import { AdminOrder, SiteSettings } from './storeTypes';

export function sanitizePublicSettings(settings: SiteSettings): SiteSettings {
  return {
    festivalBanner: settings.festivalBanner,
    deliveryFeeRules: settings.deliveryFeeRules,
    builderSettings: settings.builderSettings,
    customStudioConfig: settings.customStudioConfig,
    websiteImages: settings.websiteImages,
    expos: settings.expos,
    ...(IS_GIFT_ASSISTANT_LIVE && settings.assistantConfig
      ? { assistantConfig: settings.assistantConfig }
      : {}),
  };
}

function maskPersonName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Customer';
  return parts
    .map((part) => (part.length <= 1 ? '*' : `${part[0]}${'*'.repeat(Math.min(4, part.length - 1))}`))
    .join(' ');
}

export function maskPhoneNumber(phone?: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '******';
  if (digits.length <= 4) return '****';
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export function phonesMatch(a?: string | null, b?: string | null): boolean {
  const da = (a || '').replace(/\D/g, '');
  const db = (b || '').replace(/\D/g, '');
  if (!da || !db) return false;
  if (da === db) return true;
  if (da.length >= 10 && db.length >= 10) {
    return da.slice(-10) === db.slice(-10);
  }
  return false;
}

export function sanitizeOrderForPublicTracking(
  order: AdminOrder,
  hasVerifiedOwnership: boolean
): AdminOrder & { isMasked?: boolean } {
  const safeItems = (order.items || []).map((it) => ({
    ...it,
    personalisation: hasVerifiedOwnership ? it.personalisation : undefined,
    customizationDetails: hasVerifiedOwnership ? it.customizationDetails : undefined,
  }));

  return {
    id: order.id,
    customerName: hasVerifiedOwnership ? order.customerName : maskPersonName(order.customerName),
    customerPhone: hasVerifiedOwnership ? order.customerPhone : maskPhoneNumber(order.customerPhone),
    customerEmail: hasVerifiedOwnership ? order.customerEmail : undefined,
    address: hasVerifiedOwnership
      ? order.address
      : `Protected destination (${order.city}, ${order.state} - ${order.pincode})`,
    city: order.city,
    state: order.state,
    pincode: order.pincode,
    status: order.status,
    channel: order.channel,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paymentMode: order.paymentMode,
    razorpayMethod: order.razorpayMethod,
    subtotal: order.subtotal,
    discount: order.discount,
    giftWrap: order.giftWrap,
    giftNote: hasVerifiedOwnership ? order.giftNote : undefined,
    sendAsGift: order.sendAsGift,
    recipientName: hasVerifiedOwnership ? order.recipientName : undefined,
    recipientPhone: undefined,
    deliveryFee: order.deliveryFee,
    deliveryRule: order.deliveryRule,
    total: order.total,
    items: safeItems,
    trackingNumber: order.trackingNumber,
    trackingCourier: order.trackingCourier,
    trackingUrl: order.trackingUrl,
    promiseDate: order.promiseDate,
    adminNotes: undefined,
    razorpayOrderId: undefined,
    razorpayPaymentId: undefined,
    createdAt: order.createdAt,
    isMasked: !hasVerifiedOwnership,
  };
}
