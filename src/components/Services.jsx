import { useRef, useState } from 'react';
import { useStudio } from '../StudioContext.jsx';
import { services } from '../data/services.js';
import { Icon } from './Icons.jsx';
import { Button, Section, SectionHeading } from './UI.jsx';

function ServiceDetail({ service, headingLevel: Heading = 'h3' }) {
  const { t, requestQuote } = useStudio();
  const copy = t.services.items[service.id];
  return <>
    <Heading className="service-title">{copy.title}</Heading>
    <p className="service-description">{copy.description}</p>
    <div className="service-meta">
      <div>
        <p className="meta-label">{t.services.benefits}</p>
        <ul className="check-list">{copy.benefits.map(item => <li key={item}><Icon name="check" size={16} />{item}</li>)}</ul>
      </div>
      <div>
        <p className="meta-label">{t.services.tech}</p>
        <ul className="tag-list">{service.tech.map(item => <li key={item}>{item}</li>)}</ul>
      </div>
    </div>
    <Button variant="primary" icon="arrow" className="service-cta" onClick={() => requestQuote({ type: service.id })}>
      {t.services.cta}
    </Button>
  </>;
}

// Home page: an accessible tab interface (WAI-ARIA tabs, arrow-key navigation).
function ServiceTabs() {
  const { t } = useStudio();
  const [active, setActive] = useState(0);
  const tabs = useRef([]);

  function onKeyDown(event) {
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let next = null;
    if (event.key in keys) next = (active + keys[event.key] + services.length) % services.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = services.length - 1;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  const service = services[active];
  return (
    <div className="service-tabs" data-reveal>
      <div className="service-tablist" role="tablist" aria-label={t.services.label} aria-orientation="vertical" onKeyDown={onKeyDown}>
        {services.map((item, index) => (
          <button key={item.id} ref={node => { tabs.current[index] = node; }} type="button" role="tab"
            id={`service-tab-${item.id}`} aria-controls="service-panel" aria-selected={active === index}
            tabIndex={active === index ? 0 : -1} onClick={() => setActive(index)}>
            <span className="tab-index">{String(index + 1).padStart(2, '0')}</span>
            <Icon name={item.icon} size={20} />
            <span className="tab-text"><b>{t.services.items[item.id].title}</b><small>{t.services.items[item.id].short}</small></span>
          </button>
        ))}
      </div>
      <div className="service-panel glass" role="tabpanel" id="service-panel" aria-labelledby={`service-tab-${service.id}`} tabIndex={0}>
        <div className="service-panel-inner" key={service.id}>
          <div className="service-panel-icon" aria-hidden="true"><Icon name={service.icon} size={34} strokeWidth={1.4} /></div>
          <ServiceDetail service={service} />
        </div>
      </div>
    </div>
  );
}

function ServiceGrid() {
  const { t } = useStudio();
  return (
    <div className="service-grid">
      {services.map((service, index) => (
        <article className="service-card glass" key={service.id} id={`service-${service.id}`} data-reveal style={{ '--delay': `${(index % 2) * 80}ms` }}>
          <div className="service-card-top">
            <span className="service-card-icon" aria-hidden="true"><Icon name={service.icon} size={26} /></span>
            <span className="tab-index">{String(index + 1).padStart(2, '0')}</span>
          </div>
          <p className="service-short">{t.services.items[service.id].short}</p>
          <ServiceDetail service={service} />
        </article>
      ))}
    </div>
  );
}

export default function Services({ variant = 'tabs' }) {
  const { t } = useStudio();
  return (
    <Section id="services" className="services" labelledBy="services-title">
      <SectionHeading id="services-title" label={t.services.label} title={t.services.title} intro={t.services.intro}>
        {variant === 'tabs' ? <a className="text-link" href="services.html">{t.services.more} <Icon name="arrow" size={16} /></a> : null}
      </SectionHeading>
      {variant === 'tabs' ? <ServiceTabs /> : <ServiceGrid />}
    </Section>
  );
}
