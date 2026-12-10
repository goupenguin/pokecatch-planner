/* 计算缓存：按输入指纹存结果；Worker 后台慢慢算；页面立刻显示旧结果 + 进度条。
   只读存档副本，绝不写游戏。存储：chrome.storage.local（扩展）或 localStorage（网站）。 */
(function(G){
'use strict';
const STORE_KEY='pcpCalcCache';
const BIOME={flooded:'水淹',volcanic:'火山',crystal:'水晶',dark:'幽暗',ancient:'远古',galleries:'长廊'};
const LABEL=job=>{
  if(job.k==='ug')return '地下 · '+(BIOME[job.b]||job.b);
  if(job.k==='cur')return '当前队伍 · '+(BIOME[job.theme]||job.theme||'?');
  if(job.k==='boss')return '首领 · #'+job.bid;
  if(job.k==='lv')return '练级队列';
  return job.k};
const Cache={v:1,byKey:{},byTag:{},prog:{total:0,done:0,label:'',running:false},listeners:new Set(),worker:null,qid:0,queue:[],busy:false};

function loadStore(){return new Promise(res=>{
  try{const B=G.browser||G.chrome;if(B&&B.storage&&B.storage.local){B.storage.local.get(STORE_KEY,o=>{const c=o&&o[STORE_KEY];if(c&&c.byKey){Cache.byKey=c.byKey;Cache.byTag=c.byTag||{}}res()});return}}catch(e){}
  try{const raw=localStorage.getItem(STORE_KEY);if(raw){const c=JSON.parse(raw);if(c&&c.byKey){Cache.byKey=c.byKey;Cache.byTag=c.byTag||{}}}}catch(e){}
  res()})}
let saveTimer=0;
function saveStore(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{
  const payload={v:Cache.v,byKey:Cache.byKey,byTag:Cache.byTag,at:Date.now()};
  try{const B=G.browser||G.chrome;if(B&&B.storage&&B.storage.local){B.storage.local.set({[STORE_KEY]:payload});return}}catch(e){}
  try{localStorage.setItem(STORE_KEY,JSON.stringify(payload))}catch(e){}
},400)}

function emit(){for(const fn of Cache.listeners){try{fn(Cache.prog)}catch(e){}}}
Cache.on=fn=>{Cache.listeners.add(fn);return ()=>Cache.listeners.delete(fn)};
Cache.progress=()=>({...Cache.prog});
Cache.get=key=>Cache.byKey[key];
Cache.getTag=tag=>{const k=Cache.byTag[tag];return k?Cache.byKey[k]:null};

function ensureWorker(){if(Cache.worker)return Cache.worker;
  try{const B=G.browser||G.chrome;const url=B&&B.runtime&&B.runtime.getURL?B.runtime.getURL('worker.js'):'worker.js';
    Cache.worker=new Worker(url);Cache.worker.onmessage=onMsg;Cache.worker.onerror=e=>{Cache.busy=false;Cache.prog.running=false;Cache.prog.label='计算出错';emit();console.warn('[PC规划器] worker',e)};
    return Cache.worker}catch(e){Cache.worker=null;return null}}

function onMsg(e){const m=e.data;if(!m)return;
  if(m.t==='done'){Cache.byKey[m.key]={res:m.res,at:Date.now(),tag:m.tag};if(m.tag)Cache.byTag[m.tag]=m.key;
    Cache.prog.done++;const lab=(m.tag||'').startsWith('ug|')?'地下 · '+(BIOME[m.tag.slice(3)]||m.tag):m.tag;Cache.prog.label=lab;saveStore();emit()}
  if(m.t==='idle'||m.t==='fail'){Cache.busy=false;pump();if(!Cache.queue.length){Cache.prog.running=false;Cache.prog.label='';emit()}}}

function pump(){if(Cache.busy||!Cache.queue.length)return;
  const batch=Cache.queue.shift();Cache.busy=true;
  const w=ensureWorker();
  if(!w){(async()=>{for(const j of batch.jobs){try{const res=PCJ.run(j.job,batch.snap,batch.ver);Cache.byKey[j.key]={res,at:Date.now(),tag:j.tag};if(j.tag)Cache.byTag[j.tag]=j.key;Cache.prog.done++;Cache.prog.label=LABEL(j.job);saveStore();emit();await new Promise(r=>setTimeout(r,0))}catch(err){Cache.prog.done++;emit()}}
      Cache.busy=false;pump();if(!Cache.queue.length){Cache.prog.running=false;emit()}})();return}
  w.postMessage({t:'run',id:++Cache.qid,base:batch.base,snap:batch.snap,ver:batch.ver,jobs:batch.jobs})}

Cache.schedule=(snap,guides,meta,codeVer,opts={})=>{
  if(!snap||!G.PCJ)return {need:0,cached:0};const ver=PCJ.verOf(meta,codeVer);PCJ._ver=ver;
  const jobs=opts.jobs||PCJ.allJobs(snap,guides);
  const need=[];const SH=PCC.shinyCtx(snap);
  for(const job of jobs){const key=PCJ.keyOf(job,snap,SH,ver);const tag=PCJ.tagOf(job);
    const hit=Cache.byKey[key];if(hit&&hit.res&&!hit.res.err){Cache.byTag[tag]=key;continue}
    need.push({job,key,tag,label:LABEL(job)})}
  if(!need.length){Cache.prog={total:0,done:0,label:'',running:false};emit();return {need:0,cached:jobs.length}}
  need.sort((a,b)=>(a.job.k==='ug'?0:1)-(b.job.k==='ug'?0:1));
  Cache.prog={total:need.length,done:0,label:need[0].label,running:true};emit();
  const B=G.browser||G.chrome;const base=B&&B.runtime&&B.runtime.getURL?B.runtime.getURL('data/'):(G.PCP_DATA_BASE||'data/');
  const slim={mons:snap.mons.map(m=>({u:m.u,i:m.i,l:m.l,r:m.r,s:!!m.s,x:m.x||0,taste:m.taste||null,fav:m.fav?1:0})),dexShiny:snap.dexShiny||[],under:snap.under,team:snap.team,buddy:snap.buddy,mega:snap.mega};
  Cache.queue=[];for(let i=0;i<need.length;i+=2)Cache.queue.push({base,snap:slim,ver,jobs:need.slice(i,i+2)});
  pump();return {need:need.length,cached:jobs.length-need.length}};

Cache.ready=loadStore;
Cache.BIOME=BIOME;Cache.LABEL=LABEL;
G.PCP_CACHE=Cache;
})(typeof window!=='undefined'?window:globalThis);
