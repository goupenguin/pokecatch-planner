/* 计算部分：地下模拟、首领配队、练级时间、超级石时间表。纯函数，只读数据。 */
(function(G){
'use strict';
const C={};
const D={}; // 数据
// Static indices are shared by all jobs in a long-lived worker.
let bossIndex=new Map(), formsByBase=Object.create(null);
C.setData=d=>{if(d.ug&&d.ug!==D.ug){for(const k of Object.keys(grids))delete grids[k];plans.clear();costMemo.clear();depthMemo.clear()}Object.assign(D,d);if(d.boss)bossIndex=new Map(d.boss.bosses.map((id,i)=>[+id,i]));
  if(d.species){formsByBase=Object.create(null);for(const [id,b] of d.species.forms||[])(formsByBase[b]||=[]).push(id)}};
const YELLOW=[98,91,85,79,73,67], RED=[100,100,96,89,83,77];
C.YELLOW=YELLOW;C.RED=RED;
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// ---- 异色加成（游戏源码 shinyStat：自己的异色 = 所属地区异色图鉴每满10%加2%，最多20%） ----
C.shinyCtx=snap=>{
  const sp=D.species.sp, have=new Set(snap.dexShiny);
  // 游戏读档时会补登（app.6f04d2f87f.js 读档迁移）：拥有的每只异色（含培育屋里的）都算该种异色图鉴；
  // 2026-10-27（UTC）以前抓到、且不是交换来的异色，它的进化前形态只要图鉴里有，也算异色。
  {const caught=new Set(snap.dexCaught||[]),F=Date.UTC(2026,9,27),EF=(D.evo&&D.evo.from)||{};
   for(const m of snap.mons||[]){if(!m.s)continue;if(caught.has(m.i))have.add(m.i);if(!(m.c<F)||m.o)continue;
     let x=EF[m.i]&&EF[m.i][0],guard=0;while(x&&guard++<5){if(caught.has(x.from))have.add(x.from);x=EF[x.from]&&EF[x.from][0]}}}
  const ss=id=>have.has(id)||(formsByBase[id]||[]).some(f=>have.has(f));
  const reg={};
  for(const [k,r] of Object.entries(D.species.regions)){const n=r.ids.filter(ss).length,all=r.ids.length,step=Math.min(10,Math.floor(n*10/all));
    reg[k]={zh:r.zh,n,all,step,bonus:step*0.02,need:step<10?Math.ceil((step+1)*all/10)-n:0,lo:r.lo,hi:r.hi}}
  // A context is immutable for its lifetime. Species are queried repeatedly
  // in simulation and search, so resolve each species' region only once.
  const regions=Object.entries(reg),regionCache=new Map();
  const regionOf=id=>{if(regionCache.has(id))return regionCache.get(id);const b=(sp[id]&&sp[id].b)||id;let found=null;for(const [k,r] of regions)if(b>=r.lo&&b<=r.hi){found=k;break}regionCache.set(id,found);return found};
  return {reg,regionOf,bonus:m=>m.s?((reg[regionOf(m.i)]||{}).bonus||0):0};
};
// 能力倍率：等级（近似，按 Lv/100）× 异色 × 1.15^R
const rankMult=Array.from({length:6},(_,r)=>Math.pow(1.15,r));
C.statMult=(m,sh,o={})=>{const lv=o.level??m.l,r=o.rank??m.r;return (Math.floor(2*100*lv/100)+5)/205*(1+sh.bonus(m))*(Number.isInteger(r)&&r>=0&&r<rankMult.length?rankMult[r]:Math.pow(1.15,r))};
// ---- 地下：预算好的花费网格 ----
const grids={};
function grid(b,id){const key=b+':'+id;if(key in grids)return grids[key];const s=D.ug.biomes[b].cand[id];if(!s)return grids[key]=null;
  const bin=atob(s),a=new Float32Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=(bin.charCodeAt(i)-190)/20;return grids[key]=a}
let LQc=null,LQd=null;const LQ=()=>{if(LQd!==D.ug){LQd=D.ug;LQc=D.ug.Q.map(Math.log)}return LQc};
// 花费表按 log(战力/对手)线性插值；x 直接传 log 值，省掉每次再算 log
function costX(g,nO,o,x,lq){const n=lq.length;let i=0;if(x<=lq[0])i=0;else if(x>=lq[n-1])i=n-2;else{i=1;while(i<n-2&&x>lq[i+1])i++;if(x<=lq[1])i=0}
  const t=Math.max(0,Math.min(1,(x-lq[i])/(lq[i+1]-lq[i])));const a=g[i*nO+o],b=g[(i+1)*nO+o];return Math.exp(a+(b-a)*t)}
function costAt(g,nO,o,q){return costX(g,nO,o,Math.log(q),LQ())}
C.ugBiomes=()=>Object.keys(D.ug.biomes);
C.ugSupports=(b,id)=>!!grid(b,id);
C.compat=false;
// 0.4.14：游戏源码 levelOf(f)=min(100,round(LV0+(f-1)*STEP))，1～100 层对手不到 100 级；花费表按 100 级对手算，所以低层按同一套能力换算（(2L+5)/205，和我方等级换算一致）缩小对手强度
const lvK=f=>{const R=D.ug.rules;if(!(R&&R.LV0>0&&R.STEP>0))return 1;const L=Math.min(100,Math.round(R.LV0+(f-1)*R.STEP));return L>=100?1:(2*L+5)/205};
function foeK(f,u){if(C.compat){const g=C.compat==="band"?100+Math.floor((f-100)/50)*50+25:f;return 1+Math.max(0,Math.min(g,200)-101)*0.007+Math.max(0,g-200)*0.002}const R=D.ug.rules,F=R.FOE_RANKS;let r=0;if(f>=F.FROM){const x=(f-F.FROM)/F.EVERY;if(x>=R.RANK_MAX)r=R.RANK_MAX;else{const lo=Math.floor(x);r=u<x%1?lo+1:lo}}
  return Math.pow(R.RANK_STAT,r)*(1+Math.max(0,f-(F.FROM+R.RANK_MAX*F.EVERY))*F.AFTER)*lvK(f)}
// 对手序列很占内存（每份几十 MB），只留最近用的 2 份，免得手机上内存爆掉
// Keep all six biomes resident for alternating training candidates. Plans are
// deterministic and shared across jobs; cap the cache to bound phone memory.
const plans=new Map();
// 随机对手序列：同一个地区+起点+种子下，少几趟就是前面几趟（顺序生成），所以只生成一次最长的，用的时候截取前 n 趟
function plan(b,start,n,seed){const N=Math.max(n,200),key=[b,start,seed,C.compat].join();let all=plans.get(key);if(!all||all.length<N){all=plan0(b,start,N,seed)}plans.delete(key);plans.set(key,all);while(plans.size>8)plans.delete(plans.keys().next().value);if(all.length===n)return all;const slices=all.sliceN||(all.sliceN=new Map());if(slices.has(n))return slices.get(n);const result=all.slice(0,n);slices.set(n,result);while(slices.size>8)slices.delete(slices.keys().next().value);return result}
 // 紧凑存法（0.2.9）：每趟只存几列数字，随机数取用顺序和以前完全一样，结果不变，内存少一个数量级
function plan0(b,start,n,seed){const B=D.ug.biomes[b],nw=B.wild.length,ng=B.guards.length,R=D.ug.rules,E=R.EXTRA_FIGHTS;const rand=rng(seed);const runs=[];
   const FL=701;for(let k=0;k<n;k++){const nf=new Uint8Array(FL),gc=new Uint8Array(FL);let fo=new Int16Array(1024),lk=new Float64Array(1024),m=0;
     const push=(o,kk)=>{if(m>=fo.length){const a=new Int16Array(fo.length*2);a.set(fo);fo=a;const c=new Float64Array(lk.length*2);c.set(lk);lk=c}fo[m]=o;lk[m]=Math.log(kk);m++};
     for(let q=0;q<FL;q++){const f=start+q;const ex=f>E.FROM?E.MAX*Math.min(1,(f-E.FROM)/(E.TO-E.FROM)):0;const c=C.compat?1:1+Math.floor(ex)+(ex%1&&rand()<ex%1?1:0);
       for(let j=0;j<c;j++){const oo=Math.floor(rand()*nw),kk=foeK(f,rand());push(oo,kk)}nf[q]=c;
       if(f%R.GUARD_EVERY===0){const o=nw+Math.floor(rand()*ng),kk=foeK(f,rand());push(o,kk);gc[q]|=1}
       if(rand()<R.CAMP)gc[q]|=2}
     runs.push({nf,gc,fo:fo.slice(0,m),lk:lk.slice(0,m),nfi:m,length:FL})}
   return runs}
// 队伍平均能打到第几层（照 Scorer teams.py 的打法：自动派花费最低的、HP 延续、营地回满、守卫前回满）
// 每只宝可梦打每一场要花的体力，只和它自己（种类、战力、口味糖加成）、地区、对手顺序有关，和队友无关：
// 按「地区+这只+战力」记下来，同一只出现在成千上万支候选队伍里时只算一次（按需补算，没打到的场次不算）
// Keep the legacy per-run Float32 cache: its first-use rounding affects tie
// breaking. A stable complete team simulation can be reused while its member
// cost entries remain alive.
const costMemo=new Map(),depthMemo=new Map();let costGeneration=0;
C.ugStats={calls:0,simulations:0,hits:0};
C.resetUgStats=()=>{C.ugStats.calls=0;C.ugStats.simulations=0;C.ugStats.hits=0};
// Within an entry the same opponent/strength pair recurs in many runs. Cache
// its full-precision cost while retaining the original per-run Float32 writes.
function costArr(b,m,sm,cm,start,seed,runs){const key=b+'|'+m.i+'|'+sm+'|'+cm+'|'+start+'|'+seed+'|'+C.compat;let e=costMemo.get(key);
  if(!e){if(costMemo.size>96){let k=0;for(const kk of costMemo.keys()){costMemo.delete(kk);if(++k>48)break}}
    e={id:++costGeneration,g:grid(b,m.i),lsm:Math.log(sm),cm,values:new Map(),runs:new Array(Math.max(runs.length,200))};costMemo.set(key,e)}return e}
C.ugDepth=(b,team,sh,start=1,n=200,seed=7)=>{
  if(C.tick)C.tick();C.ugStats.calls++;
  const B=D.ug.biomes[b],nO=B.wild.length+B.guards.length;if(team.some(m=>!grid(b,m.i)))return null;
  const members=team.map(m=>{const sm=C.statMult(m,sh,m._o||{});return {m,sm,cm:(m._o&&m._o.cm)||1}});
  const runs=plan(b,start,n,seed);const lq=LQ();const K=team.length;
  const ents=members.map(x=>costArr(b,x.m,x.sm,x.cm,start,seed,runs));
  // A first visit uses an unrounded cost, whereas the legacy per-run cache
  // subsequently reads Float32. Cache only a fully warmed simulation and
  // include entry generations so eviction can never reuse an obsolete result.
  // Member order is significant for equal-cost tie breaking.
  const dk=JSON.stringify([b,start,n,seed,C.compat,ents.map(e=>e.id)]);
  if(depthMemo.has(dk)){const v=depthMemo.get(dk);depthMemo.delete(dk);depthMemo.set(dk,v);C.ugStats.hits++;return v}
  C.ugStats.simulations++;let stable=true;
  const hp=new Float64Array(K),c=new Float64Array(K),arrays=new Array(K);let tot=0;
  for(let r=0;r<runs.length;r++){const run=runs[r];hp.fill(1);let cleared=0,fi=0;
    // Every member faces the first encounter; resolve these once per run.
    // Float32 storage and first-use unrounded values preserve tie breaking.
    for(let i=0;i<K;i++){const e=ents[i];arrays[i]=e.runs[r]||(e.runs[r]=new Float32Array(run.nfi).fill(NaN))}
    for(let q=0;q<run.length;q++){const nfq=run.nf[q],gq=run.gc[q],camp=gq&2;let ok=true;const nl=nfq+(gq&1?2:0);
      for(let li=0;li<nl;li++){if(li===nfq){hp.fill(1);continue}
        const o=run.fo[fi],lk=run.lk[fi];
        for(let i=0;i<K;i++){const e=ents[i],arr=arrays[i];
          let v=arr[fi];if(v!==v){let row=e.values.get(lk);if(!row){row=new Float64Array(nO).fill(NaN);e.values.set(lk,row)}v=row[o];if(v!==v){v=costX(e.g,nO,o,e.lsm-lk,lq)*e.cm;row[o]=v}arr[fi]=v;stable=false}c[i]=v}
        fi++;let left=1;
        while(true){let best=-1;for(let i=0;i<K;i++)if(hp[i]>0&&(best<0||c[i]<c[best]))best=i;if(best<0)break;const need=c[best]*left;
          if(hp[best]>need){hp[best]-=need;left=0;break}left-=hp[best]/c[best];hp[best]=0}
        if(left>0){ok=false;break}}
      if(!ok)break;cleared++;if(camp)hp.fill(1)}
    tot+=start+cleared-1}
  const result=tot/runs.length;if(stable)depthMemo.set(dk,result);while(depthMemo.size>30000)depthMemo.delete(depthMemo.keys().next().value);return result};
C.late=()=>false;
C.ugPool=(b,mons,sh,top=18)=>{const B=D.ug.biomes[b],nO=B.wild.length+B.guards.length;const byS={};
  for(const m of mons){const g=grid(b,m.i);if(!g)continue;const q=C.statMult(m,sh,m._o||{})/1.75;let s=0;for(let o=0;o<nO;o++)s+=costAt(g,nO,o,q);m._u=s/nO;(byS[m.i]||=[]).push(m)}
  const pool=[];for(const arr of Object.values(byS)){arr.sort((a,b)=>a._u-b._u);pool.push(...arr.slice(0,2))}
  return pool.sort((a,b)=>a._u-b._u).slice(0,top)};
C.LV_CAP=100;// 各处队伍等级上限都是 100（源码 RAID.LEVEL、MAX_LEVEL），上限只会把等级往下调
C.ugBest=(b,mons,sh,start=1)=>{const pool=C.ugPool(b,mons,sh);if(pool.length<3)return null;const R=C.BOSSRULE.ug;
  const tried=new Map();const sc=t=>{const k=t.map(m=>m.u).sort().join();if(!tried.has(k))tried.set(k,C.ugDepth(b,t,sh,start,120));return tried.get(k)};
  let team=[];for(const p of pool){if(team.length<3&&C.canAdd(team,p,R))team.push(p)}if(team.length<3)return null;let best=sc(team),imp=true;
  let gd=0;while(imp&&gd++<12&&!C.late()){imp=false;for(let s=0;s<3;s++)for(const p of pool){if(C.late())break;if(team.some(m=>m.u===p.u))continue;const t=team.slice();t[s]=p;if(!C.teamLegal(t,R))continue;const v=sc(t);if(v>best+1e-9){team=t;best=v;imp=true}}}
  const fin=C.ugDepth(b,team,sh,start,400,11);return {team,floor:fin,pool}};
// ---- 首领 ----
C.bossIdx=id=>bossIndex.get(+id)??-1;
C.bossTeam=(bid,mons,sh,size=6,exclude=[],rule={})=>{const bi=C.bossIdx(bid);if(bi<0)return null;const sp=D.species.sp,base=id=>(sp[id]&&sp[id].b)||id;const bb=base(+bid);const ex=new Set([+bid,...exclude]);
  if(!rule._allLv&&mons.some(m=>(m.l||0)>=C.LV_CAP)){const full=C.bossTeam(bid,mons.filter(m=>(m.l||0)>=C.LV_CAP),sh,size,exclude,{...rule,_allLv:1});if(full&&full.team.length>=Math.min(size,mons.length))return full}
  const c=[];for(const m of mons){if(ex.has(m.i)||base(m.i)===bb)continue;if(rule.legNoShiny&&m.s&&sp[m.i]&&sp[m.i].L)continue;const r=D.boss.cand[m.i];if(!r)continue;const s=C.statMult(m,sh);const [o,d]=r[bi];c.push({m,off:o*s,def:d*s*s})}
  // 一只一只加：使「打掉的血」最多（活着的回合 = 防御指数，打完要 1/总输出 回合）
  const val=t=>{const tot=t.reduce((a,x)=>a+x.off,0);if(!tot)return 0;const T=1/tot;return t.reduce((a,x)=>a+x.off*Math.min(1,x.def/T),0)};
  // Same-species candidates have identical legality; a candidate no stronger
  // on either axis can never improve a one-team search. Keep incomparable
  // attack/survival trade-offs and deterministic first occurrences for ties.
  const speciesGroups=new Map();for(const x of c){const key=x.m.i+'|'+(rule.elite?0:!!x.m.s);let group=speciesGroups.get(key);if(!group)speciesGroups.set(key,group=[]);group.push(x)}
  const cand=[];for(const group of speciesGroups.values()){group.sort((a,b)=>b.off-a.off||b.def-a.def);let maxDef=-Infinity;for(const x of group)if(x.def>maxDef){cand.push(x);maxDef=x.def}}
  cand.sort((a,b)=>b.off*Math.min(1,b.def)-a.off*Math.min(1,a.def));const team=[],used=new Set();
  while(team.length<size&&team.length<cand.length){let best=null,bv=-1;for(const x of cand){if(used.has(x.m.u))continue;if(!C.canAdd(team,x.m,rule))continue;const v=val([...team,x]);if(v>bv){bv=v;best=x}}if(!best)break;team.push(best);used.add(best.m.u)}
  const tot=team.reduce((a,x)=>a+x.off,0);return {team:team.sort((a,b)=>b.off-a.off),rounds:tot?1/tot:Infinity,cover:val(team)}};
// ---- 组队规则（游戏源码 variants/live.js，单行压缩文件，括号里是字符位置）----
// 队伍 6 只 TEAM_SIZE(736692)；同一队里同一物种只能 1 只、超级进化最多 1 只（eventTeam：To="mega"、"sp:"+id，约 1107771）；
// 代欧奇希斯三种形态算同一只（FORMS.single）；莱希拉姆不能和焰白酋雷姆同队、捷克罗姆不能和暗黑酋雷姆同队（TEAM_APART，741385）；
// 精英联盟/传说区域「Élite」每队最多 1 只传说或幻兽（CONFIG.ELITE.LEGENDS=1，748515；oneLegend 约 1108100；isLegend=legendary||mythical，1090798）；
// 传说超级团体战：一只传说、一只超级进化（文案 2792061）。
C.RULES={TEAM:6,ELITE_LEGENDS:1,APART:[[643,[64602]],[644,[64601]]],SINGLE:{38601:386,38602:386,38603:386}};
const spx=id=>(D.species&&D.species.sp[id])||{};
C.isLegend=id=>!!spx(id).L;C.isMega=id=>!!spx(id).m;
// 0.4.1.6：按游戏源码补全：FORMS.single 的整组形态（含本体）算同一只；超级进化只认真正的超级进化形态（不再把南瓜精尺寸形态当超级进化）
const SINGLE_BASES=new Set([386,479,487,492,493,641,642,645,646,648,649,720]);
const MEGA_FORMS=new Set([70031,70061,70062,70091,70151,70181,70651,70801,70941,71151,71271,71301,71421,71501,71502,71811,72081,72121,72141,72291,72481,72541,72571,72601,72821,73021,73031,73061,73081,73101,73191,73231,73341,73541,73591,73621,73731,73761,73801,73811,73821,73831,73841,74281,74451,74481,74601,74751,75311,77191]);
C.singleOf=id=>{const b=id>=1000?Math.floor(id/100):id;return SINGLE_BASES.has(b)?b:0};
C.isMegaForm=id=>MEGA_FORMS.has(id);
// Game ko distinguishes normal/shiny for ordinary teams; elite Po uses Zs
// (species regardless of shiny). FORMS.single and mega remain shared in both.
C.teamKey=(id,shiny=false,rule={})=>C.isMegaForm(id)?'mega':(C.singleOf(id)?'single:'+C.singleOf(id):(rule.elite?'sp:':shiny?'shiny:':'mon:')+id);
C.apart=(a,b)=>C.RULES.APART.some(([x,ys])=>(a===x&&ys.includes(b))||(b===x&&ys.includes(a)));
// 能不能再加一只：rule.maxLeg（传说数上限）、rule.maxMega（默认 1）、rule.legNoShiny
C.canAdd=(team,m,rule={})=>{const ids=team.map(x=>(x.m||x).i);const id=m.i;
  if(rule.legNoShiny&&m.s&&C.isLegend(id))return false;
  const k=C.teamKey(id,m.s,rule);if(k!=='mega'&&team.some(x=>{const y=x.m||x;return C.teamKey(y.i,y.s,rule)===k}))return false;
  if(k==='mega'&&ids.filter(C.isMegaForm).length>=(rule.maxMega??1))return false;
  if(rule.maxLeg!=null&&C.isLegend(id)&&ids.filter(C.isLegend).length>=rule.maxLeg)return false;
  if(ids.some(o=>C.apart(o,id)))return false;return true};
C.teamLegal=(team,rule={})=>{const acc=[];for(const x of team){const m=x.m||x;if(!C.canAdd(acc,m,rule))return false;acc.push(m)}return true};
// 传说超级团体战：源码里队伍选择器传 elite 档位（1~5，捕捉档按 5），所以走 eliteTeam，每队最多 1 只传说，不限制异色（源码里没有传说不能异色的规则）。
// 传说首领（传说区域的捕捉战，不是精英）游戏不限传说数量：plannedTeam 只在 zone.elite / league 时才过 eliteTeam（oneLegend）。精英和传说超级团体战每队最多 1 只传说。
C.BOSSRULE={legend:{maxMega:1},elite:{maxLeg:1,maxMega:1,elite:1},mega:{maxLeg:1,maxMega:1,elite:1},plain:{maxMega:1},league:{maxLeg:1,maxMega:1,elite:1},ug:{maxMega:1}};
// ---- 口味糖：第 H 个公式（游戏 TASTES.mult：CAP .2，LIN .4，MAX 25，嫌弃 −20%）----
C.tasteGain=n=>{const o=Math.min(Math.max(+n||0,0),25)/25;return 0.2*((1-0.4)*(1-(1-o)**2)+0.4*o)};
// 口味糖「再喂几颗」：照游戏 TASTES.feed 一颗一颗模拟（喂别的口味会把这一项往下拉，点数可以是小数；糖只能整颗喂），
// 从他现在的口味状态开始，喂到推荐口味到 25 点或不再涨为止，返回整颗数
const TG={MAX:25,CAP:.2,LIN:.4,RAISED:2};
const tEff=E=>{const o=Math.min(Math.max(+E||0,0),TG.MAX)/TG.MAX;return TG.CAP*((1-.4)*(1-(1-o)**2)+.4*o)};
const tInv=E=>{let o=0,q=TG.MAX;for(let k=0;k<50;k++){const K=(o+q)/2;tEff(K)<E?o=K:q=K}return (o+q)/2};
const tUps=E=>['atk','def','spa','spd','spe'].filter(o=>E?.up?.[o]>0).sort((o,q)=>E.up[q]-E.up[o]);
function tFeed(E,o){const r=['atk','def','spa','spd','spe'];if(!E?.h)return {no:'none'};if(!r.includes(o))return {no:'bad'};if(o===E.h)return {no:'hate'};
  let Qe={...E.up},Se={...E.sw};const ve=tUps(E);
  if(!(Qe[o]>0)&&ve.length>=TG.RAISED){const K=ve[ve.length-1];Qe[K]=0;delete Se[K]}
  const fa=r.filter(Q=>Q!==o&&Qe[Q]>0).sort((Q,We)=>Qe[We]-Qe[Q])[0];
  if(fa){const Q=Se[fa]||{e0:tEff(Qe[fa]),n:Math.max(1,Math.ceil(Qe[fa]-1e-9)),i:0},We=Q.i+1;
    if(We>=Q.n){Qe[fa]=0;delete Se[fa]}else{Se[fa]={...Q,i:We};Qe[fa]=tInv(Q.e0*(1-We/Q.n)**2)}
    const C0=TG.CAP-r.filter(I=>I!==o).reduce((I,se)=>I+tEff(Qe[se]||0),0);Qe[o]=Math.min(TG.MAX,(Qe[o]||0)+1,tInv(Math.max(0,C0)))}
  else{if((Qe[o]||0)>=TG.MAX-1e-9)return {no:'max'};Qe[o]=Math.min(TG.MAX,(Qe[o]||0)+1)}
  delete Se[o];for(const Q of r)Qe[Q]>1e-9?Qe[Q]=Math.round(Qe[Q]*1e6)/1e6:delete Qe[Q];
  return {t:{h:E.h,up:Qe,sw:Se,n:(E.n||0)+1}}}
const TFZ={atk:'辣',def:'酸',spa:'涩',spd:'苦',spe:'甜'},TSZ={atk:'物攻',def:'防御',spa:'特攻',spd:'特防',spe:'速度'};
const pt1=x=>{const v=Math.round(x*10)/10;return Number.isInteger(v)?String(v):v.toFixed(1)};
// 「捷克罗姆 辣味现在 20 点（满 25 点），再喂 5 颗辣糖」——颗数是照游戏喂糖规则一颗颗模拟出来的整颗数
function tasteTxt(m,t){const nmx=(D.species.sp[m.i]&&D.species.sp[m.i].n)||'这只';const r=C.tasteCandies(m,t.stat);const fz=TFZ[t.stat]||'';
  if(!r)return `给 ${nmx} 喂${fz}味的口味糖`;
  return `${nmx} ${fz}味现在 ${pt1(r.cur)} 点（满 25 点），再喂 ${r.n} 颗${fz}糖`}
C.tasteTxt=tasteTxt;
C.tasteCandies=(m,stat)=>{let t=m.taste?{...m.taste,up:{...(m.taste.up||{})},sw:{...(m.taste.sw||{})}}:{h:'__none__',up:{},sw:{}};if(!stat)return null;
  const cur=+(t.up[stat]||0);let n=0,guard=0;
  while(guard++<80){const r=tFeed(t,stat);if(r.no)break;const nx=+(r.t.up[stat]||0);if(nx<=+(t.up[stat]||0)+1e-9)break;t=r.t;n++;if(nx>=TG.MAX-1e-6)break}
  return {n,cur,end:+(t.up[stat]||0)}};
C.tasteOf=m=>{const g=D.taste&&D.taste.by&&D.taste.by[m.i];if(!g)return null;const up=(m.taste&&m.taste.up)||{};if(m.taste&&m.taste.h===g.up)return null;
  const cur=C.tasteGain(up[g.up]||0);return {stat:g.up,cur,full:C.tasteGain(25),ratio:(1+C.tasteGain(25))/(1+cur),left:Math.max(0,25-(+up[g.up]||0))}};
// ---- 首领胜率：Scorer 首领模型（每回合打掉首领血量的比例 off、被集火时能撑几回合 def）+ 随机波动，共用同一批随机数，方便前后对比 ----
// 每个成员存活回合数 = def×exp(0.3·z)（暴击、爆发、状态的波动）；每回合出手的总伤害 = Σ存活成员 off × 伤害波动；最多 200 回合（CONFIG.MAX_ROUNDS）。
const SIMN=10000,SIMR=200;let RL=null,ZZ=null;
let PR=null,ZE=null;
function simTables(){if(PR)return;const r=rng(20261210);const RLs=new Float32Array(SIMN*SIMR);ZZ=new Float32Array(SIMN*12);
  for(let i=0;i<RLs.length;i++){const u=0.85+0.15*r();const crit=r()<1/16?1.5:1;RLs[i]=u*crit/(0.925*(1+0.5/16))}
  for(let i=0;i<ZZ.length;i++){let z=0;for(let k=0;k<6;k++)z+=r();ZZ[i]=(z-3)*1.4142}
  // 与存档无关的随机数表一次算好：PR[run][r] = 前 r 回合「每回合打掉首领血量的倍率」累计；ZE = exp(0.3·z)
  const W=SIMR+1;PR=new Float64Array(SIMN*W);ZE=new Float64Array(SIMN*12);
  for(let run=0;run<SIMN;run++){let s=0;PR[run*W]=0;for(let j=0;j<SIMR;j++){s+=RLs[run*SIMR+j];PR[run*W+j+1]=s}}
  for(let i=0;i<ZE.length;i++)ZE[i]=Math.exp(0.3*ZZ[i]);RL=RLs}
// 每个成员能撑 L=min(200,⌊def·e^{0.3z}⌋) 回合，撑着的每回合打 off×倍率；首领总共挨的血 = Σ off·PR[L]。≥1 就赢，打掉的血 = min(1, 总和)。
// 和原来「逐回合扣血」的写法结果一样，只是不用一回合一回合循环（约快 50 倍）。
// Runs are deterministic for a given ordered unit signature and trial count. Cache
// exact results, rather than replacing seeded outcomes with an expected value.
const bossSimMemo=new Map(),BOSS_MEMO_MAX=512;
C.bossSim=(units,n=SIMN)=>{if(C.tick)C.tick();const key=n+'|'+units.map(u=>u.off+','+u.def).join(';');
  const cached=bossSimMemo.get(key);if(cached){bossSimMemo.delete(key);bossSimMemo.set(key,cached);return {...cached}}
  simTables();const k=units.length,W=SIMR+1;let win=0,dealt=0;
  const off=new Float64Array(k),df=new Float64Array(k);let nonnegative=true;for(let i=0;i<k;i++){off[i]=units[i].off;df[i]=units[i].def;if(!(off[i]>=0&&Number.isFinite(off[i])&&Number.isFinite(df[i])))nonnegative=false}
  for(let run=0;run<n;run++){let D=0;const zb=run*12,pb=run*W;
    for(let i=0;i<k;i++){let L=Math.floor(df[i]*ZE[zb+i]);if(L<=0)continue;if(L>SIMR)L=SIMR;D+=off[i]*PR[pb+L];if(nonnegative&&D>=1)break}
    if(D>=1){win++;dealt+=1}else dealt+=D}
  const result={win:win/n,dealt:dealt/n};bossSimMemo.set(key,result);if(bossSimMemo.size>BOSS_MEMO_MAX)bossSimMemo.delete(bossSimMemo.keys().next().value);return {...result}};
// 传说精英档：游戏源码 LegendZones.eliteKnobs(id,…,tier,chroma)：首领血量 = 6 × at[id][tier-1][0] ×（捕捉 ✨ 那场再乘 $a[id][0]）× ELITE.HP[tier]，
// 攻击 = 1 × at[id][tier-1][1] ×（$a[id][1]）× ELITE.POWER[tier]；现在 ELITE.HP / POWER 每档都是 1（2026-12-07 改版后）。
// 本规划器的首领模型按第 1 档校准，所以第 N 档按「血量倍率 ÷ 第 1 档」把每回合打掉的比例变小、按「攻击倍率 ÷ 第 1 档」把能撑的回合变少。
// 0.4.16：传说区域真实难度（游戏源码，表由真实游戏 LegendZones.knobs / eliteKnobs 导出）：
// 普通捕捉战：血量 = knobs.hp × 光环 A，攻击 = knobs.power × A²；A = rankAura(队伍) = 队伍平均（异色算 1，否则 max(1, Lv/100 × 1.15^阶)）（LEGEND_ZONE.AURA=1）。
// 精英 N 档（抓到以后才开）：血量 = 6 × at[id][N-1][0]（异色精英再乘 $a）、攻击 = 1 × at[id][N-1][1]，没有光环。
// 光环：真实引擎对照（0.4.16）显示 boss.json 普通捕捉战本来就偏保守（同一队规划器 78.5%、引擎 60/60 全胜），再乘光环会更离谱（0%），所以普通战暂不乘光环（aura:0），只留 C.auraOf 供显示。
// boss.json 的数值按普通捕捉战、光环 1 算，所以这里按「真实值 ÷ 普通值」缩放。0.4.15 以前完全没算光环，精英也没缩放（D.boss.tier 不存在）。
const LZT={"144":{"z":144,"n":[9.11,0.343],"e":[[6,1.4],[6,1.4],[6,1.4],[6,1.4],[6,1.4]],"c":[4.98,1.4]},"145":{"z":145,"n":[6.32,0.35],"e":[[5.4,1.05],[5.4,1.05],[5.4,1.05],[5.4,1.05],[5.4,1.05]],"c":[4.86,1.1025]},"146":{"z":146,"n":[11.84,0.268],"e":[[6,1.01],[6,1.01],[6,1.01],[6,1.01],[6,1.01]],"c":[4.8,1.01]},"150":{"z":150,"n":[5.29,0.324],"e":[[6,0.6],[6,0.6],[6,0.6],[6,0.6],[6,0.6]],"c":[5.1,0.6]},"151":{"z":151,"n":[4.59,0.509],"e":[[6,1],[6,1],[6,1],[6,1],[6,1]],"c":[5.1,1]},"249":{"z":249,"n":[4.33,0.494],"e":[[3.78,1],[3.78,1],[3.78,1],[3.78,1],[3.78,1]],"c":[3.024,1]},"250":{"z":250,"n":[10.89,0.409],"e":[[6.12,1.43],[6.12,1.43],[6.12,1.43],[6.12,1.43],[6.12,1.43]],"c":[4.896,1.43]},"251":{"z":251,"n":[6.76,0.52],"e":[[6,1.5],[6,1.5],[6,1.5],[6,1.5],[6,1.5]],"c":[4.8,1.5]},"377":{"z":377,"n":[5.07,0.784],"e":[[6.78,1.05],[6.66,1.05],[6.6,1.05],[6.6,1.05],[5.64,1.17]],"c":[5.64,0.9594]},"378":{"z":378,"n":[7.79,0.53],"e":[[7.14,1.1],[7.02,1.1],[7.08,1.1],[7.08,1.1],[7.02,1.1]],"c":[7.02,0.902]},"379":{"z":379,"n":[5.59,0.7],"e":[[8.76,1.19],[8.7,1.19],[8.58,1.19],[8.46,1.2],[7.5,1.29]],"c":[6.675,1.1481]},"382":{"z":382,"n":[5.7,0.38],"e":[[4.98,0.78],[4.92,0.77],[4.8,0.78],[4.62,0.77],[4.62,0.75]],"c":[3.696,0.75]},"383":{"z":383,"n":[6.81,0.4],"e":[[3.12,1],[3.12,1],[3.12,1],[3.12,1],[3.12,1]],"c":[3.12,0.93]},"384":{"z":384,"n":[8.44,0.288],"e":[[5.16,0.95],[5.1,0.94],[4.92,0.97],[4.98,0.92],[4.8,0.93]],"c":[3.984,0.93]},"385":{"z":385,"n":[6.86,0.49],"e":[[6.84,1.12],[6.78,1.11],[6.78,1.11],[6.72,1.1],[6.72,1.1]],"c":[5.376,1.067]},"386":{"z":386,"n":[14.43,0.549],"e":[[12,1.03],[12,1.03],[12,1.03],[12,1.03],[12,1.03]],"c":[11.64,0.8755]},"480":{"z":480,"n":[4.54,1.094],"e":[[5.94,2],[5.94,2],[5.94,2],[5.94,2],[5.94,2]],"c":[3.564,2.6]},"482":{"z":482,"n":[8.36,0.555],"e":[[6.96,1.41],[6.96,1.41],[6.96,1.41],[6.96,1.41],[6.96,1.41]],"c":[5.7768,1.41]},"483":{"z":483,"n":[4.92,0.239],"e":[[3.48,0.5],[3.48,0.5],[3.48,0.5],[3.48,0.5],[3.48,0.5]],"c":[2.7144,0.5]},"484":{"z":484,"n":[4.72,0.218],"e":[[3.72,0.55],[3.72,0.55],[3.72,0.55],[3.72,0.55],[3.72,0.55]],"c":[2.418,0.66]},"485":{"z":485,"n":[6.93,0.517],"e":[[6.24,1.04],[6.24,1.04],[6.24,1.02],[6.24,1.02],[6.18,1]],"c":[5.9328,0.8]},"486":{"z":486,"n":[6.81,0.262],"e":[[2.16,1.06],[2.16,1.06],[2.16,1.06],[2.16,1.06],[2.16,1.06]],"c":[1.9224,0.9434]},"487":{"z":487,"n":[3.03,0.52],"e":[[1.38,1.46],[1.38,1.46],[1.38,1.46],[1.38,1.46],[1.38,1.46]],"c":[1.2696,1.314]},"488":{"z":488,"n":[4.41,0.69],"e":[[5.64,1.35],[5.7,1.35],[5.7,1.35],[5.58,1.35],[4.86,1.5]],"c":[3.888,1.485]},"491":{"z":491,"n":[8.68,0.77],"e":[[6,1.54],[6,1.53],[6,1.51],[6,1.5],[6,1.59]],"c":[4.98,1.59]},"492":{"z":492,"n":[6.35,1.483],"e":[[5.94,2.47],[5.88,2.46],[5.88,2.45],[5.82,2.44],[5.82,2.43]],"c":[4.947,2.43]},"494":{"z":494,"n":[4.5,0.71],"e":[[4.74,0.99],[4.8,0.99],[4.74,0.98],[4.68,0.98],[4.68,0.97]],"c":[3.744,0.97]},"638":{"z":638,"n":[6.72,0.51],"e":[[6,1.7],[6,1.71],[6,1.7],[5.94,1.68],[5.88,1.67]],"c":[4.2336,1.837]},"639":{"z":639,"n":[8.19,0.43],"e":[[6,1],[5.94,0.99],[5.94,0.99],[5.88,0.98],[5.82,0.97]],"c":[6.693,0.679]},"640":{"z":640,"n":[12.81,0.81],"e":[[10.2,1.74],[10.14,1.73],[10.14,1.73],[10.08,1.72],[10.02,1.7]],"c":[8.9178,1.513]},"643":{"z":643,"n":[5.89,0.245],"e":[[3.72,0.62],[3.6,0.6],[3.54,0.59],[3.54,0.59],[3.48,0.58]],"c":[3.132,0.551]},"644":{"z":644,"n":[5.18,0.282],"e":[[4.8,0.7],[4.74,0.69],[4.74,0.69],[4.68,0.68],[4.14,0.76]],"c":[3.6432,0.684]},"645":{"z":645,"n":[9.87,0.35],"e":[[6.18,1.27],[6.18,1.28],[6.18,1.23],[6.18,1.2],[6.18,1.17]],"c":[4.6968,1.2285]},"646":{"z":646,"n":[4.95,0.44],"e":[[3.6,0.94],[3.6,0.93],[3.6,0.93],[3.54,0.93],[3.54,0.93]],"c":[3.1152,0.8184]},"647":{"z":647,"n":[6.78,0.69],"e":[[6.24,1.32],[6.18,1.3],[6.06,1.28],[6.12,1.28],[5.94,1.26]],"c":[4.158,1.386]},"648":{"z":648,"n":[5.15,0.47],"e":[[4.86,1.33],[4.86,1.33],[4.86,1.33],[4.86,1.33],[4.86,1.33]],"c":[4.131,1.33]},"649":{"z":649,"n":[16.59,0.45],"e":[[6.42,2.16],[6.42,2.16],[6.42,2.16],[6.42,2.16],[6.42,2.16]],"c":[5.136,2.16]},"716":{"z":716,"n":[6.05,0.63],"e":[[6,0.97],[6,0.97],[6,0.97],[6,0.97],[6,0.97]],"c":[6,0.97]},"717":{"z":717,"n":[6.01,0.505],"e":[[6,0.76],[6,0.76],[6,0.76],[6,0.76],[6,0.76]],"c":[6,0.76]},"718":{"z":718,"n":[10.31,0.582],"e":[[6,1.64],[6,1.64],[6,1.64],[6,1.64],[6,1.64]],"c":[6,1.64]},"719":{"z":719,"n":[10.55,0.866],"e":[[6,2.18],[6,2.18],[6,2.18],[6,2.18],[6,2.18]],"c":[6,2.18]},"720":{"z":720,"n":[20.84,1.259],"e":[[11.34,1.69],[11.34,1.69],[11.34,1.69],[11.34,1.69],[11.34,1.69]],"c":[11.34,1.69]},"721":{"z":721,"n":[6.72,0.332],"e":[[6,0.95],[6,0.95],[6,0.95],[6,0.95],[6,0.95]],"c":[6,0.95]},"38602":{"z":386,"n":[4.96,1.048],"e":[[3.54,2.4],[3.54,2.4],[3.54,2.4],[3.54,2.4],[3.54,2.4]],"c":[3.54,2.04]},"38603":{"z":386,"n":[6.16,1.152],"e":[[6.78,1.51],[6.78,1.51],[6.78,1.51],[6.78,1.51],[6.78,1.51]],"c":[6.102,1.51]},"48701":{"z":48701,"n":[4.06,0.38],"e":[[1.86,1.06],[1.86,1.06],[1.86,1.06],[1.86,1.06],[1.86,1.06]],"c":[1.488,1.113]},"49201":{"z":49201,"n":[9.11,0.826],"e":[[6,2.03],[6,2.07],[6,2],[6,2],[6,1.96]],"c":[4.8,2.058]},"64101":{"z":64101,"n":[7.7,0.59],"e":[[6.12,1.2],[6.12,1.18],[6.12,1.17],[6.12,1.17],[6.12,1.15]],"c":[5.3856,1.0235]},"64201":{"z":64201,"n":[9.22,0.36],"e":[[6.12,1],[6.12,1],[6.12,1],[6.12,1],[6.12,1]],"c":[4.896,1]},"64501":{"z":64501,"n":[10.73,0.269],"e":[[5.94,1.25],[5.94,1.16],[5.94,1.17],[5.94,1.13],[5.94,1.09]],"c":[6.6528,0.7848]},"64601":{"z":64601,"n":[4.39,0.4],"e":[[3.6,0.72],[3.6,0.72],[3.6,0.72],[3.6,0.72],[3.6,0.72]],"c":[3.204,0.6408]},"64602":{"z":64602,"n":[6.12,0.218],"e":[[3,0.68],[3,0.66],[3,0.67],[3,0.64],[3,0.64]],"c":[2.7,0.576]},"64801":{"z":64801,"n":[6.69,0.69],"e":[[6,1.36],[6,1.35],[6,1.35],[6,1.33],[5.28,1.46]],"c":[4.3296,1.46]},"64901":{"z":64901,"n":[17.58,0.213],"e":[[6,1],[6,1],[6,1],[6,1],[6,1]],"c":[6,1],"ne":1},"64902":{"z":64902,"n":[16.41,0.46],"e":[[6,1],[6,1],[6,1],[6,1],[6,1]],"c":[6,1],"ne":1},"64903":{"z":64903,"n":[16.15,0.46],"e":[[6,1],[6,1],[6,1],[6,1],[6,1]],"c":[6,1],"ne":1},"64904":{"z":64904,"n":[16.72,0.43],"e":[[6,1],[6,1],[6,1],[6,1],[6,1]],"c":[6,1],"ne":1},"72001":{"z":72001,"n":[18.41,0.256],"e":[[6,1],[6,1],[6,1],[6,1],[6,1]],"c":[6,1]}};
let TSC=null,ZMODE=null;
function zoneMode(){if(ZMODE)return ZMODE;ZMODE=new Map();for(const id of Object.keys(LZT)){const bi=C.bossIdx(+id);if(bi>=0)ZMODE.set(bi,{hs:1,ps:1,aura:0})}return ZMODE}
C.setTiers=snap=>{TSC=null;ZMODE=null;const zm=zoneMode();if(!snap)return;const E=snap.elite||{};const caught=new Set((snap.dexCaught||[]).map(Number));
  for(const [id,v] of Object.entries(LZT)){const bi=C.bossIdx(+id);if(bi<0||v.wb||v.ne||!caught.has(+v.z))continue;const e=E[v.z]||E[String(v.z)]||{};const best=+((e.r&&e.r.t!=null)?e.r.t:e.t)||0;const tier=Math.min(5,best+1);const chroma=best>=5;const k=chroma?v.c:v.e[tier-1];
    zm.set(bi,{hs:k[0]/v.n[0],ps:k[1]/v.n[1],aura:0,tier,chroma})}};
C.tierKey=()=>JSON.stringify([...zoneMode()].filter(x=>!x[1].aura).map(x=>[x[0],x[1].tier,x[1].chroma]));
C.tierScaleOf=bid=>{const x=zoneMode().get(C.bossIdx(+bid));return x?[x.hs,x.ps,x.aura,x.tier||0,x.chroma?1:0]:null};
C.zoneInfo=bid=>{const x=zoneMode().get(C.bossIdx(+bid));return x?{...x}:null};
C.auraOf=team=>{if(!team||!team.length)return 1;let s=0;for(const m of team){s+=m.s?1:Math.max(1,Math.min(m.l||1,100)/100*Math.pow(1.15,+m.r||0))}return s/team.length};
const unitOf=(m,bi,sh,o)=>{const r=D.boss.cand[m.i];if(!r)return null;const s=C.statMult(m,sh,o||m._o||{});const [of,df]=r[bi];const tm=((o||m._o||{}).taste)||1;return {off:of*s*tm,def:df*s*s}};
const unitsOf=(team,bi,sh)=>{const x=zoneMode().get(bi);const A=x&&x.aura?C.auraOf(team):1;const hs=(x?x.hs:1)*A,ps=(x?x.ps:1)*A*A;const out=[];for(const m of team){const u=unitOf(m,bi,sh);if(u)out.push(hs===1&&ps===1?u:{off:u.off/hs,def:u.def/ps})}return out};
C.unitsOf=unitsOf;
C.bossWin=(bid,team,sh,n)=>{const bi=C.bossIdx(bid);const u=unitsOf(team,bi,sh);return C.bossSim(u,n)};
// 选队（贪心）+ 用胜率再换人爬山；只用他拥有的；返回队伍和胜率
C.bossPlan=(bid,mons,sh,size=6,rule={})=>{const bi=C.bossIdx(bid);if(bi<0)return null;
  const g=C.bossTeam(bid,mons,sh,size,[],rule);if(!g||!g.team.length)return null;
  let team=g.team.map(x=>x.m||x);const team0=team.slice();let best=C.bossSim(unitsOf(team,bi,sh),400);
  const sp=D.species.sp,base=id=>(sp[id]&&sp[id].b)||id,bb=base(+bid);
  const fullOnly=mons.filter(m=>(m.l||0)>=C.LV_CAP).length>=size&&team.every(m=>(m.l||0)>=C.LV_CAP);
  const cand=(fullOnly?mons.filter(m=>(m.l||0)>=C.LV_CAP):mons).filter(m=>m.i!==+bid&&base(m.i)!==bb&&D.boss.cand[m.i]).map(m=>({m,v:(()=>{const u=unitsOf([m],bi,sh)[0];return u?u.off*Math.min(1,u.def):0})()})).sort((a,b)=>b.v-a.v).slice(0,24).map(x=>x.m);
  let imp=best.win<1,guard=0;while(imp&&guard++<4&&!C.late()){imp=false;for(let s=0;s<team.length&&!C.late()&&best.win<1;s++)for(const c of cand){if(C.late()||best.win>=1)break;if(team.some(t=>t.u===c.u))continue;const t2=team.slice();t2[s]=c;const rest=t2.filter((_,j)=>j!==s);if(!C.canAdd(rest,c,rule)||!C.teamLegal(t2,rule))continue;
    const r=C.bossSim(unitsOf(t2,bi,sh),400);if(r.win>best.win+1e-9||(r.win===best.win&&r.dealt>best.dealt+0.005)){team=t2;best=r;imp=true}}}
  let fin=C.bossSim(unitsOf(team,bi,sh),SIMN);
  // 爬山用的模拟次数少，最后用满次数和起点队伍比一下，不让它越爬越差
  if(team.some((m,i)=>m!==team0[i])){const f0=C.bossSim(unitsOf(team0,bi,sh),SIMN);if(f0.win>fin.win+1e-9||(f0.win===fin.win&&f0.dealt>fin.dealt)){team=team0;fin=f0}}
  return {team,win:fin.win,dealt:fin.dealt,cand}};
// 想更稳先升谁：每一项都重新模拟，只列胜率（没胜率就看打掉的血）真的变高的
C.bossUpgrades=(bid,plan,all,sh,rule={})=>{const bi=C.bossIdx(bid);const team=plan.team;const base=plan.win,baseD=plan.dealt;const out=[];
  const sim=t=>C.bossSim(unitsOf(t,bi,sh),400);
  const push=(kind,m,txt,r,extra)=>{const dw=r.win-base,dd=r.dealt-baseD;if(dw>0.005||(base<0.02&&r.win<0.02&&dd>0.02))out.push({kind,u:m.u,i:m.i,txt,w0:base,w1:r.win,d0:baseD,d1:r.dealt,gain:dw>0.005?dw:dd*0.01,...extra})};
  team.forEach((m,i)=>{const rep=(x)=>team.map((y,j)=>j===i?x:y);
    if(m.r<5&&m.l>=100)push('rank',m,`升到 ${m.r+1} 阶（升完回到 5 级，要再练回 100 级）`,sim(rep({...m,_o:{rank:m.r+1,level:100}})),{need:m.r+1});
    if(m.l<100)push('level',m,'练到 100 级',sim(rep({...m,_o:{level:100}})));
    const t=C.tasteOf(m);if(t&&t.ratio>1.002&&t.left>0){const u=unitsOf(team,bi,sh);u[i]={...u[i],off:u[i].off*((t.stat==='atk'||t.stat==='spa')?t.ratio:1)};if(t.stat==='atk'||t.stat==='spa'){const r=C.bossSim(u,400);push('taste',m,tasteTxt(m,t),r)}}
    if(!m.s){const sm=all.find(x=>x.i===m.i&&x.s&&x.u!==m.u);if(sm)push('shiny',sm,'换成你已有的异色',sim(rep(sm)));
      else{const r=sim(rep({...m,s:1}));push('shinyWish',m,'要是有一只同样等级阶数的异色',r,{hypo:1})}}
    for(const c of plan.cand){if(team.some(t=>t.u===c.u))continue;const t2=rep(c);if(!C.teamLegal(t2,rule))continue;push('swap',c,'换进来',sim(t2),{out:m.i})}});
  out.sort((a,b)=>b.gain-a.gain);const seen=new Set(),res=[];for(const o of out){const k=o.kind+o.u+(o.out||'');if(seen.has(k))continue;seen.add(k);res.push(o)}return res.slice(0,8)};

// 首领「期望伤害」：去随机的解析值，每回合打首领血量的比例；胜率已经 100% 时用它区分强弱（每回合多打 = 打得更快更稳）
C.bossPower=(bid,team,sh)=>{const bi=C.bossIdx(bid);if(bi<0)return 0;let t=0;for(const u of unitsOf(team,bi,sh))t+=u.off*Math.min(1,u.def);return t};
// 首领升级清单（含练级页共用）。每一项：{kind,u,i,txt,w0,w1,p0,p1}
C.bossUps=(bid,plan,all,sh,rule={},n=SIMN)=>{const out=[];const team=plan.team;const base=C.bossWin(bid,team,sh,n);const bp=C.bossPower(bid,team,sh);
  // 已经稳赢（模拟里几乎场场赢）就不再建议任何升级或换人：再换也只是模型里的小数点变化，游戏里看不出区别
  if(base.win>=0.9995)return [];
  // 先用共用的前 1000 场随机数快速筛：比现在队伍明显更差（胜率低 5 个点以上，配对差的误差不到 1.6 个点）的，不可能进清单，不再跑满 10000 场
  const NS=Math.min(1000,n);const base1=n>NS?C.bossWin(bid,team,sh,NS):base;
  const add=(kind,m,txt,t,x={})=>{if(!C.teamLegal(t,rule))return;if(n>NS){const q=C.bossWin(bid,t,sh,NS);if(q.win<base1.win-0.05&&q.dealt<base1.dealt*1.05)return}const r=C.bossWin(bid,t,sh,n);const pp=C.bossPower(bid,t,sh);const dw=r.win-base.win,dp=bp>0?(pp-bp)/bp:0,dd=base.dealt>0?r.dealt/base.dealt-1:0;
    // 只收真的更好的：胜率至少高 0.5 个点；或者两队都几乎赢不了时，平均多打掉首领至少 2% 的血（旧版只要「输出指数」高 1% 就算，满胜率时会建议没用的换人）
    if(dw>=0.005||(base.win<0.02&&r.win<0.02&&r.dealt-base.dealt>=0.02))out.push({kind,u:m.u,i:m.i,txt,w0:base.win,w1:r.win,p0:bp,p1:pp,dw,dp,dd,d0:base.dealt,d1:r.dealt,...x})};
  team.forEach((m,i)=>{const rep=x=>team.map((y,j)=>j===i?x:y);
    if(m.r<5&&m.l>=100)add('rank',m,`给 ${nm2(m.i)} 升到 ${m.r+1} 阶（升完回到 5 级，要再练回 100 级）`,rep({...m,_o:{...(m._o||{}),rank:m.r+1,level:100}}),{slot:i});
    if(m.l<100)add('level',m,`把 ${nm2(m.i)} 练到 100 级`,rep({...m,_o:{...(m._o||{}),level:100}}),{slot:i});
    const t=C.tasteOf(m);if(t&&t.left>0&&t.ratio>1.002&&(t.stat==='atk'||t.stat==='spa'))add('taste',m,tasteTxt(m,t),rep({...m,_o:{...(m._o||{}),taste:t.ratio}}),{slot:i});
    if(!m.s){const sm=all.find(x=>x.i===m.i&&x.s&&x.u!==m.u&&!team.some(y=>y.u===x.u));if(sm)add('shiny',sm,`把 ${nm2(m.i)} 换成你已有的异色`,rep(sm),{slot:i});
      else add('shinyWish',m,`要是能弄到一只同样等级阶数的异色 ${nm2(m.i)}`,rep({...m,s:1}),{slot:i,hypo:1})}
    const pool=(plan.cand||[]).filter(c=>!team.some(y=>y.u===c.u));
    for(const c of pool)add('swap',c,`换进 ${nm2(c.i)}，换下 ${nm2(m.i)}`,rep(c),{slot:i,out:m.i})});
  out.sort((a,b)=>(b.dw-a.dw)||((b.dd||0)-(a.dd||0))||(b.dp-a.dp));const seen=new Set(),res=[];for(const o of out){const k=o.kind+'|'+o.u;if(seen.has(k))continue;seen.add(k);res.push(o)}return res};
const nm2=id=>(D.species&&D.species.sp[id]&&D.species.sp[id].n)||('#'+id);
// ---- 练级 ----
C.xpTo=(m,target)=>{const R=D.xp.rem_r0;if(m.l>=target)return 0;const a=R[Math.max(5,m.l)]||R[5],b=target>=100?0:(R[target]||0);return Math.max(0,(a-b)*Math.pow(D.xp.rank_xp,m.r)-(m.x||0))};
C.hours=(xp,buddy)=>xp/(D.xp.rate_base*D.xp.pinap*(buddy?D.xp.buddy:1));

// 模拟速度：巨人洞窟（关动画、凰梨果开、在线、不跳过阿戴克、自动换人关）。slot：0=领队，1=第2位，2=第3位，3-5=后排，-1=不在队里（按后排算）。拍档只乘 BUDDY_XP_MULT，所以「拍档在第2位」只跟「拍档在后排」比。
C.simRate=(slot,buddy)=>{const X=D.xp;const sm=(X.slot_mult&&X.slot_mult[slot>=0?slot:5])||1;return X.rate_base*X.pinap*sm*(buddy?X.buddy:1)};
C.remain=(m,target)=>C.xpTo(m,target);
C.cum=(l,x,r)=>{const R=D.xp.rem_r0;const rem=(l>=100?0:(R[Math.max(5,l)]||R[5]))*Math.pow(D.xp.rank_xp,r)-(x||0);return -rem};
// 实测速度：用扩展存的读档记录（每条：t 时间，c 糖果总数，m {uid:[等级,经验,阶]}）。只用相邻两次读取相隔 ≤15 分钟的区间（说明游戏当时开着在跑）；用过糖果的区间作废。
C.measure=(log,uid,now=Date.now(),hours=6)=>{const S=(log&&log.s)||[];const from=now-hours*3600e3;let dt=0,dx=0,pairs=0;
  for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i];if(b.t<from)continue;const ga=a.m&&a.m[uid],gb=b.m&&b.m[uid];if(!ga||!gb)continue;const gap=b.t-a.t;if(gap<=0||gap>15*60000)continue;if(!a.candies||!b.candies)continue;const keys=new Set([...Object.keys(a.candies),...Object.keys(b.candies)]);if([...keys].some(k=>(+a.candies[k]||0)!==(+b.candies[k]||0)))continue;if(ga[2]!==gb[2]||gb[0]<ga[0])continue;
    const d=C.cum(gb[0],gb[1],gb[2])-C.cum(ga[0],ga[1],ga[2]);if(d<0)continue;dt+=gap;dx+=d;pairs++}
  const mins=dt/60000;if(mins<30||pairs<2)return {ok:false,mins,pairs};return {ok:true,mins,pairs,rate:dx/(dt/3600e3)}};

