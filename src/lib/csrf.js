import crypto from 'node:crypto';
import { safeEqual } from './password.js';

export function ensureCsrfToken(req) {
  if (!req.session) return '';
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(32).toString('hex');
  return req.session.csrf;
}

// Middleware: даёт шаблонам res.locals.csrfToken и проверяет токен на POST.
export function csrfMiddleware(req, res, next) {
  res.locals.csrfToken = ensureCsrfToken(req);
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
  // multipart обрабатывается multer'ом позже — токен проверяется внутри соответствующего обработчика
  if (req.is('multipart/form-data')) return next();

  const token = req.body?._csrf || req.get('x-csrf-token');
  if (!token || !req.session?.csrf || !safeEqual(token, req.session.csrf)) {
    res.status(403);
    return res.render('error', {
      status: 403,
      title: 'Форма устарела',
      message: 'Обновите страницу и попробуйте снова.',
    });
  }
  next();
}
