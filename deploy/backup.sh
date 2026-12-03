#!/usr/bin/env bash
# Dump do banco do PGO e cópia dos avatares/anexos; mantém 14 dias.
set -euo pipefail
umask 077

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="$ROOT/backups"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"
cd "$ROOT"

docker compose exec -T db pg_dump -U pgo -d pgo --clean --if-exists | gzip > "$BACKUP_DIR/pgo-db-$STAMP.sql.gz.tmp"
mv "$BACKUP_DIR/pgo-db-$STAMP.sql.gz.tmp" "$BACKUP_DIR/pgo-db-$STAMP.sql.gz"

docker run --rm -v pgo_pgo_static:/static:ro -v "$BACKUP_DIR":/backup alpine \
  tar czf "/backup/pgo-static-$STAMP.tar.gz" -C /static .

find "$BACKUP_DIR" -maxdepth 1 -type f -name 'pgo-*' -mtime +14 -delete
echo "Backup criado em $BACKUP_DIR ($STAMP)"
