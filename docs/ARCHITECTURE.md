# GullyDrop 2.0 — System Architecture

GullyDrop is a crowd-sourced hyperlocal delivery platform connecting local neighborhood merchants, buyers, and everyday commuters traveling existing city corridors.

## 1. High-Level System Topology

```mermaid
flowchart TB
    Browser["React 19 + TypeScript SPA<br/>Tailwind CSS 4 + Leaflet + STOMP Client"]
    Nginx["Nginx Reverse Proxy<br/>/api -> :8082 | /ws -> Upgrade | /* -> index.html"]
    FilterChain["Spring Security 6 + Filters<br/>CorrelationIdFilter -> RateLimitingFilter -> JwtAuthenticationFilter"]
    Controllers["REST Controllers & @MessageMapping<br/>Standardized ApiResponse&lt;T&gt; & PageResponse&lt;T&gt;"]
    Services["Domain Services<br/>CartService, SpatialMatchingService, EscrowService,<br/>DeliveryService, SellerService, CommuterService, AdminService"]
    OSRM["OSRM Road Routing Engine<br/>Live polyline + 1.3x Heuristic Disclosure"]
    PG["PostgreSQL 16 + PostGIS 3.4<br/>WGS 84 SRID 4326 GiST + Flyway V1-V8"]
    Redis["Redis 7<br/>10-min GPS Cache & 24h OTP Store"]
    STOMP["Spring STOMP Broker<br/>StompAuthChannelInterceptor + /topic/*"]

    Browser -->|HTTP & WebSocket| Nginx
    Nginx --> FilterChain
    FilterChain --> Controllers
    Controllers --> Services
    Services --> PG
    Services --> Redis
    Services --> OSRM
    Services --> STOMP
    STOMP -->|WS Push| Browser
```

## 2. Backend Layering & Concurrency Model

- **Layered Spring Boot 3.4.3 Architecture (Java 21):**
  - `com.gullydrop.controller`: Thin REST endpoints returning uniform `ApiResponse<T>` envelopes (with `success`, `message`, `data`, `errorCode`, `timestamp`) and CSV exports where applicable.
  - `com.gullydrop.exception.GlobalExceptionHandler`: Centralized `@RestControllerAdvice` mapping domain, validation, optimistic lock, security, upload size, and routing exceptions cleanly.
  - `com.gullydrop.service`: Transactional business logic isolating database consistency, state transitions, spatial matching, and escrow accounting.
  - `com.gullydrop.repository`: Spring Data JPA interfaces leveraging `@EntityGraph` on hot `orders` queries (`buyer`, `seller`, `commuter`, `product`, `trip`) and native PostGIS corridor queries.

### Spatial Corridor Matching Pipeline
1. **Commute Publishing (`SpatialMatchingService.publishTrip`):** Origin and destination coordinates are converted to JTS `Point` instances (`SRID 4326`), routed through `OsrmRoutingService` to obtain a `LineString` route geometry (`OSRM_LIVE` or disclosed `ROAD_FACTOR_ESTIMATE`), and persisted in `commuter_trips`.
2. **Corridor Buffer Query (`OrderRepository.findOrdersInCorridor`):** PostGIS `ST_DWithin` checks geography distances (meters) from both the merchant pickup `Point` and the buyer drop `Point` against the commuter `LineString` within the configured radius (default `3000m`).
3. **Capacity, Trust & Detour Filtering:** Matched candidates are filtered in-memory against `PackageTier.canFit(...)` (`BACKPACK <= TWO_WHEELER_FOOTBOARD <= CAR_TRUNK`), `UserService.canCommuterAcceptOrder(...)` (KYC status and probation cap of ₹500 for fewer than 5 trips), and `maxDetourMinutes`.

### Dual-OTP Custody & Escrow Lifecycle
```mermaid
stateDiagram-v2
    [*] --> CREATED: Buyer places order or checks out cart (Escrow locked in wallet)
    CREATED --> CANCELLED: Buyer cancels or 24h OrderExpirationScheduler refunds & restores stock
    CREATED --> MATCHED: Commuter accepts corridor-matched order (REPEATABLE_READ)
    MATCHED --> IN_TRANSIT: Commuter verifies seller 6-digit Pickup OTP + photo proof
    IN_TRANSIT --> DELIVERED: Commuter verifies buyer 6-digit Delivery OTP + photo proof
    DELIVERED --> COMPLETED: EscrowService settles seller item payout + commuter delivery fee
```

- **Optimistic Locking:** Both `Wallet` and `Order` carry JPA `@Version` columns (`V1` and `V8`), ensuring concurrent order claims, cancellations, or escrow updates fail cleanly with `OptimisticLockingFailureException` (mapped to HTTP `409 CONFLICT`) instead of double-spending or overwriting state.
- **Multi-Seller Cart Checkout (`CartService`):** Groups cart line items by merchant storefront (`seller.id`), assigns an `orderGroupId` (`GD-GRP-...`), computes storefront-grouped delivery fees (`CONSOLIDATED_COMPANION_FEE = ₹10.00` for companion items from the same storefront), decrements `stockQuantity` atomically, generates distinct 6-digit BCrypt OTP hashes per parcel, and locks escrow cleanly.

### Real-Time STOMP WebSocket & Redis Pipeline
- **Handshake & Frame Security:** `WebSocketConfig` attaches `StompAuthChannelInterceptor` to `configureClientInboundChannel`. Every STOMP `CONNECT` requires a valid Bearer JWT header; suspended accounts are denied immediately. Subscriptions to `/topic/notifications/{userId}` enforce caller ID equality or `ADMIN` role.
- **Ephemeral Telemetry & OTPs:** `GpsTrackingService` caches commuter coordinates in Redis (10-minute TTL) and broadcasts updates to `/topic/tracking/order/{orderId}`; `DeliveryService` caches plaintext 6-digit OTPs in Redis (24-hour TTL) for authorized buyer/seller display while keeping BCrypt hashes in PostgreSQL and falling back cleanly to bounded local maps if Redis is temporarily unreachable.

## 3. Frontend Architecture (`React 19 + TypeScript + Vite`)

- **Code-Split Routing (`frontend/src/App.tsx`):** Public landing routes load immediately while workspaces (`BuyerDashboard`, `SellerDashboard`, `CommuterDashboard`, `AdminDashboard`), checkout/marketplace views, and secondary pages load lazily via `React.lazy` + `Suspense`, keeping the initial client bundle compact (`dist/assets/index-*.js` at `361.28 kB`, `107.23 kB` gzip).
- **Commercial Visual Language (`DESIGN.md`):** Built around warm limestone surfaces (`#FAFBF9`), deep slate ink (`#0E1F17`), hairline borders (`#E2E8E4`), calibrated emerald CTAs (`#059669` / `#047857`), accessible `aria-live="polite"` notifications (`ToastContext`), skeleton loaders, and destructive `ConfirmModal` dialogs.
- **Interactive Maps (`DeliveryMap.tsx`, `AddressMapPicker.tsx`):** Isolated Leaflet containers (`z-0`, `scrollWheelZoom={false}` where embedded) render PostGIS route corridors, store pickups, buyer drop markers, and live WebSocket + browser `navigator.geolocation` commuter coordinates.
