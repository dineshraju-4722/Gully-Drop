# GullyDrop 2.0 — REST & WebSocket API Reference

Base URL (local): `http://localhost:8082`
OpenAPI / Swagger UI (enabled in `dev`; disabled in `prod`): `/swagger-ui.html` and `/v3/api-docs`

## 1. Response & Pagination Contracts

All JSON REST endpoints return `ApiResponse<T>`:
```json
{
  "success": true,
  "message": "Operation description",
  "data": {},
  "errorCode": null,
  "timestamp": "2026-11-26T16:40:00Z"
}
```
Paginated endpoints (`/api/products/paged`, `/api/orders/paged`) wrap `data` inside `PageResponse<T>` (`content`, `page`, `size`, `totalElements`, `totalPages`, `last`). Error responses populate `success: false` and `errorCode` (`BAD_REQUEST`, `NOT_FOUND`, `UNAUTHORIZED`, `FORBIDDEN`, `CONFLICT`, `VALIDATION_FAILED`, `MALFORMED_REQUEST`, `RATE_LIMIT_EXCEEDED`, `FILE_TOO_LARGE`, `INTERNAL_ERROR`).

---

## 2. Public & Authentication Endpoints

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/actuator/health`, `/actuator/info` | Public | Spring Boot health & build info probes |
| `POST` | `/api/public/estimate-fee` | Public | Calculates OSRM / heuristic route distance, transit time & package-tier delivery bounty |
| `GET` | `/api/geocoding/search`, `/api/geocoding/reverse` | Public (Search rate-limited) | Explicit OpenStreetMap Nominatim address search & reverse-geocoding proxy with rate pacing, 30-min cache & non-blocking map fallback |
| `GET` | `/api/public/coverage` | Public | Lists demo Bengaluru coverage corridors (`demoZone: true`) |
| `POST` | `/api/public/contact` | Public | Records public partnership/contact inquiry |
| `POST` | `/api/auth/register` | Public (Rate-limited) | Creates `BUYER` / `SELLER` / `COMMUTER` account (self-registering `ADMIN` is blocked) & initializes wallet |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Issues signed JWT Bearer token & user profile (`403`/locked if suspended) |
| `GET` | `/api/auth/me` | Authenticated | Returns active user profile & roles |
| `POST` | `/api/auth/forgot-password` | Public (Rate-limited) | Generates 30-minute single-use password reset token (`PasswordResetToken`) |
| `POST` | `/api/auth/reset-password` | Public (Rate-limited) | Consumes reset token and updates BCrypt password hash |

---

## 3. Marketplace, Buyer Cart, Addresses, Reviews & Support

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/products`, `/search`, `/paged`, `/autocomplete`, `/categories`, `/{id}`, `/store/{sellerId}` | Public | Browse catalog, filter by category/price/tier/rating, search suggestions & public storefront view |
| `GET` | `/api/reviews/product/{productId}`, `/seller/{sellerId}` | Public | Read verified product & merchant reviews |
| `GET` | `/api/cart` | Authenticated | View persisted cart grouped by seller storefront |
| `POST` / `PUT` / `DELETE` | `/api/cart/items`, `/api/cart/items/{productId}`, `/api/cart` | Authenticated | Add item, update quantity, remove item, or clear cart |
| `POST` | `/api/cart/checkout-preview`, `/api/cart/checkout` | Authenticated | Preview grouped delivery fees & lock multi-seller escrow orders atomically |
| `GET` / `POST` / `DELETE` / `PATCH` | `/api/wishlist/{productId}`, `/favourite`, `/recently-viewed` | Authenticated | Manage saved wishlist items, favorites & recently viewed history |
| `GET` / `POST` / `PUT` / `PATCH` / `DELETE` | `/api/addresses`, `/{id}`, `/{id}/default` | Authenticated | CRUD saved delivery drop coordinates & default address flag |
| `POST` / `GET` | `/api/reviews`, `/api/reviews/order/{orderId}`, `/api/reviews/eligible-orders/{productId}` | Authenticated | Submit `PRODUCT`, `SELLER`, or `DELIVERY` rating after delivery & inspect reviewable delivered orders |
| `GET` / `POST` | `/api/support/tickets` | Authenticated | View & file customer support tickets |

---

