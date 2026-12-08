import { db } from '../db.js';

// Краткий rate-limit для публичных действий (вход, форма заявки) — хранится в SQLite переиспользуя login_attempts.
const table = 'login_attempts';
const get = db.prepare(`SELECT count, first_at FROM ${table} WHERE ip = ?`);

export function tooManyAttempts(key, windowMs, max) {
  const row = get.get(key);
  if (!row) return false;
  if (Date.now() - row.first_at > windowMs) {
    db.prepare(`DELETE FROM ${table} WHERE ip = ?`).run(key);
    return false;
  }
  return row.count >= max;
}

export function registerAttempt(key) {
  const row = get.get(key);
  if (row && Date.now() - row.first_at <= 60 * 60 * 1000) {
    db.prepare(`UPDATE ${table} SET count = count + 1 WHERE ip = ?`).run(key);
  } else {
    db.prepare(`INSERT INTO ${table}(ip, count, first_at) VALUES(?, 1, ?) ON CONFLICT(ip) DO UPDATE SET count = 1, first_at = excluded.first_at`).run(key, Date.now());
  }
}

export function clearAttempts(key) {
  db.prepare(`DELETE FROM ${table} WHERE ip = ?`).run(key);
}
