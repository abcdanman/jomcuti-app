'use client';
import { FilterState, Category, City } from '@/types';

const CITIES: { value: City; label: string }[] = [
  { value: 'kuala-lumpur', label: '🏙️ Kuala Lumpur' },
  { value: 'penang', label: '🌊 Penang' },
  { value: 'johor-bahru', label: '🌆 Johor Bahru' },
  { value: 'kota-kinabalu', label: '🏔️ Kota Kinabalu' },
  { value: 'malacca', label: '🏰 Malacca' },
  { value: 'langkawi', label: '🏝️ Langkawi' },
  { value: 'ipoh', label: '🌳 Ipoh' },
];

const CATEGORIES: { value: Category | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'theme-park', label: '🎢 Theme Parks' },
  { value: 'concert', label: '🎵 Concerts' },
  { value: 'sports', label: '⚽ Sports' },
  { value: 'museum', label: '🏛️ Museums' },
  { value: 'tour', label: '🗺️ Tours' },
  { value: 'food', label: '🍜 Food' },
  { value: 'comedy', label: '😄 Comedy' },
  { value: 'family', label: '👨‍👩‍👧 Family' },
  { value: 'outdoor', label: '🌿 Outdoor' },
];

const DATE_FILTERS: { value: FilterState['dateFilter']; label: string }[] = [
  { value: 'all', label: 'Any Date' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'this-weekend', label: 'This Weekend' },
  { value: 'this-week', label: 'This Week' },
];

const SORT_OPTIONS: { value: FilterState['sortBy']; label: string }[] = [
  { value: 'date', label: 'Upcoming' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Best Rated' },
];

interface Props {
  filters: FilterState;
  onChange: (f: Partial<FilterState>) => void;
  total: number;
}

export default function FilterBar({ filters, onChange, total }: Props) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-4">
      {/* City selector */}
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
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Category */}
        <div>
          <label htmlFor="event-category" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Category
          </label>
          <select
            id="event-category"
            value={filters.category}
            onChange={(e) => onChange({ category: e.target.value as Category | 'all' })}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {/* Date */}
        <div>
          <label htmlFor="event-date" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            When
          </label>
          <select
            id="event-date"
            value={filters.dateFilter}
            onChange={(e) => onChange({ dateFilter: e.target.value as FilterState['dateFilter'] })}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            {DATE_FILTERS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        {/* Sort */}
        <div>
          <label htmlFor="event-sort" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Sort By
          </label>
          <select
            id="event-sort"
            value={filters.sortBy}
            onChange={(e) => onChange({ sortBy: e.target.value as FilterState['sortBy'] })}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            {SORT_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Max price slider */}
      <div>
        <label htmlFor="event-max-price" className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Max Price: {filters.maxPrice === 0 ? 'Any' : `RM${filters.maxPrice}`}
        </label>
        <input
          id="event-max-price"
          type="range"
          min={0}
          max={500}
          step={10}
          value={filters.maxPrice}
          onChange={(e) => onChange({ maxPrice: Number(e.target.value) })}
          className="w-full accent-indigo-600"
        />
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>FREE</span>
          <span>RM500</span>
        </div>
      </div>

      {/* Results count */}
      <div className="text-sm text-gray-500 text-right">
        <span className="font-semibold text-indigo-700">{total}</span> events found
      </div>
    </div>
  );
}
