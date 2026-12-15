import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { copyFile } from 'node:fs/promises';
import { launch, checkAccessibility } from './browser.mjs';
import { variants } from '../preview/variants.mjs';

const browser = await launch();
const url = pathToFileURL('.local/preview/compare.html').href;
const output = 'docs/screenshots/after/compare';
try {
  for (const width of [1440,390,320,768,1261]) {
    const context = await browser.newContext({
      viewport:{ width, height:width < 500 ? 844 : 900 },
      reducedMotion:'reduce', offline:true, serviceWorkers:'block'
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.name));
    page.on('request', req => {
      if (!req.url().startsWith('data:') && req.url() !== url) errors.push(req.resourceType());
    });
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('.choice').count(), 5);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    const full = width === 1440 || width === 390;
    if (full) {
      await page.screenshot({path:output + '-' + width + '.png',fullPage:true});
      assert.deepEqual((await checkAccessibility(page)).violations, {});
    }
    await page.locator('[data-key=c]').click();
    const frame = page.frameLocator('iframe');
    const select = page.locator('.tools select');
    const tab = key => page.locator('[data-tab=' + key + ']');
    const ready = async key => {
      await frame.locator('body.' + (variants[key].concept ?? (key === 'a' ? 'night' : 'day'))).waitFor();
      await frame.locator('body > script').waitFor({state:'attached'});
      await frame.locator('body').evaluate(async el => {
        await el.ownerDocument.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      assert.equal(await tab(key).getAttribute('aria-current'),'page');
      assert.equal(await frame.locator('html').evaluate(el => el.scrollWidth - el.clientWidth),0);
    };
    await ready('c');
    assert.equal(await page.evaluate(() => document.querySelector('.bar').scrollWidth - innerWidth), 0);
    if (full) {
      await page.screenshot({path:output + '-open-' + width + '.png'});
      await frame.locator('[data-angle="1"]').click();
      await frame.locator('[data-angle-view="1"] img').evaluate(img => img.decode());
      await tab('d').click();
      await ready('d');
      await frame.locator('[data-shot="1"]').click();
      await frame.locator('[data-shot-view="1"] img').evaluate(img => img.decode());
      await tab('e').click();
      await ready('e');
      await frame.locator('[data-assemble]').click();
      await frame.locator('.assembled').waitFor();
      await select.selectOption('services');
      for (const key of ['a','b','c','d','e']) {
        await tab(key).click();
        await ready(key);
        assert.equal(await select.inputValue(),'services');
        assert.ok(Math.abs(await frame.locator('#services').evaluate(el => el.getBoundingClientRect().top)) < 2);
        await frame.locator('[data-service="0"]').click();
        await frame.locator('.description:visible [data-request]').click();
        await frame.locator('.request[open]').waitFor();
        await page.keyboard.press('Escape');
        await frame.locator('.request[open]').waitFor({state:'hidden'});
      }
      for (const id of ['about','contacts','portfolio','top']) {
        await select.selectOption(id);
        await frame.locator('#' + id).evaluate(el => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.equal(await select.inputValue(),id);
      }
      if (width === 1440) {
        await page.locator('.tools button').click();
        await page.locator('.compact').waitFor();
        await tab('a').click();
        await ready('a');
        assert.equal(await frame.locator('html').evaluate(el => el.clientWidth),390);
        await page.locator('.tools button').click();
        await page.locator('.compact').waitFor({state:'detached'});
      }
    }
    await page.locator('.back').click();
    await page.locator('.overview').waitFor();
    assert.deepEqual(errors,[]);
    await context.close();
    console.log('Offline comparison', width, 'OK');
  }
  await copyFile(output + '-1440.png', '.local/preview/compare.png');
} finally {
  await browser.close();
}
