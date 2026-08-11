import { EventListing, City } from '@/types';
import { addDays, getMalaysiaDateString } from '@/lib/date';
import { fetchWithTimeout } from '@/lib/http';

// TicketMaster Discovery API — free public API
// Get your key at: https://developer.ticketmaster.com/
const TM_API_KEY = process.env.TICKETMASTER_API_KEY || '';

const CITY_COORDS: Record<City, { lat: number; lon: number }> = {
  'kuala-lumpur': { lat: 3.139, lon: 101.6869 },
  'penang': { lat: 5.4141, lon: 100.3288 },
  'johor-bahru': { lat: 1.4854, lon: 103.7618 },
  'kota-kinabalu': { lat: 5.9804, lon: 116.0735 },
  'malacca': { lat: 2.1896, lon: 102.2501 },
  'langkawi': { lat: 6.3500, lon: 99.8000 },
  'ipoh': { lat: 4.5975, lon: 101.0901 },
};

export async function fetchTicketMasterEvents(city: City): Promise<EventListing[]> {
  try {
    if (!TM_API_KEY) return getMockTMData(city);
    const coords = CITY_COORDS[city];
    const url = new URL('https://app.ticketmaster.com/discovery/v2/events.json');
    url.searchParams.set('apikey', TM_API_KEY);
    url.searchParams.set('countryCode', 'MY');
    url.searchParams.set('latlong', `${coords.lat},${coords.lon}`);
    url.searchParams.set('radius', '50');
    url.searchParams.set('unit', 'km');
    url.searchParams.set('size', '20');

    const res = await fetchWithTimeout(url);

    if (!res.ok) return getMockTMData(city);

    const data = await res.json();
    const events = data._embedded?.events || [];

    return events.map((e: TMEvent) => mapTMEvent(e, city)).filter(Boolean);
  } catch {
    return getMockTMData(city);
  }
}

interface TMEvent {
  id: string;
  name: string;
  url: string;
  images: { url: string; width: number }[];
  dates: { start: { localDate: string } };
  classifications?: { segment?: { name: string }; genre?: { name: string } }[];
  priceRanges?: { min: number; max: number; currency: string }[];
  _embedded?: { venues?: { name: string }[] };
  pleaseNote?: string;
}

function mapTMEvent(e: TMEvent, city: City): EventListing {
  const venue = e._embedded?.venues?.[0]?.name || '';
  const priceRange = e.priceRanges?.[0];
  const price = priceRange ? priceRange.min : 0;
  const classification = e.classifications?.[0];
  const segment = classification?.segment?.name?.toLowerCase() || '';

  const bestImage = e.images?.sort((a, b) => b.width - a.width)?.[0]?.url || '';

  return {
    id: `ticketmaster-${e.id}`,
    title: e.name,
    description: e.pleaseNote || `Event at ${venue}`,
    category: segmentToCategory(segment),
    city,
    venue,
    imageUrl: bestImage,
    date: e.dates?.start?.localDate || getMalaysiaDateString(),
    platform: 'ticketmaster',
    platformUrl: e.url,
    price,
    priceStatus: priceRange ? 'priced' : 'unknown',
    currency: 'MYR',
    available: true,
    tags: [segment, classification?.genre?.name || ''].filter(Boolean),
  };
}

function segmentToCategory(segment: string): EventListing['category'] {
  if (segment.includes('music')) return 'concert';
  if (segment.includes('sport')) return 'sports';
  if (segment.includes('art') || segment.includes('theatre')) return 'museum';
  if (segment.includes('family')) return 'family';
  return 'other';
}

function getMockTMData(city: City): EventListing[] {
  const today = getMalaysiaDateString();
  const nextMonth = addDays(today, 30);
  const allEvents: EventListing[] = [
    {
      id: `ticketmaster-mock-1-${city}`,
      title: 'International Pop Music Festival Malaysia',
      description: 'Three days of international pop, R&B and electronic music.',
      category: 'concert',
      city: 'kuala-lumpur',
      venue: 'Stadium Bukit Jalil, Kuala Lumpur',
      imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600',
      date: nextMonth,
      platform: 'ticketmaster',
      platformUrl: 'https://www.ticketmaster.my/event/intl-pop-fest',
      price: 288,
      priceStatus: 'priced',
      originalPrice: 350,
      currency: 'MYR',
      rating: 4.8,
      reviewCount: 423,
      available: true,
      tags: ['music', 'pop', 'festival'],
    },
    {
      id: `ticketmaster-mock-2-${city}`,
      title: 'Malaysia Premier League Football Match',
      description: 'Catch the top Malaysian football clubs battle it out live.',
      category: 'sports',
      city: 'kuala-lumpur',
      venue: 'National Stadium, Bukit Jalil',
      imageUrl: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600',
      date: addDays(today, 3),
      platform: 'ticketmaster',
      platformUrl: 'https://www.ticketmaster.my/event/mpl-football',
      price: 60,
      priceStatus: 'priced',
      currency: 'MYR',
      rating: 4.5,
      reviewCount: 892,
      available: true,
      tags: ['football', 'sports', 'live'],
    },
  ];

  return allEvents.filter((event) => event.city === city).map((event) => ({ ...event, isSample: true }));
}
