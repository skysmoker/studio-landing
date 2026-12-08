// Генерирует SVG-макеты для кейсов и hero-слайдшоу. Запуск: node scripts/gen-mockups.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '..', 'public', 'img');
fs.mkdirSync(outDir, { recursive: true });

const FONT = "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const MONO = "ui-monospace, 'Cascadia Mono', Consolas, monospace";

function frame({ w = 1200, h = 750, bg1 = '#eef0f7', bg2 = '#dfe3f2', accent = '#3f51c9' }) {
  return `<defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${accent}"/><stop offset="1" stop-color="#6b78e8"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="160%">
      <feDropShadow dx="0" dy="10" stdDeviation="18" flood-color="#0e1014" flood-opacity="0.15"/>
    </filter>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>`;
}

function windowChrome(x, y, w, h, radius = 16) {
  return `<g filter="url(#shadow)">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="#ffffff"/>
    <rect x="${x}" y="${y}" width="${w}" height="38" rx="${radius}" fill="#f4f5f9"/>
    <rect x="${x}" y="${y + 30}" width="${w}" height="8" fill="#f4f5f9"/>
    <line x1="${x}" y1="${y + 38}" x2="${x + w}" y2="${y + 38}" stroke="#e6e8ef"/>
    <circle cx="${x + 22}" cy="${y + 19}" r="5" fill="#d3d6e0"/>
    <circle cx="${x + 40}" cy="${y + 19}" r="5" fill="#d3d6e0"/>
    <circle cx="${x + 58}" cy="${y + 19}" r="5" fill="#d3d6e0"/>
    <rect x="${x + 80}" y="${y + 12}" width="${w * 0.32}" height="14" rx="7" fill="#e9ebf2"/>
  </g>`;
}

// Кейс 1: Windows-приложение (учёт оборудования)
function appMockup() {
  const w = 1200, h = 750;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}">`;
  s += frame({ w, h, bg1: '#e7eaf6', bg2: '#d6dcf3' });
  const x = 90, y = 70, ww = 1020, wh = 610;
  s += windowChrome(x, y, ww, wh);
  // левая панель
  s += `<rect x="${x}" y="${y + 38}" width="230" height="${wh - 38}" fill="#0f1320" rx="0"/>`;
  s += `<rect x="${x}" y="${y + wh - 16}" width="230" height="16" fill="#0f1320"/>`;
  s += `<text x="${x + 24}" y="${y + 86}" fill="#ffffff" font-size="19" font-weight="700">Inventory</text>`;
  const items = ['Оборудование', 'Журнал ремонтов', 'Отчёты', 'Склады', 'Настройки'];
  items.forEach((it, i) => {
    const iy = y + 120 + i * 44;
    if (i === 0) s += `<rect x="${x + 12}" y="${iy - 20}" width="206" height="36" rx="8" fill="url(#accent)"/>`;
    s += `<rect x="${x + 24}" y="${iy - 6}" width="14" height="14" rx="3" fill="${i === 0 ? '#ffffff' : '#5b6274'}"/>`;
    s += `<text x="${x + 48}" y="${iy + 5}" fill="${i === 0 ? '#ffffff' : '#9aa1b3'}" font-size="13.5" font-weight="${i === 0 ? 600 : 400}">${it}</text>`;
  });
  // верхняя панель контента
  const cx = x + 250, cw = ww - 270;
  s += `<text x="${cx}" y="${y + 84}" fill="#16181c" font-size="22" font-weight="700">Учёт оборудования</text>`;
  s += `<rect x="${cx + cw - 150}" y="${y + 62}" width="150" height="34" rx="8" fill="url(#accent)"/>`;
  s += `<text x="${cx + cw - 75}" y="${y + 84}" fill="#fff" font-size="12.5" font-weight="600" text-anchor="middle">+ Добавить</text>`;
  // карточки-статистика
  const cards = [['Всего единиц', '248'], ['На ремонте', '7'], ['Обслужено', '92%']];
  cards.forEach((c, i) => {
    const bx = cx + i * (cw / 3 - 8);
    const bw = cw / 3 - 20;
    s += `<rect x="${bx}" y="${y + 110}" width="${bw}" height="86" rx="12" fill="#f6f7fb" stroke="#e9ebf2"/>`;
    s += `<text x="${bx + 16}" y="${y + 138}" fill="#7a7f90" font-size="12">${c[0]}</text>`;
    s += `<text x="${bx + 16}" y="${y + 172}" fill="#16181c" font-size="26" font-weight="700">${c[1]}</text>`;
  });
  // таблица
  const tx = cx, ty = y + 220, tw = cw;
  s += `<rect x="${tx}" y="${ty}" width="${tw}" height="${wh - 280}" rx="12" fill="#ffffff" stroke="#e9ebf2"/>`;
  const rows = ['Станок ЧПУ-04', 'Компрессор К-12', 'Пресс П-200', 'Станок ЧПУ-07', 'Насос Н-3'];
  const status = [['В работе', '#2f7d5b', '#e7f4ee'], ['Ремонт', '#b4453a', '#fbeceb'], ['В работе', '#2f7d5b', '#e7f4ee'], ['ТО', '#a66a12', '#fbf3e2'], ['В работе', '#2f7d5b', '#e7f4ee']];
  rows.forEach((r, i) => {
    const ry = ty + 56 + i * 58;
    if (i > 0) s += `<line x1="${tx + 20}" y1="${ry - 26}" x2="${tx + tw - 20}" y2="${ry - 26}" stroke="#f0f1f6"/>`;
    s += `<text x="${tx + 24}" y="${ry}" fill="#25272d" font-size="13.5" font-weight="600">${r}</text>`;
    s += `<text x="${tx + tw * 0.42}" y="${ry}" fill="#7a7f90" font-size="12.5">Цех ${1 + (i % 3)}</text>`;
    s += `<rect x="${tx + tw - 150}" y="${ry - 17}" width="94" height="24" rx="12" fill="${status[i][2]}"/>`;
    s += `<text x="${tx + tw - 103}" y="${ry}" fill="${status[i][1]}" font-size="11.5" font-weight="600" text-anchor="middle">${status[i][0]}</text>`;
  });
  s += `</svg>`;
  return s;
}

