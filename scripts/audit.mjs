import { mkdir, writeFile } from 'node:fs/promises';
import { checkAccessibility, isolatedPage, launch, revealImages } from './browser.mjs';

const origin = 'http://localhost:8080';
const routes = ['/', '/offerings/', '/portfolio/', '/contact/'];
const reports = '.local/audit';
const shots = 'docs/screenshots/before';
await Promise.all([reports, shots].map(path => mkdir(path, { recursive: true })));
const browser = await launch();

async function inspect(path, width) {
  const name = (path.split('/')[1] || 'home') + '-' + width;
  const { page, context, blocked } = await isolatedPage(browser, origin, width, width === 390 ? 844 : 900);
  const errors = [];
  page.on('response', r => {
    if (r.status() >= 400) errors.push({ status: r.status(), path: new URL(r.url()).pathname });
  });
  try {
    const response = await page.goto(origin + path, { waitUntil: 'load' });
    if (response?.status() !== 200 || page.url() !== origin + path) throw Error('Unexpected page: ' + path);
    await page.waitForLoadState('networkidle');
    await revealImages(page);
    await page.waitForLoadState('networkidle');
    // Let layouts that reveal images on scroll finish before returning to the top.
    await page.evaluate(async () => {
      const visible = [...document.querySelectorAll('main img')].filter(i => i.getClientRects().length);
      for (const img of visible) {
        img.scrollIntoView({ block: 'center', behavior: 'instant' });
        await new Promise(resolve => setTimeout(resolve, 125));
      }
      await new Promise(resolve => setTimeout(resolve, 700));
      scrollTo({ top: 0, behavior: 'instant' });
    });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    if (blocked.some(b => b.failed)) throw Error('Local request failed: ' + name);
    await page.screenshot({ path: shots + '/' + name + '.png', fullPage: true });
    const data = await page.evaluate(() => {
      const all = selector => [...document.querySelectorAll(selector)];
      const visible = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
      const images = all('img');
      const nav = performance.getEntriesByType('navigation')[0];
      const resources = performance.getEntriesByType('resource').filter(r => new URL(r.name).origin === location.origin);
      return {
        h1: all('h1').length, h2: all('h2').length, titleLength: document.title.length,
        descriptionLength: document.querySelector('meta[name=description]')?.content.length ?? 0,
        selfCanonical: document.querySelector('link[rel=canonical]')?.href === location.href,
        width: innerWidth, height: document.documentElement.scrollHeight,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        images: images.length, visibleImages: images.filter(visible).length,
        missingAlt: images.filter(i => !i.hasAttribute('alt')).length,
        emptyAlt: images.filter(i => i.hasAttribute('alt') && !i.alt.trim()).length,
        visibleEmptyAlt: images.filter(i => visible(i) && !i.alt.trim()).length,
        brokenVisible: images.filter(i => visible(i) && !i.naturalWidth).length,
        forms: all('form').map(form => ({
          visible: visible(form), cf7: form.classList.contains('wpcf7-form'),
          fields: [...form.querySelectorAll('input:not([type=hidden]), textarea, select')].map(e => e.type)
        })),
        links: [...new Set(all('a[href]').filter(a => a.origin === location.origin).map(a => a.pathname + a.hash))],
        anchorsMissing: all('a[href^="#"]').filter(a => a.hash && !document.getElementById(a.hash.slice(1))).length,
        localResources: resources.length,
        bodyBytes: resources.reduce((s, r) => s + r.encodedBodySize, nav.encodedBodySize),
        responseMs: Math.round(nav.responseStart), loadMs: Math.round(nav.loadEventEnd),
        paintMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0)
      };
    });
    const a11y = await checkAccessibility(page);
    const tabOrder = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      tabOrder.push(await page.evaluate(() => {
        const el = document.activeElement;
        const rect = el.getBoundingClientRect();
        return {
          tag: el.tagName, class: el.className, outline: getComputedStyle(el).outline,
          width: Math.round(rect.width), height: Math.round(rect.height), inView: rect.bottom > 0 && rect.top < innerHeight
        };
      }));
    }
    let mobileMenu;
    const toggle = page.locator('header button.menu-toggle:visible').first();
    if (width === 390 && await toggle.count()) {
      await toggle.focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(500);
      const open = await toggle.getAttribute('aria-expanded');
      const visibleLinks = await page.locator('header nav a:visible').count();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      mobileMenu = { open, visibleLinks, afterEscape: await toggle.getAttribute('aria-expanded') };
    }
    const item = { name, ...data, blocked, errors, a11y, tabOrder, mobileMenu };
    await writeFile(reports + '/' + name + '.json', JSON.stringify(item, null, 2) + '\n');
    console.log(name, JSON.stringify({
      overflow: data.overflow, requestsBlocked: blocked.length, errors: errors.length,
      visibleBroken: data.brokenVisible, violations: a11y.violations
    }));
  } finally {
    await page.close();
    await context.unrouteAll({ behavior: 'wait' });
    await context.close();
  }
}

try {
  for (const path of routes) {
    await Promise.all([1440, 390].map(width => inspect(path, width)));
  }
} finally {
  await browser.close();
}
