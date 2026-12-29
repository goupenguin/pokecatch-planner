'use strict';
// Load a local package in a temporary browser profile, with all remote traffic blocked.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.argv[2]||'chromium',ff=engine==='firefox';
const extension=path.resolve(process.env.EXT669||'chrome'),host='https://pokecatch-online.app/';
const alive='<!doctype html><meta charset="utf-8"><title>Game</title><body style="background:#141826;color:white"><div id="app"><h1>测试</h1></div></body>';
async function freePort(){
  const server=net.createServer();
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const {port}=server.address();await new Promise(resolve=>server.close(resolve));return port;
}
async function install(port){
  const ws=new WebSocket('ws://127.0.0.1:'+port+'/session');
  await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no});
  function send(id,method,params){return new Promise((ok,no)=>{
    const t=setTimeout(()=>no(Error('BiDi timeout')),10000);
    ws.onmessage=e=>{const r=JSON.parse(e.data);if(r.id===id){clearTimeout(t);if(r.type==='error')no(Error(r.message));else ok(r.result)}};
    ws.send(JSON.stringify({id,method,params}));
  })}
  await send(1,'session.new',{capabilities:{alwaysMatch:{}}});
  const location=path.resolve('pcplanner-firefox-android-nightly.xpi');
  assert.equal((await send(2,'webExtension.install',{extensionData:{type:'path',path:location}})).extension,'{b527ddfa-b202-4855-9cf2-3094e3c1ab10}');
  return ws;
}
module.exports={freePort,install};
if(require.main===module)(async()=>{
 const port=ff?await freePort():0;
 const options=ff?{args:['--remote-debugging-port='+port]}:
   {channel:'chromium',args:['--disable-extensions-except='+extension,'--load-extension='+extension]};
 const ctx=await play[engine].launchPersistentContext('',{headless:true,proxy:{server:'http://127.0.0.1:9'},
   viewport:{width:1280,height:800},...options});
 let ws;
 try{
  if(ff)ws=await install(port);
  if(!ff&&!ctx.serviceWorkers().length)await ctx.waitForEvent('serviceworker',{timeout:12000});
  const p=await ctx.newPage();p.setDefaultTimeout(13000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>{
    const url=r.request().url();
    if(/^(?:chrome-extension|moz-extension|blob|data):/.test(url))return r.continue();
    if(url===host)return r.fulfill({contentType:'text/html',body:alive});
    return r.abort();
  });
  await p.goto(host);
  await p.locator('[data-pcp=btn]').evaluate(b=>b.click());
  const f=await (await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
  await f.waitForFunction(()=>window.PCP_APP?.data()?.species);
  await f.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copied669=text}}});
    const file=[...document.scripts].find(s=>s.src.endsWith('/app.js')).src;
    dispatchEvent(new ErrorEvent('error',{filename:file,lineno:615,message:'PRIVATE_demo',error:new TypeError('PRIVATE_demo')}));
  });
  await f.locator('#tools summary').click();
  await f.locator('#copy-diag669').click();
  await f.waitForFunction(()=>!!window.copied669);
  const data=await f.evaluate(()=>copied669);
  assert.match(data,/ui\.app\.js:615 TypeError/);
  assert.doesNotMatch(data,/PRIVATE|blob:|extension:|gachamon/);
  assert.doesNotMatch(data,/未连接/);
  assert(data.includes(require('../chrome/manifest.json').version));
  assert.equal(await p.evaluate(()=>localStorage.getItem('gachamon-save-v1')),null);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,'separate extension panel and game, script location, local report, no save');
 }finally{ws?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
