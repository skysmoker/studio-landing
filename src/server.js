import express from 'express';
import session from 'express-session';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config.js';
import { db } from './db.js';
import { ensureContentSeeded, ensureSettingsSeeded, loadContent } from './lib/content.js';
import { createSessionStore } from './lib/session-store.js';
import { csrfMiddleware } from './lib/csrf.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', config.viewsDir);

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      fontSrc: ["'self'"],
      connectSrc: ["'self'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      objectSrc: ["'none'"],
      // upgrade-insecure-requests только при HTTPS, иначе ломает http-сайт
      ...(config.siteUrl.startsWith('https://') ? { upgradeInsecureRequests: [] } : {}),
    },
  },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  hsts: config.isProd && config.siteUrl.startsWith('https://') ? { maxAge: 15552000, includeSubDomains: true } : false,
}));
app.use(morgan(config.isProd ? 'combined' : 'dev'));
app.use(express.urlencoded({ extended: false, limit: '64kb' }));
app.use(express.json({ limit: '64kb' }));
app.use(express.static(config.publicDir, { maxAge: config.isProd ? '7d' : 0, etag: true }));
app.use('/uploads', express.static(config.uploadsDir, {
  maxAge: config.isProd ? '30d' : 0,
  index: false,
  setHeaders: (res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', 'inline');
  },
}));

app.use(session({
  name: 'sid',
  secret: config.sessionSecret,
  store: createSessionStore(),
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd && config.siteUrl.startsWith('https://'),
    maxAge: 8 * 60 * 60 * 1000,
  },
}));

// Версия статики для сброса кэша браузера: считается один раз при старте
// от содержимого CSS и JS. Меняется только при реальной правке файлов,
// поэтому CSS/JS кэшируются, но новая версия подхватывается сразу.
function computeAssetVersion() {
  const hash = crypto.createHash('sha1');
  const files = [
    path.join(config.publicDir, 'css', 'site.css'),
    path.join(config.publicDir, 'css', 'admin.css'),
    path.join(config.publicDir, 'js', 'site.js'),
  ];
  for (const file of files) {
    try {
      hash.update(fs.readFileSync(file));
    } catch {
      // файла нет — пропускаем, версия соберётся из остальных
    }
  }
  return hash.digest('hex').slice(0, 10);
}
const ASSET_VERSION = computeAssetVersion();

// Общие данные шаблонов
app.use((req, res, next) => {
  res.locals.siteUrl = config.siteUrl;
  res.locals.assetVersion = ASSET_VERSION;
  res.locals.buildVersion = config.build;
  res.locals.year = new Date().getFullYear();
  res.locals.isAdmin = Boolean(req.session?.userId);
  res.locals.path = req.path;
  next();
});

app.use(csrfMiddleware);

app.use('/', publicRoutes);
app.use('/admin', adminRoutes);

// Страница ошибки тоже показывает шапку с навигацией. Контент может быть
// недоступен (например, при сбое БД), поэтому подставляем пустой объект —
// шаблон в этом случае просто не выводит меню.
function safeContent() {
  try { return loadContent(); } catch { return {}; }
}

app.use((req, res) => {
  res.status(404).render('error', {
    status: 404,
    title: 'Страница не найдена',
    message: 'Возможно, адрес устарел или в нём опечатка.',
    c: safeContent(),
  });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).render('error', {
    status: err.status || 500,
    title: 'Ошибка сервера',
    message: 'Что-то пошло не так. Попробуйте обновить страницу позже.',
    c: safeContent(),
  });
});

function ensureDbReady() {
  ensureContentSeeded();
  ensureSettingsSeeded();
}

ensureDbReady();

const server = app.listen(config.port, () => {
  console.log(`Server started on http://localhost:${config.port} (build ${config.build}, assets ${ASSET_VERSION})`);
});

function shutdown(signal) {
  console.log(`\n${signal} received, shutting down`);
  server.close(() => {
    try { db.close(); } catch { /* ignore */ }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 8000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export default app;
