'use strict';
// Use the real EventTeam and planner worker in offline Chromium and Firefox.
// The optional stale proposal exercises the final replay, not native combat.
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {setup}=require('./friends472.ui.cjs'),{selected}=require('./client673.cjs');
const id=73831;
async function test(browser,stage,fixture={}){
 const {page:p,state,errors}=await setup(browser,'mega',390,'',{current:true,
  beforeOpen:p=>p.evaluate(({stage,fixture,id})=>{
    const a=real440,E=a.Game,s=E.S,key='zone:'+id;
    window.Cloud=a.Cloud;window.Game=E;
    const ids=[382,693,407,130,230,226,114];
    s.mons=ids.map((id,i)=>({id,uid:'m'+id,level:100,rank:i===5?4:i===6?0:5,shiny:i<5,xp:0,...(i<5?{taste:{h:'spe',up:{spa:25}}}:{})}));
    s.team=s.mons.slice(0,6).map(m=>m.uid);
    s.elite={[id]:{t:stage===7?0:stage-1,mc:{caught:stage!==7}}};
    s.eventTeams={[key]:fixture.empty?[]:s.team.slice()};
    s.adv.unlocked=s.adv.chapter=101;
    s.fl.used={};
    a.Cloud.friends.list=[{name:'样本',uid:'demo',since:201,pts:80,status:'accepted',lend:[{u:'a',id:10,level:1,rank:0,shiny:false}]}];
    window.pick678=[];window.started678=performance.now();window.report678=null;
    E.save();
    window.Worker=class extends Worker{postMessage(m,...rest){
      if(m.t==='friends472'&&m.kind==='boss'){
        if(fixture.stale)m={...m,team:s.team.with(5,'m114'),tempo647:true};
        pick678.push({bid:m.bid,stage:m.snap.elite?.[id],legacy:!!m.snap.legacyBoss677,capture:m.capture,offers:m.offers.length,team:m.team,current:m.current});
        this.addEventListener('message',({data})=>{
          if(data.result||data.error)window.report678=data;
        });
      }
      super.postMessage(m,...rest);
    }};
  },{stage,fixture,id}),
  open:p=>p.evaluate(({stage,id})=>{
    const a=real440,E=a.Game,key='zone:'+id;
    const btn=document.createElement('button');btn.id='test678';btn.dataset.mrTeam=id;
    btn.dataset.mrTier=String(stage);btn.textContent='队伍';
    btn.style.cssText='position:fixed;top:90px;left:45px;display:block;z-index:9000';
    const elite=stage===7?1:Math.min(stage,5);
    const label=stage===6?'捕捉 ✨':stage===7?'捕捉':'精英 '+['','I','II','III','IV','V'][elite];
    window.step678=a.MegaRaid.nextStep(id);
    btn.onclick=()=>{window.started678=performance.now();a.EventTeam.open(id,{key,zone:id,size:6,label,elite,cap:100,borrow:a.FriendLend.stepBorrow('elite:'+id+':'+stage,'hoenn')})};
    document.body.append(btn);return {selector:'#test678',key};
  },{stage,id})
 });
 try{
  const read=()=>p.evaluate(()=>({step:step678,queries:pick678,report:report678,gestures,debug,ms:Math.round(performance.now()-started678),
    leak:sentPersonal,slots:[...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(el=>el.dataset.uid),text:document.querySelector('[data-friend472]')?.textContent,
    panel:document.querySelector('.pm-chip')?.innerText?.slice(0,150)}));
  try{
    await p.waitForFunction(()=>window.report678&&document.querySelector('[data-friend472]')&&!/正在|核对中/.test(document.querySelector('[data-friend472]').innerText),null,{timeout:14000});
    const r=await read(),[actual,saved,starts]=await state();
    const out=r.report?.result;assert(out,JSON.stringify(r.report));
    assert.equal(r.step,stage);
    assert.equal(r.queries.length,1);assert.equal(r.queries[0].bid,id);
    assert.equal(r.queries[0].legacy,!selected.liveRage);
    assert.equal(r.queries[0].capture,stage===6);
    assert.deepEqual(out.mode575,{tier:stage===7?1:Math.min(5,stage),chroma:stage===6});
    assert.equal(r.leak,false);assert.deepEqual(errors,[]);assert.equal(starts,0);
    assert.deepEqual(actual,saved);assert.deepEqual(actual,r.slots);
    assert(!actual.includes('m114'),'should not choose the losing zero-rank alternative');
    const strong=['m382','m693','m407','m130','m230','m226'];
    assert(out.retained);assert.equal(out.currentTrial.n,4000);
    assert.deepEqual(r.queries[0].current,strong);
    assert.deepEqual(actual,strong);
    assert.equal(r.gestures,fixture.empty?6:0);
    console.log('PASS',browser.browserType().name(),stage,JSON.stringify(fixture),out.trial?.wins,r.ms,r.text);
  }catch(e){console.log('FAIL',stage,fixture,JSON.stringify(await read()).slice(0,1500),await state(),errors);throw e}
 }finally{await p.close()}
}
module.exports={test};
if(require.main===module)(async()=>{
 for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const b=await pw[engine].launch({headless:true});
  try{
   for(const stage of [7,1,2,3,4,5,6]){await test(b,stage);await test(b,stage,{empty:true})}
   await test(b,2,{stale:true});await test(b,2,{empty:true,stale:true});
  }finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
