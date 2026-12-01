import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve('dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
  if(!p.startsWith(root+path.sep))throw Error('path');
  const b=await fs.readFile(p);res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});res.end(b);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=process.env.ZODIAC_TEST_URL||'http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const [track,quality] of [['0','low'],['1','medium'],['2','high']]){
  const ctx=await browser.newContext({viewport:{width:393,height:852},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Zodiac startup failure'))errors.push(m.text())});
  try{
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForFunction(()=>!!window.__zodiac,{timeout:60000});
   const build=await page.locator('html').getAttribute('data-build');
   assert.match(build||'',/^[a-f0-9]{16}$/);
   await page.locator('#track').selectOption(track);
   await page.locator('#mode').selectOption('item');
   await page.locator('#quality').selectOption(quality);
   await page.locator('#start').click();
   await page.waitForFunction(()=>document.querySelector('#errorMsg')||window.__zodiac?.getState().phase==='race',null,{timeout:120000});
   const status=await page.evaluate(()=>({phase:window.__zodiac.getState().phase,error:document.querySelector('#errorMsg')?.parentElement?.innerText||''}));
   assert.equal(status.phase,'race',status.error);
   await page.waitForFunction(()=>{const t=document.querySelector('#time')?.textContent;return t&&t!=='0:00.00'},null,{timeout:60000});
   assert.deepEqual(errors,[]);
   console.log('Browser race startup PASS: track '+track+' / '+quality+' / build '+build);
  }catch(e){console.error('Browser startup failure',track,quality,errors);throw e}
  finally{await ctx.close()}
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}
