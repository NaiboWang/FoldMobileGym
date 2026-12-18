import puppeteer from 'puppeteer';
import assert from 'node:assert/strict';
const browser = await puppeteer.launch({headless:true,args:['--no-sandbox']});
try {
 const page=await browser.newPage(); const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(process.argv[2] || 'http://127.0.0.1:3100/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__OS__&&window.__FOLDAGENT__);
 let checked=0;
 for(const posture of ['unfolded','folded']) {
  await page.evaluate(v=>window.__FOLDAGENT__.setPosture(v),posture);
  for(const [id,route,text] of [['redbook','/note/g816lgi0p','连续刷了好几天'],['redbook','/note/oyzul3y51','小时候课本'],['x',null,'']]) {
   await page.evaluate(([id,route])=>window.__OS__.openApp(id,route||undefined),[id,route]);
   await page.waitForFunction(({id,text})=>{const app=document.querySelector('[data-app-id='+id+']');return app&&app.innerText.trim()&&(!text||app.innerText.includes(text))&&!app.querySelector('[data-app-launch-splash]')},{timeout:30000},{id,text});
   if(id==='redbook') {
    const media=await page.$eval('[data-app-id=redbook]',el=>Array.from(el.querySelectorAll('img,video')).map(e=>e.currentSrc||e.src));
    assert(!media.some(src=>src.includes('/posts/'+route.split('/').pop()+'/')));
   }
   await page.evaluate(id=>window.__OS__.closeApp(id),id);checked++;
  }
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,checked,errors}));
} finally {await browser.close();}
