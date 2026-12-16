import { launch, checkAccessibility } from './browser.mjs';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { num } from '../preview/collection/pages.mjs';
import assert from 'node:assert/strict';

const browser=await launch();
const url=pathToFileURL(process.argv[2]||'.local/collection/index.html').href;
const out='docs/screenshots/collection/after/';
const issues=[];
try {
  const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:1440,height:900}});
  page.setDefaultTimeout(6000);
  page.on('pageerror',err=>issues.push(err.name+' '+err.message.slice(0,100)));
  page.on('request',req=>{
    if(!['data:','blob:'].some(prefix=>req.url().startsWith(prefix))&&req.url().split('#')[0]!==url)
      issues.push(req.resourceType());
  });
  const click=selector=>page.locator(selector).click();
  const shot=async label=>page.screenshot({path:out+'viewer-'+label+'.png'});
  const open=async n=>{
    await page.locator('#frames iframe').first().waitFor();
    const f=page.frameLocator('iframe').first();
    await f.locator('body.v'+n).waitFor();
    await f.locator('body').evaluate(async el=>{
      await el.ownerDocument.fonts.ready;
      await Promise.all([...el.ownerDocument.images].filter(x=>x.hasAttribute('src')).map(x=>x.decode()));
    });
    return f;
  };
  await page.goto(url);
  await page.locator('.card img').first().waitFor();
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(x=>x.decode()))});
  await shot('overview');
  assert.equal(await page.locator('.card').count(),10);
  const review=await checkAccessibility(page);
  if(review.details.length)issues.push(review.details);
  await click('.vote[data-id="1"] [data-rate="1"]');
  await click('[data-note="1"]');
  await page.locator('#comment').fill('Сохранить анимацию');
  await click('#note .primary');
  await click('[data-filter="1"]');
  assert.equal(await page.locator('.card:visible').count(),1);
  await click('[data-filter="0"]');
  await page.reload();
  await click('#results');
  assert.match(await page.locator('#list').innerText(),/Сохранить анимацию/);
  const downloaded=page.waitForEvent('download');
  await click('#save');
  const file=await downloaded;
  assert.match(await readFile(await file.path(),'utf8'),/02 · Шпиндель — Нравится/);
  await page.keyboard.press('Escape');
  await click('.card a[href="#02"]');
  const f=await open(2);
  await shot('turn');
  await f.locator('.motion-link').click();
  const progress=f.locator('#progress');
  await progress.evaluate(el=>el.ownerDocument.defaultView.scrollBy(0,110));
  await page.waitForFunction(()=>Number(document.querySelector('iframe').contentDocument.querySelector('#progress').value)>20);
  await progress.press('Home');
  await progress.press('ArrowRight');
  assert.equal(await progress.inputValue(),'1');
  await f.locator('[data-play]').click();
  await page.waitForFunction(()=>Number(document.querySelector('iframe').contentDocument.querySelector('#progress').value)>=18);
  await f.locator('[data-play]').click();
  await shot('animation');
  await progress.press('End');
  assert.equal(await f.locator('#phase').innerText(),'Ступенчатый вал');
  await click('#phone');
  await open(2);
  assert.equal(await f.locator('body').evaluate(e=>e.ownerDocument.defaultView.innerWidth),390);
  await shot('phone');
  await click('#pair');
  await open(2);
  await page.frameLocator('iframe').nth(1).locator('body.v3').waitFor();
  await page.locator('.pane').nth(1).locator('select').selectOption('9');
  await page.frameLocator('iframe').nth(1).locator('body.v10').waitFor();
  assert.ok(await page.locator('.subbar select').nth(1).evaluate(el=>el===document.activeElement));
  await page.locator('.subbar .full').nth(1).click();
  await open(10);
  await click('#pair');
  await open(2);
  await page.frameLocator('iframe').nth(1).locator('body.v10').waitFor();
  await page.locator('#anchor').selectOption('services');
  await shot('pair');
  await page.locator('#anchor').selectOption('top');
  await click('#pair');
  for(let n=1;n<=10;n++) {
    await click('.tabs a[href="#'+num(n)+'"]');
    const frame=await open(n);
    await frame.locator('.shot').first().click();
    await frame.locator('#zoom [data-step="1"]').click();
    const caption=await frame.locator('#zoom-title').textContent();
    await frame.locator('#zoom [data-request]').click();
    const link=await frame.locator('#quote .compose').getAttribute('href');
    assert.ok(decodeURIComponent(link).endsWith(caption));
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    assert.ok(await frame.locator('.shot').first().evaluate(el=>el===el.ownerDocument.activeElement));
    await frame.locator('[data-service="1"]').click();
    await frame.locator('#detail-1 [data-request]').click();
    assert.ok(decodeURIComponent(await frame.locator('.email a').getAttribute('href')).endsWith('Инжиниринг'));
    await page.keyboard.press('Escape');
  }
  await click('.start');
  await page.locator('#overview').waitFor();
  await page.evaluate(()=>scrollTo(0,0));
  for (const width of [320,390,721,931,1024,1341,1440]) {
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(width===390)await shot('narrow');
    await click('.card a[href="#09"]');
    const frame=await open(9);
    const top=await page.locator('.tool').evaluate(el=>el.offsetHeight);
    const mismatch=await frame.locator('body').evaluate(el=>el.scrollWidth>el.ownerDocument.defaultView.innerWidth);
    if(top>96||mismatch)issues.push([width,top,mismatch]);
    await click('.start');
    await page.locator('#overview').waitFor();
  }
  assert.deepEqual(issues,[]);
  console.log('Offline viewer, comparison, notes, download, animation and contextual links passed.');
} finally {
  if(issues.length)console.log(JSON.stringify(issues).slice(0,650));
  await browser.close();
}
