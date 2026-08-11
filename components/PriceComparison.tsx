'use client';
import { AggregatedEvent } from '@/types';
import { compareListingsByPrice, getPriceStatus } from '@/lib/event-logic';

const PLATFORM_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  klook: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
  ticket2u: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  ticketmaster: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  eventbrite: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  redbus: { bg: 'bg-red-50', text: 'text-red-900', border: 'border-red-300' },
};

const PLATFORM_LOGOS: Record<string, string> = {
  klook: '🟥 Klook',
  ticket2u: '🔵 Ticket2u',
  ticketmaster: '🟣 TicketMaster',
  eventbrite: '🟠 Eventbrite',
  redbus: '🔴 RedBus',
};

interface Props {
  event: AggregatedEvent;
}

export default function PriceComparison({ event }: Props) {
  const sorted = [...event.listings].sort(compareListingsByPrice);
  const bestListing = sorted.find((listing) => getPriceStatus(listing) !== 'unknown');
  const lowest = bestListing?.price || 0;

  const savings = event.listings
    .map((l) => (l.originalPrice ? l.originalPrice - l.price : 0))
    .filter((s) => s > 0);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-4">
        <h2 className="text-white font-bold text-lg">{sorted.length > 1 ? 'Price Comparison' : 'Listing Details'}</h2>
        <p className="text-indigo-200 text-sm">
          {sorted.length} provider listing{sorted.length !== 1 ? 's' : ''} — {sorted.length > 1 ? 'best price' : 'listed price'}:{' '}
          <span className="text-white font-bold">
            {event.priceStatus === 'free' ? 'FREE' : event.priceStatus === 'priced' ? `RM${lowest.toFixed(0)}` : 'check provider'}
          </span>
        </p>
      </div>

      <div className="divide-y divide-gray-100">
        {sorted.map((listing) => {
          const colors = PLATFORM_COLORS[listing.platform] || {
            bg: 'bg-gray-50',
            text: 'text-gray-700',
            border: 'border-gray-200',
          };
          const priceStatus = getPriceStatus(listing);
          const isBest = listing === bestListing;
          const priceDiff = listing.price - lowest;

          return (
            <div
              key={listing.platform}
              className={`p-4 flex items-center justify-between gap-4 ${isBest ? 'bg-green-50' : ''}`}
            >
              {/* Platform info */}
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={`px-3 py-1.5 rounded-full text-sm font-semibold border ${colors.bg} ${colors.text} ${colors.border} whitespace-nowrap`}>
                  {PLATFORM_LOGOS[listing.platform] || listing.platform}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 truncate">{listing.venue}</p>
                  {listing.rating && (
                    <p className="text-xs text-yellow-600">
                      {'★'.repeat(Math.round(listing.rating))} {listing.rating.toFixed(1)}
                      {listing.reviewCount ? ` (${listing.reviewCount.toLocaleString()})` : ''}
                    </p>
                  )}
                </div>
              </div>

              {/* Price */}
              <div className="text-right shrink-0">
                {listing.originalPrice && listing.originalPrice > listing.price && (
                  <p className="text-xs text-gray-400 line-through">
                    RM{listing.originalPrice.toFixed(0)}
                  </p>
                )}
                <p className={`font-bold text-xl ${isBest ? 'text-green-700' : 'text-gray-900'}`}>
                  {priceStatus === 'free' ? 'FREE' : priceStatus === 'priced' ? `RM${listing.price.toFixed(0)}` : 'Check price'}
                </p>
                {isBest ? (
                  <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full font-semibold">
                    Best Price
                  </span>
                ) : priceStatus === 'priced' && bestListing && priceDiff > 0 ? (
                  <span className="text-xs text-red-500">+RM{priceDiff.toFixed(0)} more</span>
                ) : null}
              </div>

              {/* CTA */}
              <a
                href={listing.platformUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`shrink-0 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  isBest
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
              >
                {event.isSample ? 'Verify →' : 'View Offer →'}
              </a>
            </div>
          );
        })}
      </div>

      {savings.length > 0 && (
        <div className="bg-amber-50 border-t border-amber-100 p-3 text-center">
          <span className="text-amber-700 text-sm font-medium">
            💡 Listed saving up to <strong>RM{Math.max(...savings).toFixed(0)}</strong>
            {sorted.length > 1 ? ' across providers' : ' against the original price'}
          </span>
        </div>
      )}

      {event.isSample && (
        <div className="bg-slate-50 border-t border-slate-200 p-3 text-center text-xs text-slate-600">
          Sample data is shown because a live provider feed was unavailable. Verify price and availability before booking.
        </div>
      )}
    </div>
  );
}
