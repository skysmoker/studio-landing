import { Router } from 'express';
import { db, getSetting, setSetting, getAllSettings } from '../db.js';
import { verifyPassword, hashPassword } from '../lib/password.js';
import { contentGroups, ALLOWED_CONTENT_TYPES, SETTING_SCHEMA } from '../lib/content.js';
import { upload, validateAndRegisterImage, deleteImageFile } from '../lib/uploads.js';
import { tooManyAttempts, registerAttempt, clearAttempts } from '../lib/rate-limit.js';
import { config } from '../config.js';

const router = Router();

function requireAuth(req, res, next) {
  if (!req.session?.userId) return res.redirect(`/admin/login?next=${encodeURIComponent(req.originalUrl)}`);
  next();
}

function setFlash(req, type, text) {
  req.session.flash = { type, text };
}

function takeFlash(req) {
  const f = req.session.flash;
  delete req.session.flash;
  return f;
}

// --- Вход ---
router.get('/login', (req, res) => {
  if (req.session?.userId) return res.redirect('/admin');
  res.render('admin/login', { flash: takeFlash(req), next: req.query.next || '/admin' });
});

router.post('/login', async (req, res) => {
  const ip = req.ip || 'unknown';
  const next = typeof req.body.next === 'string' && req.body.next.startsWith('/admin') ? req.body.next : '/admin';

  if (tooManyAttempts(`login:${ip}`, config.loginWindowMs, config.loginMaxAttempts)) {
    return res.status(429).render('admin/login', {
      flash: { type: 'error', text: 'Слишком много попыток. Повторите через 15 минут.' },
      next,
    });
  }

  const login = String(req.body.login || '').trim();
  const password = String(req.body.password || '');
  const user = db.prepare('SELECT id, login, password_hash FROM admin_user WHERE login = ?').get(login);

  const ok = user && typeof password === 'string' && (await verifyPassword(password, user.password_hash));
  if (!ok) {
    registerAttempt(`login:${ip}`);
    return res.status(401).render('admin/login', {
      flash: { type: 'error', text: 'Неверный логин или пароль.' },
      next,
    });
  }

  clearAttempts(`login:${ip}`);
  req.session.regenerate((err) => {
    if (err) {
      return res.status(500).render('admin/login', { flash: { type: 'error', text: 'Ошибка сессии.' }, next });
    }
    req.session.userId = user.id;
    req.session.login = user.login;
    setFlash(req, 'success', `Вы вошли как ${user.login}.`);
    res.redirect(next);
  });
});

router.post('/logout', requireAuth, (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('sid');
    res.redirect('/admin/login');
  });
});

// --- Дашборд ---
router.get('/', requireAuth, (req, res) => {
  const newLeads = db.prepare("SELECT COUNT(*) AS n FROM leads WHERE status = 'new'").get().n;
  const totalLeads = db.prepare('SELECT COUNT(*) AS n FROM leads').get().n;
  const failedDelivery = db.prepare("SELECT COUNT(*) AS n FROM leads WHERE delivered = 'failed'").get().n;
  res.render('admin/dashboard', {
    flash: takeFlash(req),
    login: req.session.login,
    stats: { newLeads, totalLeads, failedDelivery },
    channels: {
      email: Boolean(getSetting('lead_email')),
      telegram: Boolean(getSetting('lead_telegram_chat_id') || config.telegram.chatId),
    },
  });
});

// --- Контент ---
router.get('/content', requireAuth, (req, res) => {
  res.render('admin/content', {
    flash: takeFlash(req),
    login: req.session.login,
    groups: contentGroups(),
  });
});

