// One fresh worker per slot. No storage writes, downloads or game access.
'use strict';
importScripts('core.js');
onmessage=({data:{raw,count}})=>{
  try{
    const save=PCP.unpack(JSON.parse(raw));
    const seen=new Set();
    for(const m of save.mons){
      if(!m?.uid||seen.has(String(m.uid))||!(m.id>0)||!(m.level>=1&&m.level<=100))throw Error();
      seen.add(String(m.uid));
    }
    if(!seen.size||seen.size!==count||!save.adv||typeof save.adv!=='object')throw Error();
    const snapshot=PCP.slim(save,{});
    const restored=new Set(snapshot.mons.map(m=>String(m.u)));
    for(const uid of seen)if(!restored.has(uid))throw Error();
    if(!snapshot.story||!snapshot.seed)throw Error();
    postMessage({ok:true,count:seen.size,chapter:snapshot.story.chapter});
  }catch(_){postMessage({ok:false})}
};
