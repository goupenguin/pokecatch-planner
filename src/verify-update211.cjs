// Node 22+, Playwright Firefox. Temporary WebDriver BiDi install in an isolated test profile.
// The game origin is fulfilled locally. No live save, dispatch or battle.
'use strict';
const {firefox}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict');
async function freePort(){
 const srv=net.createServer();
 await new Promise((ok,bad)=>srv.once('error',bad).listen(0,'127.0.0.1',ok));
 const port=srv.address().port;await new Promise(ok=>srv.close(ok));return port;
}
async function install(port){
 const socket=new WebSocket('ws://127.0.0.1:'+port+'/session');
 try{
  await new Promise((ok,bad)=>{socket.onopen=ok;socket.onerror=bad});
  function send(id,method,params){
   return new Promise((ok,bad)=>{
    const timeout=setTimeout(()=>bad(Error(method+' timed out')),15000);
    socket.onmessage=ev=>{
     const data=JSON.parse(ev.data);
     if(data.id!==id)return;
     clearTimeout(timeout);
     if(data.type==='error')bad(Error(data.message));else ok(data.result);
    };
    socket.send(JSON.stringify({id,method,params}));
   });
  }
  await send(1,'session.new',{capabilities:{alwaysMatch:{}}});
  const ext=await send(2,'webExtension.install',{extensionData:{type:'path',path:path.resolve(__dirname,'../pcplanner-firefox-android-nightly.xpi')}});
  assert.equal(ext.extension,'{b527ddfa-b202-4855-9cf2-3094e3c1ab10}');
  return socket;
 }catch(e){socket.close();throw e}
}

(async()=>{
 const port=await freePort(),ctx=await firefox.launchPersistentContext('',{viewport:{width:360,height:810},headless:true,args:['--remote-debugging-port='+port]});let connection;
 try{
  const p=ctx.pages()[0]||await ctx.newPage();
  const fixture=fs.readFileSync(path.join(__dirname,'test-goal201.cjs'),'utf8');
  const mock='<!doctype html><html><head><meta charset="utf-8"></head><body><script>'+fixture.slice(fixture.indexOf(' const day=new Intl'),fixture.indexOf(' window.runs161=0'))+'</script></body></html>';
  await ctx.route('https://pokecatch-online.app/**',r=>r.fulfill({contentType:'text/html',body:mock}));
  await ctx.route('https://raw.githubusercontent.com/**',r=>r.abort());
  connection=await install(port);await p.goto('https://pokecatch-online.app/');
  await p.locator('[data-pcp=btn]').click({timeout:15000,force:true});
  const fr=p.locator('iframe[data-pcp=panel]');await fr.waitFor({timeout:15000});
  const planner=await (await fr.elementHandle()).contentFrame();await planner.waitForSelector('#pubbanner',{state:'attached'});
  const running=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../firefox/manifest.json'),'utf8')).version,next=running.split('.').map(Number);next[next.length-1]++;const newer=next.join('.');
  assert.equal(await planner.evaluate(()=>browser.runtime.getManifest().version),running);
  // Test real extension storage event propagation independent of public-network TLS.
  await planner.evaluate(v=>browser.storage.local.set({pcpPubUpdate:{version:v}}),newer);
  await p.waitForFunction(v=>document.querySelector('[data-pcp=btn]')?.getAttribute('data-pcp-update')===v,newer,{timeout:10000});
  await planner.waitForFunction(v=>!document.querySelector('#pubbanner')?.hidden&&document.querySelector('#pubbanner')?.textContent.includes(v),newer,{timeout:10000});
  await planner.evaluate(async()=>{await browser.storage.local.remove('pcpPubUpdate');await browser.storage.local.set({pcpPubError:true})});
  await p.waitForFunction(()=>!document.querySelector('[data-pcp=btn]')?.hasAttribute('data-pcp-update'),null,{timeout:10000});
  await planner.waitForFunction(()=>document.querySelector('#pubbanner')?.textContent.includes('5分钟后重试'),{},{timeout:10000});
  assert.equal(await planner.locator('#check-pub-update').count(),1);
  console.log('PASS XPI HUD version mark, live banner, error and manual check control');
 }finally{connection?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
