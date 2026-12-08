# Развёртывание на VPS (Ubuntu), вариант: Git + вход по паролю + только IP

Ниже — пошагово. Команды выполняются на сервере (SSH), если не сказано иное.
`ВАШ_IP` — публичный IP сервера. Строки вроде `sudo nano ...` — открыть файл и сохранить (Ctrl+O, Enter, Ctrl+X).

---

## Шаг 0. Что понадобится

- IP сервера и пароль root (или пользователя с sudo) — у вас есть.
- Пустой git-репозиторий (GitHub / GitLab / ваш git). Создайте его и запомните адрес:
  `https://github.com/ВАШ_АККАУНТ/studio-landing.git` (или SSH-адрес).
- Файл `.env` для сервера — подготовлю в проекте (`deploy/env.server.example`), вы заполните.

---

## Шаг 1. Создать отдельного пользователя для деплоя

Зайдите на сервер под root или sudo-пользователем:

```bash
ssh root@ВАШ_IP
```

Создайте пользователя `deploy`:

```bash
adduser deploy
usermod -aG sudo deploy
```

Проверьте, что вход работает (в отдельном окне терминала):

```bash
ssh deploy@ВАШ_IP
```

> Дальнейшие шаги — от пользователя `deploy`. `sudo` в командах уже учтён.

---

## Шаг 2. Базовые пакеты и Node.js 22 LTS

```bash
sudo apt update
sudo apt install -y curl ca-certificates git nginx sqlite3 ufw
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v      # должно быть v22.x
npm -v
```

---

## Шаг 3. Каталог приложения и права

```bash
sudo mkdir -p /var/www/studio-landing
sudo chown -R deploy:deploy /var/www/studio-landing
```

---

## Шаг 4. Доставка кода через Git

**На сервере** клонируйте репозиторий:

```bash
cd /var/www/studio-landing
git clone https://github.com/ВАШ_АККАУНТ/studio-landing.git .
```

Если репозиторий приватный, git попросит логин/токен. Для GitHub удобнее
personal access token вместо пароля.

> Если репозиторий пока пуст — сначала залейте туда код с компьютера
> (см. «Шаг 4а» ниже), затем клонируйте.

---

## Шаг 4а. Первая загрузка кода с компьютера (если репозиторий пуст)

На **вашем компьютере**, в папке `studio-landing`:

```bash
cd "C:\Users\icherkez\Documents\Проект по умолчанию\studio-landing"
git init
git add .
git commit -m "Initial commit: studio landing"
git branch -M main
git remote add origin https://github.com/ВАШ_АККАУНТ/studio-landing.git
git push -u origin main
```

`.env`, база `data/app.db` и папка `uploads/` в репозиторий **не попадут** —
это сделано намеренно (секреты и данные не должны лежать в git).

---

## Шаг 5. Файл `.env` на сервере (секреты)

```bash
cd /var/www/studio-landing
cp deploy/env.server.example .env
nano .env
```

Заполните:
- `SITE_URL=http://ВАШ_IP`
- `SESSION_SECRET` — сгенерируйте: `openssl rand -hex 32`
- `ADMIN_LOGIN` и `ADMIN_PASSWORD` — логин и надёжный пароль администратора сайта
- SMTP/Telegram — по желанию (можно позже в админке).

Сохраните. Проверьте, что файл не читается всеми:

```bash
chmod 600 .env
```

---

## Шаг 6. Установка зависимостей и создание БД

```bash
cd /var/www/studio-landing
npm ci --omit=dev
npm run seed        # создаст БД, контент и администратора
```

---

## Шаг 7. Права на данные и загрузки

Приложение работает от `www-data`, ему нужны каталоги `data/` и `uploads/`:

```bash
sudo chown -R www-data:www-data /var/www/studio-landing/data /var/www/studio-landing/uploads
sudo chmod 750 /var/www/studio-landing/data /var/www/studio-landing/uploads
```

Остальной код `www-data` читает как есть.

---

## Шаг 8. systemd-сервис

```bash
sudo cp deploy/studio-landing.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now studio-landing
sudo systemctl status studio-landing --no-pager
```

Проверка локально на сервере:

```bash
curl -I http://127.0.0.1:3000
```

Должен вернуться `200`. Если сервис падает — смотрите логи:

```bash
sudo journalctl -u studio-landing -n 50 --no-pager
```

---

## Шаг 9. Nginx как reverse-proxy (без домена, по IP)

```bash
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
```

Теперь сайт доступен по `http://ВАШ_IP`.

---

## Шаг 10. Файрвол

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

> Не закрывайте порт 22, пока не убедитесь, что SSH работает.

---

## Шаг 11. Безопасность входа по паролю (важно!)

Вы выбрали вход по паролю. Чтобы это не стало дырой:

1. **Ограничьте SSH-порт по IP** (если у вас статичный домашний IP) — в `/etc/ssh/sshd_config.d/`:
   ```
   AllowUsers deploy
   PasswordAuthentication yes
   ```
   затем `sudo systemctl restart ssh`.

2. **Смените стандартный порт SSH** (по желанию) и откройте его в ufw.

3. **Следующий шаг — SSH-ключ.** Когда будет время, переключитесь на ключи
   (сгенерировать на компьютере: `ssh-keygen -t ed25519`, затем
   `ssh-copy-id deploy@ВАШ_IP`) и выключите пароль (`PasswordAuthentication no`).
   Это я разверну отдельной инструкцией, когда дойдём.

---

## Шаг 12. Проверка

Откройте в браузере:

- `http://ВАШ_IP` — сайт.
- `http://ВАШ_IP/admin` — вход в админку (логин/пароль из `.env`).
- `http://ВАШ_IP/robots.txt`, `/sitemap.xml`, `/нет-такой` (404).

Проверьте: вход в админку, редактирование текста, загрузку картинки, отправку формы.

---

## Обновление сайта после правок

На компьютере: `git add . && git commit -m "..." && git push`.
На сервере:

```bash
cd /var/www/studio-landing
git pull
npm ci --omit=dev      # если менялись зависимости
sudo systemctl restart studio-landing
```

> БД и загрузки не перезаписываются — они не в git.

---

## Бэкапы

```bash
sudo chmod +x deploy/backup.sh
sudo crontab -e
# добавить строку:
# 0 3 * * * /var/www/studio-landing/deploy/backup.sh >> /var/log/studio-backup.log 2>&1
```

---

## Когда появится домен

1. A-запись домена → `ВАШ_IP`.
2. В `/etc/nginx/sites-available/studio-landing` замените `server_name _;` на
   `server_name example.com www.example.com;`.
3. `sudo certbot --nginx -d example.com -d www.example.com` (пакет `certbot python3-certbot-nginx`).
4. В `.env` поменяйте `SITE_URL=https://example.com` и перезапустите сервис.
   Cookie станут `Secure` автоматически.

---

## Частые проблемы

| Симптом | Что проверить |
|---------|---------------|
| 502 Bad Gateway | `sudo systemctl status studio-landing`, логи journalctl |
| 500 на сайте | права на `data/` и `uploads/` (Шаг 7), наличие `.env` |
| Не пускает в админку | `ADMIN_PASSWORD` вводили при `npm run seed`; смена — `npm run set-admin` |
| Не сохраняются картинки | права `www-data` на `uploads/` |
| Форма не уходит | SMTP/Telegram в `.env` или админке; при сбое заявка всё равно в «Заявках» |
