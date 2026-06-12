import { NextRequest, NextResponse } from 'next/server';
import { addSubscription } from '@/lib/push';
import { PushSubscriptionData } from '@/types';

export async function POST(req: NextRequest) {
  const body: PushSubscriptionData = await req.json();
  if (!body.endpoint || !body.keys) {
    return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 });
  }
  addSubscription(body);
  return NextResponse.json({ success: true });
}
