// Verified contact data taken from the existing FORGE KG site. Do not add contacts that are not real.
export const contacts = {
  telegram: { url: 'https://t.me/+996501700249', label: '+996 501 700 249' },
  whatsapp: { url: 'https://wa.me/996999425453', label: '+996 999 42 54 53' },
  // email: { url: 'mailto:hello@example.com', label: 'hello@example.com' }, // add a real address when available
};

// Social profiles. Add real URLs only, e.g. { id: 'instagram', label: 'Instagram', url: 'https://instagram.com/...' }.
export const socials = [
  { id: 'telegram', label: 'Telegram', url: contacts.telegram.url },
  { id: 'whatsapp', label: 'WhatsApp', url: contacts.whatsapp.url },
];

// Optional backend for the contact form (see README and api/contact.js).
// When unset, the form prepares a message the visitor sends via WhatsApp / Telegram.
export const contactEndpoint = import.meta.env?.VITE_CONTACT_ENDPOINT || '';