// ---- 地下主题轮次（游戏源码 variants/live.js：D / V / z / 出发时写 next，约 1261xxx–1276xxx）----
// 6 个主题；每个湾出发前 V(bay) 保证 next[bay] 已掷好；出发时 next[bay]=D([刚用的主题], 其它湾当前/展示, 其它湾 next)。
// D(...lists)：按 lists 从前到后整段排除，若空则少排除一段，直到有候选，再均随机。
C.UG_THEMES=['flooded','volcanic','crystal','dark','ancient','galleries'];
C.ugThemePool=(...lists)=>{const T=C.UG_THEMES;
  for(let n=lists.length;n>=0;n--){const ban=new Set();for(const L of lists.slice(0,n))for(const x of (Array.isArray(L)?L:[L]))if(x)ban.add(x);
    const pool=T.filter(k=>!ban.has(k));if(pool.length)return pool}return T.slice()};
C.ugBays=under=>{const U=under||{},slots=U.slots||[],next=U.next;const ids=new Set();
  slots.forEach((s,i)=>ids.add(Number.isInteger(+s.bay)?+s.bay:i));
  if(next&&typeof next==='object'&&!Array.isArray(next))Object.keys(next).forEach(k=>{if(/^\d+$/.test(k))ids.add(+k)});
  if(Array.isArray(next))next.forEach((_,i)=>ids.add(i));
  const getN=i=>{if(Array.isArray(next))return next[i]||null;if(!next||typeof next!=='object')return null;return next[i]??next[String(i)]??null};
  let list=[...ids].sort((a,b)=>a-b);
  if(!list.length)return [];
  return list.map(i=>{const sl=slots.find((s,j)=>(Number.isInteger(+s.bay)?+s.bay:j)===i)||null;
    return {bay:i,cur:sl&&sl.theme||null,next:getN(i),floor:sl&&sl.floor||null,active:!!(sl&&sl.theme),mons:(sl&&sl.mons)||[],end:sl&&sl.end||null}})};
