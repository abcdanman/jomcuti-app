import { AggregatedEvent, EventListing, City, FilterState } from '@/types';
import { fetchKlookEvents } from './scrapers/klook';
import { fetchTicket2uEvents } from './scrapers/ticket2u';
import { fetchTicketMasterEvents } from './scrapers/ticketmaster';
import { fetchEventbriteEvents } from './scrapers/eventbrite';
import { aggregateListings, applyEventFilters } from './event-logic';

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

  const aggregated = aggregateListings(allListings);
  cache.set(cacheKey, { data: aggregated, ts: Date.now() });
  return aggregated;
}

export function applyFilters(events: AggregatedEvent[], filters: Partial<FilterState>): AggregatedEvent[] {
  return applyEventFilters(events, filters);
}

export async function getTodaysPicks(city: City): Promise<AggregatedEvent[]> {
  const events = await getAggregatedEvents(city);
  return applyFilters(events, { dateFilter: 'today', sortBy: 'rating' }).slice(0, 6);
}
