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
 const port=await freePort(),errors=[];
 const ctx=await firefox.launchPersistentContext('',{viewport:{width:360,height:810},timezoneId:'Asia/Shanghai',headless:true,
  args:['--remote-debugging-port='+port]});
 let connection;
 try{
  const p=ctx.pages()[0]||await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const test=fs.readFileSync(path.join(__dirname,'test-goal201.cjs'),'utf8');
  const start=test.indexOf(' const day=new Intl'),end=test.indexOf(' window.runs161=0');
  assert(start>0&&end>start);
  const mock='<!doctype html><html><head><meta charset="utf-8"></head><body><script>'+test.slice(start,end)+'</script></body></html>';
  const url='https://pokecatch-online.app/';
  await ctx.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:mock}):r.abort());
  connection=await install(port);
  await p.goto(url);
  console.log(await p.evaluate(()=>navigator.userAgent));
  const sel=p.locator('[data-pcp-maximize] select');
  await sel.selectOption('mega',{timeout:15000});
  await p.waitForTimeout(700);await p.reload();
  await p.waitForFunction(()=>document.querySelector('[data-pcp-maximize] select')?.value==='mega',null,{timeout:15000});
  console.log('PASS XPI selected Mega after reload');
  await p.evaluate(()=>{
   mock.adv.zone={id:717,foe:717};mock.adv.battle={zone:717,enemies:[{id:717,hp:35,maxHp:70,uid:'a'}]};
   mock.legTries={717:18};document.querySelector('#screen-underground').id='screen-adventure';
   store161();window.dispatchEvent(new Event('storage'));
  });
  const boss=p.locator('[data-pcp=boss-live] progress');
  for(const n of [18,19,20,21,22]){
   if(n===20)await p.locator('[data-pcp=afk]').first().evaluate(b=>b.click());
   assert.equal(await p.locator('[data-pcp=afk]').first().getAttribute('aria-checked'),String(n>=20));
   if(n>18)await p.evaluate(n=>{
    mock.legTries[717]=n;if(n<=20)mock.mons[1].level++;mock.adv.battle.enemies[0].hp=53-n;
    store161();window.dispatchEvent(new Event('storage'));
   },n);
   await p.waitForFunction(n=>document.querySelector('[data-pcp=boss-live]')?.textContent.includes('投球 '+n+' 次'),n,{timeout:15000});
   const [ratio,width]=await boss.evaluate(e=>[e.position,e.offsetWidth]);
   assert(width>0);assert.equal(ratio,(53-n)/70);
   console.log('PASS XPI boss',n,ratio,width);
  }
  assert.deepEqual(errors,[]);
  await require('./verify-native216.cjs')(p);
  assert.deepEqual(errors,[]);
 }finally{if(errors.length)console.error(errors.slice(0,3));connection?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
