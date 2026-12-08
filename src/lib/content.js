import { db } from '../db.js';

// Единственный источник правды о редактируемых полях.
// Порядок и разметка блоков фиксированы в шаблонах; админка меняет только значения.
export const CONTENT_SCHEMA = [
  {
    section: 'Бренд и шапка',
    fields: [
      { key: 'brand_name', type: 'text', label: 'Название студии (заглушка)', value: 'ПРОТОТИП' },
      { key: 'brand_tag', type: 'text', label: 'Подпись рядом с названием', value: 'студия разработки' },
      { key: 'nav_services', type: 'text', label: 'Пункт меню — услуги', value: 'Услуги' },
      { key: 'nav_work', type: 'text', label: 'Пункт меню — портфолио', value: 'Кейсы' },
      { key: 'nav_process', type: 'text', label: 'Пункт меню — процесс', value: 'Процесс' },
      { key: 'nav_about', type: 'text', label: 'Пункт меню — о студии', value: 'О студии' },
      { key: 'nav_contacts', type: 'text', label: 'Пункт меню — контакты', value: 'Контакты' },
      { key: 'nav_cta', type: 'text', label: 'Кнопка в шапке', value: 'Обсудить задачу' },
    ],
  },
  {
    section: 'Первый экран (hero)',
    fields: [
      { key: 'hero_eyebrow', type: 'text', label: 'Надзаголовок', value: 'Студия разработки · 2024' },
      { key: 'hero_title', type: 'text', label: 'Заголовок H1', value: 'Делаем Windows-приложения, сайты и Telegram-боты' },
      { key: 'hero_subtitle', type: 'textarea', label: 'Подзаголовок', value: 'Небольшая студия из четырёх человек. Берём проекты, которые можно довести до работающего продукта, а не до макета на презентации.' },
      { key: 'hero_cta_primary', type: 'text', label: 'Главная кнопка', value: 'Оставить заявку' },
      { key: 'hero_cta_secondary', type: 'text', label: 'Вторая кнопка', value: 'Смотреть кейсы' },
      { key: 'hero_stat_1_value', type: 'text', label: 'Показатель 1 — значение', value: '36' },
      { key: 'hero_stat_1_label', type: 'text', label: 'Показатель 1 — подпись', value: 'завершённых проектов' },
      { key: 'hero_stat_2_value', type: 'text', label: 'Показатель 2 — значение', value: '7 лет' },
      { key: 'hero_stat_2_label', type: 'text', label: 'Показатель 2 — подпись', value: 'в промышленной разработке' },
      { key: 'hero_stat_3_value', type: 'text', label: 'Показатель 3 — значение', value: '4–6 нед.' },
      { key: 'hero_stat_3_label', type: 'text', label: 'Показатель 3 — подпись', value: 'типичный срок MVP' },
      { key: 'hero_image', type: 'image', label: 'Изображение на первом экране (необязательно)', value: '' },
      { key: 'hero_slide_1_title', type: 'text', label: 'Слайд 1 — подпись', value: 'Сайты, которые грузятся быстрее, чем открывается почта' },
      { key: 'hero_slide_2_title', type: 'text', label: 'Слайд 2 — подпись', value: 'Windows-приложения для рабочих процессов' },
      { key: 'hero_slide_3_title', type: 'text', label: 'Слайд 3 — подпись', value: 'Telegram-боты, которые не теряют заявки' },
    ],
  },
  {
    section: 'Услуги',
    fields: [
      { key: 'services_title', type: 'text', label: 'Заголовок блока', value: 'Три направления, одно качество инженерии' },
      { key: 'services_subtitle', type: 'textarea', label: 'Подзаголовок блока', value: 'Работаем на понятном стеке: то, что надёжно поддерживать без нас и через два года.' },
      { key: 'service_1_title', type: 'text', label: 'Услуга 1 — название', value: 'Windows-приложения' },
      { key: 'service_1_text', type: 'textarea', label: 'Услуга 1 — описание', value: 'Десктопные программы для Windows: автоматизация рабочих процессов, интеграция с базами, трей-утилиты, установщики с цифровой подписью.' },
      { key: 'service_1_tags', type: 'text', label: 'Услуга 1 — технологии (через запятую)', value: 'C#, .NET, WPF, SQLite' },
      { key: 'service_2_title', type: 'text', label: 'Услуга 2 — название', value: 'Сайты и веб-сервисы' },
      { key: 'service_2_text', type: 'textarea', label: 'Услуга 2 — описание', value: 'Лендинги, корпоративные сайты и небольшие веб-приложения с админкой. Быстрая загрузка, аккуратная вёрстка, работающая форма заявок.' },
      { key: 'service_2_tags', type: 'text', label: 'Услуга 2 — технологии (через запятую)', value: 'Node.js, SQLite, Nginx' },
      { key: 'service_3_title', type: 'text', label: 'Услуга 3 — название', value: 'Telegram-боты' },
      { key: 'service_3_text', type: 'textarea', label: 'Услуга 3 — описание', value: 'Боты для продаж, поддержки и внутренних задач: приём заявок, меню, оплата, уведомления в чат команды, панель управления.' },
      { key: 'service_3_tags', type: 'text', label: 'Услуга 3 — технологии (через запятую)', value: 'Python, aiogram, PostgreSQL' },
    ],
  },
  {
    section: 'Кейсы',
    fields: [
      { key: 'work_title', type: 'text', label: 'Заголовок блока', value: 'Кейсы' },
      { key: 'work_subtitle', type: 'textarea', label: 'Подзаголовок блока', value: 'Несколько проектов, о которых можно рассказать без оговорок.' },
      { key: 'case_1_title', type: 'text', label: 'Кейс 1 — название', value: 'Учёт оборудования на предприятии' },
      { key: 'case_1_kind', type: 'text', label: 'Кейс 1 — тип', value: 'Windows-приложение' },
      { key: 'case_1_text', type: 'textarea', label: 'Кейс 1 — описание', value: 'Настольная программа для учёта и обслуживания станков: журнал ремонтов, фотофиксация, выгрузка отчётов в Excel.' },
      { key: 'case_1_result', type: 'text', label: 'Кейс 1 — результат', value: 'Сократили подготовку отчёта с 3 часов до 10 минут' },
      { key: 'case_1_image', type: 'image', label: 'Кейс 1 — изображение', value: 'case-app.svg' },
      { key: 'case_2_title', type: 'text', label: 'Кейс 2 — название', value: 'Сайт сети мастерских' },
      { key: 'case_2_kind', type: 'text', label: 'Кейс 2 — тип', value: 'Сайт' },
      { key: 'case_2_text', type: 'textarea', label: 'Кейс 2 — описание', value: 'Корпоративный сайт с каталогом услуг, картой филиалов и формой записи, которая приходит администратору в Telegram.' },
      { key: 'case_2_result', type: 'text', label: 'Кейс 2 — результат', value: 'Загрузка первой страницы — менее 1 секунды' },
      { key: 'case_2_image', type: 'image', label: 'Кейс 2 — изображение', value: 'case-site.svg' },
      { key: 'case_3_title', type: 'text', label: 'Кейс 3 — название', value: 'Бот приёма заказов для доставки' },
      { key: 'case_3_kind', type: 'text', label: 'Кейс 3 — тип', value: 'Telegram-бот' },
      { key: 'case_3_text', type: 'textarea', label: 'Кейс 3 — описание', value: 'Бот с корзиной, выбором времени доставки и оплатой. Заказы дублируются в рабочий чат и в Google-таблицу.' },
      { key: 'case_3_result', type: 'text', label: 'Кейс 3 — результат', value: 'Обработка заказа без участия оператора' },
      { key: 'case_3_image', type: 'image', label: 'Кейс 3 — изображение', value: 'case-bot.svg' },
      { key: 'case_4_title', type: 'text', label: 'Кейс 4 — название', value: 'Панель оператора для поддержки' },
      { key: 'case_4_kind', type: 'text', label: 'Кейс 4 — тип', value: 'Веб-сервис' },
      { key: 'case_4_text', type: 'textarea', label: 'Кейс 4 — описание', value: 'Очередь обращений из чатов и форм в одном окне: статусы, шаблоны ответов, назначение на оператора и статистика по времени реакции.' },
      { key: 'case_4_result', type: 'text', label: 'Кейс 4 — результат', value: 'Время первого ответа сократилось вдвое' },
      { key: 'case_4_image', type: 'image', label: 'Кейс 4 — изображение', value: 'case-support.svg' },
      { key: 'case_5_title', type: 'text', label: 'Кейс 5 — название', value: 'Автоматизация складского учёта' },
      { key: 'case_5_kind', type: 'text', label: 'Кейс 5 — тип', value: 'Windows-приложение' },
      { key: 'case_5_text', type: 'textarea', label: 'Кейс 5 — описание', value: 'Настольная программа для приёмки и отгрузки со сканером штрихкодов, печатью этикеток и синхронизацией остатков с 1С.' },
      { key: 'case_5_result', type: 'text', label: 'Кейс 5 — результат', value: 'Инвентаризация быстрее в 4 раза' },
      { key: 'case_5_image', type: 'image', label: 'Кейс 5 — изображение', value: 'case-warehouse.svg' },
      { key: 'case_6_title', type: 'text', label: 'Кейс 6 — название', value: 'Лендинг для онлайн-курса' },
      { key: 'case_6_kind', type: 'text', label: 'Кейс 6 — тип', value: 'Сайт' },
      { key: 'case_6_text', type: 'textarea', label: 'Кейс 6 — описание', value: 'Одностраничник с программой курса, отзывами и оплатой. Заявки приходят в Telegram, данные об оплате — в личный кабинет.' },
      { key: 'case_6_result', type: 'text', label: 'Кейс 6 — результат', value: 'Конверсия формы — 9,4%' },
      { key: 'case_6_image', type: 'image', label: 'Кейс 6 — изображение', value: 'case-course.svg' },
    ],
  },
  {
    section: 'Процесс работы',
    fields: [
      { key: 'process_title', type: 'text', label: 'Заголовок блока', value: 'Как мы работаем' },
      { key: 'process_subtitle', type: 'textarea', label: 'Подзаголовок блока', value: 'Прозрачные этапы и фиксированные сроки согласования.' },
      { key: 'step_1_title', type: 'text', label: 'Шаг 1 — название', value: 'Знакомство и оценка' },
      { key: 'step_1_text', type: 'textarea', label: 'Шаг 1 — описание', value: 'Обсуждаем задачу, задаём вопросы, уточняем ограничения. На выходе — краткое резюме и вилка сроков.' },
      { key: 'step_2_title', type: 'text', label: 'Шаг 2 — название', value: 'Прототип и смета' },
      { key: 'step_2_text', type: 'textarea', label: 'Шаг 2 — описание', value: 'Показываем схему интерфейса и решение по архитектуре. Согласовываем объём, стоимость и план работ.' },
      { key: 'step_3_title', type: 'text', label: 'Шаг 3 — название', value: 'Разработка' },
      { key: 'step_3_text', type: 'textarea', label: 'Шаг 3 — описание', value: 'Работаем спринтами по две недели, демонстрируем результат в конце каждого спринта.' },
      { key: 'step_4_title', type: 'text', label: 'Шаг 4 — название', value: 'Запуск и передача' },
      { key: 'step_4_text', type: 'textarea', label: 'Шаг 4 — описание', value: 'Разворачиваем на сервере, проводим проверку, передаём исходники и инструкции по поддержке.' },
    ],
  },
  {
    section: 'О студии',
    fields: [
      { key: 'about_title', type: 'text', label: 'Заголовок блока', value: 'Небольшая команда с длинным горизонтом' },
      { key: 'about_text_1', type: 'textarea', label: 'Текст, абзац 1', value: 'Мы не берём больше трёх проектов одновременно. Это позволяет держать связь с заказчиком лично и не терять контекст между созвонами.' },
      { key: 'about_text_2', type: 'textarea', label: 'Текст, абзац 2', value: 'Любим задачи, где нужно понять процесс и упростить его. После сдачи остаёмся на связи и помогаем с поддержкой.' },
      { key: 'about_image', type: 'image', label: 'Фото команды', value: '' },
      { key: 'about_point_1', type: 'text', label: 'Принцип 1', value: 'Фиксируем объём работ до старта' },
      { key: 'about_point_2', type: 'text', label: 'Принцип 2', value: 'Показываем промежуточный результат' },
      { key: 'about_point_3', type: 'text', label: 'Принцип 3', value: 'Передаём исходники и документацию' },
    ],
  },
  {
    section: 'Отзывы',
    fields: [
      { key: 'reviews_title', type: 'text', label: 'Заголовок блока', value: 'Отзывы' },
      { key: 'review_1_text', type: 'textarea', label: 'Отзыв 1 — текст', value: 'Программа заменила нам три таблицы в Excel и убрала ручную сверку. Разработчики сами предложили автоматизировать пару шагов, о которых мы не думали.' },
      { key: 'review_1_author', type: 'text', label: 'Отзыв 1 — автор', value: 'Сергей К.' },
      { key: 'review_1_role', type: 'text', label: 'Отзыв 1 — должность/компания', value: 'начальник службы эксплуатации' },
      { key: 'review_2_text', type: 'textarea', label: 'Отзыв 2 — текст', value: 'Сайт сделали в срок, в течение месяца доправили мелочи без лишних переписок. Форма заявок работает исправно — это то, что чаще всего ломается.' },
      { key: 'review_2_author', type: 'text', label: 'Отзыв 2 — автор', value: 'Анна М.' },
      { key: 'review_2_role', type: 'text', label: 'Отзыв 2 — должность/компания', value: 'руководитель сети мастерских' },
      { key: 'review_3_text', type: 'textarea', label: 'Отзыв 3 — текст', value: 'Бот принял заказы с первого дня. Отдельно понравилось, что заказчик получил инструкцию, как самому менять тексты и кнопки.' },
      { key: 'review_3_author', type: 'text', label: 'Отзыв 3 — автор', value: 'Илья Т.' },
      { key: 'review_3_role', type: 'text', label: 'Отзыв 3 — должность/компания', value: 'владелец сервиса доставки' },
    ],
  },
  {
    section: 'Контакты и форма',
    fields: [
      { key: 'contact_title', type: 'text', label: 'Заголовок блока', value: 'Расскажите о задаче' },
      { key: 'contact_text', type: 'textarea', label: 'Текст рядом с формой', value: 'Ответим в течение рабочего дня. Если задача не наша — подскажем, к кому обратиться.' },
      { key: 'contact_email', type: 'email', label: 'E-mail', value: 'hello@example.com' },
      { key: 'contact_phone', type: 'tel', label: 'Телефон', value: '+7 (000) 000-00-00' },
      { key: 'contact_telegram', type: 'url', label: 'Ссылка на Telegram', value: 'https://t.me/example' },
      { key: 'contact_schedule', type: 'text', label: 'График работы', value: 'Пн–Пт, 10:00–19:00 (МСК)' },
      { key: 'form_submit', type: 'text', label: 'Кнопка отправки формы', value: 'Отправить заявку' },
      { key: 'form_consent', type: 'textarea', label: 'Текст согласия под формой', value: 'Отправляя форму, вы соглашаетесь на обработку персональных данных в соответствии с политикой конфиденциальности.' },
    ],
  },
  {
    section: 'Футер',
    fields: [
      { key: 'footer_text', type: 'textarea', label: 'Короткий текст в футере', value: 'Студия разработки. Windows-приложения, сайты, Telegram-боты.' },
      { key: 'footer_privacy', type: 'text', label: 'Ссылка — политика конфиденциальности', value: 'Политика конфиденциальности' },
      { key: 'footer_copy', type: 'text', label: 'Копирайт', value: 'ПРОТОТИП' },
    ],
  },
];

