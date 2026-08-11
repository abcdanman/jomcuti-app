'use client';
/* External marketplace images come from changing provider domains. */
/* eslint-disable @next/next/no-img-element */
import { AggregatedEvent } from '@/types';
import Link from 'next/link';

const PLATFORM_COLORS: Record<string, string> = {
  klook: 'bg-red-500',
  ticket2u: 'bg-blue-500',
  ticketmaster: 'bg-purple-600',
  eventbrite: 'bg-orange-500',
  redbus: 'bg-red-700',
};

const PLATFORM_LABELS: Record<string, string> = {
  klook: 'Klook',
  ticket2u: 'Ticket2u',
  ticketmaster: 'TicketMaster',
  eventbrite: 'Eventbrite',
  redbus: 'RedBus',
};

const CATEGORY_EMOJI: Record<string, string> = {
  'theme-park': '🎢',
  concert: '🎵',
  sports: '⚽',
  museum: '🏛️',
  tour: '🗺️',
  food: '🍜',
  comedy: '😄',
  family: '👨‍👩‍👧',
  outdoor: '🌿',
  other: '🎭',
};

interface Props {
  event: AggregatedEvent;
  compact?: boolean;
}

export default function EventCard({ event, compact = false }: Props) {
  const savings =
    event.listings.some((l) => l.originalPrice)
      ? Math.max(0, ...event.listings.map((l) => (l.originalPrice || l.price) - l.price))
      : 0;

  const formattedDate = new Date(event.date).toLocaleDateString('en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const topRating = Math.max(...event.listings.map((l) => l.rating || 0));

  return (
    <div className="group bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100">
      {/* Image */}
      <div className="relative overflow-hidden" style={{ height: compact ? 160 : 200 }}>
        {event.imageUrl ? (
          <img
            src={event.imageUrl}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=600';
            }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-5xl">
            {CATEGORY_EMOJI[event.category] || '🎭'}
          </div>
        )}

        {/* Category badge */}
        <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-medium text-gray-700">
          {CATEGORY_EMOJI[event.category]} {event.category.replace('-', ' ')}
        </div>

        {/* Savings badge */}
        {savings > 0 && (
          <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-bold">
            Save RM{savings}
          </div>
        )}

        {/* Multi-platform badge */}
        {event.listings.length > 1 && (
          <div className="absolute bottom-2 right-2 bg-indigo-600 text-white px-2 py-1 rounded-full text-xs font-semibold">
            {event.listings.length} platforms
          </div>
        )}

        {event.isSample && (
          <div className="absolute bottom-2 left-2 bg-slate-900/85 text-white px-2 py-1 rounded-full text-xs font-semibold">
            Sample listing
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-bold text-gray-900 text-sm leading-tight line-clamp-2 mb-1">
          {event.title}
        </h3>

        <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
          <span>📍</span> {event.venue}
          <span className="mx-1">·</span>
          <span>📅</span> {formattedDate}
        </p>

        {topRating > 0 && (
          <div className="flex items-center gap-1 mb-2">
            <span className="text-yellow-400 text-xs">{'★'.repeat(Math.min(5, Math.round(topRating)))}</span>
            <span className="text-xs text-gray-500">{topRating.toFixed(1)}</span>
          </div>
        )}

        {/* Platform pills */}
        <div className="flex flex-wrap gap-1 mb-3">
          {event.listings.slice(0, 3).map((l) => (
            <span
              key={l.platform}
              className={`text-white text-xs px-2 py-0.5 rounded-full ${PLATFORM_COLORS[l.platform] || 'bg-gray-500'}`}
            >
              {PLATFORM_LABELS[l.platform]}
            </span>
          ))}
        </div>

        {/* Price row */}
        <div className="flex items-center justify-between">
          <div>
            {event.priceStatus === 'free' ? (
              <span className="text-green-600 font-bold text-sm">FREE</span>
            ) : event.priceStatus === 'unknown' ? (
              <span className="text-gray-600 font-bold text-sm">Check price</span>
            ) : (
              <div>
                <span className="text-xs text-gray-500">from </span>
                <span className="font-bold text-indigo-700 text-lg">
                  RM{event.lowestPrice.toFixed(0)}
                </span>
                {event.highestPrice > event.lowestPrice && (
                  <span className="text-xs text-gray-400 ml-1">
                    – RM{event.highestPrice.toFixed(0)}
                  </span>
                )}
              </div>
            )}
          </div>

          <Link
            href={`/compare?id=${event.id}&city=${event.city}`}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-3 py-2 rounded-lg font-semibold transition-colors"
          >
            {event.listings.length > 1 ? 'Compare prices →' : 'View details →'}
          </Link>
        </div>
      </div>
    </div>
  );
}
