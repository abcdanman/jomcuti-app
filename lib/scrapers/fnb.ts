import { FnbDeal, City } from '@/types';
import { addDays, getMalaysiaDateString } from '@/lib/date';
import { fetchWithTimeout } from '@/lib/http';

// ─── Fave ─────────────────────────────────────────────────────────────────────
// Fave (fave.com/my) — cashback & deals at Malaysian restaurants
// Official Merchant API requires business sign-up; we use scraping + mock.

export async function fetchFaveDeals(city: City): Promise<FnbDeal[]> {
  try {
    const { load } = await import('cheerio');
    const citySlug = CITY_SLUGS[city];
    if (!citySlug) return getMockFaveDeals(city);
    const url = `https://myfave.com/en-my/${citySlug}/food-beverages`;

    const res = await fetchWithTimeout(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    } as RequestInit);

    if (!res.ok) return getMockFaveDeals(city);

    const html = await res.text();
    const $ = load(html);
    const results: FnbDeal[] = [];

    // Fave uses React; parse __NEXT_DATA__ or JSON-LD if available
    const nextData = $('#__NEXT_DATA__').text();
    if (nextData) {
      try {
        const parsed = JSON.parse(nextData);
        const deals = parsed?.props?.pageProps?.deals || [];
        for (const d of deals.slice(0, 12)) {
          results.push({
            id: `fave-${d.id}`,
            restaurantName: d.name,
            description: d.tagline || d.description || '',
            cuisine: 'other',
            city,
            address: d.outlet?.address || '',
            imageUrl: d.images?.[0]?.url || '',
            platform: 'fave',
            platformUrl: `https://myfave.com/en-my/deals/${d.slug}`,
            dealType: 'cashback',
            dealLabel: d.cashback_label || `${d.cashback_pct}% Cashback`,
            discountPercent: d.cashback_pct,
            cashbackAmount: d.cashback_amount,
            validUntil: d.expiry_at,
            available: true,
            tags: d.categories || [],
          });
        }
        if (results.length > 0) return results;
      } catch {
        // Fall back to sample data when the upstream page shape changes.
      }
    }

    return getMockFaveDeals(city);
  } catch {
    return getMockFaveDeals(city);
  }
}

// ─── Eatigo ───────────────────────────────────────────────────────────────────
// Eatigo — time-slot restaurant discounts (up to 50% off for off-peak hours)
// No public API; mock data used.

export async function fetchEatigoDeals(city: City): Promise<FnbDeal[]> {
  return getMockEatigoDeals(city);
}

// ─── Grab Food ────────────────────────────────────────────────────────────────
// GrabFood promos — requires Grab Partner API (merchant-level access)
// Using mock data with real promo patterns.

export async function fetchGrabDeals(city: City): Promise<FnbDeal[]> {
  return getMockGrabDeals(city);
}

// ─── ShopeeFood ───────────────────────────────────────────────────────────────
export async function fetchShopeeFoodDeals(city: City): Promise<FnbDeal[]> {
  return getMockShopeeFoodDeals(city);
}

// ─── Boost ────────────────────────────────────────────────────────────────────
export async function fetchBoostDeals(city: City): Promise<FnbDeal[]> {
  return getMockBoostDeals(city);
}

// ─── Aggregator ───────────────────────────────────────────────────────────────

const cache = new Map<string, { data: FnbDeal[]; ts: number }>();
const CACHE_TTL = 60 * 60 * 1000;

