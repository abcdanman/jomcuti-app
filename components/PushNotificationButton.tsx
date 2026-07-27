'use client';
import { useState, useEffect } from 'react';

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';

export default function PushNotificationButton() {
  const [permission, setPermission] = useState<NotificationPermission>(
    () => typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSubscription() {
      if (!('serviceWorker' in navigator)) return;
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return;
      const sub = await reg.pushManager.getSubscription();
      if (active) setSubscribed(!!sub);
    }

    void loadSubscription();
    return () => { active = false; };
  }, []);

  async function subscribe() {
    if (!VAPID_PUBLIC_KEY) {
      alert('Push notifications require VAPID keys to be configured. See .env.local setup.');
      return;
    }

    setLoading(true);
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

      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub.toJSON()),
      });

      setSubscribed(true);
    } catch (err) {
      console.error('Push subscribe failed:', err);
    } finally {
      setLoading(false);
    }
  }

  async function unsubscribe() {
    setLoading(true);
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) {
      const sub = await reg.pushManager.getSubscription();
      await sub?.unsubscribe();
    }
    setSubscribed(false);
    setLoading(false);
  }

  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;

  return (
    <button
      onClick={subscribed ? unsubscribe : subscribe}
      disabled={loading || permission === 'denied'}
      className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
        subscribed
          ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'
          : 'bg-indigo-600 text-white hover:bg-indigo-700'
      } disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      {loading ? '⏳' : subscribed ? '🔔 Notified' : '🔔 Notify Me Daily'}
    </button>
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}
