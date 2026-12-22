
const fs=require('fs'),path=require('path');const dir=path.resolve(process.argv[2]);global.self=global;
for(const n of ['core.js','calc.js','compute.js'])require(path.join(dir,n));
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live'].map(n=>[n,JSON.parse(fs.readFileSync(path.join(dir,'data',n+'.json'),'utf8'))]));PCJ.setData(data);
const raw=JSON.parse(fs.readFileSync(path.join(dir,'../save/save-real.json'),'utf8'));const snap=PCP.slim(raw);const SH=PCC.shinyCtx(snap);
const runs=JSON.parse(fs.readFileSync(process.argv[3],'utf8')).runs;const out={};
for(const c of runs){const s2={...snap,dexCaught:c.elite?[...(snap.dexCaught||[]),716]:(snap.dexCaught||[]).filter(x=>x!==716)};PCC.setTiers(c.elite?s2:null);
 const t=c.uids.map(u=>snap.mons.find(m=>m.u===u)).filter(Boolean);out[c.name]={n:t.length,win:PCC.bossWin(716,t,SH,10000).win,aura:PCC.auraOf?PCC.auraOf(t):null,dealt:PCC.bossWin(716,t,SH,4000).dealt}}
console.log(JSON.stringify(out));