// Кейс 2: Сайт сети мастерских
function siteMockup() {
  const w = 1200, h = 750;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}">`;
  s += frame({ w, h, bg1: '#e9f0ec', bg2: '#d7e6dc', accent: '#2f7d5b' });
  const x = 100, y = 80, ww = 1000, wh = 600;
  s += windowChrome(x, y, ww, wh);
  // header сайта
  s += `<rect x="${x}" y="${y + 38}" width="${ww}" height="64" fill="#ffffff"/>`;
  s += `<line x1="${x}" y1="${y + 102}" x2="${x + ww}" y2="${y + 102}" stroke="#eef0f3"/>`;
  s += `<circle cx="${x + 40}" cy="${y + 70}" r="11" fill="#2f7d5b"/>`;
  s += `<text x="${x + 60}" y="${y + 75}" fill="#17231d" font-size="17" font-weight="700">МастерПро</text>`;
  ['Услуги', 'Цены', 'Филиалы', 'Контакты'].forEach((m, i) => {
    s += `<text x="${x + 380 + i * 110}" y="${y + 75}" fill="#4b5a51" font-size="13">${m}</text>`;
  });
  s += `<rect x="${x + ww - 150}" y="${y + 56}" width="120" height="30" rx="8" fill="#2f7d5b"/>`;
  s += `<text x="${x + ww - 90}" y="${y + 75}" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">Записаться</text>`;
  // hero
  s += `<rect x="${x + 40}" y="${y + 140}" width="440" height="220" rx="14" fill="url(#accent)"/>`;
  s += `<circle cx="${x + 400}" cy="${y + 200}" r="70" fill="#ffffff" opacity="0.08"/>`;
  s += `<text x="${x + 70}" y="${y + 205}" fill="#ffffff" font-size="26" font-weight="700">Ремонт техники</text>`;
  s += `<text x="${x + 70}" y="${y + 238}" fill="#eafff4" font-size="27" font-weight="700">за 1 день</text>`;
  s += `<text x="${x + 70}" y="${y + 272}" fill="#cdeeda" font-size="13">Диагностика бесплатно · 12 филиалов</text>`;
  s += `<rect x="${x + 70}" y="${y + 296}" width="150" height="36" rx="8" fill="#ffffff"/>`;
  s += `<text x="${x + 145}" y="${y + 319}" fill="#2f7d5b" font-size="13" font-weight="700" text-anchor="middle">Выбрать филиал</text>`;
  // правая карточка-услуги
  const svc = [['Замена экрана', 'от 2 500 ₽'], ['Ремонт ПК', 'от 1 200 ₽'], ['Чистка', 'от 900 ₽']];
  svc.forEach((c, i) => {
    const bx = x + 510, by = y + 140 + i * 76;
    s += `<rect x="${bx}" y="${by}" width="450" height="64" rx="10" fill="#f6f9f7" stroke="#e3ece7"/>`;
    s += `<rect x="${bx + 14}" y="${by + 14}" width="36" height="36" rx="9" fill="#e7f4ee"/>`;
    s += `<text x="${bx + 64}" y="${by + 30}" fill="#17231d" font-size="14" font-weight="600">${c[0]}</text>`;
    s += `<text x="${bx + 64}" y="${by + 48}" fill="#7a857e" font-size="12">${c[1]}</text>`;
  });
  // нижние карточки
  for (let i = 0; i < 3; i++) {
    const bx = x + 40 + i * 313, by = y + 390;
    s += `<rect x="${bx}" y="${by}" width="290" height="160" rx="12" fill="#ffffff" stroke="#e8eee9"/>`;
    s += `<rect x="${bx}" y="${by}" width="290" height="90" rx="12" fill="#eef4f0"/>`;
    s += `<rect x="${bx + 20}" y="${by + 110}" width="160" height="12" rx="6" fill="#d5ded8"/>`;
    s += `<rect x="${bx + 20}" y="${by + 132}" width="230" height="9" rx="4" fill="#e8eee9"/>`;
  }
  s += `</svg>`;
  return s;
}

