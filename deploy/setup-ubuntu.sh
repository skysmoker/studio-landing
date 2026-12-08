#!/usr/bin/env bash
# Первичная настройка сервера Ubuntu под studio-landing (вариант: только IP).
# Запуск от пользователя с sudo:  bash deploy/setup-ubuntu.sh
set -euo pipefail

APP_DIR="/var/www/studio-landing"
APP_USER="www-data"

echo "==> 1/6 Установка пакетов"
sudo apt-get update
sudo apt-get install -y curl ca-certificates nginx sqlite3 ufw

# Node.js 22 LTS (если версия < 22)
if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  echo "==> Установка Node.js 22 LTS"
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

echo "==> 2/6 Каталог приложения"
sudo mkdir -p "$APP_DIR"
sudo chown -R "$USER":"$USER" "$APP_DIR"

echo "==> 3/6 Проверка .env"
if [ ! -f "$APP_DIR/.env" ]; then
  echo "!!! Сначала скопируйте deploy/env.server.example в $APP_DIR/.env и заполните."
  echo "    Затем повторите запуск скрипта."
  exit 1
fi

echo "==> 4/6 Зависимости и БД"
cd "$APP_DIR"
npm ci --omit=dev
npm run seed

echo "==> 5/6 Права"
sudo chown -R "$APP_USER":"$APP_USER" "$APP_DIR/data" "$APP_DIR/uploads"
sudo chmod 750 "$APP_DIR/data" "$APP_DIR/uploads"
sudo chown -R "$USER":"$USER" "$APP_DIR/src" "$APP_DIR/views" "$APP_DIR/public" "$APP_DIR/node_modules" 2>/dev/null || true

echo "==> 6/6 systemd + Nginx"
sudo cp deploy/studio-landing.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now studio-landing

# Конфиг Nginx под IP (без домена, без SSL)
sudo tee /etc/nginx/sites-available/studio-landing >/dev/null <<'NGINX'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;

    client_max_body_size 8m;

    location /uploads/ {
        alias /var/www/studio-landing/uploads/;
        autoindex off;
        expires 30d;
        add_header X-Content-Type-Options nosniff;
    }
    location /css/ { alias /var/www/studio-landing/public/css/; expires 7d; }
    location /js/  { alias /var/www/studio-landing/public/js/; expires 7d; }
    location /icons/ { alias /var/www/studio-landing/public/icons/; expires 30d; }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
NGINX
sudo ln -sf /etc/nginx/sites-available/studio-landing /etc/nginx/sites-enabled/studio-landing
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

echo "==> Файрвол"
sudo ufw allow OpenSSH >/dev/null || true
sudo ufw allow 'Nginx Full' >/dev/null || true
sudo ufw --force enable >/dev/null || true

echo
echo "Готово. Проверьте: curl -I http://$(curl -s ifconfig.me || echo 'IP')"
echo "Статус сервиса: sudo systemctl status studio-landing"
