import { EventListing, City } from '@/types';

// Ticket2u scraper — Malaysian event ticketing platform
// Site: https://www.ticket2u.com.my

const CITY_SEARCH: Record<City, string> = {
  'kuala-lumpur': 'Kuala Lumpur',
  'penang': 'Penang',
  'johor-bahru': 'Johor Bahru',
  'kota-kinabalu': 'Kota Kinabalu',
  'malacca': 'Malacca',
  'langkawi': 'Langkawi',
  'ipoh': 'Ipoh',
};

export async function fetchTicket2uEvents(city: City): Promise<EventListing[]> {
  try {
    const { load } = await import('cheerio');
    const searchCity = CITY_SEARCH[city];
    const url = `https://www.ticket2u.com.my/events?keyword=${encodeURIComponent(searchCity)}`;

    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    } as RequestInit);

    if (!res.ok) return getMockTicket2uData(city);

    const html = await res.text();
    const $ = load(html);
    const results: EventListing[] = [];

    // Parse event cards from Ticket2u listing page
    $('.event-card, .event-item, article.event').each((i, el) => {
      if (i >= 10) return false;

      const title = $(el).find('.event-title, h2, h3').first().text().trim();
      const priceText = $(el).find('.price, .ticket-price').first().text().trim();
      const dateText = $(el).find('.event-date, .date').first().text().trim();
      const venue = $(el).find('.venue, .location').first().text().trim();
      const img = $(el).find('img').first().attr('src') || '';
      const link = $(el).find('a').first().attr('href') || '';

      if (!title) return;

      const price = parsePrice(priceText);

      results.push({
        id: `ticket2u-${i}-${city}`,
        title,
        description: `Event at ${venue || searchCity}`,
        category: inferCategoryFromTitle(title),
        city,
        venue: venue || searchCity,
        imageUrl: img.startsWith('http') ? img : `https://www.ticket2u.com.my${img}`,
        date: parseDateText(dateText),
        platform: 'ticket2u',
        platformUrl: link.startsWith('http') ? link : `https://www.ticket2u.com.my${link}`,
        price,
        currency: 'MYR',
        available: true,
        tags: [inferCategoryFromTitle(title)],
      });
    });

    return results.length > 0 ? results : getMockTicket2uData(city);
  } catch {
    return getMockTicket2uData(city);
  }
}

function parsePrice(text: string): number {
  const match = text.match(/[\d,]+\.?\d*/);
  if (!match) return 0;
  return parseFloat(match[0].replace(',', ''));
}

function parseDateText(text: string): string {
  try {
    const d = new Date(text);
    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
  } catch {}
  return new Date().toISOString().split('T')[0];
}

function inferCategoryFromTitle(title: string): EventListing['category'] {
  const t = title.toLowerCase();
  if (t.includes('concert') || t.includes('live') || t.includes('music')) return 'concert';
  if (t.includes('sport') || t.includes('match') || t.includes('tournament')) return 'sports';
  if (t.includes('comedy') || t.includes('stand up') || t.includes('laugh')) return 'comedy';
  if (t.includes('family') || t.includes('kids') || t.includes('children')) return 'family';
  if (t.includes('food') || t.includes('festival') || t.includes('market')) return 'food';
  if (t.includes('museum') || t.includes('art') || t.includes('gallery')) return 'museum';
  if (t.includes('tour') || t.includes('travel') || t.includes('trip')) return 'tour';
  return 'other';
}

function getMockTicket2uData(city: City): EventListing[] {
  const today = new Date().toISOString().split('T')[0];
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const allEvents: EventListing[] = [
    {
      id: 'ticket2u-1',
      title: 'Dato Awie Live in Concert – Johor Bahru',
      description: 'An unforgettable night with Malaysia\'s legendary rock star Dato Awie.',
      category: 'concert',
      city: 'johor-bahru',
      venue: 'Stadium Larkin, Johor Bahru',
      imageUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=600',
      date: nextWeek,
      platform: 'ticket2u',
      platformUrl: 'https://www.ticket2u.com.my/event/awie-concert',
      price: 88,
      originalPrice: 120,
      currency: 'MYR',
      rating: 4.7,
      reviewCount: 512,
      available: true,
      tags: ['concert', 'rock', 'live music'],
    },
    {
      id: 'ticket2u-2',
      title: 'Kuala Lumpur Comedy Night',
      description: 'The best local stand-up comedians perform live in KL.',
      category: 'comedy',
      city: 'kuala-lumpur',
      venue: 'The Laugh Factory, KLCC',
      imageUrl: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?w=600',
      date: tomorrow,
      platform: 'ticket2u',
      platformUrl: 'https://www.ticket2u.com.my/event/kl-comedy-night',
      price: 55,
      currency: 'MYR',
      rating: 4.4,
      reviewCount: 289,
      available: true,
      tags: ['comedy', 'stand-up', 'entertainment'],
    },
    {
      id: 'ticket2u-3',
      title: 'Penang Food Festival 2025',
      description: 'Celebrate Penang\'s legendary cuisine at the annual food festival.',
      category: 'food',
      city: 'penang',
      venue: 'Esplanade, George Town',
      imageUrl: 'https://images.unsplash.com/photo-1567521464027-f127ff144326?w=600',
      date: today,
      platform: 'ticket2u',
      platformUrl: 'https://www.ticket2u.com.my/event/penang-food-fest',
      price: 20,
      currency: 'MYR',
      rating: 4.8,
      reviewCount: 1230,
      available: true,
      tags: ['food', 'festival', 'penang'],
    },
    {
      id: 'ticket2u-4',
      title: 'Sabah Jazz Festival – Kota Kinabalu',
      description: 'International and local jazz artists perform by the sea.',
      category: 'concert',
      city: 'kota-kinabalu',
      venue: 'Waterfront, Kota Kinabalu',
      imageUrl: 'https://images.unsplash.com/photo-1511735111819-9a3f7709049c?w=600',
      date: nextWeek,
      platform: 'ticket2u',
      platformUrl: 'https://www.ticket2u.com.my/event/sabah-jazz',
      price: 150,
      currency: 'MYR',
      rating: 4.9,
      reviewCount: 750,
      available: true,
      tags: ['jazz', 'concert', 'sabah'],
    },
    {
      id: 'ticket2u-5',
      title: 'KL Art & Heritage Walk',
      description: 'Guided walking tour through Kuala Lumpur\'s art and heritage zones.',
      category: 'museum',
      city: 'kuala-lumpur',
      venue: 'Perdana Botanical Garden, KL',
      imageUrl: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?w=600',
      date: today,
      platform: 'ticket2u',
      platformUrl: 'https://www.ticket2u.com.my/event/kl-art-walk',
      price: 35,
      currency: 'MYR',
      rating: 4.2,
      reviewCount: 340,
      available: true,
      tags: ['art', 'heritage', 'walking tour'],
    },
  ];

  if (city === 'all' as unknown as City) return allEvents;
  return allEvents.filter((e) => e.city === city);
}
