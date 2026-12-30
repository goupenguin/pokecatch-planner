'use strict';
const assert=require('node:assert/strict');
const width=Number(process.argv[2])||390;
require('./page407.cjs')(async(page,errors)=>{
 const q='[data-pcp=taste]',rolls='[data-pcp=taste-rolls]';
 await page.evaluate(()=>{
   const ids=[73831,248,473,461,464,471,131,6,9,149];
   const mons=ids.map((id,i)=>({id,uid:501+i,level:86,rank:3,shiny:i===0,td:0,where:'box',
     taste:i===0?{h:'def',up:{def:9.0377},sw:{},n:0}:null}));
   // Also add an already minus-speed Primal Groudon (uid 601)
   mons.push({id:73831,uid:601,level:86,rank:3,shiny:true,td:2,where:'box',taste:{h:'spe',up:{def:9.0377},sw:{},n:0}});
   mock.mons=mons;
   mock.team=mons.slice(0,6).map(m=>m.uid);
   mock.eventTeams={bloc:mons.slice(0,10).map(m=>m.uid),candy:mons.slice(0,6).map(m=>m.uid),'under:0':mons.slice(0,3).map(m=>m.uid)};
   mock.items={'mystery-candy':10,'taste-spicy':25,'taste-dry':25};
   mock.lastTick=Date.now();
   const day=PCP.ugDate();
   setup407.pcpEvtDay={candy:{day,type:'grass'},bloc:{day,boss:71,taste:'atk'}};
   mock.adv={chapter:2,unlocked:101,badges:{'Maître Hoenn':1,'Maître Kalos':1},nodes:[{name:'Route 1',type:'wild',id:16}],node:0};
   store161();
   window.dispatchEvent(new Event('pcp-save-ready'));
   const root=document.createElement('div');root.id='modal-root';root.className='open';document.body.append(root);
   const el=document.createElement('button');document.body.append(el);
   window.open680=(u,hate)=>{
     el.dataset.uid=String(u);el.click();
     root.innerHTML='<div class="mon-modal"><div class="mon-card"><div class="dc-head"><h2>原始固拉多</h2><span class="shiny-mk"></span></div><div class="dc-hero"><img class="art" src="/art/73831.png"></div><div class="dc-facts"><span class="lvl">Lv.86</span></div></div></div>';
     window._u680=u;window._h680=hate;
   };
   window.dialog680=()=>{
     root.innerHTML='<div class="gt-modal"><div class="dc-sum"><span>原始固拉多</span><span class="shiny-mk"></span></div><div class="gt-pv"></div><div class="gt-sqs"><button class="gt-sq no" data-k="'+window._h680+'">-</button></div><div class="gt-mysbox"></div><button class="gt-give">给予</button></div>';
     root.querySelector('.gt-give').onclick=()=>{window.unwanted680++};
   };
   window.unwanted680=0;
   window.close680=()=>root.replaceChildren();
 });
 const before=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));

 // 1. Unfed Primal Groudon (h=def): shows 比较减速度, 4 builds, bloc + boss fallback work
 await page.evaluate(()=>open680(501,'def'));await page.waitForTimeout(80);
 await page.evaluate(()=>dialog680());
 await page.waitForFunction(r=>document.querySelector(r)?.childElementCount===3,rolls,{timeout:5000});
 const fold=page.locator(q+' [data-pcp=taste-preview]');
 assert.match(await fold.locator('> summary').textContent(),/比较减速度/);
 await fold.locator('> summary').tap();
 const cmp=fold.locator('section[data-taste680]');
 assert.equal(await cmp.locator('div b').count(),4);
 assert.match(await cmp.innerText(),/↓速度/);
 assert(await cmp.evaluate(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().right<=innerWidth+1));

 for(const mode of ['方块','首领','糖厂']){
   const btn=cmp.getByText(mode,{exact:true});
   await btn.tap();
   await page.waitForFunction(label=>{
     const s=document.querySelector('[data-taste680]');
     if(!s)return false;
     const bs=[...s.querySelectorAll('div b')].map(x=>x.textContent);
     return bs.length===4&&bs.every(x=>x&&!/NaN|undefined/.test(x))&&s.textContent.includes(label);
   },mode==='方块'?'今日方块':mode==='糖厂'?'今日糖厂':'固拉多',{timeout:20000}).catch(async e=>{
     console.error('DEBUG',mode,await cmp.innerText());
     throw e;
   });
 }
 const scores=await cmp.locator('div b').allTextContents();
 const posted=await page.evaluate(()=>posts725.length);
 assert.equal(posted,4);
 const candy=cmp.getByText('糖厂',{exact:true});
 await candy.tap();await candy.waitFor();
 assert.deepEqual(await cmp.locator('div b').allTextContents(),scores);
 assert.equal(await page.evaluate(()=>posts725.length),posted);
 // A stale click must not start a replay when a storage read finishes after closing.
 await page.evaluate(()=>{
   const local=browser.storage.local,get=local.get;
   local.get=keys=>Array.isArray(keys)&&keys.some(k=>k.startsWith('pcpCandyReplay404_'))?
     new Promise(resolve=>{window.unblock725=()=>{local.get=get;resolve({})}}):get(keys);
 });
 await candy.tap();await page.waitForFunction(()=>!!window.unblock725);
 await fold.locator('> summary').tap();
 await page.waitForFunction(()=>document.querySelector('[data-taste680]').textContent.includes('已停止试算'));
 await page.evaluate(()=>unblock725());
 await fold.locator('> summary').tap();
 await candy.tap();await candy.waitFor();
 assert.deepEqual(await cmp.locator('div b').allTextContents(),scores);
 assert.equal(await page.evaluate(()=>posts725.length),posted);
 // Close fold cleanly
 await fold.locator('> summary').tap();

 // 2. Already minus-speed Primal Groudon (h=spe): preserves taste, no reroll comparison
 await page.evaluate(()=>close680());await page.waitForTimeout(80);
 await page.evaluate(()=>open680(601,'spe'));await page.waitForTimeout(80);
 await page.evaluate(()=>dialog680());
 await page.waitForFunction(s=>document.querySelector(s)?.textContent.includes('保留口味'),q,{timeout:5000});
 assert.equal(await page.locator('[data-taste680]').count(),0);
 assert.doesNotMatch(await page.locator(q+' [data-pcp=taste-preview] > summary').textContent(),/比较减速度/);

 assert.equal(await page.evaluate(()=>window.unwanted680),0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),before);
 assert.deepEqual(errors,[]);
 console.log('PASS taste680 native',process.env.ENGINE407||'chromium',width,'bloc+boss+candy, repeat and late read after close, minus-speed preserved, no game writes/clicks');
},{width,height:width===390?844:width===820?1180:800,mini:true,prepare407:async page=>{
  await page.evaluate(()=>{
    window.posts725=[];
    window.Worker=class extends Worker{postMessage(d,...args){
      if(d?.experiment?.mode==='candy'&&d.experiment.mons?.[0]?.u===501)posts725.push(d.experiment.paired403);
      return super.postMessage(d,...args);
    }};
    const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
    const d=new Date(day+'T12:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+5)%7));
    const tuesday=d.toISOString().slice(0,10);
    localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'grass'},bloc:{day,boss:71,taste:'atk'},mega:{week:tuesday,boss:73831}}));
  });
}}).catch(e=>{console.log('FAIL',e.stack?.slice(0,900));process.exitCode=1});
