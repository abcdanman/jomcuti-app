import { NextRequest, NextResponse } from 'next/server';
import { getSubscriptions, removeSubscription, sendPushNotification } from '@/lib/push';
import { getTodaysPicks } from '@/lib/aggregator';
import { City } from '@/types';
import { CITIES, isOneOf } from '@/lib/options';

// POST to manually trigger push, or set up a cron job to call this endpoint
export async function POST(req: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Push delivery is not configured' }, { status: 503 });
  }
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body: unknown = await req.json().catch(() => ({}));
  const requestedCity = body && typeof body === 'object' && 'city' in body ? String(body.city) : 'kuala-lumpur';
  if (!isOneOf(requestedCity, CITIES)) {
    return NextResponse.json({ error: 'Unsupported city' }, { status: 400 });
  }
  const city: City = requestedCity;
  const picks = await getTodaysPicks(city);

  if (picks.length === 0) {
    return NextResponse.json({ sent: 0, message: 'No events today' });
  }

  const top = picks[0];
  const subs = getSubscriptions();

  const results = await Promise.all(
    subs.map((sub) =>
      sendPushNotification(sub, {
        title: `🎉 JomCuti Pick for Today!`,
        body: `${top.title} — from RM${top.lowestPrice}`,
        url: `/explore?city=${city}`,
      })
    )
  );

  results.forEach((result, index) => {
    if (result === 'expired') removeSubscription(subs[index].endpoint);
  });

  return NextResponse.json({
    sent: results.filter((result) => result === 'sent').length,
    failed: results.filter((result) => result === 'failed').length,
    removed: results.filter((result) => result === 'expired').length,
    event: top.title,
  });
}
