/* 后台计算线程：不占用界面。只读存档副本，纯计算。手机上限速到约半个核，并报进度。 */
importScripts('core.js','calc.js','compute.js');
let loaded=null,base=null;
const MOBILE=/Android/i.test((self.navigator&&navigator.userAgent)||'');
let ia=null;if(MOBILE){try{ia=new Int32Array(new WebAssembly.Memory({initial:1,maximum:1,shared:true}).buffer)}catch(e){try{ia=new Int32Array(new SharedArrayBuffer(4))}catch(e2){ia=null}}}
PCJ.MOBILE=MOBILE;
const RUN_MS=25,SLEEP_MS=25;let last=Date.now(),lastPost=0,calls=0,curTag='',curGen;
PCC.tick=()=>{calls++;const now=Date.now();if(now-last>=RUN_MS){if(ia){try{Atomics.wait(ia,0,0,SLEEP_MS)}catch(e){}}
  if(now-lastPost>=300){lastPost=now;postMessage({t:'prog',tag:curTag,calls,th:!!ia,gen:curGen})}last=Date.now()}};
async function ensure(b){if(loaded&&base===b)return;base=b;const f=['species','ug','boss','xp','taste','evo','live'];const D={};
  const got=await Promise.all(f.map(n=>fetch(b+n+'.json').then(r=>r.json())));f.forEach((n,i)=>D[n]=got[i]);PCJ.setData(D);loaded=true}
onmessage=async e=>{const m=e.data;if(!m||m.t!=='run')return;
  try{await ensure(m.base);curGen=m.gen;for(const j of m.jobs){curTag=j.tag;calls=0;last=Date.now();lastPost=0;let res;try{res=PCJ.run(j.job,m.snap,m.ver)}catch(err){res={err:String(err&&err.message||err)}}
      postMessage({t:'done',key:j.key,tag:j.tag,res,gen:m.gen,calls,th:!!ia})}
    postMessage({t:'idle',id:m.id,gen:m.gen})}catch(err){postMessage({t:'fail',id:m.id,err:String(err&&err.message||err)})}};
