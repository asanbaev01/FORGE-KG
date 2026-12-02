import { useEffect, useRef, useState } from 'react';
import { useStudio } from '../StudioContext.jsx';
import { languageNames, languages } from '../i18n/index.js';
import { contacts, socials } from '../data/site.js';
import { services } from '../data/services.js';
import { Icon, TelegramIcon, WhatsAppIcon } from './Icons.jsx';

// Navigation targets: sections on the home page.
export const navItems = [
  { id: 'home', target: 'top' },
  { id: 'projects', target: 'projects' },
  { id: 'services', target: 'services' },
  { id: 'about', target: 'about' },
  { id: 'team', target: 'team' },
  { id: 'testimonials', target: 'testimonials' },
  { id: 'faq', target: 'faq' },
  { id: 'contact', target: 'contact' },
];
// Which nav item is "current" on each secondary page.
const pageActive = { services: 'services', work: 'projects', team: 'team', contact: 'contact' };

function href(page, target) {
  if (page === 'index') return target === 'top' ? '#top' : `#${target}`;
  return target === 'top' ? 'index.html' : `index.html#${target}`;
}

export function Logo({ page = 'index' }) {
  const { t } = useStudio();
  return (
    <a className="logo" href={page === 'index' ? '#top' : 'index.html'} aria-label={`FORGE KG — ${t.nav.home}`}>
      <span className="logo-mark" aria-hidden="true"><i /><b /></span>
      <span className="logo-word">FORGE<em>KG</em></span>
    </a>
  );
}

