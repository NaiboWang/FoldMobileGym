import { describe, expect, it } from 'vitest';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { checkedWebUrl, validateBrowserCommand, isolatedBrowserPlugin } from '../scripts/isolated_browser.mjs';
describe('independent web session boundaries', () => {
  it.each(['javascript:alert(1)','file:///tmp/x','https://u:p@example.com','http://127.0.0.1:3100/x'])('rejects unsafe destination %s', url => {
    expect(() => checkedWebUrl(url, 'http://127.0.0.1:3100')).toThrow();
  });
  it('accepts a real website without rewriting its headers', () => expect(checkedWebUrl('https://github.com/', 'http://127.0.0.1:3100')).toBe('https://github.com/'));
  it.each([{type:'evaluate', code:'danger()'}, {type:'click',x:Infinity,y:0}, {type:'wheel',x:0,y:0,deltaY:9000},{type:'key',key:'Control+Shift+I'}, {type:'text',text:'x'.repeat(4097)}])('rejects non-GUI and unbounded commands', command => {
    expect(() => validateBrowserCommand(command,{width:400,height:600})).toThrow();
  });
  it('validates ordinary click, Unicode input and navigation commands', () => {
    for(const command of [{type:'click',x:10,y:20},{type:'text',text:'中文 input'}, {type:'key',key:'Enter'},{type:'back'}]) expect(()=>validateBrowserCommand(command,{width:400,height:600})).not.toThrow();
  });
  it('rejects cross-origin requests before allocating a browser and cleans contexts', async () => {
    let launched=0,closed=0;
    const page={createCDPSession:async()=>({send:async()=>({currentIndex:1,entries:[{url:'about:blank'},{url:'https://example.com'}]})}),setRequestInterception:async()=>{},on:()=>{},setViewport:async()=>{},goto:async()=>{}};
    const context={newPage:async()=>page,on:()=>{},close:async()=>{closed++;}};
    const browser={createBrowserContext:async()=>{launched++;return context;},close:async()=>{}};
    const plugin=isolatedBrowserPlugin({launch:async()=>browser});
    let middleware:any;
    const server=createServer((req,res)=>middleware(req,res,()=>{res.statusCode=404;res.end();}));
    plugin.configureServer({middlewares:{use:(fn:any)=>{middleware=fn;}},httpServer:server} as any);
    server.listen(0,'127.0.0.1');await once(server,'listening');
    const base=`http://127.0.0.1:${(server.address() as any).port}`;
    try{
      const capabilities=await (await fetch(base+'/api/browser-session/capabilities')).json();
      const endpoint=base+'/api/browser-session/create';
      expect((await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status).toBe(403);
      expect((await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json','x-browser-token':capabilities.token,Origin:'https://attacker.invalid'},body:'{}'})).status).toBe(403);
      expect(launched).toBe(0);
      const headers={'content-type':'application/json','x-browser-token':capabilities.token};
      const response=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({url:'https://example.com',width:400,height:600})});
      expect(response.status).toBe(200);const {id}=await response.json();expect(launched).toBe(1);
      expect((await fetch(base+'/api/browser-session/close',{method:'POST',headers,body:JSON.stringify({id})})).status).toBe(200);
      expect(closed).toBe(1);
    }finally{await plugin.closeBundle();server.close();}
  });
  it('distinguishes launch failures from website failures and releases the startup slot for retry', async () => {
    let attempts = 0;
    const plugin = isolatedBrowserPlugin({ launch: async () => {
      attempts++;
      throw Error('private local executable path');
    }});
    const server = createServer();
    plugin.configurePreviewServer({ middlewares: { use(fn: any) { server.on('request', fn); } }, httpServer: server } as any);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      const endpoint = `http://127.0.0.1:${(server.address() as any).port}/api/browser-session/`;
      const { token } = await (await fetch(endpoint + 'capabilities')).json();
      for (let i = 0; i < 5; i++) {
        const response = await fetch(endpoint + 'create', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Browser-Token': token },
          body: JSON.stringify({ url: 'https://www.baidu.com/', width: 400, height: 700 }),
        });
        expect(response.status).toBe(503);
        expect(await response.json()).toEqual({ error: 'Local browser unavailable' });
      }
      expect(attempts).toBe(5);
    } finally {
      await plugin.closeBundle();
      server.close();
    }
  });
});
