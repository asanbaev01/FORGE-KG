import { useEffect, useRef, useState } from 'react';
import { useStudio } from '../StudioContext.jsx';
import { contactEndpoint, contacts } from '../data/site.js';
import { services } from '../data/services.js';
import { projects } from '../data/projects.js';
import { decodeConfig, describeConfig } from '../lib/domain.js';
import { emptyInquiry, formatInquiry, LIMITS, looksLikeSpam, normalizeInquiry, submitInquiry, validateInquiry } from '../lib/inquiry.js';
import { Icon, TelegramIcon, WhatsAppIcon } from './Icons.jsx';
import { Button, Section, SectionHeading } from './UI.jsx';

const typeIds = [...services.map(service => service.id), 'other'];
const order = ['name', 'email', 'phone', 'type', 'message', 'consent'];

// Builds the editable context line for a "discuss this" request.
function contextLine(request, t) {
  const parts = [];
  if (request.project) {
    const project = projects.find(item => item.id === request.project);
    if (project) parts.push(`${t.contact.inquiry.similar} ${project.name} (${project.url}).`);
  }
  if (request.pkg && t.pricing.packages[request.pkg]) parts.push(`${t.contact.form.package}: ${t.pricing.packages[request.pkg].name}.`);
  if (request.config) parts.push(`${t.calculator.summary}: ${describeConfig(request.config, t.calculator)}.`);
  return parts.join(' ');
}

function readUrlRequest() {
  const params = new URLSearchParams(location.search);
  const request = {};
  if (typeIds.includes(params.get('type'))) request.type = params.get('type');
  if (['starter', 'business', 'premium', 'custom'].includes(params.get('package'))) request.pkg = params.get('package');
  if (projects.some(project => project.id === params.get('project'))) request.project = params.get('project');
  const config = decodeConfig(params.get('calc'));
  if (config) request.config = config;
  return Object.keys(request).length ? request : null;
}

