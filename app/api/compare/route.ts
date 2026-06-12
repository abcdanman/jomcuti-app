import { NextRequest, NextResponse } from 'next/server';
import { getAggregatedEvents } from '@/lib/aggregator';
import { City } from '@/types';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const id = searchParams.get('id');
  const city = (searchParams.get('city') || 'kuala-lumpur') as City;

  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  try {
    const events = await getAggregatedEvents(city);
    const event = events.find((e) => e.id === id);
    if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

    const sorted = [...event.listings].sort((a, b) => a.price - b.price);
    return NextResponse.json({ event: { ...event, listings: sorted } });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
