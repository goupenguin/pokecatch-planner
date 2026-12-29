'use strict';
// Exercise both callers with a stale worker snapshot and the latest local save.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
global.self=global;
require('../chrome/core.js');
const game=fs.readFileSync('chrome/game.js','utf8');
function section(from,to){
  const i=game.indexOf(from),j=game.indexOf(to,i);
  assert(i>=0&&j>i);
  return game.slice(i,j);
}
const code=section('  async function runSetTeam(','  async function openEventPicker(')
  +section('  function pickerProblem669(', '  fillRaid88=async(');
const seed={id:45,since:123},owner=PCP.ugOwner({seed}),yes=()=>true,no=()=>false;
const wild={battle:{kind:'wild',enemies:[{id:25,shiny:true}]}};
async function run(target,mode,auto){
  const size=target==='bloc'?10:6,team=Array.from({length:size},(_,i)=>({u:i+1,i:i+1}));
  const live={trainer:seed,adv:{},eventTeams:{}};
  const uids=team.map(m=>m.u),receipt={};
  let moves=0,waits=0;
  const ctx={from:'boss',cat:target==='bloc'?'宝可方块首领':'章节超级团体战',bid:25,
    teamTarget:'event',teamKey:target,size,owner219:owner};
  const env={PCP,swallow588:()=>{},onGlobal588:(o,k,f)=>o.addEventListener(k,f),offGlobal588:(o,k,f)=>o.removeEventListener(k,f),dead:no,paused:false,document:{hidden:false},busy:false,setTeamBusy:false,control20:{valid:yes},
    performance:{now:()=>waits*250},window:new EventTarget(),clearTimeout,setTimeout:fn=>env.sleep().then(fn),
    wildDomGuard207:no,conflict103:no,autoTake:yes,autoFree:()=>{},saveSnapshot:{seed,rst:{}},
    arReadSave:(kick,strict)=>{assert(!kick&&strict);return live},
    owner179:s=>PCP.ugOwner({seed:s.trainer}),readFullSaveForTeam:()=>live,
    sleep:async()=>{if(++waits===2&&mode==='delay')live.eventTeams[target]=uids},
    mapActions:{wait:async fn=>{for(let i=0;i<4;i++){if(fn())return true;await env.sleep()}return false}},
    doSetEventTeam:async(key,n,ids,monIds,names,prog,{check})=>{
      for(const id of ids){
        check();
        moves++;
        if(moves!==2)continue;
        if(mode==='wild')live.adv=wild;
        if(mode==='boss')live.adv={...wild,zone:{id:25}};
        if(mode==='switch')live.trainer={...seed,id:99};
      }
      if(mode!=='delay')live.eventTeams[key]=mode==='wrong'?ids.slice().reverse():ids;
      return {ok:true,msg:'ok'};
    }};
  vm.runInNewContext(code,env);
  const result=auto?await env.fillOpenPicker({querySelectorAll:()=>Array(size)},target,team,yes,[],owner,receipt):
    await env.runSetTeam(uids,uids,[],()=>{},ctx);
  const ok=auto?!!receipt.confirmed:result.ok;
  assert.equal(ok,['delay','boss','normal'].includes(mode),JSON.stringify({target,mode,auto,result}));
  assert.equal(moves,['wild','switch'].includes(mode)?2:size);
  assert.equal(env.setTeamBusy,false);
}
(async()=>{
  for(const target of ['bloc','candy','zone:9000025'])
    for(const auto of [true,false]){
      if(!auto&&target==='candy')continue;
      for(const mode of ['wild','boss','switch','delay','wrong','normal'])await run(target,mode,auto);
    }
  console.log('PASS 30 event picker guards and ordered save receipts');
})().catch(e=>{console.error(e);process.exitCode=1});
