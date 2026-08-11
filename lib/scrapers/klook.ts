import { EventListing, City } from '@/types';
import { getMalaysiaDateString } from '@/lib/date';
import { fetchWithTimeout } from '@/lib/http';

// Klook affiliate API integration with scraper fallback
// API docs: https://affiliate.klook.com/api (requires registration)
// We use their open search endpoint here as fallback

const KLOOK_API_KEY = process.env.KLOOK_API_KEY || '';

interface KlookActivity {
  activity_id: number;
  title: string;
  thumbnail: string;
  from_price: number;
  original_from_price?: number;
  rating: number;
  review_count: number;
  url: string;
  short_desc: string;
  city: string;
  tag_names: string[];
}

const CITY_MAP: Record<City, string> = {
  'kuala-lumpur': 'Kuala Lumpur',
  'penang': 'Penang',
  'johor-bahru': 'Johor Bahru',
  'kota-kinabalu': 'Kota Kinabalu',
  'malacca': 'Malacca',
  'langkawi': 'Langkawi',
  'ipoh': 'Ipoh',
};

export async function fetchKlookEvents(city: City): Promise<EventListing[]> {
  try {
    // Try official API first if key is available
    if (KLOOK_API_KEY) {
      return await fetchFromKlookAPI(city);
    }
    // Fallback to scraper
    return await scrapeKlook(city);
  } catch {
    return getMockKlookData(city);
  }
}

async function fetchFromKlookAPI(city: City): Promise<EventListing[]> {
  const cityName = CITY_MAP[city];
  const res = await fetchWithTimeout(
    `https://affiliate.klook.com/v1/activities?city=${encodeURIComponent(cityName)}&per_page=20`,
    {
      headers: {
        Authorization: `Bearer ${KLOOK_API_KEY}`,
        'Content-Type': 'application/json',
      },
    } as RequestInit
  );
  if (!res.ok) throw new Error(`Klook API error: ${res.status}`);
  const data = await res.json();
  return (data.activities as KlookActivity[]).map((a) => mapKlookActivity(a, city));
}

async function scrapeKlook(city: City): Promise<EventListing[]> {
  // Scrape Klook search page using Cheerio
  const { load } = await import('cheerio');
  const url = `https://www.klook.com/en-MY/search/?query=${encodeURIComponent(CITY_MAP[city])}`;

  const res = await fetchWithTimeout(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  } as RequestInit);

  if (!res.ok) return getMockKlookData(city);

  const html = await res.text();
  const $ = load(html);
  const results: EventListing[] = [];

  // Klook renders via React; parse JSON-LD or __NEXT_DATA__ for structured data
  const nextDataEl = $('#__NEXT_DATA__').text();
  if (nextDataEl) {
    try {
      const nextData = JSON.parse(nextDataEl);
      const activities =
        nextData?.props?.pageProps?.initialData?.data?.activity_list || [];
      for (const a of activities.slice(0, 15)) {
        results.push({
          id: `klook-${a.activity_id}`,
          title: a.title,
          description: a.abstract || '',
          category: inferCategory(a.tag_names || []),
          city,
          venue: CITY_MAP[city],
          imageUrl: a.img || a.thumbnail || '',
          date: getMalaysiaDateString(),
          platform: 'klook',
          platformUrl: `https://www.klook.com${a.url}`,
          price: Number(a.from_price_usd?.MYR || a.from_price || 0),
          priceStatus: Number(a.from_price_usd?.MYR || a.from_price || 0) > 0 ? 'priced' : 'unknown',
          originalPrice: a.origin_price_usd?.MYR
            ? Number(a.origin_price_usd.MYR)
            : undefined,
          currency: 'MYR',
          rating: a.score ? Number(a.score) : undefined,
          reviewCount: a.review_cnt || 0,
          available: true,
          tags: a.tag_names || [],
        });
      }
      if (results.length > 0) return results;
    } catch {
      // fall through to mock
    }
  }

  return getMockKlookData(city);
}

