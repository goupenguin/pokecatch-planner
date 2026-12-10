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
  const sm=team.map(m=>C.statMult(m,sh,m._o||{}));const cm=team.map(m=>(m._o&&m._o.cm)||1);const runs=plan(b,start,n,seed);let tot=0;
  for(const run of runs){let hp=team.map(()=>1),cleared=0;
    for(const [fights,guard,camp] of run){let ok=true;const list=guard?[...fights,null,guard]:fights;
      for(const ft of list){if(ft===null){hp=hp.map(()=>1);continue}const [o,k]=ft;const c=gs.map((g,i)=>costAt(g,nO,o,sm[i]/k)*cm[i]);let left=1;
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
C.ugBest=(b,mons,sh,start=100)=>{const pool=C.ugPool(b,mons,sh);if(pool.length<3)return null;const R=C.BOSSRULE.ug;
  const tried=new Map();const sc=t=>{const k=t.map(m=>m.u).sort().join();if(!tried.has(k))tried.set(k,C.ugDepth(b,t,sh,start,120));return tried.get(k)};
  let team=[];for(const p of pool){if(team.length<3&&C.canAdd(team,p,R))team.push(p)}if(team.length<3)return null;let best=sc(team),imp=true;
  while(imp){imp=false;for(let s=0;s<3;s++)for(const p of pool){if(team.some(m=>m.u===p.u))continue;const t=team.slice();t[s]=p;if(!C.teamLegal(t,R))continue;const v=sc(t);if(v>best+1e-9){team=t;best=v;imp=true}}}
  const fin=C.ugDepth(b,team,sh,start,400,11);return {team,floor:fin,pool}};
// ---- 首领 ----
C.bossIdx=id=>D.boss.bosses.indexOf(+id);
C.bossTeam=(bid,mons,sh,size=6,exclude=[],rule={})=>{const bi=C.bossIdx(bid);if(bi<0)return null;const sp=D.species.sp,base=id=>(sp[id]&&sp[id].b)||id;const bb=base(+bid);const ex=new Set([+bid,...exclude]);
  const c=[];for(const m of mons){if(ex.has(m.i)||base(m.i)===bb)continue;if(rule.legNoShiny&&m.s&&sp[m.i]&&sp[m.i].L)continue;const r=D.boss.cand[m.i];if(!r)continue;const s=C.statMult(m,sh);const [o,d]=r[bi];c.push({m,off:o*s,def:d*s*s})}
  // 一只一只加：使「打掉的血」最多（活着的回合 = 防御指数，打完要 1/总输出 回合）
  const val=t=>{const tot=t.reduce((a,x)=>a+x.off,0);if(!tot)return 0;const T=1/tot;return t.reduce((a,x)=>a+x.off*Math.min(1,x.def/T),0)};
  c.sort((a,b)=>b.off*Math.min(1,b.def)-a.off*Math.min(1,a.def));const cand=c.slice(0,60),team=[],used=new Set();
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
C.teamKey=id=>C.isMega(id)?'mega':(C.RULES.SINGLE[id]?'single:'+C.RULES.SINGLE[id]:'sp:'+id);
C.apart=(a,b)=>C.RULES.APART.some(([x,ys])=>(a===x&&ys.includes(b))||(b===x&&ys.includes(a)));
// 能不能再加一只：rule.maxLeg（传说数上限）、rule.maxMega（默认 1）、rule.legNoShiny
C.canAdd=(team,m,rule={})=>{const ids=team.map(x=>(x.m||x).i);const id=m.i;
  if(rule.legNoShiny&&m.s&&C.isLegend(id))return false;
  const k=C.teamKey(id);if(k!=='mega'&&team.some(x=>C.teamKey((x.m||x).i)===k))return false;
  if(k==='mega'&&ids.filter(C.isMega).length>=(rule.maxMega??1))return false;
  if(rule.maxLeg!=null&&C.isLegend(id)&&ids.filter(C.isLegend).length>=rule.maxLeg)return false;
  if(ids.some(o=>C.apart(o,id)))return false;return true};
C.teamLegal=(team,rule={})=>{const acc=[];for(const x of team){const m=x.m||x;if(!C.canAdd(acc,m,rule))return false;acc.push(m)}return true};
C.BOSSRULE={legend:{maxLeg:1,maxMega:1},mega:{maxLeg:1,maxMega:1,legNoShiny:1},plain:{maxMega:1},league:{maxLeg:1,maxMega:1},ug:{maxMega:1}};
// ---- 口味糖：第 H 个公式（游戏 TASTES.mult：CAP .2，LIN .4，MAX 25，嫌弃 −20%）----
C.tasteGain=n=>{const o=Math.min(Math.max(+n||0,0),25)/25;return 0.2*((1-0.4)*(1-(1-o)**2)+0.4*o)};
C.tasteOf=m=>{const g=D.taste&&D.taste.by&&D.taste.by[m.i];if(!g)return null;const up=(m.taste&&m.taste.up)||{};if(m.taste&&m.taste.h===g.up)return null;
  const cur=C.tasteGain(up[g.up]||0);return {stat:g.up,cur,full:C.tasteGain(25),ratio:(1+C.tasteGain(25))/(1+cur),left:Math.max(0,25-(+up[g.up]||0))}};
// ---- 首领胜率：Scorer 首领模型（每回合打掉首领血量的比例 off、被集火时能撑几回合 def）+ 随机波动，共用同一批随机数，方便前后对比 ----
// 每个成员存活回合数 = def×exp(0.3·z)（暴击、爆发、状态的波动）；每回合出手的总伤害 = Σ存活成员 off × 伤害波动；最多 200 回合（CONFIG.MAX_ROUNDS）。
const SIMN=10000,SIMR=200;let RL=null,ZZ=null;
function simTables(){if(RL)return;const r=rng(20261210);RL=new Float32Array(SIMN*SIMR);ZZ=new Float32Array(SIMN*12);
  for(let i=0;i<RL.length;i++){const u=0.85+0.15*r();const crit=r()<1/16?1.5:1;RL[i]=u*crit/(0.925*(1+0.5/16))}
  for(let i=0;i<ZZ.length;i++){let z=0;for(let k=0;k<6;k++)z+=r();ZZ[i]=(z-3)*1.4142}}
C.bossSim=(units,n=SIMN)=>{simTables();const k=units.length;let win=0,dealt=0;const T=new Float64Array(k);
  for(let run=0;run<n;run++){for(let i=0;i<k;i++)T[i]=units[i].def*Math.exp(0.3*ZZ[run*12+i]);let hp=1;
    for(let rd=1;rd<=SIMR;rd++){let dm=0;for(let i=0;i<k;i++)if(T[i]>=rd)dm+=units[i].off;if(dm<=0)break;hp-=dm*RL[run*SIMR+rd-1];if(hp<=0){win++;break}}
    dealt+=1-Math.max(0,hp)}
  return {win:win/n,dealt:dealt/n}};
const unitOf=(m,bi,sh,o)=>{const r=D.boss.cand[m.i];if(!r)return null;const s=C.statMult(m,sh,o||m._o||{});const [of,df]=r[bi];const tm=((o||m._o||{}).taste)||1;return {off:of*s*tm,def:df*s*s}};
C.bossWin=(bid,team,sh,n)=>{const bi=C.bossIdx(bid);const u=team.map(m=>unitOf(m,bi,sh)).filter(Boolean);return C.bossSim(u,n)};
// 选队（贪心）+ 用胜率再换人爬山；只用他拥有的；返回队伍和胜率
C.bossPlan=(bid,mons,sh,size=6,rule={})=>{const bi=C.bossIdx(bid);if(bi<0)return null;
  const g=C.bossTeam(bid,mons,sh,size,[],rule);if(!g||!g.team.length)return null;
  let team=g.team.map(x=>x.m||x);let best=C.bossSim(team.map(m=>unitOf(m,bi,sh)),200);
  const sp=D.species.sp,base=id=>(sp[id]&&sp[id].b)||id,bb=base(+bid);
  const cand=mons.filter(m=>m.i!==+bid&&base(m.i)!==bb&&D.boss.cand[m.i]).map(m=>({m,v:(()=>{const u=unitOf(m,bi,sh);return u.off*Math.min(1,u.def)})()})).sort((a,b)=>b.v-a.v).slice(0,24).map(x=>x.m);
  let imp=true,guard=0;while(imp&&guard++<4){imp=false;for(let s=0;s<team.length;s++)for(const c of cand){if(team.some(t=>t.u===c.u))continue;const t2=team.slice();t2[s]=c;const rest=t2.filter((_,j)=>j!==s);if(!C.canAdd(rest,c,rule)||!C.teamLegal(t2,rule))continue;
    const r=C.bossSim(t2.map(m=>unitOf(m,bi,sh)),200);if(r.win>best.win+1e-9||(r.win===best.win&&r.dealt>best.dealt+0.005)){team=t2;best=r;imp=true}}}
  const fin=C.bossSim(team.map(m=>unitOf(m,bi,sh)),SIMN);return {team,win:fin.win,dealt:fin.dealt,cand}};
// 想更稳先升谁：每一项都重新模拟，只列胜率（没胜率就看打掉的血）真的变高的
C.bossUpgrades=(bid,plan,all,sh,rule={})=>{const bi=C.bossIdx(bid);const team=plan.team;const base=plan.win,baseD=plan.dealt;const out=[];
  const sim=t=>C.bossSim(t.map(m=>unitOf(m,bi,sh)),400);
  const push=(kind,m,txt,r,extra)=>{const dw=r.win-base,dd=r.dealt-baseD;if(dw>0.005||(base<0.02&&r.win<0.02&&dd>0.02))out.push({kind,u:m.u,i:m.i,txt,w0:base,w1:r.win,d0:baseD,d1:r.dealt,gain:dw>0.005?dw:dd*0.01,...extra})};
  team.forEach((m,i)=>{const rep=(x)=>team.map((y,j)=>j===i?x:y);
    if(m.r<5)push('rank',m,`升到 ${m.r+1} 阶`,sim(rep({...m,_o:{rank:m.r+1}})),{need:m.r+1});
    if(m.l<100)push('level',m,'练到 100 级',sim(rep({...m,_o:{level:100}})));
    const t=C.tasteOf(m);if(t&&t.ratio>1.002&&t.left>0){const u=team.map(x=>unitOf(x,bi,sh));u[i]={...u[i],off:u[i].off*((t.stat==='atk'||t.stat==='spa')?t.ratio:1)};if(t.stat==='atk'||t.stat==='spa'){const r=C.bossSim(u,400);push('taste',m,`口味糖再喂 ${t.left} 颗`,r)}}
    if(!m.s){const sm=all.find(x=>x.i===m.i&&x.s&&x.u!==m.u);if(sm)push('shiny',sm,'换成你已有的异色',sim(rep(sm)));
      else{const r=sim(rep({...m,s:1}));push('shinyWish',m,'要是有一只同样等级阶数的异色',r,{hypo:1})}}
    for(const c of plan.cand){if(team.some(t=>t.u===c.u))continue;const t2=rep(c);if(!C.teamLegal(t2,rule))continue;push('swap',c,'换进来',sim(t2),{out:m.i})}});
  out.sort((a,b)=>b.gain-a.gain);const seen=new Set(),res=[];for(const o of out){const k=o.kind+o.u+(o.out||'');if(seen.has(k))continue;seen.add(k);res.push(o)}return res.slice(0,8)};

// 首领「期望伤害」：去随机的解析值，每回合打首领血量的比例；胜率已经 100% 时用它区分强弱（每回合多打 = 打得更快更稳）
C.bossPower=(bid,team,sh)=>{const bi=C.bossIdx(bid);if(bi<0)return 0;let t=0;for(const m of team){const u=unitOf(m,bi,sh);if(u)t+=u.off*Math.min(1,u.def)}return t};
// 首领升级清单（含练级页共用）。每一项：{kind,u,i,txt,w0,w1,p0,p1}
C.bossUps=(bid,plan,all,sh,rule={},n=SIMN)=>{const out=[];const team=plan.team;const base=C.bossWin(bid,team,sh,n);const bp=C.bossPower(bid,team,sh);
  const add=(kind,m,txt,t,x={})=>{if(!C.teamLegal(t,rule))return;const r=C.bossWin(bid,t,sh,n);const pp=C.bossPower(bid,t,sh);const dw=r.win-base.win,dp=bp>0?(pp-bp)/bp:0,dd=base.dealt>0?r.dealt/base.dealt-1:0;
    if(dw>=1/SIMN-1e-12||(dw>=-1/SIMN+1e-12&&(dp>0.01||dd>0.01)))out.push({kind,u:m.u,i:m.i,txt,w0:base.win,w1:r.win,p0:bp,p1:pp,dw,dp,dd,d0:base.dealt,d1:r.dealt,...x})};
  team.forEach((m,i)=>{const rep=x=>team.map((y,j)=>j===i?x:y);
    if(m.r<5)add('rank',m,`给 ${nm2(m.i)} 升到 ${m.r+1} 阶`,rep({...m,_o:{...(m._o||{}),rank:m.r+1}}),{slot:i});
    if(m.l<100)add('level',m,`把 ${nm2(m.i)} 练到 100 级`,rep({...m,_o:{...(m._o||{}),level:100}}),{slot:i});
    const t=C.tasteOf(m);if(t&&t.left>0&&t.ratio>1.002&&(t.stat==='atk'||t.stat==='spa'))add('taste',m,`给 ${nm2(m.i)} 的口味糖再喂 ${t.left} 颗`,rep({...m,_o:{...(m._o||{}),taste:t.ratio}}),{slot:i});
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
  for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i];if(b.t<from)continue;const ga=a.m&&a.m[uid],gb=b.m&&b.m[uid];if(!ga||!gb)continue;const gap=b.t-a.t;if(gap<=0||gap>15*60000)continue;if(b.c<a.c)continue;if(ga[2]!==gb[2]||gb[0]<ga[0])continue;
    const d=C.cum(gb[0],gb[1],gb[2])-C.cum(ga[0],ga[1],ga[2]);if(d<0)continue;dt+=gap;dx+=d;pairs++}
  const mins=dt/60000;if(mins<30||pairs<2)return {ok:false,mins,pairs};return {ok:true,mins,pairs,rate:dx/(dt/3600e3)}};
G.PCC=C;
})(typeof window!=='undefined'?window:globalThis);
