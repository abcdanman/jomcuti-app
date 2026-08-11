export type Platform = 'klook' | 'ticket2u' | 'ticketmaster' | 'eventbrite' | 'redbus';

export type PriceStatus = 'priced' | 'free' | 'unknown';

export type Category =
  | 'theme-park'
  | 'concert'
  | 'sports'
  | 'museum'
  | 'tour'
  | 'food'
  | 'comedy'
  | 'family'
  | 'outdoor'
  | 'other';

export type City = 'kuala-lumpur' | 'penang' | 'johor-bahru' | 'kota-kinabalu' | 'malacca' | 'langkawi' | 'ipoh';

export interface EventListing {
  id: string;
  title: string;
  description: string;
  category: Category;
  city: City;
  venue: string;
  imageUrl: string;
  date: string;       // ISO date string
  endDate?: string;
  platform: Platform;
  platformUrl: string;
  price: number;      // in MYR
  priceStatus: PriceStatus;
  originalPrice?: number;  // before discount
  currency: 'MYR';
  rating?: number;    // 0-5
  reviewCount?: number;
  available: boolean;
  isSample?: boolean;
  tags: string[];
}

export interface AggregatedEvent {
  id: string;
  title: string;
  description: string;
  category: Category;
  city: City;
  venue: string;
  imageUrl: string;
  date: string;
  endDate?: string;
  tags: string[];
  listings: EventListing[];  // one per platform
  lowestPrice: number;
  highestPrice: number;
  priceStatus: PriceStatus;
  bestPlatform: Platform;    // platform with lowest price
  isSample: boolean;
}

export interface FilterState {
  city: City | 'all';
  category: Category | 'all';
  sortBy: 'price-asc' | 'price-desc' | 'date' | 'rating';
  maxPrice: number;
  dateFilter: 'today' | 'tomorrow' | 'this-weekend' | 'this-week' | 'all';
  search: string;
}

// ─── F&B Types ────────────────────────────────────────────────────────────────

export type FnbPlatform =
  | 'fave'
  | 'eatigo'
  | 'grab'
  | 'shopee-food'
  | 'hungry'
  | 'boost'
  | 'mypromo'
  | 'merchant';

export type DealType =
  | 'percent-off'    // e.g. 30% off
  | 'bogo'           // buy-one-get-one
  | 'cashback'       // cashback in app wallet
  | 'fixed-off'      // RM10 off
  | 'free-item'      // free dessert, free drink
  | 'voucher';       // promo code voucher

export type Cuisine =
  | 'malaysian'
  | 'chinese'
  | 'indian'
  | 'western'
  | 'japanese'
  | 'korean'
  | 'thai'
  | 'italian'
  | 'cafe'
  | 'fast-food'
  | 'seafood'
  | 'vegetarian'
  | 'buffet'
  | 'other';

export interface FnbDeal {
  id: string;
  restaurantName: string;
  description: string;
  cuisine: Cuisine;
  city: City;
  address: string;
  imageUrl: string;

  platform: FnbPlatform;
  platformUrl: string;

  dealType: DealType;
  dealLabel: string;          // e.g. "30% OFF", "Buy 1 Free 1"
  discountPercent?: number;   // 0-100
  originalPrice?: number;     // for fixed price deals (e.g. RM25 buffet)
  dealPrice?: number;         // price after deal
  cashbackAmount?: number;    // for cashback deals
  voucherCode?: string;       // promo code if applicable

  minSpend?: number;          // minimum spend to qualify (MYR)
  maxDiscount?: number;       // cap on discount (MYR)
  validFrom?: string;         // ISO date
  validUntil?: string;        // ISO date
  validDays?: string[];       // e.g. ['Mon','Tue','Wed']
  validHours?: string;        // e.g. "11:00–15:00" (Eatigo time slots)

  rating?: number;
  reviewCount?: number;
  available: boolean;
  isSample?: boolean;
  isNew?: boolean;
  isHot?: boolean;
  tags: string[];
}

export interface FnbFilterState {
  city: City | 'all';
  cuisine: Cuisine | 'all';
  dealType: DealType | 'all';
  platform: FnbPlatform | 'all';
  sortBy: 'discount-desc' | 'discount-asc' | 'rating' | 'newest';
  minDiscount: number;        // 0-100 %
  validToday: boolean;
  search: string;
}

// ─── Push ────────────────────────────────────────────────────────────────────

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}
