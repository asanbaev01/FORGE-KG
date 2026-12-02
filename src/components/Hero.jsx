import { useRef } from 'react';
import Planet from './Planet.jsx';
import { useStudio } from '../StudioContext.jsx';
import { Icon } from './Icons.jsx';
import { Button, RichText } from './UI.jsx';

const chips = [
  { label: '</>', className: 'chip-a' },
  { label: 'UI / UX', className: 'chip-b' },
  { label: 'React', className: 'chip-c' },
  { label: 'SEO', className: 'chip-d' },
];

export default function Hero() {
  const { t, requestQuote } = useStudio();
  const stage = useRef(null);

  // Subtle parallax tilt that follows a mouse pointer (not touch, not reduced motion).
  function onPointerMove(event) {
    if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    stage.current?.style.setProperty('--tilt-x', `${(-y * 6).toFixed(2)}deg`);
    stage.current?.style.setProperty('--tilt-y', `${(x * 8).toFixed(2)}deg`);
    stage.current?.style.setProperty('--shift-x', `${(x * 14).toFixed(1)}px`);
    stage.current?.style.setProperty('--shift-y', `${(y * 14).toFixed(1)}px`);
  }
  function onPointerLeave() {
    for (const name of ['--tilt-x', '--tilt-y', '--shift-x', '--shift-y']) stage.current?.style.setProperty(name, '0');
  }

  return (
    <section className="hero" id="top" aria-labelledby="hero-title" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      <div className="hero-bg" aria-hidden="true">
        <div className="hero-grid" />
        <div className="hero-blob blob-1" />
        <div className="hero-blob blob-2" />
        <div className="particles">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--i': i, left: `${5 + (i * 37) % 90}%`, top: `${10 + (i * 53) % 80}%` }} />)}</div>
      </div>
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <div className="hero-badges">
            <span className="status-pill"><i aria-hidden="true" />{t.hero.available}</span>
          </div>
          <p className="hero-eyebrow">{t.hero.eyebrow}</p>
          <h1 id="hero-title"><RichText text={t.hero.title} /></h1>
          <p className="hero-lead">{t.hero.description}</p>
          <div className="hero-actions">
            <Button variant="primary" icon="arrow" onClick={() => requestQuote({})}>{t.hero.primary}</Button>
            <Button href="#projects" variant="ghost">{t.hero.secondary}</Button>
          </div>
          <ul className="hero-highlights">
            {t.hero.highlights.map(item => <li key={item}><Icon name="check" size={16} />{item}</li>)}
          </ul>
        </div>
        <figure className="hero-visual" ref={stage}>
          <div className="hero-visual-inner">
            <Planet />
            {chips.map(chip => <span key={chip.label} className={`float-chip ${chip.className}`} aria-hidden="true">{chip.label}</span>)}
          </div>
          <figcaption>{t.hero.tagline}</figcaption>
        </figure>
      </div>
      <a className="scroll-cue" href="#projects">
        <span className="scroll-mouse" aria-hidden="true"><i /></span>
        <span>{t.hero.scroll}</span>
      </a>
    </section>
  );
}
