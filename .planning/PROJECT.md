# GullyDrop — Crowd-Sourced Hyperlocal Delivery Platform

## What This Is

GullyDrop is a functional crowd-sourced hyperlocal delivery platform connecting local sellers, buyers, and everyday commuters who can deliver packages while traveling along their existing routes. The platform provides real database persistence, REST APIs, PostGIS spatial corridor matching, an internal wallet and escrow system, dual OTP-secured handoffs with photo evidence, real-time GPS tracking via WebSockets and Redis, and responsive React dashboards for Buyers, Sellers, and Commuters.

## Core Value

Enable everyday commuters to effortlessly deliver local goods along their existing travel routes with cryptographically secure dual OTP handoffs, zero-trust spatial route matching, and transactional escrow settlement.

## Business Context

- **Customer**: Local sellers needing fast local delivery, buyers purchasing neighborhood goods, and everyday commuters seeking micro-earnings.
- **Revenue model**: Commission on delivery fees settled through an internal wallet and escrow ledger.
- **Success metric**: Successful end-to-end delivery completions with verified spatial match, dual OTP validation, and zero escrow disputes.
- **Strategy notes**: Decentralized crowd-sourced logistics leveraging empty transit capacity (backpack, two-wheeler footboard, car trunk).

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Complete Gradle backend setup with Java 21, Spring Boot 3.4+, PostGIS, Redis, WebSockets, and Security.
- [ ] Docker infrastructure for PostGIS 16+ and Redis 7+ with Flyway migrations.
- [ ] JPA Domain model with JTS spatial mappings for User, Wallet, WalletLedger, Product, CommuterTrip, and Order.
- [ ] JWT authentication with role-based access control (BUYER, SELLER, COMMUTER, ADMIN) and KYC verification.
- [ ] Atomic internal wallet and append-only ledger with escrow locking, settlement, and concurrency protection.
- [ ] Full order lifecycle state machine with legal transitions, cancellation, and timeout management.
- [ ] Dual OTP handoff system (pickup & delivery) with BCrypt hashing and mandatory photo evidence verification.
- [ ] Trust score system with completed trip milestones and order-value restriction guards.
- [ ] OSRM routing integration for actual driving route geometry and detour travel duration validation.
- [ ] Native PostGIS corridor matching (ST_DWithin, GiST indexes) for commuter route intersections.
- [ ] Real-time GPS tracking with Redis caching, TTL expiration, and STOMP WebSocket broadcasts.
- [ ] Order-scoped private STOMP chat between authorized participants.
- [ ] Local filesystem media storage abstraction for KYC and delivery photos.
- [ ] React + Vite + TypeScript frontend with Tailwind CSS and responsive dashboard layouts.
- [ ] React Leaflet interactive map displays for route corridors, live commuter markers, and location picking.
- [ ] Buyer, Seller, and Commuter interactive workflows with wallet management and OTP verification modals.

### Out of Scope

- Real third-party payment gateway integration (Stripe/Razorpay) — using internal demo wallet with top-ups and atomic escrow instead.
- Native mobile apps (iOS/Android) — focused on mobile-first responsive React web app.
- Commercial Google Maps / Mapbox APIs — using open-source OSRM and OpenStreetMap tiles with Leaflet.
- Production S3/Cloud storage — using local filesystem abstraction (`StorageService`) with configurable endpoints.

## Context

- Target OS: Windows with PowerShell
- Docker Desktop operational for containerized PostgreSQL/PostGIS and Redis
- Backend runs on Java 21 / Spring Boot 3.4+ via Gradle Groovy DSL
- Frontend runs on Node 22+ with React, Vite, TypeScript, and Tailwind CSS

## Constraints

- **Build System**: Gradle Groovy DSL (`build.gradle`, `gradlew.bat`), strictly no Maven (`pom.xml`).
- **Spatial Calculations**: Native PostGIS geography functions and JTS Geometry (SRID 4326), no naive Euclidean approximations.
- **Security**: No plaintext OTPs or phone numbers leaked to frontend DTOs; server-side ownership checks enforced.
- **Concurrency**: Versioned `@Version` optimistic locking on wallets and atomic transactional escrow state transitions.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Gradle Groovy DSL | Explicit requirement over Maven for modern Spring Boot 3.4+ ecosystem | — Pending |
| PostGIS corridor matching (`ST_DWithin`) | True ellipsoidal distance calculation for 3,000m corridor with GiST indexing | — Pending |
| Internal wallet & append-only ledger | Self-contained escrow locking and instant payout without external gateway dependencies | — Pending |
| Dual OTP with BCrypt & Photo Evidence | Guarantees non-repudiation at both pickup and delivery stages | — Pending |
| Redis + STOMP WebSocket | Ephemeral low-latency GPS position broadcast with 10-minute TTL | — Pending |

---
*Last updated: 2026-11-22 after initialization*

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition**:
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted
