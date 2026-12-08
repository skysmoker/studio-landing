import { db } from '../src/db.js';
import { hashPassword } from '../src/lib/password.js';

const login = process.env.ADMIN_LOGIN || 'admin';
const password = process.env.ADMIN_PASSWORD || '';
if (!password || password.length < 10) {
  console.error('Задайте ADMIN_PASSWORD (не короче 10 символов).');
  process.exit(1);
}
const hash = await hashPassword(password);
const exists = db.prepare('SELECT id FROM admin_user WHERE id = 1').get();
if (exists) {
  db.prepare('UPDATE admin_user SET login = ?, password_hash = ? WHERE id = 1').run(login, hash);
  console.log(`Администратор «${login}» обновлён.`);
} else {
  db.prepare('INSERT INTO admin_user(id, login, password_hash) VALUES(1, ?, ?)').run(login, hash);
  console.log(`Создан администратор «${login}».`);
}
db.close();