// Кейс 3: Telegram-бот
function botMockup() {
  const w = 1200, h = 750;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}">`;
  s += frame({ w, h, bg1: '#e6ecfb', bg2: '#cdd8f5', accent: '#3f51c9' });
  // телефон
  const pw = 380, ph = 620, px = (w - pw) / 2, py = 65;
  s += `<g filter="url(#shadow)"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="34" fill="#0f1320"/></g>`;
  s += `<rect x="${px + 10}" y="${py + 10}" width="${pw - 20}" height="${ph - 20}" rx="26" fill="#eef1f7"/>`;
  // шапка чата
  s += `<rect x="${px + 10}" y="${py + 10}" width="${pw - 20}" height="62" rx="26" fill="#3f51c9"/>`;
  s += `<rect x="${px + 10}" y="${py + 50}" width="${pw - 20}" height="22" fill="#3f51c9"/>`;
  s += `<circle cx="${px + 44}" cy="${py + 41}" r="17" fill="#ffffff" opacity="0.2"/>`;
  s += `<text x="${px + 44}" y="${py + 46}" fill="#fff" font-size="15" text-anchor="middle">✈</text>`;
  s += `<text x="${px + 72}" y="${py + 38}" fill="#fff" font-size="14" font-weight="700">Заказ доставки</text>`;
  s += `<text x="${px + 72}" y="${py + 55}" fill="#c7cffa" font-size="11">онлайн</text>`;
  // сообщения
  const bubbles = [
    ['bot', 'Привет! Соберём заказ за пару минут.'],
    ['bot', 'Что доставить?'],
    ['user', 'Кофе в зёрнах, 1 кг'],
    ['bot', 'Готово. Время доставки:'],
  ];
  let by = py + 92;
  bubbles.forEach(([who, text]) => {
    const isUser = who === 'user';
    const tw = Math.min(pw - 90, text.length * 7.2 + 34);
    const bx = isUser ? px + pw - 24 - tw : px + 24;
    s += `<rect x="${bx}" y="${by}" width="${tw}" height="40" rx="12" fill="${isUser ? '#3f51c9' : '#ffffff'}"/>`;
    s += `<text x="${bx + 14}" y="${by + 25}" fill="${isUser ? '#ffffff' : '#25272d'}" font-size="12.5">${text}</text>`;
    by += 52;
  });
  // кнопки выбора времени
  ['09:00–11:00', '11:00–13:00'].forEach((t, i) => {
    s += `<rect x="${px + 24}" y="${by}" width="${pw - 48}" height="40" rx="10" fill="#ffffff" stroke="#c9d2f7" stroke-width="1.4"/>`;
    s += `<text x="${px + pw / 2}" y="${by + 25}" fill="#3f51c9" font-size="12.5" font-weight="600" text-anchor="middle">${t}</text>`;
    by += 48;
  });
  // поле ввода
  s += `<rect x="${px + 24}" y="${py + ph - 62}" width="${pw - 78}" height="40" rx="20" fill="#ffffff"/>`;
  s += `<text x="${px + 40}" y="${py + ph - 37}" fill="#a0a5b4" font-size="12">Сообщение…</text>`;
  s += `<circle cx="${px + pw - 44}" cy="${py + ph - 42}" r="20" fill="#3f51c9"/>`;
  s += `<path d="M${px + pw - 51} ${py + ph - 42} l14 -5 -9 12 -2 -5z" fill="#fff"/>`;
  // боковые пометки
  s += `<rect x="70" y="250" width="150" height="80" rx="12" fill="#ffffff" opacity="0.92" filter="url(#shadow)"/>`;
  s += `<text x="90" y="282" fill="#3f51c9" font-size="20" font-weight="700">1 248</text>`;
  s += `<text x="90" y="304" fill="#7a7f90" font-size="12">заказов / мес.</text>`;
  s += `<rect x="${w - 220}" y="380" width="160" height="80" rx="12" fill="#ffffff" opacity="0.92" filter="url(#shadow)"/>`;
  s += `<text x="${w - 200}" y="412" fill="#2f7d5b" font-size="20" font-weight="700">0</text>`;
  s += `<text x="${w - 200}" y="434" fill="#7a7f90" font-size="12">потерянных заявок</text>`;
  s += `</svg>`;
  return s;
}

