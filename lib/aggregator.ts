import { AggregatedEvent, EventListing, City, FilterState } from '@/types';
import { fetchKlookEvents } from './scrapers/klook';
import { fetchTicket2uEvents } from './scrapers/ticket2u';
import { fetchTicketMasterEvents } from './scrapers/ticketmaster';
import { fetchEventbriteEvents } from './scrapers/eventbrite';

// Simple in-memory cache — resets on server restart
const cache = new Map<string, { data: AggregatedEvent[]; ts: number }>();
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

export async function getAggregatedEvents(city: City): Promise<AggregatedEvent[]> {
  const cacheKey = `events-${city}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.ts < CACHE_TTL) return hit.data;

  const [klook, ticket2u, ticketmaster, eventbrite] = await Promise.allSettled([
    fetchKlookEvents(city),
    fetchTicket2uEvents(city),
    fetchTicketMasterEvents(city),
    fetchEventbriteEvents(city),
  ]);

  const allListings: EventListing[] = [
    ...(klook.status === 'fulfilled' ? klook.value : []),
    ...(ticket2u.status === 'fulfilled' ? ticket2u.value : []),
    ...(ticketmaster.status === 'fulfilled' ? ticketmaster.value : []),
    ...(eventbrite.status === 'fulfilled' ? eventbrite.value : []),
  ];

  const aggregated = aggregateByEvent(allListings);
  cache.set(cacheKey, { data: aggregated, ts: Date.now() });
  return aggregated;
}

// Group listings from different platforms that appear to be the same event
function aggregateByEvent(listings: EventListing[]): AggregatedEvent[] {
  const groups = new Map<string, EventListing[]>();

  for (const listing of listings) {
    // Try to match by normalized title similarity
    const key = normalizeTitle(listing.title);
    const existing = groups.get(key);
    if (existing) {
      // Only add if platform not already represented
      const hasPlatform = existing.some((e) => e.platform === listing.platform);
      if (!hasPlatform) existing.push(listing);
    } else {
      groups.set(key, [listing]);
    }
  }

  return Array.from(groups.values()).map(buildAggregatedEvent);
}

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 4)
    .join(' ');
}

function buildAggregatedEvent(listings: EventListing[]): AggregatedEvent {
  const prices = listings.map((l) => l.price).filter((p) => p > 0);
  const lowestPrice = prices.length ? Math.min(...prices) : 0;
  const highestPrice = prices.length ? Math.max(...prices) : 0;
  const bestListing = listings.find((l) => l.price === lowestPrice) || listings[0];
  const primary = listings[0];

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
    tags: Array.from(new Set(listings.flatMap((l) => l.tags))),
    listings,
    lowestPrice,
    highestPrice,
    bestPlatform: bestListing.platform,
  };
}

export function applyFilters(events: AggregatedEvent[], filters: Partial<FilterState>): AggregatedEvent[] {
  let result = [...events];

  if (filters.category && filters.category !== 'all') {
    result = result.filter((e) => e.category === filters.category);
  }

  if (filters.maxPrice && filters.maxPrice > 0) {
    result = result.filter((e) => e.lowestPrice <= filters.maxPrice!);
  }

  if (filters.dateFilter && filters.dateFilter !== 'all') {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    result = result.filter((e) => {
      const eventDate = new Date(e.date);
      eventDate.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((eventDate.getTime() - today.getTime()) / 86400000);
      if (filters.dateFilter === 'today') return diffDays === 0;
      if (filters.dateFilter === 'tomorrow') return diffDays === 1;
      if (filters.dateFilter === 'this-weekend') {
        const day = eventDate.getDay(); // 0=Sun, 6=Sat
        return diffDays >= 0 && diffDays <= 7 && (day === 0 || day === 6);
      }
      if (filters.dateFilter === 'this-week') return diffDays >= 0 && diffDays <= 7;
      return true;
    });
  }

  if (filters.sortBy) {
    result.sort((a, b) => {
      switch (filters.sortBy) {
        case 'price-asc': return a.lowestPrice - b.lowestPrice;
        case 'price-desc': return b.lowestPrice - a.lowestPrice;
        case 'date': return new Date(a.date).getTime() - new Date(b.date).getTime();
        case 'rating':
          const ratingA = Math.max(...a.listings.map((l) => l.rating || 0));
          const ratingB = Math.max(...b.listings.map((l) => l.rating || 0));
          return ratingB - ratingA;
        default: return 0;
      }
    });
  }

  return result;
}

export async function getTodaysPicks(city: City): Promise<AggregatedEvent[]> {
  const events = await getAggregatedEvents(city);
  return applyFilters(events, { dateFilter: 'today', sortBy: 'rating' }).slice(0, 6);
}
