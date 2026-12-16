import { readFile } from 'node:fs/promises';
import { setDefaultResultOrder } from 'node:dns';
import { launch } from './browser.mjs';

setDefaultResultOrder('ipv4first');
const origin = 'http://localhost:8080';
const planned = process.argv.includes('--compare-local')
  ? JSON.parse(await readFile('.local/qa/rank-changes.json', 'utf8')) : null;
const routes = ['/', '/offerings/', '/portfolio/', '/contact/'];
const titles = new Set();
const descriptions = new Set();
const browser = await launch();
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  await page.route('**/*', route => route.abort());
  for (const route of routes) {
    const url = origin + route;
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(60000) });
    if (response.status !== 200) throw Error('HTTP error: ' + route);
    // Inspect the server response without executing scripts or loading assets from the page.
    const result = await page.evaluate(({ html, url }) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const items = selector => [...doc.querySelectorAll(selector)];
      const value = selector => items(selector).length === 1 ? doc.querySelector(selector).content : '';
      const og = property => value('meta[property="og:' + property + '"]');
      const title = items('title').length === 1 ? doc.title : '';
      const description = value('meta[name=description]');
      const canonical = items('link[rel=canonical]');
      const graph = items('script[type="application/ld+json"]').flatMap(script => {
        const obj = JSON.parse(script.textContent);
        return obj['@graph'] || [obj];
      });
      return {
        title, description,
        canonical: canonical.length === 1 && canonical[0].getAttribute('href') === url,
        social: og('title') === title && og('description') === description && og('url') === url && !!og('image'),
        schema: graph.length > 0, headings: items('h1').length
      };
    }, { html: await response.text(), url });
    const expected = planned?.[route];
    if (!result.title || !result.description || !result.canonical || !result.social || !result.schema ||
        (planned && (expected?.rank_math_title !== result.title || expected?.rank_math_description !== result.description))) {
      throw Error('Review SEO output for ' + route);
    }
    titles.add(result.title);
    descriptions.add(result.description);
    console.log(route, 'SEO OK, title / description lengths:', result.title.length, result.description.length,
      'H1:', result.headings);
  }
  if (titles.size !== routes.length || descriptions.size !== routes.length) throw Error('Duplicate SEO fields');
  console.log('Four distinct titles and descriptions' + (planned ? ' match the local settings.' : '.'));
} finally {
  await browser.close();
}
