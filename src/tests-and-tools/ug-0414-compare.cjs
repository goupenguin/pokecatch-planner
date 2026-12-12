
const fs=require('fs'),vm=require('vm'),path=require('path');
const base=process.cwd();const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live'].map(n=>[n,JSON.parse(fs.readFileSync(path.join(base,'data',n+'.json'),'utf8'))]));
function context(calc){const c={console,atob,TextEncoder,TextDecoder,performance};c.self=c;vm.createContext(c);for(const f of ['core.js',calc,'compute.js'])vm.runInContext(fs.readFileSync(path.resolve(base,f),'utf8'),c,{filename:f});c.PCJ.setData(data);return c}
const old=context('../work-042-before-0414/calc.js'),cur=context('calc.js');
const save=JSON.parse(fs.readFileSync('../save/save-real.json','utf8'));
const os=old.PCP.slim(save),ns=cur.PCP.slim(save),osh=old.PCC.shinyCtx(os),nsh=cur.PCC.shinyCtx(ns);
const ZH={flooded:'水湾',volcanic:'火山',crystal:'水晶',dark:'黑暗',ancient:'远古',galleries:'坑道'};
const nm=id=>(data.species.sp[id]&&data.species.sp[id].n)||id;
const out=[];
for(const b of cur.PCC.ugBiomes()){const t0=Date.now();
  const ob=old.PCC.ugBest(b,os.mons,osh,1), nb=cur.PCC.ugBest(b,ns.mons,nsh,1), o100=old.PCC.ugBest(b,os.mons,osh,100);
  const nbT=nb&&nb.team.map(m=>ns.mons.find(x=>x.u===m.u));
  const sameTeamOld100=nb?old.PCC.ugDepth(b,nb.team.map(m=>os.mons.find(x=>x.u===m.u)),osh,100,400,11):null;
  const sameTeamNew100=nb?cur.PCC.ugDepth(b,nbT,nsh,100,400,11):null;
  out.push({b:ZH[b]||b,before_from1:ob&&+ob.floor.toFixed(1),after_from1:nb&&+nb.floor.toFixed(1),old042_from100:o100&&+o100.floor.toFixed(1),
    sameTeam_from100_old:sameTeamOld100&&+sameTeamOld100.toFixed(1),sameTeam_from100_new:sameTeamNew100&&+sameTeamNew100.toFixed(1),
    teamAfter:nb&&nb.team.map(m=>nm(m.i)+(m.s?'(闪)':'')+' Lv'+m.l+' R'+m.r).join(' / '),teamBefore:ob&&ob.team.map(m=>nm(m.i)+' R'+m.r).join(' / '),ms:Date.now()-t0})}
console.log(JSON.stringify(out,null,1));
const r5=ns.mons.filter(m=>m.r>=5).length;console.log('box mons',ns.mons.length,'rank5',r5);
