import { NextRequest, NextResponse } from 'next/server';
import { fetchAllFnbDeals } from '@/lib/scrapers/fnb';
import { FnbDeal, City, Cuisine, DealType, FnbPlatform } from '@/types';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const city = (searchParams.get('city') || 'kuala-lumpur') as City;
  const cuisine = searchParams.get('cuisine') as Cuisine | 'all' | null;
  const dealType = searchParams.get('dealType') as DealType | 'all' | null;
  const platform = searchParams.get('platform') as FnbPlatform | 'all' | null;
  const sortBy = searchParams.get('sort') || 'discount-desc';
  const minDiscount = Number(searchParams.get('minDiscount') || 0);
  const validToday = searchParams.get('validToday') === 'true';

  try {
    let deals = await fetchAllFnbDeals(city);

    // Filters
    if (cuisine && cuisine !== 'all') {
      deals = deals.filter((d) => d.cuisine === cuisine);
    }
    if (dealType && dealType !== 'all') {
      deals = deals.filter((d) => d.dealType === dealType);
    }
    if (platform && platform !== 'all') {
      deals = deals.filter((d) => d.platform === platform);
    }
    if (minDiscount > 0) {
      deals = deals.filter((d) => (d.discountPercent || 0) >= minDiscount);
    }
    if (validToday) {
      const today = new Date().toISOString().split('T')[0];
      deals = deals.filter((d) => !d.validUntil || d.validUntil >= today);
    }

    // Sort
    deals = sortDeals(deals, sortBy);

    return NextResponse.json({ deals, total: deals.length });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

function sortDeals(deals: FnbDeal[], sortBy: string): FnbDeal[] {
  return [...deals].sort((a, b) => {
    switch (sortBy) {
      case 'discount-desc':
        return (b.discountPercent || 0) - (a.discountPercent || 0);
      case 'discount-asc':
        return (a.discountPercent || 0) - (b.discountPercent || 0);
      case 'rating':
        return (b.rating || 0) - (a.rating || 0);
      case 'newest':
        return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
      default:
        return (b.discountPercent || 0) - (a.discountPercent || 0);
    }
  });
}
