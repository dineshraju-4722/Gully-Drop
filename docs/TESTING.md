# GullyDrop 2.0 — Testing & Verification Guide

GullyDrop uses a multi-layer testing pyramid separating fast non-Docker JVM unit and MockMvc tests from real PostgreSQL/PostGIS Testcontainers runs and React Vitest + Playwright browser checks.

## 1. Automated Test Inventory

| Layer | Suite / File | Scope Verified | Environment Required |
|---|---|---|---|
| **Backend Web Security (`@WebMvcTest`)** | `ControllerSecurityWebTest` | `SecurityConfig`, `@PreAuthorize` on `/api/admin/**`, `ALLOW_DEMO_SELF_TOPUP=false` prod guard, private `/api/media/files/kyc/**` access rules, validation `400` responses, HTTP security headers (6 tests) | JVM only |
| **Backend Security & Resilience Unit** | `SecurityAndResilienceUnitTest` | `RateLimitingFilter` (`429`), `CorrelationIdFilter` MDC cleanup, `StompAuthChannelInterceptor` JWT & subscription ACLs, prod JWT secret guard, media ownership, `OrderExpirationScheduler` (6 tests) | JVM only |
| **Backend Domain & Controller Suites** | `BuyerMarketplaceAndCartUnitTest`, `SellerPortalUnitTest`, `CommuterPortalUnitTest`, `CommuterRouteAndGeocodingTest`, `AdminGovernanceUnitAndSecurityTest`, `SharedPlatformUnitTest`, `PublicControllerTest`, `ApiContractStandardizationTest`, `CoreArchitectureUnitTest`, `ChatServiceTest`, `FileSystemStorageServiceTest`, `WebSocketTrackingTest` | Multi-seller cart grouping & escrow math, inventory & storefront logic, vehicle/route CRUD, Nominatim geocoding proxy, OSRM preview & verified-route validation, eligible review orders, suspension & audit trail, password reset tokens & notifications, `ApiResponse<T>` error mapping (incl. `423 ACCOUNT_SUSPENDED`), storage traversal security, STOMP tracking (46 tests) | JVM only |
| **PostGIS & Flyway End-to-End Integration** | `PostgisEscrowIntegrationTest` | Real PostgreSQL 16 + PostGIS 3.4 container (`postgis/postgis:16-3.4-alpine`), Flyway `V1`–`V9`, multi-seller cart escrow lock, native `ST_DWithin` 3,000m matching, dual-OTP handoffs & settlement (`@Testcontainers(disabledWithoutDocker = true)`) | Docker Engine |
| **Legacy DB-Backed Service Suites** | `EntityPersistenceTest`, `AuthServiceTest`, `OrderServiceTest`, `EscrowServiceTest`, `WalletServiceTest`, `DeliveryHandoffTest`, `SpatialCorridorMatchingTest`, `OrderAssignmentTest`, `GpsTrackingServiceTest`, `OsrmRoutingServiceTest`, `UserServiceTest`, `TrustServiceTest` | Direct integration suites configured against local PostgreSQL (`localhost:5433/gullydrop`) | Running Postgres/Redis (`docker compose up -d`) |
| **Frontend Unit & UI Tests** | `frontend/src/__tests__/AppPublicAndBuyer.test.jsx`, `frontend/src/__tests__/MapLocationPickerAndRoute.test.jsx`, `frontend/src/__tests__/ProductGalleryAndRatings.test.jsx` | Commercial `HomePage` rendering, `DeliveryFeeEstimator` payload & routing disclosure, `FaqPage` search filtering, `ProtectedRoute` redirect & `403 ForbiddenPage`, `ConfirmModal` actions, interactive `MapLocationPicker` click/drag/swap/reset/GPS accuracy gate/offline search fallback, `CommuterDashboard` OSRM route builder, and `ProductDetailsPage` image gallery & rating breakdown/submission (10 tests) | Node.js / Vitest + jsdom |
| **Frontend End-to-End Smoke** | `frontend/e2e/gullydrop.spec.js` | Browser walkthrough across `/`, `/estimator` tier toggle, and unauthenticated `/admin` redirect | Running stack + Playwright browsers |

---

## 2. Running Verification Commands

### Backend Non-Docker Unit & `@WebMvcTest` Security Suite (Windows PowerShell with Java 21)
```powershell
$env:JAVA_HOME="C:\Users\harsh\.jdks\ms-21.0.10"
cd backend
.\gradlew.bat test `
  --tests com.gullydrop.controller.ControllerSecurityWebTest `
  --tests com.gullydrop.security.SecurityAndResilienceUnitTest `
  --tests com.gullydrop.service.SharedPlatformUnitTest `
  --tests com.gullydrop.controller.AdminGovernanceUnitAndSecurityTest `
  --tests com.gullydrop.service.CommuterPortalUnitTest `
  --tests com.gullydrop.service.CommuterRouteAndGeocodingTest `
  --tests com.gullydrop.service.SellerPortalUnitTest `
  --tests com.gullydrop.service.BuyerMarketplaceAndCartUnitTest `
  --tests com.gullydrop.controller.PublicControllerTest `
  --tests com.gullydrop.controller.ApiContractStandardizationTest `
  --tests com.gullydrop.service.CoreArchitectureUnitTest `
  --tests com.gullydrop.service.ChatServiceTest `
  --tests com.gullydrop.service.storage.FileSystemStorageServiceTest `
  --tests com.gullydrop.websocket.WebSocketTrackingTest `
  --tests com.gullydrop.integration.PostgisEscrowIntegrationTest
```

### PostGIS Testcontainers Integration Suite (Requires Docker Engine)
```bash
cd backend
./gradlew test --tests com.gullydrop.integration.PostgisEscrowIntegrationTest
```

### Frontend Tests & Code-Split Vite Build
```bash
cd frontend
npm test
npm run build
```

### Continuous Integration (`.github/workflows/ci.yml`)
GitHub Actions runs three automated jobs on every push/PR to `main`/`master`:
1. `backend-tests` (JDK 21 Temurin): compiles and runs unit & `@WebMvcTest` suites.
2. `backend-integration`: executes `PostgisEscrowIntegrationTest` against Testcontainers PostGIS on Ubuntu runners with Docker available.
3. `frontend-ci` (Node 22): executes `npm ci`, `npm test`, and `npm run build`.