// Hero-слайды: 3 обобщённых макета
function heroSlide(kind) {
  const w = 900, h = 640;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}">`;
  s += frame({ w, h, bg1: '#eef0f9', bg2: '#dde2f4' });
  const x = 60, y = 60, ww = 780, wh = 520;
  s += windowChrome(x, y, ww, wh, 18);
  if (kind === 'web') {
    s += `<rect x="${x}" y="${y + 38}" width="${ww}" height="52" fill="#fff"/>`;
    s += `<circle cx="${x + 36}" cy="${y + 64}" r="9" fill="#3f51c9"/>`;
    s += `<rect x="${x + 54}" y="${y + 58}" width="80" height="12" rx="6" fill="#d5d9e6"/>`;
    ['', '', '', ''].forEach((_, i) => s += `<rect x="${x + 380 + i * 70}" y="${y + 60}" width="48" height="10" rx="5" fill="#e6e8f0"/>`);
    s += `<rect x="${x + 40}" y="${y + 120}" width="${ww - 80}" height="220" rx="14" fill="url(#accent)"/>`;
    s += `<text x="${x + 76}" y="${y + 196}" fill="#fff" font-size="30" font-weight="700">Современный сайт</text>`;
    s += `<text x="${x + 76}" y="${y + 230}" fill="#cfd6fb" font-size="30" font-weight="700">с быстрой загрузкой</text>`;
    s += `<rect x="${x + 76}" y="${y + 258}" width="160" height="38" rx="9" fill="#fff"/>`;
    s += `<text x="${x + 156}" y="${y + 282}" fill="#3f51c9" font-size="13" font-weight="700" text-anchor="middle">Подробнее</text>`;
    for (let i = 0; i < 3; i++) {
      const bx = x + 40 + i * 246;
      s += `<rect x="${bx}" y="${y + 366}" width="226" height="120" rx="12" fill="#f6f7fb" stroke="#e9ebf2"/>`;
      s += `<rect x="${bx + 18}" y="${y + 388}" width="40" height="40" rx="10" fill="#e6e9fb"/>`;
      s += `<rect x="${bx + 18}" y="${y + 444}" width="150" height="10" rx="5" fill="#d9dce8"/>`;
      s += `<rect x="${bx + 18}" y="${y + 462}" width="110" height="9" rx="4" fill="#e9ebf2"/>`;
    }
  } else if (kind === 'app') {
    s += `<rect x="${x}" y="${y + 38}" width="180" height="${wh - 38}" fill="#0f1320"/>`;
    s += `<rect x="${x}" y="${y + 58}" width="180" height="${wh - 58}" fill="#0f1320"/>`;
    s += `<text x="${x + 20}" y="${y + 80}" fill="#fff" font-size="15" font-weight="700">Desktop App</text>`;
    for (let i = 0; i < 5; i++) {
      const iy = y + 112 + i * 40;
      if (i === 0) s += `<rect x="${x + 10}" y="${iy - 16}" width="160" height="30" rx="7" fill="url(#accent)"/>`;
      s += `<rect x="${x + 20}" y="${iy - 5}" width="12" height="12" rx="3" fill="${i === 0 ? '#fff' : '#5b6274'}"/>`;
      s += `<rect x="${x + 40}" y="${iy - 3}" width="${70 + (i * 11) % 50}" height="9" rx="4" fill="${i === 0 ? '#dfe3fb' : '#373d4d'}"/>`;
    }
    s += `<text x="${x + 210}" y="${y + 86}" fill="#16181c" font-size="19" font-weight="700">Рабочая область</text>`;
    for (let i = 0; i < 3; i++) {
      const bx = x + 210 + i * 190;
      s += `<rect x="${bx}" y="${y + 108}" width="172" height="76" rx="10" fill="#f6f7fb" stroke="#e9ebf2"/>`;
      s += `<rect x="${bx + 14}" y="${y + 128}" width="60" height="9" rx="4" fill="#d9dce8"/>`;
      s += `<rect x="${bx + 14}" y="${y + 150}" width="90" height="16" rx="4" fill="#3f51c9" opacity="0.8"/>`;
    }
    s += `<rect x="${x + 210}" y="${y + 206}" width="${ww - 250}" height="${wh - 244}" rx="10" fill="#fff" stroke="#e9ebf2"/>`;
    for (let i = 0; i < 6; i++) {
      const ry = y + 244 + i * 40;
      s += `<line x1="${x + 230}" y1="${ry - 14}" x2="${x + ww - 60}" y2="${ry - 14}" stroke="#f0f1f6"/>`;
      s += `<circle cx="${x + 246}" cy="${ry}" r="8" fill="#e6e9fb"/>`;
      s += `<rect x="${x + 266}" y="${ry - 6}" width="${180 + (i * 37) % 120}" height="10" rx="5" fill="#e9ebf2"/>`;
      s += `<rect x="${x + ww - 170}" y="${ry - 10}" width="80" height="20" rx="10" fill="#eaf6f0"/>`;
    }
  } else {
    // bot
    s += `<rect x="${x + 40}" y="${y + 80}" width="320" height="${wh - 140}" rx="20" fill="#3f51c9"/>`;
    s += `<circle cx="${x + 200}" cy="${y + 180}" r="340" fill="#fff" opacity="0.05"/>`;
    s += `<text x="${x + 76}" y="${y + 210}" fill="#fff" font-size="26" font-weight="700">Бот, который</text>`;
    s += `<text x="${x + 76}" y="${y + 246}" fill="#dfe3fb" font-size="26" font-weight="700">не теряет заявки</text>`;
    for (let i = 0; i < 3; i++) {
      s += `<rect x="${x + 76}" y="${y + 290 + i * 46}" width="${200 - i * 20}" height="30" rx="9" fill="#ffffff" opacity="${0.9 - i * 0.15}"/>`;
    }
    const cx = x + 430, cw = ww - 470;
    for (let i = 0; i < 5; i++) {
      const isUser = i % 2 === 1;
      const by = y + 100 + i * 74;
      const bw = isUser ? cw - 120 : cw - 60;
      const bx = isUser ? cx + cw - bw : cx;
      s += `<rect x="${bx}" y="${by}" width="${bw}" height="52" rx="12" fill="${isUser ? '#3f51c9' : '#f4f5fa'}"/>`;
      s += `<rect x="${bx + 16}" y="${by + 18}" width="${bw * 0.6}" height="8" rx="4" fill="${isUser ? '#dfe3fb' : '#d9dce8'}"/>`;
      s += `<rect x="${bx + 16}" y="${by + 32}" width="${bw * 0.35}" height="7" rx="3" fill="${isUser ? '#c7cffa' : '#e6e8f0'}"/>`;
    }
  }
  s += `</svg>`;
  return s;
}

