import { NextRequest, NextResponse } from 'next/server';
import { getSubscriptions, sendPushNotification } from '@/lib/push';
import { getTodaysPicks } from '@/lib/aggregator';
import { City } from '@/types';

// POST to manually trigger push, or set up a cron job to call this endpoint
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { city = 'kuala-lumpur' } = await req.json().catch(() => ({}));
  const picks = await getTodaysPicks(city as City);

  if (picks.length === 0) {
    return NextResponse.json({ sent: 0, message: 'No events today' });
  }

  const top = picks[0];
  const subs = getSubscriptions();

  await Promise.allSettled(
    subs.map((sub) =>
      sendPushNotification(sub, {
        title: `🎉 JomCuti Pick for Today!`,
        body: `${top.title} — from RM${top.lowestPrice}`,
        url: `/explore?city=${city}`,
      })
    )
  );

  return NextResponse.json({ sent: subs.length, event: top.title });
}
