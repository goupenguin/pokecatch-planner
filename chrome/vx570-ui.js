/* v4.3.0 Modular UI & Smart Assistants (VX570):
   1. Home 5-Row Daily Readiness Cockpit (dailyCockpit)
   2. Inventory-Aware Endgame Top 3 ROI Strip (endgameStockRoi)
   3. Missing-Dex Optimal Acquisition Channel Badges (dexChannel)
   4. Read-Only Smart World Trade Listing Advisor Top 5 (tradeListingAdvisor)
   5. Settings Quick-5 Hub + Pref Export/Import + Cloud vs Local Read-Only Diff Bar (settingsQuickHub)
*/
(function(G){
'use strict';

const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const T_SHORT = { atk: '红·辣', spa: '蓝·涩', def: '黄·酸', spd: '绿·苦', spe: '粉·甜' };
const T_ITEM = { atk: 'taste-spicy', spa: 'taste-dry', def: 'taste-sour', spd: 'taste-bitter', spe: 'taste-sweet' };
const TYPE_ZH = { normal:'一般', fire:'火', water:'水', electric:'电', grass:'草', ice:'冰', fighting:'格斗', poison:'毒', ground:'地面', flying:'飞行', psychic:'超能力', bug:'虫', rock:'岩石', ghost:'幽灵', dragon:'龙', dark:'恶', steel:'钢', fairy:'妖精' };

const PREF_ALLOWLIST = [
  'pcp-pref', 'pcp-dexf', 'pcp-boxf', 'pcp-boxsort', 'pcp-render74', 'pcp-game-boost579', 'pcpHudOp', 'pcpHud220',
  'pcpHudMini', 'pcp-goal', 'pcp-skin', 'pcp-zoom', 'pcp-text224', 'pcp-fit', 'pcp-ug-start',
  'pcp-shiny-goal679', 'pcp-trade-prot679'
];

/* ---------- 1. Inventory-Aware Endgame Top 3 ROI ---------- */
const stockCache638 = new WeakMap();
// Never mark a plan as affordable from the number of Rare Candies alone.
// Only cost the shortlist. The score before pricing is an upper bound.
function stockQuote638(x, snap, reserve=0, prior=null){
  const m=x.m, C=G.PCC, items=snap?.items;
  const need=x.fill||0, rb=x.rainbow||0;
  const colorOk=!need||Number(items?.[T_ITEM[x.plus]])>=need;
  const rainbowOk=!rb||Number(items?.['mystery-candy'])>=rb;
  const hasOtherPartial=!!(x.other&&!x.other.full);
  const canFinishTasteNow=!hasOtherPartial&&!x.unknownTaste638&&colorOk&&rainbowOk;
  const busy=m?.w&&m.w!=='box'&&m.w!=='team';
  const valid=Number.isInteger(m?.l)&&m.l>=1&&m.l<=100&&Number.isInteger(m.r)&&m.r>=0&&m.r<=5;
  const done=valid&&m.r===5&&m.l===100;
  const price=done?{short:0,rare:0,missing:0}:valid&&items&&C?.trainingPrice172?.([m],snap,reserve);
  let split;
  if(price?.missing>0&&!price.short&&!busy&&canFinishTasteNow&&prior?.paid&&C.rankPlan726&&C.gemKeys(prior.x.m.i,undefined,snap).length>1&&
      C.gemKeys(m.i,undefined,snap).some(k=>prior.paid[k])){
    const bag={...snap.under.gems};
    for(const [k,n] of Object.entries(prior.paid))bag[k]=(+bag[k]||0)+n;
    const plan=C.rankPlan726([prior.x.m,m],bag,undefined,snap);
    if(plan&&plan.missing<price.missing){
      price.missing=plan.missing;
      split=plan;
    }
  }
  const readyNow=!!(!busy&&canFinishTasteNow&&price&&price.short===0&&(m.r===5||price.missing===0));
  const notes=[];
  if(busy)notes.push(m.w==='under'?'等地下队回来':m.w==='pension'?'还在培育屋':'外出中');
  if(!price)notes.push('先核对等级上限和背包');
  else{
    if(price.short>0){
      if(m.r===5&&price.rare>0&&!price.big&&!price.xl&&!price.m&&!price.s)
        notes.push('先练到 '+(100-price.rare)+' 级，再用 '+price.rare+' 颗神奇糖');
      notes.push('还差 '+Math.ceil(price.short).toLocaleString('zh-CN')+' 经验');
    }
    if(m.pickType735)notes.push('先选属性');
    else if(m.r<5&&price.missing!==0)notes.push(price.missing==null?'宝石待核对':'缺 '+price.missing+' 颗升阶宝石');
  }
  if(hasOtherPartial)notes.push('先决定是否保留原口味');
  else if(x.unknownTaste638)notes.push('口味用量待核对');
  else{
    if(!colorOk)notes.push('缺'+(T_SHORT[x.plus]||'口味')+'方块 '+(need-(+items?.[T_ITEM[x.plus]]||0))+' 个');
    if(!rainbowOk)notes.push('缺彩虹方块 '+(rb-(+items?.['mystery-candy']||0))+' 个');
  }
  const cost=price&&C?.candyText?.(price);
  const tag=readyNow?'材料够'+(cost?' · '+cost:''):(notes.join(' · ')||'材料待核对');
  const quote={x,readyNow,canFinishTasteNow,price,tag};
  if(split)quote.split726=split;
  return quote;
}
const stockItems641=['rare-candy','mystery-candy','exp-candy-big','exp-candy-xl','exp-candy-m','exp-candy-s',...Object.values(T_ITEM)];
function stockKey641(snap,reserve,queue=false){
  const it=snap.items||{};
  return JSON.stringify([!!snap.client640,reserve,snap.story?.unlocked,snap.story?.badges,snap.travelTo,snap.linkSide,
    snap.under?.gems,stockItems641.map(k=>it[k]),queue&&snap.candy?.run?.mons,queue&&snap.under?.slots?.map(s=>s?.mons)]);
}
function queueInput726(snap,reserve){
  if(!snap)return '';
  return stockKey641(snap,Math.max(0,Math.trunc(+reserve||0)),true);
}
function endgameStockRoi(summary, snap, reserve=0, boost=null, cacheKey=null, prior=null){
  if(!summary?.todo?.length||!snap)return [];
  reserve=Math.max(0,Math.trunc(+reserve||0));
  const stamp=cacheKey||stockKey641(snap,reserve);
  const prev=!boost&&!prior&&stockCache638.get(summary);
  if(prev?.snap===snap&&prev.stamp===stamp)return prev.out;
  const top=[],stock=snap.items||{};
  const freeRare=Math.max(0,(+stock['rare-candy']||0)-reserve);
  const noXp=!['big','xl','m','s'].some(k=>+stock['exp-candy-'+k]>0);
  for(const x of summary.todo){
    const levelGap=Math.max(0,100-(x.m?.l||0)),rankGap=Math.max(0,5-(x.m?.r||0));
    const base=(boost?.(x)||0)+(x.todayHit?.length?180:0)+x.total*18-rankGap*40-levelGap*.6-(x.rainbow||0)*12;
    if(top.length===3){
      const floor=top[2].roiScore;
      if(base+1300<=floor)continue;
      // A missing colour or reroll removes both bonuses. With zero XP
      // candies a rank reset always needs XP, even with unlimited rares.
      const taste=!(x.other&&!x.other.full||x.unknownTaste638)&&
        (!x.fill||+stock[T_ITEM[x.plus]]>=x.fill)&&(!x.rainbow||+stock['mystery-candy']>=x.rainbow);
      if(!taste&&base<=floor)continue;
      if(noXp&&(rankGap||levelGap>freeRare&&!x.m?.x)&&base+300<=floor)continue;
    }
    const entry=stockQuote638(x,snap,reserve,prior);
    entry.roiScore=base+(entry.readyNow?1000:0)+(entry.canFinishTasteNow?300:0);
    const i=top.findIndex(y=>y.roiScore<entry.roiScore);
    if(i>=0)top.splice(i,0,entry);
    else if(top.length<3)top.push(entry);
    if(top.length>3)top.pop();
  }
  if(!boost&&!prior)stockCache638.set(summary,{snap,stamp,out:top});
  return top;
}

// The only persistent fields are preferences and local keys for specific individuals.
// Neither a seed nor a raw UID goes into the preferences or the sync export.
const queueMemory641=new Map(),queueTemp641=new WeakMap(),queueIds641=new WeakMap();
G.addEventListener?.('storage',e=>{
  if(e.key?.startsWith('pcp-queue641-'))queueMemory641.delete(e.key);
  else if(!e.key)queueMemory641.clear();
});
const queueModes641=['auto','candy','bloc','ug','raid','tower'];
function queueId641(x){
  const m=x?.m;
  if(!m?.u||String(m.u).startsWith('f:'))return null;
  const hit=queueIds641.get(m);
  if(hit?.u===m.u&&hit.i===m.i&&hit.s===m.s)return hit.id;
  const id=G.PCP?.inputHash?.(JSON.stringify([String(m.u),m.i,!!m.s]))||null;
  if(id)queueIds641.set(m,{u:m.u,i:m.i,s:m.s,id});
  return id;
}
function queuePrefs641(snap){
  const P=G.PCP,owner=(snap?.seed?.id||snap?.seed?.since)&&P?.ugOwner?.(snap),day=P?.ugDate?.()||'';
  const key=owner?'pcp-queue641-'+owner:null;
  let raw=key?queueMemory641.get(key):queueTemp641.get(snap);
  if(!raw&&key)try{
    raw=JSON.parse(G.localStorage?.getItem(key)||'null');
    queueMemory641.set(key,raw||{});
  }catch(err){G.PCPD?.swallow?.('queue.read',err)}
  const ids=a=>Array.isArray(a)?[...new Set(a.filter(k=>typeof k==='string'&&/^[a-z0-9]{1,18}$/.test(k)))].slice(0,180):[];
  const state={day,limit:raw?.limit===1?1:2,focus:queueModes641.includes(raw?.focus)?raw.focus:'auto',
    follow:raw?.follow===true,paused:raw?.paused===true,pins:ids(raw?.pins),skip:day&&raw?.day===day?ids(raw?.skip):[],
    goals:day&&raw?.day===day&&Array.isArray(raw?.goals)?raw.goals.filter(g=>g&&Number.isSafeInteger(g.i)&&typeof g.id==='string'&&typeof g.s==='boolean'&&(g.plus===''||Object.hasOwn(T_ITEM,g.plus))).slice(0,2):[],
    watched:day&&raw?.day===day?ids(raw?.watched).slice(0,2):[],finished:day&&raw?.day===day?ids(raw?.finished).slice(0,2):[]};
  return {key,state,stamp:JSON.stringify(state)};
}
function changeQueue641(snap,op,x){
  const {key,state}=queuePrefs641(snap),id=queueId641(x);
  if(queueModes641.includes(op))state.focus=op;
  else if(op==='one'||op==='two')state.limit=op==='one'?1:2;
  else if(op==='pause'||op==='resume')state.paused=op==='pause';
  else if(op==='follow'||op==='unfollow')state.follow=op==='follow';
  else if(op==='restart'){state.watched=[];state.goals=[];state.finished=[]}
  else if(id){
    if(op==='pin'||op==='unpin')state.pins=state.pins.filter(k=>k!==id);
    if(op==='pin')state.pins.unshift(id);
    if(['pin','restore','skip'].includes(op))state.skip=state.skip.filter(k=>k!==id);
    if(op==='skip')state.skip.push(id);
  }else return;
  saveQueue641(snap,key,state);
}
function saveQueue641(snap,key,state){
  if(key){
    queueMemory641.set(key,state);
    try{G.localStorage?.setItem(key,JSON.stringify(state))}catch(err){G.PCPD?.swallow?.('queue.write',err)}
  }else if(snap)queueTemp641.set(snap,state);
}
function passengerPlan645(snap,q){
  if(!q?.follow||q.paused||!q.day||!snap?.seed||snap.lockOnly||!q.rows?.length&&!q.skip?.length)return null;
  const targets=(q.rows||[]).map(({x})=>({i:x.m.i,s:!!x.m.s,id:queueId641(x)}));
  return G.PCC?.passengerOrder645?.(snap,{day:q.day,owner:G.PCP.ugOwner(snap),targets,skip:q.skip})||null;
}
function passengerQueue645(snap,D,info,reserve){
  if(!snap||snap.lockOnly)return null;
  const prefs=queuePrefs641(snap);
  if(!prefs.state.follow||prefs.state.paused||!prefs.key)return null;
  const eg=G.PCEndgameView565;
  const sum=eg?.summarize?.(snap,D,G.PCC,{scope:eg.activeScope?.(),todayCandy:info?.candy?.type,todayBloc:info?.bloc?.boss});
  if(!sum)return null;
  return passengerPlan645(snap,trainingQueue641(sum,snap,reserve,prefs,eg.measured642(sum,snap,D,info)));
}
// Choose complete replay plans first. Never add two independent deltas,
// and never displace a user-pinned individual to make a pair fit.
function spend641(x,entry,left,gems,used,prior,snap){
  if(entry.split726){
    const {rows,left:balance}=entry.split726;
    Object.assign(gems,balance);
    prior.paid=rows[0].paid;
    prior.manual726=rows[0].manual;
    // The first member may need a different split to leave the advertised
    // minimum gap. Keep every gem of a blocked second member in the bag.
    if(!entry.readyNow){
      for(const [k,n] of Object.entries(rows[1].paid))gems[k]+=n;
    }else{
      entry.paid=rows[1].paid;
      if(rows[1].manual)entry.manual726=rows[1].manual;
    }
    delete entry.split726;
  }
  if(!entry.readyNow)return;
  function use(k,n){
    if(n>0){left[k]=Math.max(0,(+left[k]||0)-n);used[k]=(used[k]||0)+n}
  }
  for(const k of ['big','xl','m','s','rare'])use(k==='rare'?'rare-candy':'exp-candy-'+k,entry.price[k]);
  use(T_ITEM[x.plus],x.fill);use('mystery-candy',x.rainbow);
  if(x.m.r<5&&!entry.paid)entry.paid=G.PCC.reserveRanks(x.m,gems,undefined,snap).paid;
}
function remaining641(snap,left,gems){
  return {...snap,items:snap.items&&left,under:snap.under?.gems?{...snap.under,gems}:snap.under};
}
function measuredOrder642(plans,chosen,slots,q,snap,busy,reserve,prefix=null){
  const eligible=plans.filter(p=>(q.focus==='auto'||p.kind===q.focus)&&p.targets.length<=slots&&
    p.targets.every(x=>!q.skip.includes(queueId641(x))&&!busy.has(String(x.m.u))));
  const uid=x=>String(x.m.u);
  const base=chosen.slice(0,slots);
  let fallback;
  for(const p of eligible){
    const order=base.map(x=>p.targets.find(y=>uid(y)===uid(x))||x);
    for(const x of p.targets)if(!order.some(y=>uid(y)===uid(x)))order.push(x);
    if(order.length>slots)continue;
    // Keep the winning quote and its private balances. A second independent
    // mode can extend the first quote without charging the first member again.
    const seed=prefix&&order[0]===prefix.order[0]?prefix:null;
    const left={...(seed?.left||snap.items)},gems={...(seed?.gems||snap.under?.gems)},used={...seed?.used};
    const rows=seed?[{...seed.rows[0]}]:[];
    for(let i=rows.length;i<order.length;i++){
      const x=order[i],prior=rows[0]?.readyNow?rows[0]:null;
      const item=stockQuote638(x,prior?remaining641(snap,left,gems):snap,reserve,prior);
      item.prior=!!prior;item.pinned=q.pins.includes(queueId641(x));rows.push(item);
      spend641(x,item,left,gems,used,prior,snap);
    }
    const result={order,p,rows,left,gems,used};
    if(rows.every(r=>r.readyNow))return result;
    fallback??=result;
  }
  return fallback;
}

const sharedCache641=new WeakMap();
function trainingQueue641(summary,snap,reserve=0,prefs=queuePrefs641(snap),evidence=null,stock=queueInput726(snap,reserve)){
  const {key,state}=prefs,{pins,skip,limit,focus,paused}=state;
  reserve=Math.max(0,Math.trunc(+reserve||0));
  const stampFor=value=>stock+(evidence?.stamp||'')+JSON.stringify([key,value]);
  const stamp=stampFor(prefs.stamp);
  const hit=sharedCache641.get(summary);
  if(hit&&hit.snap===snap&&hit.stamp===stamp)return hit.q;
  const left={...snap?.items},gems={...snap?.under?.gems},used={},rows=[],skipped=[],waiting=[];
  const q={...state,rows,skipped,waiting,left,gems,used,reserve,spare:null};
  if(!summary||!snap)return q;
  // Missing or dispatched members never count as a completed goal.
  if(!paused&&state.watched.length&&summary.ownedMap)for(const g of state.goals){
    const m=summary.ownedMap.get(g.i+':'+Number(g.s))?.m;
    if(queueId641({m})!==g.id||!state.watched.includes(g.id)||m.l!==100||m.r!==5||
      g.plus&&!(m.taste?.up?.[g.plus]>=25-1e-6))continue;
    if(state.finished.length<2&&!state.finished.includes(g.id))state.finished.push(g.id);
  }
  if(!paused&&state.watched.length&&summary.done?.length){
    for(const x of summary.done){
      const id=queueId641(x);
      if(state.watched.includes(id)&&!state.goals.some(g=>g.id===id)&&!state.finished.includes(id)&&state.finished.length<2)state.finished.push(id);
    }
  }
  const slots=Math.max(0,limit-state.finished.length);
  const busy=new Set((snap.candy?.run?.mons||[]).map(String));
  for(const slot of snap.under?.slots||[])for(const uid of slot?.mons||[])busy.add(String(uid));
  const chosen=[],pool=[],byId=new Map(),seen=new Set();
  const measured=evidence?.plans||[];
  const extra=measured.filter(p=>focus==='auto'||p.kind===focus).flatMap(p=>p.targets).filter(x=>pins.includes(queueId641(x))||skip.includes(queueId641(x)));
  for(const x of extra.length?[...extra,...summary.todo]:summary.todo){
    const m=x.m,uid=String(m?.u||'');
    if(!uid||uid.startsWith('f:')||seen.has(uid))continue;
    seen.add(uid);
    const id=(pins.length||skip.length)?queueId641(x):null;
    if(id&&skip.includes(id)){skipped.push(x);continue}
    if((m.w&&m.w!=='box'&&m.w!=='team')||busy.has(uid)){waiting.push(x);continue}
    if(id&&pins.includes(id))byId.set(id,x);
    else pool.push(x);
  }
  if(paused)return q;
  if(!slots||!summary.todo?.length&&!measured.length){
    if(state.watched.length)saveQueue641(snap,key,{...state,watched:[],goals:[]});
    return q;
  }
  for(const id of pins)if(byId.has(id))chosen.push(byId.get(id));
  const decision=measured.length&&measuredOrder642(measured,chosen,slots,q,snap,busy,reserve);
  if(decision){
    // A second independent target can help another mode, but is not a
    // measured pair for the first one. Keep their estimates separate.
    if(focus==='auto'&&slots===2&&decision.order.length===1){
      const next=measured.filter(p=>p.kind!==decision.p.kind&&p.targets.length===1&&
        p.targets[0].m.u!==decision.order[0].m.u);
      const alternate=measuredOrder642(next,decision.order,slots,q,snap,busy,reserve,decision);
      if(alternate)Object.assign(decision,alternate,{p:decision.p});
    }
    const ids=new Set(decision.order.map(x=>String(x.m.u)));
    for(let i=chosen.length-1;i>=0;i--)if(ids.has(String(chosen[i].m.u)))chosen.splice(i,1);
    for(let i=pool.length-1;i>=0;i--)if(ids.has(String(pool[i].m.u)))pool.splice(i,1);
    rows.push(...decision.rows);
    Object.assign(left,decision.left);Object.assign(gems,decision.gems);Object.assign(used,decision.used);
  }
  if(focus==='tower'||decision&&focus!=='auto')pool.length=0;
  const boost=x=>focus==='auto'?0:(focus==='raid'?x.raid:x[focus]?.length)?2000:0;
  const source=pool.length===summary.todo.length?summary:{todo:pool};
  const bonus=focus==='auto'?null:boost;
  let rank=rows.length+chosen.length>=slots||rows[0]?.readyNow?[]:endgameStockRoi(source,snap,reserve,bonus,stock);
  const automatic=new Set();
  while(rows.length<slots){
    const first=rows[0]?.readyNow?rows[0]:null;
    const prior=!!first;
    const current=prior?remaining641(snap,left,gems):snap;
    const pin=chosen.shift();
    // Reprice only after an actual reservation. Manual order always wins.
    if(!pin&&prior&&pool.length>automatic.size)
      rank=endgameStockRoi({todo:pool.filter(x=>!automatic.has(x))},current,reserve,bonus,null,first);
    const quote=pin?stockQuote638(pin,current,reserve,first):rank.find(y=>!automatic.has(y.x));
    if(!quote)break;
    const x=quote.x;
    if(!pin)automatic.add(x);
    const entry={...quote,pinned:!!pin&&pins.includes(queueId641(x)),prior};
    rows.push(entry);
    // Only earmark a complete step. A blocked plan never silently consumes stock.
    spend641(x,entry,left,gems,used,first,snap);
  }
  if(decision){
    const included=new Map(rows.map(r=>[r.x.goal642,r.readyNow]));
    const kinds=new Set();
    q.gains=[];q.pendingGains726=[];
    for(const p of [decision.p,...measured]){
      if(kinds.has(p.kind)||!p.targets.every(x=>included.has(x.goal642)))continue;
      if(!p.targets.every(x=>included.get(x.goal642))){
        if(!q.pendingGains726.some(g=>g.kind===p.kind))q.pendingGains726.push(p);
        continue;
      }
      kinds.add(p.kind);
      q.gains.push(p);
    }
    q.pendingGains726=q.pendingGains726.filter(p=>!kinds.has(p.kind));
  }
  q.spare=chosen[0]||rank.find(y=>!automatic.has(y.x))?.x||pool.find(x=>!automatic.has(x))||null;
  const watched=rows.map(r=>queueId641(r.x)).filter(Boolean);
  const goals=rows.filter(r=>r.x.goal642).map(({x})=>({id:queueId641(x),i:x.i,s:!!x.s,plus:x.levelOnly?'':x.plus}));
  // Cache only under the preferences after observing the new slots. Reopening
  // a previous tab must restore its watch list even on a cache hit.
  const updated={...state,watched,goals},next=key&&state.day?JSON.stringify(updated):prefs.stamp;
  if(next!==prefs.stamp)saveQueue641(snap,key,updated);
  q.goals=goals;q.watched=watched;
  sharedCache641.set(summary,{snap,stamp:next===prefs.stamp?stamp:stampFor(next),q});
  return q;
}

/* ---------- 2. Home 5-Row Daily Readiness Cockpit ---------- */
function dailyCockpit(snap, D, ctx = {}){
  if(!snap) return '';
  const now = ctx.now || Date.now();
  const today = G.PCP?.ugDate?.(now) || '';
  const nm = ctx.name || (id => D?.species?.sp?.[id]?.n || ('#' + id));

  // Row 1: Underground slots
  const u = ctx.ugCurrent===false ? null : snap.under || null;
  const extraSlots = Math.max(0, Math.min(3, Math.floor(+(u?.extra || 0))));
  const maxSlots = 1 + extraSlots;
  const perDay = 8 + Math.min(2, extraSlots);
  const sentToday = u && u.day === today ? Math.max(0, Math.floor(+u.sent || 0)) : 0;
  const runsLeft = Math.max(0, perDay - sentToday);
  const activeSlots = Array.isArray(u?.slots) ? u.slots.length : 0;
  const claimable = Array.isArray(u?.slots) ? u.slots.filter(s => s && (s.rc != null || (s.end && s.end <= now))).length : 0;
  const idleSlots = Math.max(0, maxSlots - activeSlots);
  const ugTone = !u ? 'muted' : claimable > 0 ? 'warn' : (idleSlots > 0 && runsLeft > 0) ? 'info' : 'ok';
  const ugText = !u
    ? '今日地下次数待同步'
    : claimable > 0
      ? `${claimable} 队已回城可领奖 · 空槽 ${idleSlots}`
      : runsLeft === 0
        ? `今日 ${perDay} 趟已派满${activeSlots ? ` · 在途 ${activeSlots} 队` : ''}`
        : idleSlots > 0
          ? `还有 ${idleSlots} 个空位 · 今天剩 ${runsLeft} 趟`
          : `${maxSlots} 队都在路上，等它们回来就行`;

  // Row 2: Candy Factory & Pokébloc Boss
  const evCandy = G.PCP?.eventDaily ? G.PCP.eventDaily(snap, 'candy', now, today) : null;
  const evBloc = G.PCP?.eventDaily ? G.PCP.eventDaily(snap, 'bloc', now, today) : null;
  const candyLeft = evCandy ? Math.max(0, +evCandy.left || 0) : Math.max(0, +(snap.candy?.left ?? (snap.candy?.last?.day === today ? 0 : 1)));
  const blocLeft = evBloc ? Math.max(0, +evBloc.left || 0) : Math.max(0, +(snap.bloc?.left ?? (snap.bloc?.last?.day === today ? 0 : 1)));
  const candyRunning = !!snap.candy?.run;
  const blocRunning = !!snap.bloc?.run;
  const todayType = snap.program8?.day === today ? snap.program8.candy : snap.candy?.run?.type;
  const dailyDone = !candyRunning && !blocRunning && candyLeft === 0 && blocLeft === 0;
  const dailyTone = dailyDone ? 'ok' : 'info';
  const dailyText = dailyDone
    ? '今日糖厂与宝可方块已全部完成 ✓'
    : `糖厂${todayType ? '（' + (TYPE_ZH[todayType] || todayType) + '）' : ''}${candyRunning ? '进行中' : '余 ' + candyLeft + ' 次'} · 方块${blocRunning ? '进行中' : '余 ' + blocLeft + ' 次'}`;

  // Row 3: Shiny / Weather Raid / 3-Slot Trade
  const trade = G.PCP?.tradeState107 && snap.trade107 ? G.PCP.tradeState107(snap, D.species) : null;
  const offersUsed = trade ? trade.concurrentUsed : 0;
  const offersMax = trade ? trade.concurrentMax : 3;
  const expiringTrade = (snap.trade107?.offers || []).some(o => {
    const exp = o && (o.expires || o.end);
    return exp && exp > now && exp - now < 30 * 60000;
  });
  const hasLock = !!(ctx.lock && ctx.lock.id);
  const evtTone = expiringTrade ? 'warn' : hasLock ? 'info' : 'muted';
  const evtParts = [];
  if(hasLock) evtParts.push('锁闪 ' + nm(ctx.lock.id));
  if(expiringTrade) evtParts.push('有交换单 30 分钟内到期');
  else if(trade) evtParts.push(`交换在途 ${offersUsed}/${offersMax}`);
  const evtText = evtParts.join(' · ') || '暂时没有快到期的活动或交换';

  // Row 4: Nursery Eggs & Spiky-Eared Pichu
  const eggs = Array.isArray(snap.eggs) ? snap.eggs : [];
  const eggAt = e => e && (e.hatchAt || e.at || 0);
  const readyEggs = eggs.filter(e => eggAt(e) > 0 && eggAt(e) <= now).length;
  const nextEgg = eggs.filter(e => eggAt(e) > now).sort((a, b) => eggAt(a) - eggAt(b))[0];
  const eggTone = readyEggs > 0 ? 'warn' : eggs.length ? 'info' : 'muted';
  const eggText = readyEggs > 0
    ? `${readyEggs} 颗蛋可领孵化 · 在槽 ${eggs.length}`
    : nextEgg
      ? `在槽 ${eggs.length} 颗 · 最快 ${Math.max(1, Math.ceil((eggAt(nextEgg) - now) / 60000))} 分钟后孵出`
      : eggs.length
        ? `在槽 ${eggs.length} 颗蛋 · 孵化计时同步中`
        : '饲育屋暂无在槽蛋';

  // Row 5: Today's Highest-ROI Endgame Core (cached via PCEndgameView565.summarize)
  let roiTone = 'muted', roiText = '去终极培养查看毕业路线',trainingDone=false;
  try{
    const eg=G.PCEndgameView565;
    const sum=eg?.summarize?.(snap,D,G.PCC,{scope:eg.activeScope?.(),todayCandy:ctx.todayCandy,todayBloc:ctx.todayBloc});
    const evidence=eg?.measured642?.(sum,snap,D,ctx.info);
    const queue=trainingQueue641(sum,snap,ctx.reserve,undefined,evidence),top=queue.rows[0];
    ctx.onQueue?.(passengerPlan645(snap,queue));
    if(queue.paused)roiText='培养队列已暂停，顺序已保留';
    else if(queue.finished.length>=queue.limit){trainingDone=true;roiTone='ok';roiText='今天计划的 '+queue.limit+' 只已练好'}
    else if(top){
      roiTone = top.readyNow ? 'ok' : 'info';
      roiText = (top.x.s?'异色 ':'普通 ')+nm(top.x.i)+' · '+top.tag;
      if(top.manual726)roiText+=' · '+top.manual726;
      if(queue.gains?.length)roiText+=' · '+(queue.gains[0].targets.length>1?'两只合练 · ':'')+queue.gains[0].note;
      else if(top.x.total)roiText+=' · 通用 '+top.x.total+' 场';
    }else if(queue.focus==='tower')roiText='去对战塔复核目标层，再决定练谁';
    else if(queue.skipped.length||queue.waiting.length){
      roiText=[queue.waiting.length?'等 '+queue.waiting.length+' 只回来':'',queue.skipped.length?'今天跳过 '+queue.skipped.length+' 只':''].filter(Boolean).join(' · ');
    }else if(sum && !sum.todo.length){
      trainingDone=true; roiTone = 'ok'; roiText = '已有的主力都练满了 ✓';
    }
  }catch(_){roiTone='muted'}

  const rows = [
    { icon: '⛏️', name: '地下通道', tone: ugTone, text: ugText, btn: '<button type="button" class="chip" data-t="ug">去地下 ›</button>' },
    { icon: '🍬', name: '糖厂 / 方块', tone: dailyTone, text: dailyText, btn: '<button type="button" class="chip" data-t="candy">糖厂</button><button type="button" class="chip" data-t="bloc">方块</button>' },
    { icon: '✨', name: '狙击 / 交换', tone: evtTone, text: evtText, btn: '<button type="button" class="chip" data-t="wild">狙击</button><button type="button" class="chip" data-t="trade">交换</button>' },
    { icon: '🥚', name: '饲育屋蛋槽', tone: eggTone, text: eggText, btn: '<button type="button" class="chip" data-t="breed">看蛋 ›</button>' },
    { icon: '🏆', name: '今日最优培养', tone: roiTone, text: roiText, btn: '<button type="button" class="chip" data-t="lv" data-queue641>看队列 ›</button>' }
  ];

  // Keep an expiring trade or a missed collection visible, without repeating
  // the same urgent action already present in the player's three next steps.
  const planned=new Set(ctx.actions?.slice(0,3).map(a=>a.kind));
  const show=[claimable>0&&!planned.has('return'),false,
    expiringTrade||hasLock&&!planned.has('catch')&&!planned.has('book'),
    readyEggs>0&&!planned.has('egg'),!trainingDone];
  const row=r=>`<div class="ck570-row tone-${r.tone}"><span class="ck570-dot" aria-hidden="true"></span><div class="ck570-main"><b>${r.icon} ${r.name}</b><small>${esc(r.text)}</small></div><div class="ck570-acts">${r.btn}</div></div>`;
  // The headline already opens the hunt when it is not in this warning.
  if(show[2]&&ctx.actions&&(!hasLock||planned.has('catch')||planned.has('book'))){
    rows[2].name='交换';
    rows[2].btn='<button type="button" class="chip" data-t="trade">交换</button>';
  }
  const top=rows.filter((_,i)=>show[i]);
  const more=rows.filter((_,i)=>!show[i]);
  const left=[candyRunning?'糖厂进行中':candyLeft?'糖厂剩 '+candyLeft+' 次':'',
    blocRunning?'方块进行中':blocLeft?'方块剩 '+blocLeft+' 次':''].filter(Boolean);
  const brief=left.join(' · ')||'糖厂和方块已完成';
  return `<section class="card cockpit570" data-cockpit570="1" data-order="今日体检">
    ${top.length?'<div class="ck570-rows">'+top.map(row).join('')+'</div>':''}
    <details data-fold="daily699"><summary>今日进度 · ${esc(brief)}</summary>
      <div class="ck570-rows">${more.map(row).join('')}</div>
    </details>
  </section>`;
}

/* ---------- 3. Missing-Dex Optimal Acquisition Channel Advisor ---------- */
const dexChannelCache = new WeakMap();
function getOwnedBaseSet(snap, D){
  let cached = dexChannelCache.get(snap);
  if(cached) return cached;
  const ownedIds = new Set(), normalIds = new Set(), shinyIds = new Set(), ownedBases = new Set(), shinyBases = new Set();
  for(const m of snap?.mons || []){
    if(!m || m.lent || m.borrowed || String(m.u).startsWith('f:')) continue;
    const id = +m.i;
    ownedIds.add(id);
    (m.s ? shinyIds : normalIds).add(id);
    const b = +(D?.species?.sp?.[id]?.b || id);
    ownedBases.add(b);
    if(m.s) shinyBases.add(b);
  }
  cached = { ownedIds, normalIds, shinyIds, ownedBases, shinyBases };
  dexChannelCache.set(snap, cached);
  return cached;
}

function dexChannel(id, D, snap, dexMode = 'normal'){
  const numId = +id;
  const info = getOwnedBaseSet(snap, D);
  const wantShiny = dexMode === 'shiny' || dexMode === 'spark' || dexMode === 'both';
  const loc = D?.dex?.loc?.[numId];
  const huntIds = G.PCP?.huntIds || [];
  const isRaid = !!(D?.boss?.kind?.[numId] === 'raid' || D?.boss?.kind?.[numId] === 'legend' || D?.boss?.kind?.[numId] === 'mega');
  const prevList = D?.evo?.from?.[numId] || D?.evo?.from?.[String(numId)] || [];
  const evoPool = wantShiny ? info.shinyIds : dexMode === 'held' ? info.normalIds : info.ownedIds;
  const prev = Array.isArray(prevList) && prevList.find(e => e && evoPool.has(+e.from));

  if(prev){
    const source = +prev.from, shiny = wantShiny || !info.normalIds.has(source);
    const name = D?.species?.sp?.[source]?.n;
    return { key: 'evo', cls: 'c-evo', label: name ? '查看'+(shiny?'异色':'普通')+name : '查看进化前身', jump: 'box', source, shiny };
  }
  if(wantShiny && huntIds.includes(numId)){
    return { key: 'snipe', cls: 'c-snipe', label: '✨ 预约野闪狙击', jump: 'wild', special: numId };
  }
  if(Array.isArray(loc) && loc.length){
    return { key: 'wild', cls: 'c-wild', label: '野外捕捉', jump: 'wild' };
  }
  if(isRaid){
    return { key: 'raid', cls: 'c-raid', label: '查看团战', jump: 'raids' };
  }
  const base = +(D?.species?.sp?.[numId]?.b || numId);
  if(info.ownedBases.has(base)){
    return { key: 'breed', cls: 'c-breed', label: '🥚 培育屋亲本孵蛋', jump: 'breed' };
  }
  return { key: 'trade', cls: 'c-trade', label: '🤝 世界交换/特殊途径', jump: 'trade' };
}

function dexChannelHtml(id, D, snap, dexMode, routes){
  const ch = dexChannel(id, D, snap, dexMode);
  // The row already contains the chapter, odds, and travel/unlock control.
  if(ch.key==='wild'&&routes?.inlineWild)return '';
  if(!ch.special&&routes?.roam?.includes(+id))
    return `<button type="button" class="chan570 c-raid" data-action302="story:roam-${+id}">游走配队</button>`;
  if(ch.key==='raid'&&D.guides?.legends?.[id])
    return `<button type="button" class="chan570 c-raid" data-action302="bosses:target-${+id}">首领配队</button>`;
  const attr = ch.source ? `data-t="box" data-prev699="${ch.source}" data-shiny699="${Number(ch.shiny)}"` :
    ch.special ? `data-special-jump="${ch.special}"` : `data-t="${ch.jump}"`;
  return `<button type="button" class="chan570 ${ch.cls}" ${attr} title="点击直达对应补缺页面">${esc(ch.label)}</button>`;
}

/* ---------- 4. Read-Only Smart World Trade Listing Advisor Top 5 (0.6.332 shinyScore) ---------- */
function tradeStatus590(snap,data,now,state,notes){
  const t=snap?.trade107;
  if(!Array.isArray(t?.offers)||!t.day&&!t.offers.length&&!t.normalOffers?.length)return '';
  // The trade card can be refreshed while the species table is still loading.
  // Keep the status panel readable in that short window instead of throwing
  // from a partial `data` object and taking the whole planner page down.
  const species=data?.sp&&typeof data.sp==='object'?data.sp:{};
  const tradeView=G.PCTradeView590;
  const ledger=tradeView?.ledger?.(snap,{...data,sp:species},now);
  const total=values=>values.reduce((sum,n)=>sum+n,0);
  const known=ledger&&ledger.offers.length===t.offers.length&&ledger.offers.every(o=>o.tier>=0);
  // The live planner has the game's pending counts. Expiry alone does not
  // remove an order from worldOuts or restore a free slot.
  const held=known&&t.day?total(state?.pending||ledger.active):'待核';
  const used=ledger&&tradeView?.quotaKnown?.(t)?total(ledger.used):'待核';
  const quota=ledger?'今日异色 · 暂占 '+held+' · 已扣 '+used:'异色挂单暂占 · 成交后才计入已扣';
  const expiry=ledger&&total(ledger.expired)?'到期退费待核对':'自然到期退费';
  const name=id=>species[id]?.n||'#'+id;
  function order(o,i,shiny){
    if(!o)return null;
    const status=shiny&&ledger?.offers[i]?.status;
    const settled=status==='completed'||status==='cancelled'||status==='sending';
    const expired=!settled&&(status==='expired'||o.expires>0&&o.expires<=now);
    const from=(shiny?'异色':'普通')+name(o.id),to=o.want?name(o.want):'随机';
    const note=shiny&&!settled&&notes?.[i];
    const paid=expired&&G.PCP?.tradePaidFee611?.(o);
    const fee=expired?(note?'手续费 · ':'已到期 · ')+(paid?'实付 '+paid+' ₽':'实付未知')+(note?'':' · 等游戏结算'):
      (!shiny||status==='active')&&G.PCP?.tradeCancelNote611?.(o);
    let label='',stateLabel='',dueAt=0;
    if(shiny&&!settled&&!expired){
      const demand=G.PCP?.tradeDemand107?.(o.dem,o.at,now);
      label=({none:'无需求',low:'低需求',demand:'有需求'})[demand?.demand]||'未知需求';
      const mins=Number.isFinite(o.tt)&&o.tt>0?o.tt:demand?.commitMin;
      if(o.npc409?.state==='match')dueAt=o.npc409.at;
      else if(!o.npc409&&demand?.known&&o.at>0&&Number.isSafeInteger(o.at)&&mins>0)dueAt=o.at+mins*60000;
      if(demand?.known&&Number.isSafeInteger(o.at)&&o.at>0&&o.at<=now){
        const mins=o.tt??demand.commitMin;
        if(mins===30||mins===120)label=mins+' 分钟高需求承诺';
      }
    }
    if(status==='completed')stateLabel='已结算';
    else if(status==='cancelled')stateLabel='已撤单';
    else if(status==='sending')stateLabel='发送中';
    else if(expired||status==='expired')stateLabel='到期待核对';
    else if(note?.late||note?.checkAt&&now>=note.checkAt||dueAt&&now>=dueAt)stateLabel='到点待核对';
    else stateLabel=dueAt||note?.checkAt?'预计接单':'待成交';
    const line=note?'<span data-trade-note759="'+i+'" class="'+(note.late?'warn':'sub')+'">'+esc(note.text)+'</span>':'';
    return {key:(shiny?'shiny:':'normal:')+String(o.id),html:'<div data-trade-order data-trade-status="'+esc(stateLabel)+'"><div><strong>'+esc(from+' → '+to)+'</strong>'+
      (label&&(!note||o.npc409)?'<small>'+esc(label)+'</small>':'')+'</div>'+
      '<small class="trade-state590">'+esc(stateLabel)+'</small>'+line+(fee?'<small>'+esc(fee)+'</small>':'')+'</div>'};
  }
  const grouped=new Map();
  const add=(entry)=>{if(!entry)return;const group=grouped.get(entry.key)||[];group.push(entry);grouped.set(entry.key,group)};
  t.offers.forEach((o,i)=>add(order(o,i,true)));
  (t.normalOffers||[]).forEach((o,i)=>add(order(o,i,false)));
  const body=[...grouped.values()].map(group=>'<div data-trade-group data-trade-count="'+group.length+'">'+
    (group.length>1?'<div class="trade-group-head"><strong>'+esc((group[0].key.startsWith('shiny:')?'异色':'普通')+name(group[0].key.split(':')[1]))+' · '+group.length+' 笔挂单</strong></div>':'')+
    group.map(x=>x.html).join('')+'</div>').join('');
  return '<div data-trade-status590><small>'+quota+' · '+expiry+'</small>'+body+'</div>';
}
function tradeListingAdvisor(snap, D, sprite=()=>'',state=null,fold=(key,title,content)=>
  `<details data-fold="${key}"><summary>${title}</summary>${content()}</details>`,now=Date.now(),notes){
  if(!D?.species?.sp) return '';
  const status = tradeStatus590(snap,D.species,now,state,notes);
  if(!snap?.mons?.length) return status;
  const prefs=readShinyGoal679(snap);
  // A small, read-only status view can load before the evolution and catch tables.
  const ready=!!(D.evo?.from&&D.wild?.catch505);
  const match=G.PCP?.surplusShinyTrade679?.(snap,D,{...prefs,now,allowance:state,surplusOnly:!ready});
  const revHtml=ready?surplusShinyReverseHtml679(snap,D,now,match,prefs,sprite,state,fold):'';
  const stock=fold('trade-stock699','推荐挂单 · 普通与异色余量',()=>tradeStock699(snap,D,now,match,sprite));
  return status+`<div class="trade-adv570" data-trade-adv570="1">${revHtml}${stock}</div>`;
}
function tradeStock699(snap,D,now,match,sprite){
  const spare=match&&new Set(match.surplusMons.map(m=>m.uid));
  const teamSet = new Set((snap.team || []).map(String));
  for(const slot of snap.under?.slots||[])for(const m of slot?.mons||[])teamSet.add(String(m?.u??m?.uid??m));
  for(const m of snap.pension?.mons||[])teamSet.add(String(m?.mon?.u??m?.mon?.uid??m?.u??m?.uid??m));
  const coreKeys = new Set((D.endgame565?.cores || []).map(([i, s]) => i + ':' + s));
  const tiersMap = D.species.market72?.tiers || {};
  const tierOf = id => snap.client640 ? G.PCP.marketTier736(id, tiersMap, true) : tiersMap[id];
  const normalScore = snap.client640 && D.market221?.score ? G.PCP.marketScores736(D.market221.score) : D.market221?.score;
  const baseOf = id => D.species.sp[id]?.b || id;
  const sScoreFn = G.PCP?.shinyScore563;
  // Build per-tier shinyScore arrays once for exact high-demand (>=2.5x) coverage %
  const tierScores = [[], [], []];
  if(sScoreFn){
    for(const k of Object.keys(tiersMap)){
      const id = +k, t = tierOf(id);
      if(id === 132 || t < 0 || t > 2) continue;
      tierScores[t].push(sScoreFn(id, now));
    }
  }
  const counts = new Map();
  for(const m of snap.mons){
    if(!m||m.lent||m.borrowed||String(m.u).startsWith('f:')||m.w==='pension')continue;
    if(m.s && +m.i === 132) continue; // Ditto cannot shiny-trade
    const key = m.i + ':' + Number(!!m.s);
    const rec = counts.get(key) || { i: +m.i, s: +!!m.s, total: 0, spare: 0 };
    rec.total++;
    const safe=m.s&&spare?spare.has(String(m.u)):
      !teamSet.has(String(m.u))&&(!m.w||m.w==='box')&&!m.fav&&(m.r||0)<=1&&!Object.values(m.taste?.up||{}).some(v=>v>0.5);
    if(safe&&(m.l||0)<95)rec.spare++;
    counts.set(key, rec);
  }
  const tierLabel = ['灰', '蓝', '紫'];
  const candidates = [];
  for(const [key, rec] of counts){
    const keepMin = coreKeys.has(key) ? 2 : 1;
    const surplus = Math.min(rec.spare, rec.total - keepMin);
    if(surplus <= 0) continue;
    const sp = D.species.sp[rec.i];
    if(!sp || sp.x) continue;
    const bId = baseOf(rec.i);
    const tier = tierOf(bId);
    if(!Number.isInteger(tier) || tier < 0 || tier > 2) continue;
    const sScore = rec.s && sScoreFn ? sScoreFn(bId, now) : 0;
    const pool = tierScores[tier];
    const dem3Pct = rec.s && pool.length > 1
      ? Math.round(100 * pool.filter(v => sScore / v >= 2.5).length / (pool.length - 1))
      : 0;
    const nScore = +(normalScore?.[bId] ?? D.species?.market72?.score?.[bId] ?? 0);
    const isHot = rec.s ? (sScore >= 1.85 || dem3Pct >= 20) : (nScore >= 2.2);
    const score = rec.s
      ? (500 + sScore * 120 + dem3Pct * 2 + Math.min(surplus, 6) * 8)
      : (Math.min(surplus, 8) * 18 + nScore * 40);
    candidates.push({ ...rec, name: sp.n, surplus, tier, tierTxt: tierLabel[tier], sScore, dem3Pct, isHot, score });
  }
  candidates.sort((a, b) => b.score - a.score || b.surplus - a.surplus);
  const top = candidates.slice(0, 5);
  if(!top.length)return '<p>没有适合挂单的重复个体。</p>';
  return `<small>已排除主力和受保护的个体。身价以游戏为准。</small>
    <div class="ta570-list">${top.map(x =>
      `<span class="ta570-item ${x.s ? 'shiny' : ''}">${sprite(x.i,!!x.s,'sm')}${x.s?'异色':'普通'}${esc(x.name)}<small>[${x.tierTxt}]</small> <b>余 ${x.surplus}</b>${x.s && x.dem3Pct > 0 ? `<em>预计高需求占 ${x.dem3Pct}%</em>` : (x.isHot ? '<em>高身价</em>' : '')}</span>`
    ).join('')}</div>`;
}

/* ---------- 4b. PLAN679: Late-Game Living Shiny Bag Goal + Reverse 120m Trade Matcher ---------- */
let tradeUiState679, tradeUiKey693;
const tradeChoices699=new WeakMap();
function shinyGoalKey679(snap){
  const owner = G.PCP?.ugOwner?.(snap) || '';
  return owner ? 'pcp-shiny-goal679-' + owner : 'pcp-shiny-goal679';
}
function readShinyGoal679(snap){
  const key=shinyGoalKey679(snap);
  if(key!==tradeUiKey693){
    tradeUiKey693=key;
    tradeUiState679={selectedUid:'',targetReg:'all',targetQuery:'',showBand2:false};
  }
  let goalMode = 'live1', protectRank = 1, protectFav = true, protectTaste = true;
  try{
    const raw = G.localStorage?.getItem(key);
    if(raw && ['fam1', 'live1', 'live2'].includes(raw)) goalMode = raw;
    const praw = G.localStorage?.getItem('pcp-trade-prot679');
    if(praw){
      const p = JSON.parse(praw);
      if([1, 3, 5, 99].includes(+p?.rank)) protectRank = +p.rank;
      if(typeof p?.fav === 'boolean') protectFav = p.fav;
      if(typeof p?.taste === 'boolean') protectTaste = p.taste;
    }
  }catch(e){G.PCPD?.swallow?.('pref.read', e)}
  return { goalMode, protectRank, protectFav, protectTaste, ...tradeUiState679 };
}
function writeShinyGoal679(snap, patch = {}){
  const cur = readShinyGoal679(snap);
  const next = { ...cur, ...patch };
  if(patch.goalMode!==undefined&&['fam1', 'live1', 'live2'].includes(next.goalMode)){
    const k = shinyGoalKey679(snap);
    try{
      localStorage.setItem(k, next.goalMode);
      const api = G.browser || G.chrome;
      api?.storage?.local?.set?.({ [k]: next.goalMode });
    }catch(e){G.PCPD?.swallow?.('pref.write', e)}
  }
  if(patch.protectRank !== undefined || patch.protectFav !== undefined || patch.protectTaste !== undefined){
    try{
      localStorage.setItem('pcp-trade-prot679', JSON.stringify({
        rank: [1, 3, 5, 99].includes(+next.protectRank) ? +next.protectRank : 1,
        fav: next.protectFav !== false,
        taste: next.protectTaste !== false
      }));
    }catch(e){G.PCPD?.swallow?.('pref.write', e)}
  }
  if(patch.choice699 !== undefined){
    const uid=tradeChoices699.get(snap)?.[patch.choice699];
    if(uid!=null)tradeUiState679.selectedUid=uid;
  }
  if(patch.selectedUid !== undefined) tradeUiState679.selectedUid = String(patch.selectedUid || '');
  if(patch.targetReg !== undefined) tradeUiState679.targetReg = String(patch.targetReg || 'all');
  if(patch.targetQuery !== undefined) tradeUiState679.targetQuery = String(patch.targetQuery || '');
  if(patch.showBand2 !== undefined) tradeUiState679.showBand2 = !!patch.showBand2;
  return readShinyGoal679(snap);
}
function surplusShinyReverseHtml679(snap,D,now,res,prefs,sprite,state,fold){
  if(!res) return '';
  const { goalMode, protectRank, protectFav, surplusMons, selected, band3, band2, evoAdvice, living } = res;
  const sum = living?.summary || { live1Have: 0, live1Total: 0, live2Have: 0, live2Total: 0 };
  const goalBtns = [
    ['live1', `每形态留1 (${sum.live1Have}/${sum.live1Total})`],
    ['live2', `按形态留 1 或 2 (${sum.live2Have}/${sum.live2Total})`],
    ['fam1', '家族留1 (冲图鉴)']
  ].map(([k, lbl]) => `<button type="button" class="chip ${goalMode === k ? 'on' : ''}" data-goal679="${k}" aria-pressed="${goalMode === k}">${esc(lbl)}</button>`).join('');
  const rankOpts = [[1, '护≥1阶'], [3, '护≥3阶'], [5, '护5阶'], [99, '不限阶']]
    .map(([v, lbl]) => `<option value="${v}"${protectRank === v ? ' selected' : ''}>${lbl}</option>`).join('');
  let body = '';
  if(!surplusMons.length){
    body='<p>没有可换的重复异色。已按下方设置保留收藏和主力。</p>';
  }else{
    tradeChoices699.set(snap,surplusMons.map(m=>m.uid));
    const pills = () => surplusMons.map((m,index) => {
      const on = selected && selected.uid === m.uid;
      return `<button type="button" class="chip ${on ? 'on' : ''}" data-trsel679="${index}" aria-pressed="${!!on}" title="身价 ${m.rawScore.toFixed(2)} · 消耗${m.tierTxt}异色额度">✨${esc(m.name)} <small>Lv.${m.level}${m.rank ? '·R' + m.rank : ''} [${m.tierTxt}] 存${m.groupTotal}</small></button>`;
    }).join('');
    const evoHtml = evoAdvice
      ? `<div class="tr679-evo ${evoAdvice.kind === 'up' ? 'up' : 'keep'}">${esc(evoAdvice.text)}</div>`
      : '';
    const regOpts = [['all', '全地区目标'], ['kanto', '关都'], ['johto', '城都'], ['hoenn', '丰缘'], ['sinnoh', '神奥'], ['unova', '合众'], ['kalos', '卡洛斯']]
      .map(([k, lbl]) => `<option value="${k}"${prefs.targetReg === k ? ' selected' : ''}>${lbl}</option>`).join('');
    const use=D.wild?.catch505&&G.PCP?.wildUses690?.(D,now);
    const wish=new Set(state?.shiny?.map(x=>+(x.id??x))||[]);
    // Choose from the same eligible pool as the full list. An owned form is
    // only a fallback after new entries and missing living specimens.
    const tag=t=>!t.inDex?'新异色':!t.own?'补回活体':'多留一只';
    const value=t=>!t.inDex?2:!t.own?1:0;
    const picks=[...band3,...band2].map(t=>({...t,use:use?use(t.id):null,wish:wish.has(t.id)}))
      .sort((a,b)=>value(b)-value(a)||Number(b.wish)-Number(a.wish)||Number(b.ratio>=2.5)-Number(a.ratio>=2.5)||
        Number(!!b.use?.grad)-Number(!!a.use?.grad)||(b.use?.uses||0)-(a.use?.uses||0)||b.score-a.score||a.id-b.id).slice(0,3);
    const target=t=>`<div class="tr-target699">${sprite(t.id,true,'sm')}<div><b>${esc(t.name)}</b> · ${tag(t)}
      <small>${esc([t.wish?'在心愿单里':'',t.use?.reasons?.[0],t.ratio>=2.5?'预计高需求':'预计有需求'].filter(Boolean).join(' · '))}</small></div></div>`;
    const renderTargets=list=>list.map(t=>
      `<span class="ta570-item shiny" title="身价比 ${t.ratio.toFixed(2)}×">✨${esc(t.name)} <small>#${t.id}[${t.tierTxt}]</small> <em>${tag(t)} · ${t.ratio.toFixed(1)}×</em></span>`).join('');
    const pool=()=>`<select data-trreg679 aria-label="目标地区">${regOpts}</select>
      ${band3.length?`<div>预计高需求 · ${band3.length} 只</div><div class="ta570-list">${renderTargets(band3)}</div>`:''}
      ${band2.length?`<details data-trb2-679${prefs.showBand2||!band3.length?' open':''}><summary>预计有需求 · ${band2.length} 只</summary><div class="ta570-list">${renderTargets(band2)}</div></details>`:''}
      <p class="sub">身价比达到 2.5 倍按高需求估算，达到 0.8 倍按有需求估算。实际需求和成交以游戏为准。</p>`;
    const quota=state&&G.PCTradeView590?.quotaKnown(snap.trade107)?state.left[selected.tier]:null;
    const blocked=state&&!state.concurrentLeft?'挂单位置已满，等结算后再换。':quota===0?'这档今天没有剩余额度。':'';
    const n=selected.groupTotal,stock=goalMode==='fam1'?'家族合计':'持有';
    body=`<div class="tr-lead699">
        <div class="tr-give699">${sprite(selected.id,true,'sm')}<div><strong>${blocked||!picks.length?'备选 · 异色'+esc(selected.name):'用异色'+esc(selected.name)+'换其中一只'}</strong>
        <small>Lv.${selected.level} · ${stock} ${n} 只，换后剩 ${n-1} 只 · ${selected.tierTxt}档${quota==null?'':'余 '+quota+' 次'}</small></div></div>
        ${blocked?'<p class="warn">'+blocked+'</p>':''}
        ${picks.map(target).join('')||'<p>这个范围没有合适的同档目标，换一只或试试其他地区。</p>'}
        ${evoHtml}
        <small>只作参考，需在游戏里手动确认。${res.roomKnown?'':'请核对能否收下。'}只有游戏标为高需求的指定挂单才适用 120 分钟承诺。</small>
      </div>
      ${fold('trade-give699','换一只重复异色 · 可选 '+surplusMons.length+' 只',()=>'<div class="tr679-picks">'+pills()+'</div>')}
      ${fold('trade-target699','同档目标 · '+esc(prefs.targetReg==='all'?'全部地区':D.species.regions?.[prefs.targetReg]?.zh||'已筛选')+' '+(band3.length+band2.length)+' 只',pool)}`;
  }
  const keep=goalMode==='live2'?'按容量留双份':goalMode==='fam1'?'每家族留一只':'每形态留一只';
  return `<section class="tr679-box" data-pcp="trade-rev679" data-trade-rev679="1">
    ${body}
    <details data-fold="trade-protect699"><summary>保留设置 · ${keep}</summary>
      <div class="tr679-picks">${goalBtns}
      <select data-trprot679 aria-label="阶位保护">${rankOpts}</select>
      <label><input type="checkbox" data-trfav679 ${protectFav?'checked':''}>保护收藏</label>
      <label><input type="checkbox" data-trtaste699 ${prefs.protectTaste?'checked':''}>保护已喂口味</label></div>
      <small>主队、地下和培育屋成员始终保留。双份按形态可留的数量计算。</small>
    </details>
  </section>`;
}

function livingShinyCard679(snap,D,wildRows=[],sprite=()=>'',showRejected=false){
  if(!G.PCP?.livingShiny679||!D?.species?.sp||!snap?.mons)return '';
  const liv=G.PCP.livingShiny679(snap,D);
  if(!liv)return '';
  const {goalMode}=readShinyGoal679(snap),s=liv.summary,sp=D.species.sp;
  const good=new Map(),candy=new Set();
  for(const r of wildRows){
    const id=+(r.entry?.formId||r.id||r.entry?.id);
    if(!id||!sp[id])continue;
    if(r.shot?.why==='candy'&&showRejected)candy.add(id);
    if(!r.shot?.ok||r.shot.why!=='hit'||!liv.missing(id,goalMode))continue;
    const left=r.region.next.left;
    if(good.has(id)&&good.get(id).left<=left)continue;
    const ev=liv.evalId(id,r.region.reg);
    if(!ev?.canAdd)continue;
    good.set(id,{id,left,tag:ev.own?'补第 2 只':ev.inDex?'补回':'未登记'});
  }
  const buttons=[
    ['fam1','补形态登记',s.exactDexCount,s.live1Total],
    ['live1','每形态留 1',s.live1Have,s.live1Total],
    ['live2','按形态留 2',s.live2Have,s.live2Total]
  ].map(([k,label,n,total])=>`<button type="button" class="chip ${goalMode===k?'on':''}" data-goal679="${k}" aria-pressed="${goalMode===k}">${label}<small>${n}/${total}</small></button>`).join('');
  const matches=good.size?`<div class="living-hits729">${[...good.values()].slice(0,14).map(({id,left,tag})=>
    `<button type="button" class="chip" data-wsearch679="${esc(sp[id].n)}" data-wid729="${id}">${sprite(id,true,'sm')}<span>${esc(sp[id].n)}<small>${tag} · +${left}</small></span></button>`
  ).join('')}</div>`:'<p class="sub">这个范围暂无能直接补上的目标。</p>';
  const gone=s.goneCount?`<details data-fold="living-gone729"><summary>已登记，手里没有 · ${s.goneCount} 种${s.goneCount>s.goneSample.length?'，列前 '+s.goneSample.length+' 种':''}</summary>
    <div class="tr679-picks">${s.goneSample.map(id=>`<span class="ta570-item">${sprite(id,true,'sm')}${esc(sp[id].n)} ${dexChannelHtml(id,D,snap,'spark')}</span>`).join('')}</div></details>`:'';
  const regionRows=Object.entries(s.byRegion).map(([k,r])=>
    `<tr data-region729="${k}"><th scope="row">${esc(D.species.regions?.[k]?.zh||k)}</th><td>${r.dexCount}/${r.dexTotal}</td><td>${r.formHave}/${r.formTotal}</td><td>${r.live1Have}/${r.live1Total}</td><td>${r.live2Have}/${r.live2Total}</td></tr>`
  ).join('');
  return `<details class="card tr679-wild" data-pcp="living-shiny679" data-fold="living-shiny679" data-living679="1">
    <summary>异色收藏 · 图鉴 ${s.dexCount}/${s.dexTotal} · 活体 ${s.live1Have}/${s.live1Total}</summary>
    <div class="living-goals729">${buttons}</div>
    <button type="button" class="chip" data-wfilt679="goal">只看能补上收藏的路线${good.size?' · '+good.size+' 种':''}</button>
    <small class="sub">${goalMode==='live2'?'初始形态和传说留 2 只，进化后、超级进化或限一只的留 1 只。':goalMode==='fam1'?'只补还没登记过、手里也没有的异色形态。':'进化后空出的形态也算缺口。'}同次遇怪只能选一只。</small>
    <details data-fold="living-regions729"><summary>已开放地区 · 特殊形态 ${s.formHave}/${s.formTotal}</summary>
      <table data-rta="1"><thead><tr><th>地区</th><th>图鉴</th><th>特殊</th><th>留 1</th><th>留 2</th></tr></thead><tbody>${regionRows}</tbody></table>
      <small class="sub">图鉴按全国编号合并登记。活体按当前持有的异色形态分开计数，包含特殊形态，不计好友借宠。${s.hasList?'':'可得形态清单待同步。'}</small>
    </details>
    ${gone}${matches}
    ${candy.size?`<details data-fold="living-candy729"><summary>本次会变糖 · ${candy.size} 种</summary><p class="sub">${[...candy].slice(0,6).map(i=>esc(sp[i].n)).join('、')}${candy.size>6?'等':''}。这次不会入包。</p></details>`:''}
  </details>`;
}
/* ---------- 5. Settings Quick-5 Hub + Pref Export/Import + Cloud Diff Bar ---------- */
function exportPrefs(snap){
  const out = { format: 'pcp-prefs-v1', exportedAt: new Date().toISOString(), prefs: {} };
  try{
    for(const k of PREF_ALLOWLIST){
      // Portable settings contain the active preference, never its owner key.
      const v = localStorage.getItem(k==='pcp-shiny-goal679'?shinyGoalKey679(snap):k);
      if(v !== null) out.prefs[k] = v;
    }
  }catch(_){return JSON.stringify(out,null,2)}
  return JSON.stringify(out, null, 2);
}

function importPrefs(jsonText,snap){
  const obj = JSON.parse(String(jsonText || ''));
  if(!obj || obj.format !== 'pcp-prefs-v1' || !obj.prefs || typeof obj.prefs !== 'object')
    throw Error('无效的偏好配置格式（需要 pcp-prefs-v1）');
  let applied = 0;
  for(const k of PREF_ALLOWLIST){
    if(Object.hasOwn(obj.prefs, k) && typeof obj.prefs[k] === 'string' && obj.prefs[k].length <= 2000){
      if(k==='pcp-shiny-goal679'){
        if(!['fam1','live1','live2'].includes(obj.prefs[k]))continue;
        writeShinyGoal679(snap,{goalMode:obj.prefs[k]});
      }else localStorage.setItem(k, obj.prefs[k]);
      applied++;
    }
  }
  return applied;
}

// Explicit call sites only. A syntactically valid tag can still be a player
// name or an account identifier. Never interpolate messages or stacks.
const diagTags590=new Set(`berry.read berry.write bloc.cache.read bloc.cache.write bloc.init bloc.render bloc.stop boost.set boost.write
boss.load boss.priority boss.render bridge bridge.panel bridge.ping bridge.raid bridge.reset bridge.story
bridge.summary bridge.team clipboard.write copy.focus diag.download duel.spawn event.retry factory.ask
factory.listen factory.refresh factory.render factory.resume factory.select factory.send filter.read
filter.write friend.bridge friend.cancel friend.close friend.list friend.loaded friend.loan.extra
friend.loan.stop friend.loan.warm friend.read friend.release friend.reply584 friend.request584 friend.stop
game.cleanup game.reinject giant.read giant.write hud.compact hud.compact.store hud.dismiss hud.fold
hud.footer hud.health hud.keep hud.lock hud.mini hud.mini.store hud.notice hud.paint hud.pause hud.refresh
hud.reminder hud.reset hud.store hud.sync hud.warning hud.wild hud.write hunt.panel hunt.store idle.recall
idle.restore idle.return idle.route idle.store idle.travel job.stop lock.alert lock.bridge lock.changed
lock.check lock.commit lock.dismiss lock.fast lock.hud lock.listen lock.notice lock.notice.changed
lock.notice.clear lock.notice.store lock.notice.sync lock.panel lock.pauseReset lock.queue lock.read
lock.receive lock.recheck lock.refresh lock.request lock.restore lock.retry lock.subscribe lock.sync
lock.takeover lock.write mega.bridge mega.sync mega.write memo.clear memo.read memo.write mode.read mode.set
mode.sync mode.write name.read news.read news.request news.sync notice.bridge notice.clear notice.read
notice.receive notice.restore notice.sync notify order.read order.write pause.read pause.store pref.read
pref.restore pref.write rare.read rare.write render render.clock render.priority render.tiers replay.spawn
replay.write reserve.write reset.close reset.disconnect reset.finish reset.observe reset.progress reset.queue
reset.reply reset.save reset.subscribe save.broadcast save.changed save.continue save.eggServer save.fallback
save.listen save.pace save.post save.read save.subscribe save.terminate save.worker skill.clear skill.send
skill.spawn skill.write snap.tiers snap.write snipe.listen snipe.read snipe.sync storage story.send
story.spawn style.read tab.jump tab.message tab.scroll tab.team tab.url taste.write team.cleanup team.refresh
team.reply team.save team.scroll team.search team.sync theory.init theory.priority todo.render tower.ask
trade.read trade.write underground.cache underground.read version.check version.listen version.read
version.request worker.candy.close worker.candy.connect worker.candy.post worker.candy.reply
worker.disconnect worker.event worker.listener worker.sleep worker.stop worker.warm world.render
boss.daily boss.friends.bridge boss.friends.post boss.mode boss.recommend boss.tiers
grad.cache.load grad.cache.remove grad.cache.save grad.checkpoint.read grad.proof.read
idle.boss.read idle.boss.store idle.invest.read idle.invest.store idle.market.read idle.market.store
idle.route.read idle.route.store idle.tower.store index.decode raid.load.read raid.load.store
render.animations render.animstart render.boost.read render.boost.store render.images
render.longtask.sub render.mode.read render.mode.store render.style.protected render.style.restore
bridge.inspect bridge.origin bridge.sync casino.read casino.write
farm.lines farm.tick game.observer game.owner game.perf game.visibility
hud.layout hud.pointer hud.read level.history night.read night.write
panel.animate panel.close panel.layout panel.media panel.open pause.stop
pilot.read pilot.tick raid.history raid.sim reset.map save.backup
tower.sync trade.forecast trade.pref ug.audit wild.candy`.split(/\s+/));
const diagNames590=new Set('Error TypeError RangeError SyntaxError ReferenceError AbortError QuotaExceededError SecurityError DataCloneError InvalidStateError NetworkError TimeoutError'.split(' '));
function healthPill590(state){
  let entries;
  try{ entries=G.PCPD?.exportBundle?.()?.swallowed }catch{ return '' }
  if(!Array.isArray(entries))return '';
  const pill='align-self:flex-start;max-width:100%;box-sizing:border-box;padding:2px 7px;border-radius:9px;font-size:12px;line-height:1.5;overflow-wrap:anywhere;';
  if(!entries.length)return `<small data-health590 style="${pill}background:#12382e;color:#84efbc">后台静默异常: 0</small>`;
  state.issues=entries.length;
  const labels=new Map();
  for(const e of entries){
    const tag=diagTags590.has(e?.tag)?e.tag:'未收录标签';
    const name=diagNames590.has(e?.name)?e.name:'Error';
    const label=tag+' · '+name;
    labels.set(label,(labels.get(label)||0)+1);
  }
  return `<details data-health590 style="${pill}background:#392e20;color:#ffda90"><summary style="cursor:pointer">后台静默异常: ${entries.length} 项（展开查看标签）</summary><div style="max-height:9em;overflow:auto">${[...labels].map(([k,n])=>k+(n>1?' ×'+n:'')).join('<br>')}</div></details>`;
}

function priorityFriendsCard633(prefs, friends, message='', busy=false){
  const {mode,groups,labels}=prefs;
  const button=(action,text,extra='')=>`<button class="chip" type="button" data-priority633="${action}" ${extra}
    style="height:auto;white-space:normal;overflow-wrap:anywhere;max-width:100%;min-height:36px" ${busy?'disabled':''}>${text}</button>`;
  const radio=(value,text)=>`<label class="friend-option837">
    <input type="radio" name="priority633" value="${value}" ${mode===value?'checked':''} ${busy?'disabled':''}><span>${text}</span></label>`;
  const locked=groups.map((g,i)=>button('remove',esc(labels[g]||'好友 '+(i+1))+' ✕',`data-index="${i}" aria-label="解锁 ${esc(labels[g]||'好友 '+(i+1))}"`)).join('');
  const directory=(friends||[]).map((f,i)=>{
    const on=groups.includes(f.group);
    const today=f.today746,known=today&&today.day===globalThis.PCP?.ugDate?.();
    const progress=known?[
      today.used>=3?'今天 3/3 只已借完':'今天已借 '+today.used+'/3 只',
      today.under==null?'地下未核实':today.under?'地下已得点':'地下尚未得点',
      today.raid==null?'团战未核实':today.raid?'今日团战已结算':'今日团战尚未得点'
    ].join(' · '):'今日借宠和得点记录未同步';
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px;padding:6px 0">
      <div style="overflow-wrap:anywhere"><b>${esc(f.name||'好友 '+(i+1))}</b> · Lv.${esc(f.tier)}
      <div class="sub">${f.pts==null?'':esc(f.pts)+' 点 · '}${f.tier===4?'已满级':f.nextPts==null?'进度未显示':'差 '+esc(f.nextPts)+' 点升下级'}${f.lendCount==null?'':' · 借出 '+esc(f.lendCount)+' 只'}</div>
      ${on?'<div class="sub" data-friend746>'+esc(progress)+'</div>':''}</div>
      ${button('toggle',on?'💖 已锁定':'☆ 锁定',`data-index="${i}" aria-pressed="${on}"`)}
    </div>`;
  }).join('');
  return `<section class="card" id="priority-friends633">
    <h3>优先借用的好友</h3>
    <p class="sub">先打开游戏好友页，再回来读取名单。选择只保存在本机。地下按本批目标收益配队，不受这里的设置影响。</p>
    ${radio('prefer','优先借这几位，打不过再换人')}
    ${radio('only','只借这几位')}
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">${locked?locked+button('clear','清空全部'):'还没锁定好友，按原规则借用。'}</div>
    ${groups.length?'<p class="sub">每人每天最多借 3 只。普通首领抓到才加 1 点，同一关只能拿一次。地下有效返回每天每人限 1 点。当天首次带好友抓到非节庆团战目标，队中每位好友各加 1 点。重新读取名单可更新记录。</p>':''}
    ${button('read','🔄 读取游戏好友列表')}
    <div role="status" class="sub">${esc(message)}</div>
    <div style="max-height:45vh;overflow:auto" data-directory633>${directory}</div>
  </section>`;
}
function idleText575(idle){
  const idleAgeMin = idle?.at ? Math.max(0, Math.round((Date.now() - idle.at) / 60000)) : null;
  const idleMap = { ug:'地下', under:'地下', bloc:'方块', candy:'糖厂', raid:'团战', boss:'首领', tower:'对战塔',
    'tower-invest':'对战塔培养','candy-deep':'糖厂复核',market:'交换预报',night:'明日糖厂和方块','next-bloc':'明日方块','next-candy':'明日糖厂','next-under':'明日地下','next-tower':'明日对战塔' };
  const done = Array.isArray(idle?.done) ? new Set(idle.done).size : Number(idle?.done)||0;
  const job = idleMap[idle?.kind] || '队伍';
  const finished = idle?.total > 0 ? '已预热 '+done+'/'+idle.total+' 项' : '已完成 '+done+' 项';
  if(idle?.cards843){
    if(!(idle.reset>Date.now()))return '已换日，打开时会核对今天的活动和队伍。';
    const cards=[];
    for(const [kind,label] of [['bloc','方块'],['candy','糖厂']]){
      const c=idle.cards843[kind];
      if(Number.isInteger(c?.count)&&Number.isInteger(c.total)&&c.count>0&&c.count<=c.total)
        cards.push(label+' '+c.count+'/'+c.total);
    }
    if(cards.length){
      const detail=idle.status==='running'?'正在算'+job:idle.status==='paused'||idle.status==='deferred'?'已暂停':finished;
      return '明日'+cards.join(' · ')+' · '+detail;
    }
  }
  return !idle ? '连续 15 分钟无操作后开始计算。触屏、使用键鼠或电量不足时暂停。'
    : idle.status==='running' ? '正在算'+job+' · '+finished
    : idle.status==='paused'||idle.status==='deferred' ? job+'已暂停 · '+finished
    : idle.status==='hit' ? job+'已就绪 · 沿用本机结果'
    : idle.total===0 ? '本次没有需要计算的任务'
    : idleAgeMin==null ? finished : finished+' · '+(idleAgeMin === 0 ? '刚刚' : idleAgeMin + ' 分钟前');
}
function boostText837(boostOn,h74){
  return boostOn
    ? (h74?.nativePerfRestartHint
        ? '已开启。刷新游戏后，后台将暂停闪光扫描特效和天气动画。'
        : h74?.nativePerfSynced?'已按你的选择关闭游戏装饰。':'加速只调整当前页面，不会自动改游戏设置。')
    : '已关闭，使用游戏默认显示。';
}
// Readbacks may arrive after a tap. Never replace an open diagnostic,
// a focused control or a successful backup message with a rebuilt card.
function refreshQuick837(root,ctx){
  if(!root)return;
  const write=(sel,value)=>{
    const el=root.querySelector(sel);
    if(el&&el.textContent!==value)el.textContent=value;
  };
  const select=(attr,value)=>{
    if(value==null)return;
    for(const b of root.querySelectorAll('['+attr+']')){
      const active=b.getAttribute(attr)===value;
      if(b.classList.contains('on')!==active)b.classList.toggle('on',active);
      if(b.getAttribute('aria-pressed')!==String(active))b.setAttribute('aria-pressed',String(active));
    }
  };
  if(ctx.idle575)write('[data-s575-idle] small',idleText575(ctx.idle575));
  if(ctx.renderMode)select('data-s570-render',ctx.health74?.mode||ctx.renderMode);
  if(typeof ctx.boost==='boolean'){
    select('data-s570-boost',ctx.boost?'1':'0');
    write('[data-s579-boost-tile] small',boostText837(ctx.boost,ctx.health74));
  }
}
function settingsQuickHub(snap, ctx = {}){
  const h74 = ctx.health74 || null;
  const renderMode = h74?.mode || ctx.renderMode || (() => { try{ return localStorage.getItem('pcp-render74') || 'auto'; }catch(_){ return 'auto'; } })();
  const boostOn = h74 && typeof h74.boost === 'boolean' ? h74.boost : (() => { try{ return localStorage.getItem('pcp-game-boost579') !== '0'; }catch(_){ return true; } })();
  const boostNote=boostText837(boostOn,h74);
  const localDex = Array.isArray(snap?.dexCaught) ? snap.dexCaught.length : (snap?.mons?.length || 0);
  const localShiny = Array.isArray(snap?.dexShiny) ? snap.dexShiny.length : (snap?.mons?.filter(m => m.s).length || 0);
  const localWild = snap?.wildN ?? '—';
  const cloud = ctx.cloudMeta || null;
  const syncDiff = cloud
    ? `本机 图鉴 ${localDex} / 异色 ${localShiny} / 野序 #${localWild} ⇄ 云端 ${esc(cloud.label || '已记录')}`
    : `本机图鉴 ${localDex} · 异色 ${localShiny} · 野序 #${localWild}。下次同步后对照。`;
  const sampler = G.__pcpSampler570;
  const st = sampler ? sampler.status() : { active: false, elapsedSec: 0 };
  const sampleLabel = st.active ? `⏹ 停止采样（已采 ${st.elapsedSec}s）` : '🩺 启动 5 分钟实机耗电/卡顿采样';
  const idle = ctx.idle575 || null;
  const idleTxt=idleText575(idle);
  const health={},diagnostic=healthPill590(health);
  const verLabel = esc(ctx.version || G.PCP_VERSION || '5.5.0');
  const backupBtn = ctx.isUserscript ? '' : '<button type="button" class="chip" id="pcp-backups">存档备份</button>';

  return `<section class="card settings570" data-settings570="1">
    <div class="ck570-head"><strong>显示与性能</strong><span class="ck570-stat">v${verLabel}</span></div>
    <div class="s570-grid">
      <div class="s570-tile"><span>渲染与省电模式</span><div class="s570-row"><button type="button" class="chip ${renderMode === 'auto' ? 'on' : ''}" data-s570-render="auto" aria-pressed="${renderMode==='auto'}">自动</button><button type="button" class="chip ${renderMode === 'lite' ? 'on' : ''}" data-s570-render="lite" aria-pressed="${renderMode==='lite'}">轻量省电</button><button type="button" class="chip ${renderMode === 'full' ? 'on' : ''}" data-s570-render="full" aria-pressed="${renderMode==='full'}">完整效果</button><button type="button" class="chip ${renderMode === 'safe' ? 'on' : ''}" data-s570-render="safe" aria-pressed="${renderMode==='safe'}">极简</button></div></div>
      <div class="s570-tile" data-s579-boost-tile><span>游戏加速</span><div class="s570-row"><button type="button" class="chip ${boostOn ? 'on' : ''}" data-s570-boost="1" aria-pressed="${boostOn}">开启</button><button type="button" class="chip ${!boostOn ? 'on' : ''}" data-s570-boost="0" aria-pressed="${!boostOn}">关闭</button></div><small>${esc(boostNote)}</small></div>
      <div class="s570-tile" data-s575-idle><span>闲时自动预热</span><small>${esc(idleTxt)}</small></div>
    </div>
    <details class="s570-tools" data-fold="tools837"${st.active||health.issues?' open':''}>
      <summary>备份、云端对照与诊断${st.active?' · 正在采样':''}${health.issues?' · '+health.issues+' 项异常':''}</summary>
      <div class="s570-grid">
      <div class="s570-tile"><span>云端对照（只读）</span><small data-s570-syncdiff>${syncDiff}</small></div>
      <div class="s570-tile"><span>配置与备份</span><div class="s570-row"><button type="button" class="chip" data-s570-export>导出配置</button><button type="button" class="chip" data-s570-import>导入配置</button>${backupBtn}</div><small data-s570-prefmsg></small></div>
      <div class="s570-tile"><span>真机健康诊断</span>${diagnostic}<div class="s570-row"><button type="button" class="chip" data-s570-sample>${sampleLabel}</button><button type="button" class="chip" data-s570-diag>复制脱敏诊断码</button></div><small data-s570-diagmsg></small></div>
      </div>
    </details>
  </section>`;
}

G.PCP_UI570 = {
  endgameStockRoi,stockQuote638,queueInput726,queuePrefs641,trainingQueue641,queueId641,changeQueue641,passengerPlan645,passengerQueue645,
  dailyCockpit,
  dexChannel,
  dexChannelHtml,
  tradeListingAdvisor,tradeStatus590,
  readShinyGoal679,
  writeShinyGoal679,
  livingShinyCard679,
  exportPrefs,
  importPrefs,
  settingsQuickHub,refreshQuick837,priorityFriendsCard633,
  PREF_ALLOWLIST
};
})(typeof globalThis !== 'undefined' ? globalThis : self);
