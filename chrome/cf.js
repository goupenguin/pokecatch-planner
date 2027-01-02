/* 糖果工厂（今日属性）最优 6 只：照游戏源码 CandyRun（app.221fb9ce33.js，游戏 0.6.23）的规则模拟一整趟。
   规则：每天一个属性，所有对手都是这个属性；每层 6 只，从「该属性、非传说/幻、已完全进化、图鉴号不超过已通关地区」的池子里，
   用种子 candy|日期|层数 抽；1～56 层等级 80→100，60 层起每 5 层 +1 阶（最多 5 阶，每阶全能力×1.15），80 层以后再每层 +4%；
   每 5 层是糖果层（不打）并回满血。伤害公式含 1.06^(等级差)、会心 1/24×1.5、乱数 0.85～1、训练家对手伤害×0.9。
   只读存档副本，纯计算，不碰游戏。数据：data/bloc.json（种族值/属性/克制表）、data/moves.json（招式表）、data/species.json、data/evo.json。 */
(function(G){'use strict';
const F={};let X=null,MD=null,SP=null,EV=null;const SK=['hp','atk','def','spa','spd','spe'];
const R={CURVE:[[1,80],[56,100]],RANK_FROM:60,RANK_EVERY:5,RANK_MAX:5,RANK_STAT:1.15,OVER_AFTER:.04,STEP:5,CAMP:5,SIZE:6,TEAM:6,GAP:1.06,CRIT:1/24,CRITX:1.5,FOE_DMG:.9,HPMAX:2.5,HPSC:1.5,HPB:1.1};
F.RULES=R;
const K581=G.PCPCombatCore569||null;
// VX581: 共享活动编队规则/哈希/PRNG/口味曲线/克制表均复用 combat-core569.js
const EV_SB=K581?.EV_SB||new Set([386,479,487,492,493,641,642,645,646,648,649,720]);
const EV_MEGA=K581?.EV_MEGA||new Set([70031,70061,70062,70091,70151,70181,70651,70801,70941,71151,71271,71301,71421,71501,71502,71811,72081,72121,72141,72291,72481,72541,72571,72601,72821,73021,73031,73061,73081,73101,73191,73231,73341,73541,73591,73621,73731,73761,73801,73811,73821,73831,73841,74281,74451,74481,74601,74751,75311,77191]);
const evSingle=K581?.evSingle||(id=>{const b=id>=1000?(id/100)|0:id;return EV_SB.has(b)?b:0});
const evKey=K581?.evKey||(m=>EV_MEGA.has(m.i)?'mega':(evSingle(m.i)?'single:'+evSingle(m.i):(m.s?'shiny:':'mon:')+m.i));
const evKeyNum575=K581?.evKeyNum||(m=>{const id=m.i;if(EV_MEGA.has(id))return -1;const b=id>=1000?(id/100)|0:id;if(EV_SB.has(b))return -10-b;return (id<<1)|(m.s?1:0)});
const evLegal=K581?.evLegal||(team=>{
  const n=team.length,ks=new Int32Array(n);
  for(let i=0;i<n;i++){
    const m=team[i],k=evKeyNum575(m);
    for(let j=0;j<i;j++)if(ks[j]===k)return false;
    ks[i]=k;
    const id=m.i;
    if(k===-1){const base=((id-70000)/10)|0;for(let j=0;j<n;j++)if(team[j].i===base)return false}
    else if(id===643){for(let j=0;j<n;j++)if(team[j].i===64602)return false}
    else if(id===644){for(let j=0;j<n;j++)if(team[j].i===64601)return false}
  }
  return true;
});
F.legal=team=>{
  const n=team.length;
  if(n>R.TEAM)return false;
  for(let i=0;i<n;i++){
    const u=team[i].u;if(u==null)continue;
    const su=String(u);
    for(let j=i+1;j<n;j++){const uj=team[j].u;if(uj!=null&&String(uj)===su)return false}
  }
  return evLegal(team);
};
F.own453=m=>!!m&&!m.link89&&!String(m.u).startsWith('f:');
F.available141=m=>(!m.w||m.w==='box'||m.w==='team')&&F.own453(m);
// Holdouts never enter a return-from-underground comparison either.
// A standalone event worker receives the resolved IDs from its caller.
F.candyPool494=(snap,held=G.PCP?.raidGuard106?.(snap)?.held)=>{
  if(!held?.length)return snap.mons;
  const reserved=new Set(held.map(String));
  return snap.mons.filter(m=>!reserved.has(String(m.u)));
};
// The two factories have no friend slot. Only the player's own deployed
// originals can return to the box. A friend's underground copy never can.
F.returning453=(mons,box)=>{
  if(mons.length<=box.length)return null;
  const all=mons.filter(F.own453);
  if(all.length<=box.length)return null;
  return all.map(m=>!m.w||m.w==='box'?m:{...m,w:'box'});
};
F.LIGHT314=12;
F.DEEP314=32;
// Do not extrapolate a previous type's calibration to today's run.
F.CAL=1;
let _cfFmt581=null;
F.today=()=>G.PCP?.ugDate?G.PCP.ugDate():(_cfFmt581||(_cfFmt581=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}))).format(new Date());
const best176=new Map(),movesCache575=new Map();
let tcMat575=null,spT1_575=null,spT2_575=null,typeIdx575=null;
const gapPow575=K581?.LEVEL_GAP||Float64Array.from({length:201},(_,i)=>Math.pow(R.GAP,i-100));
let modern736=false;
// A proposed five-rank form counts once even if both colours are owned.
// Project only the form on the proposed team, never the whole shortlist.
F.promoted736=(snap,m)=>{
  if(!snap?.client640||!(m.r>=5)||!(m.i===493||m.i>=49301&&m.i<=49317)||String(m.u).startsWith('f:'))return m;
  const mastered=(snap.god736?.colours?.[+!!m.s]??snap.god736)?.mastered;
  if(!mastered&&snap.god736)return m;
  const count=mastered?(mastered.length+Number(!mastered.includes(m.i))):1;
  const god736=G.PCP?.godBonus736?.(count)??(count>=18?.2:count*.01);
  return m.god736===god736?m:{...m,god736};
};
F.useClient736=snap=>{
  const modern=snap?.client640===true;
  if(modern===modern736)return;
  modern736=modern;
  if(X&&MD)F.set(X,MD,SP,EV);
};
F.set=(bloc,moves,species,evo)=>{
  if(K581?.bloc736)bloc=K581.bloc736(bloc,modern736);
  if(K581?.moveData736)moves=K581.moveData736(moves,modern736);
  best176.clear();movesCache575.clear();X=bloc;MD=moves;SP=species&&species.sp||species||{};EV=evo||{from:{}};POOL={};CACHE=new WeakMap();FOES.clear();enemyCache.clear();
  typeIdx575=Object.create(null);
  F.TYPES.forEach((t,i)=>{typeIdx575[t]=i});
  tcMat575=new Float64Array(18*18).fill(1);
  if(X?.tc){
    for(let i=0;i<18;i++){
      const row=X.tc[F.TYPES[i]];if(!row)continue;
      for(let j=0;j<18;j++){const v=row[F.TYPES[j]];if(v!==undefined)tcMat575[i*18+j]=v}
    }
  }
  spT1_575=Object.create(null);spT2_575=Object.create(null);
  if(X?.sp){
    for(const k in X.sp){
      const tys=X.sp[k][1];
      spT1_575[k]=typeIdx575[tys[0]]??-1;
      spT2_575[k]=tys.length>1?(typeIdx575[tys[1]]??-1):-1;
    }
  }
};
F.ready=()=>!!(X&&MD);
const fnv=K581?.fnv1a||(s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0});
const rng=K581?.pmRng||(seed=>{let r=seed%2147483647||1;return()=>(r=r*16807%2147483647)/2147483647});
F.TYPES=['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
F.ZH=K581?.TYPE_ZH||{normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
const lvAt=f=>{const c=R.CURVE;for(let i=1;i<c.length;i++){const [a,b]=c[i-1],[d,e]=c[i];if(f<=d)return b+(e-b)*(f-a)/(d-a)}return 100};
F.levelOf=f=>Math.min(100,Math.floor(lvAt(f)));
F.rankOf=f=>f<R.RANK_FROM?0:Math.min(R.RANK_MAX,1+Math.floor((f-R.RANK_FROM)/R.RANK_EVERY));
F.multOf=f=>1+R.OVER_AFTER*Math.max(0,f-(R.RANK_FROM+(R.RANK_MAX-1)*R.RANK_EVERY));
let POOL={};
// 游戏 CandyRun.poolOf：按图鉴号顺序；池子不足 6 只就放宽到所有带这个属性的
F.pool=(type,maxDex=721)=>{const k=type+'|'+maxDex;if(POOL[k])return POOL[k];
  const evolves=new Set();for(const [to,arr] of Object.entries(EV.from||{}))for(const x of arr)if(+to<=maxDex&&!(+x.from===137&&+to===233))evolves.add(+x.from); // 0.6.251 CandyRun retains Porygon in the normal pool.
  const babies=new Set([172,173,174,175,236,238,239,240,298,360,406,433,438,439,440,446,447,458]);
  const ok=id=>{const s=X.sp[id],q=SP[id];return id<=maxDex&&s&&s[1].includes(type)&&!(q&&q.L)&&!babies.has(id)};
  const ids=Object.keys(X.sp).map(Number).filter(ok).sort((a,b)=>a-b);const fin=ids.filter(id=>!evolves.has(id));
  const next=[151,251,386,493].find(limit=>limit>maxDex);
  return POOL[k]=fin.length>=R.SIZE?fin:ids.length||!next?ids:F.pool(type,next)};
// Floor encounters depend only on the day, type and dex limit, not on the
// candidate team. Reuse them throughout team search; bound worker memory.
const FOES=new Map(),enemyCache=new Map();
function floorFoes(day,floor,type,maxDex){const k=day+'|'+floor+'|'+type+'|'+(maxDex||721);let v=FOES.get(k);if(v)return v;const P=F.pool(type,maxDex),r=rng(fnv(`candy|${day}|${floor}`));v=Array.from({length:R.SIZE},()=>P[Math.floor(r()*P.length)]);v.doubleRoll=rng(fnv('dbl|'+day+'|'+floor))();if(FOES.size>=12000)FOES.clear();FOES.set(k,v);return v}
// Keep the public result independent so callers cannot mutate cached encounters.
F.foes=(day,floor,type,maxDex)=>floorFoes(day,floor,type,maxDex).slice();
const eff=(t,types)=>types.reduce((a,p)=>a*((X.tc[t]&&X.tc[t][p])??1),1);
// Match TASTES.eff including operation order before the game floors each stat.
const tmult=(ta,k)=>K581?K581.tasteMult(ta,k,X.dis):(!ta||k==='hp'?1:1+.2*((1-.4)*(1-(1-Math.min(Math.max(+(ta.up?.[k])||0,0),25)/25)**2)+.4*(Math.min(Math.max(+(ta.up?.[k])||0,0),25)/25))-(k===ta.h?X.dis:0));
F.tasteMult=tmult;
function stats(id,lv,mult,taste){const b=X.sp[id][0],o={};SK.forEach((k,i)=>{o[k]=k==='hp'?Math.floor((Math.floor(2*b[0]*lv/100)+lv+10)*mult):Math.floor((Math.floor(2*b[i]*lv/100)+5)*mult*tmult(taste,k))});
  o.max=Math.floor(o.hp*Math.min(R.HPMAX,1+R.HPSC*lv/100)*R.HPB);return o}
const CRIT_FACTOR575=1+R.CRIT*(R.CRITX-1);
function moves(id,lv,ban){
  const hasBan=!!(ban&&ban.length);
  if(!hasBan){
    const ck=id*128+lv;
    const hit=movesCache575.get(ck);
    if(hit)return hit;
    const row=MD.learn[id]||[],out=[],tys=X.sp[id]?.[1]||[];
    for(let j=0;j<row.length;j+=2){
      if(row[j]>lv)continue;
      const mv=MD.mv[row[j+1]];if(!mv||mv[5]||!(mv[3]>0))continue;
      out.push({ti:typeIdx575[mv[1]]??-1,phys:mv[2]==='phys',pow:modern736&&K581?.mean736?mv[3]*K581.mean736(mv[0]):mv[3],stab:tys.includes(mv[1])?1.5:1,acc:Math.min(1,(mv[4]||100)/100),raw:mv});
    }
    if(movesCache575.size>8192)movesCache575.clear();
    movesCache575.set(ck,out);return out;
  }
  const row=MD.learn[id]||[],bs=new Set(ban),out=[],tys=X.sp[id]?.[1]||[];
  for(let j=0;j<row.length;j+=2){
    if(row[j]>lv)continue;
    const mv=MD.mv[row[j+1]];if(!mv||mv[5]||!(mv[3]>0)||bs.has(mv[0]))continue;
    out.push({ti:typeIdx575[mv[1]]??-1,phys:mv[2]==='phys',pow:modern736&&K581?.mean736?mv[3]*K581.mean736(mv[0]):mv[3],stab:tys.includes(mv[1])?1.5:1,acc:Math.min(1,(mv[4]||100)/100),raw:mv});
  }
  if(!out.length)return moves(id,lv,null);
  return out;
}
// 一次出手的期望伤害（含命中、会心、乱数平均）：挑对这只对手最痛的招（游戏每次出招按真实能力挑伤害最高的）
function hit(a,d,mvs,mul){
  let best=0;
  const dt1=spT1_575[d.id],dt2=spT2_575[d.id];
  const diff=a.lv-d.lv,gap=diff>=-100&&diff<=100?gapPow575[100+diff]:Math.pow(R.GAP,diff);
  const c2=2*a.lv/5+2,aAtk=a.st.atk,aSpa=a.st.spa,dDef=d.st.def,dSpd=d.st.spd;
  const scale=CRIT_FACTOR575*mul;
  for(let i=0;i<mvs.length;i++){
    const m=mvs[i],ti=m.ti;
    let e=1;
    if(ti>=0){
      const row=ti*18;
      if(dt1>=0)e=tcMat575[row+dt1];
      if(dt2>=0)e*=tcMat575[row+dt2];
    }
    if(!e)continue;
    const base=(c2*m.pow*(m.phys?aAtk:aSpa)/(m.phys?dDef:dSpd)/50+2)*m.stab*e*gap;
    const v=(base*.925>1?base*.925:1)*scale*m.acc;
    if(v>best)best=v;
  }
  return best||1;
}
let CACHE=new WeakMap();
function foeUnit(id,floor){const lv=F.levelOf(floor),m=Math.pow(R.RANK_STAT,F.rankOf(floor))*F.multOf(floor);const st=stats(id,lv,m,null);return {id,lv,st,mvs:moves(id,lv,null)}}
function allyUnit(m,shb){const lv=Math.min(100,m.l||1),rk=Math.min(R.RANK_MAX,Math.max(0,Math.floor(+m.r||0)));const mult=(1+(m.s?shb(m):0))*(1+(modern736&&m.god736||0))*Math.pow(R.RANK_STAT,rk);
  return {u:m.u,id:m.i,lv,st:stats(m.i,lv,mult,m.taste),mvs:moves(m.i,lv,m.b),memo575:new Map()}}
function duelK(a,foeId,floor){
  const k=floor*1000000+Number(foeId);
  // The graduate arena already indexes by the exact wave slot. Don't
  // allocate a second entry for the same matchup in the general cache.
  if(a.id641!=null)return matchup641(a,k,foeId,floor);
  let memo=a.memo575;
  if(!memo){memo=CACHE.get(a);if(!memo){memo=new Map();CACHE.set(a,memo)}}
  let v=memo.get(k);
  if(!v){v=matchup641(a,k,foeId,floor);memo.set(k,v)}
  return v;
}
function matchup641(a,k,foeId,floor){
  let e=enemyCache.get(k);
  if(!e){e=foeUnit(foeId,floor);if(enemyCache.size>=4096)enemyCache.clear();enemyCache.set(k,e)}
  const dA=hit(a,e,a.mvs,R.ALLY_K||1),aFirst=a.st.spe>e.st.spe?1:a.st.spe<e.st.spe?0:.5;
  // A guaranteed first-hit KO has no reply. Only the arena's fixed slots
  // use this sentinel. General duels and timing reports keep both damages.
  const dE=a.id641!=null&&aFirst>=.5&&dA>=e.st.max?0:hit(e,a,e.mvs,R.FOE_DMG);
  return {dA,dE,eHp:e.st.max,aFirst};
}
function unopposed641(a,id,f,index){
  // A lone defender can still be hit by the unopposed second enemy.
  const d=duel176(a,id,f,index);
  if(!d.dE){
    const e=enemyCache.get(f*1000000+Number(id))||foeUnit(id,f);
    d.dE=hit(e,a,e.mvs,R.FOE_DMG);
  }
  return d.dE;
}
// 一趟：血量跨层保留，每 5 层回满。
// 0.4.22-acc：按游戏习惯「自动换人」——当前倒下后从仍存活的队员里挑对这只对手伤害最高的上场（不再死守固定顺序）。
// 双打：源码 DOUBLE_CHANCE=.3；这里用期望近似——30% 概率本层按 2v2（两名我方同时打两名对手），其余 1v1。
F.DOUBLE=0.3;
// Record order dependencies only for a fixed set of six. A tied damage
// choice depends on which equal hitter comes first, not on the other slots.
// In one search, each floor and opponent slot names exactly one foe.
// Do not keep a second table for general-purpose runs or forecasts.
const CF_HP575=new Float64Array(8);
function duel176(a,id,f,index){
  if(!a.table176||index==null)return duelK(a,id,f);
  const key=f*R.SIZE+index;
  let v=a.table176[key];
  if(v===undefined){
    v=duelK(a,id,f);a.table176[key]=v;
    if(a.dA575&&key<a.dA575.length){a.dA575[key]=v.dA;a.dE575[key]=v.dE;a.eHp575[key]=v.eHp;a.aF575[key]=v.aFirst}
  }
  return v;
}
function pickBest(units,hp,foeId,floor,skip=-1,proof=null,index){
  let bi=-1,bd=-1,ties=0;
  const nU=units.length,key=index!=null?floor*R.SIZE+index:-1;
  for(let i=0;i<nU;i++){
    if(i===skip||hp[i]<=0)continue;
    const u=units[i];
    let v;
    if(key>=0&&u.dA575&&key<u.dA575.length){
      v=u.dA575[key];
      if(v<0)v=duel176(u,foeId,floor,index).dA;
    }else v=duel176(u,foeId,floor,index).dA;
    if(v>bd){bd=v;bi=i;ties=0}
    else if(proof&&v===bd)ties|=1<<u.index;
  }
  if(ties)proof[units[bi].index]|=ties;
  return bi;
}
// 0.4.22-acc2：TT 统计模拟回合数，SS 统计源码 Adventure.Gs() 步数（糖果层 1 步；训练家层 battleStart+floorClear 2 步 + 每次单方出手 1 步 + 每次补位换人 1 步），只给耗时估算用，不影响层数结果。
let TT=0,SS=0;
function duel1(units,hp,id,f,slot,proof,index){
  let eh=-1,firstAlly=true;
  const key=index!=null?f*R.SIZE+index:-1;
  while(true){
    const i=slot&&slot.i>=0&&hp[slot.i]>0?slot.i:pickBest(units,hp,id,f,-1,proof,index);
    if(slot)slot.i=i;
    if(i<0)return false;
    if(!firstAlly)SS++;
    firstAlly=false;
    const u=units[i];
    let dA,dE,eHp,aFirst;
    if(key>=0&&u.dA575&&key<u.dA575.length&&u.dA575[key]>=0){
      dA=u.dA575[key];dE=u.dE575[key];eHp=u.eHp575[key];aFirst=u.aF575[key];
    }else{
      const d=duel176(u,id,f,index);dA=d.dA;dE=d.dE;eHp=d.eHp;aFirst=d.aFirst;
    }
    if(eh<0)eh=eHp;
    if(aFirst>=.5&&eh>0&&dA>=eh){TT++;SS++;return true}
    const nA=Math.ceil(eh/dA),nE=Math.ceil(hp[i]/dE);
    const first=aFirst>=.5;
    if(first?nA<=nE:nA<nE){
      TT+=nA;SS+=first?(2*nA-1):(2*nA);
      const nh=hp[i]-(first?nA-1:nA)*dE;
      hp[i]=nh<1?0.5:nh;
      return true;
    }
    TT+=nE;SS+=first?(2*nE):(2*nE-1);
    eh-=(first?nE:nE-1)*dA;
    hp[i]=0;
  }
}
function duel2(units,hp,idA,idB,f,proof,index){// 2v2：两名不同存活我方并行各打一只，先手击倒免反伤，倒下再补人
  let ehA=-1,ehB=-1,needA=true,needB=true;
  const nU=units.length,keyA=index!=null?f*R.SIZE+index:-1,keyB=keyA>=0?keyA+1:-1;
  let biA=-1,biB=-1,prevNeedA=true,hadKo=true;
  while(needA||needB){
    let alive=false;for(let i=0;i<nU;i++)if(hp[i]>0){alive=true;break}
    if(!alive)return false;
    TT++;let koAlly=false,used=-1;
    if(needA){
      const bi=(!hadKo&&biA>=0&&hp[biA]>0)?biA:(biA=pickBest(units,hp,idA,f,used,proof,index));
      if(bi<0){
        let target=-1;for(let i=0;i<nU;i++)if(hp[i]>0){target=i;break}
        if(target<0)return false;
        const damage=unopposed641(units[target],idA,f,index);hp[target]=hp[target]>damage?hp[target]-damage:0;SS++;
      }else{
        used=bi;const u=units[bi];
        let dA,dE,eHp,aFirst;
        if(keyA>=0&&u.dA575&&keyA<u.dA575.length&&u.dA575[keyA]>=0){dA=u.dA575[keyA];dE=u.dE575[keyA];eHp=u.eHp575[keyA];aFirst=u.aF575[keyA]}
        else{const d=duel176(u,idA,f,index);dA=d.dA;dE=d.dE;eHp=d.eHp;aFirst=d.aFirst}
        if(ehA<0)ehA=eHp;
        if(aFirst>=.5){ehA-=dA;if(ehA<=0){needA=false;SS++}else{SS+=2;hp[bi]-=dE;if(hp[bi]<1){hp[bi]=0;koAlly=true}}}
        else{hp[bi]-=dE;if(hp[bi]<1){hp[bi]=0;koAlly=true;SS++}else{ehA-=dA;if(ehA<=0)needA=false;SS+=2}}
      }
    }
    if(needB){
      const bi=(!hadKo&&prevNeedA===needA&&biB>=0&&biB!==used&&hp[biB]>0)?biB:(biB=pickBest(units,hp,idB,f,used,proof,index+1));
      if(bi<0){
        let target=-1;for(let i=0;i<nU;i++)if(hp[i]>0){target=i;break}
        if(target<0)return false;
        const damage=unopposed641(units[target],idB,f,index+1);hp[target]=hp[target]>damage?hp[target]-damage:0;SS++;
      }else{
        used=bi;const u=units[bi];
        let dA,dE,eHp,aFirst;
        if(keyB>=0&&u.dA575&&keyB<u.dA575.length&&u.dA575[keyB]>=0){dA=u.dA575[keyB];dE=u.dE575[keyB];eHp=u.eHp575[keyB];aFirst=u.aF575[keyB]}
        else{const d=duel176(u,idB,f,index+1);dA=d.dA;dE=d.dE;eHp=d.eHp;aFirst=d.aFirst}
        if(ehB<0)ehB=eHp;
        if(aFirst>=.5){ehB-=dA;if(ehB<=0){needB=false;SS++}else{SS+=2;hp[bi]-=dE;if(hp[bi]<1){hp[bi]=0;koAlly=true}}}
        else{hp[bi]-=dE;if(hp[bi]<1){hp[bi]=0;koAlly=true;SS++}else{ehB-=dA;if(ehB<=0)needB=false;SS+=2}}
      }
    }
    prevNeedA=needA;hadKo=koAlly;
    if(koAlly&&(needA||needB))SS++;
  }
  return true;
}
function fightFloor637(units,hp,foes,f,slot,proof,double,heal){
  const fLen=foes.length;let ok=true;SS+=2;
  if(double){
    for(let k=0;k<fLen&&ok;k+=2){
      if(k>0)SS++;
      const a=foes[k],b=foes[k+1];
      if(b!=null){
        if(!heal)ok=duel2(units,hp,a,b,f,proof,k);
        else{ok=true;for(let r=0;!duel2(units,hp,a,b,f,proof,k);r++){heal();if(r>=2)break}}
      }else{
        if(!heal)ok=duel1(units,hp,a,f,slot,proof,k);
        else{ok=true;for(let r=0;!duel1(units,hp,a,f,slot,proof,k);r++){heal();if(r>=2)break}}
      }
    }
  }else{
    for(let k=0;k<fLen;k++){
      if(k>0)SS++;
      if(!heal){if(!duel1(units,hp,foes[k],f,slot,proof,k)){ok=false;break}}
      else{for(let r=0;!duel1(units,hp,foes[k],f,slot,proof,k);r++){heal();if(r>=2)break}}
    }
  }
  return ok;
}
// Each bit represents one of the 12 existing shifts, in its original order.
// A group is one identical party state. Split before the first different
// battle, and join survivors only at a full heal. This scratch space belongs
// to a single arena (one day, type, dex limit and set of waves).
F.campBatch637=(day,type,maxDex,waves)=>{
  const even=0x555,odd=0xaaa,groups=new Uint16Array(12);
  const health=Array.from({length:12},()=>new Float64Array(R.TEAM));
  const doubleAt=[],chance=F.DOUBLE,slot={i:0};
  // Between two full heals, bound what a single ally can lose even if it
  // fights every enemy from full HP. Two such survivors guarantee both
  // doubles slots are occupied, so nobody takes an unopposed extra attack.
  const survival=new WeakMap(),limit=20*R.STEP;
  function survives(a){
    let mask=survival.get(a);
    if(mask!==undefined)return mask;
    mask=0;
    if(a.id641!=null&&a.table176&&!a.dA575){
      const size=(limit+1)*R.SIZE;
      a.dA575=new Float64Array(size).fill(-1);
      a.dE575=new Float64Array(size);
      a.eHp575=new Float64Array(size);
      a.aF575=new Float32Array(size);
    }
    camps:for(let start=1,bit=1;start<=limit;start+=R.STEP,bit<<=1){
      let hp=a.st.max;
      for(let f=start;f<start+R.STEP-1;f++){
        const foes=waves[f]??=floorFoes(day,f,type,maxDex);
        for(let k=0;k<foes.length;k++){
          const d=duel176(a,foes[k],f,k),first=d.aFirst>=.5;
          if(first&&d.dA>=d.eHp)continue;
          if(!(d.dA>0&&d.dE>0&&d.eHp>0))continue camps;
          // Singles round up the quotient. Doubles subtract on each turn.
          // Use the larger count, with a conservative cutoff for slow duels.
          let left=d.eHp-d.dA,hits=1;
          while(left>0){if(++hits>32)continue camps;left-=d.dA}
          hp-=(Math.max(hits,Math.ceil(d.eHp/d.dA))-(first?1:0))*d.dE;
          if(!(hp>1.001))continue camps;
        }
      }
      if(hp>1.001)mask|=bit;
    }
    survival.set(a,mask);return mask;
  }
  // Only the graduate arena supplies order records, scoped to exactly the
  // same six combatants. Check each constraint recorded by pickBest and by
  // the sticky lead rule before reusing either set of six attempts.
  function match(units,records){
    if(!records)return;
    choices:for(const r of records){
      let prior=0;
      for(let i=0;i<units.length;i++){
        const idx=units[i].index;
        if(r.proof[idx]&prior)continue choices;
        prior|=1<<idx;
      }
      return r.values;
    }
  }
  return function batch(units,start=1,cap=300,orders=null){
    const n=units.length;
    if(n>R.TEAM||chance!==F.DOUBLE){
      const result=new Array(12);
      for(let i=0;i<12;i++)result[i]=F.run(units,day,type,{maxDex,waves,safeStart:start,cap,shift:i/12,sticky:!(i&1)});
      return result;
    }
    const fixed=match(units,orders?.fixed),free=match(units,orders?.free);
    if(fixed&&free&&fixed===free)return fixed.slice();
    const result=new Array(12);
    if(fixed)for(let i=0;i<12;i+=2)result[i]=fixed[i];
    if(free)for(let i=1;i<12;i+=2)result[i]=free[i];
    if(fixed&&free)return result;
    const stickyProof=orders&&!fixed?new Uint8Array(n):null;
    const freeProof=orders&&!free?new Uint8Array(n):null;
    if(orders){
      if(stickyProof)(orders.fixed??=[]).push({proof:stickyProof,values:result});
      if(freeProof)(orders.free??=[]).push({proof:freeProof,values:result});
    }
    let one=0,two=0;
    if(n>=2&&start<=limit)for(let i=0;i<n;i++){
      const mask=survives(units[i]);two|=one&mask;one|=mask;
    }
    let alive=(fixed?0:even)|(free?0:odd),count=0;
    for(let f=start;f<=cap;f++){
      if(f%R.STEP===0){count=0;continue}
      if(!count&&f<=limit&&f%R.STEP===1&&(two&(1<<((f-1)/R.STEP)))){
        f+=R.STEP-1;continue;
      }
      if(!count){
        if(alive&even)groups[count++]=alive&even;
        if(alive&odd)groups[count++]=alive&odd;
        for(let g=0;g<count;g++)for(let j=0;j<n;j++)health[g][j]=units[j].st.max;
      }
      const foes=waves[f]??=floorFoes(day,f,type,maxDex);
      let doubles=doubleAt[f];
      if(doubles===undefined){
        doubles=0;
        if(foes.length>=2&&chance>0)for(let i=0;i<12;i++)
          if((foes.doubleRoll+i/12)%1<chance)doubles|=1<<i;
        doubleAt[f]=doubles;
      }
      if((doubles&alive)&&(alive&~doubles)){
        const before=count;
        for(let g=0;g<before;g++){
          const mask=groups[g],split=mask&doubles;
          if(!split||mask===split)continue;
          groups[g]=mask^split;groups[count]=split;
          const from=health[g],to=health[count++];
          for(let j=0;j<n;j++)to[j]=from[j];
        }
      }
      for(let g=0;g<count;g++){
        const mask=groups[g],hp=health[g];
        const sticky=mask&even,dual=!!(mask&doubles);
        if(sticky){
          slot.i=-1;
          for(let j=0;j<n;j++)if(hp[j]>0){slot.i=j;break}
          if(stickyProof&&slot.i>=0&&(!dual||foes.length%2)){
            let rest=0;
            for(let j=slot.i+1;j<n;j++)if(hp[j]>0)rest|=1<<units[j].index;
            stickyProof[units[slot.i].index]|=rest;
          }
        }
        if(fightFloor637(units,hp,foes,f,sticky?slot:null,sticky?stickyProof:freeProof,dual,null))continue;
        for(let bits=mask;bits;bits&=bits-1)result[31-Math.clz32(bits&-bits)]=f-1;
        alive^=mask;
        if(!alive)return result;
        groups[g]=groups[--count];health[g]=health[count];health[count]=hp;g--;
      }
    }
    for(let bits=alive;bits;bits&=bits-1)result[31-Math.clz32(bits&-bits)]=Math.max(cap,start-1);
    return result;
  };
};
// o.trace：传入数组时逐层记录 {f,turns,steps,camp}（糖果层 turns=0,steps=1）；o.through：输了也不停（全队回满后重打这只），
// 只用于「打到指定层要多少步/回合」的耗时估算，正常预测层数不要开。
F.run=(units,day,type,o={})=>{const maxDex=o.maxDex||721,cap=o.cap||300,nU=units.length;
  const hp=nU<=8&&!o.trace&&!o.through?CF_HP575:new Float64Array(nU);
  for(let j=0;j<nU;j++)hp[j]=units[j].st.max;
  let cleared=(o.safeStart||1)-1;
  const dbl=o.double==null?F.DOUBLE:o.double;const tr=Array.isArray(o.trace)?o.trace:null,thr=!!o.through;
  const sticky=!!o.sticky,shift=o.shift||0,proof=o.proof||null,waves=o.waves||null;
  const slotObj=sticky?{i:0}:null;
  const heal=()=>{for(let j=0;j<nU;j++)hp[j]=units[j].st.max};
  for(let f=o.safeStart||1;f<=cap;f++){
    if(f%R.STEP===0){cleared=f;for(let j=0;j<nU;j++)hp[j]=units[j].st.max;SS++;if(tr)tr.push({f,turns:0,steps:1,camp:1});continue}
    let slot=null;
    if(sticky){let fi=-1;for(let j=0;j<nU;j++)if(hp[j]>0){fi=j;break}slotObj.i=fi;slot=slotObj}
    const foes=waves?(waves[f]??=floorFoes(day,f,type,maxDex)):floorFoes(day,f,type,maxDex);
    const t0=TT,s0=SS;
    const useDbl=dbl>0&&foes.length>=2;
    if(proof&&slot&&slot.i>=0&&(!useDbl||(foes.doubleRoll+shift)%1>=dbl)){
      for(let j=slot.i+1;j<nU;j++)if(hp[j]>0)proof[units[slot.i].index]|=1<<units[j].index;
    }
    const ok=fightFloor637(units,hp,foes,f,slot,proof,useDbl&&((foes.doubleRoll+shift)%1)<dbl,thr?heal:null);
    if(tr)tr.push({f,turns:TT-t0,steps:SS-s0,camp:0});
    if(!ok)return cleared;
    cleared=f;
  }
  return cleared};
F.DAYS=n=>{const o=[];const t0=Date.UTC(2026,10,1);for(let i=0;i<n;i++)o.push(new Date(t0+i*86400000*7+i*86400000).toISOString().slice(0,10));return o};
F.evalTeam=(team,type,shb,o={})=>{const us=team.map(m=>allyUnit(m,shb));const days=o.days||F.DAYS(o.nDays||6);const fl=days.map((d,i)=>F.run(us,d,type,{...o,shift:o.today?i/days.length:0,sticky:o.today&&i%2===0})).sort((a,b)=>a-b);
  return {avg:fl.reduce((a,b)=>a+b,0)/fl.length,lo:fl[0],hi:fl[fl.length-1],med:fl[fl.length>>1],floors:fl}};
// 单只「一条命能打掉几只」：在第 refF 层，满血连着打池子里的对手
function solo(a,type,refF,maxDex){const P=F.pool(type,maxDex);let tot=0;const step=Math.max(1,Math.floor(P.length/24));let n=0;
  for(let s=0;s<P.length;s+=step){let hp=a.st.max,k=0;for(let j=0;j<12&&hp>0;j++){const id=P[(s+j*7)%P.length];const d=duelK(a,id,refF);
      const nA=Math.ceil(d.eHp/d.dA),nE=Math.ceil(hp/d.dE),first=d.aFirst>=.5;const win=first?nA<=nE:nA<nE;
      if(win){hp-=(first?nA-1:nA)*d.dE;k+=1}else{k+=((first?nE:nE-1)*d.dA)/d.eHp;hp=0}}tot+=k;n++}
  return tot/n}
F.supports140=m=>!!(X.sp[m.i]&&MD.learn[m.i]);
F.trainingScore=(m,type,shb,maxDex,ref)=>solo(allyUnit(m,shb),type,ref,maxDex);
// 最优 6 只：先按单只能力挑候选，再在候选里逐位换人（含出场顺序），按实际奖励比较，同时保留稳健阵容作为备选
// Store only a complete search. The caller may reuse a worker for multiple
// days, save owners or dex bonuses. Inputs include the actual bonus per unit.
F.best=(mons,type,shb,o={})=>{
  if(!F.ready()||!o.today||o.reuse||o.exhaustive||o.baseline||o.quick||typeof structuredClone!=='function')
    return search176(mons,type,shb,o);
  // Only a matching attempt's lineup and floor affect this search. Timing,
  // rewards, feed counters and unavailable members cannot enter search176.
  const last=o.last?.day===o.today&&o.last.type===type?o.last:null;
  const rows=[];
  for(const m of mons)if(F.available141(m)&&X.sp[m.i]&&MD.learn[m.i]){
    const t=m.taste,u=t?.up;
    rows.push([m.u,m.i,m.l,m.r,m.b,!!m.s,modern736&&m.god736,m.s?shb(m):0,
      t?.h,u?.atk||0,u?.def||0,u?.spa||0,u?.spd||0,u?.spe||0]);
  }
  const key=JSON.stringify([o.owner,type,o.today,last?.team?.length===R.TEAM?last.team:null,last?.floor>0?last.floor:null,
    o.seedIds,o.refF,o.cand,o.maxDex,F.DOUBLE,F.CAL,R,rows]);
  if(best176.has(key))return structuredClone(best176.get(key));
  const result=search176(mons,type,shb,o);
  if(result&&(!o.deadline||o.deadline-Date.now()>6000)){
    if(best176.size>=4)best176.delete(best176.keys().next().value);
    best176.set(key,structuredClone(result));
  }
  return result;
};
F.safeStart311=(a,safe,waves,day,type,maxDex)=>{
    if(safe.has(a))return safe.get(a);
    let start=1;
    outer:for(let f=1;f<=100;f++){
      if(f%R.STEP===0){start=f+1;continue}
      const ids=waves[f]??=floorFoes(day,f,type,maxDex);
      for(const id of ids){
        const d=duelK(a,id,f);
        if(d.aFirst!==1||d.dA<d.eHp)break outer;
      }
    }
    safe.set(a,start);return start;
  };
function search176(mons,type,shb,o){if(!F.ready())return null;const maxDex=o.maxDex||721;const days=o.today?Array(o.baseline?4:12).fill(o.today):o.days||F.DAYS(o.nDays||6);
  const prepared=o.reuse||(()=>{
  const sc=[],seen=new Set();
  let packed=R.TEAM<=6;
  for(const m of mons)if(F.available141(m)&&X.sp[m.i]&&MD.learn[m.i]){
    const a=allyUnit(m,shb);
    if(String(m.u).includes('|'))packed=false;
    sc.push({m,a,v:solo(a,type,o.refF||85,maxDex),digit:0});
  }
  sc.sort((x,y)=>y.v-x.v);
  const cand=[];for(const x of sc){if(seen.has(x.m.u))continue;seen.add(x.m.u);cand.push(x);if(cand.length>=(o.cand||24))break}
  if(!cand.length)return null;
  const targets=F.pool(type,maxDex);
  const counters=(a,id)=>{
    const dt1=spT1_575[id],dt2=spT2_575[id];
    for(let i=0;i<a.mvs.length;i++){
      const ti=a.mvs[i].ti;if(ti<0)continue;
      const row=ti*18;let e=dt1>=0?tcMat575[row+dt1]:1;if(dt2>=0)e*=tcMat575[row+dt2];
      if(e>1)return true;
    }
    return false;
  };
  // Keep a specialist against each dual type and each super-effective attack type
  // even when overall solo rank is low, and never truncate them out of hillCand.
  const excludeTop=new Set(sc.slice(0,6).map(x=>x.m.u));
  const specialists678=F.specialists678(sc,type,shb,maxDex,o.today,excludeTop,6);
  for(const best of specialists678)if(!cand.includes(best))cand.push(best);
  const nWords=(targets.length+31)>>5;
  const ensureTab575=x=>{
    if(o.today&&!x.a.dA575){
      x.a.table176=[];
      x.a.dA575=new Float64Array(1206).fill(-1);
      x.a.dE575=new Float64Array(1206);
      x.a.eHp575=new Float64Array(1206);
      x.a.aF575=new Float64Array(1206);
    }
    if(!x.coverBits){
      const bits=new Uint32Array(nWords);
      for(let i=0;i<targets.length;i++)if(counters(x.a,targets[i]))bits[i>>5]|=1<<(i&31);
      x.coverBits=bits;
    }
  };
  for(const x of cand)ensureTab575(x);
    return {sc,cand,specialists678,targets,counters,safe:new WeakMap(),waves:[],ensureTab575,nWords,packed,digits:new Map()};
  })();
  if(!prepared)return null;
  const {sc,cand,specialists678=[],targets,counters,safe,ensureTab575,nWords}=prepared;
  const scores=new Map();
  // Six nonzero base-256 digits fit exactly in a JS number. Allocate digits
  // only for actual contenders, retaining the string fallback for large pools.
  const {packed,digits}=prepared;
  function scoreKey(t){
    if(packed&&t.length<=6){
      let key=0;
      for(let i=0;i<t.length;i++){
        const x=t[i];
        if(!x.digit){
          const uid=String(x.m.u);
          if(!digits.has(uid)){
            if(digits.size===255)return t.map(row=>String(row.m.u)).join('|');
            digits.set(uid,digits.size+1);
          }
          x.digit=digits.get(uid);
        }
        key=key*256+x.digit;
      }
      return key;
    }
    return t.map(x=>String(x.m.u)).join('|');
  }
  const waves=o.today?prepared.waves:null;
  let certificate=null,skipped=0;
  // Skip only whole camps where every possible active member outspeeds and
  // one-shots every foe in this model. Never skip traces, timing or live HP.

  const safeStart=a=>F.safeStart311(a,safe,waves,o.today,type,maxDex);
  const opt575={maxDex,safeStart:1,shift:0,sticky:false,waves,proof:null};
  function scenario(us,d,i){
    let ss=1;
    if(o.today&&!o.exhaustive){
      ss=1000;
      for(let k=0;k<us.length;k++){const s=safeStart(us[k]);if(s<ss)ss=s}
    }
    opt575.safeStart=ss;opt575.shift=o.today?i/days.length:0;opt575.sticky=!!(o.today&&i%2===0);opt575.proof=null;
    if(!certificate)return F.run(us,d,type,opt575);
    // A previous run is valid iff every order-dependent decision is unchanged.
    // No cross-team, cross-scenario, time-trace or persistent cache reuse.
    const certI=certificate[i];
    for(let ci=0;ci<certI.length;ci++){
      const entry=certI[ci];
      let seen=0,valid=true;
      for(let ui=0;ui<us.length;ui++){
        const idx=us[ui].index;
        if(entry.proof[idx]&seen){valid=false;break}
        seen|=1<<idx;
      }
      if(valid){skipped++;return entry.floor}
    }
    const proof=new Uint8Array(us.length);
    opt575.proof=proof;
    const floor=F.run(us,d,type,opt575);
    certI.push({proof,floor});
    return floor;
  }
  const pop32=v=>{v=v-((v>>>1)&0x55555555);v=(v&0x33333333)+((v>>>2)&0x33333333);return Math.imul((v+(v>>>4))&0x0f0f0f0f,0x01010101)>>>24};
  let best4Avg=-1e9;
  const ev=(t,screen4=false)=>{
    if(o.deadline&&Date.now()>o.deadline-350)throw Error('timeout');
    const key=scoreKey(t);
    const hitScore=scores.get(key);if(hitScore!==undefined)return hitScore;
    const nT=t.length,us=new Array(nT);
    for(let i=0;i<nT;i++){ensureTab575(t[i]);us[i]=t[i].a}
    const nD=days.length,fl=new Array(nD);
    let sum=0,lo=1e9;
    const doScreen=screen4&&nD>=12&&best4Avg>-1e8&&!o.exhaustive;
    const lim=doScreen?3:nD;
    for(let i=0;i<lim;i++){const v=scenario(us,days[i],i);fl[i]=v;sum+=v;if(v<lo)lo=v}
    if(doScreen){
      const avg3=sum/3;
      if(avg3<best4Avg-1.5){const cut=-1e9+avg3;scores.set(key,cut);return cut}
      for(let i=3;i<nD;i++){const v=scenario(us,days[i],i);fl[i]=v;sum+=v;if(v<lo)lo=v}
    }
    const avg=sum/nD;
    let covered=0;
    for(let w=0;w<nWords;w++){
      let m=0;for(let i=0;i<nT;i++)m|=t[i].coverBits[w];
      covered+=pop32(m);
    }
    const gaps=targets.length-covered;
    const score=o.baseline ? .55*lo+.45*avg-3*gaps/Math.max(1,targets.length):F.teamScore(fl,gaps,targets.length);
    if(nD>=12){const a3=(fl[0]+fl[1]+fl[2])/3;if(score>best&&a3>best4Avg)best4Avg=a3}
    scores.set(key,score);return score
  };
  let best=-1e12;
  let team=[];for(const x of sc){if(team.length>=R.TEAM)break;if(evLegal([...team,x].map(y=>y.m)))team.push(x)}
  if(!team.length)team=cand.slice(0,1);best=ev(team);
  if(o.today&&!o.baseline&&(!o.deadline||o.deadline-Date.now()>6000)){
    const backup=F.best(mons,type,shb,{...o,baseline:true,quick:true,last:null,reuse:prepared});
    const alt=backup.team.map(uid=>sc.find(x=>x.m.u===uid));
    if(ev(alt)>best){team=alt;best=ev(team)}
    // Test all single changes from the same base before greedy replacements.
    // A same-reward change at position 1 must not hide a payout at position 5.
    const altCand=Array.from(new Set([...cand.slice(0,10),...specialists678]));
    for(let i=0;i<alt.length;i++)for(const c of altCand){
      if(alt.includes(c)||o.deadline&&Date.now()>o.deadline-3500)continue;
      const trial=alt.slice();trial[i]=c;
      if(!evLegal(trial.map(x=>x.m)))continue;
      const score=ev(trial,true);if(score>best){team=trial;best=score}
    }
  }
  if(o.today&&o.last?.day===o.today&&o.last.type===type&&o.last.team?.length===R.TEAM){
    const saved=o.last.team.map(uid=>sc.find(x=>String(x.m.u)===String(uid)));
    if(saved.every(Boolean)&&evLegal(saved.map(x=>x.m))&&ev(saved)>best){team=saved;best=ev(team)}
  }
  if(o.seedIds){const seed=o.seedIds.map(id=>sc.find(entry=>entry.m.i===id));
    if(seed.length===R.TEAM&&seed.every(Boolean)&&evLegal(seed.map(entry=>entry.m))&&ev(seed)>best){team=seed;best=ev(seed)}}
  const hillCand=o.exhaustive?cand:Array.from(new Set([...cand.slice(0,12),...specialists678]));
  for(let round=0;round<(o.quick?1:2);round++){let imp=false;
    for(let i=0;i<team.length;i++)for(const c of hillCand){if(team.includes(c))continue;const t=team.slice();t[i]=c;if(!evLegal(t.map(y=>y.m)))continue;const s=ev(t,true);if(s>best+1e-9){best=s;team=t;imp=true}}
    for(let i=0;i<team.length;i++)for(let j=i+1;j<team.length;j++){const t=team.slice();[t[i],t[j]]=[t[j],t[i]];const s=ev(t,true);if(s>best+1e-9){best=s;team=t;imp=true}}
    if(!imp)break}
  let orders=0;
  if(o.today&&!o.quick){
    if(!o.exhaustive){
      team.forEach((x,i)=>x.a.index=i);
      certificate=days.map(()=>[]);
    }
    // Preserve the original traversal (and first-wins ties). Only copy a
    // winning order; the working prefix is overwritten on the next visit.
    const initial=team,prefix=new Array(initial.length),used=new Uint8Array(initial.length);
    const permute=depth=>{
      if(o.deadline&&Date.now()>o.deadline-1800)return;
      if(depth===initial.length){
        const score=ev(prefix,true);orders++;
        if(score>best){team=prefix.slice();best=score}
        return;
      }
      for(let i=0;i<initial.length;i++)if(!used[i]){
        prefix[depth]=initial[i];used[i]=1;
        permute(depth+1);
        used[i]=0;
      }
    };
    permute(0);
  }
  const verify=o.today?Array(12).fill(o.today):days;
  let r=F.evalTeam(team.map(x=>x.m),type,shb,{days:verify,maxDex,today:o.today});
  let wall679=null;
  if(o.today&&!o.baseline&&(!o.deadline||o.deadline-Date.now()>1500)){
    const wb=F.wallbreakers679(sc.slice(0,36),team,o.today,type,shb,maxDex,r.floors,4);
    if(wb?.breakers?.length){
      certificate=null;
      let wbImp=false;
      for(const br of wb.breakers){
        if(team.includes(br))continue;
        for(let i=0;i<team.length;i++){
          const trial=team.slice();trial[i]=br;
          if(!evLegal(trial.map(y=>y.m)))continue;
          const s=ev(trial,true);
          if(s>best+1e-9){best=s;team=trial;wbImp=true}
        }
      }
      if(wbImp){
        for(let j=1;j<team.length;j++){
          const trial=team.slice();[trial[0],trial[j]]=[trial[j],trial[0]];
          const s=ev(trial,true);
          if(s>best+1e-9){best=s;team=trial}
        }
        r=F.evalTeam(team.map(x=>x.m),type,shb,{days:verify,maxDex,today:o.today});
      }
      wall679={foes:wb.wallFoes.slice(0,3).map(x=>x.id),range:wb.floorsRange,breakers:wb.breakers.map(x=>x.m.u),weakSlots:wb.weakSlots};
    }
  }
  const coverage=team.map(x=>targets.filter(id=>counters(x.a,id)).length);
  const gaps=targets.filter(id=>!team.some(x=>counters(x.a,id)));
  const edge=coverage.map(n=>n>0);
  const payout=F.rewardScore(r.floors);
  const wave=[];
  if(o.today){
    const pivot=o.last?.day===o.today&&o.last.type===type&&o.last.floor>0?o.last.floor:r.lo;
    for(let f=Math.max(1,pivot-2);f<=pivot+3;f++)if(f%R.STEP){
      const ids=F.foes(o.today,f,type,maxDex);
      const danger=ids.map(id=>{
        const choices=team.map(x=>duelK(x.a,id,f));
        let best=0;
        for(let j=1;j<choices.length;j++)if(choices[j].dA>choices[best].dA)best=j;
        const d=choices[best];
        return {id,answer:team[best].m.i,pressure:Math.max(0,Math.ceil(d.eHp/d.dA)-(d.aFirst>.5?1:0))*d.dE/team[best].a.st.max};
      }).sort((a,b)=>b.pressure-a.pressure)[0];
      wave.push({f,ids,danger});
    }
  }
  const wbRows679=(wall679?.breakers||[]).map(u=>sc.find(x=>x.m.u===u)).filter(Boolean);
  const topOut678=Array.from(new Set([...cand.slice(0,10),...specialists678,...wbRows679]));
  return {type,payout,wave,orders,skipped,team:team.map(x=>x.m.u),ids:team.map(x=>x.m.i),avg:r.avg,lo:r.lo,hi:r.hi,med:r.med,floors:r.floors,edge,gaps,coverage,poolSize:targets.length,top:topOut678.map(x=>({u:x.m.u,v:+x.v.toFixed(2)})),specialists678:specialists678.map(x=>x.m.u),...(wall679?{wall679}:{})}};
F.specialists678=(input,type,shb,maxDex=721,day=null,exclude=null,limit=6)=>{
  if(!F.ready()||!input?.length)return [];
  const wrapped=typeof input[0]?.a==='object';
  const rows=wrapped?input:input.filter(m=>m&&X.sp[m.i]&&MD.learn[m.i]).map(m=>({m,a:allyUnit(m,shb)}));
  if(!rows.length)return [];
  const skip=exclude instanceof Set?exclude:new Set(exclude||[]);
  const targets=F.pool(type,maxDex);
  const foeCounts=new Map();
  if(day){
    for(let f=91;f<=104;f++){
      if(f%R.STEP===0)continue;
      for(const id of floorFoes(day,f,type,maxDex))foeCounts.set(id,(foeCounts.get(id)||0)+1);
    }
  }
  const typeIdx=typeIdx575?.[type]??-1;
  const seMoveTypes=[];
  if(typeIdx>=0){
    for(let ti=0;ti<18;ti++)if(tcMat575[ti*18+typeIdx]>1)seMoveTypes.push(ti);
  }
  const out=[],picked=new Set();
  const add=x=>{
    if(!x||skip.has(x.m.u)||picked.has(x.m.u)||out.length>=limit)return;
    picked.add(x.m.u);out.push(x);
  };
  // 1. Best specialist per distinct super-effective attacking type (e.g. Fighting vs Steel).
  // When the top specialist is a Mega (conflicts with the team's Mega slot), also keep the top non-Mega specialist.
  const refFoes=foeCounts.size?[...foeCounts.keys()]:targets;
  for(const ti of seMoveTypes){
    let best=null,bestVal=-1,bestNonMega=null,bestNonMegaVal=-1;
    for(const x of rows){
      if(skip.has(x.m.u))continue;
      const a=x.a;
      let hasStab=false,hasMove=false;
      const t1=spT1_575[a.id],t2=spT2_575[a.id];
      for(let i=0;i<a.mvs.length;i++){
        if(a.mvs[i].ti===ti&&a.mvs[i].pow>=75){hasMove=true;if(t1===ti||t2===ti)hasStab=true}
      }
      if(!hasMove)continue;
      let v=0;
      for(const id of refFoes){
        const w=foeCounts.get(id)||1;
        const d=duelK(a,id,95);
        v+=w*(d.dA/Math.max(1,d.eHp))*(a.st.max/Math.max(1,d.dE));
      }
      if(hasStab)v*=1.25;
      if(v>bestVal){bestVal=v;best=x}
      if(!EV_MEGA.has(a.id)&&v>bestNonMegaVal){bestNonMegaVal=v;bestNonMega=x}
    }
    add(best);
    if(best&&EV_MEGA.has(best.a.id)&&bestNonMega&&bestNonMega!==best)add(bestNonMega);
  }
  // 2. Best specialist per high-frequency dual-type foe group.
  const groups=new Map();
  for(const id of targets){
    const k=X.sp[id][1].slice().sort().join('/');
    const w=foeCounts.get(id)||1;
    const prev=groups.get(k);
    if(!prev||w>prev.w)groups.set(k,{id,w});
  }
  const orderedGroups=[...groups.values()].sort((a,b)=>b.w-a.w);
  for(const {id} of orderedGroups){
    if(out.length>=limit)break;
    const dt1=spT1_575[id],dt2=spT2_575[id];
    let best=null,bestVal=-1;
    for(const x of rows){
      if(skip.has(x.m.u))continue;
      const a=x.a;
      let effOk=false;
      for(let i=0;i<a.mvs.length;i++){
        const ti=a.mvs[i].ti;if(ti<0)continue;
        const row=ti*18;let e=dt1>=0?tcMat575[row+dt1]:1;if(dt2>=0)e*=tcMat575[row+dt2];
        if(e>1){effOk=true;break}
      }
      if(!effOk)continue;
      const d=duelK(a,id,95),v=d.dA/Math.max(1,d.eHp)*a.st.max/Math.max(1,d.dE);
      if(v>bestVal){bestVal=v;best=x}
    }
    add(best);
  }
  return wrapped?out:out.map(x=>x.m);
};
// PLAN679: Diagnose exact wipeout-camp foes ("wall foes") that stopped or chunked a team,
// and pick targeted wallbreakers from the candidate pool that crush those exact foes.
F.wallbreakers679=(input,teamInput,day,type,shb,maxDex=721,floors=null,limit=4)=>{
  if(!F.ready()||!input?.length||!teamInput?.length||!day)return null;
  const wrapped=typeof input[0]?.a==='object';
  const rows=wrapped?input:input.filter(m=>m&&X.sp[m.i]&&MD.learn[m.i]).map(m=>({m,a:allyUnit(m,shb)}));
  const teamWrapped=typeof teamInput[0]?.a==='object';
  const teamRows=teamWrapped?teamInput:teamInput.filter(Boolean).map(m=>({m,a:allyUnit(m,shb)}));
  if(!rows.length||teamRows.length<1)return null;
  const teamUids=new Set(teamRows.map(x=>String(x.m.u)));
  const fls=Array.isArray(floors)&&floors.length?floors:F.evalTeam(teamRows.map(x=>x.m),type,shb,{days:Array(12).fill(day),maxDex,today:day}).floors;
  const floorWeights=new Map();
  let minFail=1e9,maxFail=0;
  for(const rawFl of fls){
    const fl=Math.max(0,Math.floor(+rawFl||0));
    const failF=(fl+1)%R.STEP===0?fl+2:fl+1;
    if(failF<minFail)minFail=failF;
    if(failF>maxFail)maxFail=failF;
    const campStart=Math.floor((failF-1)/R.STEP)*R.STEP+1;
    for(let f=campStart;f<=failF;f++){
      if(f%R.STEP===0)continue;
      const w=f===failF?2.0:(f===failF-1?1.15:0.65);
      floorWeights.set(f,(floorWeights.get(f)||0)+w);
    }
  }
  if(!floorWeights.size)return null;
  const threatMap=new Map();
  const slotContribution=new Float64Array(teamRows.length);
  for(const [f,fw] of floorWeights){
    const foes=floorFoes(day,f,type,maxDex);
    for(const id of foes){
      let minLoss=1e9,bestIdx=0,bestOhko=false;
      for(let ti=0;ti<teamRows.length;ti++){
        const u=teamRows[ti].a,d=duelK(u,id,f);
        const hitsNeed=Math.ceil(d.eHp/Math.max(1,d.dA));
        const turnsTaken=Math.max(0,hitsNeed-(d.aFirst>=.5?1:0));
        const loss=(turnsTaken*d.dE)/Math.max(1,u.st.max)+0.04*(d.eHp/Math.max(1,d.dA));
        if(loss<minLoss){minLoss=loss;bestIdx=ti;bestOhko=turnsTaken===0}
      }
      slotContribution[bestIdx]+=fw*(bestOhko?1.5:1.0/Math.max(0.25,minLoss));
      const pressure=fw*(0.2+Math.min(3.5,minLoss));
      threatMap.set(id,(threatMap.get(id)||0)+pressure);
    }
  }
  const wallFoes=[...threatMap.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,threat])=>({id,threat:+threat.toFixed(3)}));
  if(!wallFoes.length)return null;
  const weakSlots=[...slotContribution.map((v,idx)=>({idx,v}))].sort((a,b)=>a.v-b.v).slice(0,2).map(x=>x.idx);
  const refF=Math.max(56,Math.min(125,Math.round((minFail+maxFail)/2)));
  const scored=[];
  for(const x of rows){
    if(teamUids.has(String(x.m.u)))continue;
    const a=x.a;
    let val=0;
    for(const wf of wallFoes){
      const d=duelK(a,wf.id,refF);
      const hitsNeed=Math.ceil(d.eHp/Math.max(1,d.dA));
      const turnsTaken=Math.max(0,hitsNeed-(d.aFirst>=.5?1:0));
      const killSpeed=d.dA/Math.max(1,d.eHp);
      const bulk=a.st.max/Math.max(1,d.dE);
      val+=wf.threat*killSpeed*Math.min(8,bulk)*(turnsTaken===0?1.65:turnsTaken===1?1.15:0.75);
    }
    if(val>0)scored.push({x,val,mega:EV_MEGA.has(a.id)});
  }
  scored.sort((a,b)=>b.val-a.val);
  const out=[],picked=new Set();
  // Keep top wallbreakers, ensuring at least 2 non-Mega options so a Mega-locked lineup can slot them.
  let nonMegaCount=0;
  for(const row of scored){
    if(out.length>=limit)break;
    const u=String(row.x.m.u);
    if(picked.has(u))continue;
    if(row.mega&&out.length>=limit-2&&nonMegaCount<2)continue;
    picked.add(u);out.push(row.x);
    if(!row.mega)nonMegaCount++;
  }
  for(const row of scored){
    if(out.length>=limit)break;
    const u=String(row.x.m.u);
    if(!picked.has(u)){picked.add(u);out.push(row.x)}
  }
  return {
    wallFoes,
    weakSlots,
    floorsRange:[minFail,maxFail],
    breakers:wrapped?out:out.map(x=>x.m)
  };
};
F._duel=(m,shb,id,f)=>duelK(allyUnit(m,shb),id,f);F._ally=allyUnit;F._foe=foeUnit;
// 已通关地区图鉴上限（源码 CandyRun.maxDex：regionDone 的地区 dex[1] 取最大，至少 151）
F.DEX_CAPS={kanto:151,johto:251,hoenn:386,sinnoh:493,unova:649,kalos:721};
// Confirmed days outrank coverage. A speculative type only breaks coverage ties.
F.week166=(mons,rows,confirmed,ty,away=new Set())=>{
  const cover=new Map(),ready=new Set(),one=new Map();
  for(const type of F.TYPES)for(const id of new Set(rows[type]?.obtainable?.ids||[])){
    if(!cover.has(id))cover.set(id,[]);
    cover.get(id).push(type);
  }
  for(const m of mons||[]){
    if(!cover.has(m.i)||!F.available141(m)||m.protected||away.has(String(m.u)))continue;
    const k=m.i+":"+Number(!!m.s);
    if(m.r>=5&&m.l>=100){ready.add(k);continue}
    const old=one.get(k),value=(m.r||0)*101+(m.l||1)+(m.s?606:0);
    if(!old||old.value<value)one.set(k,{m,value});
  }
  const out=[];
  for(const [id,r] of one){
    if(ready.has(id))continue;
    const types=cover.get(r.m.i),dates=[];
    confirmed.forEach((t,i)=>{if(t&&types.includes(t))dates.push(i)});
    out.push({...r,types,dates});
  }
  return out.sort((a,b)=>b.dates.length-a.dates.length||(a.dates[0]??9)-(b.dates[0]??9)||
    b.types.length-a.types.length||Number(b.types.includes(ty))-Number(a.types.includes(ty))||
    b.value-a.value||a.m.i-b.m.i);
};
F.maxDexFromSnap=snap=>{
  const story=snap?.story||{},badges=new Set(story.badges||[]);
  for(const [chapter,badge,limit] of [[100,'Maître Kalos',721],[82,'Maître Unys',649],[64,'Maître Sinnoh',493],[47,'Maître Hoenn',386],[29,'Maître Johto',251]]){
    if(story.unlocked>chapter||badges.has(badge))return limit;
  }
  return 151};
