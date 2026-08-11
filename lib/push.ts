import { PushSubscriptionData } from '@/types';

// In-memory storage is suitable for local demos. Use a database in production.
const subscriptions = new Map<string, PushSubscriptionData>();
const MAX_SUBSCRIPTIONS = 10_000;

export function addSubscription(sub: PushSubscriptionData): boolean {
  if (!subscriptions.has(sub.endpoint) && subscriptions.size >= MAX_SUBSCRIPTIONS) return false;
  subscriptions.set(sub.endpoint, sub);
  return true;
}

export function removeSubscription(endpoint: string): void {
  subscriptions.delete(endpoint);
}

export function getSubscriptions(): PushSubscriptionData[] {
  return [...subscriptions.values()];
}

export async function sendPushNotification(
  subscription: PushSubscriptionData,
  payload: { title: string; body: string; url?: string }
): Promise<'sent' | 'expired' | 'failed'> {
  try {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    if (!publicKey || !privateKey) return 'failed';

    const webpush = await import('web-push');
    webpush.setVapidDetails(
      'mailto:danishiman94@gmail.com',
      publicKey,
      privateKey,
    );
    await webpush.sendNotification(
      subscription as unknown as Parameters<typeof webpush.sendNotification>[0],
      JSON.stringify(payload)
    );
    return 'sent';
  } catch (err) {
    const statusCode = typeof err === 'object' && err && 'statusCode' in err ? Number(err.statusCode) : 0;
    if (statusCode === 404 || statusCode === 410) return 'expired';
    console.error('[Push] Failed to send notification');
    return 'failed';
  }
}
