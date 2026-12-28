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
    if(entry.cat==='传说超级团体战')return ['normal','elite1','elite2','elite3','elite4','elite5','chroma'];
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
    if(!snap||!C)return entry.cat==='传说超级团体战'?'elite1':'normal';
    try{
      const prev=C.tierScaleOf?.(entry.bid);
      if(prev){
        const tier=prev[3]||0,chroma=!!prev[4];
        if(chroma)return 'chroma';
        if(tier>=1&&tier<=5)return 'elite'+tier;
      }
      const st=C.bossStage?.('boss|'+entry.bid+'|6',snap)||'';
      if(st.endsWith(':capture'))return 'chroma';
      const m=/:([1-5])$/.exec(st);
      if(m)return 'elite'+m[1];
    }catch(_){swallow584('boss.mode',_)}
    return 'normal';
  }

  function listBosses(D,C,snap,nm){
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
    for(const r of D?.live?.raids||[]){
      const bid=+r.mega;if(!bid)continue;
      const st=(D?.mega?.stones||[]).find(x=>x.k===r.key);
      add({bid,title:(st&&st.megaZh)||label(bid),cat:'章节超级团体战',size:6,ruleKind:'plain',raidKey:r.key});
    }
    for(const id of Object.keys(G0.legends||{}))add({bid:+id,title:label(+id),cat:'传说首领',size:6,ruleKind:'legend'});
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
    if(mode==='daily'||entry?.ruleKind==='daily')return C.BOSSRULE.plain||{};
    if(entry?.ruleKind==='mega')return C.BOSSRULE.mega||C.BOSSRULE.plain||{};
    if(entry?.ruleKind==='legend'){
      const elite=mode!=='normal';
      return (elite?C.BOSSRULE.elite:C.BOSSRULE.legend)||C.BOSSRULE.plain||{};
    }
    return C.BOSSRULE.plain||{};
  }

  function toSimMember(slot,idx){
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
      const m={u:slot.uid||('bc584-loan-'+idx+'-'+i),i,l,r,s,borrowed:true,statMult:1+bonus/100};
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

  function modeToTierChroma(mode){
    if(mode==='chroma')return [5,true];
    const m=/^elite([1-5])$/.exec(mode||'');
    if(m)return [+m[1],false];
    return [0,false];
  }

  function simulateTeam({bid,mode='normal',entry=null,slots=[],snap=null,C,D,sh,samples=2000,trialSeed=null}={}){
    if(!C||!bid)return {ok:false,err:'缺少战斗引擎或首领目标'};
    const simTeam=[];
    const slotIndices=[];
    for(let k=0;k<slots.length;k++){
      const m=toSimMember(slots[k],k);
      if(m){simTeam.push(m);slotIndices.push(k)}
    }
    if(!simTeam.length)return {ok:false,err:'请至少放入 1 只宝可梦',issues:['请至少放入 1 只宝可梦']};
    const issues=checkLegal(simTeam,entry,mode,C,D);
    const n=Math.max(64,Math.min(4000,Math.round(+samples||2000)));
    const isDaily=mode==='daily'||entry?.cat==='每日闪光团体战';
    const [tier,chroma]=modeToTierChroma(mode);
    const shObj=sh||(snap&&C.shinyCtx?C.shinyCtx(snap):{bonus:()=>0});
    const t0=performance.now();
    let res=null,opt=isDaily?{daily472:true}:{};
    if(trialSeed!=null)opt={...opt,trialSeed};
    try{
      if(!isDaily&&mode!=='chapter'&&typeof C.setBattleMode==='function'){
        C.setTiers?.(snap||null);
        C.setBattleMode(+bid,tier,chroma);
      }
      if(n>2000){
        // Dual independent streams matching official raidReplay91 precision (2 x 2000 = 4000).
        const r1=C.bossWin(+bid,simTeam,shObj,2000,{...opt,trialSeed:7353323});
        const r2=C.bossWin(+bid,simTeam,shObj,2000,{...opt,trialSeed:9713291});
        if(r1?.invalid||r2?.invalid)return {ok:false,err:issues[0]||'该首领或队伍不符合编队规则或暂无法模拟',issues};
        const w1=r1.trial?.wins??Math.round((r1.win||0)*2000);
        const w2=r2.trial?.wins??Math.round((r2.win||0)*2000);
        const totN=(r1.trial?.n||2000)+(r2.trial?.n||2000);
        const totW=w1+w2;
        const turns1=r1.trial?.meanTurns||0,turns2=r2.trial?.meanTurns||0;
        res={
          win:totW/totN,
          dealt:((r1.dealt||0)+(r2.dealt||0))/2,
          samples:totN,
          wins:totW,
          meanTurns:(turns1+turns2)/2,
          aura:r1.trial?.aura??1,
          hp:r1.trial?.hp??0
        };
      }else{
        const r=C.bossWin(+bid,simTeam,shObj,n,Object.keys(opt).length?opt:null);
        if(!r||r.invalid)return {ok:false,err:issues[0]||'该首领或队伍不符合编队规则或暂无法模拟',issues};
        const totN=r.trial?.n||r.samples||n;
        const totW=r.trial?.wins??Math.round((r.win||0)*totN);
        res={
          win:r.win||0,
          dealt:r.dealt||0,
          samples:totN,
          wins:totW,
          meanTurns:r.trial?.meanTurns||0,
          aura:r.trial?.aura??1,
          hp:r.trial?.hp??0
        };
      }
    }finally{
      try{if(snap&&C.ensureTiers)C.ensureTiers(snap);else C.setTiers?.(snap||null)}catch(_){swallow584('boss.tiers',_)}
    }
    const ms=performance.now()-t0;
    const ci=wilson95(res.wins,res.samples);
    return {ok:true,...res,ci,ms,issues,teamSize:simTeam.length,loanCount:simTeam.filter(m=>m.borrowed).length,slotIndices};
  }

  // Two-stage deduplicated friend-loan ranker (>=70% fewer trials than brute-force full N per offer).
  function rankLoans({bid,mode='normal',entry=null,slots=[],loanSlotIdx=5,offers=[],snap=null,C,D,sh,samples=1000,topK=5}={}){
    if(!C||!bid||!Array.isArray(offers)||!offers.length)return {ok:true,base:null,ranked:[],stats:{raw:0,unique:0,screened:0,verified:0,ms:0}};
    const t0=performance.now();
    const shObj=sh||(snap&&C.shinyCtx?C.shinyCtx(snap):{bonus:()=>0});
    const isDaily=mode==='daily'||entry?.cat==='每日闪光团体战';
    const [tier,chroma]=modeToTierChroma(mode);
    const rule=ruleOf(entry,mode,C);
    const fullN=Math.max(400,Math.min(2000,Math.round(+samples||1000)));
    const screenN=128;

    // Build base own team (excluding target loanSlotIdx)
    const baseSlots=slots.slice(0,6);
    while(baseSlots.length<6)baseSlots.push(null);
    const targetIdx=Math.max(0,Math.min(5,loanSlotIdx));
    const fixedMembers=[];
    for(let k=0;k<6;k++){
      if(k===targetIdx)continue;
      const m=toSimMember(baseSlots[k],k);
      if(m&&(!m.borrowed||isDaily))fixedMembers.push(m);
    }

    // Deduplicate identical combat profiles across all friends
    const uniqueOffers=[];
    const seen=new Set();
    for(let idx=0;idx<offers.length;idx++){
      const o=offers[idx];
      if(!o||!Number.isInteger(+o.i)||+o.i<=0)continue;
      if(D?.species?.sp?.[+o.i]?.L||C.isLegend?.(+o.i))continue;
      if(D?.bloc?.sp&&!D.bloc.sp[+o.i])continue;
      const lv=Math.round(clamp(o.l??o.level??100,1,100));
      const rk=Math.round(clamp(o.r??o.rank??0,0,5));
      const sy=o.s||o.shiny?1:0;
      const sb=sy?Math.round(clamp(o.sb??10,0,20)):0;
      const tr=Math.round(clamp(o.tier??0,0,4));
      const bonus=Number.isFinite(+o.bonus)?clamp(+o.bonus,0,15):FRIENDS_BONUS[tr];
      const taste=o.taste||'';
      const sig=o.i+'|'+lv+'|'+rk+'|'+sy+'|'+sb+'|'+bonus+'|'+taste;
      if(seen.has(sig))continue;
      seen.add(sig);
      const guest={u:o.key||('loan584-'+idx),i:+o.i,l:lv,r:rk,s:sy,borrowed:true,statMult:1+bonus/100,...(sy?{sb}:{}),...(taste?{taste}:{})};
      const trialTeam=[...fixedMembers,guest];
      if(C.teamLegal&&!C.teamLegal(trialTeam,rule))continue;
      uniqueOffers.push({offer:{...o,i:+o.i,l:lv,r:rk,s:sy,sb,tier:tr,bonus,taste},guest,trialTeam});
    }

    let baseRes=null,screened=[],ranked=[];
    const opt=isDaily?{daily472:true}:null;
    try{
      if(!isDaily&&mode!=='chapter'&&typeof C.setBattleMode==='function'){
        C.setTiers?.(snap||null);
        C.setBattleMode(+bid,tier,chroma);
      }
      const curTeam=baseSlots.map((s,k)=>toSimMember(s,k)).filter(Boolean);
      if(curTeam.length){
        const br=C.bossWin(+bid,curTeam,shObj,fullN,opt);
        if(br&&!br.invalid)baseRes={win:br.win||0,dealt:br.dealt||0};
      }
      // Stage 1: Fast 128-trial screen across unique legal offers
      for(const item of uniqueOffers){
        const r=C.bossWin(+bid,item.trialTeam,shObj,screenN,opt?{...opt,trialSeed:584101}:{trialSeed:584101});
        if(r&&!r.invalid)screened.push({...item,sWin:r.win||0,sDealt:r.dealt||0});
      }
      screened.sort((a,b)=>(b.sWin-a.sWin)||(b.sDealt-a.sDealt));
      // Stage 2: Full-N verification on top 8 finalists only
      const finalists=screened.slice(0,Math.max(topK+3,8));
      for(const item of finalists){
        const r=C.bossWin(+bid,item.trialTeam,shObj,fullN,opt);
        if(r&&!r.invalid){
          ranked.push({
            offer:item.offer,
            win:r.win||0,
            dealt:r.dealt||0,
            deltaWin:baseRes?(r.win||0)-baseRes.win:0
          });
        }
      }
      ranked.sort((a,b)=>(b.win-a.win)||(b.dealt-a.dealt));
    }finally{
      try{if(snap&&C.ensureTiers)C.ensureTiers(snap);else C.setTiers?.(snap||null)}catch(_){swallow584('boss.tiers',_)}
    }
    return {
      ok:true,
      base:baseRes,
      ranked:ranked.slice(0,topK),
      stats:{raw:offers.length,unique:uniqueOffers.length,screened:screened.length,verified:Math.min(screened.length,Math.max(topK+3,8)),ms:performance.now()-t0}
    };
  }

  // Extract known borrowed mons from current snapshot (offline fallback when live friends list unavailable)
  function snapshotLoanCards(snap){
    const out=[],seen=new Set();
    const copies=snap?.ugLend440?.copies;
    if(copies&&typeof copies==='object'){
      for(const [k,c] of Object.entries(copies)){
        if(!c||!Number.isInteger(+c.i))continue;
        const key='snap:'+k;
        if(seen.has(key))continue;seen.add(key);
        const tier=Math.round(clamp(c.tier??0,0,4));
        const bonus=Number.isFinite(+c.bonus)?clamp(+c.bonus,0,15):FRIENDS_BONUS[tier];
        out.push({key,i:+c.i,l:Math.round(clamp(c.l??100,1,100)),r:Math.round(clamp(c.r??0,0,5)),s:c.s?1:0,sb:c.sb??10,tier,bonus,source:'存档记录'});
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
    baseline:null,
    lastResult:null,
    loanRank:null,
    friends:[],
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

  function makeLoanSlot(card){
    if(!card)return null;
    const tier=Math.round(clamp(card.tier??0,0,4));
    const bonus=Number.isFinite(+card.bonus)?clamp(+card.bonus,0,15):FRIENDS_BONUS[tier];
    return {
      uid:card.key||('loan-'+card.i),species:+card.i,level:+card.l||100,rank:+card.r||0,shiny:!!card.s,
      taste:card.taste||'',origTaste:card.taste||'',b:[],
      borrowed:true,tier,bonus,sb:card.s?Math.round(clamp(card.sb??10,0,20)):10,
      source:card.source||'好友借宠',
      orig:{species:+card.i,level:+card.l||100,rank:+card.r||0,shiny:!!card.s,taste:card.taste||'',tier,bonus,sb:card.sb??10}
    };
  }

  let mergedLoanMemo617=null;
  function getMergedLoans(snap){
    const friendsRef=state.friends||null,copiesRef=snap?.ugLend440?.copies||null;
    if(mergedLoanMemo617&&mergedLoanMemo617.f===friendsRef&&mergedLoanMemo617.c===copiesRef)return mergedLoanMemo617.out;
    const map=new Map(),seenSig=new Set();
    for(const c of friendsRef||[]){
      const item={...c,source:c.source||'在线好友'};
      map.set(c.key||('f:'+c.i+':'+c.l+':'+c.r+':'+c.s+':'+c.bonus),item);
      seenSig.add(item.i+':'+item.l+':'+item.r+':'+item.s+':'+item.bonus);
    }
    for(const c of snapshotLoanCards(snap)){
      const sig=c.i+':'+c.l+':'+c.r+':'+c.s+':'+c.bonus;
      if(!seenSig.has(sig)){seenSig.add(sig);map.set('snap:'+sig,c)}
    }
    const out=[...map.values()];
    mergedLoanMemo617={f:friendsRef,c:copiesRef,out};
    return out;
  }

  function fillRecommended(ctx,entry){
    const {SNAP,C,D,SH,bossPlanFor,bossRule,monBy}=ctx;
    if(!entry||!SNAP)return;
    const elite=state.mode!=='normal'&&state.mode!=='chapter'&&state.mode!=='daily'?1:0;
    const rule=ruleOf(entry,state.mode,C);
    let team=[];
    try{
      const cached=typeof bossPlanFor==='function'?bossPlanFor(entry.bid,6,rule,elite):null;
      if(cached?.team?.length)team=cached.team.map(m=>typeof m==='string'?monBy(m):m).filter(Boolean);
    }catch(_){swallow584('boss.recommend',_)}
    if(!team.length&&C?.bossTeam){
      try{
        const pool=(SNAP.mons||[]).filter(m=>m&&!m.borrowed&&D?.bloc?.sp?.[m.i]);
        const [tier,chroma]=modeToTierChroma(state.mode);
        if(state.mode!=='daily'&&state.mode!=='chapter')C.setBattleMode?.(entry.bid,tier,chroma);
        const q=C.bossTeam(entry.bid,pool,SH,6,[],rule);
        if(q?.team?.length)team=q.team.map(x=>x.m||x).filter(Boolean);
      }catch(_){swallow584('boss.recommend',_)}
      finally{try{C.ensureTiers?.(SNAP)}catch(_){swallow584('boss.tiers',_)}}
    }
    state.slots=[0,1,2,3,4,5].map(i=>team[i]?makeOwnSlot(team[i]):null);
    state.loanRank=null;
  }

  function fillSavedZoneTeam(ctx,entry){
    const {SNAP,C,monBy}=ctx;
    if(!entry||!SNAP)return false;
    const zid=entry.raidKey?9000000+Number(entry.bid):C.bossZone?.(entry.bid);
    const ids=SNAP.eventTeams?.['zone:'+zid];
    if(!Array.isArray(ids)||!ids.length)return false;
    const team=C.zoneTeam164?C.zoneTeam164(SNAP,ids,entry.bid,state.mode!=='normal'?1:0):ids.map(u=>monBy(u)).filter(Boolean);
    if(!team.length)return false;
    state.slots=[0,1,2,3,4,5].map(i=>{
      const m=team[i];if(!m)return null;
      if(m.borrowed){
        const bonus=Math.round(((m.statMult||1)-1)*100);
        const tier=Math.max(0,FRIENDS_BONUS.indexOf(bonus));
        return makeLoanSlot({key:String(m.u),i:m.i,l:m.l,r:m.r,s:m.s,sb:m.sb??10,tier,bonus,taste:m.taste,source:'已借入'});
      }
      return makeOwnSlot(m);
    });
    state.loanRank=null;
    return true;
  }

  function requestLiveFriends(ctx,onUpdate,force=false){
    if(state.friendsStatus==='loading')return;
    state.friendsStatus='loading';
    const done=cards=>{
      if(Array.isArray(cards)&&cards.length){
        state.friends=cards;
        state.friendsStatus='ready';
      }else{
        state.friendsStatus='offline';
      }
      onUpdate?.();
    };
    let settled=false,onMsg=null;
    const cleanup=()=>{
      if(onMsg){G.removeEventListener('message',onMsg);onMsg=null}
      clearTimeout(timer);
    };
    const finish=cards=>{if(!settled){settled=true;cleanup();done(cards)}};
    const tryRuntimeBridge=()=>{
      const B=G.browser||G.chrome;
      if(typeof B?.runtime?.sendMessage!=='function'){finish(null);return}
      try{
        const p=B.runtime.sendMessage({pcp:'readFriendsAnyTab584'});
        if(p&&typeof p.then==='function'){
          p.then(res=>finish(res?.ok?res.cards:null),()=>finish(null));
        }else finish(null);
      }catch(_){swallow584('boss.friends.bridge',_);finish(null)}
    };
    const timer=setTimeout(()=>finish(null),2400);
    // Path 1: Embedded in game iframe -> ask parent game.js via postMessage, fallback to runtime bridge
    if(G.parent&&G.parent!==G&&G.PCP_TK){
      onMsg=e=>{
        if(e.source!==G.parent||!e.data||e.data.pcp!=='friends584'||e.data.tk!==G.PCP_TK)return;
        if(onMsg){G.removeEventListener('message',onMsg);onMsg=null}
        if(e.data.ok&&Array.isArray(e.data.cards)&&e.data.cards.length){finish(e.data.cards);return}
        tryRuntimeBridge();
      };
      G.addEventListener('message',onMsg);
      try{G.parent.postMessage({pcp:'request-friends584',tk:G.PCP_TK,force:!!force},'*')}
      catch(_){swallow584('boss.friends.post',_);if(onMsg){G.removeEventListener('message',onMsg);onMsg=null}tryRuntimeBridge()}
      return;
    }
    // Path 2: Standalone extension tab -> ask background worker to read open game tab
    tryRuntimeBridge();
  }

  function openWith(ctx,bid,mode,team){
    const list=listBosses(ctx.D,ctx.C,ctx.SNAP,ctx.nm);
    const entry=list.find(x=>x.bid===+bid)||list[0];
    if(!entry)return;
    state.owner=ctx.PCP?.ugOwner?.(ctx.SNAP)||'';
    state.bid=entry.bid;
    state.mode=mode&&entry.modes.includes(mode)?mode:entry.defaultMode;
    state.loanRank=null;
    if(Array.isArray(team)&&team.length){
      state.slots=[0,1,2,3,4,5].map(i=>{
        const m=team[i];if(!m)return null;
        if(m.borrowed){
          const bonus=Math.round(((m.statMult||1)-1)*100);
          return makeLoanSlot({key:String(m.u),i:m.i,l:m.l,r:m.r,s:m.s,sb:m.sb??10,tier:Math.max(0,FRIENDS_BONUS.indexOf(bonus)),bonus,taste:m.taste,source:'已借入'});
        }
        return makeOwnSlot(m);
      });
    }else if(!fillSavedZoneTeam(ctx,entry)){
      fillRecommended(ctx,entry);
    }
    const r=simulateTeam({bid:entry.bid,mode:state.mode,entry,slots:state.slots,snap:ctx.SNAP,C:ctx.C,D:ctx.D,sh:ctx.SH,samples:state.samples});
    state.lastResult=r;
    state.baseline=r.ok?{win:r.win,dealt:r.dealt}:null;
  }

  function ensureInit(ctx){
    const owner=ctx.PCP?.ugOwner?.(ctx.SNAP)||'';
    const list=listBosses(ctx.D,ctx.C,ctx.SNAP,ctx.nm);
    if(!list.length)return null;
    if(state.owner!==owner||!state.bid||!list.some(x=>x.bid===state.bid)){
      state.owner=owner;
      state.friends=[];
      state.friendsStatus='idle';
      const first=list[0];
      state.bid=first.bid;
      state.mode=first.defaultMode;
      if(!fillSavedZoneTeam(ctx,first))fillRecommended(ctx,first);
      const r=simulateTeam({bid:first.bid,mode:state.mode,entry:first,slots:state.slots,snap:ctx.SNAP,C:ctx.C,D:ctx.D,sh:ctx.SH,samples:state.samples});
      state.lastResult=r;
      state.baseline=r.ok?{win:r.win,dealt:r.dealt}:null;
    }
    return list.find(x=>x.bid===state.bid)||list[0];
  }

  let ownChoiceMemo617=null,spChoiceMemo617=null;
  function ownChoices(ctx,query){
    const {SNAP,D,nm}=ctx;
    const q=(query||'').trim().toLowerCase();
    const monsRef=SNAP?.mons||null,spRef=D?.bloc?.sp||null;
    let sorted;
    if(ownChoiceMemo617&&ownChoiceMemo617.m===monsRef&&ownChoiceMemo617.s===spRef){
      sorted=ownChoiceMemo617.sorted;
    }else{
      sorted=(monsRef||[]).filter(m=>m&&!m.borrowed&&spRef?.[m.i])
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
    if(slot.borrowed&&slot.bonus!==slot.orig.bonus)d.push('友谊+'+slot.bonus+'%');
    return d.join(' · ');
  }

  function renderResultHtml(r,entry){
    if(!r||!r.ok){
      return `<div class="bc584-res bc584-empty"><b>${esc(r?.err||'请至少放入 1 只宝可梦开始计算')}</b></div>`;
    }
    const pct=(r.win*100).toFixed(1)+'%';
    const lo=(r.ci[0]*100).toFixed(1)+'%',hi=(r.ci[1]*100).toFixed(1)+'%';
    const cls=r.win>=0.85?'ok':r.win>=0.5?'mid':'bad';
    let deltaHtml='';
    if(state.baseline){
      const d=(r.win-state.baseline.win)*100;
      if(Math.abs(d)>=0.05){
        deltaHtml=`<span class="bc584-delta ${d>0?'up':'dn'}">${d>0?'+':''}${d.toFixed(1)}% ${d>0?'↑':'↓'}</span>`;
      }else deltaHtml='<span class="bc584-delta eq">和对照队一样</span>';
    }
    const meta=[
      `95% 区间 ${lo}–${hi}`,
      `均伤 ${Math.min(100,r.dealt*100).toFixed(1)}%`,
      r.meanTurns?`均 ${r.meanTurns.toFixed(1)} 回合`:'',
      r.aura&&Math.abs(r.aura-1)>0.005?`光环 ×${r.aura.toFixed(2)}`:'',
      `${r.samples} 场 · ${Math.round(r.ms)}ms`
    ].filter(Boolean).join(' · ');
    const warn=r.issues?.length?`<div class="bc584-warn">⚠️ ${r.issues.map(esc).join('；')}</div>`:'';
    return `<div class="bc584-res ${cls}">
      <div class="bc584-res-top">
        <div class="bc584-win"><b>${pct}</b>${deltaHtml}</div>
        <div class="bc584-meta"><small>${esc(entry?.title||'')} · ${esc(MODE_LABELS[state.mode]||state.mode)}</small><span>${esc(meta)}</span></div>
      </div>
      ${warn}
    </div>`;
  }

  function renderLoanRankHtml(ctx){
    const lr=state.loanRank;
    if(!lr)return '';
    if(!lr.ranked.length){
      return `<div class="bc584-rank"><small>未找到可提升或合法的好友借宠（已筛 ${lr.stats.raw} 张）。</small></div>`;
    }
    const {nm,sprImg}=ctx;
    const rows=lr.ranked.map((x,i)=>{
      const o=x.offer,d=x.deltaWin*100;
      const dTxt=Math.abs(d)>=0.05?`（${d>0?'+':''}${d.toFixed(1)}%）`:'';
      return `<button type="button" class="bc584-rank-item" data-bc584-apply-loan="${i}">
        ${sprImg?sprImg(o.i,!!o.s,'sm'):''}
        <span><b>${esc(nm(o.i))}${o.s?'✨':''}</b> <small>Lv.${o.l} ${o.r}阶 · 友谊+${o.bonus}%${o.s?' · sb '+o.sb+'%':''}</small></span>
        <strong class="${x.win>=0.8?'ok':x.win>=0.5?'mid':'bad'}">${(x.win*100).toFixed(1)}%${esc(dTxt)}</strong>
      </button>`;
    }).join('');
    return `<div class="bc584-rank">
      <div class="bc584-rank-h"><b>🤝 最优好友借宠 Top ${lr.ranked.length}</b><small>去重 ${lr.stats.raw}→${lr.stats.unique} 组 · ${Math.round(lr.stats.ms)}ms · 点击直接装入借宠槽</small></div>
      <div class="bc584-rank-list">${rows}</div>
    </div>`;
  }

  function renderSlots(ctx){
    // Reuse identical option lists only within one grid render. Each slot
    // keeps its selection and its own search, even if two species coincide.
    const lists=new Map();
    return [0,1,2,3,4,5].map(i=>renderSlotHtml(ctx,i,lists)).join('');
  }
  function renderSlotHtml(ctx,idx,lists){
    const {nm,sprImg,SNAP}=ctx;
    const slot=state.slots[idx];
    const loans=getMergedLoans(SNAP);
    const q=state.slotQuery[idx]||'';
    const isLoan=!!slot?.borrowed;
    const poolMode=state.slotPoolMode[idx]||'own';
    const diff=slotDiffNote(slot);
    let pickerHtml='';
    if(isLoan){
      const loanOpts=loans.filter(c=>!q||(nm(c.i)||'').toLowerCase().includes(q.toLowerCase())||String(c.i)===q)
        .map((c,li)=>`<option value="loan:${li}"${slot.uid===c.key?' selected':''}>[${esc(c.source||'好友')}] ${esc(nm(c.i))}${c.s?'✨':''} Lv.${c.l} ${c.r}阶 (+${c.bonus}%${c.s?'/sb'+c.sb+'%':''})</option>`).join('');
      const spOpts=allSpeciesChoices(ctx,q,true).map(id=>`<option value="sp:${id}"${slot.species===id&&!loans.some(c=>c.key===slot.uid)?' selected':''}>${esc(nm(id))} (#${id})</option>`).join('');
      pickerHtml=`<div class="bc584-pick-row">
        <input type="search" class="bc584-q" data-bc584-q="${idx}" value="${esc(q)}" placeholder="搜好友借宠或物种名" aria-label="槽位${idx+1}搜索">
        <select class="bc584-sel" data-bc584-pick="${idx}" aria-label="槽位${idx+1}选择借宠">
          <option value="">-- 选好友借宠 / 任意物种 --</option>
          ${loanOpts?`<optgroup label="可用好友借宠 (${loans.length})">${loanOpts}</optgroup>`:''}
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
      pickerHtml=`<div class="bc584-pick-row">
        <input type="search" class="bc584-q" data-bc584-q="${idx}" value="${esc(q)}" placeholder="搜自己盒子宝可梦" aria-label="槽位${idx+1}搜索">
        <select class="bc584-sel" data-bc584-pick="${idx}" aria-label="槽位${idx+1}选择自有宠">
          <option value="">-- 空槽位 --</option>${curExtra}${ownOpts}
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
      ${isLoan?`<label>友谊<select data-bc584-tier="${idx}">${FRIENDS_BONUS.map((b,ti)=>`<option value="${ti}"${slot.tier===ti?' selected':''}>${ti}档 +${b}%</option>`).join('')}</select></label>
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
      ${statsHtml}
      ${diff?`<div class="bc584-diff">${esc(diff)}</div>`:''}
    </div>`;
  }

  function renderPage(ctx){
    const entry=ensureInit(ctx);
    if(!entry)return '<section class="card"><h3>🧮 BOSS 胜率计算器</h3><p class="sub">等待游戏同步存档与首领数据…</p></section>';
    const list=listBosses(ctx.D,ctx.C,ctx.SNAP,ctx.nm);
    const bq=(state.bossQuery||'').trim().toLowerCase();
    const filtered=bq?list.filter(b=>b.title.toLowerCase().includes(bq)||String(b.bid)===bq||b.cat.includes(bq)):list;
    const byCat=new Map();
    for(const b of filtered){if(!byCat.has(b.cat))byCat.set(b.cat,[]);byCat.get(b.cat).push(b)}
    const bossOpts=[...byCat.entries()].map(([cat,arr])=>
      `<optgroup label="${esc(cat)} (${arr.length})">${arr.map(b=>`<option value="${b.bid}"${b.bid===entry.bid?' selected':''}>${esc(b.title)}</option>`).join('')}</optgroup>`
    ).join('');
    const modeOpts=entry.modes.map(m=>`<option value="${m}"${m===state.mode?' selected':''}>${esc(MODE_LABELS[m]||m)}</option>`).join('');
    const loans=getMergedLoans(ctx.SNAP);
    const friendNote=state.friendsStatus==='ready'?`已同步 ${state.friends.length} 张在线好友借宠`:
      state.friendsStatus==='loading'?'正在读取在线好友借宠…':
      loans.length?`已读入 ${loans.length} 张借宠（点刷新同步最新好友）`:'离线模式 · 可点刷新同步好友或直接自选任意借宠';

    // Recompute if stale
    if(!state.lastResult){
      state.lastResult=simulateTeam({bid:entry.bid,mode:state.mode,entry,slots:state.slots,snap:ctx.SNAP,C:ctx.C,D:ctx.D,sh:ctx.SH,samples:state.samples});
      if(!state.baseline&&state.lastResult.ok)state.baseline={win:state.lastResult.win,dealt:state.lastResult.dealt};
    }

    return `<section class="card bc584-wrap" id="bc584-root" data-bc584="1">
      <div class="bc584-head">
        <h3>🧮 BOSS 队伍胜率计算器</h3>
        <small>复用官方同源战斗模拟器 · 自由组合自有宠与好友借宠，6 个槽位每项参数可单独微调</small>
      </div>
      <div class="bc584-target">
        <input type="search" id="bc584-bq" value="${esc(state.bossQuery)}" placeholder="筛选首领名/编号" aria-label="筛选首领">
        <select id="bc584-boss" aria-label="选择目标首领">${bossOpts||`<option value="${entry.bid}">${esc(entry.title)}</option>`}</select>
        <select id="bc584-mode" aria-label="选择难度阶段">${modeOpts}</select>
        <select id="bc584-samples" aria-label="模拟场次">
          <option value="400"${state.samples===400?' selected':''}>快算 400 场</option>
          <option value="2000"${state.samples===2000?' selected':''}>标准 2,000 场</option>
          <option value="4000"${state.samples===4000?' selected':''}>精算 4,000 场</option>
        </select>
      </div>
      <div class="bc584-bar">
        <button type="button" class="chip" data-bc584-act="fill-rec">📋 填入推荐队</button>
        <button type="button" class="chip" data-bc584-act="fill-saved">🎮 填入游戏预设队</button>
        <button type="button" class="chip" data-bc584-act="rank-loans">🤝 自动挑最强借宠</button>
        <button type="button" class="chip" data-bc584-act="refresh-friends">↻ 刷新好友借宠</button>
        <button type="button" class="chip" data-bc584-act="set-base">📌 用这队作对照</button>
        <button type="button" class="chip" data-bc584-act="reset-orig">🔄 还原原参数</button>
        <button type="button" class="chip primary" data-bc584-act="recalc">⚡ 立即重算</button>
      </div>
      <div class="bc584-fstatus" id="bc584-fstatus">${esc(friendNote)}</div>
      <div id="bc584-res-host">${renderResultHtml(state.lastResult,entry)}</div>
      <div id="bc584-rank-host">${renderLoanRankHtml(ctx)}</div>
      <div class="bc584-grid" id="bc584-grid">
        ${renderSlots(ctx)}
      </div>
    </section>`;
  }

  let debounceTimer=0;
  function invalidateRanking(root){
    state.loanRank=null;
    const host=root?.querySelector('#bc584-rank-host');
    if(host?.firstChild)host.replaceChildren();
  }
  function recompute(ctx,root,immediate=false){
    invalidateRanking(root);
    clearTimeout(debounceTimer);
    const run=()=>{
      const list=listBosses(ctx.D,ctx.C,ctx.SNAP,ctx.nm);
      const entry=list.find(x=>x.bid===state.bid)||list[0];
      if(!entry)return;
      state.lastResult=simulateTeam({bid:entry.bid,mode:state.mode,entry,slots:state.slots,snap:ctx.SNAP,C:ctx.C,D:ctx.D,sh:ctx.SH,samples:state.samples});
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
    const grid=root?.querySelector('#bc584-grid');
    if(grid)grid.innerHTML=renderSlots(ctx);
  }

  function bindEvents(root,ctx){
    if(!root||root.__bc584Bound)return;
    root.__bc584Bound=1;
    // Trigger one non-blocking live friends fetch on first mount
    if(state.friendsStatus==='idle'){
      requestLiveFriends(ctx,()=>{
        const stEl=root.querySelector('#bc584-fstatus');
        if(stEl){
          const loans=getMergedLoans(ctx.SNAP);
          stEl.textContent=state.friendsStatus==='ready'?`已同步 ${state.friends.length} 张在线好友借宠`:
            loans.length?`已读入 ${loans.length} 张借宠（点刷新同步最新好友）`:'离线模式 · 可直接自选任意物种作为借宠模拟';
        }
        // Refresh any loan slots so newly loaded friend options appear immediately
        for(let i=0;i<6;i++)if(state.slots[i]?.borrowed)refreshSlot(ctx,root,i);
      });
    }

    root.addEventListener('input',e=>{
      const t=e.target;if(!t)return;
      if(t.id==='bc584-bq'){
        state.bossQuery=t.value;
        const list=listBosses(ctx.D,ctx.C,ctx.SNAP,ctx.nm);
        const q=state.bossQuery.trim().toLowerCase();
        const filtered=q?list.filter(b=>b.title.toLowerCase().includes(q)||String(b.bid)===q||b.cat.includes(q)):list;
        const sel=root.querySelector('#bc584-boss');
        if(sel){
          const byCat=new Map();
          for(const b of filtered){if(!byCat.has(b.cat))byCat.set(b.cat,[]);byCat.get(b.cat).push(b)}
          sel.innerHTML=[...byCat.entries()].map(([cat,arr])=>
            `<optgroup label="${esc(cat)} (${arr.length})">${arr.map(b=>`<option value="${b.bid}"${b.bid===state.bid?' selected':''}>${esc(b.title)}</option>`).join('')}</optgroup>`
          ).join('')||`<option value="${state.bid}">无匹配首领</option>`;
        }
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
        const list=listBosses(ctx.D,ctx.C,ctx.SNAP,ctx.nm);
        const entry=list.find(x=>x.bid===bid);
        if(!entry)return;
        state.bid=entry.bid;
        state.mode=entry.defaultMode;
        state.loanRank=null;
        const modeSel=root.querySelector('#bc584-mode');
        if(modeSel)modeSel.innerHTML=entry.modes.map(m=>`<option value="${m}"${m===state.mode?' selected':''}>${esc(MODE_LABELS[m]||m)}</option>`).join('');
        if(!fillSavedZoneTeam(ctx,entry))fillRecommended(ctx,entry);
        refreshAllSlots(ctx,root);
        recompute(ctx,root,true);
        if(state.lastResult?.ok)state.baseline={win:state.lastResult.win,dealt:state.lastResult.dealt};
        const rh=root.querySelector('#bc584-rank-host');if(rh)rh.innerHTML='';
        return;
      }
      if(t.id==='bc584-mode'){
        state.mode=t.value;
        state.loanRank=null;
        recompute(ctx,root,true);
        if(state.lastResult?.ok)state.baseline={win:state.lastResult.win,dealt:state.lastResult.dealt};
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
          const uid=val.slice(4),m=ctx.monBy(uid);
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
      const list=listBosses(ctx.D,ctx.C,ctx.SNAP,ctx.nm);
      const entry=list.find(x=>x.bid===state.bid)||list[0];
      if(btn.dataset.bc584Act){
        const act=btn.dataset.bc584Act;
        if(act==='fill-rec'){
          fillRecommended(ctx,entry);refreshAllSlots(ctx,root);recompute(ctx,root,true);
          if(state.lastResult?.ok)state.baseline={win:state.lastResult.win,dealt:state.lastResult.dealt};
        }else if(act==='fill-saved'){
          if(fillSavedZoneTeam(ctx,entry)){
            refreshAllSlots(ctx,root);recompute(ctx,root,true);
            if(state.lastResult?.ok)state.baseline={win:state.lastResult.win,dealt:state.lastResult.dealt};
          }else{
            const stEl=root.querySelector('#bc584-fstatus');
            if(stEl)stEl.textContent='当前存档里该首领暂无预设出战队，可点「填入推荐队」';
          }
        }else if(act==='refresh-friends'){
          state.friendsStatus='idle';
          const stEl=root.querySelector('#bc584-fstatus');if(stEl)stEl.textContent='正在读取在线好友借宠…';
          requestLiveFriends(ctx,()=>{
            const loans=getMergedLoans(ctx.SNAP);
            if(stEl)stEl.textContent=state.friendsStatus==='ready'?`已同步 ${state.friends.length} 张在线好友借宠`:
              loans.length?`未连上在线好友，使用存档内 ${loans.length} 张借宠`:'未检测到打开的游戏好友列表，可自由选择任意物种模拟借宠';
            for(let i=0;i<6;i++)if(state.slots[i]?.borrowed)refreshSlot(ctx,root,i);
          },true);
        }else if(act==='rank-loans'){
          const loans=getMergedLoans(ctx.SNAP);
          const loanIdx=Math.max(0,state.slots.findIndex(s=>s?.borrowed));
          const targetSlot=state.slots.some(s=>s?.borrowed)?loanIdx:(state.slots.findIndex(s=>!s)>=0?state.slots.findIndex(s=>!s):5);
          state.loanRank=rankLoans({bid:entry.bid,mode:state.mode,entry,slots:state.slots,loanSlotIdx:targetSlot,offers:loans,snap:ctx.SNAP,C:ctx.C,D:ctx.D,sh:ctx.SH,samples:Math.min(state.samples,1000),topK:5});
          state.loanRank.targetSlot=targetSlot;
          const rh=root.querySelector('#bc584-rank-host');if(rh)rh.innerHTML=renderLoanRankHtml(ctx);
        }else if(act==='set-base'){
          if(state.lastResult?.ok){state.baseline={win:state.lastResult.win,dealt:state.lastResult.dealt};recompute(ctx,root,true)}
        }else if(act==='reset-orig'){
          for(let i=0;i<6;i++){
            const s=state.slots[i];if(!s?.orig)continue;
            s.species=s.orig.species;s.level=s.orig.level;s.rank=s.orig.rank;s.shiny=s.orig.shiny;
            s.taste=s.orig.taste||'';s.preview=null;
            if(s.borrowed){s.tier=s.orig.tier??0;s.bonus=s.orig.bonus??0;s.sb=s.orig.sb??10}
          }
          refreshAllSlots(ctx,root);recompute(ctx,root,true);
        }else if(act==='recalc'){
          recompute(ctx,root,true);
        }
        return;
      }
      if(btn.dataset.bc584ApplyLoan!=null){
        const pick=state.loanRank?.ranked?.[+btn.dataset.bc584ApplyLoan];
        if(!pick)return;
        const idx=state.loanRank.targetSlot??5;
        state.slots[idx]=makeLoanSlot(pick.offer);
        refreshSlot(ctx,root,idx);
        recompute(ctx,root,true);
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
    toSimMember,checkLegal,simulateTeam,rankLoans,snapshotLoanCards,
    openWith,renderPage,bindEvents,
    _state:state
  };
})(typeof globalThis!=='undefined'?globalThis:window);