// ---- 0.4.22-acc2：糖果产出，逐行照游戏源码 CandyRun（src-live/app.js 第 1 行，压缩后同一行）----
//  CONFIG.CANDY_RUN（col≈746544）：K:1,K2:1,OVER_PAY:.21,SIZES:[[90,'exp-candy-xl'],[1/0,'exp-candy-big']],SB_N:5,SB_AT:10,SB_EVERY:10,SKIP_PAY:10,SB_DAY:Infinity,STARTS:[1]
//  candiesOf(ie)：lv=min(99,round(lvAt(f)))；种类=SIZES 里第一个 lv<阈值 的 → 等级 <90 给 XL、≥90 给特大（旧版这里写反了）；
//    数量=max(1,round(K*xpForNext(lv,{})*Le/expCandyXp(种类)))，Le=f>56 ? 1.21^((f-56)/5) : 1。
// 0.6.242 起每次额外给 5 颗，30 层后间隔 20 层，无上限。
//  xpForNext(qe)=floor(ra(lv)*wa(lv).g*XP_SCALE*Xe(当前地区))，ra=floor(.8*lv^2.4+10)，wa.g=(CHAPTER_TIME_RATIO^(1/8))^(lv-10)，
//    CHAPTER_TIME_RATIO=(400/10)^(1/13)，XP_SCALE=3；expCandyXp(R)=round(xp*EXP_CANDY_MULT(.6)*ot(ace)/ot(关都 ace))，
//    各地区 ace 都是 [14,8]，比值只剩 Xe(当前地区)/Xe(关都=1)，和 xpForNext 里的 Xe 约掉，地区只影响取整。
const CR={K:1,K2:1,OVER_PAY:.21,SIZES:[[90,'exp-candy-xl'],[1/0,'exp-candy-big']],SB_N:5,SB_AT:10,SB_EVERY:10,SB_DAY:Infinity};
const XPC={PACE:[10,400,14],GROWTH_FROM:10,ACE_STEP:8,GROWTH_EXTRA:1,SCALE:3,CANDY_MULT:.6,CANDY_XP:{'exp-candy-xl':25e4,'exp-candy-big':1e6}};
F.CANDY=CR;F.XPC=XPC;F.REGION_XP=1.35;// 默认按卡洛斯（REGION_XP.kalos=1.35）；对颗数无实际影响，见上
const lvXp=lv=>Math.floor(.8*Math.pow(lv,2.4)+10);
const growth=lv=>{const r=(XPC.PACE[1]/XPC.PACE[0])**(1/(XPC.PACE[2]-1)),k=r**(1/XPC.ACE_STEP)*XPC.GROWTH_EXTRA;return lv>XPC.GROWTH_FROM?k**(lv-XPC.GROWTH_FROM):1};
F.xpForNext=(lv,rx=F.REGION_XP)=>Math.floor(lvXp(lv)*growth(lv)*XPC.SCALE*rx);
F.expCandyXp=(id,rx=F.REGION_XP)=>Math.round(XPC.CANDY_XP[id]*XPC.CANDY_MULT*rx);
F.isSB=f=>f>=10&&(f<=30?f%10===0:(f-30)%20===0);
F.candiesOf=(f,rx=F.REGION_XP)=>{const lv=Math.min(99,Math.round(lvAt(f)));const item=CR.SIZES.find(([t])=>lv<t)[1];
  const top=Math.ceil(R.CURVE[R.CURVE.length-1][0]),k=f>R.CURVE[1][0]?CR.K2:CR.K,over=f>top?(1+CR.OVER_PAY)**((f-top)/R.STEP):1;
  return [item,Math.max(1,Math.round(k*F.xpForNext(lv,rx)*over/F.expCandyXp(item,rx)))]};
