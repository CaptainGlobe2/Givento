import { NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '../../../lib/adminAuth';
import { encryptApiPayload } from '../../../lib/networkCrypto';
import { serverStore } from '../../../lib/serverStore';
import { supabaseServer } from '../../../lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET() {
  const authenticated = await isAdminRequestAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const users = await serverStore.getUsers();
  return NextResponse.json(
    await encryptApiPayload({ users }),
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      email?: string;
      fullName?: string;
      phone?: string;
      cartCount?: number;
      wishlistCount?: number;
    };

    let email = (body.email || '').trim().toLowerCase();
    let userId = (body.id || '').trim();

    // If a Supabase Bearer token is provided, bind identity to verified JWT user
    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
    if (token && supabaseServer) {
      const { data } = await supabaseServer.auth.getUser(token);
      if (data?.user?.email) {
        email = data.user.email.trim().toLowerCase();
        userId = data.user.id;
      }
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 });
    }

    await serverStore.upsertUser({
      id: userId || `usr-${Date.now()}`,
      email,
      fullName: body.fullName,
      phone: body.phone,
      role: 'customer',
      cartCount: typeof body.cartCount === 'number' ? body.cartCount : undefined,
      wishlistCount: typeof body.wishlistCount === 'number' ? body.wishlistCount : undefined,
    });

    return NextResponse.json(await encryptApiPayload({ ok: true }));
  } catch {
    return NextResponse.json({ error: 'Failed to record user.' }, { status: 500 });
  }
}