export async function fetchAllFnbDeals(city: City): Promise<FnbDeal[]> {
  const key = `fnb-${city}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL) return hit.data;

  const [fave, eatigo, grab, shopee, boost] = await Promise.allSettled([
    fetchFaveDeals(city),
    fetchEatigoDeals(city),
    fetchGrabDeals(city),
    fetchShopeeFoodDeals(city),
    fetchBoostDeals(city),
  ]);

  const all: FnbDeal[] = [
    ...(fave.status === 'fulfilled' ? fave.value : []),
    ...(eatigo.status === 'fulfilled' ? eatigo.value : []),
    ...(grab.status === 'fulfilled' ? grab.value : []),
    ...(shopee.status === 'fulfilled' ? shopee.value : []),
    ...(boost.status === 'fulfilled' ? boost.value : []),
  ];

  cache.set(key, { data: all, ts: Date.now() });
  return all;
}

// ─── City slugs ───────────────────────────────────────────────────────────────

const CITY_SLUGS: Partial<Record<City, string>> = {
  'kuala-lumpur': 'kuala-lumpur',
  'penang': 'penang',
  'johor-bahru': 'johor-bahru',
  'kota-kinabalu': 'kota-kinabalu',
  'malacca': 'malacca',
  'ipoh': 'ipoh',
};

// ─── Mock data ────────────────────────────────────────────────────────────────

const TODAY = getMalaysiaDateString();
const TOMORROW = addDays(TODAY, 1);
const NEXT_MONTH = addDays(TODAY, 30);

function getMockFaveDeals(city: City): FnbDeal[] {
  const all: FnbDeal[] = [
    {
      id: 'fave-1',
      restaurantName: "Nando's PERi-PERi",
      description: 'Flame-grilled PERi-PERi chicken with Fave cashback.',
      cuisine: 'western',
      city: 'kuala-lumpur',
      address: 'Pavilion KL, Bukit Bintang',
      imageUrl: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c3?w=600',
      platform: 'fave',
      platformUrl: 'https://myfave.com/en-my/kuala-lumpur/food-beverages',
      dealType: 'cashback',
      dealLabel: '20% Cashback',
      discountPercent: 20,
      cashbackAmount: 10,
      minSpend: 40,
      validUntil: NEXT_MONTH,
      rating: 4.4,
      reviewCount: 2130,
      available: true,
      isHot: true,
      tags: ['chicken', 'peri-peri', 'western'],
    },
    {
      id: 'fave-2',
      restaurantName: 'Secret Recipe',
      description: 'All-day dining with 15% cashback via Fave.',
      cuisine: 'cafe',
      city: 'kuala-lumpur',
      address: 'Mid Valley Megamall, KL',
      imageUrl: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600',
      platform: 'fave',
      platformUrl: 'https://myfave.com/en-my/kuala-lumpur/food-beverages',
      dealType: 'cashback',
      dealLabel: '15% Cashback',
      discountPercent: 15,
      cashbackAmount: 8,
      minSpend: 30,
      validUntil: NEXT_MONTH,
      rating: 4.2,
      reviewCount: 3800,
      available: true,
      tags: ['cafe', 'cake', 'pasta'],
    },
    {
      id: 'fave-3',
      restaurantName: 'Penang White Curry Noodle',
      description: 'Authentic Penang white curry noodles with 25% cashback.',
      cuisine: 'malaysian',
      city: 'penang',
      address: 'Gurney Drive, Penang',
      imageUrl: 'https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=600',
      platform: 'fave',
      platformUrl: 'https://myfave.com/en-my/penang/food-beverages',
      dealType: 'cashback',
      dealLabel: '25% Cashback',
      discountPercent: 25,
      cashbackAmount: 6,
      minSpend: 20,
      validUntil: NEXT_MONTH,
      rating: 4.7,
      reviewCount: 1540,
      available: true,
      isNew: true,
      tags: ['noodles', 'penang', 'local'],
    },
    {
      id: 'fave-4',
      restaurantName: 'Inside Scoop',
      description: 'Artisan ice cream with 10% Fave cashback.',
      cuisine: 'cafe',
      city: 'kuala-lumpur',
      address: 'Telawi, Bangsar',
      imageUrl: 'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=600',
      platform: 'fave',
      platformUrl: 'https://myfave.com/en-my/kuala-lumpur/food-beverages',
      dealType: 'cashback',
      dealLabel: '10% Cashback',
      discountPercent: 10,
      minSpend: 15,
      validUntil: NEXT_MONTH,
      rating: 4.6,
      reviewCount: 890,
      available: true,
      tags: ['ice cream', 'dessert', 'cafe'],
    },
    {
      id: 'fave-5',
      restaurantName: 'Old Town White Coffee',
      description: 'Malaysian kopitiam classics with 15% cashback.',
      cuisine: 'malaysian',
      city: 'johor-bahru',
      address: 'Johor Bahru City Square',
      imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600',
      platform: 'fave',
      platformUrl: 'https://myfave.com/en-my/johor-bahru/food-beverages',
      dealType: 'cashback',
      dealLabel: '15% Cashback',
      discountPercent: 15,
      minSpend: 20,
      validUntil: NEXT_MONTH,
      rating: 4.1,
      reviewCount: 2200,
      available: true,
      tags: ['kopitiam', 'coffee', 'breakfast'],
    },
  ];
  return all.filter((deal) => deal.city === city).map((deal) => ({ ...deal, isSample: true }));
}

function getMockEatigoDeals(city: City): FnbDeal[] {
  const all: FnbDeal[] = [
    {
      id: 'eatigo-1',
      restaurantName: 'Chilis Bar & Grill',
      description: 'American casual dining — up to 50% off during off-peak hours.',
      cuisine: 'western',
      city: 'kuala-lumpur',
      address: 'The Gardens Mall, Mid Valley',
      imageUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600',
      platform: 'eatigo',
      platformUrl: 'https://eatigo.com/en-my/restaurants/kuala-lumpur',
      dealType: 'percent-off',
      dealLabel: 'Up to 50% OFF',
      discountPercent: 50,
      validHours: '11:30–13:00, 17:30–19:00',
      validDays: ['Mon', 'Tue', 'Wed', 'Thu'],
      rating: 4.3,
      reviewCount: 4100,
      available: true,
      isHot: true,
      tags: ['american', 'grill', 'burger', 'off-peak'],
    },
    {
      id: 'eatigo-2',
      restaurantName: 'Pizza Hut Dine-In',
      description: 'Pizza Hut dine-in with 40% off during lunch hours.',
      cuisine: 'western',
      city: 'kuala-lumpur',
      address: 'Suria KLCC',
      imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600',
      platform: 'eatigo',
      platformUrl: 'https://eatigo.com/en-my/restaurants/kuala-lumpur',
      dealType: 'percent-off',
      dealLabel: '40% OFF Lunch',
      discountPercent: 40,
      validHours: '11:00–14:00',
      validDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      rating: 4.0,
      reviewCount: 3200,
      available: true,
      tags: ['pizza', 'western', 'lunch deal'],
    },
    {
      id: 'eatigo-3',
      restaurantName: 'Tao Chinese Cuisine',
      description: 'Cantonese dim sum & seafood — 30% off for early dinner.',
      cuisine: 'chinese',
      city: 'kuala-lumpur',
      address: 'The Intermark, Ampang',
      imageUrl: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600',
      platform: 'eatigo',
      platformUrl: 'https://eatigo.com/en-my/restaurants/kuala-lumpur',
      dealType: 'percent-off',
      dealLabel: '30% OFF Early Dinner',
      discountPercent: 30,
      validHours: '17:30–19:30',
      validDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Sun'],
      rating: 4.5,
      reviewCount: 1850,
      available: true,
      tags: ['dim sum', 'chinese', 'seafood'],
    },
    {
      id: 'eatigo-4',
      restaurantName: 'Sakae Sushi',
      description: 'Japanese conveyor-belt sushi — 25% off during off-peak slots.',
      cuisine: 'japanese',
      city: 'penang',
      address: 'Gurney Plaza, Penang',
      imageUrl: 'https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=600',
      platform: 'eatigo',
      platformUrl: 'https://eatigo.com/en-my/restaurants/penang',
      dealType: 'percent-off',
      dealLabel: '25% OFF',
      discountPercent: 25,
      validHours: '11:30–12:30, 14:30–17:30',
      validDays: ['Mon', 'Tue', 'Wed', 'Thu'],
      rating: 4.2,
      reviewCount: 2780,
      available: true,
      tags: ['sushi', 'japanese', 'conveyor'],
    },
    {
      id: 'eatigo-5',
      restaurantName: 'Little Penang Kafe',
      description: 'Penang hawker favourites in a comfortable setting.',
      cuisine: 'malaysian',
      city: 'kuala-lumpur',
      address: 'KLCC, Kuala Lumpur',
      imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600',
      platform: 'eatigo',
      platformUrl: 'https://eatigo.com/en-my/restaurants/kuala-lumpur',
      dealType: 'percent-off',
      dealLabel: '20% OFF Lunch',
      discountPercent: 20,
      validHours: '11:30–13:30',
      validDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      rating: 4.4,
      reviewCount: 5100,
      available: true,
      tags: ['penang food', 'hawker', 'laksa', 'char kuey teow'],
    },
    {
      id: 'eatigo-6',
      restaurantName: 'Kizuna Japanese Restaurant',
      description: 'Premium Japanese cuisine with 50% off for off-peak bookings.',
      cuisine: 'japanese',
      city: 'johor-bahru',
      address: 'City Square Mall, JB',
      imageUrl: 'https://images.unsplash.com/photo-1576577445504-6af96477db52?w=600',
      platform: 'eatigo',
      platformUrl: 'https://eatigo.com/en-my/restaurants/johor-bahru',
      dealType: 'percent-off',
      dealLabel: 'Up to 50% OFF',
      discountPercent: 50,
      validHours: '11:30–13:00, 17:00–18:30',
      validDays: ['Mon', 'Tue', 'Wed'],
      rating: 4.6,
      reviewCount: 920,
      available: true,
      isHot: true,
      tags: ['japanese', 'sashimi', 'set meal'],
    },
  ];
  return all.filter((deal) => deal.city === city).map((deal) => ({ ...deal, isSample: true }));
}

function getMockGrabDeals(city: City): FnbDeal[] {
  const all: FnbDeal[] = [
    {
      id: 'grab-1',
      restaurantName: 'GrabFood — KL Promo',
      description: 'RM5 off your next GrabFood order. No minimum spend.',
      cuisine: 'other',
      city: 'kuala-lumpur',
      address: 'All delivery areas in KL',
      imageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600',
      platform: 'grab',
      platformUrl: 'https://food.grab.com/my/en/',
      dealType: 'voucher',
      dealLabel: 'RM5 OFF',
      voucherCode: 'GRABKL5',
      discountPercent: undefined,
      validUntil: TOMORROW,
      available: true,
      isNew: true,
      tags: ['delivery', 'grab', 'promo code'],
    },
    {
      id: 'grab-2',
      restaurantName: 'GrabFood — Free Delivery',
      description: 'Free delivery from selected restaurants today only.',
      cuisine: 'other',
      city: 'kuala-lumpur',
      address: 'Selected restaurants in KL',
      imageUrl: 'https://images.unsplash.com/photo-1526367790999-0150786686a2?w=600',
      platform: 'grab',
      platformUrl: 'https://food.grab.com/my/en/',
      dealType: 'free-item',
      dealLabel: 'FREE Delivery',
      minSpend: 15,
      validUntil: TOMORROW,
      available: true,
      isHot: true,
      tags: ['delivery', 'free delivery', 'grab'],
    },
    {
      id: 'grab-3',
      restaurantName: 'GrabFood — Penang Eats',
      description: 'RM8 off Penang restaurants on GrabFood.',
      cuisine: 'malaysian',
      city: 'penang',
      address: 'All Penang delivery zones',
      imageUrl: 'https://images.unsplash.com/photo-1626804475297-41608ea09aeb?w=600',
      platform: 'grab',
      platformUrl: 'https://food.grab.com/my/en/',
      dealType: 'voucher',
      dealLabel: 'RM8 OFF',
      voucherCode: 'GRABPG8',
      minSpend: 25,
      validUntil: TOMORROW,
      available: true,
      tags: ['penang', 'delivery', 'grab'],
    },
    {
      id: 'grab-4',
      restaurantName: 'GrabFood — JB Special',
      description: 'Buy 1 Get 1 from selected JB restaurants on weekends.',
      cuisine: 'other',
      city: 'johor-bahru',
      address: 'JB delivery zones',
      imageUrl: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=600',
      platform: 'grab',
      platformUrl: 'https://food.grab.com/my/en/',
      dealType: 'bogo',
      dealLabel: 'Buy 1 Get 1',
      validDays: ['Sat', 'Sun'],
      validUntil: NEXT_MONTH,
      available: true,
      tags: ['bogo', 'weekend deal', 'grab'],
    },
  ];
  return all.filter((deal) => deal.city === city).map((deal) => ({ ...deal, isSample: true }));
}

function getMockShopeeFoodDeals(city: City): FnbDeal[] {
  const all: FnbDeal[] = [
    {
      id: 'shopee-1',
      restaurantName: 'ShopeeFood — Flash Voucher',
      description: '50% off up to RM15 — limited flash voucher, claim before 12pm.',
      cuisine: 'other',
      city: 'kuala-lumpur',
      address: 'All ShopeeFood delivery areas in KL',
      imageUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600',
      platform: 'shopee-food',
      platformUrl: 'https://shopee.com.my/shopeefood',
      dealType: 'percent-off',
      dealLabel: '50% OFF (max RM15)',
      discountPercent: 50,
      maxDiscount: 15,
      minSpend: 20,
      validUntil: TOMORROW,
      available: true,
      isHot: true,
      isNew: false,
      tags: ['flash sale', 'shopee', 'delivery'],
    },
    {
      id: 'shopee-2',
      restaurantName: 'ShopeeFood — Penang Voucher',
      description: 'RM10 off Penang local restaurant orders via ShopeeFood.',
      cuisine: 'malaysian',
      city: 'penang',
      address: 'Penang delivery zones',
      imageUrl: 'https://images.unsplash.com/photo-1617093727343-374698b1b08d?w=600',
      platform: 'shopee-food',
      platformUrl: 'https://shopee.com.my/shopeefood',
      dealType: 'fixed-off',
      dealLabel: 'RM10 OFF',
      minSpend: 30,
      validUntil: NEXT_MONTH,
      available: true,
      tags: ['penang', 'shopee', 'local food'],
    },
  ];
  return all.filter((deal) => deal.city === city).map((deal) => ({ ...deal, isSample: true }));
}

function getMockBoostDeals(city: City): FnbDeal[] {
  const all: FnbDeal[] = [
    {
      id: 'boost-1',
      restaurantName: 'McDonald\'s Malaysia',
      description: 'Pay with Boost and get 20% cashback at McDonald\'s.',
      cuisine: 'fast-food',
      city: 'kuala-lumpur',
      address: 'All McDonald\'s outlets in KL',
      imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600',
      platform: 'boost',
      platformUrl: 'https://www.boost.com.my/promotions',
      dealType: 'cashback',
      dealLabel: '20% Boost Cashback',
      discountPercent: 20,
      cashbackAmount: 5,
      maxDiscount: 5,
      minSpend: 10,
      validUntil: NEXT_MONTH,
      rating: 4.0,
      reviewCount: 12000,
      available: true,
      isHot: true,
      tags: ['mcdonalds', 'fast food', 'boost'],
    },
    {
      id: 'boost-2',
      restaurantName: 'Starbucks Malaysia',
      description: 'Get 15% Boost cashback on any Starbucks purchase.',
      cuisine: 'cafe',
      city: 'kuala-lumpur',
      address: 'All Starbucks outlets in Malaysia',
      imageUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600',
      platform: 'boost',
      platformUrl: 'https://www.boost.com.my/promotions',
      dealType: 'cashback',
      dealLabel: '15% Boost Cashback',
      discountPercent: 15,
      cashbackAmount: 4,
      maxDiscount: 4,
      minSpend: 15,
      validUntil: NEXT_MONTH,
      rating: 4.3,
      reviewCount: 9800,
      available: true,
      tags: ['starbucks', 'coffee', 'cafe', 'boost'],
    },
    {
      id: 'boost-3',
      restaurantName: 'KFC Malaysia',
      description: 'RM3 Boost cashback on every KFC meal.',
      cuisine: 'fast-food',
      city: 'johor-bahru',
      address: 'All KFC outlets in JB',
      imageUrl: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=600',
      platform: 'boost',
      platformUrl: 'https://www.boost.com.my/promotions',
      dealType: 'cashback',
      dealLabel: 'RM3 Cashback',
      cashbackAmount: 3,
      minSpend: 15,
      validUntil: NEXT_MONTH,
      rating: 4.1,
      reviewCount: 7500,
      available: true,
      tags: ['kfc', 'chicken', 'fast food', 'boost'],
    },
  ];
  return all.filter((deal) => deal.city === city).map((deal) => ({ ...deal, isSample: true }));
}