router.post('/content', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT key, type, value FROM content').all();
  const update = db.prepare("UPDATE content SET value = ?, updated_at = datetime('now') WHERE key = ?");
  let errors = [];
  db.exec('BEGIN');
  try {
    for (const row of rows) {
      if (row.type === 'image') continue; // изображения меняются отдельным экшеном
      let value = req.body[`field_${row.key}`];
      if (value === undefined) value = row.value;
      value = String(value).replace(/\r\n/g, '\n').slice(0, row.type === 'textarea' ? 8000 : 2000);

      if (row.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors.push(`${row.key}: некорректный e-mail`);
      if (row.type === 'url' && value && !/^https?:\/\//i.test(value)) errors.push(`${row.key}: ссылка должна начинаться с http(s)://`);
      update.run(value, row.key);
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    errors = [e.message];
  }
  if (errors.length) setFlash(req, 'error', 'Сохранено с замечаниями: ' + errors.join('; '));
  else setFlash(req, 'success', 'Контент сохранён.');
  res.redirect('/admin/content');
});

router.post('/content/image', requireAuth, (req, res) => {
  const returnTo = (req.body && req.body.return_to) || '/admin/content';
  upload.single('file')(req, res, (err) => {
    const key = String(req.body?.key || '');
    // CSRF для multipart проверяем после разбора тела
    if (!req.body?._csrf || !req.session?.csrf || req.body._csrf !== req.session.csrf) {
      return res.status(403).render('error', { status: 403, title: 'Форма устарела', message: 'Обновите страницу и попробуйте снова.' });
    }
    if (err) {
      setFlash(req, 'error', err.message);
      return res.redirect(returnTo);
    }
    if (!req.file) {
      setFlash(req, 'error', 'Файл не выбран.');
      return res.redirect(returnTo);
    }
    try {
      const { filename } = validateAndRegisterImage(req.file);
      const row = db.prepare('SELECT key FROM content WHERE key = ? AND type = ?').get(key, 'image');
      if (!row) {
        deleteImageFile(filename);
        setFlash(req, 'error', 'Неизвестное поле изображения.');
        return res.redirect(returnTo);
      }
      const old = db.prepare('SELECT value FROM content WHERE key = ?').get(key).value;
      db.prepare("UPDATE content SET value = ?, updated_at = datetime('now') WHERE key = ?").run(filename, key);
      if (old && old !== filename && !/^[a-z0-9-]+\.svg$/i.test(old)) deleteImageFile(old);
      setFlash(req, 'success', 'Изображение загружено.');
    } catch (e) {
      setFlash(req, 'error', e.message);
    }
    res.redirect(returnTo);
  });
});

router.post('/content/image/delete', requireAuth, (req, res) => {
  const key = String(req.body.key || '');
  const row = db.prepare('SELECT value FROM content WHERE key = ? AND type = ?').get(key, 'image');
  if (row && row.value) {
    // Загруженные файлы удаляем с диска; встроенные SVG-макеты просто отвязываем
    if (!/^[a-z0-9-]+\.svg$/i.test(row.value)) deleteImageFile(row.value);
    db.prepare("UPDATE content SET value = '', updated_at = datetime('now') WHERE key = ?").run(key);
    setFlash(req, 'success', 'Изображение удалено.');
  }
  res.redirect(req.body.return_to || '/admin/content');
});

// --- Настройки ---
router.get('/settings', requireAuth, (req, res) => {
  const values = getAllSettings();
  res.render('admin/settings', {
    flash: takeFlash(req),
    login: req.session.login,
    schema: SETTING_SCHEMA,
    values,
    envOverrides: {
      smtp: Boolean(config.smtp.host),
      telegramToken: Boolean(config.telegram.token),
    },
  });
});

router.post('/settings', requireAuth, (req, res) => {
  for (const s of SETTING_SCHEMA) {
    if (req.body[s.key] !== undefined) setSetting(s.key, String(req.body[s.key]).trim().slice(0, 500));
  }
  setFlash(req, 'success', 'Настройки сохранены.');
  res.redirect('/admin/settings');
});

router.post('/settings/password', requireAuth, async (req, res) => {
  const current = String(req.body.current_password || '');
  const next = String(req.body.new_password || '');
  if (next.length < 10) {
    setFlash(req, 'error', 'Новый пароль должен быть не короче 10 символов.');
    return res.redirect('/admin/settings');
  }
  const user = db.prepare('SELECT password_hash FROM admin_user WHERE id = ?').get(req.session.userId);
  if (!user || !(await verifyPassword(current, user.password_hash))) {
    setFlash(req, 'error', 'Текущий пароль неверный.');
    return res.redirect('/admin/settings');
  }
  const hash = await hashPassword(next);
  db.prepare('UPDATE admin_user SET password_hash = ? WHERE id = ?').run(hash, req.session.userId);
  setFlash(req, 'success', 'Пароль обновлён.');
  res.redirect('/admin/settings');
});

// --- Заявки ---
router.get('/leads', requireAuth, (req, res) => {
  const leads = db.prepare('SELECT id, name, contact, message, status, delivered, created_at FROM leads ORDER BY id DESC LIMIT 200').all();
  res.render('admin/leads', { flash: takeFlash(req), login: req.session.login, leads });
});

router.post('/leads/:id/status', requireAuth, (req, res) => {
  const status = ['new', 'read', 'archived'].includes(req.body.status) ? req.body.status : 'new';
  db.prepare('UPDATE leads SET status = ? WHERE id = ?').run(status, Number(req.params.id));
  res.redirect('/admin/leads');
});

router.post('/leads/:id/delete', requireAuth, (req, res) => {
  db.prepare('DELETE FROM leads WHERE id = ?').run(Number(req.params.id));
  setFlash(req, 'success', 'Заявка удалена.');
  res.redirect('/admin/leads');
});

export default router;
