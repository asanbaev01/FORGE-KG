import { lazy, Suspense, useEffect, useRef } from 'react';
import { StudioProvider, useStudio } from './StudioContext.jsx';
import { Footer, Header } from './components/Layout.jsx';
import Hero from './components/Hero.jsx';
import Services from './components/Services.jsx';
import Portfolio from './components/Portfolio.jsx';
import Contact from './components/Contact.jsx';
import MessengerDock from './components/MessengerDock.jsx';
import { About, CallToAction, FAQ, Pricing, Process, Team, Technologies, Testimonials, WhyUs } from './components/Sections.jsx';
import { PageHead, plainText } from './components/UI.jsx';

// Rarely visited pages are split into their own chunks.
const Calculator = lazy(() => import('./components/Calculator.jsx'));
const Legal = lazy(() => import('./components/Legal.jsx'));

const pages = ['index', 'services', 'work', 'team', 'contact', 'privacy', 'terms'];
const route = location.pathname.split('/').pop()?.replace('.html', '') || 'index';
export const page = pages.includes(route) ? route : 'index';

function PageContent() {
  const { t } = useStudio();
  const head = key => <PageHead label={t.pageHead[key][0]} title={t.pageHead[key][1]} description={t.pageHead[key][2]} />;
  switch (page) {
    case 'services': return <>
      {head('services')}<Services variant="grid" /><Suspense fallback={null}><Calculator /></Suspense>
      <Pricing /><Process /><FAQ /><CallToAction />
    </>;
    case 'work': return <>{head('work')}<Portfolio /><CallToAction /></>;
    case 'team': return <>{head('team')}<Team /><About /><WhyUs /><CallToAction /></>;
    case 'contact': return <>{head('contact')}<Contact showHeading={false} /><FAQ /></>;
    case 'privacy':
    case 'terms': return <Suspense fallback={null}><Legal kind={page} /></Suspense>;
    default: return <>
      <Hero /><Portfolio limit={6} /><Services /><About /><Process /><WhyUs /><Technologies />
      <Team /><Testimonials /><Pricing /><FAQ /><Contact />
    </>;
  }
}

// Adds .is-visible to [data-reveal] elements as they scroll into view (also for elements added later).
function useReveal(root) {
  useEffect(() => {
    const element = root.current;
    if (!element) return undefined;
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.classList.add('no-reveal');
      return undefined;
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    const scan = () => element.querySelectorAll('[data-reveal]:not(.is-visible)').forEach(node => observer.observe(node));
    scan();
    const mutations = new MutationObserver(scan);
    mutations.observe(element, { childList: true, subtree: true });
    return () => { observer.disconnect(); mutations.disconnect(); };
  }, [root]);
}

function useDocumentMeta() {
  const { t, language } = useStudio();
  useEffect(() => {
    const title = page === 'index' ? t.meta.title : `${t.meta.pages[page]} — FORGE KG`;
    document.title = title;
    const description = page === 'index' || !t.pageHead[page] ? t.meta.description : plainText(t.pageHead[page][2]);
    const set = (selector, value) => { const node = document.querySelector(selector); if (node) node.setAttribute('content', value); };
    set('meta[name="description"]', description);
    set('meta[property="og:title"]', title);
    set('meta[property="og:description"]', description);
    set('meta[name="twitter:title"]', title);
    set('meta[name="twitter:description"]', description);
    set('meta[property="og:locale"]', { ru: 'ru_RU', ky: 'ky_KG', en: 'en_US' }[language]);
  }, [t, language]);
}

function StudioApp() {
  const { language } = useStudio();
  const main = useRef(null);
  const root = useRef(null);
  const firstRender = useRef(true);
  useReveal(root);
  useDocumentMeta();

  // Gentle cross-fade when the language changes.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return undefined; }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const animation = main.current.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    return () => animation.cancel();
  }, [language]);

  // Content renders after load, so scroll to the requested section ourselves.
  useEffect(() => {
    if (!location.hash || location.hash === '#top') return undefined;
    const frame = requestAnimationFrame(() => document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div ref={root} className={`page page-${page}`}>
      <Header page={page} />
      <main id="main" ref={main} tabIndex={-1}><PageContent /></main>
      <Footer page={page} />
      <MessengerDock />
    </div>
  );
}

export default function App() {
  return <StudioProvider><StudioApp /></StudioProvider>;
}
