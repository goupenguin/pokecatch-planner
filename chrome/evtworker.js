/* Isolated event-team calculations. The caller owns cache and worker lifetime. */
importScripts('calc.js','bloc.js','cf.js');
let loaded=null,base=null;
async function ensure(b){if(loaded&&base===b)return;const names=['species','evo','bloc','moves'];const values=await Promise.all(names.map(n=>fetch(b+n+'.json').then(r=>{if(!r.ok)throw new Error('data '+n);return r.json()})));const D=Object.fromEntries(names.map((n,i)=>[n,values[i]]));PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);base=b;loaded=true}
onmessage=async e=>{const m=e.data;if(!m||m.t!=='run')return;try{await ensure(m.base);const snap=m.snap;if(!snap||!Array.isArray(snap.mons))throw new Error('nosnap');const kind=m.kind==='bloc'?'bloc':'candy',arg=kind==='bloc'?String(+m.arg||''):String(m.arg||'');if(!arg||(kind==='candy'&&!PCF.TYPES.includes(arg)))throw new Error('noarg');
  const box=snap.mons.filter(x=>!x.w||x.w==='box'),SH=PCC.shinyCtx(snap),shb=x=>SH.bonus(x)||0,t0=Date.now();let res;
  if(kind==='candy'){const r=PCF.best(box,arg,shb,{});if(!r)throw new Error('nores');res={kind,type:arg,team:r.team,avg:r.avg,lo:r.lo,hi:r.hi,cal:PCF.CAL,edge:r.edge}}
  else{const r=PCB.best(+arg,'atk',box,shb,{days:4,cand:14});if(!r)throw new Error('nores');res={kind,bid:+arg,team:r.team.map(x=>x.u),step:PCB.stepName(r.res.medStep,'atk'),dmg:r.res.dmg,got:r.res.got}}
  if(snap.mons.some(x=>x.w&&x.w!=='box')){const all=snap.mons.map(x=>({...x,w:'box'}));if(kind==='candy'){const ideal=PCF.best(all,arg,shb,{});if(ideal&&ideal.team.some(u=>!box.some(mon=>String(mon.u)===String(u))))res.full={team:ideal.team,avg:ideal.avg}}else{const ideal=PCB.best(+arg,'atk',all,shb,{days:4,cand:14});if(ideal&&ideal.team.some(x=>!box.some(mon=>String(mon.u)===String(x.u))))res.full={team:ideal.team.map(x=>x.u),step:PCB.stepName(ideal.res.medStep,'atk')}}}
  res.ms=Date.now()-t0;res.at=Date.now();postMessage({t:'done',res});
}catch(err){postMessage({t:'fail',err:String(err&&err.message||err)})}};
