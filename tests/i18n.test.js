import test from 'node:test';
import assert from 'node:assert/strict';
import { languages } from '../src/i18n/index.js';
import ru from '../src/i18n/ru.js';
import ky from '../src/i18n/ky.js';
import en from '../src/i18n/en.js';

const dictionaries = { ru, ky, en };
import { services } from '../src/data/services.js';
import { packages } from '../src/data/pricing.js';
import { testimonials } from '../src/data/testimonials.js';
import { projects } from '../src/data/projects.js';
import { teamMembers } from '../src/data/team.js';

// Describes the structure of a dictionary: keys, array lengths and value types — not the text.
function shape(value) {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, shape(value[key])]));
  return typeof value;
}

test('all three languages have an identical translation structure', () => {
  const reference = shape(dictionaries.ru);
  for (const language of ['ky', 'en']) assert.deepEqual(shape(dictionaries[language]), reference, `${language} differs from ru`);
});

test('no translation is left empty', () => {
  const walk = (value, path) => {
    if (typeof value === 'string') assert.ok(value.trim(), `empty string at ${path}`);
    else if (value && typeof value === 'object') for (const [key, child] of Object.entries(value)) walk(child, `${path}.${key}`);
  };
  for (const language of languages) walk(dictionaries[language], language);
});

test('data files and dictionaries stay in sync', () => {
  for (const language of languages) {
    const t = dictionaries[language];
    for (const service of services) assert.ok(t.services.items[service.id], `${language}: missing service ${service.id}`);
    for (const pkg of packages) assert.ok(t.pricing.packages[pkg.id], `${language}: missing package ${pkg.id}`);
    assert.equal(t.testimonials.items.length, testimonials.length);
    for (const project of projects) {
      assert.ok(project.type[language] && project.description[language] && project.tags[language].length, `${language}: project ${project.id}`);
      assert.ok(t.portfolio.filters[project.category], `unknown category ${project.category}`);
    }
    for (const member of teamMembers) assert.ok(member.name[language] && member.role[language] && member.bio[language]);
  }
});

test('rich-text markup is limited to <span> and <br>', () => {
  const check = (value, path) => {
    if (typeof value === 'string') {
      const tags = value.match(/<\/?[a-z][^>]*>/gi) || [];
      for (const tag of tags) assert.match(tag, /^<\/?span>$|^<br>$/, `unexpected markup ${tag} at ${path}`);
    } else if (value && typeof value === 'object') for (const [key, child] of Object.entries(value)) check(child, `${path}.${key}`);
  };
  for (const language of languages) check(dictionaries[language], language);
});

test('project images and stacks are present', () => {
  for (const project of projects) {
    assert.match(project.image, /^assets\/projects\/.+\.(webp|svg)$/);
    assert.ok(project.stack.length > 0);
    assert.match(project.url, /^https:\/\//);
  }
});
