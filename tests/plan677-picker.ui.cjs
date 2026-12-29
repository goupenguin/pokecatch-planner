'use strict';
// Offline native picker + extension worker. Only synthetic guests, no live network.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {setup}=require('./friends472.ui.cjs'),{selected}=require('./client673.cjs');
async function run(engine,vacant=false){
 const browser=await play[engine].launch({headless:true});
 try{
  const {page,state,errors}=await setup(browser,'legend',390,'',{current:true,
    beforeOpen:p=>p.evaluate(vacant=>{
      const a=real440,S=a.Game.S;window.Cloud=a.Cloud;window.Game=a.Game;
      S.mons=[248,473,461,464,471,131].map((id,i)=>({id,uid:'u'+i,level:100,rank:5,shiny:false,xp:0}));
      S.eventTeams['zone:145']=S.mons.map(m=>m.uid);S.eventTeams['under:0']=[];
      a.Cloud.friends.list=[{name:'样本',uid:'demo',since:123,pts:90,status:'accepted',
        lend:[409,142,376].map((id,i)=>({u:'q'+i,id,level:100,rank:5,shiny:true,sb:12}))}];
      if(vacant){
        S.mons=S.mons.slice(0,5).map(m=>({...m,rank:3,level:98}));
        S.eventTeams['zone:145']=S.mons.map(m=>m.uid);
        a.Cloud.friends.list[0].lend=[
          {u:'a',id:142,level:96,rank:5,shiny:true,sb:12},
          {u:'b',id:376,level:100,rank:5,shiny:true,sb:12}
        ];
      }
      a.Game.save();
      window.Worker=class extends Worker{postMessage(m,...rest){
        if(m.t==='friends472'&&m.kind==='boss'){
          window.isLegacy677=!!m.snap.legacyBoss677;
          this.addEventListener('message',({data})=>{if(data.result)window.solved677=data.result});
        }
        super.postMessage(m,...rest);
      }};
    },vacant),
    open:p=>p.evaluate(()=>{
      const a=real440,z=a.LegendZones.get(145);
      const opt={key:'zone:145',zone:145,size:6,label:'队伍',cap:z.level,borrow:a.FriendLend.stepBorrow('zone:145','kanto')};
      const btn=document.createElement('button');btn.id='speed677';btn.dataset.lzTeam='145';btn.textContent='队伍';
      btn.style.cssText='position:fixed;top:90px;left:45px;display:block;z-index:9000';
      btn.onclick=()=>{btn.remove();a.EventTeam.open(145,opt)};
      document.body.appendChild(btn);
      return {selector:'#speed677',key:'zone:145'};
    })
  });
  await page.waitForFunction(()=>window.solved677&&document.querySelector('[data-friend472]')?.textContent.includes('未开战'),null,{timeout:24000});
  const {legacy,result,slots,text,leak}=await page.evaluate(()=>({legacy:isLegacy677,result:solved677,
    slots:[...document.querySelectorAll('#evt-team >.slot[data-uid]')].map(el=>el.dataset.uid),
    text:document.querySelector('[data-friend472]').textContent,leak:sentPersonal}));
  const [actual,saved,starts]=await state();
  assert.deepEqual(errors,[]);assert.deepEqual(actual,saved);assert.deepEqual(slots,saved);
  assert.equal(starts,0);assert.equal(legacy,!selected.liveRage);assert.equal(leak,false);
  if(vacant){
    assert.equal(result.trial.n,4000);assert.equal(result.trial.wins,4000);
    assert.equal(saved.length,6);assert.equal(new Set(saved).size,6);
    assert(saved.includes('f:demo:b'),JSON.stringify(saved));
    console.log('PASS LOAN679 five owned + confirmed guest',engine,selected.version,text);
    return;
  }
  assert.equal(result.currentTrial.wins,4000);assert.equal(result.trial.wins,4000);
  assert(result.trial.meanWinSteps<result.currentTrial.meanWinSteps);
  assert(actual.includes('f:demo:q0'));assert.match(text,/4000 场全胜.*每场省/);
  if(selected.liveRage){
    const receipt=await page.evaluate(()=>{
      const a=real440,S=a.Game.S,uid='f:demo:q0',key='zone:145';
      const has=()=>[S.eventTeams[key].includes(uid),S.road.includes(uid),!!S.fl.copies[uid]];
      S.road=S.eventTeams[key].slice();S.adv.battle={allies:S.road.slice()};
      a.Cloud.friends.list=a.Cloud.friends.list.map(f=>({...f,lend:[]}));
      a.FriendLend.keep();const fighting=has();
      S.adv.battle=null;a.FriendLend.keep();
      return [fighting,has()];
    });
    assert.deepEqual(receipt,[[true,true,true],[false,false,false]]);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS PLAN677',engine,selected.version,text);
 }finally{await browser.close()}
}
(async()=>{for(const e of ['chromium','firefox']){
  if(selected.liveRage)await run(e,true);
  await run(e);
}})().catch(e=>{console.error(e);process.exitCode=1});