// 一个糖果层实际发放：rareSoFar=本趟此前已得稀有糖。返回 {item,n(含补发),base,rare,max}
F.rewardAt=(floor,rareSoFar=0,rx)=>{if(!(floor>0)||floor%R.STEP)return {item:null,n:0,base:0,rare:0,max:false};const [item,n]=F.candiesOf(floor,rx);
  if(!F.isSB(floor))return {item,n,base:n,rare:0,max:false};const sb=Math.min(CR.SB_N,Math.max(0,CR.SB_DAY-rareSoFar));const mx=sb<CR.SB_N;
  return {item,n:mx?2*n:n,base:n,rare:sb,max:mx}};
// 打穿 floor 层（含第 floor 层本身若是糖果层）的整趟产出；游戏 STARTS 只有 [1]，从 1 层开始，不涉及 SKIP_PAY 补发
// Camps are cumulative. Extend one private table per active region, never
// returning its entries to callers, and keep custom multipliers independent.
const empty449=()=>({'exp-candy-xl':0,'exp-candy-big':0,'rare-candy':0});
let region449=F.REGION_XP,camps449=[empty449()];
function ensureRegion449(){
  if(region449!==F.REGION_XP){
    region449=F.REGION_XP;camps449=[empty449()];rewardMemo.clear();
  }
}
function collect449(got,f,rx){
  const r=F.rewardAt(f,got['rare-candy'],rx);
  got[r.item]=(got[r.item]||0)+r.n;got['rare-candy']+=r.rare;
  return got;
}
F.predictRewards=(floor,o={})=>{
  floor=Math.max(0,Math.floor(+floor||0));
  if(!Number.isFinite(floor))return empty449();
  if(o.rx===undefined&&floor<=256){
    ensureRegion449();
    const i=Math.floor(floor/R.STEP);
    while(camps449.length<=i)camps449.push(collect449({...camps449.at(-1)},camps449.length*R.STEP));
    return {...camps449[i]};
  }
  const got=empty449();
  for(let f=R.STEP;f<=floor;f+=R.STEP)collect449(got,f,o.rx);
  return got;
};
// ---- 0.4.22-acc2：耗时（对照 src-live/app.js 真实计时逻辑）----
// 源码依据：
//  1) CONFIG（L1 col 741390）：STEP_MS=650, SPEEDS=[1,4], SPEED_PACE={4:2.5}, OFFLINE_STEP_MS=1120, ACTION_MS=2800。
//  2) 速度换算 ir()（L1 col 1252794）：speed=1 → 1.0×，speed=4 → SPEED_PACE[4]=2.5×（实效倍速）。
//  3) 在线主循环 ys()（L310 col 2656..4900）：每步调 Ze.step()（Adventure.Gs，不加 STEP_MS），在循环开头执行
//     Ze.addTime(Math.min(1e4, Qe-s) * M()) → Pr() → CandyRun.addMs()；
//     前台冒险页播放 qo() 动画（均按 1/M() 加速）+ Ct(STEP_MS*0.5/M())，同时用 EMA 维护 1× 步时 aa（初值 ACTION_MS=2800）；
//     切到游戏内其他页签时跳过动画，睡 Ct(Math.max(aa, STEP_MS)/M())。
//  4) 离线补算 un()→D()（L1 col 1255075..1255600）：每步消耗现实时间 us=ACTION_MS/ir(Re)（×4 速为 2800/2.5=1120ms），
//     同时调 Pr(ACTION_MS) 给 run.ms 加 2800ms。
// 结论：run.ms（及存档 candy.last.ms）是「1× 等效游戏时间」（约 步数 × ACTION_MS=2800ms，前台含动画实测约 3307ms/步）；
// 玩家实际等待的现实时间 = run.ms ÷ speedPace(adv.speed)（×1 速 ÷1，×4 速 ÷2.5）。
F.STEP_MS=650;F.ACTION_MS=2800;F.OFFLINE_STEP_MS=1120;F.SPEEDS=[1,4];F.SPEED_PACE={4:2.5};
F.speedPace=spd=>{const h=+spd||1;const v=F.SPEEDS.includes(h)?h:Math.max(1,...F.SPEEDS.filter(x=>x<=h));return F.SPEED_PACE[v]??v};
F.turnsTo=(units,day,type,floor,o={})=>{const tr=[];F.run(units,day,type,{...o,cap:Math.max(1,Math.floor(floor)),trace:tr,through:true});let t=0,s=0;const cum=[0],cumSteps=[0];for(const x of tr){t+=x.turns;s+=x.steps;cum.push(t);cumSteps.push(s)}return {turns:t,steps:s,cum,cumSteps,trace:tr}};
F.stepsTo=F.turnsTo;
F.paceFromLast=(last,units,o={})=>{if(!last||!(+last.ms>0)||!(+last.floor>0))return null;
  const fl=+last.floor,ms=+last.ms,out={msPerFloor:ms/fl,msPerStep:null,msPerTurn:null,steps:null,turns:null,floor:fl,ms,day:last.day||null,type:last.type||null};
  if(last.day&&last.type&&units&&units.length){const s=F.turnsTo(units,last.day,last.type,fl,o);if(s.steps>0){out.steps=s.steps;out.msPerStep=ms/s.steps}if(s.turns>0){out.turns=s.turns;out.msPerTurn=ms/s.turns}}
  return out};
