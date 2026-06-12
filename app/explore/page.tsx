'use client';
import { useState, useEffect, useCallback } from 'react';
import EventCard from '@/components/EventCard';
import FilterBar from '@/components/FilterBar';
import { AggregatedEvent, FilterState, City } from '@/types';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

const DEFAULT_FILTERS: FilterState = {
  city: 'kuala-lumpur',
  category: 'all',
  sortBy: 'date',
  maxPrice: 0,
  dateFilter: 'all',
};

function ExploreContent() {
  const searchParams = useSearchParams();
  const [events, setEvents] = useState<AggregatedEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterState>({
    ...DEFAULT_FILTERS,
    city: (searchParams.get('city') as City) || 'kuala-lumpur',
    dateFilter: (searchParams.get('date') as FilterState['dateFilter']) || 'all',
  });

  const fetchEvents = useCallback(async (f: FilterState) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        city: f.city,
        category: f.category,
        sort: f.sortBy,
        date: f.dateFilter,
        maxPrice: String(f.maxPrice),
      });
      const res = await fetch(`/api/events?${params}`);
      const data = await res.json();
      setEvents(data.events || []);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents(filters);
  }, [filters, fetchEvents]);

  function updateFilters(partial: Partial<FilterState>) {
    setFilters((prev) => ({ ...prev, ...partial }));
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="text-2xl font-extrabold text-indigo-700">
            JomCuti 🇲🇾
          </Link>
          <span className="text-gray-300">/</span>
          <h1 className="text-lg font-semibold text-gray-900">Explore Events</h1>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Filter bar */}
        <FilterBar filters={filters} onChange={updateFilters} total={events.length} />

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl h-64 animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🎭</p>
            <p className="text-xl font-semibold text-gray-700">No events found</p>
            <p className="text-gray-400 mt-2">Try adjusting your filters or selecting a different city</p>
            <button
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="mt-6 bg-indigo-600 text-white px-6 py-2 rounded-full font-semibold hover:bg-indigo-700 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            {/* Sort info bar */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing <span className="font-semibold text-gray-900">{events.length}</span> events
                {filters.sortBy === 'price-asc' && ' · sorted by price ↑'}
                {filters.sortBy === 'price-desc' && ' · sorted by price ↓'}
                {filters.sortBy === 'date' && ' · sorted by date'}
                {filters.sortBy === 'rating' && ' · sorted by rating'}
              </p>
              {events.length > 0 && (
                <p className="text-xs text-gray-400">
                  Best deal: <span className="font-semibold text-green-700">
                    {events[0]?.lowestPrice === 0 ? 'FREE' : `RM${Math.min(...events.map(e => e.lowestPrice)).toFixed(0)}`}
                  </span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>}>
      <ExploreContent />
    </Suspense>
  );
}
