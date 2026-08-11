import { getTodaysPicks } from '@/lib/aggregator';
import { fetchAllFnbDeals } from '@/lib/scrapers/fnb';
import EventCard from '@/components/EventCard';
import DealCard from '@/components/DealCard';
import PushNotificationButton from '@/components/PushNotificationButton';
import Link from 'next/link';

export const revalidate = 3600;

const CITIES = [
  { value: 'kuala-lumpur', label: 'Kuala Lumpur', emoji: '🏙️' },
  { value: 'penang', label: 'Penang', emoji: '🌊' },
  { value: 'johor-bahru', label: 'Johor Bahru', emoji: '🌆' },
  { value: 'kota-kinabalu', label: 'Kota Kinabalu', emoji: '🏔️' },
  { value: 'malacca', label: 'Malacca', emoji: '🏰' },
  { value: 'langkawi', label: 'Langkawi', emoji: '🏝️' },
  { value: 'ipoh', label: 'Ipoh', emoji: '🌳' },
];

export default async function HomePage() {
  const [todayKL, todayPenang, todayJB, fnbKL] = await Promise.all([
    getTodaysPicks('kuala-lumpur'),
    getTodaysPicks('penang'),
    getTodaysPicks('johor-bahru'),
    fetchAllFnbDeals('kuala-lumpur'),
  ]);

  const today = new Date().toLocaleDateString('en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="bg-gradient-to-br from-indigo-700 via-purple-700 to-pink-600 text-white">
        <div className="max-w-6xl mx-auto px-4 py-16">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-2">
                JomCuti 🇲🇾
              </h1>
              <p className="text-indigo-200 text-lg mb-1">
                Find Malaysian activities, compare listed prices, and discover dining deals
              </p>
              <p className="text-indigo-300 text-sm">{today}</p>
            </div>
            <div className="flex flex-col gap-3">
              <PushNotificationButton />
              <div className="flex gap-2">
                <Link
                  href="/explore"
                  className="bg-white text-indigo-700 font-semibold px-5 py-3 rounded-full hover:bg-indigo-50 transition-colors text-center flex-1"
                >
                  🎟️ Events
                </Link>
                <Link
                  href="/fnb"
                  className="bg-orange-400 hover:bg-orange-300 text-white font-semibold px-5 py-3 rounded-full transition-colors text-center flex-1"
                >
                  🍜 F&B Deals
                </Link>
              </div>
            </div>
          </div>

          {/* City quick links */}
          <div className="flex flex-wrap gap-2 mt-8">
            {CITIES.map((c) => (
              <Link
                key={c.value}
                href={`/explore?city=${c.value}`}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm font-medium transition-colors"
              >
                {c.emoji} {c.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-10 space-y-12">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          Live provider data is used when available. Clearly labelled sample listings keep the prototype useful when a feed is unavailable.
        </div>

        {/* How it works */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: '🔍', title: 'Search', desc: 'Browse entertainment across all Malaysian cities' },
            { icon: '💰', title: 'Compare', desc: 'See prices side-by-side from Klook, Ticket2u & more' },
            { icon: '🎟️', title: 'Book Best', desc: 'Click through to the platform with the lowest price' },
          ].map((step) => (
            <div key={step.title} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 text-center">
              <div className="text-4xl mb-3">{step.icon}</div>
              <h3 className="font-bold text-gray-900 mb-1">{step.title}</h3>
              <p className="text-gray-500 text-sm">{step.desc}</p>
            </div>
          ))}
        </section>

        {/* Today's picks — KL */}
        {todayKL.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">🏙️ Today in Kuala Lumpur</h2>
                <p className="text-gray-500 text-sm">Best picks for today — sorted by rating</p>
              </div>
              <Link href="/explore?city=kuala-lumpur&date=today" className="text-indigo-600 text-sm font-semibold hover:underline">
                See all →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {todayKL.slice(0, 3).map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </section>
        )}

        {/* Today's picks — Penang */}
        {todayPenang.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">🌊 Today in Penang</h2>
                <p className="text-gray-500 text-sm">Top activities in the Pearl of the Orient</p>
              </div>
              <Link href="/explore?city=penang&date=today" className="text-indigo-600 text-sm font-semibold hover:underline">
                See all →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {todayPenang.slice(0, 3).map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </section>
        )}

        {/* Today's picks — JB */}
        {todayJB.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">🌆 Today in Johor Bahru</h2>
                <p className="text-gray-500 text-sm">Activities near the Singapore border</p>
              </div>
              <Link href="/explore?city=johor-bahru&date=today" className="text-indigo-600 text-sm font-semibold hover:underline">
                See all →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {todayJB.slice(0, 3).map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </section>
        )}

        {/* F&B Deals section */}
        {fnbKL.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">🍜 F&B Deals in Kuala Lumpur</h2>
                <p className="text-gray-500 text-sm">Best vouchers, cashback & discounts — Fave, Eatigo, GrabFood & more</p>
              </div>
              <Link href="/fnb?city=kuala-lumpur" className="text-orange-600 text-sm font-semibold hover:underline">
                All F&B deals →
              </Link>
            </div>

            {/* Deal type highlights */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              {[
                { icon: '🍽️', label: 'Eatigo', sub: 'Up to 50% off-peak', href: '/fnb?platform=eatigo' },
                { icon: '💚', label: 'Fave', sub: 'Cashback deals', href: '/fnb?platform=fave' },
                { icon: '🟢', label: 'GrabFood', sub: 'Vouchers & promos', href: '/fnb?platform=grab' },
                { icon: '⚡', label: 'Boost', sub: 'E-wallet cashback', href: '/fnb?platform=boost' },
              ].map((p) => (
                <Link
                  key={p.label}
                  href={p.href}
                  className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 hover:shadow-md transition-shadow text-center"
                >
                  <div className="text-2xl mb-1">{p.icon}</div>
                  <p className="font-semibold text-gray-900 text-sm">{p.label}</p>
                  <p className="text-gray-400 text-xs">{p.sub}</p>
                </Link>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {fnbKL
                .toSorted((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0))
                .slice(0, 3)
                .map((deal) => (
                  <DealCard key={deal.id} deal={deal} />
                ))}
            </div>
          </section>
        )}

        {/* Platform coverage */}
        <section className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-6 text-center">Provider Coverage</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            {[
              { name: 'Klook', desc: 'Activities & Tours', emoji: '🟥' },
              { name: 'Ticket2u', desc: 'Local Events', emoji: '🔵' },
              { name: 'TicketMaster', desc: 'Concerts & Sports', emoji: '🟣' },
              { name: 'Eventbrite', desc: 'Community Events', emoji: '🟠' },
            ].map((p) => (
              <div key={p.name} className="text-center p-4 rounded-xl bg-gray-50">
                <div className="text-3xl mb-2">{p.emoji}</div>
                <p className="font-bold text-gray-900 text-sm">{p.name}</p>
                <p className="text-gray-500 text-xs">{p.desc}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 pt-4">
            <p className="text-xs text-center text-gray-400 font-medium mb-3">F&B PLATFORMS</p>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {[
                { name: 'Fave', emoji: '💚' },
                { name: 'Eatigo', emoji: '🍽️' },
                { name: 'GrabFood', emoji: '🟢' },
                { name: 'ShopeeFood', emoji: '🛒' },
                { name: 'Boost', emoji: '⚡' },
              ].map((p) => (
                <div key={p.name} className="text-center p-3 rounded-xl bg-orange-50">
                  <div className="text-2xl mb-1">{p.emoji}</div>
                  <p className="font-semibold text-gray-800 text-xs">{p.name}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 mt-12 py-8 text-center text-gray-400 text-sm">
        <p>JomCuti — Malaysian activities and deals discovery</p>
        <p className="mt-1">Sources may refresh hourly when available. Always verify before booking or ordering.</p>
      </footer>
    </div>
  );
}