// 估算打到 floor 层的耗时（分钟）。o.pace=paceFromLast(...)；o.speed=游戏速度(1 或 4，默认 1)；units 可省。
// 返回：{min,lo,hi（当前倍速现实分钟）,gameMin,gameLo,gameHi（1× 等效分钟）,speed,speedPace,basis:'last'|'source',floor,msPerFloor,realMsPerFloor,msPerStep,msPerTurn,floorMin,stepMin,turnMin,steps,turns}
F.estimateTime=(units,day,type,floor,o={})=>{floor=Math.max(0,Math.floor(+floor||0));const pace=o.pace||null,spd=+o.speed||1,sp=F.speedPace(spd);
  const s=units&&units.length&&day&&type&&floor>0?F.turnsTo(units,day,type,floor,o):null;
  if(pace){const gFloor=floor*pace.msPerFloor/60000,gStep=s&&pace.msPerStep>0?s.steps*pace.msPerStep/60000:null,gTurn=s&&pace.msPerTurn>0?s.turns*pace.msPerTurn/60000:null;
    const gLo=gStep==null?gFloor:Math.min(gFloor,gStep),gHi=gStep==null?gFloor:Math.max(gFloor,gStep);
    return {min:gFloor/sp,lo:gLo/sp,hi:gHi/sp,gameMin:gFloor,gameLo:gLo,gameHi:gHi,speed:spd,speedPace:sp,basis:'last',floor,msPerFloor:pace.msPerFloor,realMsPerFloor:pace.msPerFloor/sp,msPerStep:pace.msPerStep,msPerTurn:pace.msPerTurn,floorMin:gFloor/sp,stepMin:gStep==null?null:gStep/sp,turnMin:gTurn==null?null:gTurn/sp,steps:s?s.steps:null,turns:s?s.turns:null}}
  const campF=Math.floor(floor/R.STEP),trF=floor-campF,estSteps=s?s.steps:(campF+trF*20);
  const gStep=estSteps*F.ACTION_MS/60000,mpf=floor>0?(estSteps*F.ACTION_MS/floor):null;
  return {min:gStep/sp,lo:gStep/sp,hi:null,gameMin:gStep,gameLo:gStep,gameHi:null,speed:spd,speedPace:sp,basis:'source',floor,msPerFloor:mpf,realMsPerFloor:mpf==null?null:mpf/sp,msPerStep:F.ACTION_MS,msPerTurn:null,floorMin:null,stepMin:gStep/sp,turnMin:null,steps:estSteps,turns:s?s.turns:null}};
