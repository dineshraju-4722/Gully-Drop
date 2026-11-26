# GullyDrop 2.0 — Product Audit & Architectural Upgrade Plan

> **Audit Scope:** Complete static code inspection of backend (`backend/src`), frontend (`frontend/src`), Flyway migrations (`V1`–`V2`), Docker Compose stack, build configuration, security filters, WebSocket broker, automated test suites, and repository documentation.

---

## 1. Executive Audit Summary

GullyDrop 1.0 implements a genuine Spring Boot 3.4 + PostgreSQL 16/PostGIS + Redis 7 + React 19 foundation with spatial corridor matching (`ST_DWithin`), OSRM route calculations, optimistic-locked internal wallets, an append-only ledger, dual BCrypt OTP handoffs, and STOMP WebSocket telemetry. However, transforming it from a functional demo into a portfolio-grade commercial platform requires resolving **runtime contract mismatches**, **critical authorization gaps**, **missing e-commerce & operational workflows**, **unrestricted demo utilities**, and **production/CI gaps**.

---

## 2. Critical Bugs & Contract Mismatches Identified

| Area | Severity | Current Behaviour in Code | Impact | Resolution Phase |
|---|---|---|---|---|
| **Corridor Matching DTO** | Critical | `SpatialMatchingService` returns nested `{ order: OrderDto, estimatedDetourMinutes, isDetourAcceptable }`, while `CommuterDashboard.tsx` & `types/index.ts` read flat fields (`orderId`, `productTitle`, `pickupDistanceMeters`, `dropDistanceMeters`, `estimatedDetourMinutes`). Additionally, `findMatchedOrdersForTrip` computes `isDetourAcceptable` without filtering out routes exceeding `maxDetourMinutes`. | Commuter matched deliveries fail to display order details or accept orders cleanly. | Phase 6 |
| **Registration Role Mismatch** | High | `AuthContext.tsx` sends `{ role }` (singular) to `POST /api/auth/register`, whereas `RegisterRequest.java` expects `roles: Set<Role>` (plural). | All web registrations default silently to `BUYER`. | Phase 6 |
| **KYC Submission Field** | High | `KycModal.tsx` posts `{ documentUrl: docUrl }`, whereas `KycSubmitRequest.java` requires `@NotBlank docUrl`. | KYC document submission returns HTTP 400 validation failure. | Phase 6 |
| **OTP Length & Photo Contract** | High | `OrderService` generates 6-digit OTPs (`^\d{6}$`) and `VerifyOtpRequest` requires `@NotBlank photoUrl`, whereas humanized UI copy in `BuyerDashboard`, `OtpVerificationModal`, `WalletModal` states "4-digit code" and allows empty `photoUrl`. | Confuses users and causes HTTP 400 when photo evidence is omitted. | Phase 6 |
| **Missing Computed Fields** | Medium | `OrderDto` lacks `totalAmount` & `packageTier`; `WalletDto` lacks `totalBalance`; `TrustStatusDto` lacks `kycStatus`, `canAcceptOrders`, `restrictionReason`; `OtpDisplayResponse` returns `description` vs frontend `message`/`otpType`. | Renders missing prices (`₹`) and breaks typed TS contracts. | Phase 6 |
| **Storage Config Key** | Medium | `application.yml` configures `gullydrop.storage.upload-dir`, while `FileSystemStorageService` injects `${app.storage.upload-dir:uploads}`. | Configured upload directory override is silently ignored. | Phase 6 |
| **ReadOnly Tx on Write** | Medium | `WalletService.getWallet` has `@Transactional(readOnly = true)` but invokes `getOrCreateWalletEntity()` which can `INSERT` a wallet & ledger row. | Fails if an existing user ever lacks a wallet row. | Phase 6 |
| **JSON Response Envelope** | Medium | `ChatController` and `MediaController` bypass `ApiResponse<T>` while all other controllers wrap responses in `ApiResponse<T>`. | Inconsistent REST API contracts and Axios interceptor assumptions. | Phase 6 |
| **N+1 Query Pattern** | Medium | `OrderRepository` queries (`findByBuyerId`, `findBySellerId`, `findByCommuterId`) lazily trigger queries for `buyer`, `seller`, `commuter`, `product`, `trip` during DTO mapping. | Performance degrades linearly with order count. | Phase 14 |

---

## 3. Security Vulnerabilities Identified

