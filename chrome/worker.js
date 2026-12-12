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
PCC.tick=()=>{calls++;const now=Date.now();if(now-last>=RUN_MS){if(ia){try{Atomics.wait(ia,0,0,SLEEP_MS)}catch(e){}}
  if(now-lastPost>=300){lastPost=now;postMessage({t:'prog',tag:curTag,calls,th:!!ia,gen:curGen})}last=Date.now()}};
const OPT_FILES=new Set(['bloc','moves','obtainable','ug-ult','farm','story']);
async function ensure(b){if(loaded&&base===b)return;base=b;const f=['species','ug','boss','xp','taste','evo','live','bloc','moves','obtainable','ug-ult','farm','story'];const D={};
  const got=await Promise.all(f.map(n=>fetch(b+n+'.json').then(r=>r.json()).catch(err=>{if(OPT_FILES.has(n))return null;throw err})));
  f.forEach((n,i)=>{if(got[i]!=null)D[n==='ug-ult'?'ugUlt':n]=got[i]});PCJ.setData(D);loaded=true}
onmessage=async e=>{const m=e.data;if(!m)return;
  if(m.t==='cancel'){cancelGen=Math.max(cancelGen,m.gen||0);return}
  if(!['run','bossEval'].includes(m.t))return;
  if(m.t==='bossEval'){try{await ensure(m.base);const snap=m.snap,SH=PCC.shinyCtx(snap);PCC.setTiers(snap);if(m.mode&&!PCC.setBattleMode(+m.bid,+m.mode.elite,!!m.mode.chroma))throw new Error('invalid-battle-mode');const team=(m.uids||[]).map(u=>snap.mons.find(x=>String(x.u)===String(u))).filter(Boolean);const r=team.length?PCC.bossWin(+m.bid,team,SH,800):null;postMessage({t:'evalDone',res:r?{win:r.win,dealt:r.dealt,n:team.length}:{win:0,dealt:0,n:0}})}catch(err){postMessage({t:'fail',err:String(err&&err.message||err)})}return}
  try{await ensure(m.base);if(m.snap)snapshot=m.snap;if(!snapshot)throw new Error('missing snapshot');
    if(m.gen<cancelGen){postMessage({t:'idle',id:m.id,gen:m.gen});return}
    phone=m.profile?m.profile==='phone':MOBILE;RUN_MS=phone?8:40;SLEEP_MS=phone?20:2;curGen=m.gen;
    for(const j of m.jobs){if(m.gen<cancelGen)break;curTag=j.tag;calls=0;last=Date.now();lastPost=0;let res;try{res=PCJ.run(j.job,snapshot,m.ver)}catch(err){res={err:String(err&&err.message||err)}}
      if(m.gen<cancelGen)break;
      postMessage({t:'done',key:j.key,tag:j.tag,res,gen:m.gen,calls,th:!!ia})}
    postMessage({t:'idle',id:m.id,gen:m.gen})}catch(err){postMessage({t:'fail',id:m.id,err:String(err&&err.message||err)})}};