function Field({ id, label, required, error, hint, children, full }) {
  const { t } = useStudio();
  return (
    <div className={`field ${full ? 'full' : ''} ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}{required ? <span className="req" aria-hidden="true"> *</span> : null}{required ? <span className="sr-only"> ({t.contact.form.required})</span> : null}</label>
      {children}
      {hint && !error ? <p className="field-hint" id={`${id}-hint`}>{hint}</p> : null}
      <p className="field-error" id={`${id}-error`} aria-live="polite">{error ? <><Icon name="alert" size={14} />{error}</> : null}</p>
    </div>
  );
}

function InquiryForm() {
  const { t, prefill } = useStudio();
  const f = t.contact.form;
  const [draft, setDraft] = useState(emptyInquiry);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | success | messenger | error
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const startedAt = useRef(Date.now());
  const form = useRef(null);
  const statusBox = useRef(null);
  const applied = useRef(null);

  // Apply a pending request (from URL on contact.html, or from a CTA on the same page).
  useEffect(() => {
    const request = prefill || (applied.current ? null : readUrlRequest());
    const key = prefill ? prefill.nonce : 'url';
    if (!request || applied.current === key) return;
    applied.current = key;
    const line = contextLine(request, t);
    setStatus('idle');
    setDraft(previous => ({
      ...previous,
      type: request.type || previous.type,
      message: line && !previous.message.includes(line) ? `${line}\n${previous.message}`.trim() : previous.message,
    }));
  }, [prefill, t]);

  useEffect(() => {
    if (status !== 'idle' && status !== 'sending') statusBox.current?.focus();
  }, [status]);

  function update(event) {
    const { name, type, value, checked } = event.target;
    setDraft(previous => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name] || ((name === 'email' || name === 'phone') && errors.email === 'contact')) {
      setErrors(previous => {
        const next = { ...previous };
        delete next[name];
        if (name === 'phone' && next.email === 'contact') delete next.email;
        return next;
      });
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (status === 'sending') return;
    const nextErrors = validateInquiry(draft, { types: typeIds });
    setErrors(nextErrors);
    const first = order.find(key => nextErrors[key]);
    if (first) {
      form.current.elements.namedItem(first)?.focus();
      return;
    }
    const clean = normalizeInquiry(draft);
    const labels = {
      title: t.contact.inquiry.title, name: f.name, email: f.email, phone: f.phone, type: f.type, budget: f.budget,
      typeName: clean.type === 'other' ? f.other : t.services.items[clean.type]?.title,
      budgetName: clean.budget !== '' ? f.budgets[Number(clean.budget)] : '',
    };
    const text = formatInquiry(clean, labels);
    setMessage(text);

    // Spam: silently "succeed" without sending anything.
    if (looksLikeSpam(draft, startedAt.current)) { setStatus('success'); return; }

    setStatus('sending');
    if (!contactEndpoint) {
      await new Promise(resolve => setTimeout(resolve, 450));
      setStatus('messenger');
      return;
    }
    try {
      await submitInquiry({
        ...clean,
        typeName: labels.typeName,
        budgetName: labels.budgetName,
        language: document.documentElement.lang,
        page: location.pathname,
        website: draft.website,
        elapsed: Date.now() - startedAt.current,
      }, { endpoint: contactEndpoint });
      setStatus('success');
    } catch {
      setStatus('error');
    }
  }

  function reset() {
    setDraft(emptyInquiry());
    setErrors({});
    setStatus('idle');
    startedAt.current = Date.now();
    requestAnimationFrame(() => form.current?.elements.namedItem('name')?.focus());
  }

  async function copy() {
    try { await navigator.clipboard.writeText(message); setCopied(true); setTimeout(() => setCopied(false), 2200); }
    catch { setCopied(false); }
  }

  const errorText = key => errors[key] ? t.contact.errors[errors[key]] : '';
  const describe = (id, hint) => [errors[id] ? `${id}-error` : '', hint ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined;

  if (status === 'success' || status === 'messenger' || status === 'error') {
    const states = t.contact.states;
    const title = status === 'success' ? states.successTitle : status === 'messenger' ? states.messengerTitle : states.errorTitle;
    const text = status === 'success' ? states.successText : status === 'messenger' ? states.messengerText : states.errorText;
    return (
      <div className={`form-status glass ${status}`} ref={statusBox} tabIndex={-1} role={status === 'error' ? 'alert' : 'status'}>
        <span className="status-icon" aria-hidden="true"><Icon name={status === 'error' ? 'alert' : 'check'} size={28} /></span>
        <h3>{title}</h3>
        <p>{text}</p>
        {status === 'messenger' ? <pre className="message-preview">{message}</pre> : null}
        <div className="status-actions">
          {status === 'messenger' || status === 'error' ? <>
            <Button variant="primary" href={`${contacts.whatsapp.url}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon size={18} /> WhatsApp<span className="sr-only"> — {t.common.newTab}</span>
            </Button>
            <Button variant="ghost" href={contacts.telegram.url} target="_blank" rel="noopener noreferrer" onClick={copy}>
              <TelegramIcon size={18} /> Telegram<span className="sr-only"> — {t.common.newTab}</span>
            </Button>
            <Button variant="ghost" icon={copied ? 'check' : 'copy'} onClick={copy}>{copied ? states.copied : states.copy}</Button>
          </> : null}
          {status === 'error' ? <Button variant="ghost" icon="refresh" onClick={() => setStatus('idle')}>{states.retry}</Button> : null}
          {status === 'messenger' ? <Button variant="link" onClick={() => setStatus('idle')}>{states.edit}</Button> : null}
          {status === 'success' ? <Button variant="ghost" onClick={reset}>{states.again}</Button> : null}
        </div>
        <span className="sr-only" aria-live="polite">{copied ? states.copied : ''}</span>
      </div>
    );
  }

  const hasErrors = Object.keys(errors).length > 0;
  return (
    <form className="contact-form glass" ref={form} noValidate onSubmit={submit} aria-labelledby="form-title" aria-busy={status === 'sending'}>
      <h3 id="form-title">{f.title}</h3>
      {hasErrors ? <p className="form-summary" role="alert"><Icon name="alert" size={16} />{t.contact.errors.summary}</p> : null}
      <div className="form-grid">
        <Field id="name" label={f.name} required error={errorText('name')} full>
          <input id="name" name="name" type="text" autoComplete="name" maxLength={LIMITS.name} required
            placeholder={f.namePlaceholder} value={draft.name} onChange={update}
            aria-invalid={Boolean(errors.name)} aria-describedby={describe('name')} />
        </Field>
        <Field id="email" label={f.email} error={errorText('email')} hint={f.contactHint}>
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={LIMITS.email}
            placeholder={f.emailPlaceholder} value={draft.email} onChange={update}
            aria-invalid={Boolean(errors.email)} aria-describedby={describe('email', true)} />
        </Field>
        <Field id="phone" label={f.phone} error={errorText('phone')}>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={LIMITS.phone}
            placeholder={f.phonePlaceholder} value={draft.phone} onChange={update}
            aria-invalid={Boolean(errors.phone)} aria-describedby={describe('phone')} />
        </Field>
        <Field id="type" label={f.type} required error={errorText('type')}>
          <div className="select-wrap">
            <select id="type" name="type" required value={draft.type} onChange={update}
              aria-invalid={Boolean(errors.type)} aria-describedby={describe('type')}>
              <option value="" disabled>{f.typePlaceholder}</option>
              {services.map(service => <option key={service.id} value={service.id}>{t.services.items[service.id].title}</option>)}
              <option value="other">{f.other}</option>
            </select>
          </div>
        </Field>
        <Field id="budget" label={f.budget}>
          <div className="select-wrap">
            <select id="budget" name="budget" value={draft.budget} onChange={update}>
              <option value="">{f.budgetPlaceholder}</option>
              {f.budgets.map((label, index) => <option key={label} value={String(index)}>{label}</option>)}
            </select>
          </div>
        </Field>
        <Field id="message" label={f.message} required error={errorText('message')} full>
          <textarea id="message" name="message" rows={5} maxLength={LIMITS.message} required
            placeholder={f.messagePlaceholder} value={draft.message} onChange={update}
            aria-invalid={Boolean(errors.message)} aria-describedby={describe('message')} />
          <span className="char-count" aria-hidden="true">{draft.message.length} / {LIMITS.message}</span>
        </Field>
        {/* Honeypot: invisible to people, tempting for bots. */}
        <div className="hp" aria-hidden="true">
          <label htmlFor="website">{f.honeypot}</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={draft.website} onChange={update} />
        </div>
        <div className={`field full consent ${errors.consent ? 'has-error' : ''}`}>
          <label className="checkbox">
            <input type="checkbox" name="consent" checked={draft.consent} onChange={update} required
              aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? 'consent-error' : undefined} />
            <span className="box" aria-hidden="true"><Icon name="check" size={14} strokeWidth={2.4} /></span>
            <span>{f.consent} <a href="privacy.html" target="_blank" rel="noopener">{f.consentLink}</a> <span className="req" aria-hidden="true">*</span></span>
          </label>
          <p className="field-error" id="consent-error" aria-live="polite">{errors.consent ? <><Icon name="alert" size={14} />{t.contact.errors.consent}</> : null}</p>
        </div>
      </div>
      <button className={`btn btn-primary btn-submit ${status === 'sending' ? 'is-loading' : ''}`} type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? <><span className="spinner" aria-hidden="true" /><span>{f.sending}</span></> : <><span>{f.submit}</span><Icon name="arrow" size={18} /></>}
      </button>
      <span className="sr-only" aria-live="assertive">{status === 'sending' ? f.sending : ''}</span>
    </form>
  );
}

