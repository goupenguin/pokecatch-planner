/* 对战塔：按游戏源码 a.Tower / CONFIG.TOWER（src-live/app.js）真实规则，从第 1 层起跑完整模拟与耗时估算。
   真实规则要点：
   - 解锁：丰缘联盟后；每周同一座塔（weekKey = 当周周一 UTC 日期）
   - 每层对手 3 只：本周双属性主题池（非传说/幻/宝宝、已完全进化、图鉴号≤已开地区），种子 week|floor|f
   - 等级 floor(50+(层-1)*1.5) 封顶 100；每 10 层首领 +3 级，并从种族值最高 8 只里抽
   - 阶数：a.Tower.ae() 曲线 [[35,0],[65,3],[85,6],[160,15]]，35 层及以前严格返回 0（首领不 +2）；35 层后首领 +2 点，均分到 3 只；超过 5×3 的点数每点全能力 ×1.1
   - 我方：a.Tower.me() 自动读取电脑箱+地下通道全员（不含培育屋与外区锁定），按六维总和 Y(m)=hp+atk+def+spa+spd+spe 降序排列，再按 FORMS.single||id 去重保留最强一只（不截断、玩家不能自选或重排开局 6 只）；每层上场 Lv≥层等级-10 的前 6 只有血成员，层间不回血
   - 伤害：LEVEL_GAP 1.06、会心 1/24×1.5、乱数期望 0.925、训练家对手伤害 ×0.9；血量 ×min(2.5,1+1.5*Lv/100)*1.1
   - 耗时：每下招 ACTION_MS=2800 记入塔内 ms；墙钟按 ×4 速度 SPEED_PACE（默认 2.5，卡洛斯预览开时为 6）折算
   只读存档副本，纯计算。数据：bloc.json / moves.json / species.json / evo.json。 */
(function(G){'use strict';
const T={};
const SK=['hp','atk','def','spa','spd','spe'];
const R={
  SIZE:3,TEAM:6,MARGIN:10,
  LEVEL_START:50,LEVEL_STEP:1.5,LEVEL_MAX:100,
  BOSS_EVERY:10,BOSS_LEVEL:3,BOSS_TOP:8,
  THEME_FLOORS:10,MAX_DEX:721,
  RANKS:{CURVE:[[35,0],[65,3],[85,6],[160,15]],BOSS:2,OVER_PT:.1,RANK_MAX:5,RANK_STAT:1.15},
  GAP:1.06,CRIT:1/24,CRITX:1.5,FOE_DMG:.9,
  HPMAX:2.5,HPSC:1.5,HPB:1.1,
  ACTION_MS:2800,SPEED_PACE:2.5,SPEED_PACE_KALOS:6,
  WEEK0:Date.parse('2026-10-19')
};
T.RULES=R;
T.TYPES=['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
T.ZH={normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
const BABY=new Set([172,173,174,175,236,238,239,240,298,360,406,433,438,439,440,446,447,458]);
const LEG_MYTH=new Set([144,145,146,150,151,243,244,245,249,250,251,377,378,379,380,381,382,383,384,385,386,480,481,482,483,484,485,486,487,488,489,490,491,492,493,494,638,639,640,641,642,643,644,645,646,647,648,649,716,717,718,719,720,721]);
const EV_SB=new Set([386,479,487,492,493,641,642,645,646,648,649,720]);
const singleOf=id=>{const b=id>=1000?Math.floor(id/100):id;return EV_SB.has(b)?b:0};
const speciesKey=id=>singleOf(id)||id;
// 对战塔实际合法规则：a.Tower.re() 只按 singleOf(id)||id 去重（不应用 teamApart）
const legal=team=>{const ks=new Set();for(let i=0;i<team.length;i++){const k=speciesKey(team[i].i);if(ks.has(k))return false;ks.add(k)}return true};
T.legal=legal;

let X=null,MD=null,SP=null,EV=null;
let POOL={},EVOLVES_BY_DEX={},MOVE_CACHE=new Map();
const FOES=new Map();
T.set=(bloc,moves,species,evo)=>{X=bloc;MD=moves;SP=species&&species.sp||species||{};EV=evo||{from:{}};POOL={};EVOLVES_BY_DEX={};MOVE_CACHE=new Map();FOES.clear()};
T.ready=()=>!!(X&&MD);

const fnv=s=>{let h=2166136261;const str=String(s);for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);return h>>>0};
const rng=seed=>{let r=seed%2147483647||1;return()=>(r=r*16807%2147483647)/2147483647};
const shuffle=(arr,rand)=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}return a};

T.weekKey=(ms=Date.now())=>{const d=new Date(ms);const wd=(d.getUTCDay()+6)%7;return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-wd)).toISOString().slice(0,10)};
T.levelOf=f=>Math.min(R.LEVEL_MAX,Math.floor(R.LEVEL_START+(f-1)*R.LEVEL_STEP));
T.isBoss=f=>f%R.BOSS_EVERY===0;
// 严格对齐游戏源码 a.Tower.ae()：35 层及以前直接 return 0（首领绝不 +2）
T.rankPtsOf=(f,boss)=>{
  const c=R.RANKS.CURVE;
  if(f<=c[0][0])return 0;
  let i=c.findIndex(([x])=>x>=f);
  if(i<0)i=c.length-1;
  const [x0,y0]=c[i-1],[x1,y1]=c[i];
  return Math.max(0,Math.floor(y0+(f-x0)*(y1-y0)/(x1-x0)))+(boss?R.RANKS.BOSS:0);
};
T.ranksOf=(pts,n)=>{const cap=n*R.RANKS.RANK_MAX;const x=Math.min(pts,cap);return{ranks:Array.from({length:n},(_,i)=>Math.floor(x/n)+(i<x%n?1:0)),statMult:1+R.RANKS.OVER_PT*Math.max(0,pts-cap)}};
T.themeOf=(floor,week)=>{const wa=R.THEME_FLOORS,xa=T.TYPES.length/2,Xe=floor-1,Da=Math.floor(Xe/(wa*xa));const qe=shuffle(T.TYPES,rng(fnv(week+'|'+Da)));const l=Math.floor(Xe%(wa*xa)/wa);return[qe[2*l],qe[2*l+1]]};

