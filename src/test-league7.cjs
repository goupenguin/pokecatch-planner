// Run node src/test-league7.cjs to evaluate fixed parties using one synthetic box per region.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
global.self=global;
require('./core');require('./calc');require('./compute');
const d=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves','farm','story','wild'].map(k=>[k,require('./data/'+k+'.json')]));
PCJ.setData(d);
global.importScripts=f=>{if(f.endsWith('giant-engine.js'))vm.runInThisContext(fs.readFileSync(require.resolve('./'+f),'utf8'))};
require('./worker');PCC.tick=()=>{};
const [shard=0,shards=1,offset=91000,n=200]=process.argv.slice(2).map(Number);
const cs=d.story.chapters;
const fixedByRegion=new Map();
const fixedLeague=true;
global.fetch=async n=>({ok:true,json:async()=>require('./'+n)});
(async()=>{
for(const c of cs)for(const g of c.gyms){
 if(!c.league||fixedByRegion.has(c.reg))continue;
 const ch=c.i;if(cs.filter(x=>x.league).findIndex(x=>x.reg===c.reg)%shards!==shard)continue;
 const target={...g,ch,reg:c.reg,league:c.league};
 const ids=new Set();
 for(const area of d.wild.ch)if(area.i<=ch&&area.reg===c.reg)for(const r of area.routes)if(r.wild)
 for(const p of r.pools)for(const [id,w,min] of p)if(w>0&&d.bloc.sp[id]&&min<=Math.max(...g.team.map(x=>x[1])))ids.add(id);
 const base=Math.max(5,Math.max(...g.team.map(x=>x[1]))-8);
 for(let j=0;j<2;j++)for(const [id,rules] of Object.entries(d.evo.from))
 if(rules.some(r=>ids.has(r.from)&&r.level<=base&&Object.keys(r).every(k=>['from','level'].includes(k))))ids.add(+id);
 const mons=[...ids].filter(id=>d.bloc.sp[id]).map(id=>({uid:'u'+id,id,level:base,rank:0,reg:c.reg}));
 const badges=cs.slice(0,ch).flatMap(x=>x.gyms.map(y=>y.badge)).filter(Boolean);
 const link=c.reg==='kanto'?null:{side:'to',to:c.reg};
 const snap=PCP.slim({trainer:{id:1,since:1},adv:{chapter:ch,unlocked:ch,badges},autoSwitch:true,link,team:mons.slice(0,6).map(m=>m.uid),mons});

 fixedByRegion.set(c.reg,true);
 const targets=cs.filter(x=>x.reg===c.reg&&x.league).flatMap(x=>x.gyms.map(g=>({...g,ch:x.i,reg:c.reg,league:true,badges})));
 let rows;
 global.postMessage=m=>{if(m.t==='fail')throw Error(m.err);if(m.t==='sevenDone')rows=m.result.rows};
 await onmessage({data:{t:'seven',kind:'route',snap,targets,base:'data/'}});
 const party=rows[0].members.map(x=>x.i);
 assert(rows.every(r=>r.members.every((x,i)=>x.i===party[i])));
 console.log(JSON.stringify({reg:c.regZh,party,wins:rows.map(r=>r.win),levels:rows.map(r=>r.members[0].l),total:targets.length}));
}
})().catch(e=>{console.error(e);process.exitCode=1});
