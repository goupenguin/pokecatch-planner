/* 计算部分：地下模拟、首领配队、练级时间、超级石时间表。纯函数，只读数据。 */
(function(G){
'use strict';
const C={};
const D={}; // 数据
C.setData=d=>Object.assign(D,d);
const YELLOW=[98,91,85,79,73,67], RED=[100,100,96,89,83,77];
C.YELLOW=YELLOW;C.RED=RED;
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// ---- 异色加成（游戏源码 shinyStat：自己的异色 = 所属地区异色图鉴每满10%加2%，最多20%） ----
C.shinyCtx=snap=>{
  const sp=D.species.sp, have=new Set(snap.dexShiny);
  const formsOf={};for(const [id,b] of D.species.forms){(formsOf[b]||=[]).push(id)}
  const ss=id=>have.has(id)||(formsOf[id]||[]).some(f=>have.has(f));
  const reg={};
  for(const [k,r] of Object.entries(D.species.regions)){const n=r.ids.filter(ss).length,all=r.ids.length,step=Math.min(10,Math.floor(n*10/all));
    reg[k]={zh:r.zh,n,all,step,bonus:step*0.02,need:step<10?Math.ceil((step+1)*all/10)-n:0,lo:r.lo,hi:r.hi}}
  const regionOf=id=>{const b=(sp[id]&&sp[id].b)||id;for(const [k,r] of Object.entries(reg))if(b>=r.lo&&b<=r.hi)return k;return null};
  return {reg,regionOf,bonus:m=>m.s?((reg[regionOf(m.i)]||{}).bonus||0):0};
};
// 能力倍率：等级（近似，按 Lv/100）× 异色 × 1.15^R
C.statMult=(m,sh,o={})=>{const lv=o.level??m.l,r=o.rank??m.r;return (Math.floor(2*100*lv/100)+5)/205*(1+sh.bonus(m))*Math.pow(1.15,r)};
// ---- 地下：预算好的花费网格 ----
const grids={};
function grid(b,id){const key=b+':'+id;if(key in grids)return grids[key];const s=D.ug.biomes[b].cand[id];if(!s)return grids[key]=null;
  const bin=atob(s),a=new Float32Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=(bin.charCodeAt(i)-190)/20;return grids[key]=a}
const LQ=()=>D.ug.Q.map(Math.log);
function costAt(g,nO,o,q){const lq=LQ(),x=Math.log(q);let i=0;if(x<=lq[0])i=0;else if(x>=lq[lq.length-1])i=lq.length-2;else while(i<lq.length-2&&x>lq[i+1])i++;
  const t=Math.max(0,Math.min(1,(x-lq[i])/(lq[i+1]-lq[i])));const a=g[i*nO+o],b=g[(i+1)*nO+o];return Math.exp(a+(b-a)*t)}
C.ugBiomes=()=>Object.keys(D.ug.biomes);
C.compat=false;
function foeK(f,u){if(C.compat){const g=C.compat==="band"?100+Math.floor((f-100)/50)*50+25:f;return 1+Math.max(0,Math.min(g,200)-101)*0.007+Math.max(0,g-200)*0.002}const R=D.ug.rules,F=R.FOE_RANKS;let r=0;if(f>=F.FROM){const x=(f-F.FROM)/F.EVERY;if(x>=R.RANK_MAX)r=R.RANK_MAX;else{const lo=Math.floor(x);r=u<x%1?lo+1:lo}}
  return Math.pow(R.RANK_STAT,r)*(1+Math.max(0,f-(F.FROM+R.RANK_MAX*F.EVERY))*F.AFTER)}
const plans={};
function plan(b,start,n,seed){const key=[b,start,n,seed,C.compat].join();if(plans[key])return plans[key];const B=D.ug.biomes[b],nw=B.wild.length,ng=B.guards.length,R=D.ug.rules,E=R.EXTRA_FIGHTS;const rand=rng(seed);const runs=[];
  for(let k=0;k<n;k++){const run=[];for(let f=start;f<=start+700;f++){const fights=[];const ex=f>E.FROM?E.MAX*Math.min(1,(f-E.FROM)/(E.TO-E.FROM)):0;const nf=C.compat?1:1+Math.floor(ex)+(ex%1&&rand()<ex%1?1:0);
      for(let j=0;j<nf;j++)fights.push([Math.floor(rand()*nw),foeK(f,rand())]);
      const guard=f%R.GUARD_EVERY===0?[nw+Math.floor(rand()*ng),foeK(f,rand())]:null;run.push([fights,guard,rand()<R.CAMP])}runs.push(run)}
  return plans[key]=runs}
// 队伍平均能打到第几层（照 Scorer teams.py 的打法：自动派花费最低的、HP 延续、营地回满、守卫前回满）
C.ugDepth=(b,team,sh,start=100,n=200,seed=7)=>{
  const B=D.ug.biomes[b],nO=B.wild.length+B.guards.length;const gs=team.map(m=>grid(b,m.i));if(gs.some(g=>!g))return null;
  const sm=team.map(m=>C.statMult(m,sh,m._o||{}));const runs=plan(b,start,n,seed);let tot=0;
  for(const run of runs){let hp=team.map(()=>1),cleared=0;
    for(const [fights,guard,camp] of run){let ok=true;const list=guard?[...fights,null,guard]:fights;
      for(const ft of list){if(ft===null){hp=hp.map(()=>1);continue}const [o,k]=ft;const c=gs.map((g,i)=>costAt(g,nO,o,sm[i]/k));let left=1;
        while(true){let best=-1;for(let i=0;i<hp.length;i++)if(hp[i]>0&&(best<0||c[i]<c[best]))best=i;if(best<0)break;const need=c[best]*left;
          if(hp[best]>need){hp[best]-=need;left=0;break}left-=hp[best]/c[best];hp[best]=0}
        if(left>0){ok=false;break}}
      if(!ok)break;cleared++;if(camp)hp=hp.map(()=>1)}
    tot+=start+cleared-1}
  return tot/runs.length};
C.ugPool=(b,mons,sh,top=18)=>{const B=D.ug.biomes[b],nO=B.wild.length+B.guards.length;const byS={};
  for(const m of mons){const g=grid(b,m.i);if(!g)continue;const q=C.statMult(m,sh,m._o||{})/1.75;let s=0;for(let o=0;o<nO;o++)s+=costAt(g,nO,o,q);m._u=s/nO;(byS[m.i]||=[]).push(m)}
  const pool=[];for(const arr of Object.values(byS)){arr.sort((a,b)=>a._u-b._u);pool.push(...arr.slice(0,2))}
  return pool.sort((a,b)=>a._u-b._u).slice(0,top)};
C.ugBest=(b,mons,sh,start=100)=>{const pool=C.ugPool(b,mons,sh);if(pool.length<3)return null;
  const tried=new Map();const sc=t=>{const k=t.map(m=>m.u).sort().join();if(!tried.has(k))tried.set(k,C.ugDepth(b,t,sh,start,120));return tried.get(k)};
  let team=pool.slice(0,3),best=sc(team),imp=true;
  while(imp){imp=false;for(let s=0;s<3;s++)for(const p of pool){if(team.some(m=>m.u===p.u))continue;const t=team.slice();t[s]=p;const v=sc(t);if(v>best+1e-9){team=t;best=v;imp=true}}}
  const fin=C.ugDepth(b,team,sh,start,400,11);return {team,floor:fin,pool}};
// ---- 首领 ----
C.bossIdx=id=>D.boss.bosses.indexOf(+id);
C.bossTeam=(bid,mons,sh,size=6,exclude=[],rule={})=>{const bi=C.bossIdx(bid);if(bi<0)return null;const sp=D.species.sp,base=id=>(sp[id]&&sp[id].b)||id;const bb=base(+bid);const ex=new Set([+bid,...exclude]);
  const c=[];for(const m of mons){if(ex.has(m.i)||base(m.i)===bb)continue;if(rule.legNoShiny&&m.s&&sp[m.i]&&sp[m.i].L)continue;const r=D.boss.cand[m.i];if(!r)continue;const s=C.statMult(m,sh);const [o,d]=r[bi];c.push({m,off:o*s,def:d*s*s})}
  // 一只一只加：使「打掉的血」最多（活着的回合 = 防御指数，打完要 1/总输出 回合）
  const val=t=>{const tot=t.reduce((a,x)=>a+x.off,0);if(!tot)return 0;const T=1/tot;return t.reduce((a,x)=>a+x.off*Math.min(1,x.def/T),0)};
  c.sort((a,b)=>b.off*Math.min(1,b.def)-a.off*Math.min(1,a.def));const cand=c.slice(0,60),team=[],used=new Set();
  while(team.length<size&&team.length<cand.length){let best=null,bv=-1;const L=x=>sp[x.m.i]&&sp[x.m.i].L,Mg=x=>sp[x.m.i]&&sp[x.m.i].m;for(const x of cand){if(used.has(x.m.u))continue;if(rule.maxLeg!=null&&L(x)&&team.filter(L).length>=rule.maxLeg)continue;if(rule.maxMega!=null&&Mg(x)&&team.filter(Mg).length>=rule.maxMega)continue;const v=val([...team,x]);if(v>bv){bv=v;best=x}}if(!best)break;team.push(best);used.add(best.m.u)}
  const tot=team.reduce((a,x)=>a+x.off,0);return {team:team.sort((a,b)=>b.off-a.off),rounds:tot?1/tot:Infinity,cover:val(team)}};
// ---- 练级 ----
C.xpTo=(m,target)=>{const R=D.xp.rem_r0;if(m.l>=target)return 0;const a=R[Math.max(5,m.l)]||R[5],b=target>=100?0:(R[target]||0);return Math.max(0,(a-b)*Math.pow(D.xp.rank_xp,m.r)-(m.x||0))};
C.hours=(xp,buddy)=>xp/(D.xp.rate_base*D.xp.pinap*(buddy?D.xp.buddy:1));

// 模拟速度：巨人洞窟（关动画、凰梨果开、在线、不跳过阿戴克、自动换人关）。slot：0=领队，1=第2位，2=第3位，3-5=后排，-1=不在队里（按后排算）。拍档只乘 BUDDY_XP_MULT，所以「拍档在第2位」只跟「拍档在后排」比。
C.simRate=(slot,buddy)=>{const X=D.xp;const sm=(X.slot_mult&&X.slot_mult[slot>=0?slot:5])||1;return X.rate_base*X.pinap*sm*(buddy?X.buddy:1)};
C.remain=(m,target)=>C.xpTo(m,target);
C.cum=(l,x,r)=>{const R=D.xp.rem_r0;const rem=(l>=100?0:(R[Math.max(5,l)]||R[5]))*Math.pow(D.xp.rank_xp,r)-(x||0);return -rem};
// 实测速度：用扩展存的读档记录（每条：t 时间，c 糖果总数，m {uid:[等级,经验,阶]}）。只用相邻两次读取相隔 ≤15 分钟的区间（说明游戏当时开着在跑）；用过糖果的区间作废。
C.measure=(log,uid,now=Date.now(),hours=6)=>{const S=(log&&log.s)||[];const from=now-hours*3600e3;let dt=0,dx=0,pairs=0;
  for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i];if(b.t<from)continue;const ga=a.m&&a.m[uid],gb=b.m&&b.m[uid];if(!ga||!gb)continue;const gap=b.t-a.t;if(gap<=0||gap>15*60000)continue;if(b.c<a.c)continue;if(ga[2]!==gb[2]||gb[0]<ga[0])continue;
    const d=C.cum(gb[0],gb[1],gb[2])-C.cum(ga[0],ga[1],ga[2]);if(d<0)continue;dt+=gap;dx+=d;pairs++}
  const mins=dt/60000;if(mins<30||pairs<2)return {ok:false,mins,pairs};return {ok:true,mins,pairs,rate:dx/(dt/3600e3)}};
G.PCC=C;
})(typeof window!=='undefined'?window:globalThis);
