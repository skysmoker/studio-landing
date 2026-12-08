#!/usr/bin/env bash
# Резервное копирование SQLite и загрузок. Добавьте в cron, например:
#   0 3 * * * /var/www/studio-landing/deploy/backup.sh >> /var/log/studio-backup.log 2>&1
set -euo pipefail

APP_DIR="/var/www/studio-landing"
BACKUP_DIR="/var/backups/studio-landing"
STAMP="$(date +%Y%m%d-%H%M%S)"
KEEP_DAYS=14

mkdir -p "$BACKUP_DIR"

# Корректная копия SQLite даже при работающем приложении
sqlite3 "$APP_DIR/data/app.db" ".backup '$BACKUP_DIR/app-$STAMP.db'"

# Загрузки
tar -czf "$BACKUP_DIR/uploads-$STAMP.tar.gz" -C "$APP_DIR" uploads

# Ротация
find "$BACKUP_DIR" -type f -mtime +$KEEP_DAYS -delete

echo "[$(date)] backup done: app-$STAMP.db, uploads-$STAMP.tar.gz"
