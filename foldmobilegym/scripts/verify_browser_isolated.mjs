import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { launchIsolatedBrowser } from './browser_executable.mjs';
const base = process.argv[2] || 'http://127.0.0.1:3253/';
let visits = 0;
const events = [];
const fixture = createServer((req,res)=>{
  if (req.url?.startsWith('/report?')) { events.push(new URL(req.url, 'http://fixture').searchParams.get('value')); res.end('ok'); return; }
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
  res.setHeader('X-Frame-Options','DENY');
  if (req.url?.startsWith('/results?')) { events.push('SearchSubmitted'); res.end("<!doctype html><title>Search results fixture</title><body style='min-height:1600px'><h1>Search completed</h1><script>addEventListener('scroll',()=>fetch('/report?value=Scrolled'))</script>"); return; }
  if (req.url === '/') visits++;
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><title>Independent browser fixture</title>
    <style>body{margin:0;min-height:1600px}#wide{display:none}@media(min-width:600px){#wide{display:block}#narrow{display:none}}</style>
    <div id="wide">Wide</div><div id="narrow">Narrow</div><form action="/results" method="get"><input name="q" id="text" onfocus="fetch('/report?value=Focused')" oninput="fetch('/report?value='+encodeURIComponent(this.value))" style="position:absolute;left:20px;top:100px;width:240px;height:35px">
    <button type="submit" id="click" style="position:absolute;left:20px;top:180px;width:240px;height:40px" onclick="this.textContent='Clicked';fetch('/report?value=Clicked')">Search</button></form>
    <script>addEventListener('scroll',()=>fetch('/report?value=Scrolled'))</script><a href="/second" style="position:absolute;left:20px;top:250px">Next page</a>`);
});
fixture.listen(0,'127.0.0.1');await once(fixture,'listening');
const url=`http://127.0.0.1:${fixture.address().port}/`;
const b=await launchIsolatedBrowser();
try{
 const p=await b.newPage();await p.setViewport({width:1400,height:1000});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base);await p.waitForFunction(()=>window.__OS__&&window.__FOLDAGENT__);
 await p.evaluate(()=>{window.__OS__.locale.setLocale('en');window.__FOLDAGENT__.setPosture('unfolded');window.__OS__.openApp('browser');});
 const input=(await p.waitForFunction(()=>[...document.querySelectorAll('[data-app-id=browser] input')].find(e=>e.checkVisibility()))).asElement();
 await input.type(url);await input.press('Enter');await p.waitForSelector('[data-browser-session-surface] img',{timeout:40000});
 const headers=await p.evaluate(async()=>{const r=await fetch('/api/browser-session/capabilities');return r.json();});
 const sessionId=await p.evaluate(async({url,token})=>{
   const r=await fetch('/api/browser-session/create',{method:'POST',headers:{'Content-Type':'application/json','X-Browser-Token':token},body:JSON.stringify({url,width:800,height:600})});return (await r.json()).id;
 },{url,token:headers.token});
 assert.ok(sessionId);
 const api=async(action,body)=>p.evaluate(async({action,body,token})=>{
  const r=await fetch('/api/browser-session/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Browser-Token':token},body:JSON.stringify(body)});return {status:r.status,data:await r.json()};
 },{action,body,token:headers.token});
 const shot=await api('frame',{id:sessionId});assert.equal(shot.status,200);assert.equal(shot.data.title,'Independent browser fixture');assert.ok(shot.data.image.length>100);
 await api('close',{id:sessionId});

 // Inspect the independently launched process by its public output only: clicking
 // and typing update pixels; frame width is observable in returned JPEG dimensions.
 const surface=await p.$('[data-browser-session-surface]');const rect=await surface.boundingBox();


 await p.mouse.click(rect.x+130,rect.y+120);await new Promise(r=>setTimeout(r,300));await p.keyboard.type('foldable test',{delay:20});
 await new Promise(r=>setTimeout(r,700));
 const clickPoint=await p.$eval('[data-browser-session-surface]',el=>{const r=el.getBoundingClientRect(),img=el.querySelector('img');return {x:r.x+130*r.width/img.naturalWidth,y:r.y+200*r.height/img.naturalHeight};});
 await p.mouse.click(clickPoint.x,clickPoint.y);
 for(let n=0;n<60&&(!events.includes('foldable test')||!events.includes('Clicked'));n++) await new Promise(r=>setTimeout(r,250));

 assert.ok(events.includes('foldable test'), 'typing reaches the real website');
 assert.ok(events.includes('Clicked'), 'clicking changes the real website');
 await p.waitForFunction(()=>[...document.querySelectorAll('[data-browser-address]')].some(el=>el.value.includes('/results?')),{timeout:15000});
 assert.ok(events.includes('SearchSubmitted'),'form submission reaches the results page');
 assert.equal(await p.$('.browser-live-bar'),null,'no invented technical toolbar');
 assert.equal(await p.$('.browser-session-url'),null,'no duplicate address strip');
 await p.waitForFunction(()=>document.querySelector('[data-browser-session-surface] img')?.alt==='Search results fixture',{timeout:15000});
 await p.click('[data-browser-history=back]');
 await p.waitForFunction(()=>document.querySelector('[data-browser-session-surface] img')?.alt==='Independent browser fixture',{timeout:15000});
 await p.click('[data-browser-history=forward]');
 await p.waitForFunction(()=>document.querySelector('[data-browser-session-surface] img')?.alt==='Search results fixture',{timeout:15000});
 const beforeFold=visits;
 const wide=await p.$eval('[data-browser-session-surface] img',img=>({width:img.naturalWidth,height:img.naturalHeight,src:img.src}));
 assert.ok(wide.width>=600);
 await p.evaluate(()=>window.__FOLDAGENT__.setPosture('folded'));
 await p.waitForFunction(()=>{const img=document.querySelector('[data-browser-session-surface] img');return img&&img.naturalWidth<600;},{timeout:20000});
 const narrow=await p.$eval('[data-browser-session-surface] img',img=>img.naturalWidth);assert.ok(narrow<600);
 assert.equal(visits,beforeFold,'folding must not reload the active page');
 const scrollPoint=await p.$eval('[data-browser-session-surface]',el=>{const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
 await p.mouse.move(scrollPoint.x,scrollPoint.y);await p.mouse.wheel({deltaY:250});
 for(let i=0;i<30&&!events.includes('Scrolled');i++)await new Promise(r=>setTimeout(r,200));
 assert.ok(events.includes('Scrolled'),'wheel events scroll the real page');
 const unauthorized=await p.evaluate(async()=>{const r=await fetch('/api/browser-session/create',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return r.status;});assert.equal(unauthorized,403);
 if(process.argv.includes('--online')) {
  const created=await p.evaluate(async token=>{const r=await fetch('/api/browser-session/create',{method:'POST',headers:{'Content-Type':'application/json','X-Browser-Token':token},body:JSON.stringify({url:'https://github.com/NaiboWang/FoldMobileGym',width:800,height:600})});return r.json();},headers.token);
  assert.ok(created.id);
  const remote=await api('frame',{id:created.id});
  assert.equal(remote.status,200);
  assert.match(remote.data.title,/FoldMobileGym|GitHub/i);
  assert.ok(remote.data.image.length>100);
  await api('close',{id:created.id});
  console.log('Public GitHub page rendered in an independent Chromium session.');
 }
 await p.evaluate(()=>window.__OS__.closeApp('browser'));
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({passed:true,blockedSiteRendered:true,unfoldedWidth:wide.width,foldedWidth:narrow,unauthorizedRejected:true}));
}finally{await b.close();fixture.close();}
