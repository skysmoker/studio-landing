import { Router } from 'express';
import { config } from '../config.js';
import { loadContent } from '../lib/content.js';
import { getSetting } from '../db.js';
import { imageMeta } from '../lib/uploads.js';
import { saveLead } from '../lib/leads.js';
import { tooManyAttempts, registerAttempt } from '../lib/rate-limit.js';

const router = Router();

function pageData() {
  const content = loadContent();
  const images = {};
  for (const [k, v] of Object.entries(content)) {
    if (!v) continue;
    if (/^https?:\/\//i.test(v)) {
      images[k] = { src: v, width: 1200, height: 750, alt: '' };
    } else if (/^[a-z0-9-]+\.svg$/i.test(v)) {
      // встроенные макеты из /img
      images[k] = { src: `/img/${v}`, width: 1200, height: 750, alt: '' };
    } else if (/\.(jpg|jpeg|png|webp|gif)$/i.test(v)) {
      const meta = imageMeta(v);
      images[k] = { src: `/uploads/${v}`, width: meta.width || 1200, height: meta.height || 750, alt: '' };
    }
  }
  return {
    c: content,
    images,
    seo: {
      title: getSetting('seo_title', content.hero_title || 'Студия разработки'),
      description: getSetting('seo_description', content.hero_subtitle || ''),
    },
    analyticsEnabled: getSetting('analytics_enabled', '0') === '1',
  };
}

router.get('/', (req, res) => {
  const data = pageData();
  const flash = req.session?.flash;
  delete req.session?.flash;
  res.render('index', { ...data, canonical: '/', flash });
});

router.post('/lead', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (tooManyAttempts(`lead:${ip}`, 10 * 60 * 1000, 5)) {
    req.session.flash = { type: 'error', text: 'Слишком много заявок. Попробуйте позже.' };
    return res.redirect('/#contact');
  }

  const { name = '', contact = '', message = '', company = '', consent = '' } = req.body;

  // honeypot: скрытое поле, которое заполняют только боты
  if (company.trim()) {
    req.session.flash = { type: 'success', text: 'Спасибо! Мы свяжемся с вами.' };
    return res.redirect('/#contact');
  }

  const errors = [];
  if (name.trim().length < 2) errors.push('Укажите имя (минимум 2 символа).');
  if (contact.trim().length < 3) errors.push('Укажите e-mail или телефон для связи.');
  if (!consent) errors.push('Подтвердите согласие на обработку персональных данных.');
  if (message.length > 4000) errors.push('Сообщение слишком длинное.');

  if (errors.length) {
    req.session.flash = { type: 'error', text: errors.join(' ') };
    return res.redirect('/#contact');
  }

  registerAttempt(`lead:${ip}`);
  try {
    await saveLead({
      name: name.trim().slice(0, 120),
      contact: contact.trim().slice(0, 200),
      message: message.trim().slice(0, 4000),
      ip,
      userAgent: String(req.get('user-agent') || '').slice(0, 500),
    });
    req.session.flash = { type: 'success', text: 'Заявка отправлена. Ответим в течение рабочего дня.' };
  } catch (e) {
    console.error('lead save failed', e);
    req.session.flash = { type: 'error', text: 'Не удалось отправить заявку. Напишите нам напрямую.' };
  }
  res.redirect('/#contact');
});

router.get('/privacy', (req, res) => {
  const data = pageData();
  res.render('privacy', {
    ...data,
    canonical: '/privacy',
    seo: { title: 'Политика конфиденциальности — ' + (data.c.brand_name || ''), description: 'Политика обработки персональных данных.' },
  });
});

router.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${config.siteUrl}/sitemap.xml\n`
  );
});

router.get('/sitemap.xml', (req, res) => {
  const base = config.siteUrl;
  const urls = ['/', '/privacy'].map(
    (u) => `  <url><loc>${base}${u}</loc><changefreq>monthly</changefreq><priority>${u === '/' ? '1.0' : '0.3'}</priority></url>`
  );
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
  );
});

export default router;
