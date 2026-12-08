# Сайт-визитка студии разработки

Одностраничный сайт (лендинг) с админ-панелью. Контент хранится в SQLite, заявки
уходят на e-mail и/или в Telegram, при сбое доставки сохраняются в базе.

## Стек и обоснование

| Слой | Выбор | Почему |
|------|-------|--------|
| Backend | Node.js + Express + EJS (шаблоны) | Один процесс, нет сборки фронта, серверный рендер — быстрый старт и хороший SEO. |
| БД | SQLite через встроенный `node:sqlite` | Не нужен отдельный сервер БД; **нет нативной сборки** (better-sqlite3 не понадобился). Бэкап — копия файла. |
| Пароли | `crypto.scrypt` (Node core) | Криптостойкое хеширование без нативных зависимостей (argon2/bcrypt требуют компиляции). |
| Сессии | `express-session` + своё хранилище в SQLite | Переживают перезапуск, не теряются при деплое. |
| Загрузки | `multer` + проверка сигнатуры файла | MIME по содержимому, переименование, лимит размера. |
| Почта | `nodemailer` (SMTP) | Любой SMTP-провайдер. |
| Telegram | Bot API (`fetch`) | Без SDK. |

Фронтенд — без сборщиков: один CSS и один JS, системные гротески с кириллицей
(Inter, если установлен, иначе system-ui). Это убирает шаг «собрать/заминифицировать»
и упрощает правки.

## Структура

```
studio-landing/
├─ src/
│  ├─ server.js            # точка входа: middleware, безопасность, сессии
│  ├─ config.js            # чтение .env
│  ├─ db.js                # подключение SQLite + схема
│  ├─ lib/
│  │  ├─ content.js        # ОПИСАНИЕ ВСЕХ ПОЛЕЙ КОНТЕНТА (источник правды)
│  │  ├─ password.js       # scrypt hash/verify
│  │  ├─ session-store.js  # хранилище сессий в SQLite
│  │  ├─ csrf.js           # CSRF-токен
│  │  ├─ rate-limit.js     # защита от подбора и спама
│  │  ├─ uploads.js        # загрузка и проверка изображений
│  │  └─ leads.js          # доставка заявок + fallback в БД
│  └─ routes/
│     ├─ public.js         # главная, форма, privacy, robots, sitemap
│     └─ admin.js          # вход, контент, загрузки, настройки, заявки
├─ views/                  # EJS-шаблоны (фиксированная разметка)
│  ├─ index.ejs, privacy.ejs, error.ejs
│  ├─ partials/            # head, header, footer, слот аналитики
│  └─ admin/               # панель
├─ public/                 # css, js, иконки, manifest
├─ uploads/                # загруженные изображения (вне public)
├─ data/                   # app.db (SQLite)
├─ scripts/                # seed, set-admin, gen-icons
└─ deploy/                 # systemd, nginx, backup
```

## Быстрый старт (локально)

```bash
cd studio-landing
cp .env.example .env        # заполнить SESSION_SECRET, ADMIN_PASSWORD
npm install
npm run seed                # создаёт БД, контент, администратора
npm start                   # http://localhost:3000
```

Админка: `http://localhost:3000/admin` — логин/пароль из `.env` (`ADMIN_LOGIN`/`ADMIN_PASSWORD`).

## Переменные окружения (`.env`)

Секреты **не хранятся в коде и не коммитятся** (см. `.gitignore`).

| Переменная | Назначение |
|-----------|-----------|
| `NODE_ENV` | `production` на сервере (включает secure-cookie и HSTS). |
| `PORT` | Порт приложения (по умолчанию 3000). |
| `SITE_URL` | Публичный адрес (`https://...`) для canonical, OG, sitemap. |
| `SESSION_SECRET` | Длинная случайная строка для подписи сессии. |
| `ADMIN_LOGIN` / `ADMIN_PASSWORD` | Только для `npm run seed` / `set-admin`. |
| `SMTP_*` | SMTP-хост, порт, логин, пароль, адрес отправителя. |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | Бот и чат для уведомлений. |

Получателей заявок (`lead_email`, `lead_telegram_chat_id`) удобнее задать в админке →
«Настройки». Токен бота остаётся в `.env`.

