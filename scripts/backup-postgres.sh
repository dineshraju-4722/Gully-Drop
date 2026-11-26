#!/usr/bin/env bash
set -euo pipefail

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="${BACKUP_DIR:-./backups}"
CONTAINER_NAME="${PG_CONTAINER:-gullydrop_postgres}"
DB_USER="${DB_USER:-gullydrop}"
DB_NAME="${DB_NAME:-gullydrop}"

mkdir -p "$BACKUP_DIR"
OUT_FILE="$BACKUP_DIR/gullydrop_${TIMESTAMP}.sql.gz"

echo "Creating compressed PostgreSQL backup from container '$CONTAINER_NAME'..."
docker exec -t "$CONTAINER_NAME" pg_dump -U "$DB_USER" -d "$DB_NAME" --clean --if-exists | gzip > "$OUT_FILE"
echo "Backup saved: $OUT_FILE"
