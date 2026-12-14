/* 后台计算线程：不占用界面。只读存档副本，纯计算。按任务让出时间并报告进度。 */
importScripts(...['core.js','calc.js','compute.js'].map(file=>(self.__PCP_BASE||'')+file));
let loaded=null,base=null;
const MOBILE=/Android|iPhone|iPad|iPod|Mobile/i.test((self.navigator&&navigator.userAgent)||'');
let phone=MOBILE, snapshot=null;
let ia=null;{try{ia=new Int32Array(new WebAssembly.Memory({initial:1,maximum:1,shared:true}).buffer)}catch(e){try{ia=new Int32Array(new SharedArrayBuffer(4))}catch(e2){ia=null}}}
PCJ.MOBILE=false;
// Brief idle periods leave scheduling opportunities for the game while avoiding
// the former 50% duty-cycle delay. Atomics.wait is available only on devices
// that allow shared memory; it never blocks the page thread.
let RUN_MS=phone?8:40,SLEEP_MS=phone?20:2;let last=Date.now(),lastPost=0,calls=0,curTag='',curGen=0,cancelGen=0;
PCJ.setCancel(()=>curGen<cancelGen);
let stage=0,stageEnd=1,stageStart=0,estimate=1,started=0;
PCC.ugStage=(from,to,count)=>{stage=from;stageEnd=to;estimate=count;stageStart=calls};
PCC.tick=()=>{
  calls++;
  const now=Date.now();
  if(now-lastPost>=40){
    lastPost=now;
    const work=calls-stageStart;
    const fraction=stage+(stageEnd-stage)*work/(work+estimate);
    postMessage({t:'prog',tag:curTag,calls,fraction,elapsed:now-started,th:!!ia,gen:curGen});
  }
  if(now-last>=RUN_MS){if(ia){try{Atomics.wait(ia,0,0,SLEEP_MS)}catch(e){}}last=Date.now()}
};
const OPT_FILES=new Set(['obtainable','ug-ult']);
async function fetchJson(url,optional){
  for(let attempt=0;attempt<2;attempt++){
    try{
      const r=await fetch(url);
      if(!r.ok)throw new Error('HTTP '+r.status+' '+url);
      return await r.json();
    }catch(err){
      if(attempt===0){await new Promise(resolve=>setTimeout(resolve,400));continue}
      if(optional)return null;
      throw new Error('数据加载失败('+url.split('/').pop()+')');
    }
  }
  return null;
}
async function ensure(b,underground=false,boss=false){
  if(base===b&&(loaded==='all'||loaded==='ug'&&underground||loaded==='boss'&&boss))return;
  const f=boss?['species','boss','xp','taste','evo','live','bloc','moves']:underground?['species','ug','taste','evo','bloc','moves']:['species','ug','boss','xp','taste','evo','live','bloc','moves','obtainable','ug-ult','farm','story'];const D={};
  const got=await Promise.all(f.map(n=>fetchJson(b+n+'.json',OPT_FILES.has(n))));
  f.forEach((n,i)=>{if(got[i]!=null)D[n==='ug-ult'?'ugUlt':n]=got[i]});PCC.validateCombat(D);PCJ.setData(D);base=b;loaded=boss?'boss':underground?'ug':'all'}
onmessage=async e=>{const m=e.data;if(!m)return;
  if(m.t==='cancel'){cancelGen=Math.max(cancelGen,m.gen||0);return}
  if(m.t==='skillAudit'){
    try{await ensure(m.base,!!m.spec.biome);postMessage({t:'skillResult',res:m.spec.compareMissing?PCJ.compareMissing(m.spec):PCC.skillAudit(m.spec)})}
    catch(_){postMessage({t:'fail'})}
    return;
  }
  if(!['run','bossEval'].includes(m.t))return;
  if(m.t==='bossEval'){try{await ensure(m.base,false,true);const snap=m.snap,SH=PCC.shinyCtx(snap);PCC.setTiers(snap);if(m.mode&&!PCC.setBattleMode(+m.bid,+m.mode.elite,!!m.mode.chroma))throw new Error('invalid-battle-mode');const team=(m.uids||[]).map(u=>snap.mons.find(x=>String(x.u)===String(u))).filter(Boolean);if(!team.length||team.length!==m.uids.length)throw Error('队伍信息不全');
    const r=PCC.bossWin(+m.bid,team,SH,800);if(!r||r.invalid)throw Error('队伍或战斗参数无效');
    postMessage({t:'evalDone',res:{win:r.win,dealt:r.dealt,n:team.length}})}catch(err){postMessage({t:'fail',err:String(err&&err.message||err)})}return}
  try{await ensure(m.base,m.jobs?.every(j=>j.job.k==='ugday'&&j.job.routeOnly||j.job.k==='cur'),m.jobs?.every(j=>j.job.k.startsWith('boss')));if(m.snap)snapshot=m.snap;if(!snapshot)throw new Error('missing snapshot');
    if(m.gen<cancelGen){postMessage({t:'idle',id:m.id,gen:m.gen});return}
    phone=m.profile?m.profile==='phone':MOBILE;curGen=m.gen;
    for(const j of m.jobs){if(m.gen<cancelGen)break;curTag=j.tag;calls=0;started=last=Date.now();lastPost=0;const jobStart=self.performance?.now()??Date.now();
      const priority=j.job.k==='story'||j.job.k==='ug'||j.job.k==='ugday'||j.job.k==='cur'||j.job.k==='ugult'||j.job.scope==='ug'||j.job.goal?.startsWith('ug:');
      RUN_MS=m.background?12:priority?32:phone?18:40;
      SLEEP_MS=m.background?5:priority?1:phone?2:1;
      const room=Math.max(1,(m.deadline||started+28500)-started-700);
      const share=priority?room:Math.max(1000,room/Math.max(1,m.remaining||1));
      PCJ.setDeadline?.(started+Math.min(room,share));
      PCC.ugStage(0,1,j.job.k==='ug'?60:j.expected||300);
      PCC.storyPreview=j.job.k==='story'&&!m.background?
        preview=>postMessage({t:'storyPreview',tag:j.tag,gen:m.gen,preview}):null;
      let res;try{res=PCJ.run(j.job,snapshot,m.ver)}catch(err){res={err:String(err&&err.message||err)}}
      if(m.gen<cancelGen)break;
      postMessage({t:'done',key:j.key,tag:j.tag,res,gen:m.gen,calls,elapsed:(self.performance?.now()??Date.now())-jobStart,th:!!ia})}
    postMessage({t:'idle',id:m.id,gen:m.gen})}catch(err){postMessage({t:'fail',id:m.id,err:String(err&&err.message||err)})}};

