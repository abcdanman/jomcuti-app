import { describe, expect, it } from 'vitest';
import { getMalaysiaDateString, isDealValidOn, matchesDateFilter } from '@/lib/date';
import { filterAndSortDeals } from '@/lib/deal-logic';
import type { FnbDeal } from '@/types';

function deal(overrides: Partial<FnbDeal> = {}): FnbDeal {
  return {
    id: 'deal-1',
    restaurantName: 'Sample Cafe',
    description: 'Lunch set',
    cuisine: 'cafe',
    city: 'kuala-lumpur',
    address: 'Bangsar',
    imageUrl: '',
    platform: 'fave',
    platformUrl: 'https://example.com/deal',
    dealType: 'percent-off',
    dealLabel: '20% OFF',
    discountPercent: 20,
    available: true,
    tags: ['lunch'],
    ...overrides,
  };
}

describe('Malaysia calendar logic', () => {
  it('uses Malaysia local time rather than UTC for today', () => {
    expect(getMalaysiaDateString(new Date('2026-08-11T16:30:00.000Z'))).toBe('2026-08-12');
  });

  it('keeps this-weekend on the current weekend when today is Sunday', () => {
    expect(matchesDateFilter('2026-08-16', 'this-weekend', '2026-08-16')).toBe(true);
    expect(matchesDateFilter('2026-08-22', 'this-weekend', '2026-08-16')).toBe(false);
  });

  it('checks validity ranges and eligible weekdays', () => {
    const weekdayDeal = { validFrom: '2026-08-01', validUntil: '2026-08-31', validDays: ['Mon', 'Tue'] };
    expect(isDealValidOn(weekdayDeal, '2026-08-11')).toBe(true);
    expect(isDealValidOn(weekdayDeal, '2026-08-12')).toBe(false);
    expect(isDealValidOn(weekdayDeal, '2026-09-01')).toBe(false);
  });
});

describe('deal filters', () => {
  it('combines search, platform and discount filters without mutating input order', () => {
    const original = [
      deal({ id: 'low', restaurantName: 'Noodle House', discountPercent: 10 }),
      deal({ id: 'high', restaurantName: 'Noodle Bar', discountPercent: 40 }),
      deal({ id: 'other', restaurantName: 'Burger Shop', platform: 'grab', discountPercent: 50 }),
    ];

    const result = filterAndSortDeals(original, {
      search: 'noodle',
      platform: 'fave',
      minDiscount: 15,
      sortBy: 'discount-desc',
    });

    expect(result.map((item) => item.id)).toEqual(['high']);
    expect(original.map((item) => item.id)).toEqual(['low', 'high', 'other']);
  });
});
