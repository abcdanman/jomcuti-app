import type { AggregatedEvent, EventListing, FilterState, PriceStatus } from '@/types';
import { matchesDateFilter } from './date';

export function getPriceStatus(listing: EventListing): PriceStatus {
  if (listing.priceStatus) return listing.priceStatus;
  if (listing.price > 0) return 'priced';
  return listing.tags.some((tag) => tag.toLowerCase() === 'free') ? 'free' : 'unknown';
}

export function compareListingsByPrice(a: EventListing, b: EventListing): number {
  const priceA = sortableListingPrice(a);
  const priceB = sortableListingPrice(b);
  return priceA - priceB;
}

export function aggregateListings(listings: EventListing[]): AggregatedEvent[] {
  const groups: EventListing[][] = [];

  for (const listing of listings.filter((item) => item.available)) {
    const group = groups.find((candidate) => canMerge(candidate, listing));
    if (group) group.push(listing);
    else groups.push([listing]);
  }

  return groups.map(buildAggregatedEvent);
}

export function applyEventFilters(events: AggregatedEvent[], filters: Partial<FilterState>): AggregatedEvent[] {
  let result = [...events];

  if (filters.category && filters.category !== 'all') {
    result = result.filter((event) => event.category === filters.category);
  }

  if (filters.maxPrice && filters.maxPrice > 0) {
    result = result.filter((event) => event.priceStatus !== 'unknown' && event.lowestPrice <= filters.maxPrice!);
  }

  if (filters.dateFilter && filters.dateFilter !== 'all') {
    result = result.filter((event) => matchesDateFilter(event.date, filters.dateFilter!));
  }

  const query = filters.search?.trim().toLowerCase();
  if (query) {
    result = result.filter((event) =>
      [event.title, event.venue, event.description, ...event.tags].some((value) => value.toLowerCase().includes(query)),
    );
  }

  if (filters.sortBy) {
    result.sort((a, b) => {
      switch (filters.sortBy) {
        case 'price-asc':
          return sortableEventPrice(a) - sortableEventPrice(b);
        case 'price-desc': {
          if (a.priceStatus === 'unknown') return 1;
          if (b.priceStatus === 'unknown') return -1;
          return b.lowestPrice - a.lowestPrice;
        }
        case 'date':
          return a.date.localeCompare(b.date);
        case 'rating':
          return topRating(b) - topRating(a);
        default:
          return 0;
      }
    });
  }

  return result;
}

function canMerge(group: EventListing[], listing: EventListing): boolean {
  const first = group[0];
  if (first.city !== listing.city || first.date !== listing.date) return false;
  if (group.some((item) => item.platform === listing.platform)) return false;

  const a = normalizedTokens(first.title);
  const b = normalizedTokens(listing.title);
  if (a.join(' ') === b.join(' ')) return true;
  if (Math.min(a.length, b.length) < 3) return false;

  const aSet = new Set(a);
  const bSet = new Set(b);
  const overlap = [...aSet].filter((token) => bSet.has(token)).length;
  return overlap / Math.max(aSet.size, bSet.size) >= 0.75;
}

function normalizedTokens(title: string): string[] {
  const ignored = new Set(['ticket', 'tickets', 'entry', 'admission', 'malaysia']);
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token && !ignored.has(token));
}

function buildAggregatedEvent(listings: EventListing[]): AggregatedEvent {
  const sorted = [...listings].sort(compareListingsByPrice);
  const freeListing = sorted.find((listing) => getPriceStatus(listing) === 'free');
  const pricedListings = sorted.filter((listing) => getPriceStatus(listing) === 'priced');
  const bestListing = freeListing || pricedListings[0] || sorted[0];
  const primary = listings.find((listing) => !listing.isSample) || listings[0];
  const priceStatus: PriceStatus = freeListing ? 'free' : pricedListings.length ? 'priced' : 'unknown';
  const prices = pricedListings.map((listing) => listing.price);

  return {
    id: primary.id,
    title: primary.title,
    description: primary.description,
    category: primary.category,
    city: primary.city,
    venue: primary.venue,
    imageUrl: primary.imageUrl,
    date: primary.date,
    endDate: primary.endDate,
    tags: Array.from(new Set(listings.flatMap((listing) => listing.tags))),
    listings: sorted,
    lowestPrice: priceStatus === 'free' ? 0 : prices[0] || 0,
    highestPrice: prices.length ? Math.max(...prices) : 0,
    priceStatus,
    bestPlatform: bestListing.platform,
    isSample: listings.some((listing) => listing.isSample),
  };
}

function sortableListingPrice(listing: EventListing): number {
  const status = getPriceStatus(listing);
  if (status === 'free') return 0;
  if (status === 'priced') return listing.price;
  return Number.POSITIVE_INFINITY;
}

function sortableEventPrice(event: AggregatedEvent): number {
  return event.priceStatus === 'unknown' ? Number.POSITIVE_INFINITY : event.lowestPrice;
}

function topRating(event: AggregatedEvent): number {
  return Math.max(0, ...event.listings.map((listing) => listing.rating || 0));
}
