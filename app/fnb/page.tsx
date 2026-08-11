'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FnbDeal, FnbFilterState } from '@/types';
import DealCard from '@/components/DealCard';
import FnbFilterBar from '@/components/FnbFilterBar';
import {
  CITIES,
  CUISINES,
  DEAL_TYPES,
  FNB_PLATFORMS,
  FNB_SORTS,
  cleanSearch,
  isOneOf,
  parseBoundedNumber,
} from '@/lib/options';

const DEFAULT_FILTERS: FnbFilterState = {
  city: 'kuala-lumpur',
  cuisine: 'all',
  dealType: 'all',
  platform: 'all',
  sortBy: 'discount-desc',
  minDiscount: 0,
  validToday: false,
  search: '',
};

const PLATFORM_STATS = [
  { name: 'Fave', emoji: '💚', desc: 'Cashback at restaurants' },
  { name: 'Eatigo', emoji: '🍽️', desc: 'Off-peak bookings' },
  { name: 'GrabFood', emoji: '🟢', desc: 'Vouchers & delivery' },
  { name: 'ShopeeFood', emoji: '🛒', desc: 'Flash deals & vouchers' },
  { name: 'Boost', emoji: '⚡', desc: 'E-wallet cashback' },
];

type DataMode = 'live' | 'sample' | 'mixed';

function FnbContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [deals, setDeals] = useState<FnbDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [dataMode, setDataMode] = useState<DataMode>('live');
  const filters = readFilters(searchParams);
  const queryString = dealQuery(filters).toString();

  useEffect(() => {
    const controller = new AbortController();

    async function loadDeals() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`/api/fnb?${queryString}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load deals');
        setDeals(data.deals || []);
        setDataMode(data.dataMode || 'live');
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return;
        setDeals([]);
        setError(requestError instanceof Error ? requestError.message : 'Unable to load deals');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadDeals();
    return () => controller.abort();
  }, [queryString, reloadKey]);

  function updateFilters(partial: Partial<FnbFilterState>) {
    const next = { ...filters, ...partial };
    router.replace(`${pathname}?${dealQuery(next)}`, { scroll: false });
  }

  function resetFilters() {
    router.replace(pathname, { scroll: false });
  }

  const topDiscount = deals.length ? Math.max(...deals.map((deal) => deal.discountPercent || 0)) : 0;
  const featuredDeals = deals.filter((deal) => deal.isHot || deal.isNew).slice(0, 3);
  const featuredIds = new Set(featuredDeals.map((deal) => deal.id));
  const remainingDeals = deals.filter((deal) => !featuredIds.has(deal.id));

  return (
    <div className="min-h-screen bg-orange-50">
      <div className="bg-gradient-to-br from-orange-500 via-red-500 to-pink-600 text-white">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="flex items-center gap-3 mb-2">
            <Link href="/" className="text-white/70 hover:text-white text-sm transition-colors">JomCuti 🇲🇾</Link>
            <span className="text-white/40">/</span>
            <span className="text-white text-sm font-medium">F&B Deals</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-2">🍜 Food & Beverage Deals</h1>
          <p className="text-orange-100 text-lg mb-1">Discover restaurant vouchers, cashback and discounts across Malaysia</p>
          {topDiscount > 0 && (
            <p className="text-orange-200 text-sm">Highest listed discount: <span className="text-white font-bold">{topDiscount}% OFF</span></p>
          )}

          <div className="flex flex-wrap gap-2 mt-6">
            {PLATFORM_STATS.map((platform) => (
              <div key={platform.name} className="bg-white/10 backdrop-blur-sm rounded-full px-3 py-1.5 text-sm">
                {platform.emoji} <span className="font-semibold">{platform.name}</span>
                <span className="text-orange-200 ml-1 text-xs hidden sm:inline">— {platform.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <FnbFilterBar filters={filters} onChange={updateFilters} total={deals.length} />

        {!loading && dataMode !== 'live' && deals.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
            <strong>{dataMode === 'sample' ? 'Sample mode:' : 'Mixed data:'}</strong>{' '}
            provider promotions could not all be verified live. Sample listings and example voucher codes are labelled; check the provider before ordering.
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-label="Loading deals">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="bg-white rounded-2xl h-80 animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-20" role="alert">
            <p className="text-5xl mb-4">📡</p>
            <p className="text-xl font-semibold text-gray-700">Couldn&apos;t load deals</p>
            <p className="text-gray-500 mt-2">{error}</p>
            <button onClick={() => setReloadKey((key) => key + 1)} className="mt-6 bg-orange-500 text-white px-6 py-2 rounded-full font-semibold hover:bg-orange-600">
              Try Again
            </button>
          </div>
        ) : deals.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🍽️</p>
            <p className="text-xl font-semibold text-gray-700">No deals found</p>
            <p className="text-gray-400 mt-2">Try a different search, city, or fewer filters.</p>
            <button onClick={resetFilters} className="mt-6 bg-orange-500 text-white px-6 py-2 rounded-full font-semibold hover:bg-orange-600">
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-8" aria-live="polite">
            {featuredDeals.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-gray-900 mb-3">🔥 Featured Picks</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {featuredDeals.map((deal) => <DealCard key={deal.id} deal={deal} />)}
                </div>
              </section>
            )}

            {remainingDeals.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xl font-bold text-gray-900">{featuredDeals.length ? 'More Deals' : 'All Deals'}</h2>
                  <p className="text-sm text-gray-500">{deals.length} found</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {remainingDeals.map((deal) => <DealCard key={deal.id} deal={deal} />)}
                </div>
              </section>
            )}
          </div>
        )}

        <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-4">💡 How to Use F&B Deals</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: '🔍', title: 'Find a Deal', desc: 'Filter by cuisine, discount type, platform, or validity' },
              { icon: '✅', title: 'Verify the Offer', desc: 'Check the provider for current terms, slots, and availability' },
              { icon: '🍴', title: 'Book or Order', desc: 'Use the verified code or booking link on the provider app' },
            ].map((step) => (
              <div key={step.title} className="flex gap-3">
                <span className="text-2xl shrink-0">{step.icon}</span>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{step.title}</p>
                  <p className="text-gray-500 text-xs mt-0.5">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function readFilters(params: Pick<URLSearchParams, 'get'>): FnbFilterState {
  const city = params.get('city');
  const cuisine = params.get('cuisine');
  const dealType = params.get('dealType');
  const platform = params.get('platform');
  const sort = params.get('sort');
  return {
    city: isOneOf(city, CITIES) ? city : DEFAULT_FILTERS.city,
    cuisine: cuisine === 'all' || isOneOf(cuisine, CUISINES) ? cuisine : DEFAULT_FILTERS.cuisine,
    dealType: dealType === 'all' || isOneOf(dealType, DEAL_TYPES) ? dealType : DEFAULT_FILTERS.dealType,
    platform: platform === 'all' || isOneOf(platform, FNB_PLATFORMS) ? platform : DEFAULT_FILTERS.platform,
    sortBy: isOneOf(sort, FNB_SORTS) ? sort : DEFAULT_FILTERS.sortBy,
    minDiscount: parseBoundedNumber(params.get('minDiscount'), 0, 0, 100),
    validToday: params.get('validToday') === 'true',
    search: cleanSearch(params.get('q')),
  };
}

function dealQuery(filters: FnbFilterState): URLSearchParams {
  const params = new URLSearchParams();
  params.set('city', filters.city);
  if (filters.cuisine !== DEFAULT_FILTERS.cuisine) params.set('cuisine', filters.cuisine);
  if (filters.dealType !== DEFAULT_FILTERS.dealType) params.set('dealType', filters.dealType);
  if (filters.platform !== DEFAULT_FILTERS.platform) params.set('platform', filters.platform);
  if (filters.sortBy !== DEFAULT_FILTERS.sortBy) params.set('sort', filters.sortBy);
  if (filters.minDiscount > 0) params.set('minDiscount', String(filters.minDiscount));
  if (filters.validToday) params.set('validToday', 'true');
  if (filters.search.trim()) params.set('q', filters.search.trim());
  return params;
}

export default function FnbPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-orange-50 flex items-center justify-center text-gray-500">Loading...</div>}>
      <FnbContent />
    </Suspense>
  );
}
