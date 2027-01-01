'use strict';
// Exercise both runtime environments against the same read-only snapshot.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const src=path.resolve('chrome');
global.self=global.window=global;
global.importScripts=(...files)=>files.forEach(f=>require(path.join(src,f)));
global.fetch=async file=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(src,file),'utf8'))});
require(path.join(src,'worker.js'));
const C=PCC,J=PCJ;
const species=[248,473,461,464,471,131];
const group=(prefix,link89)=>species.map((i,j)=>({u:prefix+j,i,r:5,l:87,w:link89&&j===1?'candy':'box',link89,s:0,x:0}));
const mons=[...group('h',false),...group('d',true)];
const state=to=>({mons,team:mons.slice(6).map(m=>m.u),dexShiny:[],dexCaught:[],elite:{},league89:{link:to},towerInput:{to},linkSide:'from',seed:{id:'sample671',since:1},story:{chapter:101,unlocked:101,badges:[]},candy:{run:{mons:['d1']}},under:{slots:[]},eventTeams:{}});
let live;
const bg=fs.readFileSync(path.join(src,'bg.js'),'utf8'),start=bg.indexOf('async function bossEval(');
const direct=eval('(()=>{const Worker=undefined,BG_REV=1,BG_PAUSED=false,bgActive=async()=>true,P=async()=>({pcpSnap:live}),calcData=async()=>{};'+
   bg.slice(start,bg.indexOf('try{B.runtime.onMessage.addListener',start))+';return bossEval})()');
const game=fs.readFileSync(path.join(src,'game.js'),'utf8'),localStorage={getItem:()=>null,setItem(){}};
const sim=eval('(()=>{'+game.slice(game.indexOf('const sim94='),game.indexOf('const pcpDead=dead;'))+';return sim94})()');
async function worker(msg){
  let reply;
  global.postMessage=m=>{if(!['prog','idle'].includes(m.t))reply=m};
  await global.onmessage({data:{base:'data/',snap:live,...msg}});
  return reply;
}
(async()=>{
  for(const [bid,to] of [[249,'johto'],[71501,'kalos'],[71301,'johto'],[74481,'kalos']]){
    const s=live=state(to),wrong=state('hoenn');
    const uids=s.team,mode={elite:bid===71501?1:0,chroma:false};
    const msg={t:'bossEval',owner:PCP.ugOwner(s),bid,uids,mode};
    const replay=await worker(msg);
    assert.equal(replay.t,'evalDone',JSON.stringify(replay));
    assert.equal(replay.res.n,6);
    assert.deepEqual(await direct(msg,{}),replay.res,'direct background and Worker differ for '+bid);
    const timed={...msg,mode:{...mode,clock845:true}};
    const clock=await worker(timed);
    assert.deepEqual(await direct(timed,{}),clock.res);
    assert.equal(clock.res.win,replay.res.win,'timing does not change the trial sequence');
    if(bid===249&&clock.res.win>0)assert.ok(clock.res.steps845>0);
    const local=sim.key('zone',s,bid,uids,mode);
    assert(local);assert.equal(sim.key('zone',wrong,bid,uids,mode),null);
    assert.equal(local,sim.key('zone',{...s,linkSide:'to'},bid,uids,mode));
    if(bid===71301||bid===74481)assert.equal((await direct({...msg,mode:{elite:1}},{})).err,'invalid-battle-mode');
    const duel={t:'compare91',bid,current:uids,plan:uids,normal:bid===249};
    const ok=await worker(duel);
    assert.equal(ok.result.currentTrial.n,4000);
    assert.equal(ok.result.plan,ok.result.current);
    const guest={u:'lend440-local',borrowed:true,i:376,r:5,l:100,s:1,group:'locked',statMult:1.1};
    const offer={t:'friends472',kind:'boss',bid,current:uids,team:uids,normal:duel.normal,rule:mode.elite?C.BOSSRULE.mega:C.BOSSRULE.plain,offers:[guest],priorityFriends:{groups:['locked'],mode:'only'}};
    const fin=await worker(offer);
    assert.equal(fin.result?.team.length,6,JSON.stringify(fin));
    assert(fin.result.team.every(id=>id.startsWith('d')||id===guest.u));
    for(live of [wrong,{...s,under:{slots:[{mons:[uids[2]]}]}}]){
      assert.equal((await worker(msg)).t,'fail');
      assert((await direct(msg,{})).err);
      assert((await worker(duel)).error);
      if(live===wrong){
        const again=await worker(offer);
        assert(again.result?.team.every(id=>id.startsWith('h')||id===guest.u),JSON.stringify(again));
      }
    }
    live=s;
    const duplicate={...msg,uids:uids.map(()=>uids[0])};
    assert.equal((await worker(duplicate)).t,'fail','reject repeated IDs');
    assert((await direct(duplicate,{})).err);
    assert.equal((await direct({...msg,owner:'different'},{})).err,'owner');
    console.log('PASS PLAN671 background, worker, 4,000-trial comparison, friend picker, cold and stale handoff',bid);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
