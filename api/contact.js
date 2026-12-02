// Serverless contact endpoint (Vercel / Netlify-compatible Node handler).
// Validates the request again on the server, drops spam and forwards the inquiry to a Telegram chat.
// Required environment variables (server-side only): TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID. Optional: ALLOWED_ORIGIN.
import { formatInquiry, looksLikeSpam, normalizeInquiry, validateInquiry } from '../src/lib/inquiry.js';

const TYPES = ['web', 'landing', 'corporate', 'ecommerce', 'uiux', 'webapp', 'redesign', 'maintenance', 'seo', 'consulting', 'other'];
const hits = new Map(); // best-effort per-instance rate limit

function tooMany(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(time => now - time < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 20_000) throw new Error('Payload too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

export default async function handler(req, res) {
  const origin = process.env.ALLOWED_ORIGIN;
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  if (origin && req.headers.origin && req.headers.origin !== origin) return res.status(403).json({ ok: false, error: 'forbidden' });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return res.status(503).json({ ok: false, error: 'not_configured' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  if (tooMany(ip)) return res.status(429).json({ ok: false, error: 'rate_limited' });

  let body;
  try { body = await readJson(req); } catch { return res.status(400).json({ ok: false, error: 'bad_request' }); }

  // Bots: accept silently so they learn nothing.
  const elapsed = Number(body.elapsed) || 0;
  if (looksLikeSpam(body, Date.now() - elapsed)) return res.status(200).json({ ok: true });

  const errors = validateInquiry(body, { types: TYPES });
  if (Object.keys(errors).length) return res.status(422).json({ ok: false, error: 'invalid', fields: Object.keys(errors) });

  const clean = normalizeInquiry(body);
  const text = formatInquiry(clean, {
    title: 'New request · FORGE KG website',
    name: 'Name', email: 'Email', phone: 'Phone', type: 'Project type', budget: 'Budget',
    typeName: String(body.typeName || clean.type).slice(0, 80),
    budgetName: String(body.budgetName || clean.budget).slice(0, 40),
  }) + `\n\nLanguage: ${String(body.language || '').slice(0, 5)}`;

  try {
    // Plain text (no parse_mode) so user input can never inject markup.
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    });
    if (!response.ok) throw new Error(`Telegram responded ${response.status}`);
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('contact: delivery failed', error.message);
    return res.status(502).json({ ok: false, error: 'delivery_failed' });
  }
}