// 进行中的一趟：已打穿 curCleared 层（游戏里 run.floor-1），还要多少现实分钟到 est.floor 层（传 speed 可覆盖倍速）
F.remainTime=(est,curCleared,speed)=>{if(!est||!(est.msPerFloor>0))return null;const sp=speed!=null?F.speedPace(speed):(est.speedPace||1);const left=Math.max(0,(est.floor||0)-Math.max(0,+curCleared||0));return left*est.msPerFloor/sp/60000};
// 多个「天」的层数（已乘校准）→ 产出期望：每天各算一次整趟产出再平均（产出是 5 层一跳的阶梯函数，取平均比只看平均层数更稳）
// Experience candies are valued at their XP. A rare candy is valued at
// one full level 99 -> 100, the highest-value use. No reward for partial steps.
const rewardMemo=new Map();
F.coverage311=(a,targets)=>targets.map(id=>a.mvs.some(m=>eff(m[1],X.sp[id][1])>1));
// Preserve the order of the other five, and apply the same eligibility
// rules to native selection, the ranking and the single-member detail.
F.swaps450=(team,m)=>{
  const rows=[];
  if(!m||team?.length!==6)return rows;
  for(let slot=0;slot<6;slot++){
    const next=team.slice();next[slot]=m;
    if(F.legal(next))rows.push({team:next,slot});
  }
  return rows;
};
// Keep ordered UIDs. A different lead can change the entire run.
// The endgame sheet names forms, not interchangeable species. Resolve its
// exact order against the live box once, before any ranking or pruning.
F.graduation654=(mons,eg,type,held=[])=>{
  const row=eg?.candy?.[type];
  if(!Array.isArray(row)||row.length!==6)return null;
  const key=(i,s)=>i+':'+Number(!!s),wanted=new Set(row.map(([i,s])=>key(i,s)));
  const alt=eg.allMega?.candy?.[type];
  const proof=eg.proof846?.candy?.[type];
  const controls=[proof?.backup,proof?.alternative].filter(t=>t?.length===6);
  for(const spec of [alt,...controls])if(spec)for(const [i,s] of spec)wanted.add(key(i,s));
  const locked=new Set(held.map(String)),found=new Map(),blocked=new Map();
  for(const m of mons){
    if(!m||m.u==null||String(m.u).startsWith('f:'))continue;
    const k=key(m.i,m.s);
    if(!wanted.has(k))continue;
    const reason=locked.has(String(m.u))?'团战留队':m.link89?'联区中':m.w==='pension'?'在培育屋':
      m.w==='candy'?'在糖厂':!F.available141(m)?(/^under/.test(m.w)?'在地下':'外出中'):
      F.ready()&&!F.supports140(m)?'缺招式资料':'';
    if(reason){blocked.set(k,reason);continue}
    const value=(+m.l||0)+101*(+m.r||0)+Math.max(0,...Object.values(m.taste?.up||{}).map(Number))/30;
    if(!found.has(k)||value>found.get(k).value)found.set(k,{m,value});
  }
  const resolve=spec=>{
    const team=spec.map(([i,s])=>found.get(key(i,s))?.m);
    return team.length===6&&team.every(Boolean)&&F.legal(team)?team.map(m=>m.u):null;
  };
  const team=resolve(row),other=alt&&resolve(alt);
  const missing=row.filter(([i,s])=>!found.has(key(i,s))).map(([i,s])=>[i,s,blocked.get(key(i,s))||'未拥有']);
  const partial678=!team&&missing.length>0&&missing.length<=2?row.map(([i,s])=>found.get(key(i,s))?.m?.u||null):null;
  const checks846=controls.map(resolve).filter(t=>t&&!F.same654(t,team)&&!F.same654(t,other));
  return {team,missing,...(other&&!F.same654(team,other)?{other}:{}),...(partial678?{partial678}:{}),
    ...(checks846.length?{checks846}:{})};
};
F.same654=(a,b)=>Array.isArray(a)&&a.length===6&&b?.length===6&&a.every((u,j)=>String(u?.u??u)===String(b[j]?.u??b[j]));
// The actual displayed lineup and its baseline are kept together, including
// on the 12 -> 32 -> 256 replay path. Never infer a win from a partial run.
F.comparison654=(ref,rows)=>{
  if(!ref)return null;
  if(!ref.team)return {missing:ref.missing};
  const row=rows.find(x=>F.same654(x.team,ref.team));
  if(!row?.floors?.length)return null;
  return {team:ref.team,floors:row.floors};
};
// Compare the actual form at the actual slot. Mega forms must never be
// indexed under their base species. Both UIDs still get their own replays.
function upgrade681(m,old){
  if(m.i!==old.i||String(m.u)===String(old.u)||m.l<old.l)return false;
  const rank=(+m.r||0)-(+old.r||0);
  return rank>0||rank===0&&!!m.s&&!old.s;
}
F.formChecks681=(teams,free,add)=>{
  const forms=new Map();
  for(const team of teams)for(const m of team){
    if(m.s&&m.r>=R.RANK_MAX)continue;
    if(!forms.has(m.i))forms.set(m.i,[]);
  }
  if(!forms.size)return;
  for(const m of free)forms.get(m.i)?.push(m);
  // Only one position at a time. Do not expand new rows into a product of
  // all variants, or run any battle on the rest of the box.
  for(const team of teams)for(let j=0;j<team.length;j++){
    const old=team[j];
    const pool=forms.get(old.i);
    if(!pool||pool.length<2)continue;
    for(const m of pool){
      if(!upgrade681(m,old))continue;
      const t=team.slice();t[j]=m;
      add(t);
    }
  }
};
F.shortlist314=(snap,res,table,day,reference,held,trained)=>{
  // A background verifier can follow another client's preview without
  // visiting the normal worker setup path. Select the rules before scoring.
  F.useClient736(snap);
  const by=new Map(),teams=[],seen=new Set(),originals=[],megas=[];
  const want=new Set([...(table?.ids||[]),...(table?.baseIds||[])]),best=new Map();
  const ctx=PCC.shinyCtx(snap),bonus=m=>ctx.bonus(m)||0;
  for(const m of F.candyPool494(snap,held)){
    if(!F.available141(m)||!F.supports140(m)||m.u==null)continue;
    by.set(String(m.u),m);
    const mega=EV_MEGA.has(m.i);
    if(!mega&&!want.has(m.i))continue;
    const score=F.trainingScore(m,res.type,bonus,res.maxDex,90);
    if(mega)megas.push({m,score});
    if(!want.has(m.i))continue;
    const k=m.i+':'+Number(!!m.s);
    if(!best.has(k)||best.get(k).score<score)best.set(k,{m,score});
  }
  const add=t=>{
    if(t.length!==6||!t.every(Boolean)||!F.legal(t))return;
    const ids=t.map(m=>m.u),key=JSON.stringify(ids.map(String));
    if(!seen.has(key)){seen.add(key);teams.push(ids);originals.push(t)}
  };
  const team=res.team.map(u=>by.get(String(u)));
  add(team);if(!teams.length)return [];
  for(const ids of [reference?.team,reference?.other,trained,...(reference?.checks846||[])])if(ids)add(ids.map(u=>by.get(String(u))));
  // Expanding a verified batch must retain all its original challengers,
  // including the backups absent from a settled winner's quick-search data.
  if(res.trials314&&Array.isArray(res.rows314))for(const r of res.rows314)
    if(Array.isArray(r?.team))add(r.team.map(u=>by.get(String(u))));
  const outside=(res.top314||[]).map(u=>by.get(String(u))).filter(m=>m&&!team.includes(m));
  // Try every legal position for leading reserves, non-Mega specialists, and wallbreakers.
  // Also try an all-shiny upgrade whenever a leading candidate includes a non-shiny mon.
  const specSet678=new Set([...(res.specialists678||[]),...(res.wall679?.breakers||[])].map(String));
  const wbSet679=new Set((res.wall679?.breakers||[]).map(String));
  const wbMons679=[...wbSet679].map(u=>by.get(u)).filter(m=>m&&!team.includes(m));
  const specNonMega678=[...new Set([...wbMons679,...outside])].filter(m=>specSet678.has(String(m.u))&&!EV_MEGA.has(m.i));
  const prioritizedOut=[...new Set([...wbMons679,...specNonMega678,...outside])];
  let tried=0,leadFound=false;
  for(const lead of prioritizedOut){
    const swaps=F.swaps450(team,lead);
    if(swaps.length&&tried<3){for(const row of swaps)add(row.team);tried++}
    if(!leadFound&&swaps[0]?.slot===0){add(swaps[0].team);leadFound=true}
    if(leadFound&&tried===3)break;
  }
  // The solo top ten may contain only regular forms. Check the top two
  // distinct Megas in legal slots, plus a no-Mega control. Only a real
  // available UID can fill a hole, and the native replay decides the winner.
  if(K581?.megaSwaps846&&team.length===6&&team.every(Boolean)){
    const bench=prioritizedOut.filter(m=>!EV_MEGA.has(m.i));
    if(bench.length<2)for(const m of by.values()){
      if(!EV_MEGA.has(m.i)&&!team.includes(m)&&!bench.includes(m))bench.push(m);
      if(bench.length>=6)break;
    }
    const slot=team.findIndex(m=>EV_MEGA.has(m.i));
    if(slot>=0)for(const m of bench){
      const t=team.slice();t[slot]=m;
      if(F.legal(t)){add(t);break}
    }
    const triedForms=new Set();
    for(const {m} of megas.sort((a,b)=>b.score-a.score)){
      // Same-form upgrades belong to formChecks681 (level and rank aware).
      if((slot>=0&&m.i===team[slot].i)||triedForms.has(m.i))continue;
      const options=[];
      K581.megaSwaps846(team,m,bench,F.legal,t=>options.push(t));
      if(!options.length)continue;
      triedForms.add(m.i);
      if(!options.some(t=>seen.has(JSON.stringify(t.map(x=>String(x.u)))))){
        let bestT=options[0],bestScore=-Infinity;
        if(options.length>1)for(const t of options){
          const r=F.evalTeam(t,res.type,bonus,{maxDex:res.maxDex,days:[day],today:day});
          const score=F.teamScore(r.floors);
          if(score>bestScore){bestT=t;bestScore=score}
        }
        add(bestT);
      }
      if(triedForms.size>=2)break;
    }
  }
  const refTeam678=reference?.team?.map(u=>by.get(String(u)));
  if(refTeam678?.every(Boolean)){
    for(const spMon of specNonMega678.slice(0,2)){
      if(refTeam678.includes(spMon))continue;
      for(const row of F.swaps450(refTeam678,spMon))add(row.team);
    }
    // If any slot in the graduation lineup is undertrained (<Lv100 or <R5), try patching those slots with top trained mons.
    const weakIdx=refTeam678.map((m,idx)=>(m.l<100||m.r<5)?idx:-1).filter(idx=>idx>=0);
    if(weakIdx.length>0&&weakIdx.length<=2){
      const fillers=[...new Set([...team.filter(m=>m.s),...outside.filter(m=>m.s),...team,...outside])];
      const patched=refTeam678.slice();
      for(const idx of weakIdx){
        const pick=fillers.find(m=>!patched.includes(m)&&F.legal(patched.map((x,j)=>j===idx?m:x)));
        if(pick)patched[idx]=pick;
      }
      add(patched);
      const leadIdx=patched.indexOf(team[0]);
      if(leadIdx>0){const altLead=patched.slice();altLead[0]=patched[leadIdx];altLead[leadIdx]=patched[0];add(altLead)}
    }
  }else if(Array.isArray(reference?.partial678)&&reference.partial678.length===6){
    const partial=reference.partial678.map(u=>u?by.get(String(u)):null);
    const fillers=[...new Set([...team.filter(m=>m.s),...outside.filter(m=>m.s),...team,...outside])];
    const filled=partial.slice();
    for(let idx=0;idx<6;idx++){
      if(filled[idx])continue;
      const pick=fillers.find(m=>!filled.includes(m)&&F.legal(filled.filter(Boolean).concat(m)));
      if(pick)filled[idx]=pick;
    }
    if(filled.every(Boolean)){
      add(filled);
      const leadIdx=filled.indexOf(team[0]);
      if(leadIdx>0){const altLead=filled.slice();altLead[0]=filled[leadIdx];altLead[leadIdx]=filled[0];add(altLead)}
    }
  }
  const shinyReserves=[...new Set([...outside.filter(m=>m.s).slice(0,2),...specNonMega678.filter(m=>m.s).slice(0,1)])];
  const seedForShiny=teams.slice(0,Math.min(teams.length,10)).map(ids=>ids.map(u=>by.get(String(u))));
  for(const baseT of seedForShiny){
    const nonIdx=baseT.findIndex(m=>m&&!m.s);
    if(nonIdx<0)continue;
    for(const sr of shinyReserves){
      if(baseT.includes(sr))continue;
      const t=baseT.slice();t[nonIdx]=sr;add(t);
    }
  }
  const current=snap.eventTeams?.candy;
  if(current)add(current.map(u=>by.get(String(u))));
  if(snap.candy?.last?.day===day&&snap.candy.last.type===res.type)add((snap.candy.last.team||[]).map(u=>by.get(String(u))));
  // Catalog rows can name a species twice. Keep both variants and respect the
  // actual event rules for singles, fusion partners and the Mega slot.
  for(const ids of [table?.ids,table?.baseIds])if(ids){
    const options=ids.map(i=>[best.get(i+':1'),best.get(i+':0')].filter(Boolean).sort((a,b)=>b.score-a.score));
    const build=(index=-1)=>{
      const t=[];
      for(let i=0;i<options.length;i++){
        const pair=i===index?options[i].slice().reverse():options[i];
        const choice=pair.find(x=>F.legal([...t,x.m]));
        if(!choice)return;
        t.push(choice.m);
      }
      add(t);
    };
    build();
    for(let i=0;i<options.length;i++)if(options[i].length===2&&ids.indexOf(ids[i])!==ids.lastIndexOf(ids[i]))build(i);
  }
  F.formChecks681(originals.slice(),by.values(),add);
  return teams;
};
// One ordered input shared by native preview, training and the picker.
F.experiment414=(snap,team,day,type,n=12,prefix)=>{
  const story=snap.story||{};
  if(![12,32,256].includes(n)||!team?.length||team.length>6)throw Error('candy input');
  const mons=team.map(m=>{
    const {u,i,l,r,s,taste,b,god736}=F.promoted736(snap,m);
    return {u,i,l:Math.min(100,l),r,s,taste,b,x:0,...(god736?{god736}:{})};
  });
  return {mode:'candy',day,type,...(snap.client640?{client640:true,god736:snap.god736?.bonus||0}:{}),native224:true,floors313:true,paired403:n,light224:n===12,deep224:n===256,
    // Keep the real return chapter. Candy rewards use unlocked, as in replay404.
    mons,team:mons.map(m=>m.u),prefix404:prefix,seed:snap.seed,chapter:story.chapter||0,
    unlocked:story.unlocked||0,badges:story.badges||[],autoSwitch:true,
    dexCaught:snap.dexCaught||[],dexShiny:snap.dexShiny||[],buddy:snap.buddy,items:{},wildN:0,buffs:{},roam:{at:{},caught:[]}};
};
F.forecast414=floors=>{
  if(!Array.isArray(floors)||!floors.length||floors.some(f=>!Number.isInteger(f)||f<0))return null;
  const sorted=[...floors].sort((a,b)=>a-b),n=sorted.length,counts=new Map();
  for(const f of sorted)counts.set(f,(counts.get(f)||0)+1);
  const most=Math.max(...counts.values());
  const modes=[...counts.keys()].filter(f=>counts.get(f)===most);
  const hits=level=>sorted.filter(f=>f>=level).length;
  return {n,average:sorted.reduce((a,b)=>a+b,0)/n,conservative:sorted[Math.floor(n/10)],
    typical:modes.length===1?modes[0]:null,lo:sorted[0],hi:sorted[n-1],at90:hits(90),at95:hits(95)};
};
F.summary414=fs=>{
  const r=F.forecast414(fs);
  if(!r)return '';
  const lead=r.typical==null?'平均 '+Number(r.average.toFixed(2)):'最常到 '+r.typical;
  return lead+' 层 · 到 90 层 '+r.at90+'/'+r.n+' 次';
};
// A replay starts on floor 1 and stops after at most 20,000 worker steps.
// Reject impossible stored counters before walking the reward schedule.
const replayFloor725=f=>Number.isInteger(f)&&f>=0&&f<=20000;
F.settle314=(team,r,n)=>{
  if(!n||!Array.isArray(r?.floors)||!Array.isArray(r.receipts)||r.floors.length!==n||r.receipts.length!==n)return null;
  const paid=new Map(),totals={'exp-candy-xl':0,'exp-candy-big':0,'rare-candy':0};
  for(let j=0;j<n;j++){
    const f=r.floors[j],got=r.receipts[j];
    if(!replayFloor725(f)||!got||typeof got!=='object'||Array.isArray(got))return null;
    if(!paid.has(f))paid.set(f,F.predictRewards(f));
    const pay=paid.get(f);
    for(const k in totals){
      if((pay[k]||0)!==(got[k]??0))return null;
      totals[k]+=pay[k]||0;
    }
  }
  const floors=r.floors;
  for(const k in totals)totals[k]=Math.round(totals[k]*10/n)/10;
  return {team,floors,avg:floors.reduce((a,b)=>a+b,0)/n,lo:Math.min(...floors),hi:Math.max(...floors),
    rewards:totals,payout:F.rewardScore(floors)};
};
// Shared by the picker and the single training page. A partial row is usable
// only as a prefix of the identical ordered matchup, never as a recommendation.
// A complete slot-by-slot batch with restored controls can exceed 190
// lineups. Keep the batch across visits, including the joint-build controls.
const replayLimit434=320;
const pending453=new WeakMap();
let indexTasks404=Promise.resolve();
function remember404(storage,name){
  if(!storage?.get||!storage?.remove)return;
  const batch=pending453.get(storage);
  if(batch){batch.add(name);return}
  const names=new Set([name]);
  pending453.set(storage,names);
  indexTasks404=indexTasks404.then(async()=>{
    const saved=await storage.get('pcpReplayKeys404');
    pending453.delete(storage);
    const older=Array.isArray(saved?.pcpReplayKeys404)?saved.pcpReplayKeys404:[];
    const keys=[...Array.from(names).reverse(),...older.filter(k=>!names.has(k)&&/^pcpCandyReplay404_[a-z0-9]+-[a-z0-9]+$/.test(k))];
    if(names.size===1&&older[0]===name)return;
    await storage.set({pcpReplayKeys404:keys.slice(0,replayLimit434)});
    if(keys.length>replayLimit434)await storage.remove(keys.slice(replayLimit434));
  }).catch(()=>{if(pending453.get(storage)===names)pending453.delete(storage)});
}
F.replay404=(snap,mons,day,type,n,storage)=>{
  const P=G.PCP,owner=P?.ugOwner(snap);
  if(!owner||!Array.isArray(mons)||mons.length!==6||!F.legal(mons)||![12,32,256].includes(n))return null;
  const stats=['atk','def','spa','spd','spe'];
  const sig=JSON.stringify(['candy-replay654.native',owner,day,type,F.maxDexFromSnap(snap),true,...(snap.client640?['640',snap.god736?.bonus]:[]),
    snap.buddy,snap.story?.unlocked,snap.story?.badges,snap.dexCaught,snap.dexShiny,
    mons.map(m=>[m.u,m.i,m.l,m.r,!!m.s,...(snap.client640?[F.promoted736(snap,m).god736]:[]),m.b||[],m.taste?.h,stats.map(k=>m.taste?.up?.[k]||0)])]);
  const key=P.inputHash(sig)+'-'+P.inputHash([...sig].reverse().join(''));
  const name='pcpCandyReplay404_'+key;
  const valid=(r,count)=>count>0&&count<=256&&F.settle314(mons,r,count);
  let prefix=null,indexed=false,settled=null;
  function history(row,size){
    const value={floors:row.floors.slice(0,size),receipts:row.receipts.slice(0,size).map(x=>({...x}))};
    if(typeof row.source450==='string'){
      value.source450=row.source450;
      if(size===row.floors.length)value.doubles=row.doubles;
    }
    return value;
  }
  function load(data){
    const row=data?.[name];
    const result=row?.key===key&&valid(row,row.floors?.length);
    if(!result)return 0;
    const size=Math.min(n,row.floors.length);
    prefix=history(row,size);
    // Reuse the check only for the exact sample count it covered. A longer
    // run still needs its own 12/32-trial prefix scored separately.
    settled=size===n&&size===row.floors.length?{...result,floors:prefix.floors}:null;
    return size;
  }
  function record(r){
    const k=r?.floors?.length;
    if(!k||k>n||k<=(prefix?.floors?.length||0)||!valid(r,k))return false;
    if(prefix&&!prefix.floors.every((v,i)=>v===r.floors[i]))return false;
    if(!indexed){indexed=true;remember404(storage,name)}
    prefix=history(r,k);
    try{storage?.set({[name]:{key,...prefix}})?.catch?.(()=>{})}catch{}
    return true;
  }
  return {key,name,load,record,get prefix(){return prefix},get settled(){return settled},get count(){return prefix?.floors.length||0}};
};
// Shared in-memory replay cache used by the native candy preview and the
// training page. Entries are keyed by the exact replay fingerprint and only
// complete, validated rows are retained. This avoids running the same team
// again when the user moves between views during one game session.
const replayMem654=new Map();
F.replayHub654={
  get(name,key){
    const row=replayMem654.get(name);
    if(!row||row.key!==key)return null;
    replayMem654.delete(name); replayMem654.set(name,row);
    return row;
  },
  put(name,key,row){
    if(!name||!key||!row?.floors?.length||!row.receipts?.length)return;
    const old=replayMem654.get(name);
    if(old?.key===key&&old.floors.length>=row.floors.length)return;
    const copy={key,floors:row.floors.slice(),receipts:row.receipts.map(x=>({...x}))};
    replayMem654.delete(name);
    if(replayMem654.size>=64)replayMem654.delete(replayMem654.keys().next().value);
    replayMem654.set(name,copy);
  },
  clear(){replayMem654.clear()}
};
F.compareSettled450=(a,b)=>(a.payout?.mean??a.reward)-(b.payout?.mean??b.reward)||
  (a.payout?.low??a.rewardLow??0)-(b.payout?.low??b.rewardLow??0)||(a.avg??a.score)-(b.avg??b.score);
