/* Start independent I/O before the stylesheets and panel code finish loading.
   Keep all validation and publication in app.js, after the engine is ready. */
(function(G){
'use strict';
const optional=new Set(['obtainable','legplaces','ug-ult','atlas','special','whole403','endgame565','event-rules569']);
const aliases={'ug-ult':'ugUlt','event-rules569':'eventRules569'};
const required=['meta','species','ug','boss','xp','mega','guides','dex','farm','taste','breed','evo','route','bloc','moves','live','wild','capture','story'];
async function retry(read){
  try{return await read()}catch{
    await new Promise(resolve=>setTimeout(resolve,1200));
    return read();
  }
}
async function source(){
  const remote=(G.PCP_REMOTE||'').replace(/\/?$/,'/');
  if(remote.length<2)return 'data/';
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),3000);
  try{
    const result=await fetch(remote+'meta.json',{signal:ctl.signal,cache:'no-cache'});
    if(result.ok)return remote;
  }catch{/* Offline. Use the bundled tables. */}
  finally{clearTimeout(timer)}
  return 'data/';
}
async function readTables(){
  const base=G.PCP_DATA_BASE=await source();
  // Current bundles derive hourly weather from the client's climate rules.
  // Older remote data sets may additionally supply an override series.
  if(base!=='data/')optional.add('wx');
  const entries=await Promise.all([...required,...optional].map(async name=>{
    const index=name==='atlas'||name==='special';
    const read=async()=>{
      const r=await fetch(base+name+'.json',{cache:'no-cache'});
      if(!r.ok)throw Error('HTTP '+r.status);
      return index&&r.text?r.text():r.json();
    };
    // Graduation can still use the local solver if the second read fails.
    const request=!optional.has(name)||name==='endgame565'?retry(read):read();
    const value=await (optional.has(name)?request.catch(()=>null):request);
    return [aliases[name]||name,value,index];
  }));
  const data={},indexes={};
  for(const [key,value,index] of entries)(index?indexes:data)[key]=value;
  return {data,indexes};
}
// A failure can precede app startup. Transfer it to the normal retry screen
// without an unhandled rejection or a permanent reference to the raw tables.
let pending=readTables().then(value=>({value}),error=>({error}));
G.PCPPanelData={retry,take(){
  if(!pending)throw Error('Panel data already consumed');
  const p=pending;pending=null;
  return p.then(result=>{if('error' in result)throw result.error;return result.value});
}};
})(window);
