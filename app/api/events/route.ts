import { NextRequest, NextResponse } from 'next/server';
import { getAggregatedEvents, applyFilters } from '@/lib/aggregator';
import { City, FilterState } from '@/types';
import { CATEGORIES, CITIES, DATE_FILTERS, EVENT_SORTS, cleanSearch, isOneOf, parseBoundedNumber } from '@/lib/options';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const cityParam = searchParams.get('city');
  const categoryParam = searchParams.get('category');
  const sortParam = searchParams.get('sort');
  const dateParam = searchParams.get('date');

  if (cityParam && !isOneOf(cityParam, CITIES)) {
    return NextResponse.json({ error: 'Unsupported city' }, { status: 400 });
  }

  const city: City = isOneOf(cityParam, CITIES) ? cityParam : 'kuala-lumpur';
  const category: FilterState['category'] = categoryParam === 'all' || isOneOf(categoryParam, CATEGORIES) ? categoryParam : 'all';
  const sortBy: FilterState['sortBy'] = isOneOf(sortParam, EVENT_SORTS) ? sortParam : 'date';
  const dateFilter: FilterState['dateFilter'] = isOneOf(dateParam, DATE_FILTERS) ? dateParam : 'all';
  const maxPrice = parseBoundedNumber(searchParams.get('maxPrice'), 0, 0, 10_000);
  const search = cleanSearch(searchParams.get('q'));

  try {
    const events = await getAggregatedEvents(city);
    const filtered = applyFilters(events, {
      category: category || 'all',
      sortBy,
      dateFilter,
      maxPrice,
      search,
    });

    const sampleCount = filtered.filter((event) => event.isSample).length;
    const dataMode = sampleCount === 0 ? 'live' : sampleCount === filtered.length ? 'sample' : 'mixed';

    return NextResponse.json({ events: filtered, total: filtered.length, dataMode }, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' },
    });
  } catch (err) {
    console.error('[Events API] Failed to fetch events', err);
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
  }
}
