import { NextResponse } from 'next/server';
import { serverStore } from '../../../../lib/serverStore';
import { encryptApiPayload } from '../../../../lib/networkCrypto';
import type { Coupon } from '../../../../lib/storeTypes';

export const dynamic = 'force-dynamic';

function resolveFallbackCoupon(code: string): Coupon | null {
  if (code === 'GIVENTO10' || code === 'SWEET10') {
    return { code, discountType: 'percentage', discountValue: 10, minOrder: 499, isActive: true };
  }
  if (code === 'FIRSTLOVE') {
    return { code, discountType: 'flat', discountValue: 50, minOrder: 299, isActive: true };
  }
  if (code === 'FESTIVEBOUQUET') {
    return { code, discountType: 'flat', discountValue: 100, minOrder: 899, isActive: true };
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      code?: unknown;
      subtotal?: unknown;
    };
    const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
    const subtotal = Math.max(0, Number(body?.subtotal) || 0);

    if (!code) {
      return NextResponse.json(
        await encryptApiPayload({ valid: false, error: 'Please enter a promo code.' }),
        { status: 400 }
      );
    }

    const coupons = await serverStore.getCoupons();
    const matchedDb = coupons.find((c) => c.code.trim().toUpperCase() === code);
    const coupon = matchedDb || resolveFallbackCoupon(code);

    if (!coupon) {
      return NextResponse.json(
        await encryptApiPayload({
          valid: false,
          error: 'Invalid coupon code. Please verify and try again.',
        })
      );
    }

    if (!coupon.isActive) {
      return NextResponse.json(
        await encryptApiPayload({
          valid: false,
          error: `Coupon code "${coupon.code}" is currently inactive or disabled.`,
        })
      );
    }

    if (coupon.minOrder && subtotal < coupon.minOrder) {
      return NextResponse.json(
        await encryptApiPayload({
          valid: false,
          error: `Minimum order of ₹${coupon.minOrder} required for ${coupon.code}. Your cart items total is ₹${subtotal}.`,
        })
      );
    }

    const discount =
      coupon.discountType === 'percentage'
        ? Math.round((subtotal * coupon.discountValue) / 100)
        : Math.min(subtotal, coupon.discountValue);

    const label =
      coupon.discountType === 'percentage'
        ? `${coupon.discountValue}% OFF`
        : `₹${coupon.discountValue} OFF`;

    return NextResponse.json(
      await encryptApiPayload({
        valid: true,
        coupon: {
          code: coupon.code.toUpperCase(),
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          minOrder: coupon.minOrder || 0,
          discount,
          label,
        },
      }),
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      await encryptApiPayload({ valid: false, error: 'Unable to validate coupon.' }),
      { status: 400 }
    );
  }
}
