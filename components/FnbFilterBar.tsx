'use client';
import { FnbFilterState, Cuisine, DealType, FnbPlatform, City } from '@/types';

const CITIES: { value: City; label: string }[] = [
  { value: 'kuala-lumpur', label: '🏙️ KL' },
  { value: 'penang', label: '🌊 Penang' },
  { value: 'johor-bahru', label: '🌆 JB' },
  { value: 'kota-kinabalu', label: '🏔️ KK' },
  { value: 'malacca', label: '🏰 Malacca' },
  { value: 'langkawi', label: '🏝️ Langkawi' },
  { value: 'ipoh', label: '🌳 Ipoh' },
];

const CUISINES: { value: Cuisine | 'all'; label: string }[] = [
  { value: 'all', label: 'All Cuisine' },
  { value: 'malaysian', label: '🍜 Malaysian' },
  { value: 'chinese', label: '🥢 Chinese' },
  { value: 'indian', label: '🍛 Indian' },
  { value: 'western', label: '🍔 Western' },
  { value: 'japanese', label: '🍱 Japanese' },
  { value: 'korean', label: '🥘 Korean' },
  { value: 'cafe', label: '☕ Café' },
  { value: 'fast-food', label: '🍟 Fast Food' },
  { value: 'seafood', label: '🦐 Seafood' },
  { value: 'buffet', label: '🍽️ Buffet' },
];

const DEAL_TYPES: { value: DealType | 'all'; label: string }[] = [
  { value: 'all', label: 'All Deals' },
  { value: 'percent-off', label: '% Discount' },
  { value: 'cashback', label: '💰 Cashback' },
  { value: 'bogo', label: 'Buy 1 Get 1' },
  { value: 'fixed-off', label: 'Fixed RM Off' },
  { value: 'free-item', label: 'Free Item' },
  { value: 'voucher', label: '🏷️ Voucher Code' },
];

const PLATFORMS: { value: FnbPlatform | 'all'; label: string }[] = [
  { value: 'all', label: 'All Platforms' },
  { value: 'fave', label: '💚 Fave' },
  { value: 'eatigo', label: '🍽️ Eatigo' },
  { value: 'grab', label: '🟢 GrabFood' },
  { value: 'shopee-food', label: '🛒 ShopeeFood' },
  { value: 'boost', label: '⚡ Boost' },
];

const SORT_OPTIONS: { value: FnbFilterState['sortBy']; label: string }[] = [
  { value: 'discount-desc', label: 'Highest Discount' },
  { value: 'discount-asc', label: 'Lowest Discount' },
  { value: 'rating', label: 'Best Rated' },
  { value: 'newest', label: 'Newest' },
];

interface Props {
  filters: FnbFilterState;
  onChange: (f: Partial<FnbFilterState>) => void;
  total: number;
}

export default function FnbFilterBar({ filters, onChange, total }: Props) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-4">
      <div>
        <label htmlFor="deal-search" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Search deals
        </label>
        <input
          id="deal-search"
          type="search"
          value={filters.search}
          onChange={(event) => onChange({ search: event.target.value.slice(0, 100) })}
          placeholder="Restaurant, cuisine, neighbourhood..."
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
        />
      </div>

      {/* City pills */}
      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          City
        </label>
        <div className="flex flex-wrap gap-2">
          {CITIES.map((c) => (
            <button
              type="button"
              key={c.value}
              onClick={() => onChange({ city: c.value })}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                filters.city === c.value
                  ? 'bg-orange-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Cuisine */}
        <div>
          <label htmlFor="deal-cuisine" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
            Cuisine
          </label>
          <select
            id="deal-cuisine"
            value={filters.cuisine}
            onChange={(e) => onChange({ cuisine: e.target.value as Cuisine | 'all' })}
            className="w-full border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            {CUISINES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>

        {/* Deal type */}
        <div>
          <label htmlFor="deal-type" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
            Deal Type
          </label>
          <select
            id="deal-type"
            value={filters.dealType}
            onChange={(e) => onChange({ dealType: e.target.value as DealType | 'all' })}
            className="w-full border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            {DEAL_TYPES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </div>

        {/* Platform */}
        <div>
          <label htmlFor="deal-platform" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
            Platform
          </label>
          <select
            id="deal-platform"
            value={filters.platform}
            onChange={(e) => onChange({ platform: e.target.value as FnbPlatform | 'all' })}
            className="w-full border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            {PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </div>

        {/* Sort */}
        <div>
          <label htmlFor="deal-sort" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
            Sort By
          </label>
          <select
            id="deal-sort"
            value={filters.sortBy}
            onChange={(e) => onChange({ sortBy: e.target.value as FnbFilterState['sortBy'] })}
            className="w-full border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            {SORT_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {/* Min discount slider + valid today toggle */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <label htmlFor="deal-min-discount" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
            Min Discount: {filters.minDiscount === 0 ? 'Any' : `${filters.minDiscount}%`}
          </label>
          <input
            id="deal-min-discount"
            type="range"
            min={0}
            max={50}
            step={5}
            value={filters.minDiscount}
            onChange={(e) => onChange({ minDiscount: Number(e.target.value) })}
            className="w-full accent-orange-500"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Any</span><span>10%</span><span>20%</span><span>30%</span><span>50%+</span>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:pt-5">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              role="switch"
              checked={filters.validToday}
              onChange={(event) => onChange({ validToday: event.target.checked })}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`w-10 h-6 rounded-full transition-colors relative ${filters.validToday ? 'bg-orange-500' : 'bg-gray-200'}`}
            >
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  filters.validToday ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </span>
            <span className="text-sm text-gray-700 font-medium whitespace-nowrap">Valid Today Only</span>
          </label>
        </div>
      </div>

      <div className="text-sm text-gray-500 text-right">
        <span className="font-semibold text-orange-600">{total}</span> deals found
      </div>
    </div>
  );
}
