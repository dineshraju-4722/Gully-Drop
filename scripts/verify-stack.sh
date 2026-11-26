#!/usr/bin/env bash
set -euo pipefail

BACKEND_URL="${BACKEND_URL:-http://localhost:8082}"
FRONTEND_URL="${FRONTEND_URL:-http://localhost:5173}"

echo "[1/4] Checking backend liveness (${BACKEND_URL}/actuator/health)..."
curl -fsS "${BACKEND_URL}/actuator/health"
echo ""

echo "[2/4] Checking public corridor zones endpoint..."
curl -fsS "${BACKEND_URL}/api/public/coverage" | head -c 300
echo ""

echo "[3/4] Checking delivery estimate endpoint..."
curl -fsS -X POST "${BACKEND_URL}/api/public/estimate-fee" \
  -H "Content-Type: application/json" \
  -d '{"pickupLatitude":12.9719,"pickupLongitude":77.6412,"dropLatitude":12.9352,"dropLongitude":77.6245,"packageTier":"BACKPACK"}' | head -c 300
echo ""

echo "[4/4] Checking frontend index response (${FRONTEND_URL}/)..."
curl -fsS -I "${FRONTEND_URL}/" | head -n 5

echo "GullyDrop stack verification succeeded."
