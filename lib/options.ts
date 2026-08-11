import type {
  Category,
  City,
  Cuisine,
  DealType,
  FilterState,
  FnbFilterState,
  FnbPlatform,
} from '@/types';

export const CITIES = [
  'kuala-lumpur',
  'penang',
  'johor-bahru',
  'kota-kinabalu',
  'malacca',
  'langkawi',
  'ipoh',
] as const satisfies readonly City[];

export const CATEGORIES = [
  'theme-park',
  'concert',
  'sports',
  'museum',
  'tour',
  'food',
  'comedy',
  'family',
  'outdoor',
  'other',
] as const satisfies readonly Category[];

export const EVENT_SORTS = ['price-asc', 'price-desc', 'date', 'rating'] as const satisfies readonly FilterState['sortBy'][];
export const DATE_FILTERS = ['today', 'tomorrow', 'this-weekend', 'this-week', 'all'] as const satisfies readonly FilterState['dateFilter'][];

export const CUISINES = [
  'malaysian',
  'chinese',
  'indian',
  'western',
  'japanese',
  'korean',
  'thai',
  'italian',
  'cafe',
  'fast-food',
  'seafood',
  'vegetarian',
  'buffet',
  'other',
] as const satisfies readonly Cuisine[];

export const DEAL_TYPES = ['percent-off', 'bogo', 'cashback', 'fixed-off', 'free-item', 'voucher'] as const satisfies readonly DealType[];
export const FNB_PLATFORMS = ['fave', 'eatigo', 'grab', 'shopee-food', 'hungry', 'boost', 'mypromo', 'merchant'] as const satisfies readonly FnbPlatform[];
export const FNB_SORTS = ['discount-desc', 'discount-asc', 'rating', 'newest'] as const satisfies readonly FnbFilterState['sortBy'][];

export function isOneOf<const T extends string>(value: string | null, values: readonly T[]): value is T {
  return value !== null && values.includes(value as T);
}

export function parseBoundedNumber(value: string | null, fallback: number, min: number, max: number): number {
  if (value === null || value.trim() === '') return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function cleanSearch(value: string | null): string {
  return (value || '').trim().slice(0, 100);
}
