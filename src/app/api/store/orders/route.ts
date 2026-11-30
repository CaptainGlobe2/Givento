import { NextResponse } from 'next/server';
import { serverStore } from '../../../../lib/serverStore';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id')?.trim();
  const email = searchParams.get('email')?.trim();
  const phone = searchParams.get('phone')?.trim();

  if (id) {
    const order = await serverStore.getOrderById(id);
    return NextResponse.json({ order }, { headers: { 'Cache-Control': 'no-store' } });
  }

  if (email || phone) {
    const orders = await serverStore.getUserOrders(email, phone);
    return NextResponse.json({ orders }, { headers: { 'Cache-Control': 'no-store' } });
  }

  return NextResponse.json({ orders: [] }, { headers: { 'Cache-Control': 'no-store' } });
}