| Vulnerability | Severity | Source Location | Remediation Plan |
|---|---|---|---|
| **Role Self-Escalation to `ADMIN`** | Critical | `UserController.addRole`, `AuthService.register` | Whitelist self-service roles to `BUYER`, `SELLER`, `COMMUTER` only; forbid self-granting `ADMIN`. |
| **Public KYC Document Exposure** | Critical | `SecurityConfig.java` (`.requestMatchers("/api/media/**").permitAll()`) | Separate public product/storefront media from protected `kyc` and `proofs` files requiring owner/participant/`ADMIN` authorization. |
| **Unprotected GPS Spoofing** | High | `TrackingController.updateLocation` | Enforce caller ownership (`principal.getId()` must match `order.getCommuter().getId()`); restrict `GET /api/tracking/order/{id}` to order participants or `ADMIN`. |
| **Unauthenticated WebSocket Broker** | High | `WebSocketConfig.java`, `GpsWebSocketController`, `ChatController` | Add JWT STOMP `ChannelInterceptor` authenticating `CONNECT`, verifying topic ownership on `SUBSCRIBE` (`/topic/tracking/order/*`, `/topic/chat/order/*`), and authenticating `@MessageMapping` senders. |
| **Unrestricted Demo Endpoints** | High | `UserController.verifyKycDemo`, `WalletService.topUp`, `DataInitializer` | Gate demo shortcuts, auto-seeding, mock top-ups, and GPS simulation strictly behind `@Profile({"dev", "demo"})` and UI demo-mode flags. |
| **Over-Exposed PII/Docs** | Medium | `UserDto.fromEntity` & `UserController.getUserProfile/{id}` | Redact `kycDocUrl` and private fields for non-owner/non-admin viewers; enforce strict field visibility. |
| **Uncaught `SecurityException`** | Medium | `ChatService.validateOrderParticipant` -> HTTP 500 | Replace with `UnauthorizedException` / `AccessDeniedException` (HTTP 401/403). |
| **Missing OTP Expiry/Lockout Polish** | Medium | `DeliveryService` | Add TTL on Redis failed-attempt keys, configurable OTP expiry timestamps, and rate limiting. |

---

## 4. Product & Workflow Gaps (GullyDrop 2.0 Scope)

### 4.1 Public Website (Phase 7)
- Currently `/` immediately redirects anonymous visitors to `/login`.
- Upgrade: Public landing homepage showcasing corridor-matched delivery, interactive fee estimator, How It Works, role onboarding pages (Buyer, Seller, Commuter), coverage guide, Trust & Safety, About, Contact, FAQ, Help Centre, Privacy Policy, Terms & Conditions, and dedicated Demo Experience switcher (never fabricating fake stats).

### 4.2 Complete Buyer Marketplace (Phase 8)
- Currently single-product checkout without search, sorting, gallery, cart, wishlist, saved addresses, receipts, reviews, or disputes.
- Upgrade: Persistent cart (grouped cleanly by seller into distinct orders with atomic escrow + stock reservation), wishlist, recently viewed products, full search & category/price/tier filtering & sorting, product detail gallery, public storefront pages, saved map-selected addresses, order timeline, downloadable HTML/print receipt, verified ratings (product/seller/commuter), refunds/cancellations, and support tickets.

### 4.3 Complete Seller Merchant Portal (Phase 9)
- Currently basic product creation & order list without store profiles, inventory counts, editing, or analytics.
- Upgrade: Storefront entity (business name, description, logo, banner, hours, temporary closure), product images + `stockQuantity` + availability toggle + edit modal, low-stock alerts, order search/filter, real SQL-backed revenue analytics & top products, settlement history, and CSV export.

### 4.4 Complete Commuter Delivery Portal (Phase 10)
- Currently raw coordinate forms without saved vehicles, recurring routes, history, earnings ledger, or real geolocation.
- Upgrade: Commuter vehicle registry, saved & recurring commute schedules, enhanced PostGIS + OSRM route preview & detour breakdown, stationary-first active delivery dashboard, permission-based browser Geolocation API (demo simulation isolated behind demo mode), delivery history, real earnings analytics, trust score progression, and delivery issue reporting.

### 4.5 Admin Portal & Shared Platform Features (Phases 11–12)
- Missing entirely in 1.0.
- Upgrade: Secure `ROLE_ADMIN` portal (user/role moderation, suspend/reactivate, KYC approve/reject with audit log, product moderation, order/escrow/ledger monitoring, dispute/refund resolution, support ticket queue, platform config, CSV exports); user profile/avatar/password management & reset flow; persistent & real-time WebSocket notifications; custom 403/404/500 pages, toast & skeleton framework.

---

## 5. Planned Architecture, Database & DevOps Evolution (Phases 13–18)

- **Design System (Phase 13):** Cohesive emerald + neutral commercial design system (`DESIGN.md` via Impeccable audit/polish workflows), clean typography, accessible contrast, responsive navigation & tables, reduced-motion support.
- **Database Evolution (Flyway `V3`–`V8`):** Additive migrations preserving `V1`/`V2` tables while introducing `seller_stores`, `product_images`, `cart_items`, `wishlist_items`, `saved_addresses`, `reviews`, `commuter_vehicles`, `saved_routes`, `notifications`, `support_tickets`, `disputes`, `admin_audit_logs`, `idempotency_records`, `password_reset_tokens`, and `platform_settings`.
- **Backend Hardening (Phase 14–15):** Pagination (`PageResponse<T>`), `JOIN FETCH` N+1 prevention, `@Version` + pessimistic locks on stock/orders/wallets, idempotency keys on checkout/payouts, scheduled stale-order expiry, correlation ID MDC logging, Actuator health endpoints, Springdoc OpenAPI, Caffeine/Redis caching, Bucket4j/Redis rate limiting.
- **Verification & DevOps (Phase 16–18):** Expanded JUnit 5 + Mockito + Testcontainers suites, Vitest + React Testing Library + Playwright E2E coverage, multi-stage Dockerfiles, Nginx config, dev/prod `docker-compose`, GitHub Actions CI + GHCR workflow, deployment/backup scripts, and full portfolio documentation (`docs/` + `INTERVIEW_GUIDE.md` + verified screenshots).