F.compareTeams654=(a,b,ref)=>{
  const diff=F.compareSettled450(a,b)||
    (ref?.team?Number(F.same654(a.team,ref.team))-Number(F.same654(b.team,ref.team)):0);
  if(diff||!ref||!a.team||!b.team)return diff;
  // Resolve remaining exact ties identically even if workers returned the
  // same lineups in a different order. Never use this before payout/floors.
  for(let i=0;i<6;i++){
    const x=String(a.team[i]?.u??a.team[i]),y=String(b.team[i]?.u??b.team[i]);
    if(x!==y)return x<y?1:-1;
  }
  return 0;
};
// Keep the global payout/floor ranking intact. Within the winning ordered
// six forms, an extra non-paying floor or a smaller UID must not select a
// lower rank. This second pass avoids a non-transitive sort comparator.
F.prefer681=(win,rows,ref,by)=>{
  if(!win||!win.team||F.same654(win.team,ref?.team))return win;
  const member=x=>typeof x==='object'?x:by?.get(String(x));
  for(const row of rows){
    if(row===win||row.team?.length!==6||row.floors?.length!==win.floors?.length||
       (row.payout?.mean??row.reward)!==(win.payout?.mean??win.reward)||
       (row.payout?.low??row.rewardLow)!==(win.payout?.low??win.rewardLow))continue;
    let changed=false,better=true;
    for(let j=0;j<6;j++){
      const x=row.team[j],y=win.team[j];
      if(String(x?.u??x)===String(y?.u??y))continue;
      const m=member(x),old=member(y);
      if(!m||!old||!upgrade681(m,old)||old.s&&!m.s||m.b?.some(move=>!old.b?.includes(move))){better=false;break}
      changed=true;
    }
    if(changed&&better)win=row;
  }
  return win;
};
F.first681=(a,b,ref,snap)=>{
  const win=F.compareTeams654(a,b,ref)>=0?a:b;
  const other=win===a?b:a;
  if(a.payout.mean!==b.payout.mean||a.payout.low!==b.payout.low||F.same654(a.team,b.team))return win===a;
  return F.prefer681(win,[other],ref,F.byUid681(snap))===a;
};
// Repeated picker reads use the same immutable roster. Never cache a
// reservation, availability decision, or battle result in this index.
const byRoster681=new WeakMap();
F.byUid681=snap=>{
  const mons=snap?.mons;
  if(!mons)return null;
  let index=byRoster681.get(mons);
  if(!index||index.length!==mons.length){
    const positions=new Map();
    for(let i=0;i<mons.length;i++)positions.set(String(mons[i].u),i);
    index={length:mons.length,get(uid){
      const m=mons[positions.get(uid)];
      return m&&String(m.u)===uid?m:undefined;
    }};
    byRoster681.set(mons,index);
  }
  return index;
};
F.rank681=(rows,ref,by)=>{
  rows.sort((a,b)=>F.compareTeams654(b,a,ref));
  const win=F.prefer681(rows[0],rows,ref,by);
  if(win!==rows[0])rows.unshift(rows.splice(rows.indexOf(win),1)[0]);
  return rows;
};
F.final314=(res,results,ref=res.graduation654,by)=>{
  const rows=F.rank681(results.slice(),ref,by),win=rows[0];
  return {kind:'candy',type:res.type,eventSignature:res.eventSignature,maxDex:res.maxDex,cal:1,
    graduation654:F.comparison654(ref,rows),before495:res.before495,...(res.full?{full:res.full}:{}),...(res.wall679?{wall679:res.wall679}:{}),
    trials314:win.floors.length,light314:win.floors.length<32,deep314:!!res.deep314||win.floors.length>=32,rows314:rows.map(({team,floors})=>({team,floors})),...win};
};
function matchesWinner725(r){
  const first=r.rows314?.[0],n=r.trials314;
  if(![12,32,256].includes(n)||!Array.isArray(r.floors)||r.floors.length!==n||
     !Array.isArray(first?.floors)||first.floors.length!==n||!F.same654(r.team,first.team))return false;
  let sum=0,lo=Infinity,hi=0;
  for(let i=0;i<n;i++){
    const f=r.floors[i];
    if(!replayFloor725(f)||f!==first.floors[i])return false;
    sum+=f;lo=Math.min(lo,f);hi=Math.max(hi,f);
  }
  return r.avg===sum/n&&r.lo===lo&&r.hi===hi;
}
// One decision for the native picker and the training hub. A current verified
// training result can include additional challengers. Never compare unlike
// sample sizes by their raw mean, or replace a long run with a shorter one.
F.daily654=(snap,type,plans,proof,checked)=>{
  const P=G.PCP;
  if(!snap?.mons||!type||snap.lockOnly||snap.candy?.run)return null;
  const currentType=snap.program8?.day===P.ugDate()&&snap.program8.candy;
  if(currentType&&currentType!==type)return null;
  const measured=checked===undefined?P.checkedTeam403(snap,'candy',type,null,proof):checked;
  const pick=measured?.floors?.length===measured?.trials314&&measured?.trials314?measured:null;
  const entry=plans?.[plans?.['last|candy|'+type]?.key],r=entry?.res;
  const current=r&&(r.eventSignature===P.eventSignature(snap,'candy')||
    r.before495!==undefined&&P.savedCandy495(snap,r.team)&&r.eventSignature===P.eventSignature(snap,'candy',r.before495));
  if(!current||r.kind!=='candy'||r.type!==type||r.preview314||r.pending314||r.failed314||
      !matchesWinner725(r)||
      !r.stamp150||r.stamp150!==P.candyStamp150(snap,r.team)||
      !P.eventDaily(snap,'candy').left||P.raidGuard106(snap).held.some(id=>r.team.some(u=>String(u)===String(id))))return pick||null;
  if(pick){
    if(pick.trials314>r.trials314)return pick;
    if(pick.trials314===r.trials314&&
      F.first681({payout:F.rewardScore(pick.floors),avg:pick.floor,team:pick.team},
        {payout:F.rewardScore(r.floors),avg:r.avg,team:r.team},r.graduation654||pick.graduation654,snap))return pick;
  }
  return {team:r.team,evt:'candy',at315:entry.at,key315:plans['last|candy|'+type].key,quick:false,
    trials314:r.trials314,floor:r.avg,floors:r.floors,lo:r.lo,hi:r.hi,rewards:r.rewards,cal:1,graduation654:r.graduation654,...(r.full?{full:r.full}:{})};
};
// Preserve only settled measurements when sharing the recommendation with
// the legacy factory card. A different team's quick metrics do not apply.
F.display654=(snap,type,plans,proof)=>{
  const best=F.daily654(snap,type,plans,proof);
  if(!best)return null;
  if(best.key315)return plans[best.key315].res;
  return {kind:'candy',type,team:best.team,avg:best.floor,lo:best.lo,hi:best.hi,floors:best.floors,
    trials314:best.trials314,maxDex:F.maxDexFromSnap(snap),rewards:F.predictRewardsAvg(best.floors),
    graduation654:best.graduation654,cal:1,verified403:true};
};
F.keepProof654=(snap,type,old,next)=>{
  if(!old||old.n<next.n)return false;
  const current=F.daily654(snap,type,null,old);
  if(!current)return false;
  if(old.n>next.n)return true;
  // Enrich an identical measurement. A graduation comparison on its own
  // cannot supersede a better payout, a better minimum or more floors.
  if(!old.graduation654&&next.graduation654&&F.same654(old.team,next.team)&&
     old.floors.every((f,i)=>f===next.floors[i]))return false;
  return F.first681({payout:F.rewardScore(old.floors),avg:old.score,team:old.team},
    {payout:F.rewardScore(next.floors),avg:next.score,team:next.team},next.graduation654||old.graduation654,snap);
};
F.reason654=(ref,team,floors,name)=>{
  if(!ref)return '';
  const label=(i,s)=>(s?'✨':'普通')+name(i);
  if(!ref.team)return ref.missing?.length?'毕业队暂缺 · '+ref.missing.map(([i,s,why])=>label(i,s)+'（'+why+'）').join('、'):'毕业队不能同队';
  if(!ref.floors?.length||ref.floors.length!==floors?.length)return '';
  if(F.same654(team,ref.team))return '按毕业名单原顺序出战';
  const avg=a=>(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1);
  const a=F.rewardScore(ref.floors),b=F.rewardScore(floors);
  const why=b.mean>a.mean?'平均糖果经验更高':b.low>a.low?'最低糖果收益更高':'平均层数更高';
  const reordered=team.every(u=>ref.team.some(v=>String(v)===String(u?.u??u)));
  return (reordered?'调整站位':'换人')+' · '+why+' · 毕业队 '+avg(ref.floors)+' → 今日队 '+avg(floors)+' 层';
};
F.rewardDelta654=(ref,floors)=>{
  if(!ref?.floors?.length||ref.floors.length!==floors?.length)return '';
  const totals=list=>list.reduce((sum,f)=>{
    const got=F.predictRewards(f);
    for(const k of Object.keys(sum))sum[k]+=got[k]||0;
    return sum;
  },{'rare-candy':0,'exp-candy-big':0,'exp-candy-xl':0});
  const a=totals(ref.floors),b=totals(floors);
  return [['rare-candy','神奇糖果'],['exp-candy-big','特大'],['exp-candy-xl','XL']].filter(([k])=>a[k]!==b[k])
    .map(([k,name])=>name+' '+(b[k]>a[k]?'+':'')+Number(((b[k]-a[k])/floors.length).toFixed(2))).join(' · ');
};
F.teamScore=(floors,gaps=0,count=1)=>{
  const value=F.rewardScore(floors),avg=floors.reduce((a,b)=>a+b,0)/floors.length;
  return value.mean+Math.min(.02,value.low*1e-11)+(.55*Math.min(...floors)+.45*avg-3*gaps/Math.max(1,count))*1e-5;
};
F.rewardScore=floors=>{
  ensureRegion449();
  let total=0,low=Infinity;
  for(const f of floors){
    const step=Math.max(0,Math.floor(f/R.STEP)*R.STEP);
    if(!rewardMemo.has(step)){
      const got=F.predictRewards(step);
      const xp=got['exp-candy-xl']*F.expCandyXp('exp-candy-xl')+
        got['exp-candy-big']*F.expCandyXp('exp-candy-big')+got['rare-candy']*F.xpForNext(99);
      rewardMemo.set(step,xp);
    }
    const xp=rewardMemo.get(step);total+=xp;low=Math.min(low,xp);
  }
  return {mean:total/Math.max(1,floors.length),low:floors.length?low:0};
};
F.predictRewardsAvg=floors=>{const fl=(floors||[]).filter(x=>Number.isFinite(+x));if(!fl.length)return null;const s={'exp-candy-xl':0,'exp-candy-big':0,'rare-candy':0};
  for(const x of fl){const g=F.predictRewards(Math.floor(+x));for(const k in s)s[k]+=g[k]||0}for(const k in s)s[k]=Math.round(s[k]*10/fl.length)/10;return s};
