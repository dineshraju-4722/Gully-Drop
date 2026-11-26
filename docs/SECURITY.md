# GullyDrop 2.0 — Security Architecture & Threat Controls

Security controls are implemented across HTTP filter layers, Spring Security method annotations, STOMP broker interception, filesystem storage checks, and transactional business guards.

## 1. Authentication & Production Secret Enforcement

- **Stateless JWT (`JwtTokenProvider`, `JwtAuthenticationFilter`):** Tokens use HMAC-SHA keys parsed via JJWT `0.12.6`. Under `@Profile("prod")`, `JwtTokenProvider.validateProductionSecret()` runs on `@PostConstruct` and aborts startup if `JWT_SECRET` remains on the default development value or is shorter than 32 characters.
- **Suspended User Enforcement (`UserPrincipal`):** Suspension via `/api/admin/users/{id}/suspend` flips `users.is_suspended = true`, disabling `isEnabled()` and `isAccountNonLocked()` on `UserPrincipal` across both REST login/token loading and WebSocket `CONNECT`.
- **Rate Limiting (`RateLimitingFilter`):** Applies an IP + path sliding-window counter (`60s` window) across `/api/auth/**` and `/api/public/contact`, returning HTTP `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`) once exceeded (default `45/min` in `dev`, `20/min` in `application-prod.yml`).

## 2. Authorization & Privilege Escalation Prevention

- **Admin Governance Isolation:** `/api/admin/**` requires `hasRole('ADMIN')` in `SecurityConfig` and class-level `@PreAuthorize("hasRole('ADMIN')")` on `AdminController`. Non-admin callers receive HTTP `403`.
- **Self-Service Role Whitelist (`AuthService.register`, `UserController.addRole`):** New registrations and role additions restrict self-assignment strictly to `BUYER`, `SELLER`, and `COMMUTER`. Requesting `ADMIN` throws `BadRequestException` / `UnauthorizedException`.
- **Order & Participant Ownership Checks:**
  - Viewing `pickup-otp` is restricted to the order's `seller`; `delivery-otp` to the `buyer`; `verify-pickup` and `verify-delivery` to the assigned `commuter`.
  - `TrackingController.updateLocation` (`POST /api/tracking/gps`) verifies that the authenticated principal is the assigned `commuter` of the referenced order (rejecting third-party coordinate spoofing).
  - `ChatService` validates `buyer`/`seller`/`commuter` membership before fetching or posting messages (`UnauthorizedException`) and automatically masks phone numbers inside chat text.

## 3. Private Media & Path Traversal Defense

- **Folder Allowlisting & Canonical Path Verification (`FileSystemStorageService` & `MediaController`):** Uploads allow only explicit extensions (`.png`, `.jpg`, `.jpeg`, `.webp`, `.pdf`), resolve target directories inside the upload root, and reject `..` path traversal. Allowed upload folders are restricted to `products`, `store-logos`, `store-banners`, `avatars`, `kyc`, `proofs`, and `general`.
- **Protected `kyc` and `proofs` Downloads:** Public GET rules in `SecurityConfig` permit only `products`, `store-logos`, `store-banners`, `avatars`, and `general`. Requests under `/api/media/files/kyc/**` and `/api/media/files/proofs/**` require authentication, and `MediaController.enforcePrivateMediaAccess` verifies either `ROLE_ADMIN`, exact user ownership of `kycDocUrl`, or participant membership (`buyer`/`seller`/`commuter`) on an order referencing that pickup/delivery photo URL.

## 4. WebSocket STOMP Security (`StompAuthChannelInterceptor`)

- Registered on `WebSocketConfig.configureClientInboundChannel(...)`.
- Rejects unauthenticated, invalid-token, or suspended-user STOMP `CONNECT` frames with `AccessDeniedException`.
- Verifies user ID matching (or `ADMIN`) on `SUBSCRIBE` frames targeting `/topic/notifications/{userId}` to prevent cross-user notification snooping.
- Configured origin patterns bind to `gullydrop.cors.allowed-origins` (`CORS_ALLOWED_ORIGINS`) rather than wildcard `*`.

## 5. Production Guardrails & HTTP Headers

- **Profile Isolation (`prod` vs `dev`):**
  - `DataInitializer` is annotated `@Profile("!prod")`, ensuring demo personas and test fixtures never seed in production.
  - `UserController.verifyKycDemo` rejects execution when `prod` profile is active.
  - `WalletController.topUp` rejects self-service wallet top-ups (`ALLOW_DEMO_SELF_TOPUP=false` in `application-prod.yml`) unless executed by an `ADMIN`.
  - Swagger UI (`springdoc.swagger-ui.enabled`) defaults to `false` in `application-prod.yml`.
- **Security Response Headers (`SecurityConfig` & `frontend/nginx.conf`):** Emits `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Content-Security-Policy` headers alongside `X-Correlation-Id` request tracing (`CorrelationIdFilter`).