// Use the bundled battle sandbox only for final story candidates, never for
// the full box scan. This worker has no access to a running game or its save.
function verifyStory(target,snap,mons,levels,autoSwitch,gate,holdout=null){
  if(typeof giantEngine==='undefined')importScripts((self.__PCP_BASE||'')+'giant-engine.js');
  const {Game,Adventure,CONFIG,STORY,WEATHER}=giantEngine;
  PCC.ugStage?.(.65,.99,10);PCC.tick?.();
  const ch=+target.ch;
  const gym=STORY.CHAPTERS[ch]?.steps.find(x=>x.kind==='gym'&&x.leader===target.leader);
  if(!gym||JSON.stringify(STORY.gymTeam(ch,gym))!==JSON.stringify(target.team))return null;
  const team=mons.map(m=>m.u);
  const original=Math.random;
  const fixed=Number.isSafeInteger(holdout?.n)&&holdout.n>0;
  let n=fixed?holdout.n:100,need=Math.ceil(gate*n);
  const offset=fixed?holdout.offset:0;
  let firstWins=0;
  let wins=0;
  const base=Object.assign(Game.freshState(),{trainer:{id:'planner',since:1},team,road:team.slice(),
    autoSwitch,items:{},buffs:{},wildN:0,roam:{at:{},caught:[]},
    mons:mons.map((m,i)=>({uid:m.u,id:m.i,level:levels[i],rank:m.r||0,shiny:!!m.s,
      taste:m.taste,ban:m.b,xp:0})),
    adv:{chapter:ch,unlocked:ch,badges:snap.story?.badges||[],node:0,
      nodes:[{type:'gym',gym,name:gym.name,ch,bg:gym.bg}],battle:null,capture:{},speed:4,
      loops:[],paused:false,kept:{},layout:6,runs:0,paidLeaders:{},gifts:{}}});
  for(const id of snap.dexCaught||[])base.dex[id]={caught:1};
  for(const id of snap.dexShiny||[])base.dex[id]={caught:1,shiny:true};
  WEATHER.force('clear');
  // Only reuse constants within this candidate. Never share HP, dice, stages
  // or status. A win may change badges after the last attack.
  const originalCap=STORY.levelCap;
  // This node has a fixed clear weather throughout the replay.
  const damage=WEATHER.damageMult,mults=Object.create(null);
  WEATHER.damageMult=function(node,type){
    if(node?.type!=='gym'||node.weatherDamage)return damage.call(this,node,type);
    return mults[type]??=damage.call(this,node,type);
  };
  const caps=new Map(),power=Game.movePower,normal=Object.create(null),special=Object.create(null);
  Game.movePower=function(id,m){
    const table=m?.learn?special:normal;
    return table[id]??=power.call(this,id,m);
  };
  STORY.levelCap=function(adv){
    // In one replay only the same leader can add a badge, at victory.
    const key=(adv?.unlocked||0)*1024+(adv?.badges?.length||0);
    if(!caps.has(key))caps.set(key,originalCap.call(this,adv));
    return caps.get(key);
  };
  try{
    for(let i=0;i<n;i++){
      const state=structuredClone(base);
      state._party=new Map(state.mons.map(m=>[m.uid,m]));
      const won=Game.sandbox(state,()=>{
        const roll=offset+i+(!fixed&&i>=300?40000:0);
        Math.random=Game.awayDice(15000+roll);
        Game.setDice(Game.awayDice(roll+1));Game.healTeam();
        for(let step=0;step<1600;step++){
          const events=Adventure.step();Adventure.addTime(Math.max(CONFIG.STEP_MS,CONFIG.ACTION_MS));
          if(!step&&state.adv.battle?.kind!=='gym')return null;
          if(events.some(e=>e.type==='victory'))return true;
          if(events.some(e=>e.type==='defeat'))return false;
        }
        return null;
      });
      if(won==null)return null;
      if(won)wins++;
      if(!fixed){
        if(i===47&&wins>=46&&gate<=.86)return {win:wins/48,n:48,early:true};
        // Do not reject a 100-run sample before it can expand. For narrow
        // passes recheck with a second stream, subject to the same time budget.
        if(i===99&&wins<92){n=300;need=Math.ceil(gate*n)}
        if(i===299&&wins>=need&&wins<270){firstWins=wins;n=400;need=Math.ceil(gate*n)}
        if(n>=300&&wins+n-i-1<need||i<99&&wins+100-i-1<65)return {failed:true};
        if(i===399&&wins-firstWins<Math.ceil((gate-.04)*100))return {failed:true};
      }
      if(i%8===7)PCC.tick();
    }
    return {win:wins/n,n};
  }finally{STORY.levelCap=originalCap;WEATHER.damageMult=damage;Game.movePower=power;Math.random=original;Game.setDice(null)}
}
PCC.verifyStory=verifyStory;
