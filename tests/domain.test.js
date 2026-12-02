import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeConfig, describeConfig, encodeConfig, estimateScope, normalizeConfig } from '../src/lib/domain.js';
import en from '../src/i18n/en.js';

test('invalid stored preferences fall back to a usable configuration', () => {
  assert.deepEqual(normalizeConfig(null), { niche: 0, format: 0, features: [2] });
  assert.deepEqual(normalizeConfig({ niche: 9, format: '1', features: [2, 2, -1, '0', 3] }), { niche: 0, format: 0, features: [2, 3] });
});

test('larger scope cannot reduce the estimated development timeline', () => {
  const landing = estimateScope({ format: 0, features: [] });
  const website = estimateScope({ format: 1, features: [] });
  const complex = estimateScope({ format: 1, features: [0, 1, 2, 3] });
  assert.ok(website.minimum > landing.minimum);
  assert.ok(complex.minimum > website.minimum);
  assert.ok(complex.maximum > complex.minimum);
});

test('calculator config survives the URL round trip and rejects garbage', () => {
  const config = { niche: 1, format: 1, features: [0, 3] };
  assert.equal(encodeConfig(config), '1.1.0-3');
  assert.deepEqual(decodeConfig(encodeConfig(config)), config);
  assert.deepEqual(decodeConfig('2.0.'), { niche: 2, format: 0, features: [] });
  assert.equal(decodeConfig('<script>'), null);
  assert.deepEqual(decodeConfig('9.9.7-8'), { niche: 0, format: 0, features: [] });
});

test('calculator summary uses translated labels', () => {
  const text = describeConfig({ niche: 1, format: 1, features: [0, 1] }, en.calculator);
  assert.ok(text.includes('Shopping mall'));
  assert.ok(text.includes('Catalog / directory, Map / filters'));
  assert.ok(text.includes('wks'));
});
