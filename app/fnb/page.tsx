'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { FnbDeal, FnbFilterState, City } from '@/types';
import DealCard from '@/components/DealCard';
import FnbFilterBar from '@/components/FnbFilterBar';
import Link from 'next/link';

const DEFAULT_FILTERS: FnbFilterState = {
  city: 'kuala-lumpur',
  cuisine: 'all',
  dealType: 'all',
  platform: 'all',
  sortBy: 'discount-desc',
  minDiscount: 0,
  validToday: false,
};

const PLATFORM_STATS = [
  { name: 'Fave',        emoji: '💚', desc: 'Cashback at restaurants' },
  { name: 'Eatigo',      emoji: '🍽️', desc: 'Up to 50% off (off-peak)' },
  { name: 'GrabFood',    emoji: '🟢', desc: 'Vouchers & free delivery' },
  { name: 'ShopeeFood',  emoji: '🛒', desc: 'Flash deals & vouchers' },
  { name: 'Boost',       emoji: '⚡', desc: 'E-wallet cashback' },
];

function FnbContent() {
  const searchParams = useSearchParams();
  const [deals, setDeals] = useState<FnbDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FnbFilterState>({
    ...DEFAULT_FILTERS,
    city: (searchParams.get('city') as City) || 'kuala-lumpur',
    platform: (searchParams.get('platform') as FnbFilterState['platform']) || 'all',
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadDeals() {
      try {
        const params = new URLSearchParams({
          city: filters.city,
          cuisine: filters.cuisine,
          dealType: filters.dealType,
          platform: filters.platform,
          sort: filters.sortBy,
          minDiscount: String(filters.minDiscount),
          validToday: String(filters.validToday),
        });
        const res = await fetch(`/api/fnb?${params}`, { signal: controller.signal });
        const data = await res.json();
        setDeals(data.deals || []);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) setDeals([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadDeals();
    return () => controller.abort();
  }, [filters]);

  function updateFilters(partial: Partial<FnbFilterState>) {
    setLoading(true);
    setFilters((prev) => ({ ...prev, ...partial }));
  }

  const topDiscount = deals.length
    ? Math.max(...deals.map((d) => d.discountPercent || 0))
    : 0;

  const hotDeals = deals.filter((d) => d.isHot || d.isNew).slice(0, 3);
  const eatigo = deals.filter((d) => d.platform === 'eatigo');
  const vouchers = deals.filter((d) => d.dealType === 'voucher');

  return (
    <div className="min-h-screen bg-orange-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-orange-500 via-red-500 to-pink-600 text-white">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="flex items-center gap-3 mb-2">
            <Link href="/" className="text-white/70 hover:text-white text-sm transition-colors">
              JomCuti 🇲🇾
            </Link>
            <span className="text-white/40">/</span>
            <span className="text-white text-sm font-medium">F&B Deals</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-2">
            🍜 Food & Beverage Deals
          </h1>
          <p className="text-orange-100 text-lg mb-1">
            Best restaurant vouchers, cashback & discounts across Malaysia
          </p>
          {topDiscount > 0 && (
            <p className="text-orange-200 text-sm">
              Best deal today: <span className="text-white font-bold">{topDiscount}% OFF</span>
            </p>
          )}

          {/* Platform pills */}
          <div className="flex flex-wrap gap-2 mt-6">
            {PLATFORM_STATS.map((p) => (
              <div key={p.name} className="bg-white/10 backdrop-blur-sm rounded-full px-3 py-1.5 text-sm">
                {p.emoji} <span className="font-semibold">{p.name}</span>
                <span className="text-orange-200 ml-1 text-xs hidden sm:inline">— {p.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Filter bar */}
        <FnbFilterBar filters={filters} onChange={updateFilters} total={deals.length} />

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl h-80 animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : deals.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🍽️</p>
            <p className="text-xl font-semibold text-gray-700">No deals found</p>
            <p className="text-gray-400 mt-2">Try a different city or remove some filters</p>
            <button
              onClick={() => { setLoading(true); setFilters(DEFAULT_FILTERS); }}
              className="mt-6 bg-orange-500 text-white px-6 py-2 rounded-full font-semibold hover:bg-orange-600 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Hot & New picks */}
            {hotDeals.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-gray-900 mb-3">🔥 Hot Picks</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {hotDeals.map((d) => <DealCard key={d.id} deal={d} />)}
                </div>
              </section>
            )}

            {/* Eatigo time-based deals */}
            {eatigo.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <h2 className="text-xl font-bold text-gray-900">🕐 Eatigo Time-Slot Deals</h2>
                  <span className="bg-orange-100 text-orange-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                    Up to 50% off
                  </span>
                </div>
                <p className="text-sm text-gray-500 mb-4">
                  Book during off-peak hours to unlock bigger discounts — no promo code needed.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {eatigo.map((d) => <DealCard key={d.id} deal={d} />)}
                </div>
              </section>
            )}

            {/* Voucher codes */}
            {vouchers.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-gray-900 mb-3">🏷️ Voucher Codes</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {vouchers.map((d) => <DealCard key={d.id} deal={d} />)}
                </div>
              </section>
            )}

            {/* All deals */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xl font-bold text-gray-900">All Deals</h2>
                <p className="text-sm text-gray-500">{deals.length} found</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {deals.map((d) => <DealCard key={d.id} deal={d} />)}
              </div>
            </section>
          </div>
        )}

        {/* How to use explainer */}
        <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-4">💡 How to Use F&B Deals</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: '🔍', title: 'Find a Deal', desc: 'Filter by cuisine, discount type, or platform' },
              { icon: '🏷️', title: 'Copy Voucher / Book Slot', desc: 'Grab the code or book your Eatigo time slot' },
              { icon: '🍴', title: 'Dine & Save', desc: 'Show at checkout or pay via app for instant savings' },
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
      </div>
    </div>
  );
}

export default function FnbPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-orange-50 flex items-center justify-center text-gray-500">Loading...</div>}>
      <FnbContent />
    </Suspense>
  );
}
