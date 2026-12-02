import { useEffect, useState } from 'react';
import { useStudio } from '../StudioContext.jsx';
import { contacts } from '../data/site.js';
import { TelegramIcon, WhatsAppIcon } from './Icons.jsx';

// Floating messenger shortcuts. Hidden while the hero or the contact section is in view.
export default function MessengerDock() {
  const { t } = useStudio();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const contact = document.getElementById('contact')?.getBoundingClientRect();
      const contactInView = contact && contact.top < window.innerHeight * 0.8 && contact.bottom > 0;
      setVisible(window.scrollY > window.innerHeight * 0.6 && !contactInView);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); };
  }, []);
  return (
    <aside className={`messenger-dock ${visible ? 'show' : ''}`} aria-label={t.dock} inert={!visible}>
      <a className="dock-link telegram" href={contacts.telegram.url} target="_blank" rel="noopener noreferrer" aria-label={`Telegram — ${t.common.newTab}`}>
        <TelegramIcon /><span>Telegram</span>
      </a>
      <a className="dock-link whatsapp" href={contacts.whatsapp.url} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp — ${t.common.newTab}`}>
        <WhatsAppIcon /><span>WhatsApp</span>
      </a>
    </aside>
  );
}
