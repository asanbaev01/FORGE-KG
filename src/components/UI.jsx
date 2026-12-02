import { Fragment } from 'react';
import { Icon } from './Icons.jsx';

// Renders the two supported editorial tags (<span>, <br>) as React elements — never as raw HTML.
export function RichText({ text = '' }) {
  const pieces = String(text).split(/(<span>[\s\S]*?<\/span>)/g);
  const lines = value => value.split(/<br\s*\/?>/i).map((line, index) => (
    <Fragment key={index}>{index > 0 ? <br /> : null}{line}</Fragment>
  ));
  return pieces.map((piece, index) => piece.startsWith('<span>')
    ? <span className="accent" key={index}>{lines(piece.slice(6, -7))}</span>
    : <Fragment key={index}>{lines(piece)}</Fragment>);
}

export function plainText(text = '') {
  return String(text).replace(/<br\s*\/?>/gi, ' ').replace(/<\/?span>/g, '').replace(/\s+/g, ' ').trim();
}

export function Button({ children, variant = 'ghost', icon, className = '', as, ...props }) {
  const Tag = as || (props.href ? 'a' : 'button');
  const extra = Tag === 'button' && !props.type ? { type: 'button' } : {};
  return (
    <Tag className={`btn btn-${variant} ${className}`} {...extra} {...props}>
      <span>{children}</span>{icon ? <Icon name={icon} size={18} /> : null}
    </Tag>
  );
}

export function Eyebrow({ children }) {
  return <p className="eyebrow"><i aria-hidden="true" />{children}</p>;
}

export function SectionHeading({ label, title, intro, id, align = 'split', children }) {
  return (
    <header className={`section-heading ${align}`} data-reveal>
      <div>
        <Eyebrow>{label}</Eyebrow>
        <h2 id={id}><RichText text={title} /></h2>
      </div>
      {intro || children ? <div className="section-intro">{intro ? <p>{intro}</p> : null}{children}</div> : null}
    </header>
  );
}

export function Section({ id, className = '', labelledBy, children }) {
  return (
    <section id={id} className={`section ${className}`} aria-labelledby={labelledBy}>
      <div className="wrap">{children}</div>
    </section>
  );
}

export function PageHead({ label, title, description }) {
  return (
    <section className="page-head">
      <div className="page-head-glow" aria-hidden="true" />
      <div className="wrap" data-reveal>
        <Eyebrow>{label}</Eyebrow>
        <h1><RichText text={title} /></h1>
        {description ? <p>{description}</p> : null}
      </div>
    </section>
  );
}
