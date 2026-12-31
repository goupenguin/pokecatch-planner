'use strict';
// Offline navigation and screenshot checks against the production planner.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const out=process.env.PCP_SHOTS,preview=process.argv.includes('--baseline'),quick=process.argv.includes('--quick');
const openPanel=require('./wild690.ui.cjs');
const engine=process.env.ENGINE407||'chromium';
const sizes=[[390,844],[820,1180],[1280,800]];
if(out)fs.mkdirSync(out,{recursive:true});
function demo(){
  const mon=(id,shiny=false,level=77)=>({id,uid:'demo'+id,reg:'kanto',level,xp:0,shiny,rank:5});
  const mons=[1,4,7,12,16,20,21,22,26,34,36,38,40,45,51,55,57,59,62,65,68,71,73,76,78,80,85,89,91,94,97,99,103,112,115,121,123,130,131,143,149,150].map((id,i)=>mon(id,i%5===0,70+i%31));
  const now=Date.now(),pension={pts:44000,lvSeen:8,supIn:1,tick:now,egg:190*60000,laid:110,eggs:[
   {uid:'fixtureEgg',id:172,sp:2,k:109,sd:1.25,laidAt:now-3.6e6,hatchAt:now+9e6}
  ],mons:[{mon:mon(25,true),candy:0},{mon:mon(132,true,12),sup:1,candy:0,at:now-3.6e6},{mon:mon(242),sup:1,candy:0,at:now-3.6e6}]};
  const s=PCP.slim({trainer:{id:633,since:777},mons,team:mons.slice(0,6).map(m=>m.uid),pension,stats:{hatched:109},wildN:5005,
    items:{'belue-berry':6,'berry-sitrus':13},money:37182,travel:{to:['johto']},adv:{chapter:0,unlocked:101,node:0,nodes:[{type:'wild',name:'Route 1'}],gifts:{},badges:['Forêt','Maître Kanto','Maître Johto']},mega:{g:{},s:{}},elite:{}});
  const roll=PCP.mkRoll(PCP_APP.data().wild.key,s.seed.since,s.seed.id);
  for(let k=110;k<5000;k++)if(roll('two',k,0)<.2&&roll('egg',k,2)>=.01&&roll('egg',k,0)>.15625&&roll('egg',k+1,0)<.078125){s.eggLaid=k;break}
  s.dexCaught=s.mons.map(m=>m.i);s.dexShiny=s.mons.filter(m=>m.s).map(m=>m.i);
  Object.assign(s,{_sig:'demo767',_calcSig:'demo767',readAt:now,wildGifts:{},buffs:{},capture505:{on:true,shiny:true,open:Object.keys(PCP_APP.data().species.regions)}});
  window.snap767=s;PCP_APP.setSnap(s,'manual');
}
async function run(b,w,h){
 const {page:p,errors,loc,tap}=await openPanel(b,w,h);
 p.setDefaultTimeout(9000);
 const signal=async key=>{
   await p.waitForSelector('#main[data-page="'+key+'"]:not([inert])');
   await p.evaluate(()=>window.scrollTo(0,0));
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
 };
 const record=async key=>{
   const data=await p.evaluate(()=>{
    const main=document.querySelector('#main');
    return {wide:document.documentElement.scrollWidth-innerWidth,top:Math.round(main.getBoundingClientRect().top),items:[...main.children].slice(0,8).map(x=>x.className||x.tagName),head:main.innerText.slice(0,61),writes:window.saveWrites};
   });
   console.log(w,key,JSON.stringify(data));
   if(out)await p.screenshot({path:path.join(out,engine+'-'+w+'-'+key+'.png'),scale:'css'});
   assert.equal(data.writes,0);assert.equal(data.wide,0,key);assert.deepEqual(errors,[]);
 };
 try{
  await p.evaluate(demo);await signal('home');await record('home');
  for(const [group,tabs] of [['lv',['breed','box']],['dex',['wild','trade']],['home',['ug','raids']],['farm',['story']],['rem',[]]]){
   await tap('#tabs .main-tabs [data-t="'+group+'"]');await signal(group);
   if(!quick)await record(group);
   for(const tab of tabs){
     if(quick&&tab!=='breed')continue;
     await tap('#tabs .subtabs [data-t="'+tab+'"]');await signal(tab);
     if(tab==='breed')await loc('[data-breed-lazy=eggs] [data-current446]').waitFor({state:'attached'});
     await record(tab);
   }
   if(quick)break;
  }
  assert.deepEqual(errors,[]);
 }catch(err){console.log(errors);if(out)await p.screenshot({path:path.join(out,engine+'-'+w+'-failure.png'),scale:'css'}).catch(()=>{});throw err}finally{await p.close()}
}
(async()=>{const browser=await pw[engine].launch({headless:true});try{for(const [w,h] of sizes)await run(browser,w,h)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
