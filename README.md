# GullyDrop 2.0 — Crowd-Sourced Hyperlocal Delivery Platform

[![Java 21](https://img.shields.io/badge/Java-21-orange.svg)](https://adoptium.net/)
[![Spring Boot 3.4.3](https://img.shields.io/badge/Spring%20Boot-3.4.3-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![PostgreSQL 16 / PostGIS 3.4](https://img.shields.io/badge/PostGIS-3.4-blue.svg)](https://postgis.net/)
[![Redis 7](https://img.shields.io/badge/Redis-7-red.svg)](https://redis.io/)
[![React 19](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/TailwindCSS-4-38bdf8.svg)](https://tailwindcss.com/)

**GullyDrop** is a production-oriented hyperlocal marketplace and crowd-sourced delivery platform where neighborhood purchases are carried by everyday commuters already traveling matching city corridors. Rather than relying on a dedicated fleet, deliveries match PostGIS route geometries (`ST_DWithin`), preserve funds inside an optimistic-locked wallet escrow ledger, and complete custody handoffs through dual BCrypt-hashed 6-digit OTPs and photographic proof.

---

## Key Platform Capabilities

- **Commercial Public Website & Interactive Estimator:** Public landing page, role onboarding flows (Buyers, Sellers, Commuters), live delivery fee estimator with explicit `OSRM_LIVE` vs heuristic attribution, Bengaluru corridor overview (clearly marked illustrative data), Trust & Safety guide, searchable FAQ, Help Centre, and Contact form (`POST /api/public/contact`).
- **Complete Buyer Marketplace:** Category/price/tier/rating search and pagination (`/api/products/paged`), autocomplete, product image galleries, merchant storefronts, persistent cart with multi-seller grouping (`orderGroupId`), wishlist, recently viewed history, Leaflet saved-address picker, order timelines, printable HTML receipts, ratings, cancellations, and support tickets.
- **Merchant Storefront Portal (`SellerDashboard`):** Storefront branding, opening hours & holiday controls, catalog inventory & low-stock alerts, preparation confirmation, pickup OTP reveal, SQL-backed analytics, and CSV exports.
- **Commuter Delivery Portal (`CommuterDashboard` & Live Tracking):** Vehicle capacity garage, recurring commute schedules, one-click trip publishing, PostGIS corridor match inspector, browser Geolocation + `VITE_DEMO_MODE`-gated simulator ticks over STOMP WebSocket, dual-OTP completion, and issue reporting.
- **Admin Governance & Safety (`AdminDashboard`):** Platform KPIs, account suspension enforcement, KYC approval/rejection, catalog moderation, order dispute resolution (refund or release), dynamic fee/radius configuration (`platform_settings`), and immutable audit logging (`admin_audit_logs`).
- **Security & Resilience:** Stateless JWT + role-based ACLs (`@EnableMethodSecurity`), private KYC/proof media access enforcement, authenticated STOMP `CONNECT`/`SUBSCRIBE` channel interceptor, `CorrelationIdFilter` (MDC), `RateLimitingFilter` (`429`), `OrderExpirationScheduler`, `@EntityGraph` query optimization, and production startup fail-safes.

---

## Documentation Suite

| Document | Focus |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System topology Mermaid diagrams, spatial pipeline, escrow state machine, lazy SPA design |
| [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) | Flyway `V1`–`V8` migrations, Mermaid ERD, WGS 84 GiST spatial indexes, constraints |
| [docs/API_REFERENCE.md](docs/API_REFERENCE.md) | Standardized `ApiResponse<T>`/`PageResponse<T>` envelopes, REST endpoints & STOMP topics |
| [docs/SECURITY.md](docs/SECURITY.md) | JWT prod checks, suspension locks, private media ACLs, WebSocket interceptor & headers |
| [docs/TESTING.md](docs/TESTING.md) | Automated JUnit 5, `@WebMvcTest`, PostGIS Testcontainers, Vitest & Playwright suite guide |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Local Docker dev, `docker-compose.prod.yml`, Nginx reverse proxy, backups & liveness checks |
| [docs/ENGINEERING_DECISIONS.md](docs/ENGINEERING_DECISIONS.md) | Architectural Decision Records (PostGIS, cart splitting, OSRM fallback, optimistic escrow) |
| [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) | Evaluator walkthrough & seeded `@Profile("!prod")` persona credentials |
| [INTERVIEW_GUIDE.md](INTERVIEW_GUIDE.md) | System design deep-dive talking points, tradeoffs & scaling paths |
| [DESIGN.md](DESIGN.md) | Color tokens, typography (`Bricolage Grotesque`, `Work Sans`, `JetBrains Mono`) & UI system |
| [UPGRADE_PLAN.md](UPGRADE_PLAN.md) | Initial audit report documenting GullyDrop 1.0 issues resolved in 2.0 |
| [IMPLEMENTATION_PROGRESS.md](IMPLEMENTATION_PROGRESS.md) | Complete topic-by-topic commit and verification history |

---

## Ports & Quick Start

| Service | Container / Runtime Port | Purpose |
|---|---|---|
| **PostgreSQL 16 + PostGIS 3.4** | `localhost:5433` -> `5432` | Relational persistence & PostGIS geography (`SRID 4326`) |
| **Redis 7** | `localhost:6379` | Ephemeral commuter GPS cache (`10m` TTL) & OTP cache (`24h` TTL) |
| **Spring Boot 3.4 Backend** | `http://localhost:8082` | REST APIs (`/api/**`), STOMP broker (`/ws`), Actuator (`/actuator/health`) |
| **React 19 Vite SPA** | `http://localhost:5173` | Commercial web interface & role portals (Nginx port `80` in prod Compose) |

### Run Locally (Development)
1. Start databases:
   ```bash
   docker compose up -d
   ```
2. Start backend (`backend/build.gradle`, Gradle Groovy DSL):
   ```bash
   cd backend
   .\gradlew.bat bootRun
   ```
3. Start frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

> **Note on Seeded Demo Data:** When running without the `prod` Spring profile, `DataInitializer` seeds demo personas (`buyer@gullydrop.com`, `seller@gullydrop.com`, `commuter@gullydrop.com`, `admin@gullydrop.com` with password `Password123!`) and sample Bengaluru neighborhood catalog listings. See [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md).

---

## Automated Verification Commands

- **Backend Unit & `@WebMvcTest` Security Suite (JVM):**
  ```powershell
  $env:JAVA_HOME="C:\Users\harsh\.jdks\ms-21.0.10"
  cd backend
  .\gradlew.bat test --tests com.gullydrop.controller.ControllerSecurityWebTest --tests com.gullydrop.security.SecurityAndResilienceUnitTest --tests '*Unit*' --tests '*ControllerTest' --tests 'com.gullydrop.controller.*'
  ```
- **PostGIS + Flyway `V1`–`V8` Integration Suite (Requires Docker Engine):**
  ```bash
  cd backend
  ./gradlew test --tests com.gullydrop.integration.PostgisEscrowIntegrationTest
  ```
- **Frontend Vitest & Code-Split Production Build:**
  ```bash
  cd frontend
  npm test && npm run build
  ```

---

## Repository Layout

```text
GullyDrop/
├── .github/workflows/ci.yml        # GitHub Actions backend unit, PostGIS integration & frontend CI
├── docker-compose.yml              # Local PostGIS 16 + Redis 7 infrastructure
├── docker-compose.prod.yml         # Full-stack multi-stage production container orchestration
├── scripts/                        # PostgreSQL compressed backup & liveness verification helpers
├── docs/                           # Architecture, DB, API, Security, Testing, Deployment, ADRs & Demo guides
├── backend/
│   ├── Dockerfile                  # Non-root Temurin 21 multi-stage image
│   ├── build.gradle                # Gradle Groovy DSL configuration
│   └── src/
│       ├── main/java/com/gullydrop/ # Controllers, DTOs, Entities, Security, Services, Spatial, WebSocket
│       ├── main/resources/db/migration/ # Flyway SQL migrations V1 through V8
│       └── test/java/com/gullydrop/ # JUnit 5, @WebMvcTest & Testcontainers PostGIS suites
└── frontend/
    ├── Dockerfile & nginx.conf     # Multi-stage Vite + Nginx reverse proxy & security headers
    ├── jsconfig.json               # JSX/ESNext IDE resolution config
    ├── e2e/ & playwright.config.js # Playwright E2E smoke specs
    └── src/
        ├── __tests__/              # Vitest + Testing Library unit & component suite (JSX)
        ├── components/, layouts/   # Commercial UI system, maps, modals & role layouts
        ├── context/, hooks/, api/  # Auth, Cart, Wallet, Toast & Axios JWT interceptors
        └── pages/                  # Lazy-loaded public, buyer, seller, commuter, tracking & admin views
```