function mapKlookActivity(a: KlookActivity, city: City): EventListing {
  return {
    id: `klook-${a.activity_id}`,
    title: a.title,
    description: a.short_desc,
    category: inferCategory(a.tag_names),
    city,
    venue: CITY_MAP[city],
    imageUrl: a.thumbnail,
    date: getMalaysiaDateString(),
    platform: 'klook',
    platformUrl: a.url,
    price: a.from_price,
    priceStatus: a.from_price > 0 ? 'priced' : 'unknown',
    originalPrice: a.original_from_price,
    currency: 'MYR',
    rating: a.rating,
    reviewCount: a.review_count,
    available: true,
    tags: a.tag_names,
  };
}

function inferCategory(tags: string[]): EventListing['category'] {
  const t = tags.join(' ').toLowerCase();
  if (t.includes('theme') || t.includes('park') || t.includes('water')) return 'theme-park';
  if (t.includes('concert') || t.includes('music') || t.includes('show')) return 'concert';
  if (t.includes('sport') || t.includes('golf') || t.includes('climb')) return 'sports';
  if (t.includes('museum') || t.includes('gallery') || t.includes('heritage')) return 'museum';
  if (t.includes('tour') || t.includes('city') || t.includes('sightseeing')) return 'tour';
  if (t.includes('food') || t.includes('dining') || t.includes('cook')) return 'food';
  if (t.includes('family') || t.includes('kids') || t.includes('child')) return 'family';
  if (t.includes('outdoor') || t.includes('nature') || t.includes('hike')) return 'outdoor';
  return 'other';
}

function getMockKlookData(city: City): EventListing[] {
  const today = getMalaysiaDateString();
  const allItems: EventListing[] = [
    {
      id: 'klook-mock-1',
      title: 'LEGOLAND Malaysia Resort Day Ticket',
      description: 'Experience LEGOLAND Malaysia with over 40 rides and attractions.',
      category: 'theme-park',
      city: 'johor-bahru',
      venue: 'LEGOLAND Malaysia, Johor Bahru',
      imageUrl: 'https://images.unsplash.com/photo-1559827291-72ee739d0d9a?w=600',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/en-MY/activity/1234-legoland-malaysia/',
      price: 135,
      priceStatus: 'priced',
      originalPrice: 165,
      currency: 'MYR',
      rating: 4.5,
      reviewCount: 3241,
      available: true,
      tags: ['theme park', 'family', 'kids'],
    },
    {
      id: 'klook-mock-2',
      title: 'KL Tower Observation Deck Entry',
      description: 'Enjoy a breathtaking 360° view of Kuala Lumpur from 276m high.',
      category: 'tour',
      city: 'kuala-lumpur',
      venue: 'KL Tower, Kuala Lumpur',
      imageUrl: 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?w=600',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/en-MY/activity/5678-kl-tower/',
      price: 49,
      priceStatus: 'priced',
      originalPrice: 65,
      currency: 'MYR',
      rating: 4.3,
      reviewCount: 1850,
      available: true,
      tags: ['sightseeing', 'city tour', 'family'],
    },
    {
      id: 'klook-mock-3',
      title: 'Batu Caves & KL City Half-Day Tour',
      description: 'Visit the iconic Batu Caves and explore Kuala Lumpur highlights.',
      category: 'tour',
      city: 'kuala-lumpur',
      venue: 'Batu Caves, Selangor',
      imageUrl: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/en-MY/activity/batu-caves-tour/',
      price: 89,
      priceStatus: 'priced',
      currency: 'MYR',
      rating: 4.6,
      reviewCount: 2107,
      available: true,
      tags: ['tour', 'culture', 'sightseeing'],
    },
    {
      id: 'klook-mock-4',
      title: 'Penang Hill Cable Car & Heritage Walk',
      description: 'Ride the funicular up Penang Hill and explore George Town heritage streets.',
      category: 'outdoor',
      city: 'penang',
      venue: 'Penang Hill, Georgetown',
      imageUrl: 'https://images.unsplash.com/photo-1601628828688-632f38a5a7d0?w=600',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/en-MY/activity/penang-hill/',
      price: 75,
      priceStatus: 'priced',
      originalPrice: 95,
      currency: 'MYR',
      rating: 4.4,
      reviewCount: 980,
      available: true,
      tags: ['outdoor', 'cable car', 'heritage'],
    },
    {
      id: 'klook-mock-5',
      title: 'Langkawi Cable Car & Sky Bridge',
      description: 'Soar above the rainforest canopy and walk the iconic curved pedestrian bridge.',
      category: 'outdoor',
      city: 'langkawi',
      venue: 'Oriental Village, Langkawi',
      imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/en-MY/activity/langkawi-cable-car/',
      price: 85,
      priceStatus: 'priced',
      originalPrice: 100,
      currency: 'MYR',
      rating: 4.5,
      reviewCount: 4320,
      available: true,
      tags: ['cable car', 'sky bridge', 'outdoor', 'langkawi'],
    },
    {
      id: 'klook-mock-6',
      title: 'Langkawi Island Hopping Boat Tour',
      description: 'Explore Langkawi\'s stunning islands, Eagles Square, and Dayang Bunting lake.',
      category: 'outdoor',
      city: 'langkawi',
      venue: 'Kuah Jetty, Langkawi',
      imageUrl: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=600',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/en-MY/activity/langkawi-island-hopping/',
      price: 60,
      priceStatus: 'priced',
      currency: 'MYR',
      rating: 4.6,
      reviewCount: 2890,
      available: true,
      tags: ['island hopping', 'boat', 'beach', 'langkawi'],
    },
    {
      id: 'klook-mock-7',
      title: 'Kota Kinabalu Mount Kinabalu Day Trek',
      description: 'Hike through lush rainforest on the slopes of the highest peak in Southeast Asia.',
      category: 'outdoor',
      city: 'kota-kinabalu',
      venue: 'Kinabalu Park, Sabah',
      imageUrl: 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=600',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/en-MY/activity/mount-kinabalu-trek/',
      price: 280,
      priceStatus: 'priced',
      originalPrice: 340,
      currency: 'MYR',
      rating: 4.8,
      reviewCount: 1560,
      available: true,
      tags: ['hiking', 'mountain', 'nature', 'sabah'],
    },
    {
      id: 'klook-mock-8',
      title: 'Kota Kinabalu Tunku Abdul Rahman Marine Park Snorkelling',
      description: 'Snorkel among vibrant coral reefs in the five beautiful islands of the marine park.',
      category: 'outdoor',
      city: 'kota-kinabalu',
      venue: 'Jesselton Point Ferry Terminal, KK',
      imageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=600',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/en-MY/activity/kk-marine-park-snorkelling/',
      price: 120,
      priceStatus: 'priced',
      currency: 'MYR',
      rating: 4.7,
      reviewCount: 2100,
      available: true,
      tags: ['snorkelling', 'marine park', 'island', 'sabah'],
    },
    {
      id: 'klook-mock-9',
      title: 'Malacca City Heritage Walking Tour',
      description: 'Explore UNESCO World Heritage Malacca with a guided walk through Jonker Street and Dutch Square.',
      category: 'tour',
      city: 'malacca',
      venue: 'Dutch Square, Malacca',
      imageUrl: 'https://images.unsplash.com/photo-1597436858408-f85c5e97fc51?w=600',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/en-MY/activity/malacca-heritage-tour/',
      price: 55,
      priceStatus: 'priced',
      currency: 'MYR',
      rating: 4.5,
      reviewCount: 1230,
      available: true,
      tags: ['heritage', 'culture', 'walking tour', 'malacca'],
    },
    {
      id: 'klook-mock-10',
      title: 'Ipoh Cave Temple & Old Town Day Tour',
      description: 'Visit Ipoh\'s famous cave temples, colonial old town, and taste the legendary white coffee.',
      category: 'tour',
      city: 'ipoh',
      venue: 'Ipoh Old Town, Perak',
      imageUrl: 'https://images.unsplash.com/photo-1548013146-72479768bada?w=600',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/en-MY/activity/ipoh-day-tour/',
      price: 120,
      priceStatus: 'priced',
      originalPrice: 150,
      currency: 'MYR',
      rating: 4.6,
      reviewCount: 870,
      available: true,
      tags: ['cave temple', 'heritage', 'food', 'ipoh'],
    },
  ];
  return allItems.filter((event) => event.city === city).map((event) => ({ ...event, isSample: true }));
}
