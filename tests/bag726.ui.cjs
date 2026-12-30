'use strict';
// Exercise the actual queue component with synthetic paid-plan receipts.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {setup,files,D}=require('./plan642-goals.test.cjs');
const root=path.resolve(process.env.PCP_ROOT726||'chrome'),script=process.env.PCP_USER726;
const dest=path.resolve(process.env.PCP_SHOTS726||'dist/qa726');
fs.mkdirSync(dest,{recursive:true});
async function check(browser,name,width,height){
  const outer=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block',timezoneId:'Asia/Shanghai'});
  const errors=[];outer.on('pageerror',e=>errors.push(e.message));outer.setDefaultTimeout(12000);
  try{
    const host='https://pokecatch-online.app/';
    await outer.route('**/*',r=>r.request().url()===host?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><div id="app"></div>'}):
      r.request().resourceType()==='image'?r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'}):r.abort());
    await outer.addInitScript(()=>{
      const write=Storage.prototype.setItem;
      window.saveWrites726=0;
      Storage.prototype.setItem=function(k,v){
        if(k==='gachamon-save-v1')throw Error('game write '+(++window.saveWrites726));
        return write.call(this,k,v);
      };
    });
    await outer.goto(host);
    let p=outer;
    if(script){
      await outer.addScriptTag({path:path.resolve(script)});
      await outer.locator('[data-pcp=btn]').evaluate(b=>b.click());
      p=await (await outer.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
      await p.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&PCP_APP.data().moves);
    }else{
      await outer.addStyleTag({path:path.join(root,'style.css')});
      for(const f of files)await outer.addScriptTag({path:path.join(root,f+'.js')});
    }
    await p.evaluate(embedded=>{
      const host=document.createElement('main');
      // Keep the live script's #main intact. Its asynchronous home refresh owns
      // that element and would replace the synthetic queue during this test.
      host.id=embedded?'test-queue726':'main';
      host.innerHTML='<section id="hub" class="card"></section>';
      if(embedded)document.body.prepend(host);
      else document.body.replaceChildren(host);
    },!!script);
    await p.evaluate(setup,D);
    await p.evaluate(()=>{
      const t=fixture642;
      Object.assign(t.team[0],{l:100,r:4});
      Object.assign(t.team[1],{i:147,l:100,r:4});
      t.snap.items={'exp-candy-big':99999};
      t.snap.under.gems={'dragon:2':5,'flying:2':5};
      t.event('candy');t.event('bloc');
      window.before726=JSON.stringify(t.snap);
      t.draw();
    });
    const card=p.locator('[data-roi570]'),one=card.locator('[data-slot641="1"]'),two=card.locator('[data-slot641="2"]');
    const text=async el=>(await el.innerText()).replace(/\s+/g,' ');
    assert.match(await text(one),/快龙.*5 阶手选飞行系稀有宝石 × 5/);
    assert.match(await text(two),/迷你龙.*材料够/);
    assert.equal(await card.locator('[data-gain642]').count(),2);
    const layout=async()=>assert.deepEqual(await card.evaluate(c=>{
      const bad=[];
      for(const n of [document.documentElement,c,...c.querySelectorAll('button,[data-slot641]')]){
        const r=n.getBoundingClientRect();
        if(r.width>0&&(n.clientWidth+1<n.scrollWidth||r.left< -1||r.right>innerWidth+1))bad.push(n.tagName);
      }
      const rows=[...c.querySelectorAll('[data-slot641]')];
      if(rows.length===2&&rows[0].getBoundingClientRect().bottom>rows[1].getBoundingClientRect().top+1)bad.push('overlap');
      return bad;
    }),[]);
    const shot=async tag=>{await layout();await card.screenshot({path:path.join(dest,[name,width,tag].join('-')+'.png')})};
    await shot('shared');
    await two.locator('[data-action641=pin]').tap();
    assert.match(await text(one),/迷你龙.*已置顶/);assert.doesNotMatch(await text(card),/手选/);
    await one.locator('[data-action641=unpin]').tap();
    assert.match(await text(one),/快龙.*手选/);
    assert(await p.evaluate(()=>before726===JSON.stringify(fixture642.snap)));
    await p.evaluate(()=>{
      const t=fixture642;
      t.snap.under.gems['flying:2']=4;
      PCP_UI570.changeQueue641(t.snap,'candy');t.draw();
    });
    assert.match(await text(two),/缺 1 颗升阶宝石/);
    assert.equal(await card.locator('[data-gain642=candy]').count(),0);
    assert.match(await text(card.locator('[data-pending-gain726=candy]')),/补齐材料后再练.*两只合练/);
    assert.match(await text(one),/手选.*飞行.*4/);
    assert.match(await text(one),/龙系稀有宝石 × 1/);
    await shot('short');
    await p.evaluate(()=>{fixture642.snap.under.gems['flying:2']=5;fixture642.draw()});
    assert.equal(await card.locator('[data-pending-gain726]').count(),0);
    assert.match(await text(one),/手选/);
    assert.equal(await outer.evaluate(()=>saveWrites726),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',name,width,height,script?'script':'extension modules','mixed gems, pin, no unpaid gain, refresh');
  }finally{await outer.close()}
}
(async()=>{
  for(const name of (process.env.ENGINE407||'chromium,firefox').split(',')){
    const browser=await pw[name].launch({headless:true});
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await check(browser,name,w,h)}
    finally{await browser.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
