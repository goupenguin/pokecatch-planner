/* Isolated event-team calculations. The caller owns cache and worker lifetime. */
importScripts(...['combat-core569.js','calc.js','bloc.js','cf.js'].map(file=>(self.__PCP_BASE||'')+file));
let loaded=null,base=null,tables403,blocDirect581=false;
let towerSteps689;
let nightBox689;
function advanceTower689(){
  try{
    if(!towerSteps689)throw Error('no tower session');
    const step=towerSteps689.next();
    if(step.done)towerSteps689=null;
    postMessage(step.done?{t:'done',res:step.value}:{t:'done',completed:step.value});
  }catch(err){towerSteps689=null;postMessage({t:'fail',err:String(err.message||err)})}
}
// The panel and the overnight pass must use exactly the same shortlist,
// ordered team and battle seeds. The advice is independent of boss and taste.
function blocSummary581(m,shb,progress,advice=true){
  const pool=PCB.pool?PCB.pool(m.mons):m.mons;
  const t=PCB.best(m.bid,m.taste||'atk',pool,shb,{days:4,cand:14,today:m.today,attempt:m.attempt,owner:m.owner,box689:m.box689,refs846:m.refs846});
  if(!t)return null;
  const rows=m.tastes.map(([k,zh],i)=>{
    progress?.(i+1);
    return {k,zh,s:k===m.taste?t.res:PCB.todayResult(t.team,m.bid,k,shb,m.today,m.attempt)};
  });
  let adv=null;
  if(advice&&PCB.movesReady())try{adv=PCB.banAdvice(pool.filter(x=>(x.l||0)>=50||(x.r||0)>=4),shb)}catch(_){}
  return {team:t.team.map(x=>x.u),rows,adv};
}
async function ensure(b){if(loaded&&base===b)return;const names=['species','evo','bloc','moves'];const values=await Promise.all(names.map(n=>fetch(b+n+'.json').then(r=>{if(!r.ok)throw new Error('data '+n);return r.json()})));const D=Object.fromEntries(names.map((n,i)=>[n,values[i]]));PCC.validateCombat(D);tables403=D;PCC.setData(D);PCB.set(D.bloc);PCB.setMoves(D.moves);PCF.set(D.bloc,D.moves,D.species,D.evo);base=b;loaded=true}
onmessage=async e=>{const m=e.data;if(!m)return;
  // A snapshot is private to a single overnight worker. Never recover a
  // missing input for an interactive calculation or a different game day.
  if(m.t==='run'&&m.graduate403&&m.night689&&m.nightKey689){
    if(m.snap)nightBox689={key:m.nightKey689,base:m.base,day:m.day,source:m.night689,snap:m.snap};
    else if(nightBox689?.key===m.nightKey689&&nightBox689.base===m.base&&
      nightBox689.day===m.day&&nightBox689.source===m.night689)m.snap=nightBox689.snap;
    else nightBox689=null;
  }else nightBox689=null;
  if(m.t==='towerStep689'){advanceTower689();return}
  // The panel sends its block tables once before requesting summaries.
  if(m.t==='data'){PCB.set(m.bloc);if(m.moves)PCB.setMoves(m.moves);blocDirect581=true;return}
  if(m.t==='blocSummary581'){
    PCB.useClient736?.(m);
    if(!blocDirect581&&!PCB.ready())return;
    try{
      const bon=m.bonus||{};const shb=x=>bon[x.u]||0;
      postMessage({t:'progress',key:m.key,label:'\u8ba1\u7b97\u4e2d\uff1a\u63a8\u8350\u961f\u4f0d'});
      const r=blocSummary581(m,shb,i=>postMessage({t:'progress',key:m.key,label:`\u8ba1\u7b97\u4e2d ${i}/${m.tastes.length}`}));
      postMessage({t:'done',key:m.key,r});
    }catch(err){postMessage({t:'done',key:m.key,err:String(err&&err.message||err)})}
    return;
  }
  if(m.t!=='run')return;try{const deadline=Math.min(Date.now()+28000,m.deadline||Infinity),snap=m.snap;if(!snap||!Array.isArray(snap.mons))throw new Error('nosnap');
  // Graduation and training exit early. Select their rules before any table is loaded.
  PCB.useClient736?.(snap);PCF.useClient736?.(snap);
  if(m.invest||m.graduate403||m.taste680)PCC.setTiers?.(null,undefined,snap);
  if(m.taste680){
    if(!self.PCP)importScripts((self.__PCP_BASE||'')+'core.js');
    await ensure(m.base);
    const {uid,builds,mode,day,bloc}=m,match=u=>String(u)===String(uid);
    const selected=snap.mons.find(x=>match(x.u));
    if(!selected||day!==PCP.ugDate()||!builds?.length||builds.length>4)throw Error('invalid taste comparison');
    const finish=(note,scores)=>postMessage({t:'done',scores,note});
    const replace=(team,x)=>team.map(a=>!match(a.u)?a:{...a,taste:{h:x.minus,up:{[x.plus]:25},sw:{},n:25}});
    const tasteDeadline=Math.min(Date.now()+55000,m.deadline||Infinity);
    if(mode==='tower'){
      if(typeof PCT==='undefined')importScripts(...['tower-engine.js','tower.js'].map(file=>(self.__PCP_BASE||'')+file));
      const week=PCT.weekKey(snap.lastTick||Date.now());
      if(week!==PCT.weekKey(Date.now()))return finish('等本周存档同步后再试。');
      let entered=false;
      const results=builds.map(x=>{
        const copy={...snap,mons:replace(snap.mons,x)};
        const runs=[1,2,3].map(seed=>PCT.run(copy,week,seed,null,tasteDeadline));
        if(runs.some(r=>r.entered.some(([id])=>match(id))))entered=true;
        return (runs.reduce((sum,r)=>sum+r.floor,0)/runs.length).toFixed(1)+' 层';
      });
      return entered?finish('本周从头打 · 每种口味模拟 3 趟取平均',results):finish('这周试算的队伍里，这只没有上场。');
    }
    const load=async names=>{
      const values=await Promise.all(names.map(k=>fetch(m.base+k+'.json').then(r=>r.json())));
      PCC.setData(Object.fromEntries(names.map((k,i)=>[k,values[i]])));
    };
    if(mode==='boss')await load(['live','boss','taste','xp']);
    if(mode==='under')await load(['ug','xp','taste','live','boss','rewards']);
    const sh=PCC.shinyCtx(snap),byId=u=>snap.mons.find(x=>String(x.u)===String(u));
    const teams=snap.eventTeams||{};
    if(mode==='bloc'){
      const team=(teams.bloc||[]).map(byId);
      if(!team.some(a=>a&&match(a.u))||team.some(a=>!a)||!PCB.legal(team))return finish('请先核对方块队伍。');
      const attempt=snap.bloc?.played===day?Math.min(2,(snap.bloc.runs??1)+1):1;
      return finish('今日方块 · 第 '+attempt+' 次模拟 · '+(tables403.species.sp[bloc.boss]?.n||''),builds.map(x=>{
        const a=PCB.todayResult(replace(team,x),+bloc.boss,bloc.taste,a=>sh.bonus(a)||0,day,attempt);
        return a.got+' 块 ＋ 彩虹 '+a.rb+' 颗 · 伤害 '+Math.round(a.dmg);
      }));
    }
    if(mode==='boss'){
      const curFoe=+snap.cur?.foe;
      const inBoss=curFoe>0&&PCC.bossIdx(curFoe)>=0;
      const id=inBoss?curFoe:snap.client640?PCP.raidPriority105(snap,day).id:+(snap.program8?.mega||0);
      if(!id||PCC.bossIdx(id)<0)return finish('请先进入要比较的首领区域。');
      PCC.setTiers(snap);
      const ids=inBoss&&snap.zoneTeam218?.length?snap.zoneTeam218:PCC.raidIds417(snap,id);
      const team=PCC.zoneTeam164(snap,ids,id,inBoss?snap.cur?.elite:undefined);
      if(!team.some(a=>match(a.u))||team.length!==ids?.length)return finish('请核对这只是否在首领队里，借宠是否可用。');
      if(inBoss&&!PCC.setBattleMode(id,+snap.cur.elite||0,!!snap.cur.chroma))return finish('当前首领难度无法核实。');
      return finish((tables403.species.sp[id]?.n||'首领')+' · 各模拟 400 场',builds.map(x=>{
        const r=PCC.bossWin(id,replace(team,x),sh,400,{trialSeed:680});
        if(r.invalid||r.trial?.n!==400)throw Error('boss');
        return '胜 '+r.trial.wins+'/400 · '+(r.trial.wins/4).toFixed(2)+'%';
      }));
    }
    if(mode==='under'){
      const slot=snap.under?.slots?.find(s=>s?.mons?.some(match));
      const entry=Object.entries(teams).find(([k,v])=>k.startsWith('under:')&&v.some(match));
      const bay=slot?.bay??Number(entry?.[0].slice(6)),theme=slot?.theme||snap.under?.next?.[bay];
      const team=(slot?.mons||entry?.[1]||[]).map(u=>slot?.loan520?.u===u?{...slot.loan520,borrowed:true}:byId(u));
      if(!theme||team.length!==3||team.some(a=>!a)||!PCC.canEngUg(theme,team))return finish('未读到这只所在的地下三人队、借宠或主题。');
      const start=slot?.from||PCP.ugStart(snap)||1;
      return finish('地下从 '+start+' 层开始 · 各模拟 12 趟'+(slot?' · 仅供返队后参考':''),builds.map(x=>{
        const result=PCC.ugDepth(theme,replace(team,x),sh,start,12,680);
        if(!Number.isFinite(result))throw Error('underground');
        return result.toFixed(1)+' 层';
      }));
    }
    throw Error('unknown mode');
  }
  if(m.graduate403){
    if(!['bloc','candy'].includes(m.kind)||!/^\d{4}-\d{2}-\d{2}$/.test(m.day))throw Error('invalid-event');
    if(!self.PCP)importScripts((self.__PCP_BASE||'')+'core.js');
    if(!self.PCGraduate)importScripts((self.__PCP_BASE||'')+'graduation403.js');
    await ensure(m.base);
    // ensure replaces tables403 when the asset base changes. A road worker
    // serves just one open comparison and keeps only its static inputs.
    let tables=tables403;
    const preview=m.night689,needCandy=m.kind==='candy'&&!m.road441&&!m.search440&&!m.slate654;
    if(!tables.shortlist403||needCandy&&!tables['candy-best']||!m.road441&&!preview){
      const keys=['live','taste','whole403','shortlist403','endgame565'];
      if(needCandy)keys.push('candy-best');
      const extra=await Promise.all(keys.map(k=>fetch(m.base+k+'.json').then(r=>r.ok?r.json():k==='endgame565'?null:Promise.reject(Error('asset '+k)))));
      tables={...tables403,...Object.fromEntries(keys.map((k,i)=>[k,extra[i]]))};
      PCC.setData(tables);
      if(m.road441||preview)tables403=tables;
    }
    const now=Date.now(),current=PCP.ugDate(now);
    if(preview?preview!==current||m.used!==0||m.day!==PCP.ugDate(PCP.resetAt479(now,current)):current!==m.day)throw Error('expired-day');
    if(m.kind==='candy'&&!m.road441&&!tables.endgame565?.candy?.[m.arg])throw Error('missing-candy-reference');
    const box689=preview&&m.kind==='bloc'&&nightBox689?.snap===snap?snap:null;
    // Keep the large tables and the proof of the shortlist inside this
    // worker. The caller sends only a digest, never a previous roster.
    const blocMemo752=box689&&typeof m.rank752==='string'?{previous:m.rank752,
      rules:nightBox689.rules752??=PCP.inputHash(JSON.stringify([m.base,tables.bloc,tables.moves,tables.species,
        tables.whole403,tables.shortlist403,tables.endgame565,tables.live]))}:null;
    const result=PCGraduate[m.kind]({...m,boss:+m.arg,box689,blocMemo752},tables);
    let summary689;
    if(preview&&m.kind==='bloc'&&(result.now||result.reused752)){
      const sh=PCC.shinyCtx(snap);
      summary689=blocSummary581({mons:snap.mons,bid:+m.arg,taste:m.taste,owner:PCP.ugOwner(snap),box689,refs846:PCB.references846(tables.endgame565,+m.arg),
        today:m.day,attempt:1,tastes:['atk','def','spa','spd','spe','all'].map(k=>[k])},x=>sh.bonus(x)||0,null,m.advice689);
    }
    postMessage({t:'done',res:result,summary689,rank752:blocMemo752?.key});return;
  }
  if(m.kind==='prep304'){
    await ensure(m.base);
    importScripts((self.__PCP_BASE||'')+'core.js');
    const more=await Promise.all(['live','boss','taste'].map(k=>fetch(m.base+k+'.json').then(r=>r.json())));
    const C=PCC,id=+m.bid,arc=id===493;
    if(arc?C.arcRaid873(snap).issue:!PCP.megaIds417.includes(id))throw Error('unknown raid');
    C.setData({live:more[0],boss:more[1],taste:more[2]});C.setTiers(snap);
    const sh=C.shinyCtx(snap),ids=C.raidIds417(snap,id),day=PCP.ugDate();
    const legal=t=>t?.length===6&&new Set(t.map(x=>String(x.u))).size===6&&C.teamLegal(t,C.BOSSRULE.mega)?t:[];
    const pool=C.bossRoster670(snap,id).pool,team=legal(C.zoneTeam164(snap,ids,id,1));
    const rules=arc?null:C.candyRules(snap);
    const review=overview=>{
      const rows=[];
      if(pool.length>=6||arc&&team.length===6)for(const r of C.trials304(id,snap,sh,team,pool,rules,overview))if(r)rows.push(r.useAlt&&(!arc||r.current)?{...r,before:team}:r);
      if(team.some(m=>m.borrowed)&&day!==PCP.ugDate())throw Error('expired-day');
      return rows;
    };
    // Finish the six actual teams first. The second pass reuses the same
    // worker's exact results. Never persist the in-progress presentation.
    if(arc){postMessage({rows:review(true),rules});return}
    if(m.overview){
      const rows=review(true);
      if(!rows.length){postMessage({rows,rules});return}
      postMessage({t:'progress',rows});
    }
    postMessage({rows:review(false),rules});return;
  }
  const kind=m.invest&&m.kind==='under'?'under':m.kind==='bloc'?'bloc':m.kind==='tower'?'tower':'candy';
  const arg=kind==='bloc'?String(+m.arg||''):kind==='tower'?String(m.arg||''):String(m.arg||'');
  if(kind==='candy'&&(!arg||!PCF.TYPES.includes(arg)))throw new Error('noarg');
  if(kind==='bloc'&&!arg)throw new Error('noarg');
  if(m.invest){
    importScripts((self.__PCP_BASE||'')+'training140.js');
    if(kind==='tower')importScripts(...['tower-engine.js','tower.js'].map(file=>(self.__PCP_BASE||'')+file));
    if(kind!=='tower'){
      self.window=self;
      importScripts((self.__PCP_BASE||'')+'giant.js');
      const extra=async key=>fetch(m.base+key+'.json').then(r=>r.json());
      if(kind==='under'){
        if(!self.PCP)importScripts((self.__PCP_BASE||'')+'core.js');
        const [ug,live]=await Promise.all([extra('ug'),extra('live')]);PCC.setData({ug,live});
      }
      if(kind==='candy')PCC.setData({live:await extra('live')});
      if(kind!=='bloc')m.stones=(await extra('mega')).stones;
    }
    await ensure(m.base);
    const res=PCInvest.calculate(m,deadline,(completed,combined=false)=>postMessage({t:'progress',completed,combined}));
    postMessage({t:'done',res});return;
  }
  if(kind==='tower'){
    if(typeof PCT==='undefined')importScripts(...['tower-engine.js','tower.js'].map(file=>(self.__PCP_BASE||'')+file));
    postMessage({t:'progress',label:'计算中：对战塔层数复算'});
    const week=/^\d{4}-\d{2}-\d{2}$/.test(arg)?arg:PCT.weekKey(snap.lastTick||Date.now());
    const pace=+m.pace||PCT.RULES.SPEED_PACE;
    if(m.nightTower689){
      towerSteps689=PCT.planSteps689(snap,week,pace,11,null,m.deadline);
      advanceTower689();return;
    }
    if(m.compare184){
      if(m.live&&!m.pairedOnly706){
        const lineup721=PCT.lineup721(snap,m.live.run,week);
        if(lineup721)postMessage({t:'progress',lineup721});
      }
      postMessage({t:'done',res:PCT.compare184(snap,week,m.live,deadline,completed=>postMessage({t:"progress",completed}),m.target635,m.pairedOnly706===true)});return;
    }
    const res=m.training?PCT.plan(snap,week,pace,m.samples,completed=>postMessage({t:'progress',completed}),deadline):PCT.plan(snap,week,pace,11,null,deadline);
    postMessage({t:'done',res});return;
  }
  await ensure(m.base);
  const SH=PCC.shinyCtx(snap),shb=x=>SH.bonus(x)||0,t0=Date.now();let res;
  const taste=['atk','def','spa','spd','spe','all'].includes(m.taste)?m.taste:'atk';
  const today=PCF.today(),attempt=snap.bloc?.played===today?Math.min(2,(snap.bloc.runs??1)+1):1;
  const roster=kind==='candy'?PCF.candyPool494(snap,m.held):snap.mons;
  const box=kind==='bloc'&&PCB.pool?PCB.pool(roster):roster.filter(PCF.available141);
  // 0.4.22-acc2：maxDex 提到外层——原来声明在 candy 分支块里，下面「完整队伍对比」也要用，有宝可梦不在箱子里时会 ReferenceError 导致整份结果失败
  const maxDex=kind==='candy'?((PCF.maxDexFromSnap&&PCF.maxDexFromSnap(snap))||721):721;
  if(kind==='candy'){postMessage({t:'progress',label:'\u8ba1\u7b97\u4e2d\uff1a\u63a8\u8350\u961f\u4f0d'});const r=PCF.best(box,arg,shb,{maxDex,deadline,today:PCF.today(),last:snap.candy?.last,owner:snap.seed&&[snap.seed.id,snap.seed.since]});if(!r)throw new Error('nores');const cal=PCF.CAL||1,predF=Math.round(r.avg*cal);const rew=PCF.predictRewardsAvg&&Array.isArray(r.floors)&&r.floors.length?PCF.predictRewardsAvg(r.floors.map(x=>x*cal)):(PCF.predictRewards?PCF.predictRewards(predF):null);let time=null;try{if(PCF.estimateTime){const last=snap.candy&&snap.candy.last,spd=(snap.training&&+snap.training.speed)||1;const byU=new Map(snap.mons.map(x=>[String(x.u),x]));const lt=last&&Array.isArray(last.team)?last.team.map(u=>byU.get(String(u))).filter(Boolean):[];const pace=last&&PCF.paceFromLast?PCF.paceFromLast(last,lt.map(x=>PCF._ally(x,shb)),{maxDex}):null;const recU=r.team.map(u=>byU.get(String(u))).filter(Boolean).map(x=>PCF._ally(x,shb));time=PCF.estimateTime(recU,PCF.today(),arg,predF,{maxDex,pace,speed:spd});if(time&&pace)time.last={floor:pace.floor,ms:pace.ms,gameMin:pace.ms/60000,min:pace.ms/(time.speedPace||1)/60000,day:pace.day,type:pace.type}}}catch(_){time=null}const taste=PCF.tasteGain?PCF.tasteGain(r.team.map(u=>box.find(m=>String(m.u)===String(u))).filter(Boolean),arg,shb,{maxDex,deadline,today:PCF.today()}):null;res={kind,type:arg,top314:r.top.map(x=>x.u),specialists678:r.specialists678,wall679:r.wall679,team:r.team,avg:r.avg,lo:r.lo,hi:r.hi,cal:PCF.CAL,edge:r.edge,payout:r.payout,gaps:r.gaps,wave:r.wave,orders:r.orders,coverage:r.coverage,poolSize:r.poolSize,maxDex,rewards:rew,taste,time,floors:r.floors}}
  else{const r=PCB.best(+arg,taste,box,shb,{days:4,cand:14,deadline,today,attempt,refs846:m.refs846,owner:snap.seed&&[snap.seed.id,snap.seed.since]});if(!r)throw new Error('nores');res={kind,bid:+arg,taste,attempt,team:r.team.map(x=>x.u),step:PCB.stepName(r.res.medStep,taste),dmg:r.res.dmg,got:r.res.got,rb:r.res.rb,dur:r.res.dur,tastes:{}};
    /* 0.4.23 方块线：每种当天口味各算一遍（口味会改首领能力、速度和档位表，全口味日档位完全不同），悬浮条按今天页面上认出的口味挑 */
    for(const k of [taste]){const s=r.res;if(s)res.tastes[k]={step:PCB.stepName(s.medStep,k),got:s.got,rb:s.rb,dur:s.dur,dmg:s.dmg}}}
  const all=PCF.returning453(roster,box);
  if(all){if(kind==='candy')postMessage({t:'progress',label:'\u8ba1\u7b97\u4e2d\uff1a\u5b8c\u6574\u961f\u4f0d\u5bf9\u6bd4'});if(kind==='candy'){const ideal=PCF.best(all,arg,shb,{maxDex,deadline,today:PCF.today(),last:snap.candy?.last,owner:snap.seed&&[snap.seed.id,snap.seed.since]});if(ideal&&ideal.payout.mean>res.payout.mean&&ideal.team.some(u=>!box.some(mon=>String(mon.u)===String(u))))res.full={team:ideal.team,avg:ideal.avg}}else{const ideal=PCB.best(+arg,taste,all,shb,{days:4,cand:14,deadline,today,attempt,refs846:m.refs846,owner:snap.seed&&[snap.seed.id,snap.seed.since]});if(ideal&&ideal.team.some(u=>!box.some(mon=>String(mon.u)===String(u))))res.full={team:ideal.team.map(x=>x.u),step:PCB.stepName(ideal.res.medStep,taste)}}}
  res.ms=Date.now()-t0;res.at=Date.now();postMessage({t:'done',res});
}catch(err){postMessage({t:'fail',err:String(err&&err.message||err)})}};
