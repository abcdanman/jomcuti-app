import { NextRequest, NextResponse } from 'next/server';
import { addSubscription, removeSubscription } from '@/lib/push';
import { PushSubscriptionData } from '@/types';

export async function POST(req: NextRequest) {
  const body: unknown = await req.json().catch(() => null);
  if (!isValidSubscription(body)) {
    return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 });
  }
  if (!addSubscription(body)) {
    return NextResponse.json({ error: 'Subscription capacity reached' }, { status: 503 });
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== 'object' || !('endpoint' in body) || typeof body.endpoint !== 'string') {
    return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 });
  }
  removeSubscription(body.endpoint);
  return NextResponse.json({ success: true });
}

function isValidSubscription(value: unknown): value is PushSubscriptionData {
  if (!value || typeof value !== 'object') return false;
  const subscription = value as Partial<PushSubscriptionData>;
  if (!subscription.endpoint || subscription.endpoint.length > 2_048) return false;
  if (!subscription.keys?.p256dh || !subscription.keys.auth) return false;
  if (subscription.keys.p256dh.length > 512 || subscription.keys.auth.length > 512) return false;

  try {
    return new URL(subscription.endpoint).protocol === 'https:';
  } catch {
    return false;
  }
}
