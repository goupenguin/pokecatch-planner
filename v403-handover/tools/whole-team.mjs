
import fs from 'fs'; import path from 'path'; import vm from 'vm';
const w=process.env.WORK_DIR;
const raw=JSON.parse(fs.readFileSync(process.env.SAVE_PATH || '','utf8'));
const df=JSON.parse(fs.readFileSync(path.join(w,'data/dayfile-snapshot.json'),'utf8'));
const ctx={console,setTimeout,clearTimeout,performance,Math,Date,JSON,Number,String,Array,Object,Set,Map,WeakMap,RegExp,Error,Promise,Intl};
ctx.globalThis=ctx;ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
for(const f of ['core.js','calc.js','bloc.js','cf.js','giant.js','tower-engine.js','tower.js']) vm.runInContext(fs.readFileSync(path.join(w,f),'utf8'),ctx,{filename:f});
const D={};for(const n of ['species','evo','bloc','moves','live','boss','taste','guides','mega']) D[n]=JSON.parse(fs.readFileSync(path.join(w,'data/'+n+'.json'),'utf8'));
ctx.D=D;ctx.PCC.setData(D);ctx.PCB.set(D.bloc);ctx.PCB.setMoves(D.moves);ctx.PCF.set(D.bloc,D.moves,D.species,D.evo);
const slim=ctx.PCP.slim(raw,{device:'t'});const sp=D.species.sp;
const whole=JSON.parse(fs.readFileSync(path.join(w,'data/whole403.json'),'utf8'));
const best=new Map();
for(const m of slim.mons){const k=m.i+':'+(m.s?1:0);const c=best.get(k);if(!c||(m.r||0)>(c.r||0)||((m.r||0)===(c.r||0)&&m.l>c.l))best.set(k,m);}
const cands=[];for(const m of best.values())cands.push({...m,owned:true});
for(const [id] of Object.entries(whole.mons))for(const s of [0,1]){const k=id+':'+s;if(best.has(k))continue;cands.push({u:'vg:'+k,i:+id,l:whole.mons[id].l,r:0,s,w:'box',virt:true,owned:false});}
const maxed=cands.map(m=>({...m,l:100,r:5}));
const kind=process.argv[2];
const nm=m=>(m.s?'S':'N')+(sp[m.i]?.n||m.i)+' L'+m.l+'R'+m.r+(m.owned?' [owned]':' [unowned]');
const day=df.day;
if(kind==='candy'){
  const F=ctx.PCF,arg=df.candy.type,sh=ctx.PCC.shinyCtx(slim),shb=x=>sh.bonus(x)||0,maxDex=F.maxDexFromSnap(slim)||721;
  const own=slim.mons.filter(m=>F.available141(m)&&F.supports140(m));
  const r0=F.best(own,arg,shb,{cand:24,maxDex,today:day,last:slim.candy?.last});
  const r1=F.best(maxed.filter(m=>F.supports140(m)),arg,shb,{cand:40,maxDex,today:day,last:slim.candy?.last});
  const byU=new Map([...own,...maxed].map(m=>[String(m.u),m]));
  console.log('owned best team', r0.team.map(u=>nm(byU.get(String(u)))).join(', '), 'avg', r0.avg);
  console.log('floors', JSON.stringify(r0.floors));
  console.log('whole maxed team', r1.team.map(u=>nm(byU.get(String(u)))).join(', '), 'avg', r1.avg, JSON.stringify(r1.floors));
}
if(kind==='bloc'){
  const B=ctx.PCB,sh=ctx.PCC.shinyCtx(slim),shb=x=>sh.bonus(x)||0;
  const own=B.pool(slim.mons);
  const r1=B.best(+df.bloc.boss,df.bloc.taste,maxed,shb,{today:day,attempt:1,cand:40});
  console.log('whole maxed team', r1.team.map(m=>nm(m)).join(', '), JSON.stringify({med:r1.res?.med,step:r1.res?.medStep,got:r1.res?.got}));
}
