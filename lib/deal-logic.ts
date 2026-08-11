import type { FnbDeal, FnbFilterState } from '@/types';
import { isDealValidOn } from './date';

export function filterAndSortDeals(deals: FnbDeal[], filters: Partial<FnbFilterState>): FnbDeal[] {
  let result = deals.filter((deal) => deal.available);

  if (filters.cuisine && filters.cuisine !== 'all') {
    result = result.filter((deal) => deal.cuisine === filters.cuisine);
  }
  if (filters.dealType && filters.dealType !== 'all') {
    result = result.filter((deal) => deal.dealType === filters.dealType);
  }
  if (filters.platform && filters.platform !== 'all') {
    result = result.filter((deal) => deal.platform === filters.platform);
  }
  if (filters.minDiscount && filters.minDiscount > 0) {
    result = result.filter((deal) => (deal.discountPercent || 0) >= filters.minDiscount!);
  }
  if (filters.validToday) {
    result = result.filter((deal) => isDealValidOn(deal));
  }

  const query = filters.search?.trim().toLowerCase();
  if (query) {
    result = result.filter((deal) =>
      [deal.restaurantName, deal.description, deal.address, ...deal.tags].some((value) => value.toLowerCase().includes(query)),
    );
  }

  return [...result].sort((a, b) => {
    switch (filters.sortBy) {
      case 'discount-asc':
        return (a.discountPercent || 0) - (b.discountPercent || 0);
      case 'rating':
        return (b.rating || 0) - (a.rating || 0);
      case 'newest':
        return Number(Boolean(b.isNew)) - Number(Boolean(a.isNew));
      case 'discount-desc':
      default:
        return (b.discountPercent || 0) - (a.discountPercent || 0);
    }
  });
}
