'use strict';
// Offline. Simulate a settings write that is already visible in storage.get,
// but whose onChanged notification has not reached the game tab yet.
const assert=require('node:assert/strict');
const run=require('./candy514.ui.cjs');
function prepare(kind){
 const E=real440.Game,s=E.S,m=E.getMon(2);
 m.level=78;m.rank=3;m.xp=E.xpForNext(78,m)-810000*3-202500;
 s.items={'exp-candy-s':30,'exp-candy-m':70,'exp-candy-xl':50,'exp-candy-big':100,'rare-candy':25};
 s.candyRare=true;E.save();real440.Screens.team.render();
 const storage=browser.storage.local,get=storage.get;
 const t=window.gate649={reads:0,afterXp:0};
 storage.get=async keys=>{
  const result=await get(keys);
  const rare=[].concat(keys).find(k=>k.startsWith('pcpFeedRare514-'));
  if(!rare||!Array.isArray(keys)||!keys.some(k=>k.startsWith('pcpReserve429-')))return result;
  t.reads++;
  if(at440.length){
   t.afterXp++;
   const owner=rare.slice('pcpFeedRare514-'.length);
   if(kind==='toggle')result[rare]=false;
   if(kind==='invalid')result[rare]='false';
   if(kind==='reserve')result['pcpReserve429-'+owner]=25;
   if(kind==='line')result['pcpCardLine615-'+owner]='red';
   if(kind==='orange')result['pcpCardLine615-'+owner]='orange';
   if(kind==='rejected')throw Error('offline setting unavailable');
   if(kind==='cancel')await new Promise(resolve=>{t.release=resolve});
  }
  return result;
 };
}
async function probe(page,unused,kind){
 const action=page.locator('[data-pcp=feed503]');
 await action.tap();
 if(kind==='cancel'){
  await page.waitForFunction(()=>gate649.release);
  await action.tap();
  await page.evaluate(()=>gate649.release());
 }
 await page.waitForFunction(()=>window.plans&&document.querySelector('[data-pcp=feed503]').textContent!=='取消喂糖');
 await page.waitForTimeout(80);
 const state=await page.evaluate(()=>({
  rare:real440.Game.S.items['rare-candy'],order:at440.map(x=>x[2]),reads:gate649.afterXp,plans:plans,
  level:real440.Game.getMon(2).level,info:document.querySelector('[data-pcp=feed514]').innerText
 }));
 console.log(kind,JSON.stringify({rare:state.rare,used:state.order.length,level:state.level,reads:state.reads}));
 const proceed=kind==='same';
 assert.equal(state.rare,proceed?4:25,'check current preference before first rare');
 assert.equal(state.reads,1,'read once at the transition, never per candy');
 assert.equal(state.level,proceed?100:79);
 assert.deepEqual(state.order,['exp-candy-big','exp-candy-big','exp-candy-big','exp-candy-xl',...Array(proceed?21:0).fill('rare-candy')]);
 assert.equal(state.plans,1);
 if(!proceed)assert.match(state.info,/已取消|设置|配置|预留|策略/);
}
(async()=>{
 const kinds=process.argv.slice(3);
 for(const k of kinds.length?kinds:['toggle','reserve','line','orange','invalid','rejected','cancel','same'])await run(k,{prepare,probe});
})().catch(e=>{console.error(e);process.exitCode=1});
