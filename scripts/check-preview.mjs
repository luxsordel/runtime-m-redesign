import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { checkAccessibility, isolatedPage, launch, revealImages } from './browser.mjs';
import { servePreview } from './preview-server.mjs';
import { proposals } from '../preview/variants.mjs';

const shots = 'docs/screenshots/after';
await mkdir(shots, { recursive: true });
const browser = await launch();
const server = await servePreview();

async function inspect(variant, width) {
  const mobile = width === 390;
  const { page, context, blocked } = await isolatedPage(browser, server.origin, width, mobile ? 844 : 900);
  const errors = [];
  const label = variant + '-' + width;
  page.setDefaultTimeout(7500);
  page.on('pageerror', e => errors.push(e.name));
  page.on('response', r => { if (!r.ok()) errors.push(r.status()); });
  try {
    await page.goto(server.origin + '/' + variant + '.html');
    await revealImages(page);
    const layout = await page.evaluate(() => ({
      headings: document.querySelectorAll('h1').length,
      overflow: document.documentElement.scrollWidth - innerWidth,
      broken: [...document.images].filter(el => el.getClientRects().length && !el.naturalWidth).length,
      links: [...document.querySelectorAll('a[href^="#"]')].filter(a => !document.getElementById(a.hash.slice(1))).length
    }));
    assert.deepEqual(layout, { headings: 1, overflow: 0, broken: 0, links: 0 });
    const output = shots + '/' + label;
    await page.screenshot({ path: output + '-first.png' });
    await page.screenshot({ path: output + '.png', fullPage: true });
    const cover = variant + (mobile ? '-mobile' : '');
    execFileSync('magick', [output + (mobile ? '.png' : '-first.png'), '-strip', '-quality', '88',
      '.local/preview/covers/' + cover + '.webp'], { windowsHide: true });
    const report = await checkAccessibility(page);
    console.log(label, 'axe', report.violations, 'manual review', report.incomplete);
    assert.deepEqual(report.violations, {});
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('.skip').evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'main');
    if (mobile) {
      const menu = page.locator('.menu');
      await menu.focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('nav a:visible').count(), 4);
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.matches('nav a')), true);
      await page.keyboard.press('Escape');
      assert.equal(await menu.getAttribute('aria-expanded'), 'false');
      assert.equal(await menu.evaluate(el => el === document.activeElement), true);
    }
    const action = page.locator('.intro [data-request]');
    await action.focus();
    await page.keyboard.press('Enter');
    await page.locator('.request[open]').waitFor();
    assert.equal(await page.locator('.request a[href^="tel:"]').count(), 2);
    assert.equal(await page.locator('.request a[href^="mailto:"]').count(), 1);
    assert.equal(await page.locator('form').count(), 0);
    if (mobile) await page.screenshot({ path: output + '-request.png' });
    assert.deepEqual((await checkAccessibility(page)).violations, {});
    await page.keyboard.press('Escape');
    assert.equal(await action.evaluate(el => el === document.activeElement), true);

    for (const button of await page.locator('[data-service]').all()) {
      await button.focus();
      await page.keyboard.press('Space');
      assert.equal(await button.getAttribute('aria-expanded'), 'true');
      assert.equal(await page.locator('.description:visible').count(), 1);
      await page.keyboard.press('Space');
    }
    if (variant === 'c' || variant === 'd') {
      const key = variant === 'c' ? 'angle' : 'shot';
      for (const button of await page.locator('[data-' + key + ']').all()) {
        await button.click();
        const view = await button.getAttribute('data-' + key);
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
        const active = page.locator('[data-' + key + '-view]:visible');
        assert.equal(await active.getAttribute('data-' + key + '-view'), view);
        await active.locator('img').evaluate(img => img.decode());
      }
    }
    if (variant === 'e') {
      const button = page.locator('[data-assemble]');
      await button.click();
      await page.locator('.assembled').waitFor();
      assert.equal(await page.locator('.lid').evaluate(el => getComputedStyle(el).transform), 'matrix(1, 0, 0, 1, 0, 193)');
      await page.locator('.blueprint').screenshot({path:output + '-assembled.png'});
      await button.click();
      assert.equal(await page.locator('.assembled').count(), 0);
    }
    if (variant === 'b') {
      await page.locator('[data-select="2"]').click();
      assert.equal(await page.locator('.sheet-image').getAttribute('data-zoom'), '2');
      await page.locator('.drawing [data-step="1"]').click();
      assert.equal(await page.locator('.sheet-image').getAttribute('data-zoom'), '3');
    } else {
      await page.locator('[data-gallery="1"]').click();
      assert.equal(await page.locator('.work:visible').first().getAttribute('data-zoom'), mobile ? '1' : '3');
    }
    await page.locator('[data-zoom]:visible').first().click();
    await page.locator('.lightbox[open]').waitFor();
    const previous = await page.locator('#picture-title').textContent();
    await page.keyboard.press('ArrowRight');
    assert.notEqual(await page.locator('#picture-title').textContent(), previous);
    await page.locator('.picture img').evaluate(img => img.decode());
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog[open]').count(), 0);
    assert.deepEqual(errors, []);
    assert.deepEqual(blocked, []);
    console.log(label, 'OK');
  } finally {
    await page.close();
    await context.unrouteAll({ behavior: 'wait' });
    await context.close();
  }
}

try {
  for (const variant of Object.keys(proposals)) {
    for (const width of [1440,390]) await inspect(variant, width);
  }
} finally {
  server.close();
  await browser.close();
}
