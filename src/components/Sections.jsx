import { useEffect, useId, useRef, useState } from 'react';
import { useStudio } from '../StudioContext.jsx';
import { projects } from '../data/projects.js';
import { services } from '../data/services.js';
import { teamMembers } from '../data/team.js';
import { testimonials } from '../data/testimonials.js';
import { packages } from '../data/pricing.js';
import { technologies } from '../data/technologies.js';
import { Icon } from './Icons.jsx';
import { Button, RichText, Section, SectionHeading } from './UI.jsx';

// Counts up once when visible. Only used for numbers that come from real data.
function Counter({ value }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const element = ref.current;
    if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    setShown(0);
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const step = now => {
        const progress = Math.min(1, (now - start) / 1100);
        setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))));
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, { threshold: 0.6 });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);
  return <span ref={ref}>{shown}</span>;
}

export function About() {
  const { t } = useStudio();
  const stats = [projects.length, 3, services.length, t.process.steps.length];
  const icons = ['user', 'code', 'target', 'compass'];
  return (
    <Section id="about" className="about" labelledBy="about-title">
      <SectionHeading id="about-title" label={t.about.label} title={t.about.title} intro={t.about.intro} />
      <div className="about-grid">
        {t.about.blocks.map(([title, text], index) => (
          <article className="about-card glass" key={title} data-reveal style={{ '--delay': `${index * 70}ms` }}>
            <span className="about-icon" aria-hidden="true"><Icon name={icons[index]} size={22} /></span>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <div className="about-bottom">
        <div className="philosophy glass" data-reveal>
          <h3>{t.about.philosophyTitle}</h3>
          <ol>
            {t.about.philosophy.map(([title, text], index) => (
              <li key={title}><span className="num">{String(index + 1).padStart(2, '0')}</span><div><b>{title}</b><p>{text}</p></div></li>
            ))}
          </ol>
        </div>
        <dl className="stats" data-reveal>
          {stats.map((value, index) => (
            <div className="stat" key={t.about.stats[index]}>
              <dt className="sr-only">{t.about.stats[index]}</dt>
              <dd><strong><Counter value={value} /></strong><span>{t.about.stats[index]}</span></dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}

export function Process() {
  const { t } = useStudio();
  const list = useRef(null);
  useEffect(() => {
    const element = list.current;
    if (!element) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const bounds = element.getBoundingClientRect();
      const progress = (window.innerHeight * 0.6 - bounds.top) / bounds.height;
      element.style.setProperty('--progress', Math.max(0, Math.min(1, progress)).toFixed(3));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, []);
  return (
    <Section id="process" className="process" labelledBy="process-title">
      <SectionHeading id="process-title" label={t.process.label} title={t.process.title} intro={t.process.intro} />
      <ol className="timeline" ref={list}>
        <span className="timeline-line" aria-hidden="true"><i /></span>
        {t.process.steps.map(([title, text, result], index) => (
          <li className="timeline-step" key={title} data-reveal>
            <span className="timeline-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <div className="timeline-card glass">
              <h3>{title}</h3>
              <p>{text}</p>
              <p className="step-result"><Icon name="check" size={15} /><span>{t.process.result}: {result}</span></p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function WhyUs() {
  const { t } = useStudio();
  const icons = ['code', 'user', 'mobile', 'layers', 'bolt', 'lock', 'chat', 'support'];
  return (
    <Section id="why" className="why" labelledBy="why-title">
      <SectionHeading id="why-title" label={t.why.label} title={t.why.title} intro={t.why.intro} />
      <ul className="why-grid">
        {t.why.items.map(([title, text], index) => (
          <li className="why-card" key={title} data-reveal style={{ '--delay': `${(index % 4) * 70}ms` }}>
            <span className="why-icon" aria-hidden="true"><Icon name={icons[index]} size={22} /></span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Technologies() {
  const { t } = useStudio();
  return (
    <Section id="technologies" className="tech" labelledBy="tech-title">
      <SectionHeading id="tech-title" label={t.tech.label} title={t.tech.title} intro={t.tech.intro} />
      <div className="tech-groups" data-reveal>
        {[['core', technologies.core], ['available', technologies.available]].map(([key, list]) => (
          <div className={`tech-group ${key}`} key={key}>
            <h3>{t.tech[key]}</h3>
            <ul>{list.map(name => <li key={name}><span className="tech-mono" aria-hidden="true">{name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2)}</span>{name}</li>)}</ul>
          </div>
        ))}
      </div>
      <p className="fine center" data-reveal>{t.tech.note}</p>
    </Section>
  );
}

export function Team() {
  const { t, language, requestQuote } = useStudio();
  return (
    <Section id="team" className="team" labelledBy="team-title">
      <SectionHeading id="team-title" label={t.team.label} title={t.team.title} intro={t.team.intro} />
      <div className="team-grid">
        {teamMembers.map((member, index) => (
          <article className="person-card glass" key={member.id} data-reveal style={{ '--delay': `${index * 80}ms` }}>
            <div className="person-avatar" aria-hidden={member.photo ? undefined : 'true'}>
              {member.photo
                ? <img src={member.photo} alt={`${t.team.photo}: ${member.name[language]}`} width="160" height="160" loading="lazy" />
                : <span>{member.initials}</span>}
              <i className="avatar-orbit" />
            </div>
            <p className="person-role">{member.role[language]}</p>
            <h3>{member.name[language]}</h3>
            <p className="person-bio">{member.bio[language]}</p>
            <p className="meta-label">{t.team.skills}</p>
            <ul className="tag-list">{member.skills[language].map(skill => <li key={skill}>{skill}</li>)}</ul>
            {member.links.length ? (
              <ul className="person-links">
                {member.links.map(link => <li key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer">{link.label}<Icon name="external" size={14} /></a></li>)}
              </ul>
            ) : null}
          </article>
        ))}
        <article className="person-card join-card" data-reveal style={{ '--delay': '160ms' }}>
          <span className="join-icon" aria-hidden="true"><Icon name="plus" size={26} /></span>
          <h3>{t.team.joinTitle}</h3>
          <p>{t.team.joinText}</p>
          <Button variant="ghost" icon="arrow" onClick={() => requestQuote({})}>{t.team.joinCta}</Button>
        </article>
      </div>
    </Section>
  );
}

export function Testimonials() {
  const { t } = useStudio();
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const items = testimonials.map((item, i) => ({ ...item, ...t.testimonials.items[i] }));

  function go(step) {
    const next = (index + step + items.length) % items.length;
    setIndex(next);
    const card = track.current?.children[next];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (card) track.current.scrollTo({ left: card.offsetLeft - track.current.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  }

  function onScroll() {
    const element = track.current;
    if (!element) return;
    const width = element.children[0]?.getBoundingClientRect().width || 1;
    setIndex(Math.min(items.length - 1, Math.round(element.scrollLeft / width)));
  }

  return (
    <Section id="testimonials" className="testimonials" labelledBy="testimonials-title">
      <SectionHeading id="testimonials-title" label={t.testimonials.label} title={t.testimonials.title} intro={t.testimonials.intro}>
        {items.some(item => item.sample) ? <p className="sample-notice"><Icon name="alert" size={16} />{t.testimonials.notice}</p> : null}
      </SectionHeading>
      <div className="carousel" data-reveal>
        <ul className="carousel-track" ref={track} onScroll={onScroll}>
          {items.map((item, i) => (
            <li className={`quote-card glass ${item.sample ? 'is-sample' : ''}`} key={item.id} aria-label={`${i + 1} / ${items.length}`}>
              {item.sample ? <span className="sample-badge">{t.common.sample}</span> : null}
              <Icon name="quote" size={30} className="quote-mark" />
              <blockquote><p>{item.quote}</p></blockquote>
              <div className="quote-author">
                <span className="author-avatar" aria-hidden="true"><Icon name="user" size={18} /></span>
                <span><b>{item.name}</b><small>{item.role}</small></span>
              </div>
            </li>
          ))}
        </ul>
        <div className="carousel-controls">
          <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label={t.testimonials.prev}><Icon name="arrowLeft" size={18} /></button>
          <div className="dots" aria-hidden="true">{items.map((item, i) => <i key={item.id} className={i === index ? 'on' : undefined} />)}</div>
          <button type="button" className="icon-btn" onClick={() => go(1)} aria-label={t.testimonials.next}><Icon name="arrow" size={18} /></button>
        </div>
      </div>
    </Section>
  );
}

export function Pricing() {
  const { t, requestQuote } = useStudio();
  return (
    <Section id="pricing" className="pricing" labelledBy="pricing-title">
      <SectionHeading id="pricing-title" label={t.pricing.label} title={t.pricing.title} intro={t.pricing.intro} />
      <div className="pricing-grid">
        {packages.map((pkg, index) => {
          const copy = t.pricing.packages[pkg.id];
          return (
            <article className={`price-card ${pkg.featured ? 'featured' : ''}`} key={pkg.id} data-reveal style={{ '--delay': `${index * 70}ms` }}>
              {pkg.featured ? <span className="popular-badge">{t.pricing.popular}</span> : null}
              <h3>{copy.name}</h3>
              <p className="price-desc">{copy.description}</p>
              <p className="price">{pkg.price ? <><small>{t.pricing.from}</small> {pkg.price}</> : t.pricing.onRequest}</p>
              <p className="price-time"><Icon name="clock" size={16} />{t.pricing.timeline}: <b>{copy.timeline}</b></p>
              <ul className="check-list">{copy.features.map(item => <li key={item}><Icon name="check" size={16} />{item}</li>)}</ul>
              <Button variant={pkg.featured ? 'primary' : 'ghost'} icon="arrow" onClick={() => requestQuote({ type: pkg.service, pkg: pkg.id })}>
                {t.pricing.cta}<span className="sr-only">: {copy.name}</span>
              </Button>
            </article>
          );
        })}
      </div>
      <p className="fine center" data-reveal>{t.pricing.note}</p>
    </Section>
  );
}

function FaqItem({ question, answer, open, onToggle }) {
  const id = useId();
  return (
    <li className={`faq-item ${open ? 'open' : ''}`}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={`${id}-panel`} id={`${id}-button`} onClick={onToggle}>
          <span>{question}</span><span className="faq-icon" aria-hidden="true"><Icon name="plus" size={18} /></span>
        </button>
      </h3>
      <div className="faq-panel" id={`${id}-panel`} role="region" aria-labelledby={`${id}-button`} inert={!open}>
        <div><p>{answer}</p></div>
      </div>
    </li>
  );
}

export function FAQ() {
  const { t } = useStudio();
  const [open, setOpen] = useState(0);
  return (
    <Section id="faq" className="faq" labelledBy="faq-title">
      <div className="faq-layout">
        <SectionHeading id="faq-title" label={t.faq.label} title={t.faq.title} intro={t.faq.intro} align="stack" />
        <ul className="faq-list" data-reveal>
          {t.faq.items.map(([question, answer], index) => (
            <FaqItem key={question} question={question} answer={answer} open={open === index}
              onToggle={() => setOpen(current => current === index ? -1 : index)} />
          ))}
        </ul>
      </div>
    </Section>
  );
}

export function CallToAction() {
  const { t, requestQuote } = useStudio();
  return (
    <section className="section cta-section">
      <div className="wrap">
        <div className="cta-band" data-reveal>
          <div className="cta-orbit" aria-hidden="true" />
          <div>
            <h2><RichText text={t.cta.title} /></h2>
            <p>{t.cta.text}</p>
          </div>
          <Button variant="primary" icon="arrow" onClick={() => requestQuote({})}>{t.cta.button}</Button>
        </div>
      </div>
    </section>
  );
}
