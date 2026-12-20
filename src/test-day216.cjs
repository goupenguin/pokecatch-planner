const assert=require('node:assert/strict');
global.self=global;require('./core.js');
const W=require('./data/wild.json');
const snapshot={story:{unlocked:101},dexShiny:[349,446],mons:[]};
const rows=at=>PCP.mapEvents216(W,snapshot,Date.parse(at),6,true);
for(const [time,hour] of [['2026-12-14T15:59Z',23],['2026-07-15T15:59Z',22],
                         ['2026-03-29T16:00Z',22],['2026-10-25T16:00Z',23]]){
 const active=rows(time).filter(x=>x.daily&&x.start===Date.parse(time));
 assert(active.length>=2);
 for(const row of active){
   assert.equal(new Date(row.end).getUTCHours(),hour);
   assert.notEqual(PCP.ugDate(row.end),PCP.ugDate(row.end-1));
   assert(!row.ids.some(id=>snapshot.dexShiny.includes(id)));
   for(const id of row.ids){
     const slot=PCP.spotWindows(W,id,row.start,101).find(x=>x.start===row.start&&x.rule.chapter===row.ci);
     assert.equal(slot.end,row.end);
   }
 }
}
assert.deepEqual(PCP.mapEvents216(W,{...snapshot,story:{unlocked:1}}),[]);
require('./native-fixture216.cjs')(async(page,errors)=>{
 const map=page.locator('#screen-map.active'),panel=map.locator('[data-pcp=map216]');
 const daily=panel.locator('[data-day216]'),summary=daily.locator('summary');
 const pick=id=>daily.locator('[data-species216="'+id+'"]:enabled');
 const queue=()=>page.evaluate(()=>window.__pcpWildLockQueueState());
 await map.locator('[data-route2113="wild"]').click();
 await summary.click();await pick(412).waitFor();
 assert.match(await daily.innerText(),/210号道路南段/);
 assert.match(await daily.innerText(),/好友狩猎区 · 格斗系/);
 assert.equal(await pick(41201).count(),0);
 const before=await queue();
 await pick(412).click();assert.equal(await panel.locator('select').inputValue(),'412');
 assert.deepEqual(await queue(),before);
 await summary.click();
 // The page was suspended over Paris midnight. Clicking a stale button must
 // revalidate instead of selecting yesterday's form.
 await pick(412).evaluate(b=>b.addEventListener('click',()=>{
   const clock=Date.now;Date.now=()=>clock()+90000;
 },{capture:true,once:true}));
 await pick(412).click();
 assert.match(await panel.locator('[role=status]').innerText(),/已轮换/);
 await pick(41201).waitFor();
 assert.equal(await pick(412).count(),0);
 assert.match(await daily.innerText(),/206号道路/);
 assert.deepEqual(await queue(),before);
 await page.setViewportSize({width:760,height:360});
 await pick(41201).click();
 assert.equal(await panel.locator('select').inputValue(),'41201');
 assert.deepEqual(await queue(),before);
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS daily map, DST, unlocks, horizon, rollover and native selection without scheduling');
},async()=>{
 document.querySelector('.active').className='';
 document.body.insertAdjacentHTML('afterbegin','<div id="screen-map" class="active"></div>');
 const owner=JSON.stringify({since:123,id:45});
 const q={v:1,items:[],updatedAt:1,edit31:1,prefs:[{owner,off:true,skip:[]}]};
 localStorage.setItem('pcp-wild-lock-queue',JSON.stringify(q));
 await browser.storage.local.set({pcpWildLockQueue:q});
},'2026-12-14T22:59:15Z').catch(e=>{console.error(e);process.exitCode=1});
