import { useEffect, useRef, useState } from 'react';
import { useStudio } from '../StudioContext.jsx';
import { projects } from '../data/projects.js';
import { Icon } from './Icons.jsx';
import { Button, Section, SectionHeading } from './UI.jsx';

const categories = ['all', 'commerce', 'travel', 'business'];
const host = url => new URL(url).hostname.replace('.vercel.app', '');

function ProjectModal({ list, index, onClose, onNavigate }) {
  const { t, language, requestQuote } = useStudio();
  const dialog = useRef(null);
  const project = list[index];

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    if (!element.open) element.showModal();
    document.body.classList.add('modal-open');
    return () => {
      document.body.classList.remove('modal-open');
      if (element.open) element.close();
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = event => {
      if (event.key === 'ArrowRight') onNavigate(1);
      if (event.key === 'ArrowLeft') onNavigate(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onNavigate]);

  function onBackdrop(event) {
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <dialog ref={dialog} className="project-modal" aria-labelledby="project-modal-title"
      onCancel={event => { event.preventDefault(); onClose(); }} onClick={onBackdrop}>
      <div className="project-modal-body" key={project.id} style={{ '--project-color': project.color }}>
        <div className="project-modal-media">
          <img src={project.image} alt={`${project.name} — ${project.type[language]}`} width="1200" height="750" decoding="async" />
        </div>
        <div className="project-modal-content">
          <div className="modal-top">
            <span className="category-chip">{t.portfolio.filters[project.category]}</span>
            <button type="button" className="icon-btn" onClick={onClose} aria-label={t.common.close}><Icon name="close" size={20} /></button>
          </div>
          <p className="project-type">{project.type[language]}</p>
          <h3 id="project-modal-title">{project.name}</h3>
          <p className="modal-label">{t.portfolio.about}</p>
          <p>{project.description[language]}</p>
          <p className="modal-label">{t.portfolio.stack}</p>
          <ul className="tag-list">{project.stack.map(item => <li key={item}>{item}</li>)}</ul>
          <p className="fine">{t.portfolio.stackNote}</p>
          <ul className="tag-list soft">{project.tags[language].map(tag => <li key={tag}>{tag}</li>)}</ul>
          <div className="modal-actions">
            <Button href={project.url} target="_blank" rel="noopener noreferrer" variant="primary" icon="external">
              {t.portfolio.view}<span className="sr-only"> — {t.common.newTab}</span>
            </Button>
            <Button variant="ghost" onClick={() => { onClose(); requestQuote({ project: project.id }); }}>{t.portfolio.similar}</Button>
          </div>
          <div className="modal-nav">
            <button type="button" className="icon-btn" onClick={() => onNavigate(-1)} aria-label={t.portfolio.prev}><Icon name="arrowLeft" size={18} /></button>
            <span>{index + 1} / {list.length}</span>
            <button type="button" className="icon-btn" onClick={() => onNavigate(1)} aria-label={t.portfolio.next}><Icon name="arrow" size={18} /></button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export default function Portfolio({ limit = 0 }) {
  const { t, language } = useStudio();
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState(null);
  const filtered = projects.filter(project => filter === 'all' || project.category === filter);
  const visible = limit && !expanded ? filtered.slice(0, limit) : filtered;
  const count = category => category === 'all' ? projects.length : projects.filter(p => p.category === category).length;

  return (
    <Section id="projects" className="portfolio" labelledBy="projects-title">
      <SectionHeading id="projects-title" label={t.portfolio.label} title={t.portfolio.title} intro={t.portfolio.intro} />
      <div className="portfolio-toolbar" data-reveal>
        <div className="filter-group" role="group" aria-label={t.portfolio.filterLabel}>
          {categories.map(category => (
            <button key={category} type="button" aria-pressed={filter === category} onClick={() => setFilter(category)}>
              {t.portfolio.filters[category]} <span className="count">{count(category)}</span>
            </button>
          ))}
        </div>
        <p className="portfolio-count" aria-live="polite">{t.portfolio.shown}: <b>{filtered.length}</b></p>
      </div>
      <div className="portfolio-grid" key={filter}>
        {visible.map((project, index) => (
          <article className="project-card" key={project.id} style={{ '--i': index % 6, '--project-color': project.color }}>
            <button type="button" className="project-cover" onClick={() => setOpen(filtered.indexOf(project))}
              aria-label={`${t.portfolio.details}: ${project.name}`}>
              <img src={project.image} alt="" width="1200" height="750" loading="lazy" decoding="async" />
              <span className="cover-shade" aria-hidden="true" />
              <span className="cover-chip">{project.type[language]}</span>
              <span className="cover-open" aria-hidden="true"><Icon name="plus" size={20} /></span>
            </button>
            <div className="project-body">
              <div className="project-head">
                <h3>{project.name}</h3>
                <span className="project-host">{host(project.url)}</span>
              </div>
              <p>{project.description[language]}</p>
              <ul className="tag-list">{project.stack.map(item => <li key={item}>{item}</li>)}</ul>
              <div className="project-actions">
                <a className="text-link" href={project.url} target="_blank" rel="noopener noreferrer">
                  {t.portfolio.view} <Icon name="external" size={15} /><span className="sr-only"> — {project.name}, {t.common.newTab}</span>
                </a>
                <button type="button" className="text-link muted" onClick={() => setOpen(filtered.indexOf(project))}>
                  {t.portfolio.details}<span className="sr-only"> — {project.name}</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="portfolio-footer" data-reveal>
        {limit && !expanded && filtered.length > limit
          ? <Button variant="ghost" icon="arrowDown" onClick={() => setExpanded(true)}>{t.portfolio.showAll} ({filtered.length})</Button>
          : null}
        {limit ? <a className="text-link" href="work.html">{t.portfolio.allPage} <Icon name="arrow" size={16} /></a> : null}
        <p className="fine">{t.portfolio.note}</p>
      </div>
      {open !== null && filtered[open]
        ? <ProjectModal list={filtered} index={open} onClose={() => setOpen(null)}
          onNavigate={step => setOpen(current => (current + step + filtered.length) % filtered.length)} />
        : null}
    </Section>
  );
}
