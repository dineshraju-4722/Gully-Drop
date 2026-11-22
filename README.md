# GullyDrop — Crowd-Sourced Hyperlocal Delivery Platform

[![Java 21](https://img.shields.io/badge/Java-21-orange.svg)](https://adoptium.net/)
[![Spring Boot 3.4.3](https://img.shields.io/badge/Spring%20Boot-3.4.3-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![PostgreSQL 16 / PostGIS 3.4](https://img.shields.io/badge/PostGIS-3.4-blue.svg)](https://postgis.net/)
[![Redis 7](https://img.shields.io/badge/Redis-7-red.svg)](https://redis.io/)
[![React 19](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/TailwindCSS-4-38bdf8.svg)](https://tailwindcss.com/)

**GullyDrop** connects local neighbourhood merchants, buyers, and everyday commuters traveling along their regular routes to enable rapid, low-cost, crowd-sourced package delivery.

---

## Architectural Highlights

- **Spatial Route Corridor Matching:** PostGIS geography queries (`ST_DWithin`) match waiting packages within 3,000 meters of a commuter's actual route path geometry.
- **Detour Tolerance Engine:** Integrates with OSRM (Open Source Routing Machine) to calculate true driving travel minutes and reject trips that exceed the commuter's configured detour tolerance.
- **Atomic Escrow Ledger:** Append-only ledger with `@Version` optimistic locking guarantees zero balance discrepancies, automatic escrow hold on purchase, and instant settlement to seller and commuter upon verified delivery.
- **Dual-OTP Cryptographic Handoff:** Independent BCrypt-hashed pickup and delivery OTPs verify each physical custody transfer, backed by photographic evidence stored on disk.
- **Real-Time GPS Tracking & Chat:** STOMP WebSocket over SockJS broadcasts live commuter coordinates and order-scoped messages with automatic phone number masking for privacy.
- **Trust & KYC Governance:** Dynamic trust scoring, badge tiers (Starter, Silver, Gold, Platinum), and automated restrictions (e.g. ₹500 cap for commuters with fewer than 5 completed trips).

---

## System Architecture

```text
                                 ┌─────────────────────────────────┐
                                 │      React 19 + TypeScript      │
                                 │   Vite + Tailwind CSS + Leaflet │
                                 │         (Port 5173)             │
                                 └───────────────┬─────────────────┘
                                                 │ REST & STOMP /ws
                                                 ▼
                                 ┌─────────────────────────────────┐
                                 │      Spring Boot 3.4 Backend    │
                                 │    Security + Spatial + Escrow  │
                                 │         (Port 8082)             │
                                 └──────┬──────────────────┬───────┘
                                        │                  │
                      JPA / Hibernate   │                  │ Spring Data Redis
                                        ▼                  ▼
                         ┌───────────────────────┐ ┌────────────────┐
                         │ PostgreSQL 16/PostGIS │ │    Redis 7     │
                         │   (Host Port 5433)    │ │  (Port 6379)   │
                         └───────────────────────┘ └────────────────┘
```

---

## Ports & Environment Configuration

| Service | Port | Host Mapping | Purpose |
|---------|------|--------------|---------|
| **PostgreSQL 16 + PostGIS 3.4** | `5432` | `localhost:5433` | Spatial database & persistent storage |
| **Redis 7** | `6379` | `localhost:6379` | Real-time GPS location cache (10m TTL) & OTP store |
| **Spring Boot Backend** | `8082` | `http://localhost:8082` | REST APIs & WebSocket broker |
| **React Frontend** | `5173` | `http://localhost:5173` | Interactive user portal |

---

## Quick Start Guide

### 1. Prerequisites
- **Java 21** (`java -version`)
- **Node.js 20+** and **npm** (`node -v`, `npm -v`)
- **Docker Desktop** running on Windows

### 2. Start Database & Cache Containers
From the project root:
```bash
docker compose up -d
```
Verify containers are healthy:
```bash
docker compose ps
```

### 3. Run Backend (Spring Boot 3.4)
```bash
cd backend
.\gradlew.bat bootRun
```
*Backend initializes Flyway migrations automatically and starts on `http://localhost:8082`.*

### 4. Run Frontend (React 19 + Vite)
In a separate terminal:
```bash
cd frontend
npm run dev
```
*Frontend opens at `http://localhost:5173`.*

---

## Demo Accounts & Test Credentials

The platform includes pre-configured personas for end-to-end evaluation:

| Persona | Email | Password | Role |
|---------|-------|----------|------|
| **Buyer** | `buyer@gullydrop.com` | `Password123!` | BUYER |
| **Seller** | `seller@gullydrop.com` | `Password123!` | SELLER |
| **Commuter** | `commuter@gullydrop.com` | `Password123!` | COMMUTER |

*Quick-autofill buttons are embedded directly on the Login screen.*

---

## End-to-End Walkthrough Demonstration

1. **Top-Up Wallet (Buyer):**
   - Log in as `buyer@gullydrop.com`.
   - Click the Wallet pill in the navbar and click **+ ₹1000** demo top-up.
2. **List Inventory (Seller):**
   - Switch active persona to **SELLER** in the navbar (or log in as `seller@gullydrop.com`).
   - Click **List New Product** and publish an item (e.g., "Fresh Sourdough Bread", ₹250, Backpack tier, MG Road).
3. **Place Escrow Order (Buyer):**
   - Switch to **BUYER** persona.
   - Click **Order Now** on the listed product. Confirm drop address. Total ₹290 (₹250 item + ₹40 bounty) is locked in escrow.
4. **Publish Commute Corridor (Commuter):**
   - Switch to **COMMUTER** persona.
   - Click **Publish New Commute** (e.g., MG Road to Koramangala).
   - Click **KYC Status** in navbar -> Click **Instant Demo Verification (1-Click)** to unlock order acceptance.
5. **Corridor Match & Acceptance:**
   - The PostGIS matching engine lists the waiting order inside the commuter's 3,000m corridor with calculated detour.
   - Commuter clicks **Accept Delivery**.
6. **Pickup Handoff:**
   - Seller opens incoming order and clicks **Reveal Pickup OTP**.
   - Commuter enters the 6-digit Pickup OTP and optional package photo -> Order transitions to `PICKED_UP`.
7. **Live GPS Tracking & Chat:**
   - Click **Live Track & Chat**.
   - Click **Simulate Commuter GPS** to watch the commuter marker move in real-time on the Leaflet map.
   - Send private chat messages (phone numbers are automatically masked for privacy).
8. **Delivery Completion & Escrow Payout:**
   - Buyer clicks **Reveal Delivery OTP** on their dashboard.
   - Commuter enters the Delivery OTP -> Order transitions to `DELIVERED`.
   - **Wallet Settlement:** Seller receives ₹250 payout, commuter receives ₹40 delivery bounty, and commuter trust score increases!

---

## Automated Verification Suite

Run full backend unit and integration tests:
```bash
cd backend
.\gradlew.bat test
```

Run frontend production bundle verification:
```bash
cd frontend
npm run build
```

---

## Repository Structure

```text
GullyDrop/
├── backend/
│   ├── build.gradle
│   ├── settings.gradle
│   ├── gradlew.bat
│   └── src/
│       ├── main/java/com/gullydrop/
│       │   ├── config/              # REST & App configuration
│       │   ├── controller/          # REST & WebSocket endpoints
│       │   ├── dto/                 # Request/Response DTO contracts
│       │   ├── entity/              # JPA domain entities (Spatial JTS)
│       │   ├── enums/               # Status & Tier enumerations
│       │   ├── exception/           # Centralized exception handling
│       │   ├── repository/          # Spring Data JPA repositories
│       │   ├── security/            # JWT authentication & UserDetails
│       │   ├── service/             # Business logic, Escrow & Spatial
│       │   ├── websocket/           # STOMP broker configuration
│       │   └── GullyDropApplication.java
│       └── main/resources/
│           ├── application.yml
│           └── db/migration/        # Flyway SQL migrations (V1, V2)
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── api/                     # Axios instance & JWT interceptor
│       ├── components/              # DeliveryMap, Navbar, Modals
│       ├── context/                 # Auth & Wallet context providers
│       ├── hooks/                   # Custom React hooks
│       ├── layouts/                 # Main responsive layout
│       ├── pages/                   # Buyer, Seller, Commuter, Tracking
│       ├── services/                # STOMP WebSocket client
│       └── types/                   # TypeScript interfaces
├── docker-compose.yml               # PostGIS 16 & Redis 7 stack
├── IMPLEMENTATION_PROGRESS.md       # Audit trail of all 24 topics
└── README.md
```

---
*Developed with Spring Boot 3.4, PostGIS 3.4, Redis 7, and React 19.*
