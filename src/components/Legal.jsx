import { useStudio } from '../StudioContext.jsx';
import { PageHead, RichText } from './UI.jsx';

export default function Legal({ kind }) {
  const { t } = useStudio();
  const doc = t.legal[kind];
  return <>
    <PageHead label={t.meta.pages[kind]} title={doc.title} description={doc.intro} />
    <section className="section legal">
      <div className="wrap legal-wrap">
        <p className="legal-updated">{t.legal.updated}</p>
        {doc.sections.map(([title, text], index) => (
          <article key={title} data-reveal>
            <h2><span className="num">{String(index + 1).padStart(2, '0')}</span><RichText text={title} /></h2>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </section>
  </>;
}
