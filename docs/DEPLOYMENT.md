# GullyDrop 2.0 — Deployment & Operations Guide

## 1. Environment Configurations

Copy `.env.example` to `.env` before starting containers or Spring Boot profiles:

| Variable | Dev Default | Production Requirement | Purpose |
|---|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `dev` | `prod` | Enables `application-prod.yml` & disables `DataInitializer` demo seeding |
| `DB_PORT` / `DB_NAME` / `DB_USER` / `DB_PASSWORD` | `5433` / `gullydrop` | Strong secret required | PostgreSQL 16 + PostGIS connection & Flyway datasource |
| `JWT_SECRET` | Dev sample key | **Required 32+ chars (non-default)** | Enforced at startup by `JwtTokenProvider.validateProductionSecret()` |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,...` | Deployed origin URLs | Bound to both Spring Security CORS and STOMP `setAllowedOriginPatterns` |
| `ALLOW_DEMO_SELF_TOPUP` | `true` | `false` | Blocks non-Admin self-service `/api/wallet/topup` in `prod` |
| `SWAGGER_UI_ENABLED` | `true` | `false` | Disables OpenAPI Swagger UI exposure in `prod` |
| `RATE_LIMIT_AUTH_PER_MINUTE` | `45` | `20` | Sliding-window limit across auth and contact endpoints |
| `VITE_DEMO_MODE` | `true` | `false` | Controls quick demo login buttons and synthetic GPS simulator UI |

---

## 2. Local Development Stack

1. **Start PostGIS 16 & Redis 7 infrastructure:**
   ```bash
   docker compose up -d
   docker compose ps
   ```
2. **Start Spring Boot 3.4 Backend (port `8082`):**
   ```bash
   cd backend
   .\gradlew.bat bootRun
   ```
   Flyway automatically applies migrations `V1` through `V8` and Hibernate verifies schema conformance (`ddl-auto: validate`).
3. **Start React 19 Vite Dev Server (port `5173`):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## 3. Production Container Stack (`docker-compose.prod.yml`)

`docker-compose.prod.yml` orchestrates multi-stage container builds with non-root runtime privileges and service healthchecks:
- **`backend/Dockerfile`:** Two-stage `eclipse-temurin:21-jdk-alpine` -> `eclipse-temurin:21-jre-alpine` build creating non-root user `gullydrop`, exposing port `8082`, probing `/actuator/health`, and mounting persistent volume `gullydrop_uploads`.
- **`frontend/Dockerfile` & `frontend/nginx.conf`:** Two-stage `node:22-alpine` -> `nginx:1.27-alpine` build serving gzip-compressed static assets, SPA fallback (`try_files $uri $uri/ /index.html`), `/api/` reverse proxy, WebSocket `/ws` upgrade headers, and browser security headers.

Build and launch in production profile:
```bash
cp .env.example .env
# Edit .env: set strong DB_PASSWORD, JWT_SECRET, SPRING_PROFILES_ACTIVE=prod, ALLOW_DEMO_SELF_TOPUP=false, VITE_DEMO_MODE=false
docker compose -f docker-compose.prod.yml up -d --build
```

---

## 4. Operational Scripts

- **Backup PostgreSQL (`scripts/backup-postgres.sh`):** Streams `pg_dump` cleanly into gzip-compressed archives under `./backups/` without stopping running database containers.
- **Verify Stack Liveness (`scripts/verify-stack.sh`):** Checks `/actuator/health`, `/api/public/coverage`, `/api/public/estimate-fee`, and frontend HTTP headers cleanly.
