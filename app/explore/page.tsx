'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import EventCard from '@/components/EventCard';
import FilterBar from '@/components/FilterBar';
import { AggregatedEvent, FilterState } from '@/types';
import { CATEGORIES, CITIES, DATE_FILTERS, EVENT_SORTS, cleanSearch, isOneOf, parseBoundedNumber } from '@/lib/options';

const DEFAULT_FILTERS: FilterState = {
  city: 'kuala-lumpur',
  category: 'all',
  sortBy: 'date',
  maxPrice: 0,
  dateFilter: 'all',
  search: '',
};

type DataMode = 'live' | 'sample' | 'mixed';

function ExploreContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [events, setEvents] = useState<AggregatedEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [dataMode, setDataMode] = useState<DataMode>('live');
  const filters = readFilters(searchParams);
  const queryString = eventQuery(filters).toString();

  useEffect(() => {
    const controller = new AbortController();

    async function loadEvents() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`/api/events?${queryString}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load events');
        setEvents(data.events || []);
        setDataMode(data.dataMode || 'live');
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return;
        setEvents([]);
        setError(requestError instanceof Error ? requestError.message : 'Unable to load events');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadEvents();
    return () => controller.abort();
  }, [queryString, reloadKey]);

  function updateFilters(partial: Partial<FilterState>) {
    const next = { ...filters, ...partial };
    const query = eventQuery(next);
    router.replace(`${pathname}?${query}`, { scroll: false });
  }

  function resetFilters() {
    router.replace(pathname, { scroll: false });
  }

  const pricedEvents = events.filter((event) => event.priceStatus !== 'unknown');
  const bestDeal = pricedEvents.length
    ? Math.min(...pricedEvents.map((event) => event.lowestPrice))
    : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-4 flex-wrap">
          <Link href="/" className="text-2xl font-extrabold text-indigo-700">
            JomCuti 🇲🇾
          </Link>
          <span className="text-gray-300">/</span>
          <h1 className="text-lg font-semibold text-gray-900">🎟️ Events</h1>
          <div className="flex-1 min-w-56 max-w-sm">
            <label htmlFor="event-search" className="sr-only">Search events</label>
            <input
              id="event-search"
              type="search"
              placeholder="Search events, venues..."
              value={filters.search}
              onChange={(event) => updateFilters({ search: event.target.value.slice(0, 100) })}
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

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <FilterBar filters={filters} onChange={updateFilters} total={events.length} />

        {!loading && dataMode !== 'live' && events.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
            <strong>{dataMode === 'sample' ? 'Sample mode:' : 'Mixed data:'}</strong>{' '}
            one or more live provider feeds were unavailable. Sample listings are labelled; verify details before booking.
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-label="Loading events">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="bg-white rounded-2xl h-64 animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-20" role="alert">
            <p className="text-5xl mb-4">📡</p>
            <p className="text-xl font-semibold text-gray-700">Couldn&apos;t load events</p>
            <p className="text-gray-500 mt-2">{error}</p>
            <button onClick={() => setReloadKey((key) => key + 1)} className="mt-6 bg-indigo-600 text-white px-6 py-2 rounded-full font-semibold hover:bg-indigo-700">
              Try Again
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🎭</p>
            <p className="text-xl font-semibold text-gray-700">
              {filters.search ? <>No results for &ldquo;{filters.search}&rdquo;</> : 'No events found'}
            </p>
            <p className="text-gray-400 mt-2">Try another city, date, or fewer filters.</p>
            <button onClick={resetFilters} className="mt-6 bg-indigo-600 text-white px-6 py-2 rounded-full font-semibold hover:bg-indigo-700">
              Reset All
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-4" aria-live="polite">
              <p className="text-sm text-gray-500">
                Showing <span className="font-semibold text-gray-900">{events.length}</span> events
                {filters.sortBy === 'price-asc' && ' · sorted by price ↑'}
                {filters.sortBy === 'price-desc' && ' · sorted by price ↓'}
                {filters.sortBy === 'date' && ' · sorted by date'}
                {filters.sortBy === 'rating' && ' · sorted by rating'}
              </p>
              {bestDeal !== null && (
                <p className="text-xs text-gray-500 whitespace-nowrap">
                  Best listed price: <span className="font-semibold text-green-700">{bestDeal === 0 ? 'FREE' : `RM${bestDeal.toFixed(0)}`}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {events.map((event) => <EventCard key={event.id} event={event} />)}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function readFilters(params: Pick<URLSearchParams, 'get'>): FilterState {
  const city = params.get('city');
  const category = params.get('category');
  const sort = params.get('sort');
  const date = params.get('date');
  return {
    city: isOneOf(city, CITIES) ? city : DEFAULT_FILTERS.city,
    category: category === 'all' || isOneOf(category, CATEGORIES) ? category : DEFAULT_FILTERS.category,
    sortBy: isOneOf(sort, EVENT_SORTS) ? sort : DEFAULT_FILTERS.sortBy,
    maxPrice: parseBoundedNumber(params.get('maxPrice'), 0, 0, 10_000),
    dateFilter: isOneOf(date, DATE_FILTERS) ? date : DEFAULT_FILTERS.dateFilter,
    search: cleanSearch(params.get('q')),
  };
}

function eventQuery(filters: FilterState): URLSearchParams {
  const params = new URLSearchParams();
  params.set('city', filters.city);
  if (filters.category !== DEFAULT_FILTERS.category) params.set('category', filters.category);
  if (filters.sortBy !== DEFAULT_FILTERS.sortBy) params.set('sort', filters.sortBy);
  if (filters.dateFilter !== DEFAULT_FILTERS.dateFilter) params.set('date', filters.dateFilter);
  if (filters.maxPrice > 0) params.set('maxPrice', String(filters.maxPrice));
  if (filters.search.trim()) params.set('q', filters.search.trim());
  return params;
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>}>
      <ExploreContent />
    </Suspense>
  );
}
