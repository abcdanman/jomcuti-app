'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';
const subscribeToClient = () => () => undefined;

export default function PushNotificationButton() {
  const isClient = useSyncExternalStore(subscribeToClient, () => true, () => false);
  const [permission, setPermission] = useState<NotificationPermission>(
    () => typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadSubscription() {
      try {
        if (!('serviceWorker' in navigator)) return;
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) return;
        const sub = await reg.pushManager.getSubscription();
        if (active) setSubscribed(!!sub);
      } catch {
        if (active) setError('Unable to check notification status.');
      }
    }

    void loadSubscription();
    return () => { active = false; };
  }, []);

  async function subscribe() {
    if (!VAPID_PUBLIC_KEY) {
      setError('Daily notifications are not configured yet.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== 'granted') return;

      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY).buffer as ArrayBuffer,
      });

      const response = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!response.ok) {
        await sub.unsubscribe();
        throw new Error('Unable to save notification subscription.');
      }

      setSubscribed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to enable notifications.');
    } finally {
      setLoading(false);
    }
  }

  async function unsubscribe() {
    setLoading(true);
    setError('');
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await fetch('/api/push/subscribe', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          });
          await sub.unsubscribe();
        }
      }
      setSubscribed(false);
    } catch {
      setError('Unable to turn off notifications. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (!isClient || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return null;

  return (
    <div>
      <button
        type="button"
        onClick={subscribed ? unsubscribe : subscribe}
        disabled={loading || permission === 'denied'}
        className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
          subscribed
            ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'
            : 'bg-indigo-600 text-white hover:bg-indigo-700'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {loading ? '⏳' : subscribed ? '🔔 Notifications On' : '🔔 Notify Me Daily'}
      </button>
      {error && <p className="mt-2 max-w-56 text-xs text-indigo-100" role="alert">{error}</p>}
    </div>
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}
