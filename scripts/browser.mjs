import { createRequire } from 'node:module';

// Optional QA tools stay out of the WordPress installation and CI.
const qa = createRequire(new URL('../.local/qa/package.json', import.meta.url));
const { chromium } = qa('playwright');
const axe = qa('axe-core');

export async function launch() {
  return chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--disable-background-networking', '--no-proxy-server', '--disable-quic',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'
    ]
  });
}

export async function isolatedPage(browser, origin, width, height) {
  if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) throw Error('Expected loopback origin');
  const context = await browser.newContext({
    viewport: { width, height }, locale: 'ru-RU', deviceScaleFactor: 1,
    isMobile: width <= 480, hasTouch: width <= 480, serviceWorkers: 'block',
    acceptDownloads: false, reducedMotion: 'reduce'
  });
  const blocked = [];
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin || request.method() !== 'GET') {
      blocked.push({ type: request.resourceType(), host: url.hostname, method: request.method() });
      return route.abort('blockedbyclient');
    }
    // Intercept redirects before the browser can issue an unhandled follow-up request.
    const response = await route.fetch({ maxRedirects: 0, timeout: 60000 }).catch(() => null);
    if (!response) {
      blocked.push({ type: request.resourceType(), failed: true });
      return route.abort('failed');
    }
    if (response.status() >= 300 && response.status() < 400) {
      blocked.push({ type: request.resourceType(), status: response.status() });
      return route.abort('blockedbyclient');
    }
    return route.fulfill({ response });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  return { page, context, blocked };
}

export async function checkAccessibility(page) {
  await page.addScriptTag({ content: axe.source });
  return page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
    });
    const summarize = items => Object.fromEntries(items.map(item => [item.id, item.nodes.length]));
    return {
      violations: summarize(result.violations), incomplete: summarize(result.incomplete),
      details: result.violations.map(({ id, nodes }) => ({
        id, nodes: nodes.map(({ target, any }) => ({ target, data: any.map(a => a.data) }))
      }))
    };
  });
}

export async function revealImages(page) {
  await page.evaluate(async () => {
    const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const height = document.documentElement.scrollHeight;
    for (let y = 0; y < height; y += innerHeight * 0.75) {
      scrollTo({ top: y, behavior: 'instant' });
      await frame();
    }
    scrollTo({ top: 0, behavior: 'instant' });
    await document.fonts.ready;
    const visible = [...document.images].filter(img => img.getClientRects().length);
    await Promise.race([
      Promise.all(visible.map(img => img.decode().catch(() => null))),
      new Promise(resolve => setTimeout(resolve, 10000))
    ]);
    await frame();
  });
}
