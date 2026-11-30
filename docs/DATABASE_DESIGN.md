# GullyDrop 2.0 — Database Design & Flyway Schema

PostgreSQL 16 paired with PostGIS 3.4 (`postgis/postgis:16-3.4-alpine`) manages relational integrity, spatial indexing (`SRID 4326`), wallet accounting, and governance history across **9 sequential Flyway migrations** (`V1` through `V9`). Hibernate validates the schema on startup (`ddl-auto: validate`).

## 1. Migration Timeline (`backend/src/main/resources/db/migration/`)

| Migration | Domain Focus | Key Tables / Schema Changes |
|---|---|---|
| `V1__init_schema.sql` | Core domain & PostGIS | Enables `postgis`; creates `users`, `wallets` (`@Version`), `products` (`GEOMETRY(Point, 4326)` + GiST), `commuter_trips` (`LineString`, `Point` + GiST), `orders` (`Point` + GiST), and `wallet_ledger` (`CHECK` constraints). |
| `V2__chat_messages.sql` | Order-scoped messaging | Creates `chat_messages` referencing `orders` and `users` with timestamp indexes. |
| `V3__marketplace_buyer_domain.sql` | Buyer marketplace & engagement | Adds stock/gallery/rating columns to `products`; quantity/`order_group_id`/cancellation/refund metadata to `orders`; creates `cart_items`, `wishlist_items`, `recently_viewed_products`, `saved_addresses`, `reviews`, and `support_tickets`. |
| `V4__seller_merchant_domain.sql` | Merchant storefronts | Creates `seller_stores` (branding, coordinates, hours, holiday closure); adds `products.low_stock_threshold` and `orders.seller_prep_confirmed`. |
| `V5__commuter_partner_domain.sql` | Commuter garage & routes | Creates `commuter_vehicles`, `saved_routes` (recurring schedules), and `delivery_issues`. |
| `V6__admin_governance_domain.sql` | Platform moderation & config | Adds suspension & KYC rejection fields on `users`, moderation status on `products`; creates `disputes`, `admin_audit_logs`, and seeded `platform_settings`. |
| `V7__shared_platform_features.sql` | Profiles, notifications & resets | Adds `avatar_url`/`bio` on `users`; creates `notifications`, `notification_preferences`, and `password_reset_tokens`. |
| `V8__hardening_indexes_idempotency.sql` | Concurrency & query speed | Adds `orders.version` optimistic lock column, `idempotency_records` table, and 6 composite indexes on `orders`, `products`, and `wallet_ledger`. |
| `V9__commuter_trip_addresses_and_metadata.sql` | Commuter route addresses & routing telemetry | Adds `origin_address`, `destination_address`, `route_distance_km`, `route_duration_minutes`, and `routing_source` columns to `commuter_trips`. |

## 2. Core Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--|| wallets : "owns 1:1"
    users ||--o{ products : "lists as seller"
    users ||--o| seller_stores : "configures storefront"
    users ||--o{ commuter_trips : "publishes trips"
    users ||--o{ saved_addresses : "saves drop pins"
    users ||--o{ commuter_vehicles : "registers vehicles"
    users ||--o{ saved_routes : "saves recurring commutes"
    users ||--o{ notifications : "receives alerts"
    wallets ||--o{ wallet_ledger : "append-only audit entries"
    products ||--o{ cart_items : "queued in"
    products ||--o{ wishlist_items : "saved to"
    products ||--o{ orders : "fulfilled via"
    commuter_trips ||--o{ orders : "carries along corridor"
    orders ||--o{ chat_messages : "scopes chat"
    orders ||--o{ reviews : "rated via"
    orders ||--o{ disputes : "escalated via"
    orders ||--o{ delivery_issues : "flags issues"
```

## 3. Spatial Indexing & Geography Strategy

All spatial columns use **WGS 84 (`SRID 4326`)**:
- `products.pickup_location GEOMETRY(Point, 4326)` indexed via `idx_products_pickup_location USING GIST(pickup_location)`
- `commuter_trips.origin_point GEOMETRY(Point, 4326)`, `destination_point`, and `route_path GEOMETRY(LineString, 4326)` indexed via GiST (`idx_commuter_trips_origin`, `idx_commuter_trips_destination`, `idx_commuter_trips_route_path`)
- `orders.drop_location GEOMETRY(Point, 4326)` indexed via `idx_orders_drop_location USING GIST(drop_location)`

Corridor matching casts geometries to PostgreSQL `geography` inside `ST_DWithin` so radius checks operate in true meters across spherical coordinates without flat-earth distortion.

## 4. Integrity & Performance Constraints

- **Financial Safety (`wallets` & `wallet_ledger`):**
  - `chk_available_balance_non_negative CHECK (available_balance >= 0)`
  - `chk_locked_escrow_balance_non_negative CHECK (locked_escrow_balance >= 0)`
  - Optimistic locking via `wallets.version` and `orders.version` prevents lost updates during concurrent order acceptance, cancellation, or settlement.
  - Every monetary mutation inserts an immutable `wallet_ledger` record typed strictly by `chk_transaction_type` (`TOP_UP`, `ESCROW_LOCK`, `SELLER_PAYOUT`, `COMMUTER_PAYOUT`, `REFUND`).
- **Domain Guardrails:** Check constraints enforce valid `OrderStatus` (`CREATED`, `MATCHED`, `PICKED_UP`, `IN_TRANSIT`, `DELIVERED`, `COMPLETED`, `CANCELLED`), `KycStatus` (`UNVERIFIED`, `PENDING`, `VERIFIED`, `REJECTED`), `PackageTier`, stock non-negativity (`stock_quantity >= 0`), unique cart/wishlist `(user_id, product_id)` pairs, and unique per-type review triplets `(order_id, reviewer_id, review_type)`.
- **Hot-Path Composite Indexes (`V8`):** `idx_orders_buyer_created`, `idx_orders_seller_status`, `idx_orders_commuter_status`, `idx_orders_status_created` (used by `OrderExpirationScheduler`), `idx_products_seller_available`, `idx_wallet_ledger_wallet_created`, and `idx_notifications_user_unread`.
