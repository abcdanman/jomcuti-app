import { NextRequest, NextResponse } from 'next/server';
import { getAggregatedEvents, applyFilters } from '@/lib/aggregator';
import { City, FilterState } from '@/types';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const city = (searchParams.get('city') || 'kuala-lumpur') as City;
  const category = searchParams.get('category') as FilterState['category'] | null;
  const sortBy = (searchParams.get('sort') || 'date') as FilterState['sortBy'];
  const dateFilter = (searchParams.get('date') || 'all') as FilterState['dateFilter'];
  const maxPrice = Number(searchParams.get('maxPrice') || 0);

  try {
    const events = await getAggregatedEvents(city);
    const filtered = applyFilters(events, {
      category: category || 'all',
      sortBy,
      dateFilter,
      maxPrice,
    });

    return NextResponse.json({ events: filtered, total: filtered.length }, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' },
    });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch events', details: String(err) }, { status: 500 });
  }
}