C.ugKnownThemes=under=>{const out=[];for(const b of C.ugBays(under)){if(b.cur)out.push({theme:b.cur,kind:'now',bay:b.bay,floor:b.floor,mons:b.mons,end:b.end});
  if(b.next)out.push({theme:b.next,kind:'next',bay:b.bay})}return out};
// 预测后面未掷好的几趟：只列候选池与等概率，不替游戏掷随机数。
C.ugThemeForecast=(under,extra=3)=>{
  const bays0=C.ugBays(under);const known=C.ugKnownThemes(under);
  if(!bays0.length)return {bays:[],known:[],future:[],note:'empty'};
  const state=bays0.map(b=>({bay:b.bay,cur:b.cur,next:b.next}));
  const shownOf=skip=>state.filter(s=>s.bay!==skip).map(s=>s.cur||s.next).filter(Boolean);
  const nextOf=skip=>state.filter(s=>s.bay!==skip&&s.next).map(s=>s.next);
  const future=[];const label=n=>n===2?'二选一':n===3?'三选一':n===1?'已定':`${n} 选 1`;
  // 先把「正在跑的」收完，让已掷好的 next 变成当前，再对下一次掷 next 列候选池
  let guard=0;while(guard++<12){const act=state.find(s=>s.cur);if(!act)break;act.cur=null;
    if(act.next){const T=act.next;act.cur=T;act.next=null;
      const pool=C.ugThemePool([T],shownOf(act.bay),nextOf(act.bay));
      future.push({bay:act.bay,after:T,pool:pool.slice(),prob:+(1/pool.length).toFixed(4),label:label(pool.length),step:known.length+future.length+1});
      if(future.length>=extra)break;
      // 不替游戏点名，下一轮若还要预测，假定仍未知 next（停在这一层分支）
      break}}
  if(!future.length){const bay=state[0];const pool=C.ugThemePool([],shownOf(bay.bay),nextOf(bay.bay));
    future.push({bay:bay.bay,after:null,pool:pool.slice(),prob:+(1/pool.length).toFixed(4),label:label(pool.length),step:known.length+1})}
  return {bays:bays0,known,future,note:known.length?'from-save':'no-queue'}};

G.PCC=C;
})(typeof window!=='undefined'?window:globalThis);
