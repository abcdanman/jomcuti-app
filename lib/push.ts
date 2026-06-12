import { PushSubscriptionData } from '@/types';

// In-memory subscription store (use Redis/DB in production)
const subscriptions: PushSubscriptionData[] = [];

export function addSubscription(sub: PushSubscriptionData) {
  const exists = subscriptions.some((s) => s.endpoint === sub.endpoint);
  if (!exists) subscriptions.push(sub);
}

export function getSubscriptions(): PushSubscriptionData[] {
  return subscriptions;
}

export async function sendPushNotification(
  subscription: PushSubscriptionData,
  payload: { title: string; body: string; url?: string }
) {
  try {
    const webpush = await import('web-push');
    webpush.setVapidDetails(
      'mailto:danishiman94@gmail.com',
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '',
      process.env.VAPID_PRIVATE_KEY || ''
    );
    await webpush.sendNotification(
      subscription as unknown as Parameters<typeof webpush.sendNotification>[0],
      JSON.stringify(payload)
    );
  } catch (err) {
    console.error('[Push] Failed to send notification:', err);
  }
}
