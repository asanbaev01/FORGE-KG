// Contact form domain logic: validation, spam heuristics, message formatting and submission.
// Framework-free so it can be unit-tested (tests/inquiry.test.js) and reused by api/contact.js.

export const LIMITS = { name: 80, email: 120, phone: 24, message: 3000 };
export const MIN_FILL_MS = 2500; // humans need longer than this to fill in the form

const EMAIL = /^[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[^\s@<>()[\],;:"]{2,}$/;

export function emptyInquiry() {
  return { name: '', email: '', phone: '', type: '', budget: '', message: '', consent: false, website: '' };
}

export function clean(value, max) {
  return String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

export function normalizeInquiry(draft) {
  return {
    name: clean(draft.name, LIMITS.name),
    email: clean(draft.email, LIMITS.email),
    phone: clean(draft.phone, LIMITS.phone),
    type: clean(draft.type, 40),
    budget: clean(draft.budget, 40),
    message: clean(draft.message, LIMITS.message),
    consent: draft.consent === true,
  };
}

export function isValidEmail(value) { return EMAIL.test(value); }

export function isValidPhone(value) {
  const digits = value.replace(/\D/g, '');
  return /^\+?[\d\s()\-.]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
}

// Returns an object of field -> error key. Empty object means valid.
export function validateInquiry(draft, { types = [] } = {}) {
  const d = normalizeInquiry(draft);
  const errors = {};
  if (d.name.length < 2) errors.name = 'name';
  if (d.email && !isValidEmail(d.email)) errors.email = 'email';
  if (d.phone && !isValidPhone(d.phone)) errors.phone = 'phone';
  if (!d.email && !d.phone) errors.email = 'contact';
  if (!d.type || (types.length && !types.includes(d.type))) errors.type = 'type';
  if (d.message.length < 20) errors.message = 'message';
  if (!d.consent) errors.consent = 'consent';
  return errors;
}

// Honeypot field filled, or the form was submitted faster than a person could type it.
export function looksLikeSpam(draft, startedAt, now = Date.now()) {
  return Boolean(String(draft.website || '').trim()) || now - startedAt < MIN_FILL_MS;
}

export function formatInquiry(draft, labels) {
  const d = normalizeInquiry(draft);
  const lines = [
    labels.title,
    `${labels.name}: ${d.name}`,
    d.email ? `${labels.email}: ${d.email}` : null,
    d.phone ? `${labels.phone}: ${d.phone}` : null,
    `${labels.type}: ${labels.typeName || d.type}`,
    d.budget ? `${labels.budget}: ${labels.budgetName || d.budget}` : null,
    '',
    d.message,
  ];
  return lines.filter(line => line !== false && line !== undefined && line !== null).join('\n');
}

// POSTs JSON to the configured endpoint. Throws on network errors, timeouts and non-2xx responses.
export async function submitInquiry(payload, { endpoint, fetchImpl = fetch, timeout = 15000 } = {}) {
  if (!endpoint) throw new Error('No endpoint configured');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
    return true;
  } finally {
    clearTimeout(timer);
  }
}