## Что редактируется

Все поля описаны в `src/lib/content.js` — это единственный источник правды. В админке
доступны группы: бренд и шапка, hero, услуги (Windows / сайты / Telegram-боты), кейсы,
процесс, о студии, отзывы, контакты и форма, футер. Также SEO (title/description) и
получатели заявок.

**Разметка и порядок блоков фиксированы** — меняются только значения. Добавить новое
поле можно, дописав его в `CONTENT_SCHEMA` и вставив `<%= c.ключ %>` в шаблон.

## Заявки

1. Заявка **всегда** сохраняется в таблицу `leads`.
2. Затем отправляется на e-mail (SMTP) и в Telegram (если настроены).
3. Статус доставки (`sent`/`failed`) виден в админке → «Заявки».
4. Антиспам: скрытое honeypot-поле, лимит 5 заявок / 10 минут с одного IP, CSRF.

## Аналитика

Слот: `views/partials/analytics-slot.ejs`. По умолчанию выключен и ничего не грузит.
Чтобы включить — вставить скрипт счётчика и добавить его домен в CSP
(`scriptSrc`/`connectSrc` в `src/server.js`). Подробная инструкция — в комментарии файла.

## Развёртывание на Ubuntu VPS

Подробная пошаговая инструкция (Git + вход по паролю + только IP):
**[`deploy/DEPLOY.md`](deploy/DEPLOY.md)**. Там же — обновление, бэкапы и переход на домен/SSL.

Кратко (от пользователя `deploy` на сервере):

```bash
# 1. Зависимости
sudo apt update && sudo apt install -y nodejs npm nginx certbot python3-certbot-nginx sqlite3

# 2. Код
sudo mkdir -p /var/www/studio-landing && sudo chown -R $USER:$USER /var/www/studio-landing
# скопировать проект в /var/www/studio-landing
cd /var/www/studio-landing
cp .env.example .env && nano .env      # NODE_ENV=production, SITE_URL=https://домен, секреты
npm ci --omit=dev
npm run seed

# 3. Права: процессу нужны data/ и uploads/, остальное — только чтение
sudo chown -R www-data:www-data data uploads
sudo chmod 750 data uploads

# 4. systemd
sudo cp deploy/studio-landing.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now studio-landing
sudo systemctl status studio-landing

# 5. Nginx
sudo cp deploy/nginx.conf /etc/nginx/sites-available/studio-landing
sudo ln -s /etc/nginx/sites-available/studio-landing /etc/nginx/sites-enabled/
sudo nano /etc/nginx/sites-available/studio-landing   # заменить example.com
sudo nginx -t && sudo systemctl reload nginx

# 6. SSL
sudo certbot --nginx -d example.com -d www.example.com
```

Проверка: `curl -I https://домен` (должен быть 200 и заголовки безопасности).

## Бэкапы

```bash
sudo chmod +x deploy/backup.sh
sudo crontab -e
# 0 3 * * * /var/www/studio-landing/deploy/backup.sh >> /var/log/studio-backup.log 2>&1
```

Скрипт делает согласованную копию SQLite (`.backup`) и архив `uploads/`, хранит 14 дней.

## Безопасность

- Пароль администратора — scrypt-хеш, вход по логину/паролю.
- Защита от подбора: 8 попыток / 15 минут на IP.
- Сессии в SQLite, `HttpOnly`, `SameSite=Lax`, `Secure` (в production по HTTPS).
- CSRF-токен на всех POST; для multipart — проверка после разбора тела.
- Загрузки: проверка MIME по сигнатуре, переименование, лимит 6 МБ, отдача с `nosniff`,
  каталог `uploads/` вне `public/` и без листинга.
- Заголовки: CSP, HSTS (prod), `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy` — через `helmet`.
- Все маршруты `/admin/*` закрыты, кроме `/admin/login`.

## Полезные команды

```bash
npm run seed        # инициализация БД + контент + админ (если админа нет)
npm run set-admin   # сменить логин/пароль администратора
npm run check       # быстрая проверка синтаксиса
node scripts/gen-icons.js   # перегенерировать favicon/OG
```