// 两个口味共用 20% 上限。只能从已揭晓的状态逐颗喂，不臆造两项全满。
F.tasteGain=(team,type,shb,o={})=>{const maxDex=o.maxDex||721;const days=o.today?Array(12).fill(o.today):o.days||F.DAYS(o.nDays||4);
  const cur=F.evalTeam(team,type,shb,{days,maxDex,today:o.today});
  const fed=team.map(m=>{
    if(!m.taste?.h||!G.PCC?.feedTaste403)return m;
    const b=X.sp[m.i]?.[0]||[],up=m.taste.up||{};
    const k=Object.keys(up).sort((x,y)=>up[y]-up[x])[0]||(b[1]>=b[3]?'atk':'spa');
    let taste=m.taste;
    for(let i=0;i<60;i++){
      const r=G.PCC.feedTaste403(taste,k);
      if(!r.t||r.no)break;
      taste=r.t;
    }
    return {...m,taste};
  });
  const aft=F.evalTeam(fed,type,shb,{days,maxDex,today:o.today});
  return {before:cur.avg,after:aft.avg,gain:aft.avg-cur.avg,xpGain:F.rewardScore(aft.floors).mean-F.rewardScore(cur.floors).mean,cal:F.CAL}};
// The run cursor is the next floor, while the last-run record is the last one cleared.
F.nextPay108=(cleared,floors=[])=>{
  const floor=(Math.floor(Math.max(0,Number(cleared)||0)/R.STEP)+1)*R.STEP;
  const values=floors.filter(Number.isFinite);
  return {floor,...F.rewardAt(floor),passes:values.filter(x=>x>=floor).length,total:values.length};
};
F.preview108=(s,state,day)=>{
  if(state.pickDay!==day)state.pick=null;
  const file=s.program8?.day===day?s.program8.candy:null;
  const observed=state.day?.candy;
  const type=F.TYPES.includes(file)?file:observed?.day===day&&F.TYPES.includes(observed.type)?observed.type:null;
  const ty=F.TYPES.includes(state.pick)?state.pick:type;
  return {c:type?{day,type}:null,ty,preview:!!ty&&ty!==type};
};
F.checkPay108=(last,events)=>{
  if(!last?.got||!last.at||!last.day)return null;
  const match=events?.findLast(e=>e.kind==='candy'&&e.closed==='result'&&e.actualAt===last.at&&
    e.type===last.type&&e.day===last.day&&e.team===JSON.stringify((last.team||[]).map(String))&&e.forecast);
  return match?{expected:match.expected,forecast:match.forecast,delta:last.floor-match.expected}:null;
};

G.PCF=F})(typeof self!=='undefined'?self:(typeof window!=='undefined'?window:globalThis));
