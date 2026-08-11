import { NextRequest, NextResponse } from 'next/server';
import { fetchAllFnbDeals } from '@/lib/scrapers/fnb';
import { City, FnbFilterState } from '@/types';
import { filterAndSortDeals } from '@/lib/deal-logic';
import {
  CITIES,
  CUISINES,
  DEAL_TYPES,
  FNB_PLATFORMS,
  FNB_SORTS,
  cleanSearch,
  isOneOf,
  parseBoundedNumber,
} from '@/lib/options';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const cityParam = searchParams.get('city');
  const cuisineParam = searchParams.get('cuisine');
  const dealTypeParam = searchParams.get('dealType');
  const platformParam = searchParams.get('platform');
  const sortParam = searchParams.get('sort');

  if (cityParam && !isOneOf(cityParam, CITIES)) {
    return NextResponse.json({ error: 'Unsupported city' }, { status: 400 });
  }

  const city: City = isOneOf(cityParam, CITIES) ? cityParam : 'kuala-lumpur';
  const cuisine: FnbFilterState['cuisine'] = cuisineParam === 'all' || isOneOf(cuisineParam, CUISINES) ? cuisineParam : 'all';
  const dealType: FnbFilterState['dealType'] = dealTypeParam === 'all' || isOneOf(dealTypeParam, DEAL_TYPES) ? dealTypeParam : 'all';
  const platform: FnbFilterState['platform'] = platformParam === 'all' || isOneOf(platformParam, FNB_PLATFORMS) ? platformParam : 'all';
  const sortBy: FnbFilterState['sortBy'] = isOneOf(sortParam, FNB_SORTS) ? sortParam : 'discount-desc';
  const minDiscount = parseBoundedNumber(searchParams.get('minDiscount'), 0, 0, 100);
  const validToday = searchParams.get('validToday') === 'true';
  const search = cleanSearch(searchParams.get('q'));

  try {
    const allDeals = await fetchAllFnbDeals(city);
    const deals = filterAndSortDeals(allDeals, {
      cuisine,
      dealType,
      platform,
      sortBy,
      minDiscount,
      validToday,
      search,
    });
    const sampleCount = deals.filter((deal) => deal.isSample).length;
    const dataMode = sampleCount === 0 ? 'live' : sampleCount === deals.length ? 'sample' : 'mixed';

    return NextResponse.json({ deals, total: deals.length, dataMode }, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' },
    });
  } catch (err) {
    console.error('[F&B API] Failed to fetch deals', err);
    return NextResponse.json({ error: 'Failed to fetch deals' }, { status: 500 });
  }
}
