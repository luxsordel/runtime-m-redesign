import {launch} from './browser.mjs';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {num} from '../preview/collection/pages.mjs';

const out='docs/screenshots/studio/after/';
await mkdir(out,{recursive:true});
const browser=await launch();
try {
  const page=await browser.newPage({offline:true,serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.name));
  const ids=process.argv.slice(2).map(Number);
  for(const i of ids.length?ids:Array.from({length:10},(_,i)=>i+1)){
    for(const [width,height] of [[1440,900],[390,844]]){
      await page.setViewportSize({width,height});
      await page.goto(pathToFileURL('.local/studio/'+num(i)+'.html').href);
      await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(el=>el.src).map(el=>el.decode()))});
      await page.screenshot({path:out+num(i)+'-'+width+'-first.png'});
      if(width===1440){
        const moved=await page.evaluate(async()=>{
          const section=document.querySelector('#cnc');
          const y=section.offsetTop;
          scrollTo(0,y+190);
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          return Number(document.querySelector('.scrub input').value);
        });
        if(moved<=0) errors.push('motion '+i);
      }
    }
  }
  console.log('Covers ready. Issues:',errors);
} finally { await browser.close(); }
