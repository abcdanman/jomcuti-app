# JomCuti 🇲🇾

JomCuti is a Malaysian activities and deals discovery app. It combines event and attraction listings from several providers, compares listed prices when the same event is available on multiple platforms, and includes a dedicated food and beverage promotions experience.

## Product scope

Food promotions are an intentional, first-class part of the product. They have their own `/fnb` route, API, filters, cards, provider coverage, and homepage section. The app currently covers:

- Events and attractions across Kuala Lumpur, Penang, Johor Bahru, Kota Kinabalu, Malacca, Langkawi, and Ipoh
- Cross-provider price comparison for matching listings
- Search and shareable filters for city, category, date, price, cuisine, deal type, platform, and validity
- F&B cashback, voucher, delivery, and time-slot deal discovery
- Optional daily web push notifications
- Explicit sample-data labels when a live provider feed is unavailable

## Data sources and trust model

JomCuti attempts to use live Klook, Ticket2u, Ticketmaster, Eventbrite, and Fave data. Some providers require API or merchant access and some marketplace pages can change their markup. In those cases the app uses clearly labelled sample listings so the interface remains testable.

Sample prices, dates, and voucher codes are demonstrations, not verified offers. Users should always check the linked provider before booking or ordering. API responses include a `dataMode` value of `live`, `mixed`, or `sample`, and individual sample cards are labelled in the UI.

## Getting started

Requirements:

- Node.js 20.9 or newer
- npm

Install and run:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Windows users can also run `start.bat` after installing Node.js.

## Environment variables

Copy `.env.example` to `.env.local` and fill in only the integrations you want to enable.

| Variable | Purpose |
| --- | --- |
| `KLOOK_API_KEY` | Klook affiliate API access; the public page fallback is used otherwise |
| `TICKETMASTER_API_KEY` | Ticketmaster Discovery API access |
| `EVENTBRITE_TOKEN` | Eventbrite API access |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Browser-visible VAPID public key for push subscriptions |
| `VAPID_PRIVATE_KEY` | Server-only VAPID private key |
| `CRON_SECRET` | Bearer token required by the push-send endpoint |

Never commit real secrets. All `.env*` files except `.env.example` are ignored.

## Quality checks

```bash
npm test
npm run lint
npm run build
npm audit
```

The unit tests cover event matching and price semantics, Malaysian date/weekend behavior, deal validity, filters, sorting, and query validation.

## App structure

```text
app/
  api/              validated event, deal, comparison, and push endpoints
  compare/          per-event listing and price comparison
  explore/          event search and filters
  fnb/              food and beverage deal discovery
components/         cards, filters, comparison, and push controls
lib/
  scrapers/         provider integrations and labelled sample fallbacks
  event-logic.ts    event matching, price semantics, filtering, and sorting
  deal-logic.ts     deal filtering, validity, search, and sorting
  date.ts           Malaysia-time calendar helpers
tests/              focused Vitest regression tests
```

## Known production considerations

- Push subscriptions use an in-memory store and should be moved to a database or managed key-value store before multi-instance deployment.
- Provider scraping is best-effort and should be replaced with official partner APIs where available.
- Sample fallback data is intentionally visible and must remain labelled.
- A production scheduler must call `POST /api/push/send` with `Authorization: Bearer <CRON_SECRET>` if daily notifications are enabled.
