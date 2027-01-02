'use strict';
// Poke'Catch Planner 5.7.0 (VX584) — Interactive Boss Team & Friend-Loan Win-Rate Calculator
// Reuses the official single-source battle simulator (C.bossWin / engBossWin) with zero save mutation.
(function(G){
  // VX590: route a swallowed error into diag569's zero-PII telemetry (best-effort).
  function swallow584(tag,err){try{globalThis.PCPD?.swallow?.(tag,err)}catch{return}}
  const FRIENDS_BONUS=[0,3,6,10,15];
  const TASTES=[
    ['','原口味'],['sweet','甜 · 速度','spe'],['sour','酸 · 防御','def'],
    ['bitter','苦 · 特防','spd'],['spicy','辣 · 物攻','atk'],['dry','涩 · 特攻','spa']
  ];
  // Always start from the original taste. A second selection replaces the
  // preview rather than spending the previous hypothetical candies as well.
  function previewTaste(slot,key,C){
    const row=TASTES.find(t=>t[0]===key),stat=row?.[2];
    const orig=slot.origTaste||slot.taste;
    if(!stat||orig?.h===stat)return null;
    let taste=orig&&typeof orig==='object'?orig:{};
    const unknown=!taste.h;
    if(unknown)taste={...taste,h:'__none__'};
    let n=0;
    while(n<80&&(taste.up?.[stat]||0)<25-1e-6){
      const next=C.feedTaste403(taste,stat);
      if(!next.t)break;
      taste=next.t;n++;
    }
    if(!(taste.up?.[stat]>=25-1e-6))return null;
    return {key,taste,n,unknown,label:row[1]};
  }
  const MODE_LABELS={
    normal:'普通捕获',
    elite1:'精英 I',
    elite2:'精英 II',
    elite3:'精英 III',
    elite4:'精英 IV',
    elite5:'精英 V',
    chroma:'精英✦ / 异色捕获',
    chapter:'章节超级团体战',
    daily:'每日闪光团体战'
  };
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(+v)?+v:lo));

  function wilson95(wins,n){
    if(!n||n<=0)return [0,0];
    const z=1.96,p=wins/n,z2=z*z,den=1+z2/n;
    const mid=(p+z2/(2*n))/den;
    const rad=(z*Math.sqrt((p*(1-p)+z2/(4*n))/n))/den;
    return [Math.max(0,mid-rad),Math.min(1,mid+rad)];
  }

  function bossModesOf(entry,D,C){
    if(!entry)return ['normal'];
    if(entry.cat==='每日闪光团体战')return ['daily'];
    if(entry.cat==='章节超级团体战')return ['chapter'];
    if(entry.cat==='传说超级团体战'||entry.bid===493)return ['normal','elite1','elite2','elite3','elite4','elite5','chroma'];
    if(entry.cat==='传说首领'){
      const z=D?.boss?.z?.[entry.bid];
      if(C?.isDrive93?.(entry.bid))return ['normal','chroma'];
      return ['normal','elite1','elite2','elite3','elite4','elite5','chroma'];
    }
    return ['normal'];
  }

  function defaultModeOf(entry,snap,C){
    if(!entry)return 'normal';
    if(entry.cat==='每日闪光团体战')return 'daily';
    if(entry.cat==='章节超级团体战')return 'chapter';
    if(!snap||!C)return 'normal';
    try{
      // A preview can temporarily override the global battle tier. Prefer the
      // actual capture record, including the separate first Mega encounter.
      const stage=entry.bid===493?C.arcRaid873(snap).stage:C.bossStage?.('boss|'+entry.bid+'|6|e',snap)?.split(':')[1];
      if(stage==='initial'||stage==='normal')return 'normal';
      if(stage==='capture'||stage==='done')return 'chroma';
      if(/^[1-5]$/.test(stage))return 'elite'+stage;
      const prev=C.tierScaleOf?.(entry.bid);
      if(prev){
        const tier=prev[3]||0,chroma=!!prev[4];
        if(chroma)return 'chroma';
        if(tier>=1&&tier<=5)return 'elite'+tier;
      }
    }catch(_){swallow584('boss.mode',_)}
    return 'normal';
  }

  function listBosses(D,C,snap,nm){
    if(snap)C?.ensureTiers?.(snap);
    const G0=D?.guides||{},out=[],seen=new Set();
    const label=id=>typeof nm==='function'?nm(id):String(id);
    const add=row=>{
      if(!row||!row.bid||seen.has(row.bid))return;
      if(C?.canBossModel&&!C.canBossModel(row.bid))return;
      seen.add(row.bid);
      row.modes=bossModesOf(row,D,C);
      row.defaultMode=defaultModeOf(row,snap,C);
      out.push(row);
    };
    for(const b of G0.megaRaids||[])add({bid:+b.foe,title:b.zh||label(+b.foe),cat:'传说超级团体战',size:6,ruleKind:'mega'});
    if(snap?.client640)add({bid:493,title:label(493),cat:'阿尔宙斯团战',size:6,ruleKind:'legend'});
    for(const r of D?.live?.raids||[]){
      const bid=+r.mega;if(!bid)continue;
      const st=(D?.mega?.stones||[]).find(x=>x.k===r.key);
      add({bid,title:(st&&st.megaZh)||label(bid),cat:'章节超级团体战',size:6,ruleKind:'plain',raidKey:r.key});
    }
    for(const id of Object.keys(G0.legends||{}))if(+id!==493)add({bid:+id,title:label(+id),cat:'传说首领',size:6,ruleKind:'legend'});
    // Add today's active daily shiny raid boss if present in program8
    try{
      const dailyRows=G.PCMega417?.daily?.(snap,snap?.program8,D)?.rows||[];
      for(const r of dailyRows){
        if(r?.id&&!seen.has(+r.id))add({bid:+r.id,title:label(+r.id)+'（每日闪光）',cat:'每日闪光团体战',size:6,ruleKind:'daily'});
      }
    }catch(_){swallow584('boss.daily',_)}
    return out;
  }

  function ruleOf(entry,mode,C){
    if(!C?.BOSSRULE)return {};
    if(mode==='daily'||entry?.ruleKind==='daily')return C.BOSSRULE.daily||C.BOSSRULE.plain||{};
    if(entry?.ruleKind==='mega')return C.BOSSRULE.mega||C.BOSSRULE.plain||{};
    if(entry?.ruleKind==='legend'){
      const elite=mode!=='normal';
      return (elite?C.BOSSRULE.elite:C.BOSSRULE.legend)||C.BOSSRULE.plain||{};
    }
    return C.BOSSRULE.plain||{};
  }

  // Only the daily raid turns friendship into a combat multiplier.
  // Array.map may supply its source array as a third argument.
  function toSimMember(slot,idx,daily=false){
    if(!slot||!slot.species)return null;
    const i=+slot.species;
    if(!Number.isInteger(i)||i<=0)return null;
    const l=Math.round(clamp(slot.level??100,1,100));
    const r=Math.round(clamp(slot.rank??0,0,5));
    const s=slot.shiny?1:0;
    const rawTaste=slot.preview?.taste||slot.taste||slot.origTaste;
    const taste=rawTaste&&typeof rawTaste==='object'?rawTaste:null;
    const b=Array.isArray(slot.b)&&slot.b.length?slot.b.slice():undefined;
    if(slot.borrowed){
      const tier=Math.round(clamp(slot.tier??0,0,4));
      const bonus=Number.isFinite(+slot.bonus)?clamp(+slot.bonus,0,15):FRIENDS_BONUS[tier];
      const sb=s?Math.round(clamp(slot.sb??10,0,20)):0;
      const m={u:slot.uid||('bc584-loan-'+idx+'-'+i),i,l,r,s,borrowed:true,statMult:daily===true?1+bonus/100:1};
      if(s)m.sb=sb;
      if(taste)m.taste=taste;
      if(b)m.b=b;
      return m;
    }
    const m={u:slot.uid||('bc584-own-'+idx+'-'+i),i,l,r,s};
    if(taste)m.taste=taste;
    if(b)m.b=b;
    return m;
  }

  function checkLegal(simTeam,entry,mode,C,D){
    const issues=[];
    if(!simTeam.length)return ['请至少放入 1 只宝可梦'];
    const isDaily=mode==='daily'||entry?.cat==='每日闪光团体战';
    const loans=simTeam.filter(m=>m.borrowed);
    const maxLoans=isDaily?4:1;
    if(loans.length>maxLoans)issues.push(isDaily?'每日闪光团战最多 4 只好友借宠（当前 '+loans.length+' 只）':'常规首领/团战最多借 1 只好友宠（当前 '+loans.length+' 只，仍可试算参考）');
    for(const m of loans){
      if(D?.species?.sp?.[m.i]?.L||C?.isLegend?.(m.i))issues.push('借宠不能为传说/幻之宝可梦（仍按输入试算参考）');
    }
    const rule=ruleOf(entry,mode,C);
    if(C?.teamLegal&&!C.teamLegal(simTeam,rule)){
      let megas=0,legs=0;
      const keys=new Set(),dups=new Set();
      let apartHit=false;
      for(let a=0;a<simTeam.length;a++){
        const m=simTeam[a];
        if(C.isMegaForm?.(m.i))megas++;
        if(C.isLegend?.(m.i))legs++;
        const k=C.teamKey?C.teamKey(m.i,m.s,rule):String(m.i);
        if(k!=='mega'){
          if(keys.has(k))dups.add(D?.species?.sp?.[m.i]?.n||('#'+m.i));
          keys.add(k);
        }
        for(let b=a+1;b<simTeam.length;b++){
          if(C.apart?.(m.i,simTeam[b].i))apartHit=true;
        }
      }
      if(megas>(rule.maxMega??1))issues.push('队伍中有 '+megas+' 只超级进化形态（规则上限 '+(rule.maxMega??1)+' 只）');
      if(rule.maxLeg!=null&&legs>rule.maxLeg)issues.push('队伍中有 '+legs+' 只传说宝可梦（该模式上限 '+rule.maxLeg+' 只）');
      if(dups.size)issues.push('队伍中有重复宝可梦：'+[...dups].join('、')+'（官方规则不可同队重复）');
      if(apartHit)issues.push('队伍中包含不可同队出战的互斥形态（如超级进化与其原形态）');
      if(!megas&&!dups.size&&!apartHit&&!(rule.maxLeg!=null&&legs>rule.maxLeg)){
        issues.push('阵容与该模式官方编队规则有出入（请调整重复或超限槽位）');
      }
    }
    if(simTeam.length<6)issues.push('当前仅上阵 '+simTeam.length+'/6 只');
    return issues;
  }

  function modeToTierChroma(mode,bid){
    // Adventure.startZone(id, 7) is the first Mega capture at elite I stats.
    if(mode==='normal'&&G.PCP?.megaIds417?.includes(+bid))return [1,false];
    if(mode==='chroma')return [5,true];
    const m=/^elite([1-5])$/.exec(mode||'');
    if(m)return [+m[1],false];
    return [0,false];
  }

  function worldIssue736(C,bid,tier,team,snap){
    if(+bid!==493)return '';
    if(!snap?.client640||!C.worldIssue736)return '请先同步新版游戏，再试算阿尔宙斯。';
    return C.worldIssue736(+bid,0,team,snap.world736)||(tier?C.arcRaid873(snap).issue:'');
  }
  function worldNote736(w){
    const names=G.PCPCombatCore569?.TYPE_ZH||G.PCP?.TYPE_ZH||{};
    const order=w?.live||w?.types;
    if(!order?.length)return '';
    const types=order.map(t=>names[t]||t);
    return w.live?'本场顺序为'+types.join(' → ')+'，从开场试算。':'本期属性为'+types.join('、')+'，出场顺序随机。';
  }

  function sampleCount(samples,min=64){
    const n=Math.max(min,Math.round(+samples||2000));
    return n>2000?4000:n;
  }
  function runBattle(C,bid,team,sh,n,opt){
    const r=C.bossTrials661(+bid,team,sh,n,opt);
    if(!r)return null;
    const {wins,meanTurns,aura,hp}=r.trial;
    return {...r,wins,samples:n,meanTurns:meanTurns||0,aura:aura??1,hp:hp??0};
  }
  // Only retain complete numerical trials from this panel. Selection, legality,
  // live friend validation, slot warnings and the current event are always read.
  const trialMemo739=new Map();
  let trialData739,trialEngine739;
  function conditions739(C,bid,mode,snap,sh,team){
    const [tier]=modeToTierChroma(mode,bid);
    const night=!!(C.bossUsesClockNight559?.(bid,tier)&&sh.night);
    const faces=team.some(m=>!m.borrowed&&G.PCP.isGod736?.(m.i))?C.bossFaces739(sh):null;
    return [C.bossModel677(snap),C.compat,C.bossStage('boss|'+bid+'|6|e',snap),C.battleStamp736(snap,bid),
      sh.weather?.[bid],night,faces,team.map(m=>m.s?sh.bonus(m):0),+bid===493&&C.arcRaid873(snap).issue];
  }
  function simulateTeam({bid,mode='normal',entry=null,slots=[],snap=null,C,D,sh,samples=2000,trialSeed=null,panel739=false}={}){
    if(!C||!bid)return {ok:false,err:'缺少战斗引擎或首领目标'};
    const isDaily=mode==='daily'||entry?.cat==='每日闪光团体战';
    const simTeam=[];
    const slotIndices=[];
    for(let k=0;k<slots.length;k++){
      const m=toSimMember(slots[k],k,isDaily);
      if(m){simTeam.push(m);slotIndices.push(k)}
    }
    const [tier,chroma]=modeToTierChroma(mode,bid);
    if(snap)C.ensureTiers?.(snap);
    const issue=worldIssue736(C,bid,tier,simTeam,snap);
    if(issue)return {ok:false,err:issue,issues:[issue]};
    if(!simTeam.length)return {ok:false,err:'请至少放入 1 只宝可梦',issues:['请至少放入 1 只宝可梦']};
    const issues=checkLegal(simTeam,entry,mode,C,D);
    const n=sampleCount(samples);
    const shObj=sh||(snap&&C.shinyCtx?C.shinyCtx(snap):{bonus:()=>0});
    const t0=performance.now();
    let res=null,opt=isDaily?{daily472:true}:{};
    if(trialSeed!=null)opt={...opt,trialSeed};
    let key;
    if(panel739&&!issues.length&&G.PCP?.ugOwner?.(snap)&&typeof structuredClone==='function'){
      if(trialData739!==D||trialEngine739!==C.bossTrials661){
        trialMemo739.clear();trialData739=D;trialEngine739=C.bossTrials661;
      }
      key=JSON.stringify([G.PCP.ugOwner(snap),G.PCP.ugDate(),bid,mode,n,opt,conditions739(C,bid,mode,snap,shObj,simTeam),
        simTeam.map(m=>C.bossMember739(m,shObj))]);
      if(trialMemo739.has(key))res=structuredClone(trialMemo739.get(key));
    }
    if(!res)try{
      if(!isDaily&&mode!=='chapter'&&typeof C.setBattleMode==='function'){
        if(!snap)C.setTiers?.(null);
        C.setBattleMode(+bid,tier,chroma);
      }
      res=runBattle(C,bid,simTeam,shObj,n,opt);
      if(!res)return {ok:false,err:issues[0]||'这次模拟没跑完，请检查队伍或重新计算',issues};
      if(key&&res.trial?.n===n&&!res.cut&&!res.invalid){
        if(trialMemo739.size>=24)trialMemo739.delete(trialMemo739.keys().next().value);
        trialMemo739.set(key,structuredClone(res));
      }
    }finally{
      try{if(snap&&C.ensureTiers)C.ensureTiers(snap);else C.setTiers?.(snap||null)}catch(_){swallow584('boss.tiers',_)}
    }
    const ms=performance.now()-t0;
    const ci=wilson95(res.wins,res.samples);
    const note=+bid===493&&tier?worldNote736(snap.world736):'';
    return {ok:true,...res,ci,ms,issues,...(note?{note}:{}),teamSize:simTeam.length,loanCount:simTeam.filter(m=>m.borrowed).length,slotIndices};
  }

  // Win rate always comes first. At both stages,
  // tie-break complete all-win estimates by actual steps, not excess damage.
  function rankBattles(a,b){
    if(a.win!==b.win)return b.win-a.win;
    if(a.win===1){
      const ta=G.PCC.bossTime514(a),tb=G.PCC.bossTime514(b);
      if(ta!==tb)return ta==null?1:tb==null?-1:ta-tb;
    }
    return Number(!!b.offer?.priority)-Number(!!a.offer?.priority)||b.dealt-a.dealt;
  }
  function rankLoans(options){
    const job=loanSteps(options);
    let step=job.next();
    while(!step.done)step=job.next();
    return step.value;
  }
  function* loanSteps({bid,mode='normal',entry=null,slots=[],loanSlotIdx=5,offers=[],snap=null,C,D,sh,samples=1000,topK=5}={}){
    if(!C||!bid||!Array.isArray(offers)||!offers.length)return {ok:true,base:null,ranked:[],stats:{raw:0,unique:0,screened:0,verified:0,ms:0}};
    const t0=performance.now();
    const shObj=sh||(snap&&C.shinyCtx?C.shinyCtx(snap):{bonus:()=>0});
    const isDaily=mode==='daily'||entry?.cat==='每日闪光团体战';
    const [tier,chroma]=modeToTierChroma(mode,bid);
    const rule=ruleOf(entry,mode,C);
    const fullN=sampleCount(samples,400);
    const screenN=128;

    // Build base own team (excluding target loanSlotIdx)
    const baseSlots=slots.slice(0,6);
    while(baseSlots.length<6)baseSlots.push(null);
    const targetIdx=Math.max(0,Math.min(5,loanSlotIdx));
    const inOrder=baseSlots.map((slot,k)=>toSimMember(slot,k,isDaily));
    const curTeam=inOrder.filter(Boolean);
    if(snap)C.ensureTiers?.(snap);
    const issue=worldIssue736(C,bid,tier,curTeam,snap);
    if(issue)return {ok:false,err:issue,base:null,ranked:[],stats:{raw:offers.length,unique:0,screened:0,verified:0,ms:performance.now()-t0}};
    const fixed=inOrder.filter((m,k)=>m&&k!==targetIdx);
    const blocked=fixed.filter(m=>m.borrowed).length>=(isDaily?4:1)||
      fixed.some(m=>m.borrowed&&(D?.species?.sp?.[m.i]?.L||C.isLegend?.(m.i)));
    if(blocked)return {ok:false,base:null,ranked:[],err:'请先检查其他位置的借宠数量和种类',stats:{raw:offers.length,unique:0,screened:0,verified:0,ms:0}};

    const otherKeys=new Set(fixed.filter(m=>m.borrowed).map(m=>m.u));
    // Deduplicate identical combat profiles across all friends
    const uniqueOffers=[];
    const seen=new Set();
    for(let idx=0;idx<offers.length;idx++){
      const o=offers[idx];
      if(!o||!Number.isInteger(+o.i)||+o.i<=0||otherKeys.has(o.key))continue;
      if(D?.species?.sp?.[+o.i]?.L||C.isLegend?.(+o.i)||+bid===493&&G.PCP?.isGod736?.(o.i))continue;
      if(D?.bloc?.sp&&!D.bloc.sp[+o.i])continue;
      const lv=Math.round(clamp(o.l??o.level??100,1,100));
      const rk=Math.round(clamp(o.r??o.rank??0,0,5));
      const sy=o.s||o.shiny?1:0;
      const sb=sy?Math.round(clamp(o.sb??10,0,20)):0;
      const tr=Math.round(clamp(o.tier??0,0,4));
      const bonus=Number.isFinite(+o.bonus)?clamp(+o.bonus,0,15):FRIENDS_BONUS[tr];
      const taste=o.taste&&typeof o.taste==='object'?o.taste:null;
      const b=Array.isArray(o.b)?o.b:[];
      const sig=JSON.stringify([+o.i,lv,rk,sy,sb,isDaily?bonus:0,taste?.h,taste?.up,b]);
      if(seen.has(sig))continue;
      seen.add(sig);
      const offer={...o,i:+o.i,l:lv,r:rk,s:sy,sb,tier:tr,bonus,taste,b};
      const trialTeam=inOrder.slice();
      trialTeam[targetIdx]=toSimMember(makeLoanSlot(offer),targetIdx,isDaily);
      const team=trialTeam.filter(Boolean);
      if(C.teamLegal&&!C.teamLegal(team,rule))continue;
      uniqueOffers.push({offer,team});
    }

    if(!uniqueOffers.length&&offers.length){
      const duplicate=offers.some(o=>o&&fixed.some(m=>m.i===+o.i&&!!m.s===!!o.s));
      const err=duplicate?'借宠和队里已有的同种同色宝可梦重复。请换掉重复的队员，或改选其他好友。':
        '借宠不符合这场战斗的组队条件，请检查传说、超级进化和其他借宠。';
      return {ok:true,base:null,ranked:[],err,stats:{raw:offers.length,unique:0,screened:0,verified:0,ms:performance.now()-t0}};
    }
    let baseRes=null;
    const screened=[],ranked=[];
    const opt=isDaily?{daily472:true}:null;
    // Return control after each candidate. Never leave the shared battle
    // mode on a hypothetical tier while another panel can run.
    const battle=(team,n,opts)=>{
      try{
        if(snap)C.ensureTiers?.(snap);
        if(!isDaily&&mode!=='chapter'&&typeof C.setBattleMode==='function'){
          if(!snap)C.setTiers?.(null);
          C.setBattleMode(+bid,tier,chroma);
        }
        return runBattle(C,bid,team,shObj,n,opts);
      }finally{
        try{if(snap&&C.ensureTiers)C.ensureTiers(snap);else C.setTiers?.(snap||null)}catch(_){swallow584('boss.tiers',_)}
      }
    };
    if(curTeam.length){
      baseRes=battle(curTeam,fullN,opt);
      yield;
    }
    for(const {offer,team} of uniqueOffers){
      const r=battle(team,screenN,{...opt,trialSeed:584101});
      if(r)screened.push({...r,offer,team});
      yield;
    }
    screened.sort(rankBattles);
    const finalists=screened.slice(0,Math.max(topK+3,8));
    const favorite=screened.find(row=>row.offer.priority);
    if(favorite&&!finalists.includes(favorite))finalists.push(favorite);
    const checkPace=C.bossPerfect514(baseRes,4000);
    for(const {offer,team} of finalists){
      const r=battle(team,fullN,opt);
      if(r)ranked.push({...r,offer,deltaWin:baseRes?r.win-baseRes.win:0,confirmed:checkPace&&C.bossUpgrade514(r,baseRes)});
      yield;
    }
    ranked.sort((a,b)=>Number(b.confirmed)-Number(a.confirmed)||rankBattles(a,b));
    return {
      ok:true,
      base:baseRes,
      ranked:ranked.slice(0,topK),
      stats:{raw:offers.length,unique:uniqueOffers.length,screened:screened.length,verified:ranked.length,ms:performance.now()-t0}
    };
  }

  // Extract known borrowed mons from current snapshot (offline fallback when live friends list unavailable)
  function snapshotLoanCards(snap){
    const out=[],seen=new Set();
    const copies=snap?.ugLend440?.copies;
    if(copies&&typeof copies==='object'){
      for(const [k,c] of Object.entries(copies)){
        if(!c||!Number.isInteger(+c.i)||!/^[\w-]+$/.test(k))continue;
        const key='snap:'+k;
        if(seen.has(key))continue;seen.add(key);
        const tier=Math.round(clamp(c.tier??0,0,4));
        const bonus=Number.isFinite(+c.bonus)?clamp(+c.bonus,0,15):FRIENDS_BONUS[tier];
        out.push({key,i:+c.i,l:Math.round(clamp(c.l??100,1,100)),r:Math.round(clamp(c.r??0,0,5)),s:c.s?1:0,sb:c.sb??10,tier,bonus,...(c.taste?{taste:c.taste}:{}),source:'历史记录'});
      }
    }
    return out;
  }

  // Interactive Planner Page Controller
  const state={
    owner:'',
    bid:0,
    mode:'normal',
    samples:2000,
    bossQuery:'',
    slots:[null,null,null,null,null,null],
    baseline:null,baselineSlots:null,
    lastResult:null,
    loanRank:null,
    friends:[],refreshAt:null,onlyFriends:false,visibleOnly:false,
    friendsStatus:'idle', // idle | loading | ready | offline
    slotQuery:['','','','','',''],
    slotPoolMode:['own','own','own','own','own','own'] // 'own' | 'all'
  };

  function makeOwnSlot(m){
    if(!m)return null;
    const taste=m.taste||null;
    return {
      uid:String(m.u),species:+m.i,level:+m.l||1,rank:+m.r||0,shiny:!!m.s,
      taste:taste||'',origTaste:taste||'',b:Array.isArray(m.b)?m.b.slice():[],
      borrowed:false,tier:0,bonus:0,sb:10,
      orig:{species:+m.i,level:+m.l||1,rank:+m.r||0,shiny:!!m.s,taste:taste||''}
    };
  }

  function savedLoanKey662(uid,ctx){
    const id=String(uid);
    if(id.startsWith('f:'))return 'live:'+ctx.PCP.inputHash(id);
    return id.replace(/^lend440-/,'live:');
  }
  function makeLoanSlot(card){
    if(!card)return null;
    const tier=Math.round(clamp(card.tier??0,0,4));
    const bonus=Number.isFinite(+card.bonus)?clamp(+card.bonus,0,15):FRIENDS_BONUS[tier];
    return {
      uid:card.key||('loan-'+card.i),species:+card.i,level:+card.l||100,rank:+card.r||0,shiny:!!card.s,
      taste:card.taste||'',origTaste:card.taste||'',b:Array.isArray(card.b)?card.b.slice():[],
      borrowed:true,tier,bonus,sb:card.s?Math.round(clamp(card.sb??10,0,20)):10,
      source:card.source||'好友借宠',group:card.group||'',
      orig:{species:+card.i,level:+card.l||100,rank:+card.r||0,shiny:!!card.s,taste:card.taste||'',tier,bonus,sb:card.sb??10}
    };
  }

  let historyMemo662=null;
  function getMergedLoans(snap){
    if(state.friendsStatus==='ready')return state.friends;
    if(state.friendsStatus!=='offline')return [];
    const copies=snap?.ugLend440?.copies;
    if(historyMemo662?.copies!==copies||!historyMemo662)
      historyMemo662={copies,cards:snapshotLoanCards(snap)};
    return historyMemo662.cards;
  }
  function friendNote662(snap){
    if(state.friendsStatus==='ready'){
      const n=state.friends.length;
      const status=state.onlyFriends
        ?'只看锁定好友，'+(n?'共 '+n+' 只':'当前没有可比较的借宠')
        :n?'游戏列表中有 '+n+' 只借宠'+(state.friends.some(c=>c.priority)?'，锁定好友排在前面':''):'游戏列表中没有可比较的借宠';
      const left=state.refreshAt==null?null:Math.max(0,Math.ceil((state.refreshAt-Date.now())/60000));
      const detail=state.visibleOnly?'只比较选队页显示的借宠，未显示的口味不计入。'+(state.friends.some(c=>c.unknownSb)?'未知异色加成暂按 10% 试算。':''):'';
      return status+'。'+detail+'游戏每 3 小时更新，'+(left===null?'下次时间未知。':left?'读取时还需约 '+left+' 分钟。':'请在游戏内查看是否已更新。');
    }
    if(state.friendsStatus==='loading'||state.friendsStatus==='idle')return '正在读取游戏里的好友列表…';
    const n=getMergedLoans(snap).length;
    return '请在游戏选队时打开借宠列表，保持打开，再点「重读游戏列表」。'+(n?'存档中的 '+n+' 条历史记录仅供试算。':'可以自选借宠试算。');
  }
  function slotWarning662(slot,loans){
    if(!slot?.borrowed)return '';
    if(String(slot.uid).startsWith('snap:'))return '历史记录，仅供试算';
    if(!String(slot.uid).startsWith('live:'))return slot.source==='已借入'?'原队借宠未核实，仅供试算':'';
    if(state.friendsStatus!=='ready')return '借宠待核实，仅供试算';
    const card=loans.find(o=>o.key===slot.uid);
    if(!card)return '借宠已不在当前列表，仅供试算';
    const old=slot.orig;
    if(+card.i!==old.species||+card.l!==old.level||+card.r!==old.rank||!!card.s!==old.shiny||
       card.bonus!==old.bonus||card.s&&(card.sb??10)!==old.sb||
       JSON.stringify(card.taste||'')!==JSON.stringify(old.taste||''))return '借宠资料已变，请重新选择';
    return '';
  }
  function resetOwner(){
    trialMemo739.clear();
    sizeMemo667=dailyMemo670=null;refreshOnOpen667=false;
    cancelFriendRead?.();
    invalidateRanking();
    if(debounceTimer)clearTimeout(debounceTimer);
    debounceTimer=0;
    historyMemo662=ownChoiceMemo617=spChoiceMemo617=null;
    Object.assign(state,{owner:'',bid:0,bossQuery:'',slots:Array(6).fill(null),baseline:null,
      baselineSlots:null,lastResult:null,friends:[],friendsStatus:'idle',refreshAt:null,onlyFriends:false,visibleOnly:false,
      slotQuery:Array(6).fill(''),slotPoolMode:Array(6).fill('own')});
  }

  function roster670(ctx){
    const {C,SNAP}=ctx;
    if(state.mode!=='daily')return C.bossRoster670(SNAP,state.bid);
    // Daily raids have a different picker. Never apply the zone exception there.
    if(dailyMemo670?.snap!==SNAP){
      const pool=C.raidPool417(SNAP);
      dailyMemo670={snap:SNAP,pool,byUid:new Map(pool.map(m=>[String(m.u),m]))};
    }
    return dailyMemo670;
  }
  let dailyMemo670=null;

  function regionHint670({SNAP,C,D}){
    const to=SNAP.league89?.link||SNAP.towerInput?.to;
    const name=to&&D.species?.regions?.[to]?.zh;
    if(!name||state.mode==='daily')return '';
    return C.bossRegion670(state.bid)===to?'这场只能选'+name+'的队员。':'这场不能选'+name+'的队员。';
  }
  function updateHint670(ctx,root){
    const progress=root?.querySelector?.('[data-bc878]');
    if(progress){
      progress.hidden=state.bid!==493||!ctx.SNAP?.client641;
      if(!progress.hidden)progress.querySelector('[data-arc878-status]').textContent=G.PCMega417?.arc878?.status(ctx.SNAP)||'';
    }
    const el=root?.querySelector('#bc670-region');
    if(!el)return;
    const hint=regionHint670(ctx);
    if(el.textContent!==hint)el.textContent=hint;
  }

  // Use the same trial evidence as the boss list for both squads.
  function cachedBossPlanReady584(plan){
    const ready=p=>p&&!p.stale&&!p.quick&&!p.partial&&!p.first&&!p.invalid&&!p.cut&&!p.err&&
      Array.isArray(p.team)&&p.team.length>0&&
      (!(p.trial||p.win===1)||G.PCC.bossTrial674(p));
    return !!(ready(plan)&&!plan.altQuick&&(!plan.anyBusy||ready(plan.alt)));
  }

  function fillRecommended(ctx,entry){
    const {SNAP,C,D,SH,bossPlanFor}=ctx;
    if(!entry||!SNAP)return;
    const [tier,chroma]=modeToTierChroma(state.mode,entry.bid);
    C.ensureTiers?.(SNAP);
    if(worldIssue736(C,entry.bid,tier,[],SNAP))return;
    // Mega jobs have no |e suffix. Only the current stage is cached.
    const elite=entry.ruleKind==='legend'&&state.mode!=='normal'?1:0;
    const rule=ruleOf(entry,state.mode,C);
    const matches=state.mode===entry.defaultMode||entry.ruleKind==='legend'&&state.mode==='normal'&&!C.isDrive93?.(entry.bid);
    const roster=roster670(ctx);
    let team=[];
    try{
      const cached=matches&&typeof bossPlanFor==='function'?bossPlanFor(entry.bid,6,rule,elite):null;
      const chosen=cachedBossPlanReady584(cached)
        ?(cached.anyBusy?cached.alt?.team:cached.team):null;
      if(chosen?.length){
        const resolved=chosen.map(m=>!m?.borrowed&&roster.byUid.get(String(m?.u??m)));
        if(resolved.every(m=>m&&D?.bloc?.sp?.[m.i])&&C.teamLegal(resolved,rule)&&
          !worldIssue736(C,entry.bid,tier,resolved,SNAP))team=resolved;
      }
    }catch(_){swallow584('boss.recommend',_)}
    if(!team.length&&C?.bossTeam){
      try{
        const pool=roster.pool.filter(m=>D?.bloc?.sp?.[m.i]&&(entry.bid!==493||!G.PCP.isGod736(m.i)));
        if(state.mode!=='daily'&&state.mode!=='chapter')C.setBattleMode?.(entry.bid,tier,chroma);
        const q=C.bossTeam(entry.bid,pool,SH,6,[],rule);
        if(q?.team?.length)team=q.team.map(x=>x.m||x).filter(Boolean);
      }catch(_){swallow584('boss.recommend',_)}
      finally{try{C.ensureTiers?.(SNAP)}catch(_){swallow584('boss.tiers',_)}}
    }
    state.slots=[0,1,2,3,4,5].map(i=>team[i]?makeOwnSlot(team[i]):null);
    state.loanRank=null;
  }

  function fillSavedZoneTeam(ctx,entry,explicit=false){
    const {SNAP,C}=ctx;
    if(!entry||!SNAP||entry.ruleKind==='daily')return false;
    const ids=explicit?SNAP.eventTeams?.[C.bossPresetKey646(entry.bid)]:C.savedBossIds670(SNAP,entry.bid);
    if(!Array.isArray(ids)||!ids.length)return false;
    const team=C.zoneTeam164(SNAP,ids,entry.bid,ruleOf(entry,state.mode,C).elite||0);
    if(!explicit&&entry.bid===493&&(team.length!==6||C.worldIssue736(493,0,team)||!C.teamLegal(team,ruleOf(entry,state.mode,C))))return false;
    if(!team.length)return false;
    state.slots=[0,1,2,3,4,5].map(i=>{
      const m=team[i];if(!m)return null;
      if(m.borrowed){
        const bonus=Math.round(((m.statMult||1)-1)*100);
        const tier=Math.max(0,FRIENDS_BONUS.indexOf(bonus));
        return makeLoanSlot({key:savedLoanKey662(m.u,ctx),i:m.i,l:m.l,r:m.r,s:m.s,sb:m.sb??10,tier,bonus,taste:m.taste,source:'已借入'});
      }
      return makeOwnSlot(m);
    });
    state.loanRank=null;
    return true;
  }

  let cancelFriendRead=null,friendSequence=0;
  function requestLiveFriends(ctx,root,force=false,after=null){
    if(state.friendsStatus==='loading')return;
    const owner=state.owner;
    const requestId=Date.now().toString(36)+'-'+(++friendSequence);
    const B=G.browser||G.chrome;
    invalidateRanking(root);
    const generation=rankGeneration,previous=state.friends;
    state.friends=[];state.friendsStatus='loading';state.refreshAt=null;state.onlyFriends=state.visibleOnly=false;
    const display=(slots=true)=>{
      if(root.isConnected===false)return;
      const status=root.querySelector('#bc584-fstatus');
      if(status)status.textContent=friendNote662(ctx.SNAP);
      for(const action of ['refresh-friends','rank-loans']){
        const button=root.querySelector('[data-bc584-act="'+action+'"]');
        if(button)button.disabled=state.friendsStatus==='loading';
      }
      if(slots)for(let i=0;i<6;i++)if(state.slots[i]?.borrowed)refreshSlot(ctx,root,i);
    };
    display(!after);
    let ended=false,onMsg=null;
    const unbind=()=>{if(onMsg){G.removeEventListener('message',onMsg);onMsg=null}};
    const cancel=()=>{
      ended=true;unbind();clearTimeout(timer);
      if(cancelFriendRead===cancel)cancelFriendRead=null;
    };
    const done=(reply,prefs)=>{
      if(ended)return;
      cancel();
      if(state.owner!==owner||(ctx.PCP?.ugOwner?.(ctx.SNAP)||'')!==owner)return;
      if(owner&&reply?.ok&&reply.owner===owner&&Array.isArray(reply.cards)){
        const groups=new Set(ctx.PCP.priorityGroups633(prefs));
        state.onlyFriends=!!groups.size&&prefs?.mode==='only';
        const first=[],rest=[];
        for(const c of reply.cards){
          if(!c||typeof c.key!=='string'||!Number.isInteger(c.i)||c.i<=0)continue;
          const priority=groups.has(c.group);
          if(!priority&&state.onlyFriends)continue;
          (priority?first:rest).push({...c,priority,source:priority?'锁定好友':'游戏列表'});
        }
        state.friends=first.concat(rest);
        state.visibleOnly=!!reply.visibleOnly;
        state.friendsStatus='ready';
        if(Number.isFinite(reply.nextIn)&&reply.nextIn>=0)state.refreshAt=Date.now()+reply.nextIn;
      }else state.friendsStatus='offline';
      const changed=!after||state.friendsStatus!=='ready'||JSON.stringify(previous)!==JSON.stringify(state.friends);
      display(changed);
      if(generation===rankGeneration&&root.isConnected!==false)after?.(changed);
    };
    const timer=setTimeout(()=>done(null),2400);
    cancelFriendRead=cancel;
    if(!owner){done(null);return}
    const finish=reply=>{
      if(ended)return;
      if(!reply?.ok||reply.owner!==owner||!Array.isArray(reply.cards)){done(null);return}
      if(!B?.storage?.local?.get){done(reply);return}
      try{
        Promise.resolve(B.storage.local.get('pcpPriorityFriends633')).then(
          data=>done(reply,data?.pcpPriorityFriends633),()=>done(null));
      }catch(err){swallow584('boss.friends.prefs',err);done(null)}
    };
    const fallback=()=>{
      if(ended)return;
      try{
        Promise.resolve(B?.runtime?.sendMessage?.({pcp:'readFriendsAnyTab584',owner})).then(finish,()=>finish(null));
      }catch(err){swallow584('boss.friends.bridge',err);finish(null)}
    };
    if(G.parent&&G.parent!==G&&G.PCP_TK){
      onMsg=e=>{
        const d=e.data;
        if(e.source!==G.parent||d?.pcp!=='friends584'||d.tk!==G.PCP_TK||d.requestId!==requestId||d.owner!==owner)return;
        unbind();
        if(d.ok&&Array.isArray(d.cards))finish(d);
        else fallback();
      };
      G.addEventListener('message',onMsg);
      try{G.parent.postMessage({pcp:'request-friends584',tk:G.PCP_TK,owner,requestId,force:!!force},'*')}
      catch(err){swallow584('boss.friends.post',err);unbind();fallback()}
    }else fallback();
  }

  function setBaseline(r){
    state.baseline=r?.ok?r:null;
    state.baselineSlots=r?.ok?state.slots.map(s=>s&&{...s}):null;
  }
  function openWith(ctx,bid,mode,team,{preview=false,samples}={}){
    const owner=ctx.PCP?.ugOwner?.(ctx.SNAP)||'';
    if(state.owner!==owner)resetOwner();
    const list=listBosses(ctx.D,ctx.C,ctx.SNAP,ctx.nm);
    const entry=list.find(x=>x.bid===+bid)||(+bid===493?null:list[0]);
    if(!entry)return;
    if(debounceTimer)clearTimeout(debounceTimer);
    invalidateRanking();
    state.owner=owner;
    refreshOnOpen667=false;
    state.bossQuery='';
    if(entry.bid===493){
      state.slotQuery.fill('');
      state.slotPoolMode.fill('own');
    }
    if([400,2000,4000].includes(samples))state.samples=samples;
    state.bid=entry.bid;
    state.mode=mode&&entry.modes.includes(mode)?mode:entry.defaultMode;
    state.loanRank=null;
    if(Array.isArray(team)&&team.length){
      const own=roster670(ctx).byUid;
      state.slots=[0,1,2,3,4,5].map(i=>{
        const m=team[i];if(!m)return null;
        if(m.borrowed){
          const bonus=Math.round(((m.statMult||1)-1)*100);
          return makeLoanSlot({key:savedLoanKey662(m.u,ctx),i:m.i,l:m.l,r:m.r,s:m.s,sb:m.sb??10,tier:Math.max(0,FRIENDS_BONUS.indexOf(bonus)),bonus,taste:m.taste,source:'已借入'});
        }
        const current=own.get(String(m.u??m));
        if(!current)return null;
        return makeOwnSlot(preview&&current.i===m.i?m:current);
      });
      if(!state.slots.some(Boolean))fillRecommended(ctx,entry);
    }else if(!fillSavedZoneTeam(ctx,entry)){
      fillRecommended(ctx,entry);
    }
    const r=simulateTeam({bid:entry.bid,mode:state.mode,entry,slots:state.slots,snap:ctx.SNAP,C:ctx.C,D:ctx.D,sh:ctx.SH,samples:state.samples,panel739:true});
    state.lastResult=r;
    setBaseline(r);
  }

  function panelConditions739(ctx,team){
    const {C,SNAP,SH}=ctx;
    return JSON.stringify(conditions739(C,state.bid,state.mode,SNAP,SH||C.shinyCtx(SNAP),team));
  }
  // The calculator keeps its DOM while the save updates. Replace the
  // snapshot under the bound handlers and retain fields explicitly edited.
  let refreshOnOpen667=false;
  function refreshSnapshot667(ctx,root){
    if(!state.bid)return;
    if(!ctx){refreshOnOpen667=true;return}
    refreshOnOpen667=false;
    if(state.owner!==(ctx.PCP.ugOwner(ctx.SNAP)||''))return;
    const old=root?.__bc584Ctx;
    const snap=ctx.SNAP,id=state.bid,roster=roster670(ctx);
    const prior=old&&roster670(old);
    const clientChanged=!!old?.SNAP?.client640!==!!snap.client640||!!old?.SNAP?.client641!==!!snap.client641;
    const team=state.slots.concat(state.baselineSlots||[]).map(toSimMember).filter(Boolean);
    let changed=!old||clientChanged||old.D!==ctx.D||panelConditions739(old,team)!==panelConditions739(ctx,team);
    if(old){
      Object.assign(old,ctx);
      const list=root.__bc584Bosses,prev=list.find(x=>x.bid===id);
      list.splice(0,list.length,...listBosses(ctx.D,ctx.C,snap,ctx.nm));
      const next=list.find(x=>x.bid===id)||list[0];
      if(next&&(next.bid!==id||id===493&&state.mode===prev?.defaultMode&&state.mode!==next.defaultMode)){
        // Follow the actual challenge unless the player chose another preview.
        state.bid=next.bid;
        state.mode=next.defaultMode;
        const modes=root.querySelector('#bc584-mode');
        if(modes)modes.innerHTML=modeOptions736(next);
        changed=true;
      }
      if(clientChanged){
        const target=root.querySelector('#bc584-boss');
        if(target)target.innerHTML=bossOptions736(list);
      }
    }
    for(let i=0;i<6;i++){
      const slot=state.slots[i];
      if(!slot||slot.borrowed||!slot.orig||slot.uid.startsWith('custom-own-'))continue;
      const m=roster.byUid.get(slot.uid),prev=slot.orig;
      if(!m){state.slots[i]=null;changed=true;continue}
      const next=makeOwnSlot(m);
      if(JSON.stringify([prev,slot.b])===JSON.stringify([next.orig,next.b]))continue;
      if(next.species===prev.species){
        for(const key of ['level','rank','shiny'])if(slot[key]!==prev[key])next[key]=slot[key];
        if(slot.preview)next.preview=previewTaste(next,slot.preview.key,ctx.C);
      }
      state.slots[i]=next;
      changed=true;
    }
    if(!changed){
      updateHint670(ctx,root);
      if(prior&&prior!==roster&&!sameChoices670(prior.pool,roster.pool))refreshOwnLists670(old,root);
      return;
    }
    state.lastResult=null;
    setBaseline(null);
    if(!old){invalidateRanking();return}
    refreshAllSlots(old,root);
    recompute(old,root,true,true);
  }
  function ensureInit(ctx,list){
    const owner=ctx.PCP?.ugOwner?.(ctx.SNAP)||'';
    if(state.owner!==owner)resetOwner();
    if(!list.length)return null;
    if(refreshOnOpen667)refreshSnapshot667(ctx,null);
    if(state.owner!==owner||!state.bid||!list.some(x=>x.bid===state.bid)){
      state.owner=owner;
      state.friends=[];
      state.friendsStatus='idle';
      const first=list[0];
      state.bid=first.bid;
      state.mode=first.defaultMode;
      if(!fillSavedZoneTeam(ctx,first))fillRecommended(ctx,first);
      const r=simulateTeam({bid:first.bid,mode:state.mode,entry:first,slots:state.slots,snap:ctx.SNAP,C:ctx.C,D:ctx.D,sh:ctx.SH,samples:state.samples,panel739:true});
      state.lastResult=r;
      setBaseline(r);
    }
    return list.find(x=>x.bid===state.bid)||list[0];
  }

  let ownChoiceMemo617=null,spChoiceMemo617=null;
  function ownChoices(ctx,query){
    const {D,nm}=ctx;
    const q=(query||'').trim().toLowerCase();
    const monsRef=roster670(ctx).pool,spRef=D?.bloc?.sp||null;
    let sorted;
    if(ownChoiceMemo617&&ownChoiceMemo617.m===monsRef&&ownChoiceMemo617.s===spRef){
      sorted=ownChoiceMemo617.sorted;
    }else{
      sorted=monsRef.filter(m=>spRef?.[m.i])
        .sort((a,b)=>((b.r||0)-(a.r||0))||((b.l||0)-(a.l||0))||((b.s?1:0)-(a.s?1:0)));
      ownChoiceMemo617={m:monsRef,s:spRef,sorted,top120:sorted.slice(0,120)};
    }
    if(!q)return ownChoiceMemo617.top120;
    const out=[];
    for(let i=0;i<sorted.length&&out.length<120;i++){
      const m=sorted[i],name=(nm(m.i)||'').toLowerCase();
      if(name.includes(q)||String(m.i)===q)out.push(m);
    }
    return out;
  }

  function allSpeciesChoices(ctx,query,excludeLegend){
    const {D,C,nm}=ctx;
    const q=(query||'').trim().toLowerCase();
    const spRef=D?.bloc?.sp||null,ex=!!excludeLegend;
    let ids;
    if(spChoiceMemo617&&spChoiceMemo617.s===spRef&&spChoiceMemo617.ex===ex){
      ids=spChoiceMemo617.ids;
    }else{
      ids=Object.keys(spRef||{}).map(Number).filter(id=>id>0&&(!ex||!(D?.species?.sp?.[id]?.L||C?.isLegend?.(id))));
      spChoiceMemo617={s:spRef,ex,ids,top150:ids.slice(0,150)};
    }
    if(!q)return spChoiceMemo617.top150;
    const out=[];
    for(let i=0;i<ids.length&&out.length<150;i++){
      const id=ids[i];
      if((nm(id)||'').toLowerCase().includes(q)||String(id)===q)out.push(id);
    }
    return out;
  }

  function slotDiffNote(slot){
    if(!slot||!slot.orig)return '';
    const d=[];
    if(slot.species!==slot.orig.species)d.push('已换宠');
    if(slot.level!==slot.orig.level)d.push('Lv.'+slot.orig.level+'→'+slot.level);
    if(slot.rank!==slot.orig.rank)d.push(slot.orig.rank+'→'+slot.rank+'阶');
    if(!!slot.shiny!==!!slot.orig.shiny)d.push(slot.shiny?'+异色':'去异色');
    if(slot.preview){
      const p=slot.preview;
      d.push(p.label+(p.n?'，模拟喂满需 '+p.n+' 颗':'已满'));
      if(p.unknown)d.push('未知减项，按无减项估算');
    }
    if(state.mode==='daily'&&slot.borrowed&&slot.bonus!==slot.orig.bonus)d.push('友谊+'+slot.bonus+'%');
    return d.join(' · ');
  }

  function winText(r){
    return G.PCP.simPct575(r.win,r.samples);
  }
  function winDiff(r,base){
    if(!base||base.samples!==r.samples)return '';
    const d=r.wins-base.wins;
    return d?(d>0?'多赢 ':'少赢 ')+Math.abs(d)+' 场':'胜场相同';
  }
  function race(r,base){
    if(!base||!G.PCC.bossPerfect514(r)||!G.PCC.bossPerfect514(base,r.samples))return '';
    if(r.samples!==4000||r===base)return '';
    if(base.trial.meanWinSteps===r.trial.meanWinSteps)return '';
    const quicker=r.trial.meanWinSteps<base.trial.meanWinSteps;
    if(!G.PCC.bossUpgrade514(quicker?r:base,quicker?base:r))return '两轮用时比较不一致，先用原队';
    return G.PCC.bossRace647(base,r);
  }
  function paceText(r){
    const pace=G.PCC.bossPace514(r);
    return r.wins+'/'+r.samples+' 胜'+pace;
  }
  function renderResultHtml(r,entry){
    if(!r||!r.ok){
      return `<div class="bc584-res bc584-empty"><b>${esc(r?.err||'请至少放入 1 只宝可梦开始计算')}</b></div>`;
    }
    const pct=winText(r);
    const lo=(r.ci[0]*100).toFixed(1)+'%',hi=(r.ci[1]*100).toFixed(1)+'%';
    const cls=r.win>=0.85?'ok':r.win>=0.5?'mid':'bad';
    const delta=winDiff(r,state.baseline),d=r.win-(state.baseline?.win||0);
    const deltaHtml=delta&&r!==state.baseline?`<span class="bc584-delta ${d>0?'up':d<0?'dn':'eq'}">${delta==='胜场相同'?'与对照队胜场相同':'比对照队'+delta}</span>`:'';
    const comparison=race(r,state.baseline);
    const meta=[
      `95% 区间 ${lo}–${hi}`,
      `均伤 ${Math.min(100,r.dealt*100).toFixed(1)}%`,
      r.meanTurns?`均 ${r.meanTurns.toFixed(1)} 回合`:'',
      r.aura&&Math.abs(r.aura-1)>0.005?`光环 ×${r.aura.toFixed(2)}`:'',
      r.ms>=1?'计算用时 '+Math.round(r.ms)+' 毫秒':''
    ].filter(Boolean).join(' · ');
    const warn=r.issues?.length?`<div class="bc584-warn">⚠️ ${r.issues.map(esc).join('；')}</div>`:'';
    return `<div class="bc584-res ${cls}">
      <div class="bc584-res-top">
        <div class="bc584-win"><b>${esc(pct)}</b>${deltaHtml}</div>
        <div class="bc584-meta"><small>${esc(entry?.title||'')} · ${esc(MODE_LABELS[state.mode]||state.mode)}${entry?.bid===493?' · 战斗胜率':''}</small><span>${esc(meta)}</span></div>
      </div>
      <div class="bc584-pace">模拟 ${esc(paceText(r))}${comparison?'<br>'+esc(comparison):''}</div>
      ${r.note?'<div class="bc584-pace">'+esc(r.note)+'</div>':''}
      ${entry?.bid===493&&(state.mode==='normal'||state.mode==='chroma')?'<div class="bc584-pace">每胜一球，每球捕获率 1%。</div>':''}
      ${warn}
    </div>`;
  }

  // Only one optional comparison can run. The worker receives combat
  // properties for six slots, never a save, player ID or friend identifier.
  let sizeJob667=null,sizeMemo667=null;
  function stopSizes667(){
    const job=sizeJob667;
    if(!job)return;
    sizeJob667=null;
    clearTimeout(job.timer);
    job.worker?.terminate();
    if(job.host.isConnected)job.host.innerHTML=sizePrompt667(job.entry);
  }
  function sizePrompt667(entry){
    const [tier]=modeToTierChroma(state.mode,state.bid);
    if(!entry||!['legend','mega'].includes(entry.ruleKind)||!G.PCC.canBossSizes667?.(state.bid,tier))return '';
    return '<button type="button" class="chip" data-bc584-act="sizes">比较 4、5、6 只</button>'+
      '<small>只试这 6 只的 22 种组合，每队模拟 4,000 场</small>';
  }
  function sizePayload667(ctx,entry){
    const {C,D,SH}=ctx;
    const [tier,chroma]=modeToTierChroma(state.mode,entry.bid);
    if(!sizePrompt667(entry)||state.slots.filter(Boolean).length!==6)return null;
    const own=roster670(ctx).byUid;
    if(state.slots.some(s=>!s.borrowed&&!s.uid.startsWith('custom-own-')&&own.get(s.uid)?.i!==s.species))return null;
    const original=state.slots.map(toSimMember);
    if(original.some(m=>!m)||checkLegal(original,entry,state.mode,C,D).length)return null;
    const team=original.map((m,i)=>{
      const copy={u:String(i),i:m.i,l:m.l,r:m.r,s:m.s,b:m.b};
      if(m.borrowed)Object.assign(copy,{borrowed:true,statMult:m.statMult,sb:m.sb});
      else{
        if(m.s)copy.bonus667=SH.bonus(m);
        if(ctx.SNAP?.client640&&G.PCP?.isGod736?.(m.i))copy.god736=G.PCP.colourGod422(SH.god736,m)?.bonus||0;
      }
      if(m.taste){
        const [h,atk,def,spa,spd,spe]=G.PCP.battleTaste403(m.taste);
        copy.taste={h,up:{atk,def,spa,spd,spe}};
      }
      return copy;
    });
    return {t:'bossSizes667',bid:entry.bid,tier,chroma,team,...(ctx.SNAP?.client640?{client640:true,client641:!!ctx.SNAP.client641}:ctx.SNAP?.legacyBoss677?{legacyBoss677:true}:{}),night:!!(C.bossUsesClockNight559?.(entry.bid,tier)&&SH.night),weather:SH.weather?.[entry.bid]||null};
  }
  function costText667(row,delay){
    if(!row.wins)return '没打赢，无法估时';
    const seconds=row.cost+(4000-row.wins)*delay/row.wins;
    if(seconds>=3600)return '每胜约 '+(seconds/3600).toFixed(2)+' 小时';
    if(seconds>=120)return '每胜约 '+(seconds/60).toFixed(1)+' 分钟';
    return '每胜约 '+seconds.toFixed(1)+' 秒';
  }
  function sizeResult667(ctx,entry,result){
    const {rows,original,better}=result;
    const name=i=>{
      const s=state.slots[i];
      return '第 '+(i+1)+' 位 '+ctx.nm(s.species)+(s.shiny?'✨':'')+(s.borrowed?'（借宠）':'');
    };
    const omit=row=>row.omit.length?'少带'+row.omit.map(name).join('、'):'原队';
    const gain=better?original.cost-better.cost:0;
    const title=better?'带 '+(6-better.omit.length)+' 只，两轮都快。每胜省'+(gain<.1?'不到 0.1': ' '+gain.toFixed(1))+' 秒':
      original.wins<4000?'原队还没全胜，先看各队胜场':'保留 6 只，没找到两轮都全胜且更快的组合';
    const draw=r=>{
      const index=rows.indexOf(r);
      const mixed=!r.faster&&r.wins===4000&&original.wins===4000&&r.cost<original.cost;
      return `<div class="bc667-line${r.faster&&r===rows[0]?' best':''}">
        <strong>${6-r.omit.length} 只</strong>
        <span>${esc(omit(r))}${mixed?'<small>两轮用时不一致</small>':''}</span>
        <span>${r.wins}/4000 胜<small data-cost667="${index}">${costText667(r,0)}</small></span></div>`;
    };
    const top=[6,5,4].map(n=>rows.find(r=>r.omit.length===6-n));
    const hasLoss=rows.some(r=>r.wins!==4000);
    return `<div class="bc667-results">
      <div class="bc667-head"><b>${esc(title)}</b><button class="chip" type="button" data-bc584-act="hide-sizes">收起</button></div>
      ${better?'<div class="bc667-tip">'+esc(omit(better))+'</div>':''}
      <small>${esc(entry.title)} · ${esc(MODE_LABELS[state.mode])} · 每队两轮，各 2,000 场。只比较这 6 只，不改游戏队伍。</small>
      ${top.map(draw).join('')}
      ${hasLoss?`<label class="bc667-delay">失败后重开约 <input type="number" min="0" max="3600" inputmode="decimal" step="any" placeholder="0" data-delay667> 秒</label>`:''}
      <small>按 4 倍速估算。${hasLoss?'每胜用时包含输掉的战斗，重开时间留空按 0 秒算。':'不含进场和结算。'}模拟全胜不保证实战。</small>
      <details><summary>其余 19 种组合</summary>${rows.filter(r=>!top.includes(r)).map(draw).join('')}</details>
    </div>`;
  }
  function startSizes667(ctx,root,entry){
    const host=root.querySelector('#bc667-host');
    if(!host||G.document?.hidden||!root.isConnected)return;
    invalidateRanking(root);
    const showError=msg=>{host.innerHTML=sizePrompt667(entry)+'<small class="bc667-error">'+esc(msg)+'</small>'};
    const loans=getMergedLoans(ctx.SNAP);
    if(state.slots.some(s=>slotWarning662(s,loans)))return showError('借宠资料没有确认，请重新选择或移除。');
    const data=sizePayload667(ctx,entry);
    if(!data)return showError('请先选满 6 只，并检查队员是否能一起上场。');
    const key=JSON.stringify([state.owner,G.PCP.ugDate(),state.mode,state.slots.map(s=>s.uid),data]);
    if(sizeMemo667?.key===key){host.innerHTML=sizeResult667(ctx,entry,sizeMemo667.result);return}
    const job=sizeJob667={host,entry};
    const valid=()=>sizeJob667===job&&root.isConnected&&!G.document?.hidden&&state.owner===(ctx.PCP.ugOwner(ctx.SNAP)||'');
    const finish=result=>{
      if(sizeJob667!==job)return;
      const show=valid();
      stopSizes667();
      if(!show)return;
      if(!result||result.rows?.length!==22)return showError('这次比较没算完，请重试。');
      sizeMemo667={key,result};
      host.innerHTML=sizeResult667(ctx,entry,result);
    };
    host.innerHTML='<button type="button" class="chip" data-bc584-act="hide-sizes">停止比较</button><small role="status">正在比较 0 / 22 队</small>';
    const progress=host.querySelector('small');
    try{
      const w=job.worker=ctx.sizeWorker667();
      job.timer=setTimeout(()=>finish(null),45000);
      w.onmessage=({data:d})=>{
        if(sizeJob667!==job)return;
        if(!valid()){stopSizes667();return}
        if(d?.t==='sizeProgress667')progress.textContent='正在比较 '+d.count+' / 22 队';
        if(d?.t==='sizeResult667')finish(d.result);
      };
      w.onerror=w.onmessageerror=()=>finish(null);
      w.postMessage(data);
    }catch(err){swallow584('boss.sizes',err);finish(null)}
  }

  function renderLoanRankHtml(ctx){
    const lr=state.loanRank;
    if(!lr)return '';
    if(!lr.ranked.length){
      return `<div class="bc584-rank"><small>${esc(lr.err||'没有可供比较的借宠，请检查队伍和好友列表。')}</small></div>`;
    }
    const {nm,sprImg}=ctx,top=lr.ranked[0],old=lr.base;
    let summary='先比胜场，全胜时再比用时。';
    if(old&&G.PCC.bossPerfect514(old)){
      if(top.win<1)summary='这队模拟全胜，换借宠后有败场。建议保留原队。';
      else if(!G.PCC.bossPerfect514(top))summary='缺少完整用时，先用原队。';
      else if(top.samples<4000)summary='用时按 4 倍速估算。选 4,000 场可再核对两轮。';
      else if(lr.ranked.some(x=>x.confirmed))summary='标有「两轮都快」的队伍，复测全胜且每轮都比原队快。';
      else summary='没有找到两轮都更快的全胜队，建议保留原队。';
    }
    if(state.visibleOnly)summary='按游戏选队页可见资料估算，口味等未显示的信息可能影响结果。';
    const rows=lr.ranked.map((x,i)=>{
      const o=x.offer;
      const quicker=x.confirmed;
      const diff=winDiff(x,old);
      const gain=quicker?'两轮都快':diff&&diff!=='胜场相同'?diff:'';
      return `<button type="button" class="bc584-rank-item" data-bc584-apply-loan="${i}">
        ${sprImg?sprImg(o.i,!!o.s,'sm'):''}
        <span><b>${o.priority?'♥ 锁定好友 · ':''}${esc(nm(o.i))}${o.s?'✨':''}</b><small>Lv.${o.l} ${o.r}阶${state.mode==='daily'?' · 友谊+'+o.bonus+'%':''}${o.s?' · 异色加成 '+o.sb+'%':''}</small>
          <small>${esc(paceText(x))}</small></span>
        <strong class="${x.win>=0.8?'ok':x.win>=0.5?'mid':'bad'}">${esc(winText(x))}${gain?'<small>'+esc(gain)+'</small>':''}</strong>
      </button>`;
    }).join('');
    return `<div class="bc584-rank">
      <div class="bc584-rank-h"><b>🤝 借宠试算 · 第 ${(lr.targetSlot??5)+1} 位</b><small>初筛 ${lr.stats.screened} 组，复测 ${lr.stats.verified} 组 · 点选只改试算队</small></div>
      <div class="bc584-hint">${esc(summary)}</div>
      <div class="bc584-rank-list">${rows}</div>
    </div>`;
  }

  function renderSlots(ctx){
    // Reuse identical option lists only within one grid render. Each slot
    // keeps its selection and its own search, even if two species coincide.
    const lists=new Map();
    return [0,1,2,3,4,5].map(i=>renderSlotHtml(ctx,i,lists)).join('');
  }
  function sameChoices670(a,b){
    if(a.length!==b.length)return false;
    for(let i=0;i<a.length;i++){
      const x=a[i],y=b[i];
      if(x!==y&&(x.u!==y.u||x.i!==y.i||x.l!==y.l||x.r!==y.r||x.s!==y.s))return false;
    }
    return true;
  }
  function ownOptions670(ctx,idx,lists){
    const {nm}=ctx,q=state.slotQuery[idx]||'',slot=state.slots[idx];
    let list=lists?.get(q);
    if(!list){
      const offsets=new Map();
      let html='';
      for(const m of ownChoices(ctx,q)){
        html+=`<option value="own:${esc(m.u)}"`;
        offsets.set(String(m.u),html.length);
        html+=`>${esc(nm(m.i))}${m.s?'✨':''} Lv.${m.l} ${m.r||0}阶</option>`;
      }
      list={html,offsets};
      lists?.set(q,list);
    }
    const at=slot&&list.offsets.get(slot.uid);
    const curExtra=slot&&!at?`<option value="cur" selected>${esc(nm(slot.species))}${slot.shiny?'✨':''} Lv.${slot.level} ${slot.rank}阶</option>`:'';
    const ownOpts=at?list.html.slice(0,at)+' selected'+list.html.slice(at):list.html;
    return curExtra+ownOpts;
  }
  // A change elsewhere in the box must update all six pickers, without
  // cancelling a running comparison or replacing the user's search field.
  function refreshOwnLists670(ctx,root){
    const lists=new Map();
    for(let i=0;i<6;i++){
      if(state.slots[i]?.borrowed||state.slotPoolMode[i]!=='own')continue;
      const el=root.querySelector('[data-bc584-pick="'+i+'"]');
      if(el)el.innerHTML='<option value="">-- 空槽位 --</option>'+ownOptions670(ctx,i,lists);
    }
  }
  function renderSlotHtml(ctx,idx,lists){
    const {nm,sprImg,SNAP}=ctx;
    const slot=state.slots[idx];
    const loans=getMergedLoans(SNAP);
    const q=state.slotQuery[idx]||'';
    const isLoan=!!slot?.borrowed;
    const poolMode=state.slotPoolMode[idx]||'own';
    const diff=slotDiffNote(slot);
    const loanWarning=slotWarning662(slot,loans);
    let pickerHtml='';
    if(isLoan){
      const loanOpts=loans.filter(c=>!q||(nm(c.i)||'').toLowerCase().includes(q.toLowerCase())||String(c.i)===q)
        .map((c,li)=>`<option value="loan:${li}"${slot.uid===c.key?' selected':''}>[${esc(c.source||'好友')}] ${esc(nm(c.i))}${c.s?'✨':''} Lv.${c.l} ${c.r}阶${state.mode==='daily'?' · 友谊+'+c.bonus+'%':''}${c.s?' · 异色+'+c.sb+'%':''}</option>`).join('');
      const spOpts=allSpeciesChoices(ctx,q,true).map(id=>`<option value="sp:${id}"${slot.species===id&&!loans.some(c=>c.key===slot.uid)?' selected':''}>${esc(nm(id))} (#${id})</option>`).join('');
      pickerHtml=`<div class="bc584-pick-row">
        <input type="search" class="bc584-q" data-bc584-q="${idx}" value="${esc(q)}" placeholder="搜好友借宠或物种名" aria-label="槽位${idx+1}搜索">
        <select class="bc584-sel" data-bc584-pick="${idx}" aria-label="槽位${idx+1}选择借宠">
          <option value="">-- 选好友借宠 / 任意物种 --</option>
          ${loanOpts?`<optgroup label="${state.friendsStatus==='ready'?'游戏列表':'历史记录 · 仅试算'} (${loans.length})">${loanOpts}</optgroup>`:''}
          <optgroup label="自定义模拟借宠（非传说）">${spOpts}</optgroup>
        </select>
      </div>`;
    }else if(poolMode==='all'){
      const spOpts=allSpeciesChoices(ctx,q,false).map(id=>`<option value="sp:${id}"${slot&&slot.species===id?' selected':''}>${esc(nm(id))} (#${id})</option>`).join('');
      pickerHtml=`<div class="bc584-pick-row">
        <input type="search" class="bc584-q" data-bc584-q="${idx}" value="${esc(q)}" placeholder="搜全图鉴物种名/编号" aria-label="槽位${idx+1}搜索">
        <select class="bc584-sel" data-bc584-pick="${idx}" aria-label="槽位${idx+1}选择物种">
          <option value="">-- 空槽位 --</option>${spOpts}
        </select>
      </div>`;
    }else{
      const ownOpts=ownOptions670(ctx,idx,lists);
      pickerHtml=`<div class="bc584-pick-row">
        <input type="search" class="bc584-q" data-bc584-q="${idx}" value="${esc(q)}" placeholder="搜能上场的宝可梦" aria-label="槽位${idx+1}搜索">
        <select class="bc584-sel" data-bc584-pick="${idx}" aria-label="槽位${idx+1}选择自有宠">
          <option value="">-- 空槽位 --</option>${ownOpts}
        </select>
      </div>`;
    }

    const statsHtml=slot?`<div class="bc584-controls">
      <label>等级<input type="number" min="1" max="100" value="${slot.level}" data-bc584-lv="${idx}"></label>
      <button type="button" class="chip bc584-mini" data-bc584-maxlv="${idx}" title="拉满100级">100</button>
      <label>阶<select data-bc584-rk="${idx}">${[0,1,2,3,4,5].map(r=>`<option value="${r}"${slot.rank===r?' selected':''}>${r}阶</option>`).join('')}</select></label>
      <label class="bc584-chk"><input type="checkbox" data-bc584-sh="${idx}"${slot.shiny?' checked':''}>✨异色</label>
      <label>模拟喂满<select data-bc584-ts="${idx}">${TASTES.map(([k,v,stat])=>{
        const blocked=stat&&slot.origTaste?.h===stat;
        return `<option value="${k}"${(slot.preview?.key||'')===k?' selected':''}${blocked?' disabled':''}>${v}${blocked?'（不吃）':''}</option>`;
      }).join('')}</select></label>
      ${isLoan?`<label>友谊<select data-bc584-tier="${idx}"${state.mode==='daily'?'':' disabled'}>${FRIENDS_BONUS.map((b,ti)=>`<option value="${ti}"${slot.tier===ti?' selected':''}>${ti}档${state.mode==='daily'?' +'+b+'%':' · 本场不加属性'}</option>`).join('')}</select></label>
        ${slot.shiny?`<label>主人闪加<input type="number" min="0" max="20" value="${slot.sb}" data-bc584-sb="${idx}">%</label>`:''}`:''}
    </div>`:'<p class="sub bc584-empty-slot">空槽 · 可选自有宝可梦或切换为借宠</p>';

    return `<div class="bc584-slot${isLoan?' is-loan':''}${!slot?' is-empty':''}" data-bc584-slot="${idx}">
      <div class="bc584-slot-h">
        <span class="bc584-idx">${slot&&sprImg?sprImg(slot.species,slot.shiny,'sm'):''}<b>#${idx+1}</b>${slot?' '+esc(nm(slot.species)):''}</span>
        <div class="bc584-slot-acts">
          <button type="button" class="chip bc584-mini ${!isLoan?'on':''}" data-bc584-role="${idx}:own">自有</button>
          <button type="button" class="chip bc584-mini ${isLoan?'on':''}" data-bc584-role="${idx}:loan">🤝借宠</button>
          ${!isLoan?`<button type="button" class="chip bc584-mini ${poolMode==='all'?'on':''}" data-bc584-pool="${idx}" title="切换仅看自有盒子或全图鉴模拟">${poolMode==='all'?'全图鉴':'盒子'}</button>`:''}
          ${idx>0?`<button type="button" class="chip bc584-mini" data-bc584-move="${idx}:-1" title="上移">↑</button>`:''}
          ${idx<5?`<button type="button" class="chip bc584-mini" data-bc584-move="${idx}:1" title="下移">↓</button>`:''}
          ${slot?`<button type="button" class="chip bc584-mini" data-bc584-clear="${idx}" title="清空槽位">✕</button>`:''}
        </div>
      </div>
      ${pickerHtml}
      ${loanWarning?`<div class="bc584-warn">${esc(loanWarning)}</div>`:''}
      ${statsHtml}
      ${diff?`<div class="bc584-diff">${esc(diff)}</div>`:''}
    </div>`;
  }

  function bossOptions736(list){
    const bq=(state.bossQuery||'').trim().toLowerCase();
    const filtered=bq?list.filter(b=>b.title.toLowerCase().includes(bq)||String(b.bid)===bq||b.cat.includes(bq)):list;
    const byCat=new Map();
    for(const b of filtered){if(!byCat.has(b.cat))byCat.set(b.cat,[]);byCat.get(b.cat).push(b)}
    return [...byCat.entries()].map(([cat,arr])=>
      `<optgroup label="${esc(cat)} (${arr.length})">${arr.map(b=>`<option value="${b.bid}"${b.bid===state.bid?' selected':''}>${esc(b.title)}</option>`).join('')}</optgroup>`
    ).join('')||`<option value="${state.bid}">无匹配首领</option>`;
  }
  function modeOptions736(entry){
    return entry.modes.map(m=>`<option value="${m}"${m===state.mode?' selected':''}>${esc(MODE_LABELS[m]||m)}</option>`).join('');
  }
  function renderPage(ctx){
    const list=listBosses(ctx.D,ctx.C,ctx.SNAP,ctx.nm);
    const entry=ensureInit(ctx,list);
    if(!entry)return '<section class="card"><h3>🧮 BOSS 胜率计算器</h3><p class="sub">等待游戏同步存档与首领数据…</p></section>';
    const bossOpts=bossOptions736(list),modeOpts=modeOptions736(entry);
    const friendNote=friendNote662(ctx.SNAP);

    // Recompute if stale
    if(!state.lastResult){
      state.lastResult=simulateTeam({bid:entry.bid,mode:state.mode,entry,slots:state.slots,snap:ctx.SNAP,C:ctx.C,D:ctx.D,sh:ctx.SH,samples:state.samples,panel739:true});
      if(!state.baseline&&state.lastResult.ok)setBaseline(state.lastResult);
    }

    return `<section class="card bc584-wrap" id="bc584-root" data-bc584="1">
      <div class="bc584-head">
        <h3>🧮 BOSS 队伍胜率计算器</h3>
        <small>只试算，不改游戏队伍。全胜时显示 4 倍速战斗用时，不含进场和结算。</small>
      </div>
      <div class="bc584-target">
        <input type="search" id="bc584-bq" value="${esc(state.bossQuery)}" placeholder="筛选首领名/编号" aria-label="筛选首领">
        <select id="bc584-boss" aria-label="选择目标首领">${bossOpts}</select>
        <select id="bc584-mode" aria-label="选择难度阶段">${modeOpts}</select>
        <select id="bc584-samples" aria-label="模拟场次">
          <option value="400"${state.samples===400?' selected':''}>快算 400 场</option>
          <option value="2000"${state.samples===2000?' selected':''}>标准 2,000 场</option>
          <option value="4000"${state.samples===4000?' selected':''}>精算 4,000 场</option>
        </select>
      </div>
      <div data-bc878${entry.bid===493&&ctx.SNAP.client641?'':' hidden'}>
        <button type="button" class="chip" data-arc878-read>查本期属性</button>
        <small data-arc878-status role="status">${esc(G.PCMega417?.arc878?.status(ctx.SNAP)||'')}</small>
      </div>
      <div class="bc584-bar">
        <button type="button" class="chip" data-bc584-act="fill-rec">📋 填入推荐队</button>
        <button type="button" class="chip" data-bc584-act="fill-saved">🎮 填入游戏预设队</button>
        <button type="button" class="chip" data-bc584-act="rank-loans">🤝 比较借宠</button>
        <button type="button" class="chip" data-bc584-act="refresh-friends">↻ 重读游戏列表</button>
        <button type="button" class="chip" data-bc584-act="set-base">📌 用这队作对照</button>
        <button type="button" class="chip" data-bc584-act="reset-orig">🔄 还原原参数</button>
        <button type="button" class="chip primary" data-bc584-act="recalc">⚡ 立即重算</button>
      </div>
      <small id="bc670-region">${esc(regionHint670(ctx))}</small>
      <div class="bc584-fstatus" id="bc584-fstatus">${esc(friendNote)}</div>
      <div id="bc584-res-host">${renderResultHtml(state.lastResult,entry)}</div>
      <div id="bc667-host">${sizePrompt667(entry)}</div>
      <div id="bc584-rank-host">${renderLoanRankHtml(ctx)}</div>
      <div class="bc584-grid" id="bc584-grid">
        ${renderSlots(ctx)}
      </div>
    </section>`;
  }

  let debounceTimer=0,rankingTimer=0,rankGeneration=0;
  function invalidateRanking(root){
    stopSizes667();
    const sizes=root?.querySelector('#bc667-host');
    if(sizes)sizes.innerHTML=sizePrompt667(root.__bc584Bosses?.find(e=>e.bid===state.bid));
    rankGeneration++;
    if(rankingTimer)clearTimeout(rankingTimer);
    rankingTimer=0;
    state.loanRank=null;
    const host=root?.querySelector('#bc584-rank-host');
    if(host?.firstChild)host.replaceChildren();
  }
  function compareLoans(ctx,root,entry){
    invalidateRanking(root);
    const host=root.querySelector('#bc584-rank-host');
    if(!host)return;
    const borrowed=state.slots.findIndex(s=>s?.borrowed);
    const empty=state.slots.findIndex(s=>!s);
    const targetSlot=borrowed>=0?borrowed:empty>=0?empty:5;
    const owner=state.owner,slots=state.slots,offers=getMergedLoans(ctx.SNAP);
    if(state.friendsStatus!=='ready'){host.textContent='请先读取游戏列表。历史借宠只能手动试算。';return}
    if(!offers.length){host.textContent=state.onlyFriends?'锁定好友目前没有可比较的借宠。':'游戏列表中没有可比较的借宠。';return}
    if(slots.some(slot=>slotWarning662(slot,offers))){
      host.textContent='队伍里有借宠资料未核实，请先重新选择或移除。';return;
    }
    const job=loanSteps({bid:entry.bid,mode:state.mode,entry,slots,loanSlotIdx:targetSlot,offers,snap:ctx.SNAP,C:ctx.C,D:ctx.D,sh:ctx.SH,samples:state.samples,topK:5});
    host.textContent='正在比较借宠…';
    const run=()=>{
      rankingTimer=0;
      if(root.isConnected===false||owner!==state.owner||slots!==state.slots||entry.bid!==state.bid)return;
      const start=performance.now();
      try{
        do{
          const step=job.next();
          if(step.done){
            state.loanRank={...step.value,targetSlot};
            host.innerHTML=renderLoanRankHtml(ctx);
            return;
          }
        }while(performance.now()-start<12);
        rankingTimer=setTimeout(run,0);
      }catch(e){
        swallow584('boss.loanCompare',e);
        state.loanRank=null;
        host.textContent='借宠比较没有完成，请检查队伍后重试';
      }
    };
    rankingTimer=setTimeout(run,0);
  }
  function recompute(ctx,root,immediate=false,newBase=false){
    invalidateRanking(root);
    clearTimeout(debounceTimer);
    const run=()=>{
      debounceTimer=0;
      const list=root.__bc584Bosses;
      const entry=list.find(x=>x.bid===state.bid)||list[0];
      if(!entry)return;
      state.lastResult=simulateTeam({bid:entry.bid,mode:state.mode,entry,slots:state.slots,snap:ctx.SNAP,C:ctx.C,D:ctx.D,sh:ctx.SH,samples:state.samples,panel739:true});
      if(newBase)setBaseline(state.lastResult);
      else if(state.baselineSlots&&state.baseline?.samples!==state.samples){
        const base=simulateTeam({bid:entry.bid,mode:state.mode,entry,slots:state.baselineSlots,snap:ctx.SNAP,C:ctx.C,D:ctx.D,sh:ctx.SH,samples:state.samples,panel739:true});
        state.baseline=base.ok?base:null;
      }
      const host=root?.querySelector('#bc584-res-host');
      if(host)host.innerHTML=renderResultHtml(state.lastResult,entry);
    };
    if(immediate)run();else debounceTimer=setTimeout(run,50);
  }

  function refreshSlot(ctx,root,idx){
    const grid=root?.querySelector('#bc584-grid');
    const old=grid?.querySelector(`[data-bc584-slot="${idx}"]`);
    if(!old)return;
    const tmp=document.createElement('div');
    tmp.innerHTML=renderSlotHtml(ctx,idx);
    old.replaceWith(tmp.firstElementChild);
  }

  function refreshAllSlots(ctx,root){
    updateHint670(ctx,root);
    const grid=root?.querySelector('#bc584-grid');
    if(grid)grid.innerHTML=renderSlots(ctx);
  }

  function bindEvents(root,ctx){
    if(!root||root.__bc584Bound)return;
    root.__bc584Bound=1;
    root.__bc584Ctx=ctx;
    // The picker and its handlers share one snapshot. Slot edits only need
    // the selected entry, not another full walk over all capture records.
    const list=root.__bc584Bosses=listBosses(ctx.D,ctx.C,ctx.SNAP,ctx.nm);
    if(cancelFriendRead){cancelFriendRead();state.friendsStatus='idle'}
    requestLiveFriends(ctx,root);
    if(state.bid===493)ctx.checkArc878?.();

    root.addEventListener('input',e=>{
      const t=e.target;if(!t)return;
      if(t.dataset.delay667!=null){
        const delay=t.validity.valid?Math.max(0,t.valueAsNumber||0):0;
        for(const node of root.querySelectorAll('[data-cost667]')){
          const row=sizeMemo667?.result.rows[+node.dataset.cost667];
          if(row)node.textContent=t.validity.valid?costText667(row,delay):'请填 0 到 3600 秒';
        }
        return;
      }
      if(t.id==='bc584-bq'){
        state.bossQuery=t.value;
        const sel=root.querySelector('#bc584-boss');
        if(sel)sel.innerHTML=bossOptions736(list);
        return;
      }
      if(t.dataset.bc584Q!=null){
        const idx=+t.dataset.bc584Q;
        state.slotQuery[idx]=t.value;
        const sel=root.querySelector(`[data-bc584-pick="${idx}"]`);
        if(sel){
          const tmp=document.createElement('div');tmp.innerHTML=renderSlotHtml(ctx,idx);
          const nextSel=tmp.querySelector(`[data-bc584-pick="${idx}"]`);
          if(nextSel)sel.innerHTML=nextSel.innerHTML;
        }
        return;
      }
      if(t.dataset.bc584Lv!=null){
        const idx=+t.dataset.bc584Lv,slot=state.slots[idx];
        if(!slot)return;
        slot.level=Math.round(clamp(t.value,1,100));
        recompute(ctx,root,false);
        return;
      }
      if(t.dataset.bc584Sb!=null){
        const idx=+t.dataset.bc584Sb,slot=state.slots[idx];
        if(!slot)return;
        slot.sb=Math.round(clamp(t.value,0,20));
        recompute(ctx,root,false);
      }
    });

    root.addEventListener('change',e=>{
      const t=e.target;if(!t)return;
      if(t.id==='bc584-boss'){
        const bid=+t.value;
        const entry=list.find(x=>x.bid===bid);
        if(!entry)return;
        state.bid=entry.bid;
        state.mode=entry.defaultMode;
        state.loanRank=null;
        const modeSel=root.querySelector('#bc584-mode');
        if(modeSel)modeSel.innerHTML=modeOptions736(entry);
        if(!fillSavedZoneTeam(ctx,entry))fillRecommended(ctx,entry);
        refreshAllSlots(ctx,root);
        recompute(ctx,root,true,true);
        if(state.bid===493)ctx.checkArc878?.();
        const rh=root.querySelector('#bc584-rank-host');if(rh)rh.innerHTML='';
        return;
      }
      if(t.id==='bc584-mode'){
        state.mode=t.value;
        state.loanRank=null;
        recompute(ctx,root,true,true);
        if(state.bid===493)ctx.checkArc878?.();
        const rh=root.querySelector('#bc584-rank-host');if(rh)rh.innerHTML='';
        return;
      }
      if(t.id==='bc584-samples'){
        state.samples=Math.max(400,Math.min(4000,+t.value||2000));
        recompute(ctx,root,true);
        return;
      }
      if(t.dataset.bc584Pick!=null){
        const idx=+t.dataset.bc584Pick,val=t.value;
        if(!val){state.slots[idx]=null}
        else if(val.startsWith('own:')){
          const uid=val.slice(4),m=roster670(ctx).byUid.get(uid);
          if(m)state.slots[idx]=makeOwnSlot(m);
        }else if(val.startsWith('loan:')){
          const loans=getMergedLoans(ctx.SNAP),q=state.slotQuery[idx]||'';
          const filtered=loans.filter(c=>!q||(ctx.nm(c.i)||'').toLowerCase().includes(q.toLowerCase())||String(c.i)===q);
          const card=filtered[+val.slice(5)];
          if(card)state.slots[idx]=makeLoanSlot(card);
        }else if(val.startsWith('sp:')){
          const sp=+val.slice(3),wasLoan=!!state.slots[idx]?.borrowed;
          if(wasLoan){
            const prev=state.slots[idx];
            state.slots[idx]=makeLoanSlot({key:'custom-loan-'+idx+'-'+sp,i:sp,l:prev?.level||100,r:prev?.rank??5,s:prev?.shiny??true,sb:prev?.sb??10,tier:prev?.tier??4,bonus:prev?.bonus??15,source:'模拟借宠'});
          }else{
            const prev=state.slots[idx];
            state.slots[idx]={
              uid:'custom-own-'+idx+'-'+sp,species:sp,level:prev?.level||100,rank:prev?.rank??5,shiny:prev?.shiny??false,
              taste:'',origTaste:'',b:[],borrowed:false,tier:0,bonus:0,sb:10,
              orig:{species:sp,level:100,rank:5,shiny:false,taste:''}
            };
          }
        }
        refreshSlot(ctx,root,idx);
        recompute(ctx,root,true);
        return;
      }
      if(t.dataset.bc584Rk!=null){
        const idx=+t.dataset.bc584Rk,slot=state.slots[idx];
        if(slot){slot.rank=Math.round(clamp(t.value,0,5));refreshSlot(ctx,root,idx);recompute(ctx,root,true)}
        return;
      }
      if(t.dataset.bc584Sh!=null){
        const idx=+t.dataset.bc584Sh,slot=state.slots[idx];
        if(slot){slot.shiny=!!t.checked;refreshSlot(ctx,root,idx);recompute(ctx,root,true)}
        return;
      }
      if(t.dataset.bc584Ts!=null){
        const idx=+t.dataset.bc584Ts,slot=state.slots[idx];
        if(slot){slot.preview=previewTaste(slot,t.value,ctx.C);refreshSlot(ctx,root,idx);recompute(ctx,root,true)}
        return;
      }
      if(t.dataset.bc584Tier!=null){
        const idx=+t.dataset.bc584Tier,slot=state.slots[idx];
        if(slot){
          slot.tier=Math.round(clamp(t.value,0,4));
          slot.bonus=FRIENDS_BONUS[slot.tier];
          refreshSlot(ctx,root,idx);recompute(ctx,root,true);
        }
      }
    });

    root.addEventListener('click',e=>{
      const btn=e.target.closest?.('button');if(!btn)return;
      const entry=list.find(x=>x.bid===state.bid)||list[0];
      if(btn.dataset.bc584Act){
        const act=btn.dataset.bc584Act;
        if(act==='sizes'){
          const run=()=>startSizes667(ctx,root,entry);
          if(state.slots.some(s=>s?.borrowed&&String(s.uid).startsWith('live:'))){
            if(state.friendsStatus==='loading'){
              const hint=root.querySelector('#bc667-host small');
              if(hint)hint.textContent='正在读取借宠，请稍后再比较。';
            }else requestLiveFriends(ctx,root,false,run);
          }else run();
        }else if(act==='hide-sizes'){
          stopSizes667();
          const host=root.querySelector('#bc667-host');
          if(host)host.innerHTML=sizePrompt667(entry);
        }else if(act==='fill-rec'){
          fillRecommended(ctx,entry);refreshAllSlots(ctx,root);recompute(ctx,root,true,true);
        }else if(act==='fill-saved'){
          if(fillSavedZoneTeam(ctx,entry,true)){
            refreshAllSlots(ctx,root);recompute(ctx,root,true,true);
          }else{
            const stEl=root.querySelector('#bc584-fstatus');
            if(stEl)stEl.textContent='没找到能上场的预设队员，可点「填入推荐队」';
          }
        }else if(act==='refresh-friends'){
          requestLiveFriends(ctx,root,true);
        }else if(act==='rank-loans'){
          if(state.friendsStatus!=='ready')compareLoans(ctx,root,entry);
          else requestLiveFriends(ctx,root,false,()=>compareLoans(ctx,root,entry));
        }else if(act==='set-base'){
          recompute(ctx,root,true,true);
        }else if(act==='reset-orig'){
          for(let i=0;i<6;i++){
            const s=state.slots[i];if(!s?.orig)continue;
            s.species=s.orig.species;s.level=s.orig.level;s.rank=s.orig.rank;s.shiny=s.orig.shiny;
            s.taste=s.orig.taste||'';s.preview=null;
            if(s.borrowed){s.tier=s.orig.tier??0;s.bonus=s.orig.bonus??0;s.sb=s.orig.sb??10}
          }
          refreshAllSlots(ctx,root);recompute(ctx,root,true);
        }else if(act==='recalc'){
          trialMemo739.clear();
          recompute(ctx,root,true);
        }
        return;
      }
      if(btn.dataset.bc584ApplyLoan!=null){
        const pick=state.loanRank?.ranked?.[+btn.dataset.bc584ApplyLoan];
        if(!pick)return;
        const idx=state.loanRank.targetSlot??5;
        requestLiveFriends(ctx,root,false,changed=>{
          const current=state.friends.find(c=>c.key===pick.offer.key);
          if(!current||changed){
            const host=root.querySelector('#bc584-rank-host');
            if(host)host.textContent='好友列表或设置已变，请重新比较。试算队没有改动。';
            return;
          }
          state.slots[idx]=makeLoanSlot(current);
          refreshSlot(ctx,root,idx);
          recompute(ctx,root,true);
        });
        return;
      }
      if(btn.dataset.bc584Role){
        const [iStr,role]=btn.dataset.bc584Role.split(':'),idx=+iStr;
        const cur=state.slots[idx];
        if(role==='loan'){
          if(!cur){
            const loans=getMergedLoans(ctx.SNAP);
            state.slots[idx]=loans[0]?makeLoanSlot(loans[0]):makeLoanSlot({key:'custom-loan-'+idx,i:130,l:100,r:5,s:1,sb:10,tier:4,bonus:15,source:'模拟借宠'});
          }else if(!cur.borrowed){
            cur.borrowed=true;cur.tier=cur.tier||4;cur.bonus=FRIENDS_BONUS[cur.tier];cur.sb=cur.shiny?10:0;
          }
        }else{
          if(cur&&cur.borrowed){cur.borrowed=false;cur.tier=0;cur.bonus=0}
        }
        refreshSlot(ctx,root,idx);recompute(ctx,root,true);
        return;
      }
      if(btn.dataset.bc584Pool!=null){
        const idx=+btn.dataset.bc584Pool;
        state.slotPoolMode[idx]=state.slotPoolMode[idx]==='all'?'own':'all';
        refreshSlot(ctx,root,idx);
        return;
      }
      if(btn.dataset.bc584Maxlv!=null){
        const idx=+btn.dataset.bc584Maxlv,slot=state.slots[idx];
        if(slot){slot.level=100;refreshSlot(ctx,root,idx);recompute(ctx,root,true)}
        return;
      }
      if(btn.dataset.bc584Move){
        const [iStr,dStr]=btn.dataset.bc584Move.split(':'),i=+iStr,j=i+(+dStr);
        if(j>=0&&j<6){
          const tmp=state.slots[i];state.slots[i]=state.slots[j];state.slots[j]=tmp;
          const tq=state.slotQuery[i];state.slotQuery[i]=state.slotQuery[j];state.slotQuery[j]=tq;
          const tp=state.slotPoolMode[i];state.slotPoolMode[i]=state.slotPoolMode[j];state.slotPoolMode[j]=tp;
          refreshAllSlots(ctx,root);recompute(ctx,root,true);
        }
        return;
      }
      if(btn.dataset.bc584Clear!=null){
        const idx=+btn.dataset.bc584Clear;
        state.slots[idx]=null;
        refreshSlot(ctx,root,idx);recompute(ctx,root,true);
      }
    });
  }

  G.PCBossCalc584={
    FRIENDS_BONUS,MODE_LABELS,wilson95,listBosses,bossModesOf,defaultModeOf,
    cachedBossPlanReady584,
    toSimMember,checkLegal,simulateTeam,rankLoans,snapshotLoanCards,
    openWith,renderPage,bindEvents,resetOwner,stopSizes667,refreshSnapshot667,
    reloadFriends(ctx,root){
      if(!root||state.owner!==ctx.PCP?.ugOwner?.(ctx.SNAP))return;
      cancelFriendRead?.();state.friendsStatus='idle';requestLiveFriends(ctx,root,true);
    },
    _state:state
  };
})(typeof globalThis!=='undefined'?globalThis:window);