// Кейс 4: Панель оператора поддержки (веб-сервис)
function supportMockup() {
  const w = 1200, h = 750;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}">`;
  s += frame({ w, h, bg1: '#ece9f6', bg2: '#ded8f0', accent: '#6a4fbf' });
  const x = 90, y = 70, ww = 1020, wh = 610;
  s += windowChrome(x, y, ww, wh);
  const nav = 200;
  s += `<rect x="${x}" y="${y + 38}" width="${nav}" height="${wh - 38}" fill="#211a3a"/>`;
  s += `<rect x="${x}" y="${y + wh - 16}" width="${nav}" height="16" fill="#211a3a"/>`;
  s += `<text x="${x + 24}" y="${y + 86}" fill="#fff" font-size="18" font-weight="700">Support</text>`;
  ['Очередь', 'Мои тикеты', 'Статистика', 'Шаблоны'].forEach((t, i) => {
    const iy = y + 120 + i * 42;
    if (i === 0) s += `<rect x="${x + 12}" y="${iy - 18}" width="176" height="32" rx="8" fill="url(#accent)"/>`;
    s += `<text x="${x + 26}" y="${iy + 4}" fill="${i === 0 ? '#fff' : '#9d94c0'}" font-size="13" font-weight="${i === 0 ? 600 : 400}">${t}</text>`;
  });
  const cx = x + nav + 24, cw = ww - nav - 48;
  s += `<text x="${cx}" y="${y + 86}" fill="#16181c" font-size="20" font-weight="700">Очередь обращений</text>`;
  const cols = ['Тема', 'Источник', 'Оператор', 'SLA'];
  cols.forEach((c, i) => s += `<text x="${cx + i * (cw / 4)}" y="${y + 120}" fill="#8a8f9c" font-size="11.5" font-weight="600">${c.toUpperCase()}</text>`);
  const rows = [
    ['Не проходит оплата', 'Telegram', 'Анна', '#e7f4ee', 'В норме'],
    ['Ссылка на заказ битая', 'Сайт', 'Илья', '#fbf3e2', '12 мин'],
    ['Где мой заказ?', 'Telegram', '—', '#fbeceb', 'Просрочено'],
    ['Как поменять данные', 'Сайт', 'Анна', '#e7f4ee', 'В норме'],
    ['Возврат средств', 'Форма', 'Илья', '#e7f4ee', 'В норме'],
    ['Не пришёл код', 'Telegram', '—', '#fbf3e2', '5 мин'],
  ];
  const sColor = { '#e7f4ee': '#2f7d5b', '#fbf3e2': '#a66a12', '#fbeceb': '#b4453a' };
  rows.forEach((r, i) => {
    const ry = y + 152 + i * 66;
    s += `<rect x="${cx - 12}" y="${ry - 24}" width="${cw}" height="56" rx="10" fill="${i === 2 ? '#f7f2fe' : '#fff'}" stroke="#eee9f8"/>`;
    s += `<rect x="${cx}" y="${ry - 12}" width="18" height="18" rx="5" fill="#efe9fb" stroke="#d9cff3"/>`;
    s += `<text x="${cx + 30}" y="${ry + 2}" fill="#25272d" font-size="13" font-weight="600">${r[0]}</text>`;
    s += `<text x="${cx + cw / 4}" y="${ry + 2}" fill="#7a7f8c" font-size="12">${r[1]}</text>`;
    s += `<text x="${cx + cw / 2}" y="${ry + 2}" fill="#7a7f8c" font-size="12">${r[2]}</text>`;
    s += `<rect x="${cx + cw * 0.75 - 8}" y="${ry - 14}" width="86" height="26" rx="13" fill="${r[3]}"/>`;
    s += `<text x="${cx + cw * 0.75 + 35}" y="${ry + 3}" fill="${sColor[r[3]]}" font-size="11.5" font-weight="600" text-anchor="middle">${r[4]}</text>`;
  });
  s += `</svg>`;
  return s;
}

