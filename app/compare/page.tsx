'use client';
/* External marketplace images come from changing provider domains. */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AggregatedEvent } from '@/types';
import PriceComparison from '@/components/PriceComparison';
import Link from 'next/link';
import { Suspense } from 'react';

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

function CompareContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const city = searchParams.get('city') || 'kuala-lumpur';

  const [event, setEvent] = useState<AggregatedEvent | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState(id ? '' : 'No event selected');

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();

    async function loadEvent() {
      try {
        const response = await fetch(`/api/compare?id=${encodeURIComponent(id!)}&city=${encodeURIComponent(city)}`, {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to load event');
        setEvent(data.event);
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return;
        setError(requestError instanceof Error ? requestError.message : 'Failed to load event');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadEvent();
    return () => controller.abort();
  }, [id, city]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-bounce">🎭</div>
          <p className="text-gray-500">Comparing prices...</p>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl font-semibold text-gray-700">{error || 'Event not found'}</p>
          <Link href="/explore" className="mt-4 inline-block text-indigo-600 hover:underline">
            ← Back to Explore
          </Link>
        </div>
      </div>
    );
  }

  const formattedDate = new Date(event.date).toLocaleDateString('en-MY', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="text-2xl font-extrabold text-indigo-700">JomCuti 🇲🇾</Link>
          <span className="text-gray-300">/</span>
          <Link href={`/explore?city=${event.city}`} className="text-gray-500 hover:text-indigo-700 text-sm">Explore</Link>
          <span className="text-gray-300">/</span>
          <span className="text-gray-900 text-sm font-medium truncate">{event.title}</span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Event hero */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {event.imageUrl && (
            <div className="h-64 overflow-hidden">
              <img
                src={event.imageUrl}
                alt={event.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          )}
          <div className="p-6">
            <div className="flex items-start gap-3">
              <span className="text-3xl">{CATEGORY_EMOJI[event.category] || '🎭'}</span>
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900 mb-1">{event.title}</h1>
                <p className="text-gray-500 text-sm mb-2">
                  📍 {event.venue} · 📅 {formattedDate}
                </p>
                <p className="text-gray-700 text-sm leading-relaxed">{event.description}</p>
              </div>
            </div>

            {event.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {event.tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Price comparison table */}
        <PriceComparison event={event} />

        {/* Price summary card */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
            <p className="text-xs text-gray-500 mb-1">Lowest Price</p>
            <p className="text-2xl font-bold text-green-700">
              {event.priceStatus === 'free' ? 'FREE' : event.priceStatus === 'priced' ? `RM${event.lowestPrice.toFixed(0)}` : 'Check price'}
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
            <p className="text-xs text-gray-500 mb-1">Highest Price</p>
            <p className="text-2xl font-bold text-red-600">
              {event.priceStatus === 'free' && event.highestPrice === 0 ? 'FREE' : event.highestPrice > 0 ? `RM${event.highestPrice.toFixed(0)}` : '—'}
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
            <p className="text-xs text-gray-500 mb-1">Platforms</p>
            <p className="text-2xl font-bold text-indigo-700">{event.listings.length}</p>
          </div>
        </div>

        <Link
          href={`/explore?city=${event.city}`}
          className="inline-block text-indigo-600 hover:underline text-sm"
        >
          ← Back to {event.city.replace('-', ' ')} events
        </Link>
      </div>
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>}>
      <CompareContent />
    </Suspense>
  );
}
