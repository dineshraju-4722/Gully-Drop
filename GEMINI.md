# GullyDrop Project Instructions

## Project Context
- **Name**: GullyDrop — Crowd-Sourced Hyperlocal Delivery Platform
- **Root Java Package**: `com.gullydrop`
- **Architecture**: Spring Boot 3.4+ (Java 21, Gradle Groovy DSL) + PostgreSQL 16/PostGIS + Redis 7 + React (Vite + TypeScript + Tailwind)
- **Database**: `gullydrop`

## Workflow Enforcement
Follow the autonomous cycle for every topic:
`INSPECT → PLAN → IMPLEMENT → TEST → FIX → VERIFY → GIT COMMIT → CONTINUE`

1. Use Gradle Groovy DSL (`build.gradle`, `gradlew.bat`). Never use Maven or create `pom.xml`.
2. Do not use `git add .` or `git add -A`. Stage only topic-specific files.
3. Test every topic thoroughly before committing.
4. Record progress in `IMPLEMENTATION_PROGRESS.md`.
5. Run PostgreSQL with PostGIS and Redis inside Docker.