export default function Contact({ showHeading = true }) {
  const { t } = useStudio();
  return (
    <Section id="contact" className="contact" labelledBy={showHeading ? 'contact-title' : 'form-title'}>
      {showHeading ? <SectionHeading id="contact-title" label={t.contact.label} title={t.contact.title} intro={t.contact.intro} /> : null}
      <div className="contact-grid">
        <aside className="contact-aside" data-reveal>
          <p className="aside-title">{t.contact.direct}</p>
          <a className="channel-card telegram" href={contacts.telegram.url} target="_blank" rel="noopener noreferrer">
            <span className="channel-icon" aria-hidden="true"><TelegramIcon size={22} /></span>
            <span className="channel-text"><b>Telegram</b><span>{contacts.telegram.label}</span><small>{t.contact.telegram}</small></span>
            <Icon name="external" size={16} /><span className="sr-only">{t.common.newTab}</span>
          </a>
          <a className="channel-card whatsapp" href={contacts.whatsapp.url} target="_blank" rel="noopener noreferrer">
            <span className="channel-icon" aria-hidden="true"><WhatsAppIcon size={22} /></span>
            <span className="channel-text"><b>WhatsApp</b><span>{contacts.whatsapp.label}</span><small>{t.contact.whatsapp}</small></span>
            <Icon name="external" size={16} /><span className="sr-only">{t.common.newTab}</span>
          </a>
          <details className="qr-card">
            <summary><Icon name="plus" size={16} />{t.contact.qr}</summary>
            <img src="assets/telegram-qr.png" width="173" height="206" loading="lazy" alt={`${t.contact.qr}: ${contacts.telegram.label}`} />
          </details>
          <ul className="contact-facts">
            <li><Icon name="pin" size={18} />{t.contact.location}</li>
            <li><Icon name="clock" size={18} />{t.contact.response}</li>
          </ul>
        </aside>
        <div className="contact-main" data-reveal>
          <InquiryForm />
        </div>
      </div>
    </Section>
  );
}
