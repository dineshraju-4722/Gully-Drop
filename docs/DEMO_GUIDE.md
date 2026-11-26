# GullyDrop 2.0 — Evaluator & Recruiter Demo Guide

> **Illustrative Data Notice:** Accounts, balances (`₹1,000`–`₹5,000`), Bengaluru corridors (`Indiranagar`, `Koramangala`, `MG Road`, `HSR Layout`, `Whitefield`, etc.), and synthetic GPS simulation are seeded exclusively when Spring runs without the `prod` profile (`@Profile("!prod")`) and when `VITE_DEMO_MODE=true`. Zero customer statistics or external claims are fabricated.

---

## 1. Seeded Demo Accounts (`Password123!` for all personas)

| Persona | Email | Password | Pre-Assigned Roles | Starting Purpose |
|---|---|---|---|---|
| **Buyer** | `buyer@gullydrop.com` | `Password123!` | `BUYER, SELLER, COMMUTER` | Browse marketplace, cart checkout, saved addresses, order tracking, delivery OTP |
| **Seller** | `seller@gullydrop.com` | `Password123!` | `SELLER, BUYER` | Storefront profile, product catalog, low-stock management, pickup OTP reveal, analytics |
| **Commuter** | `commuter@gullydrop.com` | `Password123!` | `COMMUTER, BUYER` | Publish commute corridors, accept matched parcels, live/sim GPS updates, dual-OTP completion |
| **Admin** | `admin@gullydrop.com` | `Password123!` | `ADMIN, BUYER` | Platform governance, KYC approval/rejection, product moderation, dispute resolution, audit log |

---

## 2. End-to-End Platform Walkthrough

1. **Public Experience (No Login Required):**
   - Open `http://localhost:5173/` to explore how GullyDrop matches deliveries to existing commuter routes.
   - Test `/estimator` (calculates tier-adjusted delivery bounty via `POST /api/public/estimate-fee` with explicit OSRM/estimate attribution), `/coverage`, `/how-it-works`, `/faq`, and `/trust-safety`.
2. **Buyer Discovery & Multi-Seller Checkout (`buyer@gullydrop.com`):**
   - Browse `/marketplace`, search/filter catalog items, open a product detail gallery (`/products/:id`), and add items across stores into the persistent cart (`/cart`).
   - Open `/checkout`, select a saved drop pin or click interactively on the Leaflet address picker map, verify escrow wallet deduction (`item + delivery bounty`), and place grouped orders.
3. **Commuter Corridor Matching & Claim (`commuter@gullydrop.com`):**
   - Visit `/commuter`, inspect saved routes or publish a trip corridor (e.g., Indiranagar -> Koramangala), review PostGIS `ST_DWithin` matches + detour estimates, and accept an open order (`CREATED -> MATCHED`).
4. **Seller Preparation & Pickup Handoff (`seller@gullydrop.com`):**
   - Visit `/seller`, confirm prep readiness, reveal the order's **6-digit Pickup OTP**, and share it with the commuter.
5. **Tracking, Dual-OTP Completion & Escrow Release:**
   - Commuter opens `/tracking/:orderId`, enters Pickup OTP + photo upload (`MATCHED -> IN_TRANSIT`), broadcasts browser GPS or demo corridor ticks over STOMP WebSocket, sends masked chat messages, and completes doorstep handoff with the Buyer's **6-digit Delivery OTP** (`DELIVERED -> COMPLETED`).
   - Inspect immutable ledger rows (`ESCROW_LOCK`, `SELLER_PAYOUT`, `COMMUTER_PAYOUT`) across Buyer, Seller, and Commuter wallets.
6. **Platform Governance (`admin@gullydrop.com`):**
   - Open `/admin` to inspect analytics KPIs, review pending KYC submissions, suspend/reactivate accounts, moderate listings, resolve order disputes (refund or release), adjust fee settings, and inspect `admin_audit_logs`.
