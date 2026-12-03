export type RazorpayMode = 'test' | 'live';

export interface RazorpayOrderMeta {
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paymentMode?: RazorpayMode;
  razorpayMethod?: string;
}

export function isRazorpayPlaceholderKey(keyId?: string | null): boolean {
  const k = (keyId || '').trim();
  return !k || k.includes('yourkey') || k.includes('replace_me');
}

export function isRazorpayPlaceholderSecret(secret?: string | null): boolean {
  const s = (secret || '').trim();
  return !s || s.includes('your_secret') || s.includes('replace_me');
}

export function getRazorpayModeFromKey(keyId?: string | null): RazorpayMode {
  return (keyId || '').trim().startsWith('rzp_live_') ? 'live' : 'test';
}

const PUBLIC_KEY_ENV = 'NEXT_PUBLIC_RAZORPAY_KEY_ID';
const SERVER_KEY_ENV = 'RAZORPAY_KEY_ID';
const SERVER_SECRET_ENV = 'RAZORPAY_KEY_SECRET';

export function getRazorpayServerStatus() {
  const keyId = (
    process.env[SERVER_KEY_ENV] ||
    process.env[PUBLIC_KEY_ENV] ||
    ''
  ).trim();
  const keySecret = (process.env[SERVER_SECRET_ENV] || '').trim();
  const hasKeyId = !isRazorpayPlaceholderKey(keyId);
  const hasSecret = !isRazorpayPlaceholderSecret(keySecret);
  return {
    keyId: hasKeyId ? keyId : '',
    mode: getRazorpayModeFromKey(keyId),
    hasKeyId,
    hasSecret,
    ready: hasKeyId && hasSecret,
  };
}

export function extractRazorpayErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === 'object') {
    const maybe = error as {
      description?: unknown;
      message?: unknown;
      error?: { description?: unknown; reason?: unknown; code?: unknown };
    };
    if (typeof maybe.error?.description === 'string' && maybe.error.description.trim()) {
      return maybe.error.description.trim();
    }
    if (typeof maybe.description === 'string' && maybe.description.trim()) {
      return maybe.description.trim();
    }
    if (typeof maybe.message === 'string' && maybe.message.trim()) {
      return maybe.message.trim();
    }
  }
  return fallback;
}

export function formatRazorpayAdminNotes(meta: RazorpayOrderMeta): string {
  const modeTag = meta.paymentMode === 'live' ? 'LIVE' : 'TEST';
  const parts = [`Paid Online via Razorpay [${modeTag}]`];
  if (meta.razorpayMethod) {
    parts.push(`Method: ${meta.razorpayMethod.toUpperCase()}`);
  }
  if (meta.razorpayOrderId) {
    parts.push(`RZP Order: ${meta.razorpayOrderId}`);
  }
  if (meta.razorpayPaymentId) {
    parts.push(`Payment: ${meta.razorpayPaymentId}`);
  }
  return parts.join(' | ');
}

export function parseRazorpayAdminNotes(notes?: string | null): RazorpayOrderMeta {
  if (!notes) return {};
  const out: RazorpayOrderMeta = {};

  if (notes.includes('[LIVE]') || /live mode/i.test(notes)) {
    out.paymentMode = 'live';
  } else if (notes.includes('[TEST]') || /test mode/i.test(notes) || notes.includes('Paid Online via Razorpay')) {
    out.paymentMode = 'test';
  }

  const orderMatch = notes.match(/(?:RZP\s+)?Order:\s*(order_[A-Za-z0-9_]+)/i);
  if (orderMatch?.[1]) out.razorpayOrderId = orderMatch[1];

  const payMatch = notes.match(/Payment:\s*(pay_[A-Za-z0-9_]+)/i);
  if (payMatch?.[1]) out.razorpayPaymentId = payMatch[1];

  const methodMatch = notes.match(/Method:\s*([A-Za-z0-9_+/-]+)/i);
  if (methodMatch?.[1]) out.razorpayMethod = methodMatch[1];

  return out;
}
