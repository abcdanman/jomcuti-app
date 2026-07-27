'use client';
import { useState, useEffect } from 'react';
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
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FilterState>({
    ...DEFAULT_FILTERS,
    city: (searchParams.get('city') as City) || 'kuala-lumpur',
    dateFilter: (searchParams.get('date') as FilterState['dateFilter']) || 'all',
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadEvents() {
      try {
        const params = new URLSearchParams({
          city: filters.city,
          category: filters.category,
          sort: filters.sortBy,
          date: filters.dateFilter,
          maxPrice: String(filters.maxPrice),
        });
        const res = await fetch(`/api/events?${params}`, { signal: controller.signal });
        const data = await res.json();
        setEvents(data.events || []);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) setEvents([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadEvents();
    return () => controller.abort();
  }, [filters]);

  function updateFilters(partial: Partial<FilterState>) {
    setLoading(true);
    setFilters((prev) => ({ ...prev, ...partial }));
  }

  const displayedEvents = search.trim()
    ? events.filter((e) =>
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.venue.toLowerCase().includes(search.toLowerCase()) ||
        e.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()))
      )
    : events;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-4 flex-wrap">
          <Link href="/" className="text-2xl font-extrabold text-indigo-700">
            JomCuti 🇲🇾
          </Link>
          <span className="text-gray-300">/</span>
          <h1 className="text-lg font-semibold text-gray-900">🎟️ Events</h1>
          <div className="flex-1 max-w-sm">
            <input
              type="search"
              placeholder="Search events, venues..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-gray-200 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
          <div className="ml-auto">
            <Link href="/fnb" className="bg-orange-500 text-white text-sm font-semibold px-4 py-2 rounded-full hover:bg-orange-600 transition-colors">
              🍜 F&B Deals
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Filter bar */}
        <FilterBar filters={filters} onChange={updateFilters} total={displayedEvents.length} />

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl h-64 animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : displayedEvents.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🎭</p>
            <p className="text-xl font-semibold text-gray-700">
              {search ? <>No results for &ldquo;{search}&rdquo;</> : 'No events found'}
            </p>
            <p className="text-gray-400 mt-2">
              {search ? 'Try a different search term' : 'Try adjusting your filters or selecting a different city'}
            </p>
            <button
              onClick={() => { setLoading(true); setFilters(DEFAULT_FILTERS); setSearch(''); }}
              className="mt-6 bg-indigo-600 text-white px-6 py-2 rounded-full font-semibold hover:bg-indigo-700 transition-colors"
            >
              Reset All
            </button>
          </div>
        ) : (
          <>
            {/* Sort info bar */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing <span className="font-semibold text-gray-900">{displayedEvents.length}</span> events
                {search && <span className="text-indigo-600"> for &ldquo;{search}&rdquo;</span>}
                {filters.sortBy === 'price-asc' && ' · sorted by price ↑'}
                {filters.sortBy === 'price-desc' && ' · sorted by price ↓'}
                {filters.sortBy === 'date' && ' · sorted by date'}
                {filters.sortBy === 'rating' && ' · sorted by rating'}
              </p>
              {displayedEvents.length > 0 && (
                <p className="text-xs text-gray-400">
                  Best deal: <span className="font-semibold text-green-700">
                    {(() => { const min = Math.min(...displayedEvents.map(e => e.lowestPrice)); return min === 0 ? 'FREE' : `RM${min.toFixed(0)}`; })()}
                  </span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedEvents.map((event) => (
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
