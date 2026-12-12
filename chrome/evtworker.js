/* Isolated event-team calculations. The caller owns cache and worker lifetime. */
importScripts('calc.js','bloc.js','cf.js','tower.js');
let loaded=null,base=null;
async function ensure(b){if(loaded&&base===b)return;const names=['species','evo','bloc','moves'];const values=await Promise.all(names.map(n=>fetch(b+n+'.json').then(r=>{if(!r.ok)throw new Error('data '+n);return r.json()})));const D=Object.fromEntries(names.map((n,i)=>[n,values[i]]));PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);PCT.set(D.bloc,D.moves,D.species,D.evo);base=b;loaded=true}
onmessage=async e=>{const m=e.data;if(!m||m.t!=='run')return;try{await ensure(m.base);const snap=m.snap;if(!snap||!Array.isArray(snap.mons))throw new Error('nosnap');
  const kind=m.kind==='bloc'?'bloc':m.kind==='tower'?'tower':'candy';
  const arg=kind==='bloc'?String(+m.arg||''):kind==='tower'?String(m.arg||''):String(m.arg||'');
  if(kind==='candy'&&(!arg||!PCF.TYPES.includes(arg)))throw new Error('noarg');
  if(kind==='bloc'&&!arg)throw new Error('noarg');
  const SH=PCC.shinyCtx(snap),shb=x=>SH.bonus(x)||0,t0=Date.now();let res;
  if(kind==='tower'){
    // P-10 L2 真实游戏规则（a.Tower.me()）：箱子+地下全员按六维总和自动排序，不排除地下、无二次重算，单次 ~4ms
    postMessage({t:'progress',label:'计算中：对战塔模拟'});
    const week=/^\d{4}-\d{2}-\d{2}$/.test(arg)?arg:PCT.weekKey(snap.lastTick||Date.now());
    const pace=+m.pace||PCT.RULES.SPEED_PACE;
    const pool=snap.mons.filter(x=>!x.w||x.w==='box'||/^under\d+$/.test(x.w));
    const r=PCT.best(pool,shb,{week,pace,cap:220});if(!r)throw new Error('nores');
    res={kind:'tower',week:r.week,team:r.team,ids:r.ids,roster:r.roster,bench:r.bench,floor:r.floor,ms:r.ms,wallMs:r.wallMs,actions:r.actions,theme:r.theme,pace:r.pace,maxDex:r.maxDex,autoOrder:true,msCalc:Date.now()-t0,at:Date.now()};
    postMessage({t:'done',res});return;
  }
  const box=kind==='bloc'&&PCB.pool?PCB.pool(snap.mons):snap.mons.filter(x=>!x.w||x.w==='box');
  // 0.4.22-acc2：maxDex 提到外层——原来声明在 candy 分支块里，下面「完整队伍对比」也要用，有宝可梦不在箱子里时会 ReferenceError 导致整份结果失败
  const maxDex=kind==='candy'?((PCF.maxDexFromSnap&&PCF.maxDexFromSnap(snap))||721):721;
  if(kind==='candy'){postMessage({t:'progress',label:'\u8ba1\u7b97\u4e2d\uff1a\u63a8\u8350\u961f\u4f0d'});const r=PCF.best(box,arg,shb,{maxDex});if(!r)throw new Error('nores');const cal=PCF.CAL||1,predF=Math.round(r.avg*cal);const rew=PCF.predictRewardsAvg&&Array.isArray(r.floors)&&r.floors.length?PCF.predictRewardsAvg(r.floors.map(x=>x*cal)):(PCF.predictRewards?PCF.predictRewards(predF):null);let time=null;try{if(PCF.estimateTime){const last=snap.candy&&snap.candy.last,spd=(snap.training&&+snap.training.speed)||1;const byU=new Map(snap.mons.map(x=>[String(x.u),x]));const lt=last&&Array.isArray(last.team)?last.team.map(u=>byU.get(String(u))).filter(Boolean):[];const pace=last&&PCF.paceFromLast?PCF.paceFromLast(last,lt.map(x=>PCF._ally(x,shb)),{maxDex}):null;const recU=r.team.map(u=>byU.get(String(u))).filter(Boolean).map(x=>PCF._ally(x,shb));time=PCF.estimateTime(recU,new Date().toISOString().slice(0,10),arg,predF,{maxDex,pace,speed:spd});if(time&&pace)time.last={floor:pace.floor,ms:pace.ms,gameMin:pace.ms/60000,min:pace.ms/(time.speedPace||1)/60000,day:pace.day,type:pace.type}}}catch(_){time=null}const taste=PCF.tasteGain?PCF.tasteGain(r.team.map(u=>box.find(m=>String(m.u)===String(u))).filter(Boolean),arg,shb,{maxDex}):null;res={kind,type:arg,team:r.team,avg:r.avg,lo:r.lo,hi:r.hi,cal:PCF.CAL,edge:r.edge,maxDex,rewards:rew,taste,time,floors:r.floors}}
  else{const r=PCB.best(+arg,'atk',box,shb,{days:4,cand:14});if(!r)throw new Error('nores');res={kind,bid:+arg,team:r.team.map(x=>x.u),step:PCB.stepName(r.res.medStep,'atk'),dmg:r.res.dmg,got:r.res.got,rb:r.res.rb,dur:r.res.dur,tastes:{}};
    /* 0.4.23 方块线：每种当天口味各算一遍（口味会改首领能力、速度和档位表，全口味日档位完全不同），悬浮条按今天页面上认出的口味挑 */
    for(const k of ['atk','def','spa','spd','spe','all']){const s=k==='atk'?r.res:PCB.spread(r.team,+arg,k,shb,8);if(s)res.tastes[k]={step:PCB.stepName(s.medStep,k),got:s.got,rb:s.rb,dur:s.dur,dmg:s.dmg}}}
  if(kind==='bloc'?snap.mons.length>box.length:snap.mons.some(x=>x.w&&x.w!=='box')){if(kind==='candy')postMessage({t:'progress',label:'\u8ba1\u7b97\u4e2d\uff1a\u5b8c\u6574\u961f\u4f0d\u5bf9\u6bd4'});const all=snap.mons.map(x=>({...x,w:'box'}));if(kind==='candy'){const ideal=PCF.best(all,arg,shb,{maxDex});if(ideal&&ideal.team.some(u=>!box.some(mon=>String(mon.u)===String(u))))res.full={team:ideal.team,avg:ideal.avg}}else{const ideal=PCB.best(+arg,'atk',all,shb,{days:4,cand:14});if(ideal&&ideal.team.some(u=>!box.some(mon=>String(mon.u)===String(u))))res.full={team:ideal.team.map(x=>x.u),step:PCB.stepName(ideal.res.medStep,'atk')}}}
  res.ms=Date.now()-t0;res.at=Date.now();postMessage({t:'done',res});
}catch(err){postMessage({t:'fail',err:String(err&&err.message||err)})}};
