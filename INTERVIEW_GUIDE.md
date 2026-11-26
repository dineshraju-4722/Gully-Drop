# GullyDrop 2.0 — Technical Interview & System Design Guide

Use this guide as structured talking points during engineering portfolio reviews and system design discussions.

---

## 1. Elevator Pitch
> "GullyDrop is a full-stack hyperlocal commerce and delivery marketplace built with Spring Boot 3.4 (Java 21), PostGIS 3.4, Redis 7, and React 19. Instead of dispatching dedicated fleet riders, PostGIS `ST_DWithin` corridor matching connects neighborhood stores and buyers directly with verified everyday commuters already traveling near the pickup and drop points, backed by optimistic-locked wallet escrow and dual-OTP custody verification."

---

## 2. Key Architecture Deep Dives

### A. Spatial Corridor Matching vs Naive Haversine
- **Why PostGIS `ST_DWithin` on `geography`?** Naive lat/lng bounding boxes fail near curved city roads or across long corridors. Storing routes as WGS 84 `LineString` geometries indexed by GiST lets PostgreSQL compute meter-accurate proximity along the entire travel polyline (`findOrdersInCorridor`), reducing candidates before calling OSRM or running detour checks.
- **How detour tolerance is bounded:** Even if both pins are close to a line, zigzagging adds delay. `SpatialMatchingService` evaluates `osrmRoutingService.calculateDetourMinutes` against `trip.getMaxDetourMinutes()` and filters capacity via `PackageTier.canFit(...)`.

### B. Financial Consistency & Concurrency Control
- **How double-spends and race conditions are prevented:**
  1. `Wallet` and `Order` carry JPA `@Version` columns so concurrent order acceptances, cancellations, or settlement calls hit `OptimisticLockingFailureException` (`409 CONFLICT`) instead of corrupting state.
  2. `WalletService` enforces DB-level non-negative balance `CHECK` constraints (`chk_available_balance_non_negative`, `chk_locked_escrow_balance_non_negative`).
  3. Every credit/debit writes an immutable `wallet_ledger` row (`TOP_UP`, `ESCROW_LOCK`, `SELLER_PAYOUT`, `COMMUTER_PAYOUT`, `REFUND`), providing verifiable reconciliation.
  4. `SpatialMatchingService.assignOrderToTrip` and `EscrowService` run under `Isolation.REPEATABLE_READ`.
- **Multi-Seller Cart Splitting:** Grouping cart items by storefront (`orderGroupId`) solves mixed pickup locations cleanly without breaking single-commuter pickup routes.

### C. Dual-OTP & Trust Governance
- Plaintext 6-digit OTPs never live in PostgreSQL columns; only BCrypt hashes (`pickup_otp_hash`, `delivery_otp_hash`) persist to disk while short-lived plaintext copies live in Redis (`24h` TTL) for authorized buyer/seller reveal with 5-attempt rate limiting in `DeliveryService`.
- Unverified commuters cannot claim orders, and new verified commuters (`< 5` completed trips) are bounded to `<= ₹500` parcel value via `TrustService`.

### D. Security Defense in Depth
- Prevented common SaaS demo flaws cleanly:
  - Blocked `ROLE_ADMIN` self-assignment on signup and role enrollment.
  - Separated public storefront/catalog media from `kyc` and `proofs` downloads requiring owner/order-participant/Admin checks (`MediaController`).
  - Added JWT verification and `/topic/notifications/{userId}` subscription ACLs inside `StompAuthChannelInterceptor` (so WebSocket telemetry and notifications aren't open unauthenticated endpoints).
  - Enforced `prod` profile safeguards: rejecting startup on the default JWT secret, disabling `DataInitializer` demo seeding (`@Profile("!prod")`), blocking self-service wallet top-ups, and disabling Swagger UI by default.

---

## 3. Scaling Discussion Points (What Comes Next at High Scale)
- **Simple Broker -> External RabbitMQ/Redis Relay:** `WebSocketConfig` currently uses Spring's in-memory STOMP broker, ideal for single-instance deployment; horizontal scaling simply switches `.enableSimpleBroker` to `.enableStompBrokerRelay` backed by RabbitMQ/ActiveMQ without changing client topics.
- **Redis Geo (`GEOADD`/`GEORADIUS`) Hot-Path Ingestion:** High-frequency commuter pings write only to Redis with a `10m` TTL rather than pounding PostgreSQL rows every 3 seconds.
- **Read Replicas & Async Domain Events:** Catalog discovery (`/api/products/paged`) and seller analytics read cleanly from read replicas, while `NotificationService` & ledger projections can move behind transactional outbox events if throughput grows.
