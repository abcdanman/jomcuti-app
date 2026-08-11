'use client';
/* External marketplace images come from changing provider domains. */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import { FnbDeal } from '@/types';

const PLATFORM_STYLE: Record<string, { bg: string; text: string; label: string; emoji: string }> = {
  fave:        { bg: 'bg-green-500',  text: 'text-white', label: 'Fave',        emoji: '💚' },
  eatigo:      { bg: 'bg-orange-500', text: 'text-white', label: 'Eatigo',      emoji: '🍽️' },
  grab:        { bg: 'bg-emerald-600',text: 'text-white', label: 'GrabFood',    emoji: '🟢' },
  'shopee-food':{ bg: 'bg-red-500',  text: 'text-white', label: 'ShopeeFood',  emoji: '🛒' },
  hungry:      { bg: 'bg-yellow-500', text: 'text-black', label: 'Hungry',      emoji: '🍕' },
  boost:       { bg: 'bg-violet-600', text: 'text-white', label: 'Boost',       emoji: '⚡' },
  mypromo:     { bg: 'bg-blue-600',   text: 'text-white', label: 'MyPromo',     emoji: '🏷️' },
  merchant:    { bg: 'bg-gray-600',   text: 'text-white', label: 'Direct',      emoji: '🏪' },
};

const DEAL_TYPE_STYLE: Record<string, { bg: string; text: string }> = {
  'percent-off': { bg: 'bg-red-100',    text: 'text-red-700' },
  bogo:          { bg: 'bg-purple-100', text: 'text-purple-700' },
  cashback:      { bg: 'bg-green-100',  text: 'text-green-700' },
  'fixed-off':   { bg: 'bg-blue-100',   text: 'text-blue-700' },
  'free-item':   { bg: 'bg-amber-100',  text: 'text-amber-700' },
  voucher:       { bg: 'bg-indigo-100', text: 'text-indigo-700' },
};

const CUISINE_EMOJI: Record<string, string> = {
  malaysian: '🍜', chinese: '🥢', indian: '🍛', western: '🍔',
  japanese: '🍱', korean: '🥘', thai: '🌶️', italian: '🍕',
  cafe: '☕', 'fast-food': '🍟', seafood: '🦐', vegetarian: '🥗',
  buffet: '🍽️', other: '🍴',
};

interface Props {
  deal: FnbDeal;
}

export default function DealCard({ deal }: Props) {
  const [copied, setCopied] = useState(false);
  const platform = PLATFORM_STYLE[deal.platform] || PLATFORM_STYLE.merchant;
  const dealStyle = DEAL_TYPE_STYLE[deal.dealType] || { bg: 'bg-gray-100', text: 'text-gray-700' };

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2_000);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  async function copyVoucher() {
    if (!deal.voucherCode || deal.isSample || !navigator.clipboard) return;
    await navigator.clipboard.writeText(deal.voucherCode);
    setCopied(true);
  }

  return (
    <div className="group bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 flex flex-col">
      {/* Image */}
      <div className="relative overflow-hidden h-44">
        {deal.imageUrl ? (
          <img
            src={deal.imageUrl}
            alt={deal.restaurantName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600'; }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-orange-300 to-red-400 flex items-center justify-center text-5xl">
            {CUISINE_EMOJI[deal.cuisine] || '🍴'}
          </div>
        )}

        {/* Platform badge */}
        <div className={`absolute top-2 left-2 px-2 py-1 rounded-full text-xs font-bold ${platform.bg} ${platform.text}`}>
          {platform.emoji} {platform.label}
        </div>

        {/* NEW / HOT badge */}
        {deal.isNew && (
          <div className="absolute top-2 right-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full font-bold">
            NEW
          </div>
        )}
        {deal.isHot && !deal.isNew && (
          <div className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-bold animate-pulse">
            🔥 HOT
          </div>
        )}

        {deal.isSample && (
          <div className="absolute bottom-2 right-2 bg-slate-900/85 text-white text-xs px-2 py-1 rounded-full font-semibold">
            Sample listing
          </div>
        )}

        {/* Big discount overlay */}
        {deal.discountPercent && deal.discountPercent >= 40 && (
          <div className="absolute bottom-2 left-2 bg-red-600 text-white font-extrabold text-lg px-3 py-1 rounded-xl shadow-lg">
            {deal.discountPercent}% OFF
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-bold text-gray-900 text-sm leading-tight flex-1">
            {deal.restaurantName}
          </h3>
          <span className="text-lg shrink-0">{CUISINE_EMOJI[deal.cuisine]}</span>
        </div>

        <p className="text-xs text-gray-500 mb-2 line-clamp-2">{deal.description}</p>

        {/* Address */}
        <p className="text-xs text-gray-400 mb-2 flex items-center gap-1">
          <span>📍</span> {deal.address}
        </p>

        {/* Time slots (Eatigo) */}
        {deal.validHours && (
          <p className="text-xs text-indigo-600 font-medium mb-2">
            🕐 {deal.validHours}
            {deal.validDays && ` · ${deal.validDays.join(', ')}`}
          </p>
        )}

        {/* Deal highlight row */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className={`text-sm font-bold px-3 py-1 rounded-full ${dealStyle.bg} ${dealStyle.text}`}>
            {deal.dealLabel}
          </span>
          {deal.minSpend && (
            <span className="text-xs text-gray-400">min RM{deal.minSpend}</span>
          )}
          {deal.maxDiscount && (
            <span className="text-xs text-gray-400">max RM{deal.maxDiscount} off</span>
          )}
        </div>

        {/* Voucher code */}
        {deal.voucherCode && (
          <button
            type="button"
            className="flex w-full items-center gap-2 bg-indigo-50 border border-dashed border-indigo-300 rounded-lg px-3 py-2 mb-3 text-left enabled:cursor-pointer enabled:hover:bg-indigo-100 transition-colors disabled:cursor-default"
            onClick={copyVoucher}
            disabled={deal.isSample}
            title={deal.isSample ? 'Example code — verify on the provider site' : 'Copy voucher code'}
          >
            <span className="text-indigo-600 font-mono font-bold text-sm tracking-widest">
              {deal.voucherCode}
            </span>
            <span className="text-indigo-500 text-xs ml-auto">
              {deal.isSample ? 'example code' : copied ? '✓ copied' : '📋 copy'}
            </span>
          </button>
        )}

        {/* Rating */}
        {deal.rating && (
          <div className="flex items-center gap-1 mb-2">
            <span className="text-yellow-400 text-xs">{'★'.repeat(Math.min(5, Math.round(deal.rating)))}</span>
            <span className="text-xs text-gray-500">{deal.rating.toFixed(1)}</span>
            {deal.reviewCount && (
              <span className="text-xs text-gray-400">({deal.reviewCount.toLocaleString()})</span>
            )}
          </div>
        )}

        {/* Expiry */}
        {deal.validUntil && (
          <p className="text-xs mb-3 text-gray-500">
            Valid until{' '}
            {new Date(deal.validUntil).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })}
          </p>
        )}

        {/* CTA — push to end of card */}
        <div className="mt-auto">
          <a
            href={deal.platformUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm py-2.5 rounded-xl transition-colors"
          >
            {deal.isSample ? 'Verify with provider →' : 'Grab deal →'}
          </a>
        </div>
      </div>
    </div>
  );
}
