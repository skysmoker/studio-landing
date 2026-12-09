// Одноразовая миграция контента после чистки схемы.
// 1) Удаляет из БД поля, которых больше нет в CONTENT_SCHEMA (иначе админка
//    продолжала бы показывать мёртвое «Изображение на первом экране»).
// 2) Обновляет значение, только если оно всё ещё равно старому дефолту —
//    правки, сделанные человеком в админке, не затираются.
// Запуск: node scripts/migrate-content.js
import { db } from '../src/db.js';
import { CONTENT_SCHEMA } from '../src/lib/content.js';

const schemaKeys = new Set();
for (const group of CONTENT_SCHEMA) for (const f of group.fields) schemaKeys.add(f.key);

// key -> старый дефолт (до чистки схемы)
const retune = [
  { key: 'hero_eyebrow', from: 'Студия разработки · 2024', to: 'Windows · Сайты · Telegram-боты' },
];

const del = db.prepare('DELETE FROM content WHERE key = ?');
const getVal = db.prepare('SELECT value FROM content WHERE key = ?');
const setVal = db.prepare('UPDATE content SET value = ? WHERE key = ?');

const removed = [];
const updated = [];

db.exec('BEGIN');
try {
  for (const row of db.prepare('SELECT key FROM content').all()) {
    if (!schemaKeys.has(row.key)) { del.run(row.key); removed.push(row.key); }
  }

  for (const t of retune) {
    if (!schemaKeys.has(t.key)) continue;
    const row = getVal.get(t.key);
    if (row && row.value === t.from) { setVal.run(t.to, t.key); updated.push(t.key); }
  }
  db.exec('COMMIT');
} catch (e) {
  db.exec('ROLLBACK');
  throw e;
}

console.log('Удалено полей:', removed.length, removed.join(', ') || '—');
console.log('Обновлено значений:', updated.length, updated.join(', ') || '—');
db.close();
