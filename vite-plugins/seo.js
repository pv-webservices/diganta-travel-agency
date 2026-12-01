// Search-engine files for Google Search Console:
// - a <link rel="canonical"> (and og:url) on every static page
// - sitemap.xml and robots.txt written into the build
// Package and destination detail pages are addressed by ?id=, so their canonical
// is set in the browser (src/pages/package.js, destination.js), and the sitemap
// lists one URL per id straight from the data — new entries appear automatically.
import { SITE_URL } from '../src/config.js';
import { PACKAGES } from '../src/data/packages.js';
import { DESTINATIONS } from '../src/data/destinations.js';

/** Pages whose content depends on ?id= and that are empty without it. */
const ID_PAGES = new Set(['package', 'destination']);

/** Sitemap priority per page; anything not listed gets DEFAULT_PRIORITY. */
const PRIORITY = { index: '1.0', packages: '0.9', destinations: '0.9', contact: '0.8', experiences: '0.8' };
const DEFAULT_PRIORITY = '0.7';
const DETAIL_PRIORITY = '0.8';

/** @param {string} page page name without .html, e.g. "about" */
const pageUrl = (page) => (page === 'index' ? `${SITE_URL}/` : `${SITE_URL}/${page}.html`);

const xmlEscape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** @param {{ loc: string, priority: string }[]} entries @param {string} lastmod */
function sitemapXml(entries, lastmod) {
  const urls = entries.map(({ loc, priority }) =>
    `  <url>\n    <loc>${xmlEscape(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${priority}</priority>\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/** @param {string[]} pageNames every top-level page, e.g. ["index", "about", …] */
export function seo(pageNames) {
  return {
    name: 'seo-files',

    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const page = ctx.path.replace(/^\//, '').replace(/\.html$/, '') || 'index';
        if (ID_PAGES.has(page)) return html;
        const url = pageUrl(page);
        return html.replace('</head>',
          `  <link rel="canonical" href="${url}" />\n  <meta property="og:url" content="${url}" />\n</head>`);
      },
    },

    generateBundle() {
      const entries = [
        ...pageNames.filter((p) => !ID_PAGES.has(p))
          .sort((a, b) => (PRIORITY[b] ?? DEFAULT_PRIORITY).localeCompare(PRIORITY[a] ?? DEFAULT_PRIORITY))
          .map((p) => ({ loc: pageUrl(p), priority: PRIORITY[p] ?? DEFAULT_PRIORITY })),
        ...PACKAGES.map((p) => ({ loc: `${SITE_URL}/package.html?id=${p.id}`, priority: DETAIL_PRIORITY })),
        ...DESTINATIONS.map((d) => ({ loc: `${SITE_URL}/destination.html?id=${d.id}`, priority: DETAIL_PRIORITY })),
      ];
      const lastmod = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in the build machine's time zone
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(entries, lastmod) });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n` });
    },
  };
}