// Кейс 5: Складской учёт (Windows) — вариант дашборда
function warehouseMockup() {
  const w = 1200, h = 750;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}">`;
  s += frame({ w, h, bg1: '#e7f0f2', bg2: '#d3e6ea', accent: '#0f8a9c' });
  const x = 110, y = 80, ww = 980, wh = 590;
  s += windowChrome(x, y, ww, wh);
  s += `<text x="${x + 32}" y="${y + 84}" fill="#132326" font-size="21" font-weight="700">Приёмка и отгрузка</text>`;
  s += `<rect x="${x + ww - 190}" y="${y + 60}" width="160" height="36" rx="8" fill="url(#accent)"/>`;
  s += `<text x="${x + ww - 110}" y="${y + 83}" fill="#fff" font-size="13" font-weight="600" text-anchor="middle">Сканировать</text>`;
  // карточки
  const cards = [['На складе', '1 842', '#e6f5f7', '#0f8a9c'], ['К отгрузке', '126', '#fbf3e2', '#a66a12'], ['Принято сегодня', '57', '#e7f4ee', '#2f7d5b']];
  cards.forEach((c, i) => {
    const bx = x + 32 + i * ((ww - 64) / 3);
    const bw = (ww - 64) / 3 - 16;
    s += `<rect x="${bx}" y="${y + 110}" width="${bw}" height="100" rx="12" fill="${c[2]}"/>`;
    s += `<text x="${bx + 18}" y="${y + 140}" fill="#5f7276" font-size="12">${c[0]}</text>`;
    s += `<text x="${bx + 18}" y="${y + 182}" fill="${c[3]}" font-size="30" font-weight="700">${c[1]}</text>`;
  });
  // таблица со штрихкодами
  s += `<rect x="${x + 32}" y="${y + 234}" width="${ww - 64}" height="${wh - 270}" rx="12" fill="#fff" stroke="#e3edef"/>`;
  const rows = ['ШК-10042', 'ШК-10043', 'ШК-10047', 'ШК-10051', 'ШК-10058'];
  rows.forEach((r, i) => {
    const ry = y + 278 + i * 56;
    s += `<line x1="${x + 52}" y1="${ry + 30}" x2="${x + ww - 52}" y2="${ry + 30}" stroke="#eef3f4"/>`;
    // штрихкод
    for (let b = 0; b < 12; b++) {
      s += `<rect x="${x + 56 + b * 4}" y="${ry - 8}" width="${b % 3 === 0 ? 2.4 : 1.4}" height="22" fill="#132326"/>`;
    }
    s += `<text x="${x + 120}" y="${ry + 8}" fill="#25272d" font-size="13.5" font-weight="600">${r}</text>`;
    s += `<text x="${x + 300}" y="${ry + 8}" fill="#7a8a8d" font-size="12.5">Коробка ${i + 1}</text>`;
    s += `<text x="${x + 470}" y="${ry + 8}" fill="#7a8a8d" font-size="12.5">Стеллаж ${String.fromCharCode(65 + i)}-${i + 2}</text>`;
    s += `<rect x="${x + ww - 160}" y="${ry - 10}" width="92" height="24" rx="12" fill="#e6f5f7"/>`;
    s += `<text x="${x + ww - 114}" y="${ry + 6}" fill="#0f8a9c" font-size="11.5" font-weight="600" text-anchor="middle">${i % 2 ? 'Отгрузить' : 'Принято'}</text>`;
  });
  s += `</svg>`;
  return s;
}

