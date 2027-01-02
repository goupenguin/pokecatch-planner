'use strict';
// Two real userscript instances with separate runtimes and one IndexedDB.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
async function test(engine){
  const b=await pw[engine].launch({headless:true});
  try{
    const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',timezoneId:'Asia/Shanghai'});
    const host='https://pokecatch-online.app/',errors=[];
    await ctx.route('**/*',r=>r.request().url()===host?r.fulfill({contentType:'text/html',body:'<!doctype html><div id="app"></div>'}):r.abort());
    await ctx.addInitScript(()=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){if(k==='gachamon-save-v1')throw Error('unexpected game write');return write.call(this,k,v)};
    });
    async function open(){
      const p=await ctx.newPage();p.setDefaultTimeout(15000);
      p.on('pageerror',e=>errors.push(e.message.slice(0,110)));
      await p.goto(host);await p.addScriptTag({path:path.resolve('pcplanner.user.js')});
      await p.locator('[data-pcp=btn]').evaluate(el=>el.click());
      const f=await(await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
      await f.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&window.PCP_CACHE);
      return f;
    }
    const [a,c]=await Promise.all([open(),open()]);
    const send=(frame,tag,epoch=0)=>frame.evaluate(async({tag,epoch})=>{
      const key='key-'+tag;
      return browser.runtime.sendMessage({pcp:'calcWrite884',delta:{epoch,byKey:{[key]:{at:Date.now(),tag,res:{value:tag}}},byTag:{[tag]:key}}});
    },{tag,epoch});
    const read=f=>f.evaluate(async()=>{await PCP_CACHE.ready();return Object.keys(PCP_CACHE.byKey).sort()});
    const tags=Array.from({length:8},(_,i)=>'slot'+i);
    const status=await Promise.all(tags.map((k,i)=>send(i%2?a:c,k)));
    assert(status.every(x=>x?.ok===true),JSON.stringify(status));
    for(const f of [a,c])assert.deepEqual(await read(f),tags.map(k=>'key-'+k));
    const reset=await a.evaluate(()=>browser.runtime.sendMessage({pcp:'calcWrite884',delta:{epoch:'next',reset:true,byKey:{},byTag:{}}}));
    assert(reset?.ok);
    assert((await send(c,'old')).stale);
    assert.deepEqual(await read(c),[]);
    assert((await send(c,'new','next')).ok);
    assert.deepEqual(await read(a),['key-new']);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'two local tabs, eight concurrent commits, reset, old result ignored, new result visible and no save writes');
  }finally{await b.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await test(engine)})().catch(e=>{console.error(e);process.exitCode=1});
