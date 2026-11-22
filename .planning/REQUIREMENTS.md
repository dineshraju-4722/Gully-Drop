# Requirements: GullyDrop

**Defined:** 2026-11-22
**Core Value:** Enable everyday commuters to effortlessly deliver local goods along their existing travel routes with cryptographically secure dual OTP handoffs, zero-trust spatial route matching, and transactional escrow settlement.

## v1 Requirements

### Foundation & Infrastructure (FOUND)
- [ ] **FOUND-01**: Spring Boot 3.4+ backend initialized with Gradle Groovy DSL targeting Java 21 toolchain and pinned dependencies.
- [ ] **FOUND-02**: Gradle wrapper (`gradlew`, `gradlew.bat`) configured and functional without global Gradle dependency.
- [ ] **FOUND-03**: Docker Compose environment configured for PostgreSQL 16+ with PostGIS extension and Redis 7+.
- [ ] **FOUND-04**: Flyway migration baseline creates PostGIS extension, core tables, constraints, and GiST spatial indexes.
- [ ] **FOUND-05**: JPA domain entities (User, Wallet, WalletLedger, Product, CommuterTrip, Order) mapped with JTS Geometry and Hibernate Spatial.

### Authentication & KYC (AUTH)
- [ ] **AUTH-01**: User registration and login with BCrypt password hashing and JWT issuance.
- [ ] **AUTH-02**: Role-based access control supporting multiple roles (BUYER, SELLER, COMMUTER, ADMIN).
- [ ] **AUTH-03**: Commuter KYC verification workflow (UNVERIFIED, PENDING, VERIFIED) with demo verification endpoint.
- [ ] **AUTH-04**: Server-side ownership validation preventing unauthorized resource modification.
- [ ] **AUTH-05**: Sanitized DTO responses that never expose raw phone numbers or password hashes.

### Wallet & Escrow (WALLET)
- [ ] **WALLET-01**: User wallet initialized with ₹1,000 demo balance and optimistic locking (`@Version`).
- [ ] **WALLET-02**: Immutable append-only `wallet_ledger` tracking TOP_UP, ESCROW_LOCK, SELLER_PAYOUT, COMMUTER_PAYOUT, and REFUND.
- [ ] **WALLET-03**: Atomic escrow locking on order creation (item amount + delivery fee deducted from buyer available balance to locked escrow).
- [ ] **WALLET-04**: Transactional escrow release on delivery confirmation (seller payout + commuter payout).
- [ ] **WALLET-05**: Automatic escrow refund upon legal cancellation or order expiration/timeout.

### Order Lifecycle & Trust (ORDER)
- [ ] **ORDER-01**: Order state machine enforcing legal transitions: CREATED → MATCHED → PICKED_UP → IN_TRANSIT → DELIVERED → COMPLETED.
- [ ] **ORDER-02**: Cryptographic generation of separate 6-digit pickup and delivery OTPs stored as BCrypt hashes.
- [ ] **ORDER-03**: Pickup verification validating pickup OTP and mandatory pickup photo URL before transitioning to PICKED_UP.
- [ ] **ORDER-04**: Delivery verification validating delivery OTP and mandatory delivery photo URL before escrow payout and transition to DELIVERED.
- [ ] **ORDER-05**: Trust score engine updating commuter score and enforcing ₹500 order cap for commuters with under 5 completed trips.

### Spatial Routing & Matching (ROUTE)
- [ ] **ROUTE-01**: OSRM client integration calculating real driving routes, polylines, and transit durations.
- [ ] **ROUTE-02**: PostGIS native spatial query checking pickup and drop-off points within commuter route corridor (3,000m buffer) using `ST_DWithin` and geography.
- [ ] **ROUTE-03**: Detour validation verifying total commuter trip detour is within user-configured maxDetourMinutes.
- [ ] **ROUTE-04**: Package tier matching ensuring order package tier fits commuter vehicle capacity (BACKPACK, TWO_WHEELER_FOOTBOARD, CAR_TRUNK).
- [ ] **ROUTE-05**: Atomic order acceptance by eligible verified commuter preventing race conditions.

