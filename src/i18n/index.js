import ru from './ru.js';

// Centralized translations. No runtime machine translation: every string lives in ru.js / ky.js / en.js.
// Russian ships in the main bundle (default + fallback); other languages load on demand and are cached.
export const languages = ['ru', 'ky', 'en'];
export const defaultLanguage = 'ru';
export const languageNames = { ru: 'Русский', ky: 'Кыргызча', en: 'English' };
export const htmlLang = { ru: 'ru', ky: 'ky', en: 'en' };

const loaders = { ky: () => import('./ky.js'), en: () => import('./en.js') };
const cache = { ru };

export function getDictionary(language) { return cache[language]; }

export async function loadDictionary(language) {
  if (cache[language]) return cache[language];
  if (!loaders[language]) return ru;
  try {
    cache[language] = (await loaders[language]()).default;
    return cache[language];
  } catch {
    return ru; // offline or failed chunk: keep the site usable in Russian
  }
}
