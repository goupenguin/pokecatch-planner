'use strict';
// Same order and the same two independent 2000-trial streams on both sides.
// No save files or network, a synthetic training roster only.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve('chrome'),id=73831;
global.self=global.window=global;
global.importScripts=(...files)=>files.forEach(f=>require(path.join(root,f)));
global.fetch=async f=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'))});
require(path.join(root,'worker.js'));
const C=PCC;
async function work(msg){
 let reply;
 global.postMessage=m=>{if(!['prog','idle'].includes(m.t))reply=m};
 await global.onmessage({data:{base:'data/',bid:id,...msg}});
 assert(reply?.result,JSON.stringify(reply));return reply.result;
}
const template=[382,693,407,130,230];
const lineup=(rank,shiny,alternate)=>[...template,226,114].map((i,j)=>({
 u:'slot'+j,i,l:100,r:j===5?4:j===6?0:rank,s:j===5?+alternate:j===6?0:+shiny,w:'box',x:0,
 taste:j<5&&shiny?{h:'spe',up:{spa:25}}:null
}));
const keys=arr=>arr.map(m=>m.u);
function snapFor(mons,mode,legacy){
 const team=keys(mons.slice(0,6));
 return {seed:{id:677,since:1},story:{unlocked:101,chapter:101,badges:[]},mons,team,dexCaught:[],dexShiny:[],
  elite:{[id]:{mcCaught:mode!==7,t:mode===7?0:mode-1}},eventTeams:{['zone:'+id]:team},
  under:{slots:[]},...(legacy?{legacyBoss677:true}:{})};
}
(async()=>{
 let pairs=0,faster=0,wonMore=0,upgrades=0,ownPicks=0;
 const now=performance.now();
 for(const legacy of C.bossModel677?[false,true]:[true]){
  for(const mode of [7,1,2,3,4,5,6]){
   const tier=mode===7?1:Math.min(mode,5),chroma=mode===6;
   const mode575={tier,chroma};
   for(const [rank,shiny,alternate] of [[5,1,0],[5,1,1],[4,0,0],[3,0,0]]){
    const mons=lineup(rank,shiny,alternate),snap=snapFor(mons,mode,legacy);
    const current=snap.team,plan=current.with(5,mons[6].u);
    const cmp=await work({t:'compare91',snap,mode575,current,plan});
    C.setTiers(snap);
    assert.equal(C.zoneInfo(id).tier,tier);
    assert.equal(C.zoneInfo(id).chroma,chroma);
    assert.equal(C.bossStage('boss|73831|6',snap),id+':'+(mode===7?'initial':chroma?'capture':mode));
    const sh=C.shinyCtx(snap),roster=C.bossRoster670(snap,id).byUid;
    const replay=list=>C.raidReplay91(id,list.map(u=>roster.get(u)),sh);
    const old=replay(current),next=replay(plan);
    for(const r of [old,next])assert.equal(r.trial.n,4000);
    assert.equal(cmp.current,old.win);assert.equal(cmp.plan,next.win);
    const quicker=next.win===1&&old.win===1&&next.stepStreams.every((n,j)=>n<old.stepStreams[j]);
    const better=next.trial.wins-old.trial.wins>=80&&next.streams.every((n,j)=>n>old.streams[j]);
    assert(!cmp.upgrade||quicker||better,JSON.stringify({mode,rank,old,next}));
    const pick=await work({t:'friends472',kind:'boss',snap,mode575,rule:C.BOSSRULE.mega,team:plan,
     offers:[],current,tempo647:true,capture:chroma});
    assert.deepEqual(pick.team,cmp.upgrade&&!chroma?plan:current);
    assert.equal(pick.win,pick.retained?old.win:next.win);
    pairs++;faster+=+quicker;wonMore+=+better;upgrades+=+cmp.upgrade;
    console.log('COMPARE',legacy?'353':'354',mode,rank,shiny,alternate,old.trial.wins,next.trial.wins,
      old.trial.meanWinSteps,next.trial.meanWinSteps,pick.retained?'keep':'switch');
    if(rank===5&&!alternate){
     const result=await work({t:'friends472',kind:'boss',snap,rule:C.BOSSRULE.mega,current,offers:[],capture:chroma});
     const check=replay(result.team);
     assert.equal(result.win,check.win);assert.equal(result.team.length,6);
     if(!result.retained)assert(C.bossUpgrade514(check,old));
     const otherOrder=mons.slice(0,6).reverse(),literal=replay(keys(otherOrder));
     const ranked=C.raidPlanner440(id,mons,sh,otherOrder,snap)();
     assert.equal(ranked.current.trial.wins,literal.trial.wins,'reordered saved lineup '+mode);
     assert.equal(ranked.base.trial.wins,replay(keys(ranked.roster)).trial.wins,'candidate lineup '+mode);
     ownPicks+=+result.team.includes('slot6');
     console.log('PLANNER',mode,result.team.join(),result.win,result.retained?'keep':'switch');
    }
   }
  }
 }
 console.log('PASS',{pairs,faster,wonMore,upgrades,ownPicks,ms:Math.round(performance.now()-now)});
})().catch(e=>{console.error(e);process.exitCode=1});
