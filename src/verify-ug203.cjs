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
  const mock='<!doctype html><html><head><meta charset="utf-8"></head><body><script>'+test.slice(start,end)+`
  mock.mons.push(...ids.map((id,j)=>({uid:j+101,id,level:100,rank:5,shiny:true})));
  mock.eventTeams={};
  mock.under.sent=0;mock.under.used={};mock.under.best=416;mock.under.next=['crystal','ancient','volcanic','dark'];
  mock.adv.zone={id:716,foe:716};mock.adv.battle={zone:716,enemies:[{id:716,hp:35,maxHp:70}]};
  document.querySelectorAll('.ug-theme').forEach((el,i)=>el.textContent=['水晶','远古','火山','幽暗'][i]);
  window.goCount=0;document.addEventListener('click',e=>{if(e.target.matches('[data-ug-go]'))goCount++});
  store161();`+'</script></body></html>';
  const url='https://pokecatch-online.app/';
  await ctx.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:mock}):r.abort());
  connection=await install(port);
  await p.goto(url);
  console.log(await p.evaluate(()=>navigator.userAgent));
  const sel=p.locator('[data-pcp-maximize] select');
  await sel.waitFor({timeout:15000});
  const mode=process.argv[2]||'clone';
  if(mode==='clone')await p.evaluate(()=>{
    for(const key of ['[data-pcp-maximize]','[data-pcp-ug-route]']){
      const node=document.querySelector(key);node.replaceWith(node.cloneNode(true));
    }
  });
  if(mode==='switch')await p.locator('[data-pcp-ug-toggle]').click({timeout:5000});
  if(mode==='silent')await sel.evaluate(e=>e.value='mega');
  else await sel.selectOption('mega',{timeout:15000});
  const btn=p.locator('[data-pcp-ug-toggle]'),route=p.locator('[data-pcp-ug-route]');
  const show=async()=>console.log(await sel.inputValue(),await p.locator('[data-pcp-maximize] small').textContent(),(await route.innerText()).slice(0,105),errors.slice(0,2));
  await show();if(mode!=='switch')await btn.click({timeout:4500});await show();
  assert.equal(await btn.getAttribute('aria-expanded'),'true');
  assert.equal(await sel.inputValue(),'mega');
  for(let i=0;i<18;i++){await p.waitForTimeout(1800);await show();if((await route.innerText()).includes('第10场'))break}
  assert.match(await route.innerText(),/第10场/);
  assert.match(await route.innerText(),/已排 10 场/);
  assert.match(await p.locator('[data-pcp-maximize] small').textContent(),/至尊晶洞/);
  assert.equal(await p.locator('[data-pcp-batch8]').count(),1);
  assert.match(await route.innerText(),/至尊晶洞/);
  await btn.click({timeout:5000});assert.equal(await btn.getAttribute('aria-expanded'),'false');
  await btn.click({timeout:5000});assert.match(await route.innerText(),/至尊晶洞/);
  assert.equal(await p.evaluate(()=>goCount),0);
  assert.deepEqual(errors,[]);
 }finally{if(errors.length)console.error(errors.slice(0,3));connection?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
