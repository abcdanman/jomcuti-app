export type Platform = 'klook' | 'ticket2u' | 'ticketmaster' | 'eventbrite' | 'redbus';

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
  originalPrice?: number;  // before discount
  currency: 'MYR';
  rating?: number;    // 0-5
  reviewCount?: number;
  available: boolean;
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
  bestPlatform: Platform;    // platform with lowest price
}

export interface FilterState {
  city: City | 'all';
  category: Category | 'all';
  sortBy: 'price-asc' | 'price-desc' | 'date' | 'rating';
  maxPrice: number;
  dateFilter: 'today' | 'tomorrow' | 'this-week' | 'all';
}

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}
