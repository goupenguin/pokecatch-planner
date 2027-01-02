/* 宝可方块首领：照游戏源码 BlocBoss.plan()（app.6f04d2f87f.js）逐行移植。10 只、150 秒、打掉的血量和打到第几档，不是输赢。
   同一天、同一场次、同一支队伍（按顺序）结果是固定的：游戏用「日期|队伍编号（第二次追加 |2）」做随机种子。只读，不碰游戏。数据来自 data/bloc.json（从游戏里导出）。 */
(function(G){'use strict';
let X=null;const SK=['hp','atk','def','spa','spd','spe'];
const B={};
const K581=G.PCPCombatCore569||null;
// VX581: 共享活动编队规则/哈希/PRNG/口味曲线由 combat-core569.js 单源提供（独立加载时保留轻量兜底）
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
B.legal=team=>{
  const n=team.length;
  if(n>10)return false;
  for(let i=0;i<n;i++){
    const u=team[i].u;
    if(u==null)continue;
    const su=String(u);
    for(let j=i+1;j<n;j++){const uj=team[j].u;if(uj!=null&&String(uj)===su)return false}
  }
  return evLegal(team);
};
// 0.4.23 方块线：游戏选队框只从 S.mons 里挑（U().allowed 只排除连动存档另一边），培育屋和地下打工里的不在 S.mons，不能上；糖果工厂进行中的本体仍在 S.mons，可以上
B.available453=m=>!m.link89&&(!m.w||m.w==='box'||m.w==='team'||m.w==='candy')&&!String(m.u).startsWith('f:');
B.pool=mons=>(mons||[]).filter(B.available453);
// Send at most four ordered rosters to the worker. The catalog contains no
// usable player IDs. Each entry has to resolve to a real available individual.
B.references846=(eg,boss)=>{
  const refs=new Map();
  for(const tier of [eg,eg?.allMega]){
    for(const team of [tier?.bloc?.[boss],tier?.proof846?.bloc?.[boss]?.alternative]){
      if(team?.length===10)refs.set(JSON.stringify(team),team);
    }
  }
  return [...refs.values()];
};
B.rivals846=(refs,ranked)=>{
  if(!refs?.length)return [];
  const wanted=new Map();
  for(const team of refs)for(const [i,s] of team)wanted.set(i*2+s,null);
  for(const row of ranked){
    const m=row.m||row,k=m.i*2+Number(!!m.s);
    if(wanted.get(k)===null&&m.u!=null&&B.available453(m))wanted.set(k,m);
  }
  return refs.map(team=>team.map(([i,s])=>wanted.get(i*2+s)))
    .filter(team=>team.length===10&&team.every(Boolean)&&B.legal(team));
};
// 游戏 loot()：每打空一档给当天口味的宝可方块 g 个，彩虹宝可方块 rb 个；全口味日分到 5 种颜色
B.ITEM=K581?.TASTE_ITEM||{atk:'红色宝可方块',def:'黄色宝可方块',spa:'蓝色宝可方块',spd:'绿色宝可方块',spe:'粉红色宝可方块',all:'所有颜色宝可方块',rb:'彩虹宝可方块'};
const stages=new Map(),searches689=new Map(),boxes739=new Map();
// Only the block calculator needs this table. Validate before publishing
// any rows so a corrupt update cannot damage the previous working dataset.
function expandBest(d){
  if(!('bestRefs879' in d))return;
  const fail=()=>{throw Error('方块招式表损坏')};
  if(d.bestRefs879!==1||!d.best||!d.sp||!Array.isArray(d.tk)||!d.tk.length||!Array.isArray(d.moves))fail();
  const ids=Object.keys(d.sp),best=Object.create(null);
  if(ids.length!==Object.keys(d.best).length)fail();
  for(const id of ids){
    const row=d.best[id];
    if(!Number.isSafeInteger(+id)||String(+id)!==id)fail();
    if(!Array.isArray(row)||row.length!==d.tk.length)fail();
    const out=best[id]=[];
    for(const entry of row){
      if(Number.isInteger(entry)){
        if(entry<0||entry>=out.length||!Array.isArray(row[entry]))fail();
        out.push(out[entry]);
      }else{
        if(!Array.isArray(entry)||!entry.length||entry.length%2)fail();
        for(let i=0;i<entry.length;i+=2){
          if(!Number.isSafeInteger(entry[i])||entry[i]<0||i&&entry[i]<=entry[i-2]||
             !Number.isSafeInteger(entry[i+1])||!d.moves[entry[i+1]])fail();
        }
        out.push(entry);
      }
    }
  }
  d.best=best;
  delete d.bestRefs879;
}
B.set=d=>{
  // calc.js may already have cached a client-specific copy. Unpack the
  // selected table, or the copy still contains numbers in place of moves.
  if(K581?.bloc736)d=K581.bloc736(d,modern736);
  expandBest(d);
  boxes739.clear();searches689.clear();stages.clear();X=d;X._tk={};d.tk.forEach((k,i)=>X._tk[k]=i);X._mv={};X._bmv={};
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
const fnv=K581?.fnv1a||(s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0});
const rng=K581?.pmRng||(seed=>{let r=seed%2147483647||1;return()=>(r=r*16807%2147483647)/2147483647});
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
const tcurve=K581?.tasteCurve||(n=>{const o=Math.min(Math.max(+n||0,0),25)/25;return 0.2*((1-0.4)*(1-(1-o)**2)+0.4*o)});
const tmult=(ta,k)=>K581?K581.tasteMult(ta,k,X.dis):(!ta||k==='hp'?1:1+tcurve((ta.up||{})[k]||0)-(k===ta.h?X.dis:0));
B.tasteMult=tmult;
// 一只宝可梦在这个玩法里的能力：游戏 statsOf / maxHp（不在冒险区域里时，血量乘 HP_BOOST）
// 0.2.9.5：带「禁用技能」时按游戏 Game.bestMoveAgainst（源码 gs）逐行照搬来挑技能；没禁用就用预先算好的表（两者结果一样）
let MD=null,modern736=false,adjusted736=new Set();
B.useClient736=snap=>{
  const modern=snap?.client640===true;
  if(modern===modern736)return;
  modern736=modern;
  if(X)B.set(X);
  if(MD)B.setMoves(MD);
};
B.setMoves=d=>{
  boxes739.clear();searches689.clear();
  MD=K581?.moveData736?K581.moveData736(d,modern736):d;
  MD._L={};
  adjusted736=new Set();
  // The historical best-move table is still valid for unchanged rows.
  // Revisit only the updated learnsets, move power and revised species.
  if(modern736&&K581?.moveData736){
    const old=K581.moveData736(MD,false);
    for(const [id,list] of Object.entries(MD.learn)){
      if(list!==old.learn[id]||list.some((mi,j)=>j%2&&MD.mv[mi]!==old.mv[mi]))adjusted736.add(+id);
    }
    for(const id of [184,289,308,660])adjusted736.add(id);
  }
};
B.movesReady=()=>!!MD;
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
  const La=(1+(m.s?shb(m):0))*(1+(modern736&&m.god736||0))*X.rs**rk;const st={};SK.forEach((k,i)=>{st[k]=k==='hp'?Math.floor((Math.floor(2*s[0][0]*lv/100)+lv+10)*La):Math.floor((Math.floor(2*s[0][i]*lv/100)+5)*La*tmult(m.taste,k))});
  const hp=Math.floor(st.hp*Math.min(X.hlm,1+X.hls*lv/100)*X.hpb);
  const br=X.best[m.i]&&X.best[m.i][X._tk[btypes.join('/')]];let mi=null;if(br)for(let j=0;j<br.length;j+=2){if(br[j]<=lv)mi=br[j+1];else break}
  let mv=mi==null?null:X.moves[mi];if(MD&&(m.b?.length||adjusted736.has(+m.i))){const p=pick(m.i,lv,m.b,btypes);mv=p?[p[0],p[1],p[2],p[3]]:null}if(!mv)return null;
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
const B_HIT575=new Float64Array(10),B_SP575=new Float64Array(10),B_NEXT575=new Float64Array(10),B_HP575=new Int32Array(10),B_ALV575=new Int32Array(10),B_STG575=new Int32Array(10),B_HB575=new Float64Array(10);
const B_HITS_PTR575=new Array(10),B_IN_PTR575=new Array(10),B_CE575=new Array(10);
const fnvPreCache575=new Map();
function fnvTeam575(dayStr,team,attempt){
  let h=fnvPreCache575.get(dayStr);
  if(h===undefined){
    h=2166136261;
    for(let i=0;i<dayStr.length;i++)h=Math.imul(h^dayStr.charCodeAt(i),16777619);
    h=Math.imul(h^124,16777619); // '|'
    if(fnvPreCache575.size>64)fnvPreCache575.clear();
    fnvPreCache575.set(dayStr,h);
  }
  for(let i=0;i<team.length;i++){
    if(i>0)h=Math.imul(h^44,16777619); // ','
    const u=String(team[i].u);
    for(let j=0;j<u.length;j++)h=Math.imul(h^u.charCodeAt(j),16777619);
  }
  if(attempt>1){
    h=Math.imul(h^124,16777619);
    const a=String(attempt);
    for(let j=0;j<a.length;j++)h=Math.imul(h^a.charCodeAt(j),16777619);
  }
  return h>>>0;
}
B.plan=(team,day,shb,seed,prepared,skipLegal=false,light575=false)=>{if(!team.length||!skipLegal&&!B.legal(team))return null;const pe=X.cfg,boss=day.boss,taste=day.taste;
  let rState=(seed??fnvTeam575(day.day,team,day.attempt))%2147483647||1;
  const ne=team.length,Te=steps(taste),teLen=Te.length,teLast=teLen-1;
  const sKey=boss+'|'+taste;
  let sRows=stages.get(sKey);if(!sRows)stages.set(sKey,sRows=[]);
  let ze=0,M=sRows[0]??=compileStage(boss,0,taste),W=M.hp,J=0,last=0;
  const ce=ne<=10?B_CE575:new Array(ne);
  const bmv=X._bmv[boss],bmvLen=bmv.length;
  const bHit=ne<=10?B_HIT575:new Float64Array(ne);
  const bSp=ne<=10?B_SP575:new Float64Array(ne);
  const next=ne<=10?B_NEXT575:new Float64Array(ne);
  const hpArr=ne<=10?B_HP575:new Int32Array(ne);
  const aliveIdx=ne<=10?B_ALV575:new Int32Array(ne);
  const stgArr=ne<=10?B_STG575:new Int32Array(ne);
  const hbArr=ne<=10?B_HB575:new Float64Array(ne);
  const hitsPtr=ne<=10?B_HITS_PTR575:new Array(ne);
  const inPtr=ne<=10?B_IN_PTR575:new Array(ne);
  const hitS=pe.HIT_S,spS=pe.SPECIAL_S,spX=pe.SPECIAL_X,teamK=pe.TEAM_K,bossK=pe.BOSS_K,spreadX=pe.SPREAD_X,riposteS=pe.RIPOSTE_S;
  for(let i=0;i<ne;i++){
    const m=team[i],c=prepared?.get(m);
    let u0;
    if(!c){u0=unit(m,shb,M.types);if(!u0)return null;hitsPtr[i]=null;inPtr[i]=null}
    else if(!c.hits){u0={...c};hitsPtr[i]=null;inPtr[i]=null}
    else{
      if(!c.hits575||c.hits575Key!==sKey){
        c.hits575=new Float64Array(teLen).fill(-1);
        c.in575=new Float64Array(teLen*bmvLen).fill(-1);
        c.hits575Key=sKey;
      }
      u0=c;hitsPtr[i]=c.hits575;inPtr[i]=c.in575;
    }
    ce[i]=u0;hpArr[i]=u0.max;stgArr[i]=-1;aliveIdx[i]=i;
    const h=.3+i*hitS/ne,s=spS*(.35+.65*i/ne);
    bHit[i]=h;bSp[i]=s;next[i]=h<s?h:s;
  }
  const Ee=pe.BOSS_S/(taste==='spe'?1+pe.LIKE:1);
  const invM=1/2147483647,critCut=2147483647/16,mFac=spreadX*bossK;
  let rLo,rHi,rS;
  rLo=Math.imul(rState&0xffff,16807);rHi=Math.imul(rState>>>16,16807);rS=(rLo+((rHi&0x7fff)<<16)+(rHi>>>15))>>>0;rState=(rS&0x7fffffff)+(rS>>>31);
  let _e=Ee,u=((rState*invM)*bmvLen)|0;
  let aliveLen=ne;
  for(let it=0;it<2e4&&aliveLen;it++){
    let ya=_e,q=-1;
    if(ne===10){
      let t;
      t=next[0];if(t<ya){ya=t;q=0}
      t=next[1];if(t<ya){ya=t;q=1}
      t=next[2];if(t<ya){ya=t;q=2}
      t=next[3];if(t<ya){ya=t;q=3}
      t=next[4];if(t<ya){ya=t;q=4}
      t=next[5];if(t<ya){ya=t;q=5}
      t=next[6];if(t<ya){ya=t;q=6}
      t=next[7];if(t<ya){ya=t;q=7}
      t=next[8];if(t<ya){ya=t;q=8}
      t=next[9];if(t<ya){ya=t;q=9}
    }else{
      for(let i=0;i<ne;i++)if(next[i]<ya){ya=next[i];q=i}
    }
    if(ya>=riposteS)break;
    last=ya;
    if(q>=0){
      const isSp=bSp[q]<=bHit[q];
      rLo=Math.imul(rState&0xffff,16807);rHi=Math.imul(rState>>>16,16807);rS=(rLo+((rHi&0x7fff)<<16)+(rHi>>>15))>>>0;rState=(rS&0x7fffffff)+(rS>>>31);
      const we=rState<critCut;
      rLo=Math.imul(rState&0xffff,16807);rHi=Math.imul(rState>>>16,16807);rS=(rLo+((rHi&0x7fff)<<16)+(rHi>>>15))>>>0;rState=(rS&0x7fffffff)+(rS>>>31);
      const Pe=.85+.15*(rState*invM);
      let hb;
      if(stgArr[q]===ze){hb=hbArr[q]}
      else{
        stgArr[q]=ze;
        const h5=hitsPtr[q];
        if(h5){
          hb=h5[ze];
          if(hb<0){
            const a=ce[q],dq=a.cat==='atk'?M.stats.def:M.stats.spd;
            hb=dmgF(a.L,a.mv.power,a.st[a.cat],dq)*a.stab*max406(.25,eff(a.mv.type,M.types));
            h5[ze]=hb;
          }
        }else{
          const a=ce[q],dq=a.cat==='atk'?M.stats.def:M.stats.spd;
          hb=dmgF(a.L,a.mv.power,a.st[a.cat],dq)*a.stab*max406(.25,eff(a.mv.type,M.types));
        }
        hbArr[q]=hb;
      }
      const Ce=(hb*Pe*(we?1.5:1)*(isSp?spX:1)*teamK+.5)|0;
      J+=Ce;let r=Ce;
      while(r>=W&&ze<teLast){r-=W;ze++;M=sRows[ze]??=compileStage(boss,ze,taste);W=M.hp;last=ya}
      W=W>r?W-r:0;
      if(isSp){
        const ns=ya+spS,nh=bHit[q]>ya+1?bHit[q]:ya+1;
        bSp[q]=ns;bHit[q]=nh;next[q]=nh<ns?nh:ns;
      }else{
        rLo=Math.imul(rState&0xffff,16807);rHi=Math.imul(rState>>>16,16807);rS=(rLo+((rHi&0x7fff)<<16)+(rHi>>>15))>>>0;rState=(rS&0x7fffffff)+(rS>>>31);
        const nh=ya+hitS*(.92+.16*(rState*invM));
        bHit[q]=nh;next[q]=nh<bSp[q]?nh:bSp[q];
      }
    }else{
      const mi=u++%bmvLen,mv=bmv[mi],sp=mv.spread,idx=ze*bmvLen+mi;
      if(sp){
        let write=0;
        for(let i=0;i<aliveLen;i++){
          const si=aliveIdx[i],in5=inPtr[si];
          let base=in5?in5[idx]:-1;
          if(base<0){
            const c=ce[si],ka=mv.spec?M.stats.spa:M.stats.atk;
            base=dmgF(M.level,mv.pw,ka,mv.spec?c.st.spd:c.st.def)*mv.stab*eff(mv.type,c.types);
            if(in5)in5[idx]=base;
          }
          rLo=Math.imul(rState&0xffff,16807);rHi=Math.imul(rState>>>16,16807);rS=(rLo+((rHi&0x7fff)<<16)+(rHi>>>15))>>>0;rState=(rS&0x7fffffff)+(rS>>>31);
          const Mt=(base*(.85+.15*(rState*invM))*mFac+.5)|0;
          const nhp=hpArr[si]>Mt?hpArr[si]-Mt:0;
          hpArr[si]=nhp;
          if(!nhp)next[si]=Infinity;
          else aliveIdx[write++]=si;
        }
        aliveLen=write;
      }else{
        rLo=Math.imul(rState&0xffff,16807);rHi=Math.imul(rState>>>16,16807);rS=(rLo+((rHi&0x7fff)<<16)+(rHi>>>15))>>>0;rState=(rS&0x7fffffff)+(rS>>>31);
        const pickIdx=((rState*invM)*aliveLen)|0,si=aliveIdx[pickIdx],in5=inPtr[si];
        let base=in5?in5[idx]:-1;
        if(base<0){
          const c=ce[si],ka=mv.spec?M.stats.spa:M.stats.atk;
          base=dmgF(M.level,mv.pw,ka,mv.spec?c.st.spd:c.st.def)*mv.stab*eff(mv.type,c.types);
          if(in5)in5[idx]=base;
        }
        rLo=Math.imul(rState&0xffff,16807);rHi=Math.imul(rState>>>16,16807);rS=(rLo+((rHi&0x7fff)<<16)+(rHi>>>15))>>>0;rState=(rS&0x7fffffff)+(rS>>>31);
        const Mt=(base*(.85+.15*(rState*invM))*bossK+.5)|0;
        const nhp=hpArr[si]>Mt?hpArr[si]-Mt:0;
        hpArr[si]=nhp;
        if(!nhp){
          next[si]=Infinity;
          aliveLen--;
          for(let i=pickIdx;i<aliveLen;i++)aliveIdx[i]=aliveIdx[i+1];
        }
      }
      _e=ya+Ee;
    }
  }
  const allKo=aliveLen===0;const got=Te._got564?Te._got564[ze]:Te.slice(1,ze+1).reduce((a,s)=>a+(s.g||0),0),rb=Te._rb564?Te._rb564[ze]:Te.slice(1,ze+1).reduce((a,s)=>a+(s.rb||0),0);
  if(light575)return {step:ze,pct:W/M.hp,dmg:J,allKo,dur:allKo?last:riposteS,got,rb};
  const moves=new Array(ne),hpMax=new Array(ne);
  for(let i=0;i<ne;i++){moves[i]=ce[i].mv.key;hpMax[i]=ce[i].max}
  return {step:ze,pct:W/M.hp,dmg:J,allKo,dur:allKo?last:riposteS,got,rb,moves,hpMax}};
B.stepName=(step,taste)=>{const s=steps(taste)[step];if(!s)return '';const R=['I','II','III','IV','V','VI','VII','VIII','IX','X'];return s.r?'等阶'+R[Math.floor(s.r)-1]+(s.r%1?'+':''):'Lv.'+s.lv};
// 每天的随机种子不同：拿 n 天的日期算一遍，给中位数和最差/最好
const DAYS=n=>{const o=[];const t0=Date.UTC(2026,0,1);for(let i=0;i<n;i++)o.push(new Date(t0+i*86400000).toISOString().slice(0,10));return o};
B.todayResult=(team,boss,taste,shb,day,attempt=1,prepared)=>{
  const p=B.plan(team,{day,boss,taste,attempt},shb,undefined,prepared,false,true);
  if(!p)return null;
  const med=p.step+1-p.pct;
  return {day,attempt,med,lo:med,hi:med,dmg:p.dmg,medStep:p.step,loStep:p.step,hiStep:p.step,allKo:+p.allKo,got:p.got,rb:p.rb,dur:p.dur};
};
B.spread=(team,boss,taste,shb,n=24)=>{const r=DAYS(n).map(day=>B.plan(team,{day,boss,taste},shb)).filter(Boolean);if(!r.length)return null;
  const st=r.map(x=>x.step+(1-x.pct)).sort((a,b)=>a-b),dm=r.map(x=>x.dmg).sort((a,b)=>a-b);const q=(a,p)=>a[Math.min(a.length-1,Math.floor(p*(a.length-1)+.5))];const mid=k=>r.map(x=>x[k]).sort((a,b)=>a-b)[r.length>>1];
  return {med:q(st,.5),lo:st[0],hi:st[st.length-1],dmg:q(dm,.5),medStep:Math.floor(q(st,.5)),loStep:Math.floor(st[0]),hiStep:Math.floor(st[st.length-1]),allKo:r.filter(x=>x.allKo).length/r.length,got:mid('got'),rb:mid('rb'),dur:mid('dur')}};
// 选 10 只：先按「单打一下的伤害 × 耐打程度」挑 20 个候选，再在候选里两两换人，按 n 天的平均档位（含当前档打掉的比例）找最好的一队
// In an isolated overnight worker the same immutable snapshot is used for
// the advice, the picker and the other tastes. Only reuse base stats and
// learned moves for the current boss. Rank, order and rolls depend on taste.
const nightUnits689=new WeakMap();
function units689(box,boss){
  if(!box)return new Map();
  const previous=nightUnits689.get(box);
  if(previous?.boss===boss&&previous.data===X&&previous.moves===MD&&previous.modern===modern736)return previous.units;
  const units=new Map();
  nightUnits689.set(box,{boss,data:X,moves:MD,modern:modern736,units});
  return units;
}
// An ordered damage ranking can start with many mutually exclusive forms.
// Fill by legality alone, without running a battle for each rejected member.
function openingTeam(rows,member){
  const size=X.cfg.TEAM;
  function fill(team,ordinaryOnly){
    for(const row of rows){
      if(team.length===size)break;
      const m=member(row);
      if(ordinaryOnly&&evKeyNum575(m)<0)continue;
      if(B.legal([...team,m]))team.push(m);
    }
    return team;
  }
  const first=fill([],false);
  // A Mega can displace both colours of its base. If needed, give ordinary
  // slots priority, then add compatible special forms in their original order.
  if(first.length<size&&first.some(m=>evKeyNum575(m)<0)){
    const alternate=fill(fill([],true),false);
    if(alternate.length>first.length)return alternate;
  }
  return first;
}
B.shortlist=(ranked,limit)=>{
  const out=ranked.slice(0,limit);
  if(ranked.length>limit)for(const m of openingTeam(ranked,m=>m))if(!out.includes(m))out.push(m);
  return out;
};
B.best=(boss,taste,mons,shb,o={})=>{if(!X||!X.bosses[boss])return null;const size=X.cfg.TEAM,M0=bossAt(boss,0,taste);
  // The worker receives fresh objects on every message. An exact combat
  // input match can skip rebuilding and sorting all units. Save positions,
  // not monster references, and keep separate slots for current/returning.
  let boxKey;
  if(o.today&&o.owner&&!o.rankOnly&&!o.box689){
    boxKey=JSON.stringify([o.owner,o.today,o.attempt??1,boss,taste,o.cand||20,o.refs846,mons.map(m=>{
      const t=m.taste,u=t?.up;
      return [m.u,m.i,m.l,m.r,m.b,!!m.s,modern736&&m.god736,m.s&&X.sp[m.i]?shb(m):0,
        t?.h,u?.atk||0,u?.def||0,u?.spa||0,u?.spd||0,u?.spe||0];
    })]);
    const hit=boxes739.get(boxKey);
    if(hit){
      if(o.deadline&&Date.now()>o.deadline-350)throw Error('timeout');
      return {team:hit.ids.map(i=>mons[i]),res:{...hit.res}};
    }
  }
  function remember(team,res){
    if(boxKey&&res){
      if(boxes739.size>=2)boxes739.delete(boxes739.keys().next().value);
      boxes739.set(boxKey,{ids:team.map(m=>mons.indexOf(m)),res:{...res}});
    }
    return {team,res};
  }
  const pool=mons,prepared=units689(o.box689,boss);
  const sc=pool.map(m=>{
    let c=prepared.get(m);
    if(!c){
      c=unit(m,shb,M0.types);if(!c)return null;
      c.hits=[];c.incoming=[];prepared.set(m,c);
    }
    const q=c.cat==='atk'?M0.stats.def:M0.stats.spd;const d=dmgF(c.L,c.mv.power,c.st[c.cat],q)*c.stab*Math.max(.25,eff(c.mv.type,M0.types));
    const tough=c.hp*Math.min(c.st.def,c.st.spd);return {m,v:d*Math.sqrt(tough)}}).filter(Boolean).sort((a,b)=>b.v-a.v);
  if(o.rankOnly)return sc.map(x=>x.m);
  // 0.4.1.6：必须是游戏真能编进去的队（同一只/超级进化/单一形态/莱希拉姆×焰白酋雷姆 等见 evLegal）
  const cand=sc.slice(0,o.cand||20).map(x=>x.m);if(!cand.length)return null;
  let team=openingTeam(sc,x=>x.m);
  const N=o.days||8;
  // Only these ranked candidates plus the legal starting lineup can enter
  // this search. If the box changed outside that boundary, a shortlist hit
  // still avoids replaying the winning team.
  const extended=!!o.today&&cand.length===14&&team.length===size;
  const rivals=o.today?B.rivals846(o.refs846,sc):[];
  let key689,short689,partial689=false;
  if(o.today&&o.owner){
    short689=extended?sc.slice(0,32).map(x=>x.m):cand.slice();
    for(const m of team)if(!short689.includes(m))short689.push(m);
    for(const t of rivals)for(const m of t)if(!short689.includes(m))short689.push(m);
    key689=JSON.stringify([o.owner,o.today,o.attempt??1,boss,taste,cand.length,extended,
      rivals.map(t=>t.map(m=>short689.indexOf(m))),
      team.map(m=>short689.indexOf(m)),short689.map(m=>{
        const c=prepared.get(m);
        return [m.u,m.i,!!m.s,c.L,c.st,c.max,c.mv,c.stab];
      })]);
    const hit=searches689.get(key689);
    if(hit){
      if(o.deadline&&Date.now()>o.deadline-350)throw Error('timeout');
      return remember(hit.ids.map(i=>short689[i]),{...hit.res});
    }
  }
  const scores=new Map(),ids=new Map(pool.map((x,i)=>[x,i]));
  const score=t=>{if(o.deadline&&Date.now()>o.deadline-350)throw Error('timeout');const key=t.map(m=>ids.get(m)).join(',');
    if(scores.has(key)){
      const cached=scores.get(key);
      return o.today?cached?.med??-1:cached;
    }
    const s=o.today?B.todayResult(t,boss,taste,shb,o.today,o.attempt,prepared):B.spread(t,boss,taste,shb,N);
    const v=!s?-1:o.today?s.med:s.med+s.lo*0.25+s.dmg*1e-9;
    scores.set(key,o.today?s:v);return v};let best=score(team);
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
  if(extended){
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
      partial689=true;team=fallback;best=baseline;
    }
  }
  // Compare complete teams after the normal search so a catalog candidate
  // cannot displace the original result unless it actually performs better.
  if(!partial689)for(const t of rivals){
    const v=score(t);
    if(v>best+1e-9){best=v;team=t}
  }
  // The winning ordered team was already played with this day and attempt.
  const res=o.today?scores.get(team.map(m=>ids.get(m)).join(',')):B.spread(team,boss,taste,shb,o.final||24);
  if(key689&&!partial689&&res){
    if(searches689.size>=6)searches689.delete(searches689.keys().next().value);
    searches689.set(key689,{ids:team.map(m=>short689.indexOf(m)),res:{...res}});
  }
  return partial689?{team,res}:remember(team,res);
};
// 方块禁招建议比较多名方块首领的平均相对伤害，不代表其他玩法的胜率。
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
