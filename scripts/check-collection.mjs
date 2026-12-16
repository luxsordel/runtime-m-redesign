import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { launch, checkAccessibility, revealImages } from './browser.mjs';
import { designs,num } from '../preview/collection/pages.mjs';
import assert from 'node:assert/strict';

const stage = process.argv.includes('--before')?'before':'after';
const quick = process.argv.includes('--pictures');
const out = 'docs/screenshots/collection/'+stage;
await mkdir(out,{recursive:true});
const browser = await launch();
const report=[], issues=[];
const selected = process.argv.filter(a=>/^\d+$/.test(a)).map(Number);
const widths=quick?[1440,390]:[1440,390,320,360,380,381,560,561,720,721,768,880,881,960,961,1024,1119,1120,1280];
const check = (val, ...detail) => {if(!val) issues.push(detail);};
try {
  for (const [i] of designs.entries()) {
    if(selected.length && !selected.includes(i+1)) continue;
    const id=num(i+1);
    const url=pathToFileURL('.local/collection/'+id+'.html').href;
    const page=await browser.newPage({offline:true,serviceWorkers:'block',reducedMotion:'reduce'});
    page.setDefaultTimeout(4500);
    page.on('pageerror',err=>issues.push([id,err.name]));
    page.on('request',req=>check(req.url()===url||req.url().startsWith('data:'),id,req.resourceType()));
    await page.goto(url);
    for(const width of widths) {
      const height=width<=720?844:900;
      await page.setViewportSize({width,height});
      await page.evaluate(async()=>{ scrollTo(0,0); await document.fonts.ready; await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); });
      const photo=[1440,390].includes(width);
      if(photo) await revealImages(page);
      const metrics=await page.evaluate(()=>{
        const first=s=>document.querySelector(s);
        const box=s=>first(s)?.getBoundingClientRect();
        const clipped=[...document.querySelectorAll('h1,h2,.bar,button,article,.strip,.intro,figcaption,nav')].filter(e=>
          e.getClientRects().length && e.scrollWidth>e.clientWidth+2).map(e=>e.className||e.tagName);
        return {h1:parseFloat(getComputedStyle(first('h1')).fontSize),
          photo:Math.round(box('.scene,.renders,.assembly-view>svg,.diagram,.v3 .work img,.v9 article img')?.height||0),
          service:Math.round(box('[data-service]').bottom),cta:Math.round(box('.cta').bottom),
          overflow:document.documentElement.scrollWidth-innerWidth,clipped,
          broken:[...document.images].filter(el=>el.getClientRects().length&&!el.naturalWidth).length};
      });
      report.push({id,width,...metrics});
      check(!metrics.overflow&&!metrics.clipped.length,id,width,metrics.overflow,metrics.clipped);
      if(photo) {
        check(!metrics.broken && metrics.service<=height && metrics.cta<=height && metrics.h1<=(width===390?30:40),id,width,metrics);
        await page.screenshot({path:out+'/'+id+'-'+width+'-first.png'});
        await page.screenshot({path:out+'/'+id+'-'+width+'.png',fullPage:true});
      }
      if(quick) continue;
      if([1440,390,320].includes(width)) {
        const a11y=await checkAccessibility(page);
        check(!Object.keys(a11y.violations).length,id,width,a11y.details);
        if(width<720) {
          await page.locator('.menu').press('Enter');
          await page.keyboard.press('Escape');
          assert.ok(await page.locator('.menu').evaluate(e=>e===document.activeElement));
          await page.locator('.menu').press('Enter');
          await page.locator('nav a[href="#services"]').press('Enter');
          assert.ok(await page.locator('#services').evaluate(e=>e===document.activeElement));
        }
        const service=page.locator('[data-service]').first();
        await service.press('Enter');
        const request=page.locator('.detail:visible [data-request]').first();
        await request.press('Enter');
        await page.locator('#quote[open]').waitFor();
        await page.keyboard.press('Escape');
        assert.ok(await request.evaluate(e=>e===document.activeElement));
        await service.press('Enter');
        const card=page.locator('.work:visible').first();
        await card.press('Enter');
        await page.locator('#zoom[open] img').evaluate(img=>img.decode());
        await page.keyboard.press('ArrowRight');
        await page.locator('#zoom [data-request]').press('Enter');
        await page.locator('#quote[open]').waitFor();
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        assert.ok(await card.evaluate(e=>e===document.activeElement));
        if(width===390) {
          for(const selector of ['[data-angle="2"]','[data-plan="1"]','[data-assemble]']) {
            const button=page.locator(selector);
            if(await button.count()) {
              await button.click();
              if(selector==='[data-assemble]') assert.equal(await page.locator('.assembled').count(),1);
              else assert.equal(await button.getAttribute('aria-pressed'),'true');
              await page.locator(selector==='[data-assemble]'?selector:selector.replace(/"[12]"/,'"0"')).click();
            }
          }
          for(let i=0;i<4;i++) await page.locator('[data-dir="1"]').click();
          const item=page.locator('[data-zoom="4"]');
          await item.press('Enter');
          await page.setViewportSize({width:980,height:390});
          await page.keyboard.press('Escape');
          assert.ok(await item.evaluate(e=>e===document.activeElement));
          await page.setViewportSize({width,height});
          await page.locator('[data-dir="1"]').click();
          await page.locator('[data-dir="1"]').click();
        }
      }
      if([320,768,1440].includes(width)) {
        const excess=await page.evaluate(()=>{
          const sizes=[...document.querySelectorAll('body,body *:not(svg,svg *)')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);
          for(const [e,size] of sizes) e.style.fontSize=size*2+'px';
          const delta=document.documentElement.scrollWidth-innerWidth;
          for(const [e] of sizes) e.style.removeProperty('font-size');
          return delta;
        });
        check(!excess,id,width,'text 200%',excess);
      }
    }
    await page.close();
    console.log(id,report.filter(m=>m.id===id&&[1440,390].includes(m.width)).map(m=>[m.width,m.h1,m.photo,m.service]),'issues',issues.length);
  }
} finally {
  await writeFile(out+'/metrics.json',JSON.stringify({report,issues},null,2));
  await browser.close();
}
if(issues.length) {console.log(JSON.stringify(issues).slice(0,1600));process.exitCode=1;}
