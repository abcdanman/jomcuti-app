import { describe, expect, it } from 'vitest';
import { aggregateListings, applyEventFilters, compareListingsByPrice } from '@/lib/event-logic';
import type { EventListing } from '@/types';

function listing(overrides: Partial<EventListing> = {}): EventListing {
  return {
    id: 'event-1',
    title: 'KL Tower Observation Deck Entry',
    description: 'City view',
    category: 'tour',
    city: 'kuala-lumpur',
    venue: 'KL Tower',
    imageUrl: '',
    date: '2026-08-15',
    platform: 'klook',
    platformUrl: 'https://example.com/event',
    price: 50,
    priceStatus: 'priced',
    currency: 'MYR',
    available: true,
    tags: ['view'],
    ...overrides,
  };
}

describe('event aggregation', () => {
  it('matches title variants on the same date across platforms', () => {
    const events = aggregateListings([
      listing(),
      listing({
        id: 'event-2',
        title: 'KL Tower Observation Deck Tickets',
        platform: 'ticket2u',
        price: 45,
      }),
    ]);

    expect(events).toHaveLength(1);
    expect(events[0].listings).toHaveLength(2);
    expect(events[0].lowestPrice).toBe(45);
    expect(events[0].bestPlatform).toBe('ticket2u');
  });

  it('does not merge events that merely share a title prefix or occur on another date', () => {
    const events = aggregateListings([
      listing({ title: 'Kuala Lumpur Music Festival Day One' }),
      listing({ id: 'event-2', title: 'Kuala Lumpur Music Festival Family Workshop', platform: 'ticket2u' }),
      listing({ id: 'event-3', platform: 'eventbrite', date: '2026-08-16' }),
    ]);

    expect(events).toHaveLength(3);
  });

  it('distinguishes free listings from listings whose price is unknown', () => {
    const [freeEvent, unknownEvent] = aggregateListings([
      listing({ id: 'free', price: 0, priceStatus: 'free', tags: ['free'] }),
      listing({ id: 'unknown', title: 'Price on request activity', price: 0, priceStatus: 'unknown', date: '2026-08-16' }),
    ]);

    expect(freeEvent.priceStatus).toBe('free');
    expect(unknownEvent.priceStatus).toBe('unknown');
  });
});

describe('event filters and sorting', () => {
  it('puts unknown prices after actionable prices', () => {
    const items = [
      listing({ id: 'unknown', price: 0, priceStatus: 'unknown' }),
      listing({ id: 'paid', price: 30 }),
      listing({ id: 'free', price: 0, priceStatus: 'free' }),
    ].sort(compareListingsByPrice);

    expect(items.map((item) => item.id)).toEqual(['free', 'paid', 'unknown']);
  });

  it('searches titles, venues, descriptions and tags', () => {
    const events = aggregateListings([
      listing({ id: 'heritage', tags: ['heritage walk'] }),
      listing({ id: 'music', title: 'Live Music Night', date: '2026-08-16' }),
    ]);

    expect(applyEventFilters(events, { search: 'heritage' }).map((event) => event.id)).toEqual(['heritage']);
  });
});
