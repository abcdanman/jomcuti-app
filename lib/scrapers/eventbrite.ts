import { EventListing, City } from '@/types';
import { addDays, getMalaysiaDateString } from '@/lib/date';
import { fetchWithTimeout } from '@/lib/http';

// Eventbrite API — free public API
// Get your key at: https://www.eventbrite.com/platform/api
const EB_TOKEN = process.env.EVENTBRITE_TOKEN || '';

const CITY_SEARCH: Record<City, string> = {
  'kuala-lumpur': 'Kuala Lumpur, Malaysia',
  'penang': 'Penang, Malaysia',
  'johor-bahru': 'Johor Bahru, Malaysia',
  'kota-kinabalu': 'Kota Kinabalu, Malaysia',
  'malacca': 'Malacca, Malaysia',
  'langkawi': 'Langkawi, Malaysia',
  'ipoh': 'Ipoh, Malaysia',
};

export async function fetchEventbriteEvents(city: City): Promise<EventListing[]> {
  try {
    if (!EB_TOKEN) return getMockEventbriteData(city);

    const location = encodeURIComponent(CITY_SEARCH[city]);
    const url = `https://www.eventbriteapi.com/v3/events/search/?location.address=${location}&expand=venue,ticket_classes&token=${EB_TOKEN}`;

    const res = await fetchWithTimeout(url);
    if (!res.ok) return getMockEventbriteData(city);

    const data = await res.json();
    return (data.events || []).slice(0, 10).map((e: EBEvent) => mapEBEvent(e, city));
  } catch {
    return getMockEventbriteData(city);
  }
}

interface EBEvent {
  id: string;
  name: { text: string };
  description: { text: string };
  url: string;
  start: { local: string };
  end: { local: string };
  logo?: { url: string };
  venue?: { name: string };
  ticket_classes?: { cost?: { major_value: string } }[];
  category_id?: string;
  is_free?: boolean;
}

function mapEBEvent(e: EBEvent, city: City): EventListing {
  const ticketClass = e.ticket_classes?.find((t) => t.cost);
  const price = ticketClass?.cost?.major_value ? parseFloat(ticketClass.cost.major_value) : 0;
  const priceStatus = e.is_free ? 'free' : ticketClass?.cost ? 'priced' : 'unknown';

  return {
    id: `eventbrite-${e.id}`,
    title: e.name.text,
    description: e.description?.text?.slice(0, 200) || '',
    category: 'other',
    city,
    venue: e.venue?.name || CITY_SEARCH[city],
    imageUrl: e.logo?.url || '',
    date: e.start.local.split('T')[0],
    endDate: e.end?.local?.split('T')[0],
    platform: 'eventbrite',
    platformUrl: e.url,
    price,
    priceStatus,
    currency: 'MYR',
    available: true,
    tags: [],
  };
}

function getMockEventbriteData(city: City): EventListing[] {
  const today = getMalaysiaDateString();
  const tomorrow = addDays(today, 1);

  const allEvents: EventListing[] = [
    {
      id: 'eventbrite-mock-1',
      title: 'Tech & Innovation Summit KL',
      description: 'Malaysia\'s biggest tech conference with speakers from Google, Meta and local startups.',
      category: 'other',
      city: 'kuala-lumpur',
      venue: 'KL Convention Centre',
      imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600',
      date: tomorrow,
      platform: 'eventbrite',
      platformUrl: 'https://www.eventbrite.com/d/malaysia--kuala-lumpur/technology/',
      price: 0,
      priceStatus: 'free',
      currency: 'MYR',
      rating: 4.3,
      reviewCount: 120,
      available: true,
      tags: ['tech', 'conference', 'free'],
    },
    {
      id: 'eventbrite-mock-2',
      title: 'Yoga by the Beach – Langkawi',
      description: 'Morning yoga session on the pristine beaches of Langkawi.',
      category: 'outdoor',
      city: 'langkawi',
      venue: 'Pantai Cenang, Langkawi',
      imageUrl: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=600',
      date: today,
      platform: 'eventbrite',
      platformUrl: 'https://www.eventbrite.com/e/yoga-langkawi',
      price: 30,
      priceStatus: 'priced',
      currency: 'MYR',
      rating: 4.7,
      reviewCount: 88,
      available: true,
      tags: ['yoga', 'wellness', 'outdoor'],
    },
    {
      id: 'eventbrite-mock-3',
      title: 'Malacca Heritage Photography Walk',
      description: 'Guided photography walk through Malacca\'s UNESCO World Heritage streets.',
      category: 'tour',
      city: 'malacca',
      venue: 'Jonker Street, Malacca',
      imageUrl: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=600',
      date: today,
      platform: 'eventbrite',
      platformUrl: 'https://www.eventbrite.com/e/malacca-photo-walk',
      price: 25,
      priceStatus: 'priced',
      currency: 'MYR',
      rating: 4.6,
      reviewCount: 210,
      available: true,
      tags: ['photography', 'heritage', 'walking'],
    },
  ];

  return allEvents.filter((event) => event.city === city).map((event) => ({ ...event, isSample: true }));
}