export const SETTING_SCHEMA = [
  { key: 'seo_title', label: 'SEO — title страницы', value: 'ПРОТОТИП — студия разработки: Windows-приложения, сайты, Telegram-боты' },
  { key: 'seo_description', label: 'SEO — description', value: 'Небольшая студия разработки: создаём Windows-приложения, сайты и Telegram-ботов. Прозрачный процесс, фиксированный объём работ, поддержка после запуска.' },
  { key: 'lead_email', label: 'E-mail для заявок', value: '' },
  { key: 'lead_telegram_chat_id', label: 'Telegram chat_id для заявок', value: '' },
  { key: 'analytics_enabled', label: 'Аналитика включена (0/1)', value: '0' },
];

export function loadContent() {
  const rows = db.prepare('SELECT key, value FROM content').all();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export function ensureContentSeeded() {
  const insert = db.prepare(
    'INSERT OR IGNORE INTO content(key, value, type, label, section, sort) VALUES(?, ?, ?, ?, ?, ?)'
  );
  let order = 0;
  db.exec('BEGIN');
  try {
    for (const group of CONTENT_SCHEMA) {
      for (const field of group.fields) {
        insert.run(field.key, field.value ?? '', field.type, field.label, group.section, order++);
      }
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export function ensureSettingsSeeded() {
  const insert = db.prepare('INSERT OR IGNORE INTO settings(key, value) VALUES(?, ?)');
  for (const s of SETTING_SCHEMA) insert.run(s.key, s.value ?? '');
}

export function contentGroups() {
  const rows = db.prepare('SELECT key, value, type, label, section, sort FROM content ORDER BY sort').all();
  const groups = new Map();
  for (const r of rows) {
    if (!groups.has(r.section)) groups.set(r.section, []);
    groups.get(r.section).push(r);
  }
  return [...groups.entries()].map(([section, fields]) => ({ section, fields }));
}

export const ALLOWED_CONTENT_TYPES = new Set(['text', 'textarea', 'url', 'tel', 'email', 'image']);
