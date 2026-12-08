// Обновляет контент после добавления новых полей и макетов.
// Заполняет пустые image-поля макетами и создаёт недостающие поля/настройки.
// Запуск: node scripts/update-content.js
import { db } from '../src/db.js';
import { ensureContentSeeded, ensureSettingsSeeded, CONTENT_SCHEMA } from '../src/lib/content.js';

ensureContentSeeded();
ensureSettingsSeeded();

const wantedImages = {
  case_1_image: 'case-app.svg',
  case_2_image: 'case-site.svg',
  case_3_image: 'case-bot.svg',
  case_4_image: 'case-support.svg',
  case_5_image: 'case-warehouse.svg',
  case_6_image: 'case-course.svg',
};

const update = db.prepare("UPDATE content SET value = ? WHERE key = ? AND (value = '' OR value IS NULL)");
db.exec('BEGIN');
try {
  for (const [key, value] of Object.entries(wantedImages)) {
    update.run(value, key);
  }
  db.exec('COMMIT');
} catch (e) {
  db.exec('ROLLBACK');
  throw e;
}

// Проверим, что все поля из схемы присутствуют
const existing = new Set(db.prepare('SELECT key FROM content').all().map((r) => r.key));
const missing = [];
for (const g of CONTENT_SCHEMA) for (const f of g.fields) if (!existing.has(f.key)) missing.push(f.key);

console.log('Контент обновлён. Полей в схеме:', existing.size, '| отсутствующих:', missing.length);
if (missing.length) console.log('Добавлены:', missing.join(', '));
db.close();
