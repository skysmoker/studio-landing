import { db } from '../src/db.js';
import { ensureContentSeeded, ensureSettingsSeeded } from '../src/lib/content.js';
import { hashPassword } from '../src/lib/password.js';

ensureContentSeeded();
ensureSettingsSeeded();

const login = process.env.ADMIN_LOGIN || 'admin';
const password = process.env.ADMIN_PASSWORD || '';
if (!password || password.length < 10) {
  console.error('Задайте ADMIN_PASSWORD (не короче 10 символов) в .env или окружении.');
  process.exit(1);
}

const existing = db.prepare('SELECT id FROM admin_user WHERE id = 1').get();
if (existing) {
  console.log('Администратор уже существует. Сменить пароль: npm run set-admin.');
} else {
  const hash = await hashPassword(password);
  db.prepare('INSERT INTO admin_user(id, login, password_hash) VALUES(1, ?, ?)').run(login, hash);
  console.log(`Создан администратор «${login}».`);
}
db.close();
