import { NextRequest, NextResponse } from 'next/server';
import { getAggregatedEvents } from '@/lib/aggregator';
import { City } from '@/types';
import { compareListingsByPrice } from '@/lib/event-logic';
import { CITIES, isOneOf } from '@/lib/options';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const id = searchParams.get('id');
  const cityParam = searchParams.get('city');

  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  if (id.length > 200) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  if (cityParam && !isOneOf(cityParam, CITIES)) {
    return NextResponse.json({ error: 'Unsupported city' }, { status: 400 });
  }
  const city: City = isOneOf(cityParam, CITIES) ? cityParam : 'kuala-lumpur';

  try {
    const events = await getAggregatedEvents(city);
    const event = events.find((e) => e.id === id);
    if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

    const sorted = [...event.listings].sort(compareListingsByPrice);
    return NextResponse.json({ event: { ...event, listings: sorted } });
  } catch (err) {
    console.error('[Compare API] Failed to fetch event', err);
    return NextResponse.json({ error: 'Failed to fetch event' }, { status: 500 });
  }
}
