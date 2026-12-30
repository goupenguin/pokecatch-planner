'use strict';
// Real offline planner, two entry points. No live save or remote assets.
const {prepare699}=require('./slim699.ui.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',before=process.argv.includes('--baseline715');
const root=path.resolve(process.env.PCP_PANEL699||'chrome');
async function run(browser,width,height){
  const {page:p,load,errors}=await prepare699(browser,width,height,root);
  const tap=x=>x[width<1000?'tap':'click']();
  const shot=async name=>{
    if(process.env.SHOTS715)await p.screenshot({path:path.join(process.env.SHOTS715,engine+'-'+width+'-'+name+'.png')});
  };
  const measure=async el=>{
    await el.evaluate(e=>e.scrollIntoView({block:'center'}));
    const box=await el.evaluate(e=>{
      const r=e.getBoundingClientRect();
      return [e.scrollWidth-e.clientWidth,r.left,r.right-innerWidth,r.height];
    });
    assert.ok(box[0]<=1&&box[1]>=-1&&box[2]<=1&&box[3]>50,JSON.stringify(box));
  };
  try{
    await load();
    await p.evaluate(()=>{
      const original=PCB.banAdvice;
      window.evals715=[];
      PCB.banAdvice=(mons,...args)=>{evals715.push(mons.map(m=>[m.u,...m.b||[]]));return original(mons,...args)};
      window.snap715=(ban,who=77,shiny=true,level=100)=>{
        const mons=[82,644,74601,598,470,254].map((id,i)=>({uid:i+1,id,level:i?100:level,rank:5,shiny:i?true:shiny,ban:i?[]:ban}));
        const s=PCP.slim({mons,team:[1,2,3,4,5,6],trainer:{since:1,id:who},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mega:{},elite:{},wildN:100},{});
        s.cur={foe:73821,elite:5,chroma:0};
        window.current715=s;PCP_APP.setSnap(s,'manual');
      };
      snap715(['thunder-wave']);
    });
    await tap(p.locator('#tabs [data-t=lv]').first());
    await tap(p.locator('#tabs [data-t=box]').first());
    const care=p.locator('[data-box-care="1"]'),mon=p.locator('#boxg [data-ug-member="1"]');
    const ban=host=>host.getByRole('button',{name:/禁招/});
    const context=host=>host.evaluate(el=>({text:el.textContent.slice(-184),count:evals715.length,settings:current715.mons[0].b,active:el.querySelector('button[aria-pressed=true]')?.textContent}));
    await tap(care.locator(':scope>summary'));await tap(ban(care));
    await measure(care);await shot('box');
    const initial=await context(care);
    for(let i=0;i<2;i++){await tap(care.getByRole('button',{name:/升阶/}));await tap(ban(care))}
    await tap(ban(care));
    const repeated=await context(care);
    if(!before){
      assert.match(initial.text,/已禁用\s*电磁波/);
      assert.match(initial.text,/只比较方块伤害/);assert.match(initial.text,/手动调整/);
      assert.deepEqual(initial.settings,['thunder-wave']);assert.equal(repeated.count,initial.count);
    }
    await tap(mon);
    const modal=p.locator('dialog.ug302pane[open]');
    await tap(ban(modal));
    await measure(modal);await shot('modal');
    const start=await context(modal);
    await p.evaluate(()=>snap715(['supersonic']));
    await p.waitForFunction(()=>document.querySelector('#boxg')?._snap===current715);
    const changed=await context(modal),after=await context(care);
    const label=r=>r.text.match(/已禁用\s*([^按建只\s]+)/)?.[1];
    console.log(before?'BASELINE':'CHECK',engine,width,'repeated',repeated.count-initial.count,'modal',label(start),label(changed),'box after',after.active);
    if(before){
      assert.equal(repeated.count-initial.count,3);
      assert.equal(label(start),'thunder-wave');assert.equal(label(changed),label(start));
      assert.match(after.active,/升阶/);
    }
    if(!before){
      for(const row of [changed,after]){
        assert.match(row.active,/禁招/);assert.match(row.text,/已禁用\s*超音波/);
        assert.doesNotMatch(row.text,/已禁用\s*电磁波/);assert.deepEqual(row.settings,['supersonic']);
      }
      await shot('changed');
      // Push an inventory-only save (worker certifies unchanged combat input).
      // Both views should update their stock hint without recomputing a ban.
      const n=changed.count;
      await p.evaluate(()=>{
        const a=structuredClone(current715);a._sig='stock-a';a._calcSig='same-combat';
        a.items={'mystery-candy':0};PCP_APP.setSnap(a,'manual');
      });
      await p.waitForFunction(()=>document.querySelector('#boxg')?._snap?._sig==='stock-a');
      const refreshed=await p.evaluate(()=>{
        const b=structuredClone(current715);b._sig='stock-b';b._calcSig='same-combat';
        b.items={'mystery-candy':50};current715=b;PCP_APP.setSnap(b,'live572');
        return [document.querySelector('dialog.ug302pane[open] details>summary').textContent,
          document.querySelector('[data-box-care="1"]>summary').textContent,evals715.length];
      });
      assert.equal(refreshed[2],n);assert.ok(refreshed.slice(0,2).every(x=>x.includes('彩虹糖')&&!x.includes('缺')));
      await p.evaluate(()=>snap715(['supersonic'],77,true,99));
      await p.waitForFunction(()=>document.querySelector('#boxg')?._snap===current715);
      assert.match((await context(modal)).text,/99 级/);assert.equal((await context(modal)).count,n+2);
      await tap(modal.getByRole('button',{name:'返回名单'}));
      await tap(care.getByRole('button',{name:/口味/}));
      const fold=care.locator('[data-pcp=taste-preview]');
      await tap(fold.locator(':scope>summary'));
      await tap(care.locator(':scope>summary'));
      await p.waitForFunction(()=>!document.querySelector('[data-box-care="1"] [data-pcp=taste-preview]')?.open);
      await tap(care.locator(':scope>summary'));await tap(ban(care));
      assert.equal((await context(care)).count,n+2);
      await tap(mon);await tap(ban(modal));
    }
    await p.evaluate(()=>snap715([],77,false));await modal.waitFor({state:'detached'});
    await p.waitForFunction(()=>document.querySelector('#boxg')?._snap===current715);
    await tap(mon);await tap(ban(modal));
    if(!before)assert.match((await context(modal)).text,/已禁用\s*无/);
    await p.evaluate(()=>snap715([],88,false));await modal.waitFor({state:'detached'});
    await p.waitForFunction(()=>document.querySelector('#boxg')?._snap===current715);
    assert.equal(await p.locator('[data-box-care][open]').count(),0);
    assert.deepEqual(await p.evaluate(()=>[saveWrites,localStorage.getItem('gachamon-save-v1')]),[0,null]);
    assert.deepEqual(errors,[]);console.log('PASS moves715 UI',engine,width);
  }finally{await p.close()}
}
(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{for(const size of [[390,844],[820,1180],[1280,800]])if(!process.env.VIEW715||+process.env.VIEW715===size[0])await run(browser,...size)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
