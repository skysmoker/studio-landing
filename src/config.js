import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function env(name, fallback = '') {
  const v = process.env[name];
  return v === undefined || v === '' ? fallback : v;
}

export const config = {
  // Метка сборки: видна внизу страницы и в логе при старте.
  // Помогает убедиться, что на сервере запущена именно свежая версия кода.
  build: '2026-12-09 / r11',
  root: ROOT,
  isProd: env('NODE_ENV', 'development') === 'production',
  port: Number(env('PORT', '3000')),
  siteUrl: env('SITE_URL', 'http://localhost:3000').replace(/\/+$/, ''),
  sessionSecret: env('SESSION_SECRET', 'dev-insecure-secret-change-me'),
  dataDir: path.join(ROOT, 'data'),
  uploadsDir: path.join(ROOT, 'uploads'),
  dbPath: path.join(ROOT, 'data', 'app.db'),
  viewsDir: path.join(ROOT, 'views'),
  publicDir: path.join(ROOT, 'public'),
  // Сколько мс держать «залипший» счётчик подбора пароля
  loginWindowMs: 15 * 60 * 1000,
  loginMaxAttempts: 8,
  maxUploadBytes: 6 * 1024 * 1024,
  smtp: {
    host: env('SMTP_HOST'),
    port: Number(env('SMTP_PORT', '587')),
    secure: env('SMTP_SECURE', 'false') === 'true',
    user: env('SMTP_USER'),
    pass: env('SMTP_PASS'),
    from: env('SMTP_FROM', 'Сайт студии <no-reply@example.com>'),
  },
  telegram: {
    token: env('TELEGRAM_BOT_TOKEN'),
    chatId: env('TELEGRAM_CHAT_ID'),
  },
};