function evolvesSet(maxDex){
  let ev=EVOLVES_BY_DEX[maxDex];
  if(ev)return ev;
  ev=new Set();
  for(const [to,arr] of Object.entries(EV.from||{}))if(+to<=maxDex)for(const x of arr)ev.add(+x.from);
  return EVOLVES_BY_DEX[maxDex]=ev;
}
function poolOf(theme,maxDex){
  const k=theme[0]+'|'+theme[1]+'|'+maxDex;
  if(POOL[k])return POOL[k];
  const evolves=evolvesSet(maxDex),t0=theme[0],t1=theme[1];
  const ids=[];
  for(const ks in X.sp){
    const id=+ks;
    if(id>maxDex||LEG_MYTH.has(id)||BABY.has(id)||evolves.has(id))continue;
    const types=X.sp[ks][1];
    if(!types||(types[0]!==t0&&types[1]!==t0&&types[0]!==t1&&types[1]!==t1))continue;
    ids.push(id);
  }
  return POOL[k]=ids;
}
T.poolOf=(theme,maxDex)=>poolOf(theme,maxDex).slice();

const bst=id=>{const b=X.sp[id]&&X.sp[id][0];return b?b[0]+b[1]+b[2]+b[3]+b[4]+b[5]:0};
function floorTeam(week,floor,maxDex){
  const k=week+'|'+floor+'|'+maxDex;
  let v=FOES.get(k);if(v)return v;
  const theme=T.themeOf(floor,week),boss=T.isBoss(floor),rand=rng(fnv(week+'|floor|'+floor));
  let ids=poolOf(theme,maxDex);
  if(boss)ids=ids.slice().sort((a,b)=>bst(b)-bst(a)).slice(0,R.BOSS_TOP);
  const picked=shuffle(ids,rand).slice(0,R.SIZE);
  const lv=Math.min(R.LEVEL_MAX,T.levelOf(floor)+(boss?R.BOSS_LEVEL:0));
  const {ranks,statMult}=T.ranksOf(T.rankPtsOf(floor,boss),Math.max(1,picked.length));
  v={floor,theme,boss,level:lv,statMult,team:picked.map((id,i)=>ranks[i]?[id,lv,ranks[i]]:[id,lv])};
  if(FOES.size>8000)FOES.clear();
  FOES.set(k,v);return v;
}
T.floorOf=(week,floor,maxDex)=>floorTeam(week,floor,maxDex);

