# FORGE KG — website

Multilingual (RU / KY / EN) website of the FORGE KG web development studio.
React 19 + Vite 8, multi-page build, no UI or animation libraries.

## Run

```bash
npm ci          # first time only (or double-click START.cmd on Windows)
npm run dev     # http://127.0.0.1:4173
npm test        # unit tests (node:test)
npm run lint    # ESLint
npm run build   # production build → dist/
npm run preview # serve the production build
node serve.mjs  # minimal static server for dist/ (PORT=4180 node serve.mjs)
```

Node.js ≥ 22.12 is required.

## Pages

| File            | Content                                                                 |
|-----------------|-------------------------------------------------------------------------|
| `index.html`    | Hero, projects, services, about, process, why us, tech, team, testimonials, packages, FAQ, contact |
| `services.html` | All 10 services in detail, scope calculator, packages, process, FAQ     |
| `work.html`     | Full portfolio with filters and project details                         |
| `team.html`     | Team, about, why us                                                     |
| `contact.html`  | Contact form + messengers, FAQ (accepts `?type=`, `?package=`, `?project=`, `?calc=`) |
| `privacy.html`, `terms.html` | Privacy Policy, Terms of Service                           |

## Where to edit content

| What                         | File |
|------------------------------|------|
| All texts (3 languages)      | `src/i18n/ru.js`, `src/i18n/ky.js`, `src/i18n/en.js` — identical structure, checked by `tests/i18n.test.js` |
| Contacts / social links      | `src/data/site.js` (only real contacts) |
| Portfolio                    | `src/data/projects.js` + images in `public/assets/projects/` (WebP, ≤1200px) |
| Team                         | `src/data/team.js` (photos: `public/assets/team/…`, links: real profiles only) |
| Package prices               | `src/data/pricing.js` → `price: '$400'` shows "from $400"; `null` shows "Price on request" |
| Testimonials                 | texts in `src/i18n/*.js → testimonials.items`, flags in `src/data/testimonials.js` (`sample: false` removes the "Sample" badge) |
| Technologies                 | `src/data/technologies.js` (`core` = proven in projects, `available` = offered on request) |
| Services (icons, tech tags)  | `src/data/services.js` |
| Design system                | `src/styles/forge.css` (tokens at the top) |

Russian is the default language. The choice is saved in `localStorage` (`forge-language`);
`?lang=en` / `?lang=ky` in a URL forces a language. KY and EN dictionaries are loaded on demand.

## Contact form

Validation (name, email **or** phone, project type, description ≥ 20 chars, consent),
honeypot field + minimum fill time against spam, loading / success / error states.

* **Without a backend (default):** the form prepares the message and the visitor sends it via
  WhatsApp or Telegram (copy button included). Nothing is stored.
* **With a backend:** set `VITE_CONTACT_ENDPOINT` (see `.env.example`). The form POSTs JSON to it.
  * `api/contact.js` is a ready serverless function (Vercel/Netlify style) that re-validates,
    rate-limits and forwards requests to a Telegram chat. Configure on the hosting side:
    `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (and optionally `ALLOWED_ORIGIN`), then set
    `VITE_CONTACT_ENDPOINT=/api/contact`.
  * Any form service that accepts JSON (e.g. Formspree) also works.

Never put secrets in `VITE_*` variables — they are public.

## SEO

Every page has its own title/description, Open Graph and Twitter Card tags; the home page has
Organization JSON-LD. Build with the real domain to also get canonical URLs, absolute `og:url`
/ `og:image` and `sitemap.xml`:

```bash
SITE_URL=https://your-domain npm run build
```

`robots.txt`, favicon, Apple touch icon and web manifest are generated/included automatically.

## Deploy

`dist/` is a static site: any static host works (Vercel, Netlify, GitHub Pages, Nginx).
On Vercel, `api/contact.js` is picked up as a serverless function automatically.

## Assets

* `public/assets/forge-original.jpg` — original logo; `forge-logo-hd.png` — upscaled version.
* `public/assets/og-image.jpg` — social sharing card (1200×630) made from the original logo.
* `public/assets/fonts/` — Manrope (with added Kyrgyz Ң/ң glyphs) and Space Grotesk, WOFF2 subsets. SIL OFL.
* `public/assets/earth-day.webp` — planet texture, see `public/assets/CREDITS.txt`.
