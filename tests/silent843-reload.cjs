'use strict';
// Execute inside the bundled planner frame. Each stage runs in a new page
// with no game save and no prior JS objects. Only IndexedDB is shared.
module.exports=async function restart843(stage){
  const ids=[483,716,64601,486,74601,382,647,639,500,250,260,384,405,244,646,3,6,383,609,249,487,484,493,59,145,445,150,376,448,381];
  const s=PCP.slim({trainer:{id:22,since:11},mons:ids.map((id,i)=>({id,uid:123+i,level:98,rank:3,shiny:i===0,where:'box'}))});
  const now=Date.now();
  Object.assign(s,{client640:true,client641:true,lastTick:now,team:s.mons.slice(0,6).map(m=>m.u),eventTeams:{},story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']},bloc:{},candy:{}});
  const api=window.browser||window.chrome,store=api.storage.local,V=PCGraduateView;
  const bosses=PCP_APP.data().bloc.bosses,night=V.nightItem689(s),cases=V.nightCases689(night,bosses);
  const bloc=cases[0],candy=cases.find(x=>x.kind==='candy');
  const ensure=(ok,why)=>{if(!ok)throw Error(why)};
  const disk=async()=>!!(await store.get('pcpNightWork843')).pcpNightWork843?.trials689;
  const start=performance.now();
  if(stage===2){
    Date.now=()=>night.reset+10000;s.lastTick=Date.now();
    s.program8={day:night.day,candy:candy.arg,bloc:{boss:bloc.arg,taste:bloc.taste}};
    const hits=[];
    for(const kind of ['bloc','candy']){
      const job=PCInvestView.request(kind,s),key='pcpChecked403_'+kind;
      const hit=await V.adoptNight689(job,store,()=>true);
      ensure(hit&&PCP.checkedTeam403(s,kind,job.arg,job.taste,(await store.get(key))[key]),'unconfirmed '+kind);
      hits.push(kind);
    }
    return {stage,hits,ms:Math.round(performance.now()-start)};
  }
  ensure(await disk()===!!stage,'unexpected initial checkpoint');
  const abort=new AbortController();
  let blocks=0,types=0,restored=0,submitted=0;
  const original=PCF.replay404;
  PCF.replay404=(...args)=>{
    const cp=original(...args);if(!cp)return cp;
    const load=cp.load;cp.load=rows=>{const count=load(rows);if(count===12)restored++;return count};return cp;
  };
  const makeWorker=file=>{
    const w=new Worker(file),post=w.postMessage;
    w.postMessage=function(m,...args){if(m?.experiment)submitted+=m.experiment.paired403;return post.call(this,m,...args)};
    return w;
  };
  try{
    for(const kind of (stage?['candy']:['bloc','candy'])){
      const item=V.nightItem689(s,now,new WeakMap(),kind);
      await V.warmNight689(item,{signal:abort.signal,resume:{},bosses,valid:()=>true,rest:async()=>{},
        durable:true,url:api.runtime.getURL('data/'),makeWorker,store:{get:k=>store.get(k),set:async data=>{
          await store.set(data);
          if(Object.keys(data).some(k=>k.includes('_bloc_')))blocks++;
          if(Object.keys(data).some(k=>k.includes('_candy_')))types++;
          if(stage?types:data.pcpNightWork843)abort.abort();
        }}});
    }
  }catch(e){if(!abort.signal.aborted)throw e}
  finally{PCF.replay404=original}
  ensure(abort.signal.aborted,'missing stop '+[stage,blocks,types,submitted,restored]);
  ensure(await disk()===!stage,'checkpoint not committed');
  if(!stage)ensure(blocks===96&&types===0&&submitted===384,'interrupted output '+[blocks,types,submitted]);
  else ensure(types===1&&restored===32,'restart '+[types,restored]);
  return {stage,blocks,types,submitted,restored,ms:Math.round(performance.now()-start)};
};