export function LanguageSwitch({ compact = false, id = 'lang' }) {
  const { t, language, changeLanguage } = useStudio();
  return (
    <div className={`lang-switch ${compact ? 'compact' : ''}`} role="group" aria-label={t.common.language}
      style={{ '--index': languages.indexOf(language) }}>
      <span className="lang-thumb" aria-hidden="true" />
      {languages.map(code => (
        <button key={code} id={`${id}-${code}`} type="button" lang={code} aria-pressed={language === code}
          aria-label={languageNames[code]} title={languageNames[code]} onClick={() => changeLanguage(code)}>
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

// Highlights the nav item of the section currently in view (home page only).
function useScrollSpy(enabled) {
  const [active, setActive] = useState('home');
  useEffect(() => {
    if (!enabled) return undefined;
    const ids = navItems.map(item => item.target).filter(id => id !== 'top');
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.35;
      let current = 'home', best = -Infinity;
      for (const id of ids) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line && top > best) { best = top; current = navItems.find(item => item.target === id).id; }
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = 'contact';
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [enabled]);
  return active;
}

export function Header({ page }) {
  const { t, requestQuote } = useStudio();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggle = useRef(null);
  const panel = useRef(null);
  const spy = useScrollSpy(page === 'index');
  const active = page === 'index' ? spy : pageActive[page];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Mobile menu: lock scroll, close on Escape / resize to desktop, keep focus inside.
  useEffect(() => {
    if (!open) return undefined;
    document.body.classList.add('menu-open');
    const first = panel.current?.querySelector('a, button');
    first?.focus({ preventScroll: true });
    const onKey = event => {
      if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); }
      if (event.key === 'Tab' && panel.current) {
        const focusable = [toggle.current, ...panel.current.querySelectorAll('a, button')];
        const index = focusable.indexOf(document.activeElement);
        if (event.shiftKey && index <= 0) { event.preventDefault(); focusable.at(-1).focus(); }
        else if (!event.shiftKey && index === focusable.length - 1) { event.preventDefault(); focusable[0].focus(); }
      }
    };
    const desktop = matchMedia(document.documentElement.lang === 'ky' ? '(min-width: 1360px)' : '(min-width: 1240px)');
    const onChange = () => { if (desktop.matches) setOpen(false); };
    document.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onChange);
    return () => {
      document.body.classList.remove('menu-open');
      document.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onChange);
    };
  }, [open]);

  const links = navItems.map((item, index) => (
    <a key={item.id} href={href(page, item.target)} style={{ '--i': index }}
      className={active === item.id ? 'active' : undefined}
      aria-current={active === item.id ? (page === 'index' ? 'location' : 'page') : undefined}
      onClick={() => setOpen(false)}>
      {t.nav[item.id]}
    </a>
  ));

  return <>
    <a className="skip-link" href="#main">{t.common.skip}</a>
    <header className={`site-header ${scrolled ? 'scrolled' : ''} ${open ? 'menu-is-open' : ''}`}>
      <div className="wrap header-inner">
        <Logo page={page} />
        <nav className="desktop-nav" aria-label={t.footer.navigation}>{links}</nav>
        <div className="header-actions">
          <LanguageSwitch compact id="header-lang" />
          <button type="button" className="btn btn-primary btn-sm header-cta" onClick={() => requestQuote({})}>
            <span>{t.common.discuss}</span>
          </button>
          <button ref={toggle} type="button" className="menu-toggle" aria-expanded={open} aria-controls="mobile-menu"
            aria-label={open ? t.common.closeMenu : t.common.openMenu} onClick={() => setOpen(value => !value)}>
            <span aria-hidden="true" /><span aria-hidden="true" /><span aria-hidden="true" />
          </button>
        </div>
      </div>
      <div id="mobile-menu" className={`mobile-menu ${open ? 'open' : ''}`} ref={panel} inert={!open}>
        <nav className="mobile-nav" aria-label={t.footer.navigation}>{links}</nav>
        <div className="mobile-menu-footer">
          <button type="button" className="btn btn-primary" onClick={() => { setOpen(false); requestQuote({}); }}>
            <span>{t.common.discuss}</span><Icon name="arrow" size={18} />
          </button>
          <div className="mobile-messengers">
            <a href={contacts.telegram.url} target="_blank" rel="noopener noreferrer"><TelegramIcon /> Telegram</a>
            <a href={contacts.whatsapp.url} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp</a>
          </div>
        </div>
      </div>
    </header>
  </>;
}

export function Footer({ page }) {
  const { t } = useStudio();
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="footer-glow" aria-hidden="true" />
      <div className="wrap">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo page={page} />
            <p>{t.footer.description}</p>
            <p className="footer-tagline">{t.footer.tagline}</p>
            <div className="footer-socials">
              {socials.map(social => (
                <a key={social.id} href={social.url} target="_blank" rel="noopener noreferrer" aria-label={`${social.label} — ${t.common.newTab}`}>
                  {social.id === 'telegram' ? <TelegramIcon size={18} /> : social.id === 'whatsapp' ? <WhatsAppIcon size={18} /> : <Icon name="external" size={18} />}
                </a>
              ))}
            </div>
          </div>
          <nav className="footer-col" aria-label={t.footer.navigation}>
            <h2>{t.footer.navigation}</h2>
            <ul>{navItems.map(item => <li key={item.id}><a href={href(page, item.target)}>{t.nav[item.id]}</a></li>)}</ul>
          </nav>
          <div className="footer-col">
            <h2>{t.footer.services}</h2>
            <ul>{services.slice(0, 7).map(service => (
              <li key={service.id}><a href={`services.html#service-${service.id}`}>{t.services.items[service.id].title}</a></li>
            ))}</ul>
          </div>
          <div className="footer-col">
            <h2>{t.footer.contact}</h2>
            <ul className="footer-contacts">
              <li><a href={contacts.telegram.url} target="_blank" rel="noopener noreferrer"><TelegramIcon size={16} /><span>Telegram<small>{contacts.telegram.label}</small></span></a></li>
              <li><a href={contacts.whatsapp.url} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={16} /><span>WhatsApp<small>{contacts.whatsapp.label}</small></span></a></li>
              <li><Icon name="pin" size={16} /><span>{t.contact.location}</span></li>
            </ul>
            <LanguageSwitch id="footer-lang" />
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {year} FORGE KG. {t.footer.rights}</p>
          <div className="footer-legal">
            <a href="privacy.html" aria-current={page === 'privacy' ? 'page' : undefined}>{t.footer.privacy}</a>
            <a href="terms.html" aria-current={page === 'terms' ? 'page' : undefined}>{t.footer.terms}</a>
            <a href={page === 'index' ? '#top' : '#main'} className="to-top">{t.common.backToTop} <Icon name="arrow" size={14} className="up" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
