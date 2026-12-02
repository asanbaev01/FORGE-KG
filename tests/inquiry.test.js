import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyInquiry, formatInquiry, isValidPhone, looksLikeSpam, MIN_FILL_MS, normalizeInquiry, submitInquiry, validateInquiry } from '../src/lib/inquiry.js';

const valid = { ...emptyInquiry(), name: 'Aida', email: 'client@example.com', type: 'landing', message: 'We need a landing page for a new coffee shop.', consent: true };

test('a complete inquiry passes validation', () => {
  assert.deepEqual(validateInquiry(valid, { types: ['landing', 'other'] }), {});
});

test('email or phone is required, and each is validated when present', () => {
  assert.equal(validateInquiry({ ...valid, email: '' }).email, 'contact');
  assert.deepEqual(validateInquiry({ ...valid, email: '', phone: '+996 999 42 54 53' }), {});
  assert.equal(validateInquiry({ ...valid, email: 'not-an-email' }).email, 'email');
  assert.equal(validateInquiry({ ...valid, phone: '12' }).phone, 'phone');
  assert.ok(isValidPhone('(0555) 12-34-56'));
  assert.ok(!isValidPhone('call me maybe'));
});

test('incomplete inquiries report every problem', () => {
  const errors = validateInquiry({ ...emptyInquiry(), name: ' ', message: 'short' }, { types: ['web'] });
  assert.deepEqual(Object.keys(errors).sort(), ['consent', 'email', 'message', 'name', 'type']);
  assert.equal(validateInquiry({ ...valid, type: 'hacker' }, { types: ['landing'] }).type, 'type');
});

test('inputs are trimmed, length-limited and stripped of control characters', () => {
  const clean = normalizeInquiry({ ...valid, name: `  Ai\u0000da${'x'.repeat(200)}  `, consent: 'yes' });
  assert.ok(clean.name.startsWith('Aida'));
  assert.equal(clean.name.length, 80);
  assert.equal(clean.consent, false);
});

test('honeypot or instant submissions are treated as spam', () => {
  const now = Date.now();
  assert.equal(looksLikeSpam({ website: '' }, now - MIN_FILL_MS - 1, now), false);
  assert.equal(looksLikeSpam({ website: 'http://spam' }, now - 60000, now), true);
  assert.equal(looksLikeSpam({ website: '' }, now - 300, now), true);
});

test('the formatted message keeps the brief verbatim and skips empty fields', () => {
  const text = formatInquiry({ ...valid, message: 'Retail catalog & <custom> UI, 20 products' }, {
    title: 'New request', name: 'Name', email: 'Email', phone: 'Phone', type: 'Type', budget: 'Budget', typeName: 'Landing Pages',
  });
  assert.ok(text.startsWith('New request\nName: Aida\nEmail: client@example.com\nType: Landing Pages'));
  assert.ok(!text.includes('Phone:'));
  assert.ok(!text.includes('Budget:'));
  assert.ok(text.endsWith('Retail catalog & <custom> UI, 20 products'));
});

test('submission posts JSON and surfaces HTTP errors', async () => {
  let request;
  await submitInquiry({ a: 1 }, { endpoint: '/api/contact', fetchImpl: async (url, init) => { request = { url, init }; return { ok: true }; } });
  assert.equal(request.url, '/api/contact');
  assert.equal(request.init.method, 'POST');
  assert.deepEqual(JSON.parse(request.init.body), { a: 1 });
  await assert.rejects(submitInquiry({}, { endpoint: '/x', fetchImpl: async () => ({ ok: false, status: 500 }) }));
  await assert.rejects(submitInquiry({}, { endpoint: '' }));
});
