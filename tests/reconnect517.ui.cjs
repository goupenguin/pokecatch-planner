'use strict';
// Run with PCP_PLAYWRIGHT and the locally built packages. No external page or save.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.argv[2]||'chromium',script=process.argv[3]==='script',ff=engine==='firefox';
const extension=path.resolve(process.env.EXT517||'chrome'),host='https://pokecatch-online.app/',failure='https://fixture.invalid/error';
const shots=process.env.PCP_SHOTS;
const fail='<!doctype html><title>503 Backend.max_conn reached</title><h1>Error 503 Backend.max_conn reached</h1><p>Backend.max_conn reached</p><h3>Error 54113</h3><p>Details: cache-HKG</p><hr><p>Varnish cache server</p>';
const alive='<!doctype html><meta charset="utf-8"><title>Game</title><body style="background:#141826;color:white"><div id="app"><h1>正常游戏</h1></div></body>';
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
(async()=>{
 const port=ff&&!script?await freePort():0;
 const options=script?{}:ff?{args:['--remote-debugging-port='+port]}:
   {channel:'chromium',args:['--disable-extensions-except='+extension,'--load-extension='+extension]};
 const ctx=await play[engine].launchPersistentContext('',{headless:true,proxy:{server:'http://127.0.0.1:9'},
   viewport:{width:1280,height:800},...options});
 let ws;
 try{
  if(!script&&ff)ws=await install(port);
  if(!script&&!ff&&!ctx.serviceWorkers().length)await ctx.waitForEvent('serviceworker',{timeout:8000});
  const p=await ctx.newPage();p.setDefaultTimeout(10000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  let mode='bad',visits=0,navigations=0,leaks=0;
  await ctx.route('**/*',r=>{
   const url=r.request().url();
   if(/^(?:chrome-extension|moz-extension|blob|data):/.test(url))return r.continue();
   if(url===host||url===host+'?entry=check'){
    visits++;
    return r.fulfill({status:mode==='bad'?503:200,contentType:'text/html',body:mode==='ok'?alive:mode==='lookalike'?alive+fail:fail});
   }
   if(url===failure){
    navigations++;
    return r.fulfill({status:503,contentType:'text/html',body:fail+'<script>onmessage=e=>{if(e.data?.tk||e.data?.snap)parent.postMessage({leak517:1},"*")};parent.postMessage({pcp:"panel-ready517",id:1},"*");</script>'});
   }
   return r.abort();
  });
  await p.addInitScript(()=>{window.leaks=0;addEventListener('message',e=>{if(e.data?.leak517)window.leaks++})});
  if(script)await p.addInitScript({content:'if(top===self&&location.origin==="https://pokecatch-online.app")addEventListener("DOMContentLoaded",()=>{\n'+fs.readFileSync('pcplanner.user.js','utf8')+'\n},{once:true})'});
  const outage=p.locator('#pcp-service517'),panel=p.locator('iframe[data-pcp=panel]');
  await p.goto(host+'#');
  await outage.waitFor();
  assert.equal(await p.locator('[data-pcp=btn],[data-pcp=minbar],iframe[data-pcp]').count(),0);
  assert.equal(await p.evaluate(()=>localStorage.getItem('gachamon-save-v1')),null);
  assert.match(await outage.innerText(),/8 秒/);
  const viewports=[{width:390,height:844},{width:820,height:1180},{width:1280,height:800}];
  async function pictures(phase){
   for(const size of viewports){
    await p.setViewportSize(size);
    if(shots)await p.screenshot({path:path.join(shots,[phase,engine,script?'script':'ext',size.width].join('-')+'.png')});
    if(phase==='503')assert.ok(await outage.evaluate(el=>el.scrollWidth<=el.clientWidth));
   }
  }
  await pictures('503');
  await p.waitForResponse(r=>r.url()===host&&r.status()===503,{timeout:15000});
  await p.waitForFunction(()=>document.querySelector('#pcp-service517')?.innerText.includes('稍后重试')&&!document.querySelector('#pcp-service517 button').disabled,null,{timeout:15000});
  assert.equal(visits,2);
  await p.waitForTimeout(8700);assert.equal(visits,2,'persistent 503 must not spin');
  mode='ok';
  await outage.locator('button').click();
  await p.locator('[data-pcp=btn]').waitFor({state:'attached'});
  assert.equal(visits,3);assert.equal(await outage.count(),0);
  mode='lookalike';await p.reload();await p.locator('[data-pcp=btn]').waitFor({state:'attached'});
  assert.equal(await outage.count(),0,'error text inside the live game');
  mode='cache';await p.goto(host+'?entry=check');await outage.waitFor();
  assert.match(await outage.innerText(),/稍后重试/);
  mode='ok';await p.goto(host);
  await p.locator('[data-pcp=btn]').waitFor({state:'attached'});
  const open=()=>p.locator('[data-pcp=btn]').evaluate(b=>b.click());
  const checked=async()=>{
   await p.locator('iframe[data-pcp=panel][data-health=ok]').waitFor();
   assert.equal(await panel.count(),1);
   await p.frameLocator('iframe[data-pcp=panel]').locator('#ver').waitFor({state:'attached'});
  };
  const breakFrame=async()=>{
   await panel.evaluate(f=>{f.removeAttribute('srcdoc');f.src='https://fixture.invalid/error'});
   await p.waitForFunction(url=>Array.from(document.querySelectorAll('iframe[data-pcp=panel]')).some(f=>f.src===url&&f.dataset.health==='checking'),failure);
  };
  const stable=visits;
  await p.evaluate(()=>{window.stable517=11});
  await open();await checked();
  const f=await panel.elementHandle().then(el=>el.contentFrame());
  await f.evaluate(()=>window.PCP_PREF_SAVE({mode:'side',docked:true,widthPct:42}));
  await p.locator('iframe[data-pcp=panel][data-layout=side]').waitFor();
  await p.waitForTimeout(3500);await checked();
  await breakFrame();await checked();
  assert.equal(navigations,1);
  assert.equal(await p.evaluate(()=>window.stable517),11);
  assert.equal(await panel.evaluate(f=>f.src.startsWith('https://fixture.invalid')),false);
  assert.equal(visits,stable,'panel recovery cannot reload the game');
  await pictures('restored');
  await p.locator('iframe[data-pcp=panel][data-layout=side][data-health=ok]').waitFor();
  await breakFrame();
  const help=p.frameLocator('iframe[data-pcp=panel]').locator('#pcp-fail517');
  await help.waitFor();
  assert.equal(navigations,2);assert.equal(await p.evaluate(()=>window.leaks),leaks);
  await help.getByText('重试',{exact:true}).click();await checked();
  await breakFrame();await open();await p.waitForTimeout(3400);
  assert.equal(await panel.count(),0,'deliberately closed panel stayed closed');
  assert.equal(visits,stable);assert.equal(await p.evaluate(()=>localStorage.getItem('gachamon-save-v1')),null);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,script?'script':'extension','503, bounded retry, healthy game, cached failure, local recovery, manual retry, persistent close',visits,navigations);
 }finally{ws?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
