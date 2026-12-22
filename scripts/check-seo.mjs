// Checks the built site for SEO mistakes. Run after a build: npm run seo
// Errors stop the deploy; warnings are only printed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, languages } from '../src/content.mjs';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '_site');
const URL_ROOT = `https://${site.domain}/`;
const errors = [];
const warnings = [];

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], decode(m[2])]));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((m) => attrs(m[0]));
// A site path such as "el/shop/" or "media/x.webp" -> does the file exist?
const exists = (rel) => {
  const file = path.join(OUT, rel);
  return fs.existsSync(file) && (!fs.statSync(file).isDirectory() || fs.existsSync(path.join(file, 'index.html')));
};
const local = (url) => decodeURIComponent(url.slice(URL_ROOT.length));

const files = fs.readdirSync(OUT, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
const pages = files.map((f) => {
  const html = fs.readFileSync(path.join(OUT, f), 'utf8');
  const rel = f.split(path.sep).join('/').replace(/index\.html$/, '');
  const metas = tags(html, 'meta');
  const meta = (k) => metas.find((m) => m.name === k || m.property === k)?.content;
  return { rel, html, meta, links: tags(html, 'link'), noindex: /noindex/.test(meta('robots') || '') };
});
const byRel = new Map(pages.map((p) => [p.rel, p]));
const sitemap = [...fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => local(m[1]));
const seen = { title: new Map(), description: new Map() };

for (const p of pages) {
  const name = `/${p.rel}`;
  const err = (m) => errors.push(`${name}: ${m}`);
  const warn = (m) => warnings.push(`${name}: ${m}`);

  // Every internal link and image must exist (404.html uses absolute paths, so skip it).
  if (p.rel !== '404.html') {
    const urls = [...tags(p.html, 'a').map((a) => a.href), ...tags(p.html, 'img').map((i) => i.src)];
    for (const u of new Set(urls.filter(Boolean))) {
      const to = new URL(u, URL_ROOT + p.rel);
      if (to.href.startsWith(URL_ROOT) && !exists(local(to.origin + to.pathname))) err(`broken link ${u}`);
    }
  }
  if (p.noindex) {
    if (sitemap.includes(p.rel)) err('is noindex but listed in the sitemap');
    continue;
  }
  if (!sitemap.includes(p.rel)) err('is missing from the sitemap');

  const title = decode(p.html.match(/<title>([^<]*)<\/title>/)?.[1] || '');
  const description = p.meta('description') || '';
  for (const [kind, text] of Object.entries({ title, description })) {
    if (!text) err(`has no ${kind}`);
    else if (seen[kind].has(text)) err(`has the same ${kind} as /${seen[kind].get(text)}`);
    else seen[kind].set(text, p.rel);
  }
  if (title.length > 80) warn(`title is long (${title.length} characters)`);
  if (description.length < 70 || description.length > 170) warn(`description is ${description.length} characters (aim for 70 to 170)`);

  const h1 = (p.html.match(/<h1\b/g) || []).length;
  if (h1 !== 1) err(`has ${h1} <h1> headings instead of 1`);
  if (p.links.find((l) => l.rel === 'canonical')?.href !== URL_ROOT + p.rel) err('has a wrong or missing canonical address');

  for (const lang of [...languages, 'x-default']) {
    const alt = p.links.find((l) => l.rel === 'alternate' && l.hreflang === lang)?.href;
    const target = alt && byRel.get(local(alt));
    if (!target) err(`has no ${lang} version`);
    else if (!target.links.some((l) => l.hreflang && l.href === URL_ROOT + p.rel)) err(`its ${lang} version does not link back`);
  }

  const og = p.meta('og:image');
  if (!og || !exists(local(og))) err('has no share image (og:image)');
  if (tags(p.html, 'img').some((i) => i.src && i.alt === undefined)) err('has an image without alt text');

  const ld = [...p.html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
  if (!ld.length) err('has no structured data');
  for (const [, json] of ld) {
    try { JSON.parse(json); } catch { err('has broken structured data'); }
  }
}

warnings.forEach((w) => console.warn(`! ${w}`));
errors.forEach((e) => console.error(`x ${e}`));
console.log(`SEO check: ${pages.length} pages, ${errors.length} errors, ${warnings.length} warnings`);
if (errors.length) process.exit(1);
