import { NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '../../../lib/adminAuth';
import { serverStore } from '../../../lib/serverStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const authenticated = await isAdminRequestAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const users = await serverStore.getUsers();
  return NextResponse.json({ users }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      email?: string;
      fullName?: string;
      phone?: string;
      role?: 'customer' | 'admin';
      cartCount?: number;
      wishlistCount?: number;
    };

    const email = (body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 });
    }

    const saved = await serverStore.upsertUser({
      id: (body.id || '').trim() || `usr-${Date.now()}`,
      email,
      fullName: body.fullName,
      phone: body.phone,
      role: body.role === 'admin' ? 'admin' : 'customer',
      cartCount: typeof body.cartCount === 'number' ? body.cartCount : undefined,
      wishlistCount: typeof body.wishlistCount === 'number' ? body.wishlistCount : undefined,
    });

    return NextResponse.json({ user: saved });
  } catch {
    return NextResponse.json({ error: 'Failed to record user.' }, { status: 500 });
  }
}