function eff(t,types){
  const row=X.tc[t];if(!row)return 1;
  let e=1;
  for(let i=0;i<types.length;i++){const v=row[types[i]];if(v!=null)e*=v}
  return e;
}
const tmult=(ta,k)=>{if(!ta||k==='hp')return 1;const n=+((ta.up||{})[k]||0);return 1+X.teff[Math.min(X.teff.length-1,Math.max(0,Math.floor(n)))]-(k===ta.h?X.dis:0)};
function stats(id,lv,mult,taste){
  const b=X.sp[id][0];
  const hp=Math.floor((Math.floor(2*b[0]*lv/100)+lv+10)*mult);
  const atk=Math.floor((Math.floor(2*b[1]*lv/100)+5)*mult*tmult(taste,'atk'));
  const def=Math.floor((Math.floor(2*b[2]*lv/100)+5)*mult*tmult(taste,'def'));
  const spa=Math.floor((Math.floor(2*b[3]*lv/100)+5)*mult*tmult(taste,'spa'));
  const spd=Math.floor((Math.floor(2*b[4]*lv/100)+5)*mult*tmult(taste,'spd'));
  const spe=Math.floor((Math.floor(2*b[5]*lv/100)+5)*mult*tmult(taste,'spe'));
  const max=Math.floor(hp*Math.min(R.HPMAX,1+R.HPSC*lv/100)*R.HPB);
  return {hp,atk,def,spa,spd,spe,max,sum:hp+atk+def+spa+spd+spe};
}
function moves(id,lv,ban){
  const hasBan=ban&&ban.length>0;
  if(!hasBan){
    const ck=(id<<7)|lv;
    let c=MOVE_CACHE.get(ck);
    if(c)return c;
    const row=MD.learn[id]||[];c=[];
    for(let j=0;j<row.length;j+=2){if(row[j]>lv)continue;const mv=MD.mv[row[j+1]];if(!mv||mv[5]||!(mv[3]>0))continue;c.push(mv)}
    if(MOVE_CACHE.size>8192)MOVE_CACHE.clear();
    MOVE_CACHE.set(ck,c);return c;
  }
  const row=MD.learn[id]||[],bs=new Set(ban),out=[];
  for(let j=0;j<row.length;j+=2){if(row[j]>lv)continue;const mv=MD.mv[row[j+1]];if(!mv||mv[5]||!(mv[3]>0)||bs.has(mv[0]))continue;out.push(mv)}
  return out.length?out:moves(id,lv,null);
}
const CRIT_F=1+R.CRIT*(R.CRITX-1);
function hit(a,d,mvs,mul){
  let best=0;
  const ta=a.types,td=d.types,lvF=2*a.lv/5+2,gap=Math.pow(R.GAP,a.lv-d.lv),cf=CRIT_F*mul;
  const aAtk=a.st.atk,aSpa=a.st.spa,dDef=d.st.def>1?d.st.def:1,dSpd=d.st.spd>1?d.st.spd:1;
  for(let i=0;i<mvs.length;i++){
    const mv=mvs[i],e=eff(mv[1],td);if(!e)continue;
    const phys=mv[2]==='phys';
    const A=phys?aAtk:aSpa,D0=phys?dDef:dSpd;
    const stab=(ta[0]===mv[1]||ta[1]===mv[1])?1.5:1;
    const base=((lvF*mv[3]*A/D0)/50+2)*stab*e*gap;
    const acc=mv[4]>=100||!mv[4]?1:mv[4]/100;
    const v=(base*0.925>1?base*0.925:1)*cf*acc;
    if(v>best)best=v;
  }
  return best||1;
}

function foeUnit(entry,statMult){
  const id=entry[0],lv=entry[1],rk=Math.min(R.RANKS.RANK_MAX,Math.max(0,+(entry[2]||0)));
  const mult=Math.pow(R.RANKS.RANK_STAT,rk)*(statMult||1);
  return {id,lv,rk,st:stats(id,lv,mult,null),types:X.sp[id][1],mvs:moves(id,lv,null)};
}
function allyUnit(m,shb){
  const lv=Math.min(100,m.l||1),rk=Math.min(R.RANKS.RANK_MAX,Math.max(0,Math.floor(+m.r||0)));
  const mult=(1+(m.s?shb(m):0))*Math.pow(R.RANKS.RANK_STAT,rk);
  return {u:m.u,id:m.i,lv,rk,st:stats(m.i,lv,mult,m.taste),types:X.sp[m.i][1],ban:m.b||null,mvs:null};
}
function allyMoves(a){return a.mvs||(a.mvs=moves(a.id,a.lv,a.ban))}
function duelK(a,foe){
  const am=allyMoves(a);
  return {dA:hit(a,foe,am,1),dE:hit(foe,a,foe.mvs,R.FOE_DMG),eHp:foe.st.max,aFirst:a.st.spe>foe.st.spe?1:a.st.spe<foe.st.spe?0:0.5};
}

