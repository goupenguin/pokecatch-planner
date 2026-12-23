
import fs from 'fs'; import path from 'path'; import vm from 'vm';
const w=process.env.WORK_DIR;
const raw=JSON.parse(fs.readFileSync(process.env.SAVE_PATH || '','utf8'));
const ctx={console,setTimeout,clearTimeout,performance,Math,Date,JSON,Number,String,Array,Object,Set,Map,WeakMap,RegExp,Error,Promise,Intl};
ctx.globalThis=ctx;ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
for(const f of ['core.js','calc.js','bloc.js','cf.js','giant.js']) vm.runInContext(fs.readFileSync(path.join(w,f),'utf8'),ctx,{filename:f});
const D={};for(const n of ['species','evo','bloc','moves','live','boss','taste','guides','mega','ug']) D[n]=JSON.parse(fs.readFileSync(path.join(w,'data/'+n+'.json'),'utf8'));
ctx.D=D;ctx.PCC.setData(D);ctx.PCB.set(D.bloc);ctx.PCB.setMoves(D.moves);
const C=ctx.PCC,P=ctx.PCP;const slim=P.slim(raw,{device:'t'});const sp=D.species.sp;
const whole=JSON.parse(fs.readFileSync(path.join(w,'data/whole403.json'),'utf8'));
const best=new Map();
for(const m of slim.mons){const k=m.i+':'+(m.s?1:0);const c=best.get(k);if(!c||(m.r||0)>(c.r||0)||((m.r||0)===(c.r||0)&&m.l>c.l))best.set(k,m);}
const cands=[];for(const m of best.values())cands.push({...m,owned:true});
for(const [id] of Object.entries(whole.mons))for(const s of [0,1]){const k=id+':'+s;if(best.has(k))continue;cands.push({u:'vg:'+k,i:+id,l:whole.mons[id].l,r:0,s,w:'box',virt:true,owned:false});}
const sh=C.shinyCtx(slim);
const byU=new Map(slim.mons.map(m=>[String(m.u),m]));
const nm=m=>(m.s?'S':'N')+(sp[m.i]?.n||m.i)+' L'+m.l+'R'+(m.r||0)+(m.owned===false?' [unowned]':' [owned]');
const goal=P.ugGoal(slim);
const bay=+(process.argv[2]||0);
const slot=slim.under.slots[bay];
const theme=slot.theme, start=slot.from||1;
const front=slot.mons.map(u=>byU.get(String(u))).filter(Boolean);
console.log('goal',goal,'bay',bay,theme,'start',start,'team',front.map(nm).join(', '));
const prices=new Map();
function run(t){const samples=[];const mean=C.ugDepth(theme,t,sh,start,12,71,samples);let value=0;for(const f of samples){if(!prices.has(f))prices.set(f,P.ugPayout161(goal,C.ugLootEV(f,start),f));value+=prices.get(f);}return {mean,value:value/samples.length};}
const base=run(front);
console.log('base mean',base.mean,'value',base.value);
// whole game strongest team of 3 at max
const maxed=cands.map(m=>({...m,l:100,r:5}));
const rows=[];
const t0=Date.now();
for(const c of maxed){
  let bw=null,bj=-1;
  const inIdx=front.findIndex(m=>String(m.u)===String(c.u));
  const slots=inIdx>=0?[inIdx]:[0,1,2];
  for(const j of slots){const t=front.slice();t[j]=c;if(!C.canEngUg(theme,t)||!C.teamLegal(t,C.BOSSRULE.ug))continue;const r=run(t);if(!bw||r.value>bw.value||(r.value===bw.value&&r.mean>bw.mean)){bw=r;bj=j;}}
  if(bw&&(bw.value>base.value+1e-9||(Math.abs(bw.value-base.value)<1e-9&&bw.mean>base.mean+1e-9))){const o=cands.find(x=>x.u===c.u);rows.push({u:c.u,i:c.i,s:c.s,owned:o.owned,l:o.l,r:o.r||0,mean:bw.mean,value:bw.value,slot:bj});}
}
rows.sort((a,b)=>b.value-a.value||b.mean-a.mean);
console.log('positive',rows.length,'ms',Date.now()-t0);
for(const r of rows.slice(0,12))console.log('  ',nm(r),'mean',r.mean.toFixed(1),'(+'+(r.mean-base.mean).toFixed(1)+') value',r.value.toFixed(2),'(+'+(r.value-base.value).toFixed(2)+') slot',r.slot);
// joint greedy top1..3
const joint=[];let t=front.slice();
for(let k=1;k<=Math.min(3,rows.length);k++){
  const c=maxed.find(x=>x.u===rows[k-1].u);
  let bw=null,bt=null;
  for(let j=0;j<3;j++){ if(rows.slice(0,k-1).some(z=>String(t[j].u)===String(z.u)))continue; const tt=t.slice();tt[j]=c; if(!C.canEngUg(theme,tt)||!C.teamLegal(tt,C.BOSSRULE.ug))continue; const r=run(tt); if(!bw||r.value>bw.value){bw=r;bt=tt;} }
  if(bt)t=bt;
  const r=run(t);
  joint.push({k,mean:r.mean,value:r.value,team:t.map(nm)});
  console.log('joint',k,r.mean.toFixed(1),r.value.toFixed(2),t.map(nm).join(', '));
}
fs.writeFileSync((process.env.OUT_DIR || '.') + '/whole-under-'+bay+'.json',JSON.stringify({goal,bay,theme,start,front:front.map(nm),base,rows:rows.slice(0,30),joint},null,1));
