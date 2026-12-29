'use strict';
// Offline EventTeam with no lending tab. Script only the candidate lineup.
// Compare both directions in the actual worker and check the saved preset.
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject,scene}=require('./vx633-all-teamswitch-matrix.test.cjs');
const id=73831,key='zone:'+id;
async function run(browser,empty,upgrade){
 const page=await open(browser,390,844);
 const strong=[382,693,407,130,230,226].map(n=>'m'+n),weak=strong.with(5,'m114');
 const [current,own]=upgrade?[weak,strong]:[strong,weak];
 try{
  await page.evaluate(({current,empty,key,id})=>{
   const a=client633,E=a.Game,s=E.S;
   s.mons=[382,693,407,130,230,226,114].map((id,j)=>({id,uid:'m'+id,level:100,rank:j===5?4:j===6?0:5,
     shiny:j<5,xp:0,...(j<5?{taste:{h:'spe',up:{spa:25}}}:{})}));
   s.team=current;s.eventTeams={[key]:empty?[]:current.slice()};
   s.elite={[id]:{t:1,mc:{caught:true}}};s.adv.unlocked=s.adv.chapter=101;
   E.save();window.duels678=[];window.wins678=[];window.touches678=0;
   document.addEventListener('pointerdown',e=>{if(e.target.closest('#evt-team,#evt-pc'))touches678++},true);
   window.Worker=class extends Worker{
    postMessage(m,...rest){
     if(m.t==='compare91'){
      duels678.push([m.current,m.plan,m.bid]);
      this.addEventListener('message',({data})=>{if(data.result)wins678.push(data.result)});
     }
     super.postMessage(m,...rest);
    }
   };
  },{current,empty,key,id});
  await inject(page);
  await scene(page,{key,attr:'mr-team',value:String(id),id,size:6,tier:2,own,loans:[],realDuel:true});
  const state=()=>page.evaluate(key=>({queries:duels678,result:wins678,status:test633.status(),party:saved633().team,
   saved:saved633().eventTeams[key]||[],touches:touches678,
   slots:[...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(e=>e.dataset.uid)}),key);
  try{
   await page.waitForFunction(()=>{const s=test633.status();return s.done&&!s.running},null,{timeout:18000});
   const r=await state(),expect=upgrade||!empty?strong:[];
   assert.deepEqual(r.queries,[[current,own,id]]);
   assert.equal(r.result.length,1);assert.equal(r.result[0].upgrade,upgrade);
   assert.equal(r.result[0].currentTrial.n,4000);assert.equal(r.result[0].planTrial.n,4000);
   assert.deepEqual(r.party,current);assert.deepEqual(r.slots,expect);assert.deepEqual(r.saved,expect);
   assert.equal(r.touches,upgrade?(empty?6:1):0);
   assert.deepEqual(page.errors,[]);
   console.log('PASS',browser.browserType().name(),{empty,upgrade,actions:r.touches,old:r.result[0].current,new:r.result[0].plan});
  }catch(err){console.error(JSON.stringify(await state()).slice(0,1500));throw err}
 }finally{await page.close()}
}
(async()=>{
 for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const b=await pw[engine].launch({headless:true});
  try{for(const empty of [true,false])for(const upgrade of [false,true])await run(b,empty,upgrade)}
  finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
