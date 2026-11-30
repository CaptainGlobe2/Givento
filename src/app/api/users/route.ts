import { NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '../../../lib/adminAuth';
import { db, type CustomerUser } from '../../../lib/database';

// Server-side in-memory store as an additional resilience layer when Supabase table is not yet migrated
const serverUsersMap = new Map<string, CustomerUser>();

export async function GET() {
  const authenticated = await isAdminRequestAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const dbUsers = await db.getCustomerUsers();
  const merged = new Map<string, CustomerUser>();

  for (const u of serverUsersMap.values()) {
    merged.set(u.email.toLowerCase(), u);
  }
  for (const u of dbUsers) {
    merged.set(u.email.toLowerCase(), u);
  }

  const users = Array.from(merged.values()).sort(
    (a, b) => new Date(b.lastLoginAt).getTime() - new Date(a.lastLoginAt).getTime()
  );

  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      email?: string;
      fullName?: string;
      phone?: string;
      role?: 'customer' | 'admin';
    };

    const email = (body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 });
    }

    const saved = await db.upsertCustomerUser({
      id: (body.id || '').trim() || `usr-${Date.now()}`,
      email,
      fullName: body.fullName,
      phone: body.phone,
      role: body.role === 'admin' ? 'admin' : 'customer',
    });

    if (saved) {
      serverUsersMap.set(saved.email.toLowerCase(), saved);
    }

    return NextResponse.json({ user: saved });
  } catch {
    return NextResponse.json({ error: 'Failed to record user.' }, { status: 500 });
  }
}
