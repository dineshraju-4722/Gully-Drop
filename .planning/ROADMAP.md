# Project Roadmap: GullyDrop

**Phases:** 4 | **Requirements:** 33 mapped | **Coverage:** 100% ✓

---

### Phase 1: Project Foundation & Infrastructure
**Goal:** Initialize Gradle backend, containerized PostGIS and Redis infrastructure, Flyway database migrations, and JPA domain model with spatial entities.
**Mode:** standard
**Requirements:** FOUND-01, FOUND-02, FOUND-03, FOUND-04, FOUND-05
**Topics:**
- Topic 1.1: Gradle Backend Setup (`chore(backend): initialize Spring Boot Gradle project`)
- Topic 1.2: Docker Infrastructure (`chore(infra): configure PostGIS and Redis containers`)
- Topic 1.3: Database Migrations (`feat(database): create core schema with PostGIS`)
- Topic 1.4: JPA Domain Model (`feat(domain): implement JPA entities and spatial mappings`)
**Success Criteria**:
1. Gradle wrapper builds Spring Boot 3.4+ project targeting Java 21 without error.
2. PostgreSQL 16 with PostGIS extension and Redis 7 are running and accessible via Docker Compose.
3. Flyway migrations execute successfully, creating all 6 core tables with constraints and GiST spatial indexes.
4. JPA entities for User, Wallet, WalletLedger, Product, CommuterTrip, and Order compile and map to PostGIS geometry.

---

### Phase 2: Security & Core Business Logic
**Goal:** Implement JWT authentication, RBAC, KYC verification, internal wallet with append-only ledger, atomic escrow transitions, order state machine, dual OTP handoffs, and trust scores.
**Mode:** standard
**Requirements:** AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, WALLET-01, WALLET-02, WALLET-03, WALLET-04, WALLET-05, ORDER-01, ORDER-02, ORDER-03, ORDER-04, ORDER-05
**Topics:**
- Topic 2.1: JWT Authentication (`feat(auth): implement JWT authentication`)
- Topic 2.2: Role Authorization and KYC (`feat(security): implement RBAC and KYC verification`)
- Topic 2.3: Wallet and Ledger (`feat(wallet): implement wallet and transaction ledger`)
- Topic 2.4: Atomic Escrow (`feat(escrow): implement transactional payment settlement`)
- Topic 2.5: Order Lifecycle (`feat(orders): implement order state machine`)
- Topic 2.6: Dual OTP Handoff (`feat(delivery): implement dual OTP handoff`)
- Topic 2.7: Trust System (`feat(trust): implement commuter trust restrictions`)
**Success Criteria**:
1. User registration, login, and JWT filter secure endpoints with role validation (BUYER, SELLER, COMMUTER, ADMIN).
2. Demo KYC flow allows commuters to get verified while unverified commuters cannot accept deliveries.
3. Wallets initialize with ₹1,000 demo balance; ledger transactions maintain an immutable audit trail.
4. Escrow locking and releases execute atomically with optimistic locking preventing double-spending or negative balances.
5. Order state machine advances through valid states with cryptographically validated dual OTPs and photo URL evidence.
6. Commuter trust score updates dynamically and enforces ₹500 cap for beginners.

---

### Phase 3: Spatial Routing & Real-Time Features
**Goal:** Implement OSRM routing integration, PostGIS corridor matching (`ST_DWithin`), detour validation, Redis GPS caching, STOMP WebSocket tracking, private order chat, and media upload storage.
**Mode:** standard
**Requirements:** ROUTE-01, ROUTE-02, ROUTE-03, ROUTE-04, ROUTE-05, REALTIME-01, REALTIME-02, REALTIME-03, REALTIME-04
**Topics:**
- Topic 3.1: OSRM Integration (`feat(routing): integrate OSRM directions`)
- Topic 3.2: Spatial Corridor Matching (`feat(matching): implement PostGIS route corridor matching`)
- Topic 3.3: Detour and Assignment (`feat(matching): implement detour validation and assignment`)
- Topic 3.4: Redis GPS Tracking (`feat(tracking): implement Redis location caching`)
- Topic 3.5: WebSocket Tracking (`feat(tracking): implement real-time GPS broadcasts`)
- Topic 3.6: Order Chat (`feat(chat): implement private order messaging`)
- Topic 3.7: Media Upload (`feat(media): implement secure delivery media storage`)
**Success Criteria**:
1. OSRM service generates driving routes, travel durations, and GeoJSON LineStrings between origin and destination.
2. PostGIS spatial query matches orders within 3,000m corridor of commuter route using GiST indexes.
3. Detour calculation rejects matches exceeding commuter maxDetourMinutes.
4. Commuter GPS coordinates are cached in Redis with a 10-minute TTL and broadcast via STOMP WebSocket.
5. Order-scoped private STOMP chat allows real-time messaging restricted to verified order participants.
6. Media upload service stores KYC documents and delivery photos with secure access endpoints.

---

### Phase 4: React Frontend Dashboards & End-to-End Verification
**Goal:** Build React + Vite + TypeScript application with Tailwind CSS, Leaflet maps, dashboards for Buyer, Seller, and Commuter, live tracking, chat, and full end-to-end integration tests.
**Mode:** standard
**Requirements:** UI-01, UI-02, UI-03, UI-04, UI-05, UI-06, UI-07, UI-08
**Topics:**
- Topic 4.1: React Foundation (`chore(frontend): initialize React Vite application`)
- Topic 4.2: Authentication UI (`feat(frontend): implement authentication interface`)
- Topic 4.3: Navbar, Role Switcher, and Wallet (`feat(frontend): implement shared navigation and wallet`)
- Topic 4.4: Buyer Dashboard (`feat(buyer): implement buyer dashboard`)
- Topic 4.5: Seller Dashboard (`feat(seller): implement seller dashboard`)
- Topic 4.6: Commuter Dashboard (`feat(commuter): implement commuter dashboard`)
- Topic 4.7: Leaflet Maps (`feat(maps): implement interactive delivery maps`)
- Topic 4.8: Tracking and Chat UI (`feat(frontend): implement tracking and chat`)
- Topic 4.9: OTP and Photo UI (`feat(frontend): implement OTP delivery workflow`)
- Topic 4.10: Final Integration (`test(integration): verify GullyDrop end-to-end workflows`)
**Success Criteria**:
1. Vite React frontend builds cleanly with TypeScript and Tailwind CSS styles.
2. Users can register, log in, toggle roles, view KYC status, top up demo wallet, and view ledger history.
3. Buyers can browse products, drop delivery pins on Leaflet maps, place orders, and pay via escrow.
4. Sellers can create products with pickup locations, view incoming orders, and reveal pickup OTP.
5. Commuters can publish routes, view matched corridor orders with detour estimates, accept orders, and broadcast GPS.
6. Real-time Leaflet map tracks commuter position and order status transitions with STOMP chat drawer.
7. Complete end-to-end workflow (Order → Match → Pickup OTP → In Transit → Delivery OTP → Escrow Settlement) succeeds.

---
*Roadmap defined: 2026-11-22*
