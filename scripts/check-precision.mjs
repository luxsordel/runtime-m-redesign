import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { launch, checkAccessibility, revealImages } from './browser.mjs';

const browser = await launch();
const url = pathToFileURL('.local/preview/precision.html').href;
const output = 'docs/screenshots/after';
await mkdir(output, { recursive: true });
try {
  for (const width of [1440,390,320,360,620,721,768,900,940,941,1024,1280]) {
    const page = await browser.newPage({
      viewport: { width, height: width <= 620 ? 844 : 900 },
      reducedMotion: 'reduce', offline: true, serviceWorkers: 'block'
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.name));
    page.on('request', r => { if (!r.url().startsWith('data:') && r.url() !== url) errors.push(r.resourceType()); });
    await page.goto(url);
    await revealImages(page);
    const metrics = await page.evaluate(() => {
      const first = s => document.querySelector(s);
      return {
        h1: parseFloat(getComputedStyle(first('h1')).fontSize),
        photo: Math.round(first('.process img').getBoundingClientRect().height),
        service: Math.round(first('[data-service]').getBoundingClientRect().bottom),
        overflow: document.documentElement.scrollWidth - innerWidth,
        clipped: [...document.querySelectorAll('h1,h2,.service button,.work span,.head-row')].filter(el =>
          el.getClientRects().length && el.scrollWidth > el.clientWidth + 1).length
      };
    });
    console.log(width, metrics);
    if ([1440,390,320,768,900].includes(width)) {
      await page.screenshot({path:output + '/precision-' + width + '.png',fullPage:true});
      await page.screenshot({path:output + '/precision-' + width + '-first.png'});
    }
    assert.equal(metrics.overflow + metrics.clipped, 0);
    assert.ok(metrics.h1 <= (width <= 390 ? 29 : 40) && metrics.photo <= 300 && metrics.service <= 844);
    if ([1440,390,320].includes(width)) {
      assert.deepEqual((await checkAccessibility(page)).violations, {});
      await page.locator('[data-service="0"]').press('Enter');
      await page.locator('.selection-help').waitFor();
      if (width === 390) await page.screenshot({path:output + '/precision-help.png'});
      const request = page.locator('.description:visible [data-request]');
      await request.press('Enter');
      await page.locator('.request[open] [data-copy]').waitFor();
      if (width === 390) await page.screenshot({path:output + '/precision-request.png'});
      await page.keyboard.press('Escape');
      assert.equal(await request.evaluate(el => el === document.activeElement), true);
      await page.locator('.work:visible').first().click();
      await page.locator('.picture img').evaluate(img => img.decode());
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('dialog[open]').count(),0);
    }
    if (width === 390) {
      await page.locator('.gallery-request').click();
      await page.locator('.request[open]').waitFor();
      await page.keyboard.press('Escape');
      for (let i = 0; i < 4; i++) await page.locator('[data-gallery="1"]').click();
      const card = page.locator('.work[data-zoom="4"]');
      await card.focus();
      await page.keyboard.press('Enter');
      await page.setViewportSize({width:844, height:390});
      await page.locator('.work[data-zoom="3"]').waitFor();
      await page.keyboard.press('Escape');
      assert.equal(await card.evaluate(el => el === document.activeElement), true);
    }
    if ([320,768,1440].includes(width)) {
      // Stress test text independently of images. This simulates text zoom only.
      const overflow = await page.evaluate(() => {
        const sizes = [...document.querySelectorAll('body,body *')].map(el =>
          [el,parseFloat(getComputedStyle(el).fontSize)]);
        for (const [el,px] of sizes) el.style.fontSize = px * 2 + 'px';
        return document.documentElement.scrollWidth - innerWidth;
      });
      assert.equal(overflow,0,'Horizontal overflow at simulated double text size, width ' + width);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