### Real-Time GPS & Communications (REALTIME)
- [ ] **REALTIME-01**: Authenticated commuter GPS position ingestion cached in Redis with 10-minute TTL.
- [ ] **REALTIME-02**: STOMP over WebSocket real-time GPS coordinate broadcasting to authorized order participants.
- [ ] **REALTIME-03**: Order-scoped private STOMP chat with access control ensuring only order buyer, seller, and commuter can message.
- [ ] **REALTIME-04**: Media storage service abstraction saving uploaded KYC docs and delivery photos to local storage with secure retrieval endpoints.

### Frontend Dashboards & Maps (UI)
- [ ] **UI-01**: React + Vite + TypeScript application with Tailwind CSS responsive design and global layout.
- [ ] **UI-02**: Authentication screens (login/register) and role-switcher context for multi-role users.
- [ ] **UI-03**: Shared navigation with KYC status badge, wallet balance, demo top-up modal, and ledger history.
- [ ] **UI-04**: Buyer dashboard with product catalog, map-based drop location picker, order placement, and active order tracking.
- [ ] **UI-05**: Seller dashboard with product listing management, pickup coordinates pin, incoming orders, and pickup OTP card.
- [ ] **UI-06**: Commuter dashboard with route publisher, matched order list, detour info, trip execution, and live GPS broadcaster.
- [ ] **UI-07**: React Leaflet interactive map displaying routes, corridors, pickup/drop pins, and live commuter markers.
- [ ] **UI-08**: Order tracking interface integrating live WebSocket GPS tracking, in-app chat drawer, and photo/OTP verification modals.

## v2 Requirements

- Push notifications via FCM / WebPush for order matching and arrival alerts.
- Advanced automated KYC document OCR and facial verification.
- Dynamic surge pricing for peak commuter hours and rainy weather conditions.
- Offline-first PWA caching for poor network connectivity in transit.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Live payment gateway (Stripe/Razorpay) | Replaced by internal wallet ledger with demo top-up and escrow for zero-dependency local execution. |
| Native mobile apps (Android/iOS) | Replaced by fully responsive mobile-first React web application. |
| Commercial Google Maps API | Replaced by open-source OSRM routing and OpenStreetMap Leaflet layers. |
| Cloud Object Storage (AWS S3) | Replaced by local filesystem `StorageService` abstraction. |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FOUND-01 | Phase 1 | Pending |
| FOUND-02 | Phase 1 | Pending |
| FOUND-03 | Phase 1 | Pending |
| FOUND-04 | Phase 1 | Pending |
| FOUND-05 | Phase 1 | Pending |
| AUTH-01 | Phase 2 | Pending |
| AUTH-02 | Phase 2 | Pending |
| AUTH-03 | Phase 2 | Pending |
| AUTH-04 | Phase 2 | Pending |
| AUTH-05 | Phase 2 | Pending |
| WALLET-01 | Phase 2 | Pending |
| WALLET-02 | Phase 2 | Pending |
| WALLET-03 | Phase 2 | Pending |
| WALLET-04 | Phase 2 | Pending |
| WALLET-05 | Phase 2 | Pending |
| ORDER-01 | Phase 2 | Pending |
| ORDER-02 | Phase 2 | Pending |
| ORDER-03 | Phase 2 | Pending |
| ORDER-04 | Phase 2 | Pending |
| ORDER-05 | Phase 2 | Pending |
| ROUTE-01 | Phase 3 | Pending |
| ROUTE-02 | Phase 3 | Pending |
| ROUTE-03 | Phase 3 | Pending |
| ROUTE-04 | Phase 3 | Pending |
| ROUTE-05 | Phase 3 | Pending |
| REALTIME-01 | Phase 3 | Pending |
| REALTIME-02 | Phase 3 | Pending |
| REALTIME-03 | Phase 3 | Pending |
| REALTIME-04 | Phase 3 | Pending |
| UI-01 | Phase 4 | Pending |
| UI-02 | Phase 4 | Pending |
| UI-03 | Phase 4 | Pending |
| UI-04 | Phase 4 | Pending |
| UI-05 | Phase 4 | Pending |
| UI-06 | Phase 4 | Pending |
| UI-07 | Phase 4 | Pending |
| UI-08 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 33 total
- Mapped to phases: 33
- Unmapped: 0 ✓

---
*Requirements defined: 2026-11-22*
