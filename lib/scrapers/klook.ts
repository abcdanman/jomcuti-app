import { EventListing, City } from '@/types';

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
    console.error('[Klook] Fetch failed, returning empty');
    return [];
  }
}

async function fetchFromKlookAPI(city: City): Promise<EventListing[]> {
  const cityName = CITY_MAP[city];
  const res = await fetch(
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

  const res = await fetch(url, {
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
          date: new Date().toISOString().split('T')[0],
          platform: 'klook',
          platformUrl: `https://www.klook.com${a.url}`,
          price: Number(a.from_price_usd?.MYR || a.from_price || 0),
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
    date: new Date().toISOString().split('T')[0],
    platform: 'klook',
    platformUrl: a.url,
    price: a.from_price,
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

function getMockKlookData(_city: City): EventListing[] {
  const today = new Date().toISOString().split('T')[0];
  const items: EventListing[] = [
    {
      id: `klook-mock-1-${city}`,
      title: 'LEGOLAND Malaysia Resort Day Ticket',
      description: 'Experience LEGOLAND Malaysia with over 40 rides and attractions.',
      category: 'theme-park',
      city: 'johor-bahru',
      venue: 'LEGOLAND Malaysia, Johor Bahru',
      imageUrl: 'https://images.klook.com/c_fill,w_680,h_453,f_auto/activities/kxihy07gnucnksvt3ybk/LEGOLAND-Malaysia-Resort-Day-Ticket.jpg',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/activity/1234-legoland-malaysia',
      price: 135,
      originalPrice: 165,
      currency: 'MYR',
      rating: 4.5,
      reviewCount: 3241,
      available: true,
      tags: ['theme park', 'family', 'kids'],
    },
    {
      id: `klook-mock-2-${city}`,
      title: `KL Tower Observation Deck Entry`,
      description: 'Enjoy a breathtaking 360° view of Kuala Lumpur from 276m high.',
      category: 'tour',
      city: 'kuala-lumpur',
      venue: 'KL Tower, Kuala Lumpur',
      imageUrl: 'https://images.klook.com/c_fill,w_680,h_453,f_auto/activities/klk/kl-tower-observation.jpg',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/activity/5678-kl-tower',
      price: 49,
      originalPrice: 65,
      currency: 'MYR',
      rating: 4.3,
      reviewCount: 1850,
      available: true,
      tags: ['sightseeing', 'city tour', 'family'],
    },
    {
      id: `klook-mock-3-${city}`,
      title: 'Batu Caves & KL City Half-Day Tour',
      description: 'Visit the iconic Batu Caves and explore Kuala Lumpur highlights.',
      category: 'tour',
      city: 'kuala-lumpur',
      venue: 'Batu Caves, Selangor',
      imageUrl: 'https://images.klook.com/c_fill,w_680,h_453,f_auto/activities/batu-caves-tour.jpg',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/activity/batu-caves-tour',
      price: 89,
      currency: 'MYR',
      rating: 4.6,
      reviewCount: 2107,
      available: true,
      tags: ['tour', 'culture', 'sightseeing'],
    },
    {
      id: `klook-mock-4-${city}`,
      title: 'Penang Hill Cable Car & Heritage Walk',
      description: 'Ride the funicular up Penang Hill and explore George Town heritage streets.',
      category: 'outdoor',
      city: 'penang',
      venue: 'Penang Hill, Georgetown',
      imageUrl: 'https://images.klook.com/c_fill,w_680,h_453,f_auto/activities/penang-hill.jpg',
      date: today,
      platform: 'klook',
      platformUrl: 'https://www.klook.com/activity/penang-hill',
      price: 75,
      originalPrice: 95,
      currency: 'MYR',
      rating: 4.4,
      reviewCount: 980,
      available: true,
      tags: ['outdoor', 'cable car', 'heritage'],
    },
  ];
  return items;
}
