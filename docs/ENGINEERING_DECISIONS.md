# GullyDrop 2.0 — Engineering Decisions & Tradeoffs (ADRs)

## ADR-001: PostGIS `ST_DWithin` Geography Corridors vs Static Pincode Grids
- **Context:** Traditional hyperlocal marketplaces group stores and riders by postcode or square-grid zones, which misses commuters crossing postal boundaries along a direct commute road.
- **Decision:** Model pickup spots, delivery drops, and OSRM commuter routes using WGS 84 (`SRID 4326`) `Point` and `LineString` geometries with GiST spatial indexes, matching open orders where both pickup and drop fall within `3,000m` (`geography` cast in `ST_DWithin`) followed by detour-minute verification.
- **Tradeoff:** Adds PostGIS extension dependency in development and CI (`postgis/postgis:16-3.4-alpine`), solved locally via `docker-compose.yml` and cleanly isolated in CI via `@Testcontainers(disabledWithoutDocker = true)`.

## ADR-002: Multi-Seller Cart Storefront Grouping (`orderGroupId`)
- **Context:** When a buyer purchases items from two separate neighborhood stores in one checkout, a single parcel order cannot be routed to two distinct pickup locations cleanly for one commuter.
- **Decision:** `CartService.checkout` groups cart items by `seller.id`, shares a common `orderGroupId` (`GD-GRP-...`), computes one corridor delivery bounty per storefront (with companion items using a consolidated `₹10.00` parcel fee), reserves `stockQuantity` atomically per item, assigns distinct pickup/delivery OTP pairs per parcel, and locks combined escrow in one transaction.
- **Tradeoff:** Each merchant pickup produces an independent fulfillable order record linked logically by `orderGroupId`, giving independent OTPs, cancellations, and commuter matching per pickup location.

## ADR-003: OSRM Live Road Polylines with Explicit Heuristic Disclosure
- **Context:** Public OSRM servers occasionally rate-limit or drop requests during local evaluation or isolated tests.
- **Decision:** `OsrmRoutingService` queries real road geometries first and falls back automatically to `GeometryUtils` haversine distance adjusted by a `1.3x` urban road factor (`25 km/h` average speed), tagging `RouteResponse.routingSource` explicitly as `OSRM_LIVE` vs `ROAD_FACTOR_ESTIMATE`.
- **Tradeoff:** Ensures trip publishing and fee estimation remain resilient offline without ever misrepresenting estimated times as live road telemetry.

## ADR-004: Internal Escrow Ledger with `@Version` Optimistic Locking & Dual BCrypt OTPs
- **Context:** Direct payment settlement before doorstep verification creates fraud risk between informal neighborhood commuters and merchants.
- **Decision:** Buyer checkout locks `itemAmount + deliveryFee` into `wallets.lockedEscrowBalance` paired with append-only `wallet_ledger` entries (`@Version` on both `Wallet` and `Order`). Physical transfers advance only after the commuter supplies seller-revealed pickup OTP + photo proof (`IN_TRANSIT`) and buyer-revealed delivery OTP + photo proof (`COMPLETED`), storing only BCrypt hashes in PostgreSQL and short-lived plaintext values in Redis/memory cache.
- **Tradeoff:** Concurrent order actions fail fast with `409 CONFLICT` rather than silently overwriting balances; callers simply retry idempotently.

## ADR-005: `React.lazy` Route Splitting & Separated Public vs Protected Media ACLs
- **Context:** Eagerly importing all 4 role dashboards, Leaflet maps, and public marketing views inflated the initial bundle chunk (`>500 kB`). Additionally, exposing `/api/media/files/**` publicly risked leaking user KYC documents.
- **Decision:** Split dashboard, marketplace, tracking, and admin pages into lazy chunks (`index` bundle reduced to `361.28 kB`), and partitioned `MediaController` so product/storefront images remain public while `kyc` and `proofs` enforce authenticated owner/order-participant/Admin validation.
