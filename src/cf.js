/* 糖果工厂（今日属性）最优 6 只：照游戏源码 CandyRun（app.221fb9ce33.js，游戏 0.6.23）的规则模拟一整趟。
   规则：每天一个属性，所有对手都是这个属性；每层 6 只，从「该属性、非传说/幻、已完全进化、图鉴号不超过已通关地区」的池子里，
   用种子 candy|日期|层数 抽；1～56 层等级 80→100，60 层起每 5 层 +1 阶（最多 5 阶，每阶全能力×1.15），80 层以后再每层 +4%；
   每 5 层是糖果层（不打）并回满血。伤害公式含 1.06^(等级差)、会心 1/24×1.5、乱数 0.85～1、训练家对手伤害×0.9。
   只读存档副本，纯计算，不碰游戏。数据：data/bloc.json（种族值/属性/克制表）、data/moves.json（招式表）、data/species.json、data/evo.json。 */
(function(G){'use strict';
const F={};let X=null,MD=null,SP=null,EV=null;const SK=['hp','atk','def','spa','spd','spe'];
const R={CURVE:[[1,80],[56,100]],RANK_FROM:60,RANK_EVERY:5,RANK_MAX:5,RANK_STAT:1.15,OVER_AFTER:.04,STEP:5,CAMP:5,SIZE:6,TEAM:6,GAP:1.06,CRIT:1/24,CRITX:1.5,FOE_DMG:.9,HPMAX:2.5,HPSC:1.5,HPB:1.1};
F.RULES=R;
// 0.4.1.6：游戏「活动队伍」（糖果工厂、宝可方块首领）的真实编队规则，照游戏源码 beingOf(ko)/keepAll(yo)/teamApart(Vn)：
//  ① 超级进化形态共用一个位置（队里最多 1 只超级进化）；② FORMS.single 的一组形态（代欧奇希斯/洛托姆/骑拉帝纳/谢米/阿尔宙斯/酋雷姆三种/
//  风雷云神化身/美洛耶塔/盖诺赛克特/胡帕）算同一只，一队只能 1 只（异色和普通也算同一只）；③ 其余按「普通/异色 + 图鉴号」，普通和异色同一只可以同队；
//  ④ TEAM_APART：莱希拉姆(643)不能和焰白酋雷姆(64602)同队，捷克罗姆(644)不能和暗黑酋雷姆(64601)同队。
const EV_SB=new Set([386,479,487,492,493,641,642,645,646,648,649,720]);
const EV_MEGA=new Set([70031,70061,70062,70091,70151,70181,70651,70801,70941,71151,71271,71301,71421,71501,71502,71811,72081,72121,72141,72291,72481,72541,72571,72601,72821,73021,73031,73061,73081,73101,73191,73231,73341,73541,73591,73621,73731,73761,73801,73811,73821,73831,73841,74281,74451,74481,74601,74751,75311,77191]);
const evSingle=id=>{const b=id>=1000?Math.floor(id/100):id;return EV_SB.has(b)?b:0};
const evKey=m=>EV_MEGA.has(m.i)?'mega':(evSingle(m.i)?'single:'+evSingle(m.i):(m.s?'shiny:':'mon:')+m.i);
const EV_APART=[[643,[64602]],[644,[64601]]];
const evApart=(a,b)=>EV_APART.some(([x,ys])=>(a===x&&ys.includes(b))||(b===x&&ys.includes(a)));
const evLegal=team=>{const ks=new Set();for(let i=0;i<team.length;i++){const k=evKey(team[i]);if(ks.has(k))return false;ks.add(k);for(let j=0;j<i;j++)if(evApart(team[i].i,team[j].i))return false}return true};
F.legal=team=>evLegal(team);
// 校准：2026-12-10 实测样本 草属性真实一趟打到第 93 层，同一天同一队这个模型算到第 82 层（模型偏保守）。显示「预计层数」时乘这个系数，排队伍只看相对高低，不受影响。
F.CAL=93/82;
F.set=(bloc,moves,species,evo)=>{X=bloc;MD=moves;SP=species&&species.sp||species||{};EV=evo||{from:{}};POOL={};CACHE=new Map();FOES.clear()};
F.ready=()=>!!(X&&MD);
const fnv=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rng=seed=>{let r=seed%2147483647||1;return()=>(r=r*16807%2147483647)/2147483647};
F.TYPES=['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
F.ZH={normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
const lvAt=f=>{const c=R.CURVE;for(let i=1;i<c.length;i++){const [a,b]=c[i-1],[d,e]=c[i];if(f<=d)return b+(e-b)*(f-a)/(d-a)}return 100};
F.levelOf=f=>Math.min(100,Math.floor(lvAt(f)));
F.rankOf=f=>f<R.RANK_FROM?0:Math.min(R.RANK_MAX,1+Math.floor((f-R.RANK_FROM)/R.RANK_EVERY));
F.multOf=f=>1+R.OVER_AFTER*Math.max(0,f-(R.RANK_FROM+(R.RANK_MAX-1)*R.RANK_EVERY));
let POOL={};
// 游戏 CandyRun.poolOf：按图鉴号顺序；池子不足 6 只就放宽到所有带这个属性的
F.pool=(type,maxDex=721)=>{const k=type+'|'+maxDex;if(POOL[k])return POOL[k];
  const evolves=new Set();for(const [to,arr] of Object.entries(EV.from||{}))for(const x of arr)if(+to<=maxDex)evolves.add(+x.from);
  const ok=id=>{const s=X.sp[id],q=SP[id];return id<=maxDex&&s&&s[1].includes(type)&&!(q&&q.L)};
  const ids=Object.keys(X.sp).map(Number).filter(ok).sort((a,b)=>a-b);const fin=ids.filter(id=>!evolves.has(id));
  return POOL[k]=fin.length>=R.SIZE?fin:ids};
// Floor encounters depend only on the day, type and dex limit, not on the
// candidate team. Reuse them throughout team search; bound worker memory.
const FOES=new Map();
function floorFoes(day,floor,type,maxDex){const k=day+'|'+floor+'|'+type+'|'+(maxDex||721);let v=FOES.get(k);if(v)return v;const P=F.pool(type,maxDex),r=rng(fnv(`candy|${day}|${floor}`));v=Array.from({length:R.SIZE},()=>P[Math.floor(r()*P.length)]);if(FOES.size>=12000)FOES.clear();FOES.set(k,v);return v}
// Keep the public result independent so callers cannot mutate cached encounters.
F.foes=(day,floor,type,maxDex)=>floorFoes(day,floor,type,maxDex).slice();
const eff=(t,types)=>types.reduce((a,p)=>a*((X.tc[t]&&X.tc[t][p])??1),1);
const tmult=(ta,k)=>{if(!ta||k==='hp')return 1;const n=+((ta.up||{})[k]||0);return 1+X.teff[Math.min(X.teff.length-1,Math.max(0,Math.floor(n)))]-(k===ta.h?X.dis:0)};
function stats(id,lv,mult,taste){const b=X.sp[id][0],o={};SK.forEach((k,i)=>{o[k]=k==='hp'?Math.floor((Math.floor(2*b[0]*lv/100)+lv+10)*mult):Math.floor((Math.floor(2*b[i]*lv/100)+5)*mult*tmult(taste,k))});
  o.max=Math.floor(o.hp*Math.min(R.HPMAX,1+R.HPSC*lv/100)*R.HPB);return o}
function moves(id,lv,ban){const row=MD.learn[id]||[];const bs=new Set(ban||[]);const out=[];for(let j=0;j<row.length;j+=2){if(row[j]>lv)continue;const mv=MD.mv[row[j+1]];if(!mv||mv[5]||!(mv[3]>0)||bs.has(mv[0]))continue;out.push(mv)}
  if(!out.length&&bs.size)return moves(id,lv,null);return out}
// 一次出手的期望伤害（含命中、会心、乱数平均）：挑对这只对手最痛的招（游戏每次出招按真实能力挑伤害最高的）
function hit(a,d,mvs,mul){let best=0;const ta=X.sp[a.id][1],td=X.sp[d.id][1];
  for(const mv of mvs){const e=eff(mv[1],td);if(!e)continue;const phys=mv[2]==='phys';const A=phys?a.st.atk:a.st.spa,D=phys?d.st.def:d.st.spd;
    const base=((2*a.lv/5+2)*mv[3]*A/D/50+2)*(ta.includes(mv[1])?1.5:1)*e*Math.pow(R.GAP,a.lv-d.lv);
    const v=Math.max(1,base*.925)*(1+R.CRIT*(R.CRITX-1))*Math.min(1,(mv[4]||100)/100)*mul;if(v>best)best=v}
  return best||1}
let CACHE=new Map();
function foeUnit(id,floor){const lv=F.levelOf(floor),m=Math.pow(R.RANK_STAT,F.rankOf(floor))*F.multOf(floor);const st=stats(id,lv,m,null);return {id,lv,st,mvs:moves(id,lv,null)}}
function allyUnit(m,shb){const lv=Math.min(100,m.l||1),rk=Math.min(R.RANK_MAX,Math.max(0,Math.floor(+m.r||0)));const mult=(1+(m.s?shb(m):0))*Math.pow(R.RANK_STAT,rk);
  return {u:m.u,id:m.i,lv,st:stats(m.i,lv,mult,m.taste),mvs:moves(m.i,lv,m.b)}}
function duelK(a,foeId,floor){const k=[a.u,a.id,a.lv,...SK.map(s=>a.st[s]),a.st.max,a.mvs.map(m=>m[0]).join(','),foeId,floor].join('|');let v=CACHE.get(k);if(v)return v;const e=foeUnit(foeId,floor);
  v={dA:hit(a,e,a.mvs,R.ALLY_K||1),dE:hit(e,a,e.mvs,R.FOE_DMG),eHp:e.st.max,aFirst:a.st.spe>e.st.spe?1:a.st.spe<e.st.spe?0:.5};if(CACHE.size>400000)CACHE.clear();CACHE.set(k,v);return v}
// 一趟：按顺序上场，一对一打，血量跨层保留，每 5 层回满。返回打穿的层数
F.run=(units,day,type,o={})=>{const maxDex=o.maxDex||721,cap=o.cap||300;const hp=units.map(u=>u.st.max);let i=0,cleared=0;
  for(let f=1;f<=cap;f++){if(f%R.STEP===0){cleared=f;for(let j=0;j<units.length;j++)hp[j]=units[j].st.max;continue}
    const foes=floorFoes(day,f,type,maxDex);for(const id of foes){let eh=null;
      while(true){while(i<units.length&&hp[i]<=0)i++;if(i>=units.length)return cleared+(o.frac?0:0);const d=duelK(units[i],id,f);if(eh==null)eh=d.eHp;
        const nA=Math.ceil(eh/d.dA),nE=Math.ceil(hp[i]/d.dE);const first=d.aFirst>=.5;
        const win=first?nA<=nE:nA<nE;if(win){hp[i]-=(first?nA-1:nA)*d.dE;if(hp[i]<1)hp[i]=0.5;break}
        const done=first?nE:nE-1;eh-=done*d.dA;hp[i]=0}}
    cleared=f}
  return cleared};
F.DAYS=n=>{const o=[];const t0=Date.UTC(2026,10,1);for(let i=0;i<n;i++)o.push(new Date(t0+i*86400000*7+i*86400000).toISOString().slice(0,10));return o};
F.evalTeam=(team,type,shb,o={})=>{const us=team.map(m=>allyUnit(m,shb));const days=o.days||F.DAYS(o.nDays||6);const fl=days.map(d=>F.run(us,d,type,o)).sort((a,b)=>a-b);
  return {avg:fl.reduce((a,b)=>a+b,0)/fl.length,lo:fl[0],hi:fl[fl.length-1],med:fl[fl.length>>1],floors:fl}};
// 单只「一条命能打掉几只」：在第 refF 层，满血连着打池子里的对手
function solo(a,type,refF,maxDex){const P=F.pool(type,maxDex);let tot=0;const step=Math.max(1,Math.floor(P.length/24));let n=0;
  for(let s=0;s<P.length;s+=step){let hp=a.st.max,k=0;for(let j=0;j<12&&hp>0;j++){const id=P[(s+j*7)%P.length];const d=duelK(a,id,refF);
      const nA=Math.ceil(d.eHp/d.dA),nE=Math.ceil(hp/d.dE),first=d.aFirst>=.5;const win=first?nA<=nE:nA<nE;
      if(win){hp-=(first?nA-1:nA)*d.dE;k+=1}else{k+=((first?nE:nE-1)*d.dA)/d.eHp;hp=0}}tot+=k;n++}
  return tot/n}
// 最优 6 只：先按单只能力挑候选，再在候选里逐位换人（含出场顺序），按多天平均打穿层数找最好
F.best=(mons,type,shb,o={})=>{if(!F.ready())return null;const maxDex=o.maxDex||721;const days=o.days||F.DAYS(o.nDays||6);
  const box=mons.filter(m=>(!m.w||m.w==='box')&&X.sp[m.i]&&MD.learn[m.i]);const seen=new Set();
  const sc=box.map(m=>{const a=allyUnit(m,shb);return {m,a,v:solo(a,type,o.refF||85,maxDex)}}).sort((x,y)=>y.v-x.v);
  const cand=[];for(const x of sc){if(seen.has(x.m.u))continue;seen.add(x.m.u);cand.push(x);if(cand.length>=(o.cand||24))break}
  if(!cand.length)return null;const scores=new Map();const ev=t=>{const key=t.map(x=>x.m.u).join('|');if(scores.has(key))return scores.get(key);const us=t.map(x=>x.a);let s=0,lo=1e9;for(const d of days){const f=F.run(us,d,type,{maxDex});s+=f;lo=Math.min(lo,f)}const score=s/days.length+lo*0.05;scores.set(key,score);return score};
  let team=[];for(const x of sc){if(team.length>=R.TEAM)break;if(evLegal([...team,x].map(y=>y.m)))team.push(x)}
  if(!team.length)team=cand.slice(0,1);let best=ev(team);
  for(let round=0;round<4;round++){let imp=false;
    for(let i=0;i<team.length;i++)for(const c of cand){if(team.includes(c))continue;const t=team.slice();t[i]=c;if(!evLegal(t.map(y=>y.m)))continue;const s=ev(t);if(s>best+1e-9){best=s;team=t;imp=true}}
    for(let i=0;i<team.length;i++)for(let j=i+1;j<team.length;j++){const t=team.slice();[t[i],t[j]]=[t[j],t[i]];const s=ev(t);if(s>best+1e-9){best=s;team=t;imp=true}}
    if(!imp)break}
  const r=F.evalTeam(team.map(x=>x.m),type,shb,{days,maxDex});
  const edge=team.map(x=>X.sp[x.m.i][1].some(t=>((X.tc[t]||{})[type]??1)>1));
  return {type,team:team.map(x=>x.m.u),ids:team.map(x=>x.m.i),avg:r.avg,lo:r.lo,hi:r.hi,med:r.med,edge,top:cand.slice(0,10).map(x=>({u:x.m.u,v:+x.v.toFixed(2)}))}};
F._duel=(m,shb,id,f)=>duelK(allyUnit(m,shb),id,f);F._ally=allyUnit;F._foe=foeUnit;
G.PCF=F})(typeof self!=='undefined'?self:(typeof window!=='undefined'?window:globalThis));
