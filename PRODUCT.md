# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Neighborhood Buyers**: Local residents seeking affordable, rapid hyperlocal delivery from neighborhood merchants without inflated aggregator markups.
- **Local Merchants / Sellers**: Neighborhood businesses (bakeries, grocers, pharmacies, cafes) fulfilling local orders directly without sacrificing heavy platform commissions.
- **Daily Commuters**: Everyday commuters (office workers, students, riders) traveling along existing daily routes who monetize spare vehicle capacity (backpack, two-wheeler footboard, car trunk) to deliver packages within acceptable detour thresholds.

## Product Purpose

GullyDrop is a crowd-sourced hyperlocal delivery platform connecting local sellers, buyers, and everyday commuters. GullyDrop eliminates dedicated delivery fleets and excessive aggregator commissions by crowdsourcing delivery to people already traveling along the package's route. Success means reliable, low-cost delivery for buyers, fair margins for sellers, and seamless route monetization for commuters with zero escrow disputes.

## Positioning

Unlike on-demand delivery apps (Dunzo, Swiggy, Zepto) that rely on dedicated gig-worker fleets and high commission surcharges, GullyDrop matches parcels to existing commuter routes using spatial corridor filtering (PostGIS `ST_DWithin` 3km buffer) and OSRM detour duration tolerance, authenticated by dual-OTP photo-verified physical handoffs and backed by an atomic internal wallet ledger with instant zero-dispute payouts.

## Operating Context

- Real-time mobile web & desktop usage across dense urban and suburban transit corridors.
- In-transit environment: Commuters accessing the app while commuting (walking, two-wheeler, public transit, car), needing high-contrast status cues, minimal tap interactions, and instant OTP verification.
- Storefront/Counter environment: Sellers managing orders, packaging items according to vehicle tier limits, and exchanging physical OTPs.
- Home/Doorstep environment: Buyers tracking live courier GPS locations on Leaflet maps and verifying package handoffs.

## Capabilities and Constraints

- **Spatial Route Matching**: Commuters publish routes (origin, destination, `LineString` trajectory, departure time, max detour minutes, capacity tier). PostGIS queries match open orders within a 3,000m corridor of the commuter's path; OSRM calculates real route detours to enforce commuter limits.
- **Dual-OTP Custody Protocol**: Cryptographic handoff requiring Seller-to-Commuter OTP (pickup verification) and Commuter-to-Buyer OTP (delivery verification) with required photo proof URL upload.
- **Internal Wallet & Escrow Ledger**: Append-only ledger with `@Version` concurrency control. Buyer funds are locked into escrow on order creation; automatically disbursed upon verified delivery (seller payout + commuter bounty) or refunded upon eligible cancellation.
- **KYC & Trust Safety Gates**: Commuters must be KYC-verified before accepting deliveries. Commuters with fewer than 5 completed trips are capped at ₹500 order value. Trust scores start at 50 and dynamically adjust.
- **Privacy Constraints**: Direct phone numbers are masked in all REST DTOs and chat messages to protect user privacy.
- **Capacity Tiers**: Strict classification into `BACKPACK`, `TWO_WHEELER_FOOTBOARD`, and `CAR_TRUNK`.

## Brand Commitments

- **Name**: GullyDrop
- **Voice**: Practical, grounded, trustworthy, community-first, transparent. Avoid corporate jargon; speak in the voice of neighborhood commerce and reliable commute-sharing.
- **Brand Assets**: Emerald/green accent tones signaling neighborhood vitality, growth, and trust; clean neutral canvas.

## Evidence on Hand

- Live full-stack implementation running locally:
  - Backend: Spring Boot 3.4.3 (`http://localhost:8082`) with PostgreSQL 16 + PostGIS (`localhost:5433`) and Redis 7 (`localhost:6379`).
  - Frontend: React 19 + Vite + TypeScript + Tailwind CSS 4 (`http://localhost:5173`).
- Active seed dataset: 10 curated local products across 6 categories (Bakery, Electronics, Grocery, Pharmacy, Florist, Books & Stationary), 4 active commute corridors (Whitefield–Koramangala, Indiranagar–HSR, Electronic City–Bellandur, Malleshwaram–MG Road), and multi-state demo orders (`CREATED`, `MATCHED`, `IN_TRANSIT`, `COMPLETED`).
- Real-time WebSocket (`/ws`) integration with STOMP for live GPS courier tracking and order-specific chat.

## Product Principles

1. **Zero Wasted Miles**: Deliveries must piggyback on existing journeys, not create dedicated trips. Every route match preserves the commuter's schedule tolerance.
2. **Cryptographic Proof of Custody**: Physical handoffs are non-repudiable; dual-OTP codes and mandatory photo evidence eliminate disputes before they start.
3. **Immediate, Frictionless Settlement**: The append-only wallet ledger guarantees that escrow unlocks instantaneously upon verified drop-off with zero manual reconciliation.
4. **Glanceable Transit Ergonomics**: Commuters on the move require instant high-contrast visual cues, low cognitive load, and frictionless verification interfaces.
5. **Neighborly Trust & Privacy**: Build community safety through progressive KYC and trust scores while strictly preserving personal phone number privacy.

## Accessibility & Inclusion

Target WCAG 2.1 AA compliance: accessible color contrast ratios for outdoor/bright sunlight readability, clear focus rings, touch targets >= 44x44px for one-handed mobile commuter use, and full keyboard navigability across web dashboards.