## 4. Orders, Wallets, Seller & Commuter Workflows

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/orders` | Authenticated | Single-item order placement & escrow lock |
| `GET` | `/api/orders/buyer`, `/paged`, `/my-orders`, `/{id}`, `/{id}/receipt` | Order Participant | Buyer order history, details & receipt breakdown |
| `POST` | `/api/orders/{id}/cancel`, `/{id}/refund-request`, `/{id}/match` | Order Participant | Cancel (`CREATED`) for full refund, request post-delivery refund, or assign trip |
| `GET` / `POST` / `PUT` / `PATCH` / `DELETE` | `/api/products`, `/api/products/seller`, `/{id}`, `/{id}/availability` | Seller (`SELLER`) | Manage catalog listings, stock levels & storefront availability |
| `GET` / `PUT` | `/api/seller/store` | Seller (`SELLER`) | Configure storefront branding, location pin, opening hours & holiday closure |
| `GET` / `POST` | `/api/seller/orders`, `/orders/{orderId}/ready-for-pickup`, `/analytics`, `/orders/export` | Seller (`SELLER`) | Filter incoming orders, confirm prep readiness, inspect analytics & export CSV |
| `POST` / `GET` / `PATCH` | `/api/trips`, `/preview`, `/my`, `/{id}/matched-orders`, `/{tripId}/accept-order/{orderId}`, `/{tripId}/status` | Commuter (`COMMUTER`) | Preview OSRM route & corridor distance (`POST /preview`), publish trip with readable addresses, inspect PostGIS matches, accept parcel & update trip status |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/commuter/analytics`, `/vehicles`, `/routes`, `/routes/{id}/publish-trip`, `/issues` | Commuter (`COMMUTER`) | Manage vehicles, recurring commute schedules, analytics & report delivery issues |
| `GET` / `POST` | `/api/delivery/orders/{id}/pickup-otp`, `/delivery-otp`, `/verify-pickup`, `/verify-delivery` | Seller / Buyer / Assigned Commuter | Reveal OTPs & verify dual physical custody transfers with photo URLs |
| `GET` / `POST` | `/api/wallet`, `/api/wallet/topup`, `/api/wallet/ledger` | Authenticated (`topup` Admin-only if `ALLOW_DEMO_SELF_TOPUP=false`) | Check available/locked balances, view immutable ledger & credit demo funds |

---

## 5. Telemetry, Chat, Media, Profile, Notifications & Admin

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `POST` / `GET` | `/api/tracking/gps` (alias `/update`), `/order/{orderId}`, `/commuter/{commuterId}` | Assigned Commuter / Participant / Admin | Push GPS coordinates (cached in Redis & broadcast via STOMP) & inspect live position |
| `GET` / `POST` | `/api/orders/{orderId}/chat` | Order Participant | View & send order-scoped messages (phone numbers masked; broadcast over `/topic/chat/order/{orderId}`) |
| `POST` / `GET` | `/api/media/upload`, `/api/media/files/{subfolder}/{fileName}` | Upload: Auth; Serve: Public catalogs OR Participant/Admin for `kyc`/`proofs` | Upload & retrieve media files with path-traversal protection |
| `POST` / `PUT` / `GET` | `/api/users/me`, `/change-password`, `/kyc/submit`, `/kyc/verify-demo`, `/roles/add`, `/trust` | Authenticated | Update profile/bio, change password, submit KYC, enroll in `BUYER`/`SELLER`/`COMMUTER` |
| `GET` / `PATCH` / `PUT` | `/api/notifications`, `/unread-count`, `/{id}/read`, `/read-all`, `/preferences` | Authenticated | Notification inbox, read tracking & preference switches |
| `GET` / `POST` / `PATCH` / `PUT` | `/api/admin/**` (`/analytics`, `/users/**`, `/products/**`, `/orders/**`, `/wallets`, `/ledger`, `/disputes/**`, `/tickets/**`, `/settings/**`, `/audit-logs`) | `ROLE_ADMIN` Only | Platform analytics, user suspension, KYC approval/rejection, moderation, dispute resolution, CSV export & config |

### STOMP WebSocket Destinations (`/ws`)
- **CONNECT:** Requires native header `Authorization: Bearer <jwt>` (enforced by `StompAuthChannelInterceptor`).
- `/topic/notifications/{userId}`: Private per-user alert stream (subscription restricted to matching user ID or `ADMIN`).
- `/topic/tracking/order/{orderId}` & `/topic/chat/order/{orderId}`: Real-time GPS coordinates and chat messages.
- `@MessageMapping` inputs: `/app/gps.update`, `/app/chat.send` (validates authenticated order participant principal).
