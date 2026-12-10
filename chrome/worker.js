/* 后台计算线程：不占用界面。只读存档副本，纯计算。 */
importScripts('core.js','calc.js','compute.js');
let loaded=null,base=null;
async function ensure(b){if(loaded&&base===b)return;base=b;const f=['species','ug','boss','xp','taste'];const D={};
  const got=await Promise.all(f.map(n=>fetch(b+n+'.json').then(r=>r.json())));f.forEach((n,i)=>D[n]=got[i]);PCJ.setData(D);loaded=true}
onmessage=async e=>{const m=e.data;if(!m||m.t!=='run')return;
  try{await ensure(m.base);for(const j of m.jobs){let res;try{res=PCJ.run(j.job,m.snap,m.ver)}catch(err){res={err:String(err&&err.message||err)}}
      postMessage({t:'done',key:j.key,tag:j.tag,res})}
    postMessage({t:'idle',id:m.id})}catch(err){postMessage({t:'fail',id:m.id,err:String(err&&err.message||err)})}};
