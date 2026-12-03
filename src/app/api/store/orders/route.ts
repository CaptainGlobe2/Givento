import { NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '../../../../lib/adminAuth';
import { encryptApiPayload } from '../../../../lib/networkCrypto';
import { phonesMatch, sanitizeOrderForPublicTracking } from '../../../../lib/publicSanitizers';
import { serverStore } from '../../../../lib/serverStore';
import { supabaseServer } from '../../../../lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

async function resolveAuthenticatedCustomer(request: Request): Promise<{
  email?: string;
  phone?: string;
} | null> {
  const authHeader = request.headers.get('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  if (!token || !supabaseServer) return null;

  try {
    const { data, error } = await supabaseServer.auth.getUser(token);
    if (error || !data?.user) return null;
    const meta = (data.user.user_metadata || {}) as Record<string, unknown>;
    return {
      email: data.user.email?.trim().toLowerCase(),
      phone: typeof meta.phone === 'string' ? meta.phone.trim() : undefined,
    };
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id')?.trim();
  const phoneParam = searchParams.get('phone')?.trim();
  const emailParam = searchParams.get('email')?.trim().toLowerCase();

  const [isAdmin, authUser] = await Promise.all([
    isAdminRequestAuthenticated(),
    resolveAuthenticatedCustomer(request),
  ]);

  if (id) {
    const order = await serverStore.getOrderById(id);
    if (!order) {
      return NextResponse.json(
        await encryptApiPayload({ order: null }),
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const emailMatchesUser =
      Boolean(authUser?.email) &&
      Boolean(order.customerEmail) &&
      order.customerEmail!.trim().toLowerCase() === authUser!.email;
    const phoneMatchesUser = Boolean(authUser?.phone) && phonesMatch(order.customerPhone, authUser!.phone);
    const phoneParamMatches = Boolean(phoneParam) && phonesMatch(order.customerPhone, phoneParam);
    const emailParamMatches =
      Boolean(emailParam) &&
      Boolean(order.customerEmail) &&
      order.customerEmail!.trim().toLowerCase() === emailParam &&
      emailMatchesUser;

    const verifiedOwnership =
      isAdmin || emailMatchesUser || phoneMatchesUser || phoneParamMatches || emailParamMatches;

    return NextResponse.json(
      await encryptApiPayload({
        order: sanitizeOrderForPublicTracking(order, verifiedOwnership),
      }),
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // History lookup by email/phone strictly requires Admin or verified customer JWT matching the identity
  if (!isAdmin && !authUser) {
    return NextResponse.json(
      await encryptApiPayload({ orders: [], error: 'Sign in required to view order history.' }),
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const targetEmail = isAdmin ? emailParam : authUser?.email;
  const targetPhone = isAdmin ? phoneParam : authUser?.phone;

  if (targetEmail || targetPhone) {
    const orders = await serverStore.getUserOrders(targetEmail, targetPhone);
    return NextResponse.json(
      await encryptApiPayload({
        orders: orders.map((o) => sanitizeOrderForPublicTracking(o, true)),
      }),
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    await encryptApiPayload({ orders: [] }),
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
