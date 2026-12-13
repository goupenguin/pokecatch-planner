/* 后台计算线程：不占用界面。只读存档副本，纯计算。手机上限速到约半个核，并报进度。 */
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
async function ensure(b,underground=false){
  if(base===b&&(loaded==='all'||loaded==='ug'&&underground))return;
  const f=underground?['species','ug','taste','evo','bloc','moves']:['species','ug','boss','xp','taste','evo','live','bloc','moves','obtainable','ug-ult','farm','story'];const D={};
  const got=await Promise.all(f.map(n=>fetchJson(b+n+'.json',OPT_FILES.has(n))));
  f.forEach((n,i)=>{if(got[i]!=null)D[n==='ug-ult'?'ugUlt':n]=got[i]});PCC.validateCombat(D);PCJ.setData(D);base=b;loaded=underground?'ug':'all'}
onmessage=async e=>{const m=e.data;if(!m)return;
  if(m.t==='cancel'){cancelGen=Math.max(cancelGen,m.gen||0);return}
  if(!['run','bossEval'].includes(m.t))return;
  if(m.t==='bossEval'){try{await ensure(m.base);const snap=m.snap,SH=PCC.shinyCtx(snap);PCC.setTiers(snap);if(m.mode&&!PCC.setBattleMode(+m.bid,+m.mode.elite,!!m.mode.chroma))throw new Error('invalid-battle-mode');const team=(m.uids||[]).map(u=>snap.mons.find(x=>String(x.u)===String(u))).filter(Boolean);if(!team.length||team.length!==m.uids.length)throw Error('队伍信息不全');
    const r=PCC.bossWin(+m.bid,team,SH,800);if(!r||r.invalid)throw Error('队伍或战斗参数无效');
    postMessage({t:'evalDone',res:{win:r.win,dealt:r.dealt,n:team.length}})}catch(err){postMessage({t:'fail',err:String(err&&err.message||err)})}return}
  try{await ensure(m.base,m.jobs?.every(j=>j.job.k==='ugday'&&j.job.routeOnly||j.job.k==='cur'));if(m.snap)snapshot=m.snap;if(!snapshot)throw new Error('missing snapshot');
    if(m.gen<cancelGen){postMessage({t:'idle',id:m.id,gen:m.gen});return}
    phone=m.profile?m.profile==='phone':MOBILE;curGen=m.gen;
    for(const j of m.jobs){if(m.gen<cancelGen)break;curTag=j.tag;calls=0;started=last=Date.now();lastPost=0;
      const priority=j.job.k==='ug'||j.job.k==='ugday'||j.job.k==='cur'||j.job.k==='ugult'||j.job.scope==='ug'||j.job.goal?.startsWith('ug:');
      RUN_MS=m.background?8:priority?32:phone?8:40;SLEEP_MS=m.background?16:priority?1:phone?20:2;
      PCC.ugStage(0,1,j.job.k==='ug'?60:j.expected||300);
      let res;try{res=PCJ.run(j.job,snapshot,m.ver)}catch(err){res={err:String(err&&err.message||err)}}
      if(m.gen<cancelGen)break;
      postMessage({t:'done',key:j.key,tag:j.tag,res,gen:m.gen,calls,th:!!ia})}
    postMessage({t:'idle',id:m.id,gen:m.gen})}catch(err){postMessage({t:'fail',id:m.id,err:String(err&&err.message||err)})}};
