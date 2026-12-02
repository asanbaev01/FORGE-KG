import { useStudio } from '../StudioContext.jsx';
import { estimateScope } from '../lib/domain.js';
import { Icon } from './Icons.jsx';
import { Button, Section, SectionHeading } from './UI.jsx';

export default function Calculator() {
  const { t, config, setConfig, requestQuote } = useStudio();
  const c = t.calculator;
  const estimate = estimateScope(config);

  function choose(key, value) { setConfig(previous => ({ ...previous, [key]: value })); }
  function toggleFeature(index, checked) {
    setConfig(previous => ({
      ...previous,
      features: checked ? [...new Set([...previous.features, index])] : previous.features.filter(item => item !== index),
    }));
  }

  return (
    <Section id="calculator" className="calculator" labelledBy="calc-title">
      <SectionHeading id="calc-title" label={c.label} title={c.title} intro={c.intro} />
      <div className="calc" data-reveal>
        <div className="calc-controls glass">
          {[['niche', c.niche, c.nicheNames], ['format', c.format, c.formatNames]].map(([key, label, options]) => (
            <fieldset key={key}>
              <legend>{label}</legend>
              <div className="segmented">
                {options.map((option, index) => (
                  <button type="button" key={option} aria-pressed={config[key] === index} onClick={() => choose(key, index)}>{option}</button>
                ))}
              </div>
            </fieldset>
          ))}
          <fieldset>
            <legend>{c.features}</legend>
            <div className="feature-list">
              {c.featureNames.map((feature, index) => (
                <label className="checkbox feature" key={feature}>
                  <input type="checkbox" checked={config.features.includes(index)} onChange={event => toggleFeature(index, event.target.checked)} />
                  <span className="box" aria-hidden="true"><Icon name="check" size={14} strokeWidth={2.4} /></span>
                  <span>{feature}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <aside className="calc-summary" aria-live="polite" aria-atomic="true">
          <h3>{c.summary}</h3>
          <dl>
            <div><dt>{c.niche}</dt><dd>{c.nicheNames[config.niche]}</dd></div>
            <div><dt>{c.format}</dt><dd>{c.formatNames[config.format]}</dd></div>
            <div><dt>{c.scope}</dt><dd>{estimate.pages} {c.pages}</dd></div>
          </dl>
          <p className="calc-features">{config.features.length ? config.features.map(index => c.featureNames[index]).join(' · ') : c.base}</p>
          <p className="meta-label">{c.estimated}</p>
          <p className="calc-time">{estimate.minimum}–{estimate.maximum} <small>{c.weeks}</small></p>
          <Button variant="primary" icon="arrow" onClick={() => requestQuote({ type: config.format ? 'corporate' : 'landing', config })}>{c.cta}</Button>
          <p className="fine">{c.note}</p>
        </aside>
      </div>
    </Section>
  );
}
