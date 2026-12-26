/* 宝可方块首领：照游戏源码 BlocBoss.plan()（app.6f04d2f87f.js）逐行移植。10 只、150 秒、打掉的血量和打到第几档，不是输赢。
   同一天、同一场次、同一支队伍（按顺序）结果是固定的：游戏用「日期|队伍编号（第二次追加 |2）」做随机种子。只读，不碰游戏。数据来自 data/bloc.json（从游戏里导出）。 */
(function(G){'use strict';
let X=null;const SK=['hp','atk','def','spa','spd','spe'];
const B={};
// 0.4.1.6：游戏「活动队伍」（糖果工厂、宝可方块首领）的真实编队规则，照游戏源码 beingOf(ko)/keepAll(yo)/teamApart(Vn)：
//  ① 超级进化形态共用一个位置（队里最多 1 只超级进化）；② FORMS.single 的一组形态（代欧奇希斯/洛托姆/骑拉帝纳/谢米/阿尔宙斯/酋雷姆三种/
//  风雷云神化身/美洛耶塔/盖诺赛克特/胡帕）算同一只，一队只能 1 只（异色和普通也算同一只）；③ 其余按「普通/异色 + 图鉴号」，普通和异色同一只可以同队；
//  ④ TEAM_APART：莱希拉姆(643)不能和焰白酋雷姆(64602)同队，捷克罗姆(644)不能和暗黑酋雷姆(64601)同队。
const EV_SB=new Set([386,479,487,492,493,641,642,645,646,648,649,720]);
const EV_MEGA=new Set([70031,70061,70062,70091,70151,70181,70651,70801,70941,71151,71271,71301,71421,71501,71502,71811,72081,72121,72141,72291,72481,72541,72571,72601,72821,73021,73031,73061,73081,73101,73191,73231,73341,73541,73591,73621,73731,73761,73801,73811,73821,73831,73841,74281,74451,74481,74601,74751,75311,77191]);
const evSingle=id=>{const b=id>=1000?Math.floor(id/100):id;return EV_SB.has(b)?b:0};
const evKey=m=>EV_MEGA.has(m.i)?'mega':(evSingle(m.i)?'single:'+evSingle(m.i):(m.s?'shiny:':'mon:')+m.i);
const EV_APART=new Map([[643,[64602]],[644,[64601]]]);
const evLegal=team=>{
  const ks=new Set();
  for(const m of team){
    const k=evKey(m);if(ks.has(k))return false;ks.add(k);
    // Each forbidden pair has a trigger (mega or legendary). Check both slot orders at once.
    if(k==='mega'){
      const base=Math.floor((m.i-70000)/10);
      if(team.some(other=>other.i===base))return false;
    }
    const apart=EV_APART.get(m.i);
    if(apart&&team.some(other=>apart.includes(other.i)))return false;
  }
  return true;
};
B.legal=team=>team.length<=10&&new Set(team.filter(mon=>mon.u!=null).map(mon=>String(mon.u))).size===team.filter(mon=>mon.u!=null).length&&evLegal(team);
// 0.4.23 方块线：游戏选队框只从 S.mons 里挑（U().allowed 只排除连动存档另一边），培育屋和地下打工里的不在 S.mons，不能上；糖果工厂进行中的本体仍在 S.mons，可以上
B.available453=m=>!m.link89&&(!m.w||m.w==='box'||m.w==='team'||m.w==='candy')&&!String(m.u).startsWith('f:');
B.pool=mons=>(mons||[]).filter(B.available453);
// 游戏 loot()：每打空一档给当天口味的宝可方块 g 个，彩虹宝可方块 rb 个；全口味日分到 5 种颜色
B.ITEM={atk:'红色宝可方块',def:'黄色宝可方块',spa:'蓝色宝可方块',spd:'绿色宝可方块',spe:'粉红色宝可方块',all:'所有颜色宝可方块',rb:'彩虹宝可方块'};
const stages=new Map();
B.set=d=>{
  stages.clear();X=d;X._tk={};d.tk.forEach((k,i)=>X._tk[k]=i);X._mv={};X._bmv={};
  const spSet=new Set(d.cfg?.SPREAD||[]);
  for(const b of Object.keys(d.bosses)){
    const bt=d.bosses[b].t;
    X._bmv[b]=d.bosses[b].mv.map(m=>{X._mv[m[0]]=m;return {type:m[1],spec:m[2]==='spec',pw:m[3],spread:spSet.has(m[0]),stab:bt.includes(m[1])?1.5:1}});
  }
  for(const arr of [d.steps,d.msteps]){
    if(!arr)continue;
    let cg=0,cr=0;
    const got=[0],rb=[0];
    for(let i=1;i<arr.length;i++){cg+=(arr[i].g||0);cr+=(arr[i].rb||0);got[i]=cg;rb[i]=cr}
    arr._got564=got;arr._rb564=rb;
  }
};
B.ready=()=>!!X;
const fnv=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rng=seed=>{let r=seed%2147483647||1;return()=>(r=r*16807%2147483647)/2147483647};
const steps=t=>t===X.multi?X.msteps:X.steps;
B.steps=steps;
function bossAt(id,step,taste){
  const key=id+'|'+taste;
  let rows=stages.get(key);if(!rows)stages.set(key,rows=[]);
  return rows[step]??=compileStage(id,step,taste);
}
function compileStage(id,step,taste){const pe=steps(taste)[step],bs=X.bosses[id].st,oe=Object.fromEntries(SK.map((k,i)=>[k,bs[i]]));const me=bs.reduce((a,b)=>a+b,0),ne=X.cfg.BST/me,Te=pe.lv,ze=X.rs**(pe.r||0);
  const M=J=>Math.floor((Math.floor(2*oe[J]*ne*Te/100)+5)*ze*(J===taste?1+X.cfg.LIKE:1));const W=Math.floor((Math.floor(2*oe.hp*ne*Te/100)+Te+10)*ze);
  return {level:Te,types:X.bosses[id].t,stats:{atk:M('atk'),def:M('def'),spa:M('spa'),spd:M('spd'),spe:M('spe')},hp:Math.round(W*X.cfg.HP_K*(pe.hp??1))}}
const eff=(t,types)=>types.reduce((a,p)=>a*((X.tc[t]&&X.tc[t][p])??1),1);
const dmgF=(l,p,a,d)=>Math.floor(Math.floor(Math.floor(2*l/5+2)*p*a/Math.max(1,d))/50)+2;
// 0.4.23 方块线：照游戏 TASTES.mult/eff 连续曲线算（口味糖层数可以是小数，比如 9.0377、20.0377），不再向下取整查表
const TCV={MAX:25,CAP:.2,LIN:.4};
const tcurve=n=>{const o=Math.min(Math.max(+n||0,0),TCV.MAX)/TCV.MAX;return TCV.CAP*((1-TCV.LIN)*(1-(1-o)**2)+TCV.LIN*o)};
const tmult=(ta,k)=>{if(!ta||k==='hp')return 1;return 1+tcurve((ta.up||{})[k]||0)-(k===ta.h?X.dis:0)};
B.tasteMult=tmult;
// 一只宝可梦在这个玩法里的能力：游戏 statsOf / maxHp（不在冒险区域里时，血量乘 HP_BOOST）
// 0.2.9.5：带「禁用技能」时按游戏 Game.bestMoveAgainst（源码 gs）逐行照搬来挑技能；没禁用就用预先算好的表（两者结果一样）
let MD=null;B.setMoves=d=>{MD=d;MD._L={}};B.movesReady=()=>!!MD;
function learnOf(id,lv,ban){const row=MD.learn[id]||[];const out=[];for(let j=0;j<row.length;j+=2)out.push([row[j],row[j+1]]);
  if(!ban||!ban.length)return out;const bs=new Set(ban);const La=out.filter(([,mi])=>!bs.has(MD.mv[mi][0]));return La.some(([L,mi])=>L<=lv&&MD.mv[mi][3]>0)?La:out}
function pick(id,lv,ban,ty){if(!MD)return null;const s=X.sp[id];if(!s)return null;const st=s[0],types=s[1];let best=null,bv=-1;
  const L=learnOf(id,lv,ban);
  for(const [Lv,mi] of L){if(Lv>lv)continue;const mv=MD.mv[mi];if(mv[5])continue;const P=mv[3];if(P<=0)continue;let e=1;for(const t of ty)e*=(X.tc[mv[1]]&&X.tc[mv[1]][t]!=null?X.tc[mv[1]][t]:1);
    const v=P*mv[4]/100*(types.includes(mv[1])?1.5:1)*e*(mv[2]==='phys'?st[1]:st[3]);if(v>bv){bv=v;best=mv}}
  if(!best||bv<=0){best=null;bv=-1;for(const [Lv,mi] of L){if(Lv>lv)continue;const mv=MD.mv[mi];if(mv[5])continue;const P=mv[3];if(P<=0)continue;const v=P*mv[4]/100*(types.includes(mv[1])?1.5:1)*(mv[2]==='phys'?st[1]:st[3]);if(v>bv){bv=v;best=mv}}}
  if(best||!MD.fallback432)return best;
  const f=MD.fallback432,row=f.rows[id];
  if(!row)return null;
  const filtered=ban?.length&&L.some(([l,ix])=>l<=lv&&MD.mv[ix][3]>0&&!ban.includes(MD.mv[ix][0]));
  for(let j=row.length-2;j>=0;j-=2){
    const m=f.dict[row[j+1]];
    if(row[j]<=lv&&!(filtered&&ban.includes(m[0])))return m;
  }
  return f.none}
B.pick=(id,lv,ban,ty)=>{const b=pick(id,lv,ban,ty);return b?{key:b[0],type:b[1],cat:b[2],power:b[3],acc:b[4]}:null};
// At a fixed Bloc boss, the choice of attack is fixed for the entire fight.
// Enumerate reachable attacks, not all subsets of disabled moves.
B.options433=(m,boss,general)=>{
  const ty=X?.bosses[boss]?.t;
  if(!ty||!MD?.learn[m.i])return null;
  const lv=Math.min(100,m.l||1),cur=[...new Set(m.b||[])];
  const actual=ban=>B.pick(m.i,lv,ban,ty);
  const initial=actual(cur),open=actual([]),common=actual(general||[]);
  if(!initial||!open||!common)return null;
  const names=new Map(),learn=learnOf(m.i,lv);
  for(const [l,ix] of learn)if(l<=lv){const [key,,,,,,label]=MD.mv[ix];names.set(key,label||key)}
  const name=k=>names.get(k)||k,choices=[{m,key:initial.key,name:name(initial.key),on:[],off:[],restore:[],disable:[]}];
  const earlier=[];
  while(earlier.length<names.size){
    const next=actual(earlier);
    if(!next?.power||earlier.includes(next.key)||!names.has(next.key))break;
    const key=next.key;
    if(key!==initial.key){
      const on=cur.includes(key)?[key]:[],off=earlier.filter(k=>!cur.includes(k));
      const b=cur.filter(k=>k!==key).concat(off);
      if(actual(b)?.key===key)choices.push({m:{...m,b},key,name:name(key),on:on.map(name),off:off.map(name),restore:on,disable:off});
    }
    earlier.push(key);
  }
  const index=k=>choices.findIndex(x=>x.key===k);
  return {choices,open:index(open.key),general:index(common.key)};
};
function unit(m,shb,btypes){const s=X.sp[m.i];if(!s)return null;const lv=Math.min(100,m.l||1),rk=Math.min(X.rmax,Math.max(0,Math.floor(+m.r||0)));
  const La=(1+(m.s?shb(m):0))*X.rs**rk;const st={};SK.forEach((k,i)=>{st[k]=k==='hp'?Math.floor((Math.floor(2*s[0][0]*lv/100)+lv+10)*La):Math.floor((Math.floor(2*s[0][i]*lv/100)+5)*La*tmult(m.taste,k))});
  const hp=Math.floor(st.hp*Math.min(X.hlm,1+X.hls*lv/100)*X.hpb);
  const br=X.best[m.i]&&X.best[m.i][X._tk[btypes.join('/')]];let mi=null;if(br)for(let j=0;j<br.length;j+=2){if(br[j]<=lv)mi=br[j+1];else break}
  let mv=mi==null?null:X.moves[mi];if(m.b&&m.b.length&&MD){const p=pick(m.i,lv,m.b,btypes);mv=p?[p[0],p[1],p[2],p[3]]:null}if(!mv)return null;
  return {m,st,mv:{key:mv[0],type:mv[1],cat:mv[2],power:mv[3]},cat:mv[2]==='spec'?'spa':'atk',L:lv,stab:s[1].includes(mv[1])?1.5:1,hp,max:hp,ko:null,types:s[1]}}
// team：按顺序的 10 只（快照里的宝可梦，带 u 编号）；day：{day:'YYYY-MM-DD',boss,taste}
// One battle template per variant and boss. Only reuse synchronously, inside this search.
B.templates403=(boss,mons,shb)=>{
  const out=new Map(),types=X.bosses[boss]?.t;
  if(types)for(const m of mons){
    const c=unit(m,shb,types);
    if(c)out.set(m,{...c,hits:[],incoming:[]});
  }
  return out;
};
const {round:round406,max:max406,min:min406,floor:floor406}=Math;
B.plan=(team,day,shb,seed,prepared,skipLegal=false)=>{if(!team.length||!skipLegal&&!B.legal(team))return null;const pe=X.cfg,boss=day.boss,taste=day.taste;
  let rState=(seed??fnv(day.day+'|'+team.map(m=>m.u).join()+(day.attempt>1?'|'+day.attempt:'')))%2147483647||1;
  const ne=team.length,Te=steps(taste),teLast=Te.length-1;
  const sKey=boss+'|'+taste;
  let sRows=stages.get(sKey);if(!sRows)stages.set(sKey,sRows=[]);
  let ze=0,M=sRows[0]??=compileStage(boss,0,taste),W=M.hp,J=0,last=0;
  const ce=new Array(ne);
  for(let i=0;i<ne;i++){
    const m=team[i],c=prepared?.get(m);
    if(!c){const u0=unit(m,shb,M.types);if(!u0)return null;ce[i]=u0}
    else if(!c.hits)ce[i]={...c};
    else{c.hp=c.max;c.ko=null;c.stage=-1;ce[i]=c}
  }
  const Ee=pe.BOSS_S/(taste==='spe'?1+pe.LIKE:1),bmv=X._bmv[boss],bmvLen=bmv.length;
  rState=rState*16807%2147483647;let _e=Ee,u=floor406((rState/2147483647)*bmvLen);
  const hitS=pe.HIT_S,spS=pe.SPECIAL_S,spX=pe.SPECIAL_X,teamK=pe.TEAM_K,bossK=pe.BOSS_K,spreadX=pe.SPREAD_X,riposteS=pe.RIPOSTE_S;
  const bHit=new Float64Array(ne),bSp=new Float64Array(ne),next=new Float64Array(ne),alive=new Array(ne);
  for(let i=0;i<ne;i++){
    const h=.3+i*hitS/ne,s=spS*(.35+.65*i/ne);
    bHit[i]=h;bSp[i]=s;next[i]=h<s?h:s;ce[i].slot406=i;alive[i]=ce[i];
  }
  let aliveLen=ne;
  const He=(t,a,x)=>{
    rState=rState*16807%2147483647;const we=(rState/2147483647)<1/16;
    rState=rState*16807%2147483647;const Pe=.85+.15*(rState/2147483647);
    if(a.stage!==ze){
      a.stage=ze;
      let hb=a.hits?.[ze];
      if(hb===undefined){
        const q=a.cat==='atk'?M.stats.def:M.stats.spd;
        hb=dmgF(a.L,a.mv.power,a.st[a.cat],q)*a.stab*max406(.25,eff(a.mv.type,M.types));
        if(a.hits)a.hits[ze]=hb;
      }
      a.hitBase=hb;
    }
    const Ce=round406(a.hitBase*Pe*(we?1.5:1)*x*teamK);J+=Ce;let r=Ce;
    while(r>=W&&ze<teLast){r-=W;ze++;M=sRows[ze]??=compileStage(boss,ze,taste);W=M.hp;last=t}W=max406(0,W-r)};
  for(let it=0;it<2e4&&aliveLen;it++){let ya=_e,q=-1;
    for(let i=0;i<ne;i++)if(next[i]<ya){ya=next[i];q=i}
    if(ya>=riposteS)break;last=ya;
    if(q>=0){
      if(bSp[q]<=bHit[q]){
        He(ya,ce[q],spX);const ns=ya+spS,nh=bHit[q]>ya+1?bHit[q]:ya+1;
        bSp[q]=ns;bHit[q]=nh;next[q]=nh<ns?nh:ns;
      }else{
        He(ya,ce[q],1);rState=rState*16807%2147483647;
        const nh=ya+hitS*(.92+.16*(rState/2147483647));
        bHit[q]=nh;next[q]=nh<bSp[q]?nh:bSp[q];
      }
    }else{
      const mi=u++%bmvLen,mv=bmv[mi],sp=mv.spread,ka=mv.spec?M.stats.spa:M.stats.atk,idx=ze*bmvLen+mi;
      if(sp){
        let write=0;
        for(let i=0;i<aliveLen;i++){
          const c=alive[i];
          let base=c.incoming?.[idx];
          if(base===undefined){
            base=dmgF(M.level,mv.pw,ka,mv.spec?c.st.spd:c.st.def)*mv.stab*eff(mv.type,c.types);
            if(c.incoming)c.incoming[idx]=base;
          }
          rState=rState*16807%2147483647;
          const Mt=round406(base*(.85+.15*(rState/2147483647))*spreadX*bossK);
          c.hp=c.hp>Mt?c.hp-Mt:0;
          if(!c.hp){c.ko=ya;next[c.slot406]=Infinity}
          else alive[write++]=c;
        }
        aliveLen=write;
      }else{
        rState=rState*16807%2147483647;
        const pickIdx=floor406((rState/2147483647)*aliveLen),c=alive[pickIdx];
        let base=c.incoming?.[idx];
        if(base===undefined){
          base=dmgF(M.level,mv.pw,ka,mv.spec?c.st.spd:c.st.def)*mv.stab*eff(mv.type,c.types);
          if(c.incoming)c.incoming[idx]=base;
        }
        rState=rState*16807%2147483647;
        const Mt=round406(base*(.85+.15*(rState/2147483647))*bossK);
        c.hp=c.hp>Mt?c.hp-Mt:0;
        if(!c.hp){
          c.ko=ya;next[c.slot406]=Infinity;
          aliveLen--;
          for(let i=pickIdx;i<aliveLen;i++)alive[i]=alive[i+1];
        }
      }
      _e=ya+Ee;
    }
  }
  const allKo=aliveLen===0;const got=Te._got564?Te._got564[ze]:Te.slice(1,ze+1).reduce((a,s)=>a+(s.g||0),0),rb=Te._rb564?Te._rb564[ze]:Te.slice(1,ze+1).reduce((a,s)=>a+(s.rb||0),0);
  return {step:ze,pct:W/M.hp,dmg:J,allKo,dur:allKo?last:riposteS,got,rb,moves:ce.map(c=>c.mv.key),hpMax:ce.map(c=>c.max)}};
B.stepName=(step,taste)=>{const s=steps(taste)[step];if(!s)return '';const R=['I','II','III','IV','V','VI','VII','VIII','IX','X'];return s.r?'等阶'+R[Math.floor(s.r)-1]+(s.r%1?'+':''):'Lv.'+s.lv};
// 每天的随机种子不同：拿 n 天的日期算一遍，给中位数和最差/最好
const DAYS=n=>{const o=[];const t0=Date.UTC(2026,0,1);for(let i=0;i<n;i++)o.push(new Date(t0+i*86400000).toISOString().slice(0,10));return o};
B.todayResult=(team,boss,taste,shb,day,attempt=1,prepared)=>{
  const p=B.plan(team,{day,boss,taste,attempt},shb,undefined,prepared);
  if(!p)return null;
  const med=p.step+1-p.pct;
  return {day,attempt,med,lo:med,hi:med,dmg:p.dmg,medStep:p.step,loStep:p.step,hiStep:p.step,allKo:+p.allKo,got:p.got,rb:p.rb,dur:p.dur};
};
B.spread=(team,boss,taste,shb,n=24)=>{const r=DAYS(n).map(day=>B.plan(team,{day,boss,taste},shb)).filter(Boolean);if(!r.length)return null;
  const st=r.map(x=>x.step+(1-x.pct)).sort((a,b)=>a-b),dm=r.map(x=>x.dmg).sort((a,b)=>a-b);const q=(a,p)=>a[Math.min(a.length-1,Math.floor(p*(a.length-1)+.5))];const mid=k=>r.map(x=>x[k]).sort((a,b)=>a-b)[r.length>>1];
  return {med:q(st,.5),lo:st[0],hi:st[st.length-1],dmg:q(dm,.5),medStep:Math.floor(q(st,.5)),loStep:Math.floor(st[0]),hiStep:Math.floor(st[st.length-1]),allKo:r.filter(x=>x.allKo).length/r.length,got:mid('got'),rb:mid('rb'),dur:mid('dur')}};
// 选 10 只：先按「单打一下的伤害 × 耐打程度」挑 20 个候选，再在候选里两两换人，按 n 天的平均档位（含当前档打掉的比例）找最好的一队
B.best=(boss,taste,mons,shb,o={})=>{if(!X||!X.bosses[boss])return null;const size=X.cfg.TEAM,M0=bossAt(boss,0,taste);
  // Only the HP and knockout time mutate. Keep templates local to this search.
  const pool=mons,prepared=new Map();
  const sc=pool.map(m=>{const c=unit(m,shb,M0.types);if(!c)return null;c.hits=[];c.incoming=[];prepared.set(m,c);const q=c.cat==='atk'?M0.stats.def:M0.stats.spd;const d=dmgF(c.L,c.mv.power,c.st[c.cat],q)*c.stab*Math.max(.25,eff(c.mv.type,M0.types));
    const tough=c.hp*Math.min(c.st.def,c.st.spd);return {m,v:d*Math.sqrt(tough)}}).filter(Boolean).sort((a,b)=>b.v-a.v);
  if(o.rankOnly)return sc.map(x=>x.m);
  // 0.4.1.6：必须是游戏真能编进去的队（同一只/超级进化/单一形态/莱希拉姆×焰白酋雷姆 等见 evLegal）
  const cand=sc.slice(0,o.cand||20).map(x=>x.m);if(!cand.length)return null;let team=[];for(const x of sc){const c=x.m;if(team.length>=size)break;if(evLegal([...team,c]))team.push(c)}if(!team.length)team=cand.slice(0,1);const N=o.days||8;
  const scores=new Map(),ids=new Map(pool.map((x,i)=>[x,i]));
  const score=t=>{if(o.deadline&&Date.now()>o.deadline-350)throw Error('timeout');const key=t.map(m=>ids.get(m)).join(',');
    if(scores.has(key))return scores.get(key);
    const s=o.today?B.todayResult(t,boss,taste,shb,o.today,o.attempt,prepared):B.spread(t,boss,taste,shb,N);
    const v=!s?-1:o.today?s.med:s.med+s.lo*0.25+s.dmg*1e-9;
    scores.set(key,v);return v};let best=score(team);
  const initial=team;
  function improve(cand){
  for(let round=0;round<3;round++){let imp=false;for(let i=0;i<team.length;i++)for(const c of cand){if(team.includes(c))continue;const t=team.slice();t[i]=c;if(!evLegal(t))continue;const s=score(t);if(s>best+1e-9){best=s;team=t;imp=true}}if(!imp)break}
  if(o.today){
    for(let round=0;round<2;round++){
      const start=team;
      for(let i=0;i<start.length;i++)for(let j=i+1;j<start.length;j++){
        const trial=start.slice();[trial[i],trial[j]]=[trial[j],trial[i]];
        const value=score(trial);if(value>best){best=value;team=trial}
      }
      if(start===team)break;
    }
  }
  }
  improve(cand);
  if(o.today&&cand.length===14&&team.length===size){
    const fallback=team,baseline=best;
    try{
      team=initial;best=score(team);
      improve(sc.slice(0,32).map(x=>x.m));
      if(best<=baseline){team=fallback;best=baseline}
      const random=rng(311);
      for(let k=0;k<96;k++){
        const t=team.slice();
        for(let j=0;j<2+k%5;j++){
          const a=Math.floor(random()*size),b=Math.floor(random()*size);
          [t[a],t[b]]=[t[b],t[a]];
        }
        const v=score(t);if(v>best){team=t;best=v}
      }
    }catch(e){
      if(e.message!=='timeout')throw e;
      team=fallback;best=baseline;
    }
  }
  return {team,res:o.today?B.todayResult(team,boss,taste,shb,o.today,o.attempt,prepared):B.spread(team,boss,taste,shb,o.final||24)}};
// 0.2.9.5：技能禁用最优解（只对宝可方块有用）。
// 源码：普通战斗、首领、团体战、地下每次出招都用 jn() 按真实能力和对手的防御/特防挑伤害最高的技能，禁用只会少一个选择；
// 宝可方块用 bestMoveAgainst()：按种族值（不看口味）× 命中 × 属性挑，不看首领的防御/特防，命中也不影响方块伤害，所以可能挑到不是最痛的那招。
function cubeDmg(u,mv,M){const cat=mv[2]==='spec'?'spa':'atk';const s=X.sp[u.m.i];return dmgF(u.L,mv[3],u.st[cat],cat==='atk'?M.stats.def:M.stats.spd)*(s[1].includes(mv[1])?1.5:1)*Math.max(.25,eff(mv[1],M.types))}
B.rate433=(m,boss,taste,shb)=>{
  const M=bossAt(boss,0,taste),u=unit(m,shb,M.types);
  if(!u)return null;
  return key=>{
    const move=MD.mv.find(x=>x[0]===key);
    return move?steps(taste).map((_,i)=>cubeDmg(u,move,bossAt(boss,i,taste))):null;
  };
};
B.banAdvice=(mons,shb,o={})=>{if(!X||!MD)return [];const bosses=Object.keys(X.bosses).map(Number);const Ms=bosses.map(b=>({b,M:bossAt(b,0,'atk'),t:X.bosses[b].t}));const out=[];
  for(const m of mons){const u0=unit({...m,b:null},shb,Ms[0].t);if(!u0)continue;const lv=u0.L;
    const cand=[];const row=MD.learn[m.i]||[];for(let j=0;j<row.length;j+=2){const mv=MD.mv[row[j+1]];if(row[j]<=lv&&!mv[5]&&mv[3]>0&&!cand.includes(mv))cand.push(mv)}if(cand.length<2)continue;
    // Rank each move once for this opponent. Stable ties follow learn order.
    // When only status/ignored moves remain, retain the original fallback.
    const [stats,types]=X.sp[m.i];
    const ignored=row.some((mi,j)=>j%2&&row[j-1]<=lv&&MD.mv[mi][5]&&MD.mv[mi][3]>0);
    const ranks=Ms.map(x=>{
      const moves=cand.map(mv=>{
        const raw=mv[3]*mv[4]/100*(types.includes(mv[1])?1.5:1);
        const stat=mv[2]==='phys'?stats[1]:stats[3];
        return {key:mv[0],power:raw*eff(mv[1],x.t)*stat,base:raw*stat,dmg:cubeDmg(u0,mv,x.M)};
      });
      const fallback=moves.slice().sort((a,b)=>b.base-a.base);
      return {moves:moves.sort((a,b)=>b.power-a.power),fallback,max:Math.max(...moves.map(v=>v.dmg))};
    });
    const score=ban=>{
      let t=0;
      for(const {moves,fallback,max} of ranks){
        let p=moves.find(v=>!ban.includes(v.key));
        if(!p&&!ignored)p=moves[0];
        if(p&&p.power<=0)p=fallback.find(v=>!ban.includes(v.key))||fallback[0];
        if(p&&max>0)t+=p.dmg/max;
      }
      return t/Ms.length;
    };
    let S=[],sv=score(S);for(let it=0;it<6;it++){let bk=null,bv=sv;for(const mv of cand){if(S.includes(mv[0]))continue;const v=score([...S,mv[0]]);if(v>bv+1e-9){bv=v;bk=mv[0]}}if(!bk)break;S.push(bk);sv=bv}
    const cur=(m.b||[]).filter(k=>cand.some(mv=>mv[0]===k));const cv=score(cur);const name=k=>{const mv=MD.mv.find(x=>x[0]===k);return mv&&mv[6]||k};
    if(sv-cv>0.02)out.push({u:m.u,i:m.i,rec:S,recZh:S.map(name),cur,curZh:cur.map(name),add:S.filter(k=>!cur.includes(k)).map(name),drop:cur.filter(k=>!S.includes(k)).map(name),now:cv,best:sv,none:score([])})}
  return out.sort((a,b)=>(b.best-b.now)-(a.best-a.now))};
G.PCB=B})(typeof self!=='undefined'?self:window);