// Кейс 6: Лендинг онлайн-курса
function courseMockup() {
  const w = 1200, h = 750;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}">`;
  s += frame({ w, h, bg1: '#fbeee6', bg2: '#f4ddd0', accent: '#d9642e' });
  const x = 110, y = 80, ww = 980, wh = 590;
  s += windowChrome(x, y, ww, wh);
  // hero лендинга
  s += `<rect x="${x}" y="${y + 38}" width="${ww}" height="${wh - 38}" fill="#fffdfb"/>`;
  s += `<text x="${x + 48}" y="${y + 104}" fill="#6b4433" font-size="12" font-weight="700" letter-spacing="1">ПРАКТИЧЕСКИЙ КУРС</text>`;
  s += `<text x="${x + 48}" y="${y + 152}" fill="#2a1a12" font-size="34" font-weight="800">Telegram-боты</text>`;
  s += `<text x="${x + 48}" y="${y + 196}" fill="#2a1a12" font-size="34" font-weight="800">с нуля за 6 недель</text>`;
  s += `<text x="${x + 48}" y="${y + 236}" fill="#7a5c4c" font-size="14">Без бэкграунда в программировании · 24 урока · поддержка куратора</text>`;
  s += `<rect x="${x + 48}" y="${y + 268}" width="190" height="46" rx="10" fill="url(#accent)"/>`;
  s += `<text x="${x + 143}" y="${y + 296}" fill="#fff" font-size="15" font-weight="700" text-anchor="middle">Записаться</text>`;
  s += `<text x="${x + 258}" y="${y + 296}" fill="#7a5c4c" font-size="12.5">Осталось 8 мест</text>`;
  // рейтинг
  s += `<text x="${x + 48}" y="${y + 350}" fill="#e0a021" font-size="15">★★★★★</text>`;
  s += `<text x="${x + 128}" y="${y + 350}" fill="#7a5c4c" font-size="12.5">4,9 · 380 отзывов</text>`;
  // карточка оплаты/программы
  s += `<rect x="${x + ww - 360}" y="${y + 96}" width="312" height="330" rx="14" fill="#fff4ec" stroke="#f0d7c7"/>`;
  s += `<text x="${x + ww - 336}" y="${y + 138}" fill="#2a1a12" font-size="15" font-weight="700">Программа</text>`;
  ['Введение в Bot API', 'Команды и сценарии', 'Оплата и корзина', 'Запуск на сервере'].forEach((t, i) => {
    const ty = y + 176 + i * 44;
    s += `<circle cx="${x + ww - 330}" cy="${ty - 5}" r="8" fill="#d9642e"/>`;
    s += `<text x="${x + ww - 330}" y="${ty}" fill="#fff" font-size="10" text-anchor="middle">${i + 1}</text>`;
    s += `<text x="${x + ww - 312}" y="${ty}" fill="#4a3025" font-size="13">${t}</text>`;
  });
  s += `<rect x="${x + ww - 336}" y="${y + 362}" width="264" height="40" rx="8" fill="#2a1a12"/>`;
  s += `<text x="${x + ww - 204}" y="${y + 388}" fill="#fff" font-size="13" font-weight="600" text-anchor="middle">Смотреть программу</text>`;
  // нижние отзывы-карточки
  for (let i = 0; i < 3; i++) {
    const bx = x + 48 + i * 300, by = y + 408;
    s += `<rect x="${bx}" y="${by}" width="284" height="130" rx="12" fill="#fff" stroke="#f0e3d9"/>`;
    s += `<text x="${bx + 16}" y="${by + 32}" fill="#e0a021" font-size="12">★★★★★</text>`;
    s += `<rect x="${bx + 16}" y="${by + 48}" width="230" height="8" rx="4" fill="#efe5dd"/>`;
    s += `<rect x="${bx + 16}" y="${by + 64}" width="200" height="8" rx="4" fill="#efe5dd"/>`;
    s += `<circle cx="${bx + 26}" cy="${by + 102}" r="12" fill="#f4ddd0"/>`;
    s += `<rect x="${bx + 46}" y="${by + 96}" width="90" height="8" rx="4" fill="#e9d7cb"/>`;
  }
  s += `</svg>`;
  return s;
}

const files = {
  'case-app.svg': appMockup(),
  'case-site.svg': siteMockup(),
  'case-bot.svg': botMockup(),
  'case-support.svg': supportMockup(),
  'case-warehouse.svg': warehouseMockup(),
  'case-course.svg': courseMockup(),
  'hero-web.svg': heroSlide('web'),
  'hero-app.svg': heroSlide('app'),
  'hero-bot.svg': heroSlide('bot'),
};
for (const [name, svg] of Object.entries(files)) {
  fs.writeFileSync(path.join(outDir, name), svg);
  console.log('wrote', name, (svg.length / 1024).toFixed(1) + ' KB');
}
