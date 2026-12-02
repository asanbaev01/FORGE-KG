import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const pages = ['index', 'services', 'work', 'team', 'contact', 'privacy', 'terms'];
const page = name => fileURLToPath(new URL(`./${name}.html`, import.meta.url));
const pagePath = name => (name === 'index' ? '/' : `/${name}.html`);
const escape = value => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Shared <head> tags for every page. Absolute URLs (canonical, og:url, og:image, sitemap)
// are only emitted when SITE_URL is known, so no wrong domain is ever published.
function forgeSeo(siteUrl) {
  const site = siteUrl.replace(/\/+$/, '');
  return {
    name: 'forge-seo',
    transformIndexHtml(html, ctx) {
      const name = path.basename(ctx.filename, '.html');
      const url = site ? site + pagePath(name) : '';
      const image = site ? `${site}/assets/og-image.jpg` : '/assets/og-image.jpg';
      const tags = [
        '<meta name="theme-color" content="#05141d">',
        '<meta name="color-scheme" content="dark">',
        '<meta name="author" content="FORGE KG">',
        '<link rel="icon" type="image/svg+xml" href="/favicon.svg">',
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
        '<link rel="manifest" href="/site.webmanifest">',
        '<link rel="preload" href="/assets/fonts/manrope-800.woff2" as="font" type="font/woff2" crossorigin>',
        '<link rel="preload" href="/assets/fonts/manrope-500.woff2" as="font" type="font/woff2" crossorigin>',
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="FORGE KG">',
        '<meta property="og:locale" content="ru_RU">',
        '<meta property="og:locale:alternate" content="ky_KG">',
        '<meta property="og:locale:alternate" content="en_US">',
        `<meta property="og:image" content="${escape(image)}">`,
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta property="og:image:alt" content="FORGE KG — Global Tech Community">',
        '<meta name="twitter:card" content="summary_large_image">',
        `<meta name="twitter:image" content="${escape(image)}">`,
      ];
      if (url) tags.push(`<link rel="canonical" href="${escape(url)}">`, `<meta property="og:url" content="${escape(url)}">`);
      if (name === 'index') {
        const data = {
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'FORGE KG',
          slogan: 'Develop · Create · Solve',
          description: 'Web development studio from Kyrgyzstan: websites, landing pages, online stores and web interfaces.',
          ...(site ? { url: `${site}/`, logo: `${site}/assets/icon-512.png` } : {}),
          areaServed: 'Worldwide',
          address: { '@type': 'PostalAddress', addressCountry: 'KG' },
          knowsLanguage: ['ru', 'ky', 'en'],
          contactPoint: [
            { '@type': 'ContactPoint', contactType: 'customer service', telephone: '+996501700249', availableLanguage: ['ru', 'ky', 'en'] },
            { '@type': 'ContactPoint', contactType: 'customer service', telephone: '+996999425453', availableLanguage: ['ru', 'ky', 'en'] },
          ],
          sameAs: ['https://t.me/+996501700249', 'https://wa.me/996999425453'],
        };
        tags.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`);
      }
      return html.replace('<!--forge:head-->', tags.join('\n  '));
    },
    generateBundle() {
      const robots = ['User-agent: *', 'Allow: /', ...(site ? ['', `Sitemap: ${site}/sitemap.xml`] : [])].join('\n');
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `${robots}\n` });
      if (!site) {
        this.warn('SITE_URL is not set: canonical URLs and sitemap.xml were skipped. Set SITE_URL=https://your-domain for production builds.');
        return;
      }
      const today = new Date().toISOString().slice(0, 10);
      const urls = pages.map(name => `  <url><loc>${site}${pagePath(name)}</loc><lastmod>${today}</lastmod><priority>${name === 'index' ? '1.0' : ['privacy', 'terms'].includes(name) ? '0.3' : '0.8'}</priority></url>`);
      this.emitFile({
        type: 'asset', fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), forgeSeo(env.SITE_URL || env.VITE_SITE_URL || '')],
    build: {
      target: 'es2022',
      cssCodeSplit: true,
      rolldownOptions: {
        input: Object.fromEntries(pages.map(name => [name, page(name)])),
      },
    },
  };
});
