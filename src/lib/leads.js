import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { getSetting, db } from '../db.js';

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function mailer() {
  if (!config.smtp.host || !config.smtp.user) return null;
  return nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
}

async function sendEmail(lead) {
  const to = getSetting('lead_email', '');
  const tx = mailer();
  if (!to || !tx) return { ok: false, reason: 'email-not-configured' };
  try {
    await tx.sendMail({
      from: config.smtp.from,
      to,
      subject: `Новая заявка с сайта: ${lead.name}`,
      text: `Имя: ${lead.name}\nКонтакт: ${lead.contact}\n\n${lead.message}\n\nIP: ${lead.ip}`,
      html: `<h2>Новая заявка</h2>
        <p><strong>Имя:</strong> ${escapeHtml(lead.name)}</p>
        <p><strong>Контакт:</strong> ${escapeHtml(lead.contact)}</p>
        <p><strong>Сообщение:</strong></p>
        <p style="white-space:pre-wrap">${escapeHtml(lead.message)}</p>
        <hr><p style="color:#888">IP: ${escapeHtml(lead.ip)}</p>`,
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: e.message };
  }
}

async function sendTelegram(lead) {
  const token = config.telegram.token || getSetting('telegram_bot_token', '');
  const chatId = getSetting('lead_telegram_chat_id', '') || config.telegram.chatId;
  if (!token || !chatId) return { ok: false, reason: 'telegram-not-configured' };
  const text = `Новая заявка с сайта\nИмя: ${lead.name}\nКонтакт: ${lead.contact}\n\n${lead.message}`;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    });
    if (!res.ok) return { ok: false, reason: `telegram-http-${res.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: e.message };
  }
}

// Всегда сначала сохраняем заявку в БД (fallback), затем пробуем доставить по всем каналам.
export async function saveLead({ name, contact, message, ip, userAgent }) {
  const info = db
    .prepare('INSERT INTO leads(name, contact, message, ip, user_agent, delivered) VALUES(?, ?, ?, ?, ?, ?)')
    .run(name, contact, message, ip, userAgent, 'pending');
  const lead = { id: info.lastInsertRowid, name, contact, message, ip };

  const [email, tg] = await Promise.all([sendEmail(lead), sendTelegram(lead)]);
  const delivered = email.ok || tg.ok ? 'sent' : 'failed';
  db.prepare('UPDATE leads SET delivered = ? WHERE id = ?').run(delivered, lead.id);
  return { id: lead.id, delivered, email, telegram: tg };
}
