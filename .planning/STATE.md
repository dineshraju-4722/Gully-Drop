# Project State: GullyDrop

**Current Phase:** Phase 1 — Project Foundation & Infrastructure
**Current Topic:** Topic 1.1 — Gradle Backend Setup
**Status:** In Progress
**Last Updated:** 2026-11-22

## Phase Execution Status

- [ ] **Phase 1: Project Foundation & Infrastructure**
  - [ ] Topic 1.1: Gradle Backend Setup
  - [ ] Topic 1.2: Docker Infrastructure
  - [ ] Topic 1.3: Database Migrations
  - [ ] Topic 1.4: JPA Domain Model
- [ ] **Phase 2: Security & Core Business Logic**
  - [ ] Topic 2.1: JWT Authentication
  - [ ] Topic 2.2: Role Authorization and KYC
  - [ ] Topic 2.3: Wallet and Ledger
  - [ ] Topic 2.4: Atomic Escrow
  - [ ] Topic 2.5: Order Lifecycle
  - [ ] Topic 2.6: Dual OTP Handoff
  - [ ] Topic 2.7: Trust System
- [ ] **Phase 3: Spatial Routing & Real-Time Features**
  - [ ] Topic 3.1: OSRM Integration
  - [ ] Topic 3.2: Spatial Corridor Matching
  - [ ] Topic 3.3: Detour and Assignment
  - [ ] Topic 3.4: Redis GPS Tracking
  - [ ] Topic 3.5: WebSocket Tracking
  - [ ] Topic 3.6: Order Chat
  - [ ] Topic 3.7: Media Upload
- [ ] **Phase 4: React Frontend**
  - [ ] Topic 4.1: React Foundation
  - [ ] Topic 4.2: Authentication UI
  - [ ] Topic 4.3: Navbar, Role Switcher, and Wallet
  - [ ] Topic 4.4: Buyer Dashboard
  - [ ] Topic 4.5: Seller Dashboard
  - [ ] Topic 4.6: Commuter Dashboard
  - [ ] Topic 4.7: Leaflet Maps
  - [ ] Topic 4.8: Tracking and Chat UI
  - [ ] Topic 4.9: OTP and Photo UI
  - [ ] Topic 4.10: Final Integration

## Blockers & Decisions Log

- **Ports**: Port 5432 is occupied by an external project container `fl_postgres`; Docker compose will map Postgres to configurable `${DB_PORT:-5433}` with fallback or allow connecting to PostGIS container.
- **Ports**: Port 8080 is occupied by Windows Oracle service `OracleXETNSListener`; backend server port configured as `${PORT:-8082}` with 8080 default when free.
