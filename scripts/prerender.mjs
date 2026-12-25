// Writes finished HTML for the start page and the templates page into dist/,
// plus sitemap.xml. Runs after `vite build` and the SSR build of src/prerender.tsx.
import { appendFileSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const DIST = 'dist';
const SITE = 'https://opensourceitdocs.com';
const { renderAll } = await import(pathToFileURL(join('.ssr', 'prerender.js')).href);

const template = readFileSync(join(DIST, 'index.html'), 'utf8');
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const text = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const setMeta = (html, re, value) => {
  if (!re.test(html)) throw new Error(`prerender: pattern not found in index.html: ${re}`);
  return html.replace(re, (_, a, b) => `${a}${attr(value)}${b}`);
};

const pages = renderAll();
for (const p of pages) {
  const url = SITE + p.path;
  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${text(p.title)}</title>`);
  html = setMeta(html, /(<meta name="description" content=")[^"]*(")/, p.description);
  html = setMeta(html, /(<meta property="og:title" content=")[^"]*(")/, p.title);
  html = setMeta(html, /(<meta property="og:description" content=")[^"]*(")/, p.description);
  html = setMeta(html, /(<meta property="og:url" content=")[^"]*(")/, url);
  if (p.noindex) {
    html = html.replace(/\s*<link rel="canonical"[^>]*>/, '').replace('</head>', '    <meta name="robots" content="noindex">\n  </head>');
  } else {
    html = setMeta(html, /(<link rel="canonical" href=")[^"]*(")/, url);
  }
  const ld = p.jsonLd.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n    ');
  html = html.replace('</head>', `    ${ld}\n  </head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${p.body}</div>`);
  if (!p.app) {
    // The templates page is plain HTML: no app script, so nothing replaces the content.
    html = html.replace(/\s*<script type="module"[^>]*><\/script>/g, '').replace(/\s*<link rel="modulepreload"[^>]*>/g, '');
  }
  const out = p.path === '/' ? join(DIST, 'index.html') : p.path === '/404' ? join(DIST, '404.html') : join(DIST, p.path, 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  console.log(`prerendered ${p.path}`);
}

const today = new Date().toISOString().slice(0, 10);
const listed = pages.filter((p) => !p.noindex);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${listed.map((p) => `  <url>\n    <loc>${SITE}${p.path}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${p.path === '/' ? '1.0' : '0.8'}</priority>\n  </url>`).join('\n')}
</urlset>
`;
writeFileSync(join(DIST, 'sitemap.xml'), sitemap);
console.log(`sitemap.xml with ${listed.length} pages`);

// Test copies on Netlify (the staging branch, previews) ask search engines to stay away.
if (process.env.NETLIFY && process.env.CONTEXT !== 'production') {
  appendFileSync(join(DIST, '_headers'), '\n/*\n  X-Robots-Tag: noindex\n');
  console.log('test copy: search engines are asked not to list it');
}
