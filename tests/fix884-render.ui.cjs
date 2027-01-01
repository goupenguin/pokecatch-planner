'use strict';
// The game's persistent display preferences are separate from planner preferences.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
async function test(browser){
  const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}});
  try{
    await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><main id="app"></main>'}));
    await p.goto('https://planner.test/');
    await p.evaluate(()=>{
      window.PCP={};window.settings={paused:false};
      window.mount884=()=>window.r=PCP.renderMode519({state:settings,dead:()=>false,syncWatch(){},onVis(){}});
      window.key='pokecatch-perf';window.bak='pcp-perf-backup579';
      window.original=JSON.stringify({weather:true,banner:true,glint:true,bg:false,glass:true,sleep:120000,atk:false});
      localStorage.setItem(key,original);
      window.writes=0;const put=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
      Storage.prototype.setItem=function(k,v){if(k===key)writes++;return put.call(this,k,v)};
      Storage.prototype.removeItem=function(k){if(k===key)writes++;return remove.call(this,k)};
    });
    await p.addScriptTag({path:path.resolve(__dirname,'../chrome/render-mode.js')});
    const before=await p.evaluate(()=>{
      mount884();for(let i=0;i<50;i++)window.dispatchEvent(new Event('pcp-deep-idle583'));
      return [writes,localStorage.getItem(key)===original,localStorage.getItem(bak),r.info().boost];
    });
    if(process.argv.includes('--baseline')){console.log('baseline',browser.browserType().name(),before.slice(0,2));return}
    assert.deepEqual(before,[0,true,null,true]);
    for(const exit of ['pause','boost','full','dispose','opt-out']){
      const value=await p.evaluate(exit=>{
        settings.paused=false;localStorage.setItem(key,original);r.change('auto');r.changeBoost(true);
        r.changeNative(true);
        const read=()=>JSON.parse(localStorage.getItem(key));
        const applied=read();
        localStorage.setItem(key,JSON.stringify({...applied,banner:true,sleep:300000,atk:true,foreign:'keep'}));
        const n=writes;for(let i=0;i<20;i++)window.dispatchEvent(new Event('pcp-deep-idle583'));
        const stable=n===writes;
        if(exit==='pause'){settings.paused=true;window.dispatchEvent(new Event('pcp-pause'))}
        if(exit==='boost')r.changeBoost(false);
        if(exit==='full')r.change('full');
        if(exit==='dispose'){r.dispose();r.dispose();mount884()}
        if(exit==='opt-out')r.changeNative(false);
        const after=read();
        settings.paused=false;window.dispatchEvent(new Event('pcp-pause'));
        return {stable,wasOff:applied.glint===false&&applied.weather===false,after,clean:localStorage.getItem(bak)===null&&!r.info().nativePerfSynced};
      },exit);
      assert.deepEqual(value,{stable:true,wasOff:true,after:{weather:true,banner:true,glint:true,bg:false,glass:true,sleep:300000,atk:true,foreign:'keep'},clean:true},exit);
    }
    const migration=await p.evaluate(()=>{
      r.dispose();localStorage.setItem(bak,original);localStorage.setItem(key,JSON.stringify({...JSON.parse(original),weather:false,glint:false,glass:false,banner:false,atk:true}));
      mount884();const migrated=JSON.parse(localStorage.getItem(key));
      r.dispose();localStorage.removeItem(key);mount884();r.changeNative(true);const active=r.info().nativePerfSynced;
      r.changeNative(false);const absent=localStorage.getItem(key)===null;
      localStorage.setItem(key,'invalid-json');const count=writes;r.changeNative(true);r.dispose();
      return {migrated,active,absent,untouched:count===writes,styles:document.querySelectorAll('#pcp-render74').length};
    });
    assert.deepEqual(migration,{migrated:{weather:true,banner:true,glint:true,bg:false,glass:true,sleep:120000,atk:true},active:true,absent:true,untouched:true,styles:0});
    console.log('PASS',browser.browserType().name(),'default writes 0, manual edit x5, legacy, missing and malformed settings, teardown');
  }finally{await p.close()}
}
(async()=>{for(const name of ['chromium','firefox']){
  const b=await pw[name].launch({headless:true});try{await test(b)}finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
