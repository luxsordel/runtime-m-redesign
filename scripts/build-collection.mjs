import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import { designs, num, page } from '../preview/collection/pages.mjs';

const root = '.local/collection';
const source = '.local/preview-source';
const code = 'preview/collection';
const read = file=>readFile(file,'utf8');
const d = JSON.parse(await read(source+'/content.json'));
Object.assign(d,JSON.parse(await read(source+'/workshop.json')));
await mkdir(root,{recursive:true});
const fonts = [
  ['Inter','100 900','inter'],['Manrope','200 800','manrope'],
  ['Mono','300 700','fira-code/FiraCode-VariableFont_wght'],
  ['Literata','500','literata/Literata72pt-Medium'],
  ['Slab','100 900','roboto-slab/RobotoSlab-VariableFont_wght'],
  ['Fira','700','fira-sans/FiraSans-Bold']
];
const assets = {};
const type = file => file.endsWith('.woff2') ? 'font/woff2' : 'image/webp';
const data = async file=>'data:'+type(file)+';base64,'+(await readFile(file)).toString('base64');
const declarations = await Promise.all(fonts.map(async ([name,weight,font])=>{
  const file = (font.includes('/')?'wp-content/themes/twentytwentyfive/assets/fonts/':source+'/media/')+font+'.woff2';
  assets['media/'+name+'.woff2'] = await data(file);
  return `@font-face{font-family:${name};font-weight:${weight};src:url("media/${name}.woff2") format("woff2");font-display:swap}`;
}));
const license = await read('wp-content/themes/twentytwentyfour/assets/fonts/inter/LICENSE.txt');
const credits = (await read('wp-content/themes/twentytwentyfive/readme.txt')).split(/\r?\n\r?\n/)
  .filter(line=>/^(Manrope|Fira Code|Fira Sans|Literata|Roboto Slab) Font/m.test(line)).join('\n\n');
const escape = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const notice = '<pre hidden>'+escape(credits+'\n'+license)+'</pre>';
const css = declarations.join('\n')+'\n'+(await Promise.all(['base','directions','responsive'].map(key=>read(code+'/'+key+'.css')))).join('\n');
const ui = await read(code+'/events.js');
new Script(ui);
const pages = designs.map((_,i)=>page(d,i+1));
const files = new Set(pages.flatMap(html=>[...html.matchAll(/src="(media\/[a-z0-9-]+\.webp)"/g)].map(m=>m[1])));
for(const file of files) assets[file]=await data(source+'/'+file);
const inline = html=>html.replace(/media\/[a-zA-Z0-9-]+\.(?:webp|woff2)/g,key=>{
  if(!Object.hasOwn(assets,key)) throw Error('Missing local asset '+key);
  return assets[key];
});
for (const [i,html] of pages.entries()) {
  await writeFile(root+'/'+num(i+1)+'.html',inline(html.replace('/* theme */',()=>css)
    .replace('/* events */',()=>ui).replace('</body>',()=>notice+'</body>')));
}
console.log('Standalone concepts:',pages.length);
if(process.argv.includes('--show')) {
  const covers = designs.map((_,i)=>{
    const filename='docs/screenshots/collection/after/'+num(i+1)+'-1440-first.png';
    const webp=execFileSync('magick',[filename,'-resize','850x','-strip','-quality','90','webp:-'],{windowsHide:true});
    return 'data:image/webp;base64,'+webp.toString('base64');
  });
  const shell=await read(code+'/viewer.html');
  const payload=JSON.stringify({designs,assets,css,ui,pages,covers}).replaceAll('<','\\u003c');
  const html=shell.replace('/* collection */',()=>payload).replace('</body>',()=>notice+'</body>');
  // Verify the exact data carried by the portable file, including the frame documents.
  const body=html.split('<script>')[1].split('</script>')[0];
  new Script(body);
  const packed=JSON.parse(body.split('const {designs,assets,pages,css,ui,covers}=')[1].split(';\nconst one=')[0]);
  assert.equal(packed.covers.length,10);
  assert.equal(packed.pages.length,10);
  assert.deepEqual(packed.assets,assets);
  for(const [i,template] of packed.pages.entries()) {
    const expanded=inline(template).replace('/* theme */',()=>inline(packed.css))
      .replace('/* events */',()=>packed.ui).replace('</body>',()=>notice+'</body>');
    assert.equal(expanded===await read(root+'/'+num(i+1)+'.html'),true,'Standalone mismatch '+num(i+1));
    assert.equal((expanded.match(/<h1>/g)||[]).length,1);
    assert.equal((expanded.match(/class="shot"/g)||[]).length,3);
    assert.ok(!/(?:src|href)="https?:|downloader\.disk\.|\.xlsx|\.local\/|file:\/\//i.test(expanded));
  }
  assert.equal(Object.keys(packed.assets).filter(k=>k.includes('stroke-')).length,41);
  await writeFile(root+'/index.html',html);
  console.log('Offline presentation ready.');
}
