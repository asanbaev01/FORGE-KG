import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { defaultLanguage, getDictionary, htmlLang, languages, loadDictionary } from './i18n/index.js';
import { encodeConfig, initialConfig, readStorage, writeStorage } from './lib/domain.js';

const StudioContext = createContext(null);
const LANGUAGE_KEY = 'forge-language';

export function initialLanguage() {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (languages.includes(fromUrl)) return fromUrl;
  const saved = readStorage(LANGUAGE_KEY, null) ?? readStorage('wc10-language', null);
  return languages.includes(saved) ? saved : defaultLanguage;
}

export function StudioProvider({ children }) {
  const [language, setLanguage] = useState(initialLanguage);
  const [config, setConfig] = useState(initialConfig);
  // A pending "discuss this" request (service, package, project or calculator config) for the contact form.
  const [prefill, setPrefill] = useState(null);
  const t = getDictionary(language) || getDictionary(defaultLanguage);

  useEffect(() => {
    document.documentElement.lang = htmlLang[language];
    writeStorage(LANGUAGE_KEY, language);
  }, [language]);

  useEffect(() => { writeStorage('wc10-config', config); }, [config]);

  const changeLanguage = useCallback(async next => {
    if (!languages.includes(next)) return;
    await loadDictionary(next);
    setLanguage(next);
  }, []);

  // Opens the contact form with context. On pages without the form, navigates to contact.html.
  const requestQuote = useCallback((request = {}) => {
    const form = document.getElementById('contact');
    if (form) {
      setPrefill({ ...request, nonce: Date.now() });
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Wait two frames so closing dialogs / menus release scroll locking first.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        document.getElementById('name')?.focus({ preventScroll: true });
      }));
      history.replaceState(null, '', '#contact');
      return;
    }
    const params = new URLSearchParams();
    if (request.type) params.set('type', request.type);
    if (request.pkg) params.set('package', request.pkg);
    if (request.project) params.set('project', request.project);
    if (request.config) params.set('calc', encodeConfig(request.config));
    const query = params.toString();
    location.href = `contact.html${query ? `?${query}` : ''}#contact`;
  }, []);

  const value = useMemo(() => ({
    language, changeLanguage, t, config, setConfig, prefill, requestQuote,
  }), [language, changeLanguage, t, config, prefill, requestQuote]);

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const studio = useContext(StudioContext);
  if (!studio) throw new Error('StudioProvider is required.');
  return studio;
}