// 整趟：层间不回血；每层 3 只对手；懒构楼层 + TypedArray 零分配（单趟实测 ~3ms）
T.run=(units,week,o={})=>{
  const maxDex=o.maxDex||R.MAX_DEX,cap=o.cap||220,nU=units.length;
  if(!nU)return {floor:0,actions:0,ms:0};
  const hp=new Float64Array(nU);
  for(let i=0;i<nU;i++)hp[i]=units[i].st.max;
  const active=new Int32Array(R.TEAM);
  let cleared=0,actions=0;
  for(let f=1;f<=cap;f++){
    const need=T.levelOf(f)-R.MARGIN;
    let nAct=0;
    for(let i=0;i<nU&&nAct<R.TEAM;i++)if(hp[i]>0&&units[i].lv>=need)active[nAct++]=i;
    if(!nAct)return {floor:cleared,actions,ms:actions*R.ACTION_MS};
    let ai=0;
    const foes=floorTeam(week,f,maxDex);
    const fTeam=foes.team;
    for(let fi=0;fi<fTeam.length;fi++){
      const foe=foeUnit(fTeam[fi],foes.statMult);
      let eh=foe.st.max;
      while(true){
        while(ai<nAct&&hp[active[ai]]<=0)ai++;
        if(ai>=nAct)return {floor:cleared,actions,ms:actions*R.ACTION_MS};
        const ix=active[ai],a=units[ix];
        const dA=hit(a,foe,allyMoves(a),1),dE=hit(foe,a,foe.mvs,R.FOE_DMG);
        const nA=Math.ceil(eh/dA),nE=Math.ceil(hp[ix]/dE);
        const first=a.st.spe>=foe.st.spe;
        const win=first?nA<=nE:nA<nE;
        if(win){
          const foeHits=first?nA-1:nA;
          hp[ix]-=foeHits*dE;if(hp[ix]<1)hp[ix]=0;
          actions+=nA+foeHits;break;
        }
        const done=first?nE:nE-1;
        eh-=done*dA;actions+=done+nE;hp[ix]=0;
      }
    }
    cleared=f;
  }
  return {floor:cleared,actions,ms:actions*R.ACTION_MS};
};

T.wallMs=(gameMs,pace)=>Math.round(gameMs/Math.max(1e-6,pace||R.SPEED_PACE));
T.fmtMs=ms=>{const s=Math.max(0,Math.round(ms/1000));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;if(h)return h+' 小时 '+m+' 分';if(m)return m+' 分 '+r+' 秒';return r+' 秒'};

// 真实游戏阵容构建（a.Tower.me()）：箱子+地下全员按六维总和 Y(m) 降序排，再按 singleOf(id)||id 去重（不截断、不重排）
T.rosterOf=(mons,shb)=>{
  const list=[];
  for(let i=0;i<mons.length;i++){
    const m=mons[i];
    if(!m||!X.sp[m.i]||!MD.learn[m.i])continue;
    if(m.w==='pension')continue;
    const a=allyUnit(m,shb);
    list.push({m,a,y:a.st.sum});
  }
  list.sort((x,y)=>(y.y-x.y)||(y.a.lv-x.a.lv)||(y.a.rk-x.a.rk));
  const seen=new Set(),out=[];
  for(let i=0;i<list.length;i++){
    const k=speciesKey(list[i].m.i);
    if(seen.has(k))continue;
    seen.add(k);out.push(list[i]);
  }
  return out;
};
T.dedupe=(mons,shb)=>{
  if(shb&&T.ready())return T.rosterOf(mons,shb).map(x=>x.m);
  const best=new Map();
  for(const m of mons){const k=speciesKey(m.i);const cur=best.get(k);if(!cur){best.set(k,m);continue}
    const score=x=>(x.l||0)*1000+(x.r||0)*100+(x.s?10:0);if(score(m)>score(cur))best.set(k,m)}
  return [...best.values()];
};

T.evalTeam=(team,shb,o={})=>{
  const week=o.week||T.weekKey(),us=team.map(m=>allyUnit(m,shb)),r=T.run(us,week,o);
  const pace=o.pace||R.SPEED_PACE;
  return {floor:r.floor,actions:r.actions,ms:r.ms,wallMs:T.wallMs(r.ms,pace),week,theme:T.themeOf(1,week)};
};

// P-10 L2：严格照游戏源码 a.Tower.me() 真实规则单次模拟（全员含地下按六维总和自动排序，单次实测 ~3ms）
T.best=(mons,shb,o={})=>{
  if(!T.ready())return null;
  const week=o.week||T.weekKey(),maxDex=o.maxDex||R.MAX_DEX,pace=o.pace||R.SPEED_PACE,cap=o.cap||220;
  const full=T.rosterOf(mons,shb);
  if(!full.length)return null;
  const units=full.map(x=>x.a);
  const r=T.run(units,week,{maxDex,cap});
  const head=full.slice(0,Math.min(R.TEAM,full.length));
  const wallMs=T.wallMs(r.ms,pace);
  return {
    week,team:head.map(x=>x.m.u),ids:head.map(x=>x.m.i),roster:full.map(x=>x.m.u),
    floor:r.floor,ms:r.ms,wallMs,actions:r.actions,theme:T.themeOf(1,week),
    pace,maxDex,bench:Math.max(0,full.length-head.length),autoOrder:true
  };
};
T._ally=allyUnit;T._foe=foeUnit;T._duel=duelK;T._floor=floorTeam;
G.PCT=T})(typeof self!=='undefined'?self:(typeof window!=='undefined'?window:globalThis));
