/* 计算部分：地下模拟、首领配队、练级时间、超级石时间表。纯函数，只读数据。 */
(function(G){
'use strict';
const C={};
const D={}; // 数据
// Static indices are shared by all jobs in a long-lived worker.
let bossIndex=new Map(), shinyForms174=new Map(),dexMemo174=null,effMat569=null;
// The user-script builder also embeds this self-contained decoder.
function decodeGrid748(raw,levels){
  const delta=atob(raw),width=delta.length/levels;
  if(!Number.isInteger(levels)||levels<1||!Number.isInteger(width)||width<1)throw Error('地下数据损坏');
  const grid=new Uint8Array(delta.length);
  for(let x=0,j=0;x<width;x++)for(let i=x,v=0;i<grid.length;i+=width)grid[i]=v+=delta.charCodeAt(j++);
  return grid;
}
function decodeGrid765(raw,cfg){
  if(typeof raw!=='string'||raw.charCodeAt(0)!==33||!Array.isArray(cfg)||cfg.length<3)throw Error('地下数据损坏');
  const lo=cfg[0],hi=cfg[1],levels=cfg.length-2;
  if(!Number.isInteger(lo)||!Number.isInteger(hi)||lo<0||hi>255||lo>hi)throw Error('地下数据损坏');
  const zz=[];
  for(let p=1;p<raw.length;){
    const c1=raw.charCodeAt(p++);
    if(c1<35||c1>126||c1===92)throw Error('地下数据损坏');
    let v=c1-35-(c1>92?1:0);
    if(v>=88){
      if(p>=raw.length)throw Error('地下数据损坏');
      const c2=raw.charCodeAt(p++);
      if(c2<35||c2>126||c2===92)throw Error('地下数据损坏');
      v=88+(v-88)*91+(c2-35-(c2>92?1:0));
      if(v>255)throw Error('地下数据损坏');
    }
    zz.push(v);
  }
  const width=zz.length/levels;
  if(!Number.isInteger(width)||width<1)throw Error('地下数据损坏');
  const grid=new Uint8Array(zz.length);
  for(let x=0,j=0;x<width;x++){
    let prev=hi;
    for(let q=0;q<levels;q++){
      let pred;
      if(q===0)pred=hi;
      else if(prev===hi||prev===lo)pred=prev;
      else{pred=prev+cfg[q+2];if(pred<lo)pred=lo;else if(pred>hi)pred=hi}
      const z=zz[j++],d=(z&1)?(256-((z+1)>>1)):(z>>1),v=(pred+d)&255;
      grid[q*width+x]=v;prev=v;
    }
  }
  return grid;
}
function unpackTables748(d){
  if(d?.ug?.grid748!==undefined&&d.ug.grid748!==1)throw Error('地下数据格式不支持');
  if(d?.ug?.grid765!==undefined){
    const cfg=d.ug.grid765,qLen=d.ug.Q?.length;
    if(d.ug.grid748!==undefined||!Array.isArray(cfg)||!Number.isInteger(qLen)||qLen<1||cfg.length!==qLen+2||
      !cfg.every(v=>Number.isInteger(v)&&Math.abs(v)<=255)||cfg[2]!==0||cfg[0]<0||cfg[1]>255||cfg[0]>cfg[1])throw Error('地下数据格式不支持');
  }
  const boss=d?.boss,p=boss?.cand;
  if(p?.planes765!==undefined){
    const fail=()=>{throw Error('首领数据损坏')};
    if(p.planes748!==undefined||p.planes765!==1||!Array.isArray(p.ids)||!Array.isArray(boss.bosses)||!Array.isArray(p.ex))fail();
    const width=boss.bosses.length,n=p.ids.length*width;
    if(!n||n>1<<20||typeof p.d!=='string'||p.d.length!==n*5)fail();
    const dStr=p.d,dig=new Uint8Array(n*5);
    for(let i=0;i<dStr.length;i++){
      const c=dStr.charCodeAt(i);
      if(c<35||c>126||c===92)fail();
      dig[i]=c-35-(c>92?1:0);
    }
    // The modern battle engine usually needs none of the legacy rows.
    // Validate every digit and escape before publishing. Only materialize the
    // individual rows actually read. Enumeration, assignment and clones retain
    // the same plain-object interface as raw hot-update JSON.
    const extra=new Map();
    for(let k=0;k<n;k++){
      if(dig[k+3*n]!==90||dig[k+4*n]!==90)continue;
      const v=p.ex[extra.size];
      if(!Number.isSafeInteger(v)||v<8280||v>0xffffff)fail();
      extra.set(k,v);
    }
    if(extra.size!==p.ex.length)fail();
    const cand={};
    for(let i=0;i<p.ids.length;i++){
      const id=p.ids[i];
      if(typeof id!=='string'||!Number.isSafeInteger(+id)||+id<=0||String(+id)!==id||Object.hasOwn(cand,id))fail();
      const publish=value=>{
        Object.defineProperty(cand,id,{value,writable:true,enumerable:true,configurable:true});
        return value;
      };
      Object.defineProperty(cand,id,{enumerable:true,configurable:true,set:publish,get(){
        const row=new Array(width);
        for(let j=0,k=i*width;j<width;j++,k++){
          const u0=dig[k]+91*dig[k+n]+8281*dig[k+2*n];
          const u1=dig[k+3*n]+91*dig[k+4*n];
          row[j]=[u0/1e6,(u1===8280?extra.get(k):u1)/100];
        }
        return publish(row);
      }});
    }
    boss.cand=cand;
    return;
  }
  if(p?.planes748===undefined)return;
  const fail=()=>{throw Error('首领数据损坏')};
  if(p.planes748!==1||!Array.isArray(p.ids)||!Array.isArray(boss.bosses))fail();
  const width=boss.bosses.length,n=p.ids.length*width;
  if(!n||n>1<<20||typeof p.bytes!=='string'||p.bytes.length!==n*8)fail();
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(p.bytes):atob(p.bytes),cand={};
  if(bytes.length!==n*6)fail();
  const read=typeof bytes==='string'?
    i=>bytes.charCodeAt(i)+256*bytes.charCodeAt(i+n)+65536*bytes.charCodeAt(i+n*2):
    i=>bytes[i]+256*bytes[i+n]+65536*bytes[i+n*2];
  for(let i=0;i<p.ids.length;i++){
    const id=p.ids[i];
    if(typeof id!=='string'||!Number.isSafeInteger(+id)||+id<=0||String(+id)!==id||Object.hasOwn(cand,id))fail();
    const row=cand[id]=new Array(width);
    for(let j=0,k=i*width;j<width;j++,k++)row[j]=[read(k)/1e6,read(k+3*n)/100];
  }
  boss.cand=cand;
}
// Runtime entry points validate a complete dataset before publishing it.
// Standalone grid benchmarks can still explicitly load just the grid tables.
C.validateCombat=d=>{
  unpackTables748(d);
  const {moves,bloc,species}=d;
  const fail=part=>{throw Error('战斗参数缺失或损坏 · '+part)};
  if(!moves?.mv?.length||!moves.learn||!bloc?.sp||!bloc.tc||!species?.sp||!species.regions)fail('招式或属性');
  for(const move of moves.mv)if(!move?.[0]||!move[1]||!['phys','spec'].includes(move[2])||!(move[3]>0)||!(move[4]>0))fail('招式');
  for(const id of Object.keys(species.sp)){
    const stats=bloc.sp[id]?.[0],row=moves.learn[id];
    if(stats?.length!==6||!stats.every(n=>Number.isFinite(n)&&n>0)||!bloc.sp[id][1]?.length)fail('属性 #'+id);
    if(!Array.isArray(row)||(!row.length&&id!=='132')||row.length%2)fail('招式 #'+id);
    for(let j=0;j<row.length;j+=2)if(!Number.isFinite(row[j])||!moves.mv[row[j+1]])fail('招式 #'+id);
  }
  if(d.ug){
    const r=d.ug.rules;
    if(![r?.LV0,r?.STEP,r?.CAMP,r?.GUARD_EVERY,r?.GUARD_MULT,r?.FOE_RANKS?.FROM,r?.FOE_RANKS?.EVERY,r?.FOE_RANKS?.AFTER,r?.RANK_MAX,r?.RANK_STAT,r?.EXTRA_FIGHTS?.FROM,r?.EXTRA_FIGHTS?.TO,r?.EXTRA_FIGHTS?.MAX,r?.FOE_DAMAGE].every(Number.isFinite))fail('地下规则');
    for(const b of C.UG_THEMES){
      const set=d.ug.biomes?.[b];
      if(!set?.wild?.length||!set.guards?.length||!set.cand||[...set.wild,...set.guards].some(id=>!species.sp[id]))fail('地下对手 '+b);
    }
  }
};
C.setData=d=>{
  unpackTables748(d);
  panelTiers=null;
  lastPlan590=null;
  if(['bloc','moves','species','taste','evo','live','story'].some(k=>k in d&&d[k]!==D[k]))leagueMemo689=null;
  if(['bloc','moves','species','taste','evo','live','farm','xp','story'].some(k=>k in d&&d[k]!==D[k]))storyCache.clear();
  const changeCombat=['bloc','moves','boss','taste','species','evo'].some(k=>k in d&&d[k]!==D[k]);
  if(changeCombat)resetBossCaches();
  if(changeCombat||d.ug&&d.ug!==D.ug)resetUgEngCaches();
  Object.assign(D,d);if(d.boss)bossIndex=new Map(d.boss.bosses.map((id,i)=>[+id,i]));
  if(d.moves||d.bloc)syncMoves736();
  if(d.bloc?.tc)effMat569=G.PCPCombatCore569?.buildEffMatrix?G.PCPCombatCore569.buildEffMatrix(d.bloc.tc):null;
  if(d.species){
    // The ordinary regional dex also recognises Unown letters. The stat
    // counter only merges IDs explicitly listed in FORMS.LIST.
    shinyForms174=new Map(d.species.shinyForms251||(d.species.forms||[]).filter(([id])=>!(id>=20101&&id<=20127)&&id!==90025&&id!==90125&&id!==90225));
    dexMemo174=null;
  }};
// One table for profile feeding, party ETA, pension, and route costs.
const YELLOW=Object.freeze([98,91,85,79,73,67]);
const RED615=Object.freeze([null,null,96,89,83,77]);
// A natural finish costs zero rare candies. Round a half candy down.
const ORANGE759=Object.freeze(YELLOW.map((level,r)=>Math.ceil((level+(RED615[r]??100))/2)));
C.YELLOW=YELLOW;
C.RED615=RED615;
C.ORANGE759=ORANGE759;
const candyNames=['big','xl','m','s','rare'];
C.candyText=dose=>candyNames.map((key,index)=>dose[key]?['特大','XL','M','S','神奇糖果'][index]+'×'+dose[key]:'').filter(Boolean).join(' → ');
// Reserve both candidates against the same stock, including intermediate rank resets.
C.trainingPrice172=function(team,snap,reserve=0){
  const rules=C.candyRules(snap);
  if(rules?.cap!==100||!snap.items)return null;
  // The same individual may improve more than one mode. Never merge by species.
  if(team.length>1){
    const seen=new Set();
    team=team.filter(m=>m.u==null||!seen.has(String(m.u))&&seen.add(String(m.u)));
  }
  const out={big:0,xl:0,m:0,s:0,rare:0,short:0,missing:0};
  const left=Object.fromEntries(candyNames.map(k=>[k,candyCount(snap.items[k==='rare'?'rare-candy':'exp-candy-'+k])]));
  left.rare=Math.max(0,left.rare-Math.max(0,Math.floor(+reserve||0)));
  const gems=snap.under?.gems;
  if(team.length===1){
    const m=team[0];
    if(m.r<5){
      const keys=gems&&D.species?.sp&&rankKeys735(m,D,snap);
      out.missing=keys?.length?Math.max(0,rankNeed726(m)-keys.reduce((v,k)=>v+candyCount(gems[k]),0)):null;
    }
  }else if(team.some(m=>m.r<5)){
    const plan=C.rankPlan726(team,gems,D,snap);
    out.missing=plan?.missing??null;
    if(plan?.rows.some(row=>row.manual))out.split726=plan.rows.map(row=>row.manual||'');
  }
  for(const m of team){
    for(let r=m.r;r<=5;r++){
      const at=r===m.r?{l:m.l,x:m.x||0,r}:{l:5,x:0,r};
      const line=Math.max(YELLOW[r],at.l,100-left.rare);
      let need=C.candyXpTo(at,line,rules);
      const dose=C.candyFill550(need,left,rules);
      for(const k of xpKeys429){
        left[k]-=dose[k];out[k]+=dose[k];need=Math.max(0,need-dose[k]*rules.amount[k]);
      }
      out.short+=need;out.rare+=100-line;left.rare-=100-line;
    }
  }
  return out;
};
const candyCount=value=>Number.isSafeInteger(+value)&&value>0?+value:0;
const candyGrowth=(40**(1/13))**(1/8);
const candyBase=Array.from({length:100},(_,level)=>Math.floor(.8*Math.pow(level,2.4)+10)*candyGrowth**Math.max(0,level-10)*3);
const chapterCaps=[20,24,30,38,46,54,62,70,75,83,88,93,95,100,18,24,30,38,46,54,0,62,66,70,75,83,88,93,95,100,100,18,22,27,32,37,42,47,52,57,62,67,72,83,88,93,95,100,18,22,27,32,37,42,47,52,57,62,67,72,83,88,93,95,100,100,18,22,27,32,38,43,48,55,58,63,70,83,88,93,95,100,100,100,18,22,27,32,37,42,47,52,57,62,67,72,83,88,93,95,100,100];
const champions={13:'Maître',29:'Maître Johto',30:'Légende',47:'Maître Hoenn',64:'Maître Sinnoh',82:'Maître Unys',100:'Maître Kalos'};
C.candyRules=(snap,data=D)=>{
  const chapters=data.live?.ch,front=snap.story?.unlocked,open=new Set(['kanto',...(snap.travelTo||[])]);
  if(snap.linkSide||!chapters?.[front]||!Array.isArray(snap.travelTo)||chapterCaps[front]==null)return null;
  let index=front,cap=100;
  while(index>0&&!open.has(chapters[index][1]))index--;
  const region=chapters[index][1],mult=region==='kanto'?1:C.REGION_XP[region];
  if(!mult)return null;
  for(index=front;index<chapterCaps.length;index++){
    if(!chapterCaps[index]||!open.has(chapters[index][1])||champions[index]&&snap.story.badges?.includes(champions[index]))continue;
    cap=chapterCaps[index];break;
  }
  const amount={};
  for(const [key,base,badges] of [['big',1e6,8],['xl',25e4,6],['m',15e3,3],['s',1e3,0]]){
    const ace=14+8*badges,weight=Math.floor(.8*Math.pow(ace,2.4)+10)*candyGrowth**(ace-10);
    amount[key]=Math.round(base*.6*(weight*mult)/weight);
  }
  return {region,mult,cap,amount};
};
// Pension points use the same XP costs, but a linked game gates each
// recipient by its own region while the XP multiplier follows the frontier.
C.pensionRules528=(s,data=D)=>{
  if(!s.linkSide){
    const rules=C.candyRules(s,data);
    return rules?{mult:rules.mult,capFor:()=>rules.cap}:null;
  }
  const chapters=data.live?.ch,front=s.story?.unlocked;
  if(!chapters?.[front]||chapterCaps[front]==null)return null;
  const region=s.linkSide==='from'?s.penFrom528:chapters[front][1];
  if(!region||region!=='kanto'&&!C.REGION_XP[region])return null;
  const caps=new Map();
  for(let i=front;i<chapterCaps.length;i++){
    const reg=chapters[i]?.[1];
    if(!reg||caps.has(reg)||!chapterCaps[i]||champions[i]&&s.story.badges?.includes(champions[i]))continue;
    caps.set(reg,chapterCaps[i]);
  }
  return {mult:C.regionXpMult(region),capFor:m=>{
    const reg=m.towerRegion||m.reg||(m.link89?s.towerInput?.to:'kanto');
    return caps.get(reg==='kanto2'?'johto':reg)??100;
  }};
};
const candyCost=(level,rank,rules)=>Math.floor(candyBase[level]*rules.mult*1.5**rank);
const xpTables=new Map();
function candyTable429(rank,rules){
    const key=rules.mult+':'+rank;
    let table=xpTables.get(key);
    if(!table){
      table=new Float64Array(101);
      for(let level=1;level<100;level++)table[level+1]=table[level]+candyCost(level,rank,rules);
      xpTables.set(key,table);
    }
    return table;
}
C.candyXpTo=(mon,target,rules)=>{
  if(!rules||target>rules.cap)return null;
  if(Number.isInteger(mon.l)&&mon.l>=1&&Number.isInteger(target)&&target>=mon.l&&target<=100){
    const table=candyTable429(mon.r,rules);
    return Math.max(0,table[target]-table[mon.l]-(mon.x||0));
  }
  let need=-(mon.x||0);
  for(let level=mon.l;level<target;level++)need+=candyCost(level,mon.r,rules);
  return Math.max(0,need);
};
C.feedCandy=(state,key,rules)=>{
  if(!rules||state.l>=rules.cap)return false;
  state.x+=key==='rare'?candyCost(state.l,state.r,rules)-state.x:rules.amount[key];
  while(state.l<rules.cap&&state.x>=candyCost(state.l,state.r,rules)){
    state.x-=candyCost(state.l,state.r,rules);state.l++;
  }
  if(state.l>=rules.cap)state.x=0;
  return true;
};
C.bigToMax=(mon,rules)=>{
  if(rules?.cap!==100)return null;
  const state={l:mon.l,x:mon.x||0,r:mon.r};let count=0;
  while(C.feedCandy(state,'big',rules))count++;
  return count;
};
function candyRecipe(mon,start,left,rules){
  const state={l:start,x:start===mon.l?mon.x||0:0,r:mon.r};
  const dose={big:0,xl:0,m:0,s:0,rare:0};
  let best=null;
  while(true){
    const rare=100-state.l;
    // The shared plan minimizes rare candies. Keep only the first dose
    // reaching each level, so partial XP after the last level is not spent.
    if(rare<=left.rare&&best?.until!==state.l){
      best??={};
      best.big=dose.big;best.xl=dose.xl;best.m=dose.m;best.s=dose.s;
      best.rare=rare;best.until=state.l;
    }
    if(!rare)break;
    const gap=candyCost(state.l,state.r,rules)-state.x;
    const big=dose.big<left.big,xl=dose.xl<left.xl;
    let key=big&&(!xl||gap>rules.amount.big&&(dose.big+1)*left.xl<=(dose.xl+1)*left.big)?'big':xl?'xl':null;
    const medium=left.m-dose.m,small=left.s-dose.s;
    if(!key||gap<=rules.amount[key]&&gap<=medium*rules.amount.m+small*rules.amount.s){
      key=medium&&(gap>small*rules.amount.s||gap>=rules.amount.m)?'m':small?'s':null;
    }
    if(!key)break;
    C.feedCandy(state,key,rules);dose[key]++;
  }
  if(!best)return null;
  const units=4*best.big+best.xl;
  const preferred=Math.round(units*left.big/(4*left.big+left.xl||1));
  best.big=Math.max(Math.ceil((units-left.xl)/4),Math.min(preferred,left.big,Math.floor(units/4)));
  best.xl=units-4*best.big;
  const check={l:start,x:start===mon.l?mon.x||0:0,r:mon.r};
  for(const key of candyNames)for(let count=0;count<best[key];count++)if(!C.feedCandy(check,key,rules)){best[key]=count;break}
  return check.l===100&&check.x===0?best:null;
}
C.candyRecipeFor=(mon,start,stock,rules)=>{
  if(!mon||!rules||rules.cap!==100||!stock)return null;
  const left=Object.fromEntries(candyNames.map(key=>[key,candyCount(stock[key])]));
  return candyRecipe(mon,start,left,rules);
};
// Spend whole candies towards the actual target, not just the next level.
// Keep each possible last candy until we know whether the smaller stock
// can close the gap more cheaply. A tie keeps the larger size (15 S = M).
// Four passes at most, independent of the number of candies or levels.
C.candyFill550=(xp,stock,rules)=>{
  const dose={big:0,xl:0,m:0,s:0,rare:0};
  let left=xp,last=-1,waste=Infinity;
  for(let i=0;i<xpKeys429.length&&left>0;i++){
    const key=xpKeys429[i],unit=rules.amount[key],have=stock?candyCount(stock[key]):Infinity;
    if(!(unit>0)||!have)continue;
    const n=Math.min(have,Math.floor(left/unit));
    dose[key]=n;left-=n*unit;
    if(!left)return dose;
    if(n<have&&unit-left<waste){last=i;waste=unit-left}
  }
  if(last>=0){
    dose[xpKeys429[last]]++;
    for(let i=last+1;i<xpKeys429.length;i++)dose[xpKeys429[i]]=0;
  }
  return dose;
};
C.candyToTarget=(mon,target,rules,stock=null)=>{
  if(!mon||!rules||!Number.isInteger(target)||target>rules.cap)return null;
  const lv=Math.max(1,Math.floor(+mon.l||1)),curXp=Math.max(0,Math.floor(+mon.x||0)),rk=Math.max(0,Math.min(5,Math.floor(+mon.r||0)));
  const zero={big:0,xl:0,m:0,s:0,rare:0};
  if(lv>=target)return {done:true,xp:0,target,ideal:{...zero},dose:{...zero},enough:true,endLv:lv,endXp:curXp,shortXp:0};
  const xp=C.candyXpTo({l:lv,x:curXp,r:rk},target,rules);
  if(xp==null)return null;
  if(xp<=0)return {done:true,xp:0,target,ideal:{...zero},dose:{...zero},enough:true,endLv:lv,endXp:curXp,shortXp:0};
  const A=rules.amount||{},ideal=C.candyFill550(xp,null,rules);
  const dose=stock?C.candyFill550(xp,stock,rules):{...zero},st={l:lv,x:curXp,r:rk};
  if(stock){
    for(const key of xpKeys429)if(dose[key])st.x+=dose[key]*A[key];
    while(st.l<rules.cap&&st.x>=candyCost(st.l,st.r,rules)){
      st.x-=candyCost(st.l,st.r,rules);st.l++;
    }
    if(st.l>=rules.cap)st.x=0;
  }
  const enough=st.l>=target;
  const shortXp=enough?0:(C.candyXpTo(st,target,rules)||0);
  return {done:false,xp,target,ideal,dose,enough,endLv:st.l,endXp:st.x,shortXp};
};
const rankGemTiers=new Map();
[
  [10,13,16,19,21,23,25,27,29,32,35,37,39,41,43,46,48,50,52,54,56,58,60,63,66,69,72,74,77,79,81,83,84,86,88,92,95,96,98,100,102,104,109,114,116,118,120,129,161,163,165,167,170,172,173,174,175,177,179,183,187,190,191,193,194,198,200,201,203,204,207,209,215,216,218,220,223,225,228,231,234,235,241,261,263,265,270,273,276,278,285,290,293,296,298,299,300,304,307,309,315,316,318,320,322,324,325,327,328,331,333,335,336,339,341,343,353,355,360,361,363,366,370,396,399,401,403,406,412,415,417,418,422,425,427,431,434,436,438,439,440,449,451,453,456,459,504,506,509,517,519,522,524,527,532,543,546,548,550,551,554,557,559,561,562,568,572,574,577,582,585,588,590,592,595,597,599,605,607,613,616,618,622,624,632,659,661,664,674,677,690,694,708,17201,41201,41202,42201,55001,58501,58502,58503,59201],
  [11,12,14,15,17,18,20,22,24,26,28,30,31,33,34,36,38,40,42,44,45,47,49,51,53,55,57,59,61,62,64,67,68,70,71,73,75,76,78,80,82,85,87,89,90,93,97,99,101,103,105,108,110,111,112,115,117,119,121,122,128,133,162,164,166,168,169,171,178,180,182,184,185,186,188,189,192,195,199,202,205,210,211,217,219,221,222,224,227,230,232,236,262,264,266,267,268,269,271,272,274,275,277,279,280,281,283,284,286,291,292,294,295,297,301,302,303,305,308,310,311,312,313,314,317,319,321,323,326,329,330,332,334,337,338,340,342,344,352,354,356,357,358,359,362,364,365,367,368,369,397,398,400,402,404,405,407,413,414,416,419,420,421,423,424,426,428,429,430,432,433,435,437,441,446,447,450,452,454,455,457,460,461,462,464,465,469,472,473,476,477,478,505,507,508,510,511,513,515,518,520,521,523,525,526,528,533,534,535,536,537,538,539,540,541,542,544,545,547,549,552,553,555,558,560,563,569,573,575,576,578,579,583,584,586,589,591,593,596,598,600,601,602,603,606,608,609,614,617,619,621,623,625,627,629,631,660,662,663,665,666,667,669,670,672,675,676,678,679,680,686,688,691,692,695,709,710,712,714,20101,20102,20103,20104,20105,20106,20107,20108,20109,20110,20111,20112,20113,20114,20115,20116,20117,20118,20119,20120,20121,20122,20123,20124,20125,20126,20127,41301,41302,42101,42301,52101,55501,58601,58602,58603,59301,66601,66602,66603,66604,66605,66606,66607,66608,66609,66610,66611,66612,66613,66614,66615,66616,66617,66618,66619,66901,66902,66903,66904,67001,67002,67003,67004,67601,67602,67603,67604,67605,67606,67607,67608,67609,67801,70151,70181,70801,71001,71002,71003,71151,73021,73031,73081,73101,73191,73231,73341,73541,73591,73621,74281,74601],
  [1,2,3,4,5,6,7,8,9,65,91,94,106,107,113,123,124,125,126,127,130,131,132,134,135,136,137,138,139,140,141,142,143,147,148,149,152,153,154,155,156,157,158,159,160,176,181,196,197,206,208,212,213,214,226,229,233,237,238,239,240,242,246,247,248,252,253,254,255,256,257,258,259,260,282,287,288,289,306,345,346,347,348,349,350,351,371,372,373,374,375,376,387,388,389,390,391,392,393,394,395,408,409,410,411,442,443,444,445,448,458,463,466,467,468,470,471,474,475,479,495,496,497,498,499,500,501,502,503,512,514,516,529,530,531,556,564,565,566,567,570,571,580,581,587,594,604,610,611,612,615,620,626,628,630,633,634,635,636,637,650,651,652,653,654,655,656,657,658,668,671,673,681,682,683,684,685,687,689,693,696,697,698,699,700,701,702,703,704,705,706,707,711,713,715,35101,35102,35103,47901,47902,47903,47904,47905,66801,67101,67102,67103,67104,68101,70031,70061,70062,70091,70651,70941,71101,71102,71103,71271,71301,71421,71811,72081,72121,72141,72291,72481,72541,72571,72601,72821,73061,73731,73761,74451,74481,74751,75311],
  [144,145,146,150,151,243,244,245,249,250,251,377,378,379,380,381,382,383,384,385,386,480,481,482,483,484,485,486,487,488,489,490,491,492,493,494,638,639,640,641,642,643,644,645,646,647,648,649,716,717,718,719,720,721,38601,38602,38603,48701,49201,49301,49302,49303,49304,49305,49306,49307,49308,49309,49310,49311,49312,49313,49314,49315,49316,49317,64101,64201,64501,64601,64602,64801,64901,64902,64903,64904,72001,90025,90125,90225],
  [71501,71502,73801,73811,73821,73831,73841,77191],
].forEach((ids,tier)=>{for(const id of ids)rankGemTiers.set(id,tier)});
// The client chooses the gem tier separately from market value and rarity.
// Never retain a previous tab's rules in a shared worker.
C.gemTier=(id,snap)=>{
  id=+id;
  if(snap?.client640===true){
    if(id===287||id===288)return 1;
    if(id===493||(id>=49301&&id<=49317&&Number.isInteger(id)))return 4;
  }
  return rankGemTiers.get(id);
};
C.gemKeys=(id,data=D,snap)=>{
  const tier=C.gemTier(id,snap);
  if(tier==null)return [];
  return [...new Set((data.species.sp[id]?.t||[]).map(type=>type.toLowerCase()+':'+tier))];
};
const rankNeed726=m=>15-m.r*(m.r+1)/2;
// New catches can still be waiting for the player's choice of type. The
// temporary Normal form cannot reserve gems, even with a full inventory.
const rankKeys735=(m,data,snap)=>m.pickType735?[]:C.gemKeys(m.i,data,snap);
function payGems(kinds,need,gems){
  // Types are fixed across ranks. Reorder only the payment copy for today's balance.
  const keys=kinds.length<2?kinds:kinds.slice().sort((first,second)=>candyCount(gems[second])-candyCount(gems[first]));
  if(keys.reduce((sum,key)=>sum+candyCount(gems[key]),0)<need)return null;
  const pay={};
  for(const key of keys){const used=Math.min(need,candyCount(gems[key]));if(used){pay[key]=used;gems[key]-=used;need-=used}}
  return pay;
}
C.reserveRanks=(mon,gems,data=D,snap)=>reserveRanks735(mon,gems,rankKeys735(mon,data,snap));
function reserveRanks735(mon,gems,keys){
  const paid={};
  let remaining=rankNeed726(mon);
  if(remaining&&!keys.length)return {paid,remaining,missing:null};
  for(let rank=mon.r+1;rank<=5;rank++){
    const split=payGems(keys,rank,gems);
    if(!split)break;
    for(const [key,count] of Object.entries(split))paid[key]=(paid[key]||0)+count;
    remaining-=rank;
  }
  const left=keys.reduce((sum,key)=>sum+candyCount(gems[key]),0);
  return {paid,remaining,missing:Math.max(0,remaining-left)};
}
// Price only upgrades measured on the same dispatch. Two changes to the same
// team are not additive. No writes to inventory, simulated members or results.
const ugGemType106=G.PCPCombatCore569?.TYPE_ZH||{normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
const gemName106=k=>{const [t,r]=k.split(':');return (ugGemType106[t]||t)+'系'+['普通','少见','稀有','传说','至尊'][r]+'宝石'};
// Augmenting paths preserve earlier paid counts while moving flexible payments.
// The underground search needs a complete match. A quote also needs the exact gap.
function matchGemRows726(rows,gems,partial=false){
  const paid=rows.map(()=>({})),left={...gems},holders=new Map();
  function place(i,visited){
    for(const k of rows[i].keys){
      if(visited.has(k)||!gems[k])continue;
      visited.add(k);
      if(!holders.has(k))holders.set(k,[]);
      const owners=holders.get(k);
      if(owners.length<gems[k]){owners.push(i);return true}
      for(let j=0;j<owners.length;j++)if(place(owners[j],visited)){owners[j]=i;return true}
    }
    return false;
  }
  for(let i=0;i<rows.length;i++)for(let n=0;n<rows[i].price;n++)if(!place(i,new Set())){
    if(!partial)return null;
    break;
  }
  for(const [k,list] of holders)for(const i of list){left[k]--;paid[i][k]=(paid[i][k]||0)+1}
  return {left,paid};
}
// Follow the game's default high-stock-first split until that would strand a
// later member. Only then solve the small joint plan and quote manual overrides.
C.rankPlan726=(team,stock,data=D,snap)=>{
  if(!stock||!data.species?.sp)return null;
  const gems={},left={...stock},rows=[];
  let missing=0,flexible=false,conflict=false;
  for(const m of team){
    if(!Number.isInteger(m.r)||m.r<0||m.r>5)return null;
    const price=rankNeed726(m),keys=price?rankKeys735(m,data,snap):[];
    if(price&&!keys.length)return null;
    for(const key of keys)if(!Object.hasOwn(gems,key))gems[key]=left[key]=candyCount(stock[key]);
    const have=keys.reduce((n,k)=>n+left[k],0),lack=Math.max(0,price-have);
    const paid=lack?{}:price?reserveRanks735(m,left,keys).paid:{};
    if(lack){
      if(flexible)conflict=true;
      for(const k of keys)if(left[k]){paid[k]=left[k];left[k]=0}
    }
    rows.push({keys,price,have,paid,missing:lack});
    missing+=lack;
    if(keys.length>1)flexible=true;
  }
  if(!conflict)return {rows,left,missing};
  const exact=matchGemRows726(rows,gems,true);
  const gaps=rows.map((row,i)=>row.price-Object.values(exact.paid[i]).reduce((n,v)=>n+v,0));
  if(!rows.some((row,i)=>gaps[i]<row.missing))return {rows,left,missing};
  for(const [i,row] of rows.entries()){
    const m=team[i],paid=exact.paid[i];
    row.have=row.keys.reduce((n,k)=>n+gems[k],0);
    row.paid=paid;row.missing=gaps[i];
    if(row.missing){for(const [k,v] of Object.entries(paid))gems[k]-=v;continue}
    const budget={...paid},steps=[];
    for(let rank=m.r+1;rank<=5;rank++){
      const auto=payGems(row.keys,rank,{...gems});
      const manual=Object.keys(auto).some(k=>auto[k]>(budget[k]||0));
      const split=manual?payGems(row.keys,rank,{...budget}):auto;
      for(const [k,n] of Object.entries(split)){budget[k]-=n;gems[k]-=n}
      if(manual)steps.push(rank+' 阶手选'+Object.entries(split).map(([k,n])=>gemName106(k)+' × '+n).join('、'));
      (row.steps??=[]).push({rank,split,manual});
    }
    if(steps.length)row.manual=steps.join('，');
  }
  return {rows,left:{...left,...exact.left},missing:gaps.reduce((n,v)=>n+v,0)};
};
C.ugBudget106=(snap,investments,goal,reserve=0,data=D)=>{
  const stock=Object.fromEntries(candyNames.map(k=>[k,candyCount(snap?.items?.[k==='rare'?'rare-candy':'exp-candy-'+k])]));
  reserve=Math.min(stock.rare,candyCount(reserve));
  const available={...stock,rare:stock.rare-reserve};
  const gems=Object.fromEntries(Object.entries(snap?.under?.gems||{}).map(([k,n])=>[k,candyCount(n)]));
  const result={goal,reserve,stock,left:{...stock},gemsLeft:{...gems},picks:[],pending:[],gain:0,checked:0,truncated:false};
  if(!snap||!Array.isArray(investments)||!['direct','legend','mega','win'].includes(goal))return result;
  const rules=C.candyRules(snap,data),byUid=new Map((snap.mons||[]).map(m=>[String(m.u),m]));
  const expKeys=['big','xl','m','s'],xpTotal=rules?expKeys.reduce((v,k)=>v+available[k]*rules.amount[k],0):0;
  function stage(m){
    // need[n] is the XP to reach level 100-n. Rare candies are always last.
    const need=Array.from({length:101-m.l},(_,n)=>C.candyXpTo(m,100-n,rules));
    return {rank:m.r,from:m.l,need};
  }
  const feed=stages=>feedStages429(stages,available,rules,xpTotal);
  const compare=(a,b)=>b.gain-a.gain||String(a.u).localeCompare(String(b.u),'en')||a.kind.localeCompare(b.kind,'en');
  const candidates=[];
  for(const x of investments){
    if(!['rank','level'].includes(x?.kind)||x.u==null||x.bay==null&&x.b==null)continue;
    const gain=x.after?.[goal]-x.before?.[goal],mon=byUid.get(String(x.u)),rank=x.kind==='rank';
    if(!Number.isFinite(gain)||gain<=0||!mon||!Number.isInteger(mon.l)||mon.l<1||mon.l>100||
       !Number.isInteger(mon.r)||mon.r<0||mon.r>5||(rank?mon.r===5:mon.l===100))continue;
    const item={...x,gain,txt:x.txt||((data.species?.sp?.[mon.i]?.n||'#'+mon.i)+(rank?' 升阶再练满':' 练到 100 级'))};
    const lack=[],keys=rank&&data.species?.sp?rankKeys735(mon,data,snap):[],price=rank?mon.r+1:0;
    if(rank){
      const gap=price-keys.reduce((n,k)=>n+(gems[k]||0),0);
      if(mon.pickType735)lack.push('请先选属性');
      else if(!keys.length)lack.push('升阶宝石类型未确认');
      else if(gap>0)lack.push('还差 '+gap+' 颗'+keys.map(gemName106).join('或'));
    }
    if(mon.w&&mon.w!=='box')lack.push('当前外出中');
    const stages=[];
    if(!rules)lack.push('等待培养规则同步');
    else if(rules.cap<100)lack.push('等级上限 '+rules.cap+'，需先解锁 100 级');
    else{
      if(mon.l<100)stages.push(stage(mon));
      if(rank)stages.push(stage({l:5,x:0,r:price}));
      const budget=feed(stages);
      if(budget.lack){lack.push(budget.lack);item.shortXp=budget.shortXp}
    }
    if(lack.length){result.pending.push({...item,cost:lack.join(' · ')});continue}
    candidates.push({item,stages,keys,price,team:x.bay==null?'b:'+x.b:'bay:'+x.bay});
  }
  result.pending.sort(compare);
  const teams=new Map();
  for(const row of candidates.sort((a,b)=>compare(a.item,b.item))){
    if(!teams.has(row.team))teams.set(row.team,[]);
    teams.get(row.team).push(row);
  }
  const groups=[...teams.values()],bound=[0];
  if(groups.length>4){groups.length=4;result.truncated=true}
  for(let i=groups.length-1;i>=0;i--)bound[i]=(bound[i+1]||0)+groups[i][0].item.gain;
  const chosen=[],ids=new Set();
  function search(i,gain){
    if(i===groups.length||gain+bound[i]<=result.gain)return;
    for(const row of groups[i]){
      if(ids.has(String(row.item.u)))continue;
      const total=gain+row.item.gain;
      if(total+(bound[i+1]||0)<=result.gain)break;
      if(result.checked>=4096){result.truncated=true;return}
      result.checked++;
      chosen.push(row);
      const payment=matchGemRows726(chosen,gems);
      const budget=payment&&feed(chosen.flatMap(r=>r.stages));
      if(budget&&!budget.lack){
        if(total>result.gain){
          result.gain=total;result.left={...budget.left,rare:budget.left.rare+reserve};result.gemsLeft=payment.left;
          let cursor=0;
          result.picks=chosen.map((r,j)=>{
            const steps=budget.steps.slice(cursor,cursor+r.stages.length),paid=payment.paid[j];
            cursor+=r.stages.length;
            const parts=steps.map(x=>x.from+'→100 级用 '+C.candyText(x.dose));
            if(r.price)parts.splice(parts.length-1,0,Object.entries(paid).map(([k,n])=>gemName106(k)+'×'+n).join('＋')+'升阶');
            return {...r.item,steps,gems:paid,cost:parts.join(' · ')};
          });
        }
        ids.add(String(row.item.u));search(i+1,total);ids.delete(String(row.item.u));
      }
      chosen.pop();
    }
    search(i+1,gain);
  }
  search(0,0);
  return result;
};
// A full candy gives one level. Spend it on the largest remaining level
// first, then assign whole XP candies across underground upgrades.
function feedStages429(stages,available,rules,xpTotal){
  const expKeys=xpKeys429;
  const rare=stages.map(()=>0);
  let need=stages.reduce((n,s)=>n+s.need[0],0);
  // A rare candy saves the most XP at the highest remaining marginal level.
  function allocate(){
    let best=0,pos=-1;
    for(let i=0;i<stages.length;i++){
      const a=stages[i].need,n=rare[i],diff=a[n]-a[n+1];
      if(diff>best){best=diff;pos=i}
    }
    if(pos<0)return false;
    rare[pos]++;need-=best;return true;
  }
  let leftRare=available.rare;
  while(need>xpTotal&&leftRare>0&&allocate())leftRare--;
  if(need>xpTotal)return {shortXp:need-xpTotal,lack:'还差 '+Math.ceil((need-xpTotal)/rules.amount.big)+' 颗特大经验糖的经验量'};
  const order=stages.map((_,i)=>i).sort((a,b)=>stages[b].need[rare[b]]-stages[a].need[rare[a]]);
  function pack(indices){
    const left={...available},steps=[];
    for(const i of indices){
      const s=stages[i],dose={big:0,xl:0,m:0,s:0,rare:rare[i]};
      const target=s.need[dose.rare];
      let xp=0;
      for(const k of expKeys){
        const n=Math.min(left[k],Math.floor((target-xp)/rules.amount[k]));
        left[k]-=n;dose[k]=n;xp+=n*rules.amount[k];
      }
      if(xp<target){
        const k=['s','m','xl','big'].find(k=>left[k]);
        if(!k)return null;
        left[k]--;dose[k]++;xp+=rules.amount[k];
      }
      // The displayed feed order is big → small. If the last indivisible
      // candy overshot, return smaller candies that would be wasted.
      for(let j=expKeys.length-1;j>=0;j--){
        const k=expKeys[j],n=Math.min(dose[k],Math.floor((xp-target)/rules.amount[k]));
        dose[k]-=n;left[k]+=n;xp-=n*rules.amount[k];
      }
      // An oversized last XP candy may have crossed several levels.
      while(dose.rare&&s.need[dose.rare-1]<=xp)dose.rare--;
      left.rare-=dose.rare;
      steps[i]={from:s.from,rank:s.rank,dose};
    }
    return {left,steps};
  }
  // Whole candies cannot be split. Try both packing orders before using
  // additional rare candies. Each pass consumes one of at most 99 per stage.
  do{
    const plan=pack(order)||(order.length>1&&pack([...order].reverse()));
    if(plan)return plan;
  }while(leftRare-->0&&allocate());
  return {lack:'糖果无法按阶段拆分，请补充经验糖'};
}
const xpKeys429=['big','xl','m','s'];
const xpStock429=(stock,rules)=>xpKeys429.reduce((v,k)=>v+stock[k]*rules.amount[k],0);
C.candyLine429=(plan,m)=>plan.lines[m.r];
C.remainingCandy429=(held,cur,stock,rules)=>{
  if(held.cur.r!==cur.r||cur.l<held.cur.l||cur.l>=100)return null;
  const row={...held.row,start:cur.l},used={};
  for(const k of candyNames){
    used[k]=held.stock[k]-stock[k];
    if(used[k]<0||used[k]>row[k])return null;
    row[k]-=used[k];
  }
  if(used.rare&&xpKeys429.some(k=>row[k]))return null;
  const level=cur.l-used.rare;
  if(level<held.cur.l||used.rare&&cur.x!==0)return null;
  const diff=C.candyXpTo({...held.cur,x:0},level,rules)-(held.cur.x||0);
  const got=xpStock429(used,rules);
  if(used.rare?got<diff||got>=diff+candyCost(level,cur.r,rules):got!==diff+(cur.x||0))return null;
  return row;
};

// Keep one projection per consumer. The save worker never sorts the box.
// The panel can still plan later batches using the remaining stock.
C.partyView429=(snap,positions)=>{
  const wanted=new Set((snap.team||[]).slice(1,6).filter(u=>u!=null)),mons=[];
  // Reuse only indices. Always take fresh rows and check every passenger ID.
  const rows=snap.mons||[];
  if(positions&&positions.length===wanted.size){
    for(const i of positions){
      const m=rows[i];
      if(!m||!wanted.delete(m.u))break;
      mons.push(m);
    }
    if(wanted.size){
      for(const m of mons)wanted.add(m.u);
      mons.length=0;
    }
  }
  if(!mons.length){
    if(positions)positions.length=0;
    if(wanted.size)for(let i=0;i<rows.length;i++){
      const m=rows[i];
      if(wanted.delete(m.u)){mons.push(m);positions?.push(i)}
      if(!wanted.size)break;
    }
  }
  const {team,buddy,travelTo,story,linkSide,items,under}=snap;
  return {seed:snap.seed,team,buddy,travelTo,story,linkSide,items,under,mons,partyOnly429:true,...(snap.client640?{client640:true}:{})};
};
C.smartCandyCache=(mode='yellow')=>{
  let prior,context,plan,source;
  const makePlan=mode==='red'?C.candyPlanRed615:mode==='orange'?C.candyPlanOrange759:null;
  return (snap,data,reserve=0)=>{
    const mons=snap.mons||[];
    const next=JSON.stringify([snap.seed?.id,snap.seed?.since,snap.team,snap.buddy,reserve,snap.partyOnly429,!!snap.client640,snap.travelTo,snap.linkSide,snap.story?.unlocked,snap.story?.badges,
      snap.under?.gems,...candyNames.map(k=>snap.items?.[k==='rare'?'rare-candy':'exp-candy-'+k])]);
    let same=source===data&&plan&&context===next&&prior.length===mons.length;
    for(let i=0;same&&i<mons.length;i++){
      const a=prior[i],b=mons[i];
      same=a.u===b.u&&a.i===b.i&&a.r===b.r&&a.l===b.l&&a.s===b.s&&a.fav===b.fav&&a.w===b.w&&a.pickType735===b.pickType735;
      // Below a fixed threshold the recipe starts from zero XP at that level.
      if(a.l<100&&a.x!==b.x&&plan.lines[a.r]!=null&&a.l>=plan.lines[a.r])same=false;
    }
    if(!same){
      plan=makePlan?makePlan(snap,data,false,reserve):C.candyPlan(snap,data,'yellow',false,reserve);
      prior=mons.map(({u,i,r,l,s,fav,w,x,pickType735})=>({u,i,r,l,s,fav,w,x,pickType735}));
      context=next;source=data;
    }
    return plan;
  };
};
function candyPlanLines648(snap,data,baseLines,mode,now=false,reserve=0){
  const stock=Object.fromEntries(candyNames.map(key=>[key,candyCount(snap.items?.[key==='rare'?'rare-candy':'exp-candy-'+key])]));
  reserve=Math.min(stock.rare,candyCount(reserve));stock.rare-=reserve;
  const left={...stock},rows=[],promote=[],rules=C.candyRules(snap,data);
  const team=new Set(snap.team||[]),gems={...snap.under?.gems};
  const pool=[],full=[];
  const modern=snap.client640===true;
  const totals=moveRules736?.statTotal735?.(data.species?.statTotal,modern)??data.species?.statTotal;
  const forms=moveRules736?.bloc736?.(data.bloc,modern)?.sp??data.bloc?.sp;
  for(const mon of snap.mons||[]){
    if(mon.w!=='box'||mon.r<0||mon.r>5||mon.pickType735)continue;
    if(snap.team?.[0]===mon.u)continue;
    if(snap.partyOnly429&&(!team.has(mon.u)||mon.l>=100))continue;
    const power=totals?.[mon.i]??forms?.[mon.i]?.[0]?.reduce((sum,value)=>sum+value,0)??0;
    if(power<520&&!mon.fav&&!team.has(mon.u)&&!mon.r)continue;
    const priority=power+40*mon.s+30*mon.fav+25*Number(team.has(mon.u));
    if(mon.l===100&&[2,3,4].includes(mon.r))full.push({mon,priority});
    if(mon.l<100)pool.push({mon,priority});
  }
  const lines=baseLines.slice();
  const plan={mode,lines,stock,left,rows,promote,rules,reserve,party:[]};
  if(!rules||!data.species?.sp||(!data.bloc?.sp&&!data.species.statTotal)){plan.blocked=true;return plan}
  full.sort((first,second)=>second.priority-first.priority);
  for(const {mon} of full.filter(entry=>entry.mon.r===4)){
    const pay=payGems(C.gemKeys(mon.i,data,snap),5,gems);
    promote.push({id:mon.i,ready:!!pay,pay,after:pay?{r:5,l:5,x:0}:null});
  }
  if(rules.cap<100)return plan;
  if(!candyNames.some(k=>left[k]))return plan;
  if(!now)for(const {mon,priority} of full.filter(entry=>entry.mon.r<4)){
    const twoSteps=mon.r===2;
    const keys=C.gemKeys(mon.i,data,snap);
    if(payGems(keys,twoSteps?12:9,{...gems}))pool.push({keys,mon:{...mon,r:4,l:5,x:0},priority:priority-(twoSteps?500:0),preRank:true,twoSteps});
  }
  const value=({mon,priority})=>{
    const l=lines[mon.r];
    return priority+(mon.r===5?0:mon.r*120)-(l==null?0:8*Math.max(0,l-mon.l))+(l!=null&&mon.l>=l?10000:0)+2000*Number(mon.r===4);
  };
  // A fixed-line party must consume the same bag in both the worker and panel.
  const passenger=entry=>!entry.preRank&&team.has(entry.mon.u);
  pool.sort((first,second)=>(Number(passenger(second))-Number(passenger(first)))||
    value(second)-value(first)||first.mon.i-second.mon.i);
  for(const {mon,preRank,twoSteps,keys} of pool){
    const line=lines[mon.r];
    if(line==null||line===100||now&&mon.l<line)continue;
    if(!candyNames.some(key=>left[key]))break;
    const budget={...gems},available={...left};
    const initial=twoSteps?payGems(keys,3,budget):null;
    const before=preRank?payGems(keys,4,budget):null;
    const pay=mon.r===4?payGems(keys||C.gemKeys(mon.i,data,snap),5,budget):null;
    if(preRank&&(!before||!pay||twoSteps&&!initial))continue;
    let prep=null;
    if(twoSteps){
      const first=candyRecipe({...mon,r:3},lines[3],available,rules);
      if(!first)continue;
      prep={initial,start:lines[3],...first};
      for(const key of candyNames)available[key]-=first[key];
    }
    const start=Math.max(mon.l,line),dose=candyRecipe(mon,start,available,rules);
    if(!dose)continue;
    Object.assign(gems,budget);
    for(const key of candyNames)left[key]=available[key]-dose[key];
    const row={uid:mon.u,id:mon.i,shiny:!!mon.s,rank:mon.r,start,ready:mon.l>=line,...dose,prep,before,pay,after:pay?{r:5,l:5,x:0}:null};
    if(!preRank&&team.has(mon.u)){
      row.party=true;row.slot=snap.team.indexOf(mon.u);
      const speeds=data.xp||D.xp;
      row.rate=speeds?.rate_base?C.xpRate(rules.region,row.slot,snap.buddy===mon.u,speeds):0;
      plan.party.push(row);
    }
    rows.push(row);
  }
  return plan;
}
// Keep the positional argument for older callers. A stored policy must
// never change the new level targets or bypass the rare-candy reserve.
C.candyPlan=(snap,data=D,_legacy,now=false,reserve=0)=>candyPlanLines648(snap,data,YELLOW,'yellow',now,reserve);
C.candyPlanRed615=(snap,data=D,now=false,reserve=0)=>candyPlanLines648(snap,data,RED615,'red',now,reserve);
C.candyPlanOrange759=(snap,data=D,now=false,reserve=0)=>candyPlanLines648(snap,data,ORANGE759,'orange',now,reserve);
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// ---- 异色加成（游戏源码 shinyStat：自己的异色 = 所属地区异色图鉴每满10%加2%，最多20%） ----
C.shinyCtx=snap=>{
  const ids=snap.dexShiny||[],sp=D.species.sp,old=dexMemo174;
  let ctx=old?.ctx;
  if(!old||old.id!==snap.seed?.id||old.since!==snap.seed?.since||old.ids.length!==ids.length||!ids.every((v,i)=>v===old.ids[i])){
    const have=new Set();
    for(const id of ids){
      have.add(+id);
      const base=shinyForms174.get(+id);
      if(base)have.add(base);
    }
    const reg={};
    for(const [k,r] of Object.entries(D.species.regions)){
      let n=0;
      for(const id of r.ids)if(have.has(id))n++;
      const all=r.ids.length,step=all?Math.min(10,Math.floor(n*10/all)):0;
      reg[k]={zh:r.zh,n,all,step,bonus:step*0.02,need:step<10?Math.ceil((step+1)*all/10)-n:0,lo:r.lo,hi:r.hi};
    }
    const regions=Object.entries(reg),regionCache=new Map();
    const regionOf=id=>{
      if(regionCache.has(id))return regionCache.get(id);
      const b=sp[id]?.b||shinyForms174.get(id)||id;
      const k=regions.find(([,r])=>b>=r.lo&&b<=r.hi)?.[0]||null;
      regionCache.set(id,k);return k;
    };
    ctx={reg,regionOf,registered:id=>have.has(+id),bonus:m=>m.s?(ugIsBorrowed(m)?borrowedShinyBonus559(m):reg[regionOf(m.i)]?.bonus||0):0};
    dexMemo174={id:snap.seed?.id,since:snap.seed?.since,ids:[...ids],ctx};
  }
  const story=snap.story,ch=D.story?.chapters?.[story?.chapter],badge={kanto:'Foudre',johto:'Plaine',hoenn:'Dynamo',sinnoh:'Pavé',unova:'Volt',kalos:'Tension'}[ch?.reg];
  const ugCoin252=!!(badge&&(story.badges?.includes(badge)||D.story.chapters.some(x=>x.i<story.unlocked&&x.gyms?.some(g=>g.badge===badge))));
  return {...ctx,client640:!!snap.client640,god736:snap.god736,ugCoin252,ugLimit:G.PCP?.ugDexLimit?.(snap.story),night:snap.bossNight,weather:snap.bossWeather};
};
// 能力倍率：等级（近似，按 Lv/100）× 异色 × 1.15^R
const rankMult=Array.from({length:6},(_,r)=>Math.pow(1.15,r));
C.statMult=(m,sh,o={})=>{const lv=o.level??m.l,r=o.rank??m.r;return (Math.floor(2*100*lv/100)+5)/205*(1+sh.bonus(m))*(Number.isInteger(r)&&r>=0&&r<rankMult.length?rankMult[r]:Math.pow(1.15,r))};
// ---- 地下：预算好的花费网格（未预建形态自动由真实战斗表即时合成校准网格） ----
const grids={};
const synthBiomeCache562=new Map();
const synthAtkCache568=new Map();
let synthTcSrc568=null,synthTc568=null;
function getSynthTc568(){
  if(synthTcSrc568===D.bloc?.tc&&synthTc568)return synthTc568;
  const tc=D.bloc?.tc||{};
  const names=Object.keys(tc);
  const map=new Map(names.map((t,i)=>[t,i]));
  const N=Math.max(1,names.length),mat=new Float64Array(N*N).fill(1);
  for(let i=0;i<names.length;i++){
    const row=tc[names[i]];if(!row)continue;
    for(const [dt,v] of Object.entries(row)){
      const j=map.get(dt);if(j!==undefined)mat[i*N+j]=v;
    }
  }
  synthTcSrc568=D.bloc?.tc;
  const effects=new Map();
  return synthTc568={map,against:tys=>{
    const key=tys.slice(0,3).join('|');
    let out=effects.get(key);
    if(out)return out;
    out=new Float64Array(N);
    for(let ti=0;ti<N;ti++){
      let value=1;
      for(let j=0;j<Math.min(3,tys.length);j++){
        const index=map.get(tys[j]);
        if(index!==undefined)value*=mat[ti*N+index];
      }
      out[ti]=value>4?4:value;
    }
    effects.set(key,out);
    return out;
  }};
}
function pruneSynthMoves568(lr,tys,atk,spa,mvs,tc){
  const buckets=new Map();
  for(let j=0;j<lr.length;j+=2){
    const mv=mvs[lr[j+1]];if(!mv||mv[5]||mv[3]<=0)continue;
    const phys=mv[2]==='phys',ti=tc.map.get(mv[1])??-1;
    const stab=tys.includes(mv[1])?1.5:1,acc=mv[4],accF=acc*0.01;
    const c1=(0.84*mv[3]*(phys?atk:spa))*stab*accF,c2=2*stab*accF;
    const k=(ti<<1)|(phys?1:0);
    let arr=buckets.get(k);
    if(!arr){buckets.set(k,[[ti,phys?1:0,c1,c2,acc]]);continue}
    let dom=false;
    for(let i=arr.length-1;i>=0;i--){
      const e=arr[i];
      if(e[2]>=c1&&e[3]>=c2&&(e[2]>c1||e[3]>c2||e[4]>=acc)){dom=true;break}
      if(c1>=e[2]&&c2>=e[3]&&(c1>e[2]||c2>e[3]||acc>=e[4]))arr.splice(i,1);
    }
    if(!dom)arr.push([ti,phys?1:0,c1,c2,acc]);
  }
  const out=[];
  for(const arr of buckets.values())for(const e of arr)out.push(e);
  return out;
}
// The same opponents recur across caves. Only the wild/guard multiplier
// changes their base matchup. Keep one row for each identity and role.
let synthRows689;
function synthBiome562(b){
  let bc=synthBiomeCache562.get(b);
  if(bc&&bc.ug===D.ug&&bc.bloc===D.bloc)return bc;
  const B=D.ug?.biomes?.[b],R=D.ug?.rules,mvs=D.moves?.mv;
  if(!B||!mvs||!D.moves?.learn||!D.bloc?.sp)return null;
  const tc=getSynthTc568();
  if(!synthRows689){
    synthRows689=new Map();
    for(const cave of Object.values(D.ug.biomes)){
      for(const id of cave.wild)synthRows689.set('w'+id,null);
      for(const id of cave.guards)synthRows689.set('g'+id,null);
    }
    let i=0;
    for(const k of synthRows689.keys())synthRows689.set(k,{index:i++,row:null});
  }
  const foes=[...B.wild,...B.guards],nO=foes.length,gMult=R?.GUARD_MULT||2,fDmg=R?.FOE_DAMAGE||0.8;
  const rows=new Array(nO),index=new Uint32Array(nO);
  for(let o=0;o<nO;o++){
    const fid=foes[o],fSp=D.bloc.sp[fid];
    const shared=synthRows689.get((o>=B.wild.length?'g':'w')+fid);
    index[o]=shared.index;
    if(!fSp){rows[o]=null;continue}
    if(shared.row){rows[o]=shared.row;continue}
    const sf=o>=B.wild.length?gMult:1,fb=fSp[0],fTy=fSp[1];
    const hp=Math.floor((2*fb[0]+110)*sf),atk=Math.floor((2*fb[1]+5)*sf),def=Math.floor((2*fb[2]+5)*sf),
      spa=Math.floor((2*fb[3]+5)*sf),spd=Math.floor((2*fb[4]+5)*sf),spe=Math.floor((2*fb[5]+5)*sf);
    const fm=pruneSynthMoves568(D.moves.learn[fid]||[],fTy,atk,spa,mvs,tc);
    rows[o]=shared.row={fid,atk,invDef:1/Math.max(1,def),invSpd:1/Math.max(1,spd),eff:tc.against(fTy),
      fMaxHp:Math.max(1,Math.floor(hp*2.5*1.1)),fSpe:spe,fm,fDmg};
  }
  bc={ug:D.ug,bloc:D.bloc,nO,rows,index,tc};
  synthBiomeCache562.set(b,bc);
  return bc;
}
function synthGrid562(b,id,mask,out){
  const Q=D.ug?.Q,sp=D.bloc?.sp?.[id],bc=synthBiome562(b);
  if(!bc||!Q||!sp)return null;
  const {nO,rows,index,tc}=bc,nQ=Q.length;
  let atkRec=out?.source||synthAtkCache568.get(id);
  if(!atkRec||atkRec.bloc!==D.bloc||atkRec.moves!==D.moves){
    const aBase=sp[0],aTy=sp[1];
    const hp=Math.floor(2*aBase[0]+110),atk=Math.floor(2*aBase[1]+5),def=Math.floor(2*aBase[2]+5),
      spa=Math.floor(2*aBase[3]+5),spd=Math.floor(2*aBase[4]+5),spe=Math.floor(2*aBase[5]+5);
    atkRec={bloc:D.bloc,moves:D.moves,aMaxHp0:Math.floor(hp*2.5*1.1),atk,invDef:1/Math.max(1,def),
      invSpd:1/Math.max(1,spd),spe,eff:tc.against(aTy),am:pruneSynthMoves568(D.moves.learn[id]||[],aTy,atk,spa,D.moves.mv,tc),
      pairs:new Float64Array(3*synthRows689.size),bands:[],filled:new Uint32Array(synthRows689.size)};
    if(synthAtkCache568.size>2048)synthAtkCache568.clear();
    synthAtkCache568.set(id,atkRec);
  }
  const {aMaxHp0,atk:aAtk0,invDef:aInvDef,invSpd:aInvSpd,spe:aSpe0,eff:ae,am,pairs,bands,filled}=atkRec;
  // A wild opponent and a guard have distinct indices. The same role in
  // two caves has identical costs, but the caves can order it differently.
  // Keep the original Float32 rounding and a separate mask (zero is valid).
  out??={source:atkRec,bands,index,filled689:0};
  const critAvg=0.925*(1+0.5/24);
  for(let o=0;o<nO;o++){
    const offset=index[o]*3,row=rows[o];
    if(pairs[offset])continue;
    if(!row){pairs[offset]=pairs[offset+1]=pairs[offset+2]=1;continue}
    const {atk:fAtk,invDef:fInvDef,invSpd:fInvSpd,eff:fe,fm,fDmg}=row;
    let bestA=0,accA=100;
    const isDitto=id===132&&row.fid!==132,srcA=isDitto?fm:am;
    for(let i=0;i<srcA.length;i++){
      const mv=srcA[i],ti=mv[0];
      const eff=ti<0?1:fe[ti];
      if(!eff)continue;
      const sc=(mv[2]*(mv[1]?fInvDef:fInvSpd)+mv[3])*eff;
      if(sc>bestA){bestA=sc;accA=mv[4]}
    }
    if(!bestA){bestA=((42*(isDitto?fAtk:aAtk0)*fInvDef)+2)*0.98;accA=98}
    let bestF=0;
    for(let i=0;i<fm.length;i++){
      const mv=fm[i],ti=mv[0];
      const eff=ti<0?1:ae[ti];
      if(!eff)continue;
      const sc=(mv[2]*(mv[1]?aInvDef:aInvSpd)+mv[3])*eff;
      if(sc>bestF)bestF=sc;
    }
    if(!bestF)bestF=((42*fAtk*aInvDef)+2)*0.98;
    pairs[offset]=Math.max(1,bestA*critAvg);pairs[offset+1]=accA*0.01;
    pairs[offset+2]=Math.max(0.5,bestF*critAvg*fDmg);
  }
  for(let q=0;q<nQ;q++){
    if(!(mask&(1<<q)))continue;
    const r=Q[q],invR=1/r,aHp=Math.max(1,aMaxHp0*r),invAhp=1/aHp,aSpe=aSpe0*r;
    const band=bands[q]??=new Float32Array(filled.length),bit=1<<q;
    for(let o=0;o<nO;o++){
      const ix=index[o];
      if(filled[ix]&bit)continue;
      const offset=ix*3,row=rows[o],fSpe=row?row.fSpe:aSpe0;
      const da=pairs[offset]*r,df=pairs[offset+2]*invR,acc=pairs[offset+1];
      const rawTurns=(row?row.fMaxHp:aMaxHp0)/(da>1?da:1);
      let foeHits;
      if(aSpe>fSpe)foeHits=rawTurns<=0.85?Math.max(0,(1-acc)*0.85):Math.max(0,rawTurns-0.75)+(1-acc);
      else if(aSpe<fSpe)foeHits=Math.max(1,rawTurns+0.25)+(1-acc);
      else foeHits=Math.max(0.5,rawTurns-0.25)+(1-acc);
      const ratio=foeHits*df*invAhp;
      band[ix]=Math.log(ratio<1e-4?1e-4:ratio>25?25:ratio);
      filled[ix]|=bit;
    }
  }
  out.filled689=(out.filled689||0)|mask;
  return out;
}
function grid(b,id,mask=-1){
  const key=b+':'+id,prior=grids[key];
  if(prior!==undefined){
    if(!prior||prior.filled689===undefined||!(mask&~prior.filled689))return prior;
    return synthGrid562(b,id,mask&~prior.filled689,prior);
  }
  // The packaged grids predate the changed species and moves. Opponents
  // changed too, so even an unchanged ally can have a different cost.
  const s=!D.moves?.client640&&D.ug.biomes[b].cand[id];
  if(!s)return grids[key]=synthGrid562(b,id,mask);
  if(D.ug.grid765||D.ug.grid748===1){
    const biome=D.ug.biomes[b],levels=D.ug.Q.length;
    const bin=D.ug.grid765?decodeGrid765(s,D.ug.grid765):decodeGrid748(s,levels);
    if(bin.length!==levels*(biome.wild.length+biome.guards.length))throw Error('地下数据损坏');
    const a=new Float32Array(bin.length);
    for(let i=0;i<bin.length;i++)a[i]=(bin[i]-190)/20;
    return grids[key]=a;
  }
  const bin=atob(s),a=new Float32Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=(bin.charCodeAt(i)-190)/20;return grids[key]=a}
let LQc=null,LQd=null,LQinv=null;
const LQ=()=>{if(LQd!==D.ug){LQd=D.ug;LQc=D.ug.Q.map(Math.log);LQinv=new Float64Array(LQc.length-1);for(let i=0;i<LQinv.length;i++)LQinv[i]=1/(LQc[i+1]-LQc[i])}return LQc};
// 花费表按 log(战力/对手)线性插值；x 直接传 log 值，省掉每次再算 log
function costX(g,nO,o,x,lq){const n=lq.length;let i=0;if(x<=lq[0])i=0;else if(x>=lq[n-1])i=n-2;else{i=1;while(i<n-2&&x>lq[i+1])i++;if(x<=lq[1])i=0}
  let t=LQinv?(x-lq[i])*LQinv[i]:(x-lq[i])/(lq[i+1]-lq[i]);if(t<0)t=0;else if(t>1)t=1;
  if(g.bands){
    const k=g.index[o],a=g.bands[i][k],b=g.bands[i+1][k];return Math.exp(a+(b-a)*t);
  }
  const a=g[i*nO+o],b=g[(i+1)*nO+o];return Math.exp(a+(b-a)*t)}

// P-22: O(1) 闭式分段求值；可计价道具按游戏源码 SELL.RATE=0.25 与 SELL.VALUE 折算售价（避免用买价高估 4 倍）。
const UG_EV_BANDS=[1,25,50,75,100,150,200,250];
let ugEvTable;
function buildUgEvTable(){
  const {money,fight,shards,guard,sellPrices}=G.PCP.ugDropRates;
  const entries=[['money',[800,765,730,709.5,653,617,617],0],['shards',[20,20,20,20,20,20,20],0],['rare',[2,2,6,6,12,12,12],1],['exp',[30,15,5,0,0,0,0],1],['exp',[0,15,15,10,5,0,0],1],['exp',[0,0,10,15,15,15,15],1],['exp',[0,0,0,0,10,15,15],1],['evo',[3,3,1.5,1.5,.5,.5,.5],1],['evo',[0,2,2,2,.7,.7,.7],1],['evo',[0,0,.25,.75,1,1,1],1],['evo',[0,.3,1.4,2.6,3,3,3],1],['berry',[8,8,8,4,4,2,2],1],['berry',[0,5,10,10,20,20,20],1],['berry',[0,0,0,.75,3,4.5,4.5],1],['geode0',[3.2,2.8,2,2,1,1,1],1],['geode1',[.6,2,2.8,3.2,2.8,2.8,2.8],1],['geode2',[0,0,1,1.6,2.8,3.4,3.4],1],['geode3',[0,0,0,0,.9,2.4,2.4],1],['geode4',[0,0,0,0,0,.1,.3],1],['fossil',[0,0,0,2,3,4,4],1],['plate',[0,.15,.6,.6,1.2,1.2,1.2],1]];
  const keys=['money','shards','rare','exp','geode0','geode1','geode2','geode3','geode4','fossil','plate','berry','evo'];
  const norm=[],normNoPlate=[],normNoMega=[],normNoBoth=[],grd=[],grdNoPlate=[],grdNoMega=[],grdNoBoth=[];
  const buildVec=(b,isG,noPlate,noMega)=>{
    const vec={};for(const k of keys)vec[k]=0;let pr=0;
    const pool=entries.filter(e=>e[1][b]>0&&(!isG||e[2])&&!(noPlate&&e[0]==='plate')&&!(noMega&&e[0]==='geode4'));
    const sum=pool.reduce((a,e)=>a+e[1][b],0);
    for(const e of pool){
      let v=2*e[1][b]/sum;
      pr+=v*(sellPrices[entries.indexOf(e)]||0);
      if(e[0]==='money')v*=money[b]*(isG?3:1);
      if(e[0]==='shards')v*=shards[b]*(isG?3:1);
      vec[e[0]]+=v;
    }
    vec._priced=pr;return vec;
  };
  for(let b=0;b<7;b++){
    norm.push(buildVec(b,false,false,false));
    normNoPlate.push(buildVec(b,false,true,false));
    normNoMega.push(buildVec(b,false,false,true));
    normNoBoth.push(buildVec(b,false,true,true));
    grd.push(buildVec(b,true,false,false));
    grdNoPlate.push(buildVec(b,true,true,false));
    grdNoMega.push(buildVec(b,true,false,true));
    grdNoBoth.push(buildVec(b,true,true,true));
  }
  // The same gated wall/guardian pool drives fixed projections and EV.
  const vectors640=new WeakMap();
  function modern(opts){
    const grid=G.PCP.ugLootGrid640(opts);
    let cached=vectors640.get(grid);
    if(cached)return cached;
    const rows=grid.map((band,b)=>band.map(({indices,weights,total},guardian)=>{
      const v=Object.fromEntries(keys.map(key=>[key,0]));v._priced=0;
      for(let j=0;j<indices.length;j++){
        const i=indices[j],key=entries[i][0],p=2*weights[j]/total;
        v[key]+=p*(i===0?money[b]*(guardian?3:1):i===1?shards[b]:1);
        v._priced+=p*sellPrices[i];
      }
      return v;
    }));
    cached=[rows.map(r=>r[0]),rows.map(r=>r[1])];
    vectors640.set(grid,cached);
    return cached;
  }
  return {fight,guard,norm,normNoPlate,normNoMega,normNoBoth,grd,grdNoPlate,grdNoMega,grdNoBoth,keys,modern};
}
// Only the immutable public table can share these rates. Ordinary callers
// get a fresh object; account-specific draws and bonuses are never stored.
let rateBook689;
C.ugLootEV=function expectedLoot(floorReached,start=1,opts=null,shared=false){
  if(shared===true&&Number.isInteger(floorReached)&&floorReached>=0&&floorReached<=1000){
    const flags=(opts?.plateOpen===false?1:0)+(opts?.megaReady===false?2:0)+(opts?.plateRemaining252===0?4:0)+(opts?.rules640?8+16*(opts.lootMask640??7):0);
    if(rateBook689?.start!==start||rateBook689.flags!==flags)rateBook689={start,flags,rows:[]};
    return rateBook689.rows[floorReached]??=Object.freeze(expectedLoot(floorReached,start,opts));
  }
  const table=ugEvTable??=buildUgEvTable();
  const {fight,guard,norm,normNoPlate,normNoMega,normNoBoth,grd,grdNoPlate,grdNoMega,grdNoBoth,keys}=table;
  const noP=opts?.plateOpen===false,noM=opts?.megaReady===false;
  const rates=opts?.rules640?table.modern(opts):null;
  const nTbl=rates?rates[0]:(noP&&noM?normNoBoth:noP?normNoPlate:noM?normNoMega:norm);
  const gTbl=rates?rates[1]:(noP&&noM?grdNoBoth:noP?grdNoPlate:noM?grdNoMega:grd);
  const out={money:0,shards:0,rare:0,exp:0,geode0:0,geode1:0,geode2:0,geode3:0,geode4:0,fossil:0,plate:0,berry:0,evo:0};
  let priced=0;
  const mult=1.2*({50:1.05,75:1.1,100:1.15,150:1.3}[start]||1),rollMult=1+Math.min(1,Math.max(0,mult-1));
  const ceilF=Math.ceil(floorReached);
  if(ceilF<start){out.value=0;return out}
  const fracF=floorReached-(ceilF-1);
  for(let b=0;b<nTbl.length;b++){
    const lo=Math.max(start,UG_EV_BANDS[b]);
    const hi=Math.min(ceilF,b+1<nTbl.length?UG_EV_BANDS[b+1]-1:ceilF);
    if(lo>hi)continue;
    const fullEnd=hi===ceilF?hi-1:hi;
    let wNorm=Math.max(0,fullEnd-lo+1);
    let wGuard=Math.max(0,Math.floor(fullEnd/10)-Math.floor((lo-1)/10));
    if(hi===ceilF){const part=Math.min(1,Math.max(0,fracF));wNorm+=part;if(ceilF%10===0)wGuard+=part}
    out.money+=wNorm*fight[b]*mult;
    out.shards+=wGuard*guard[b]*mult;
    const vn=nTbl[b],vg=gTbl[b],sn=wNorm*rollMult,sg=wGuard*rollMult;
    priced+=sn*vn._priced+sg*vg._priced;
    for(let i=0;i<keys.length;i++){const k=keys[i];out[k]+=sn*vn[k]+sg*vg[k]}
  }
  // The game still rolls against the same weights when all plates are
  // collected or reserved. An empty plate draw grants no item.
  if(opts?.plateRemaining252===0)out.plate=0;
  out.value=out.money+priced;return out};
// UG-SALVAGE-633 (0.6.332): read-only comparison of two ways to reach legendary
// gems from a day plan. Strategy A is the existing direct + cascade upgrade EV
// (see ugPayout161('legend')). Strategy B salvages only non-needed opened
// lower-tier gems into shards and adds direct run shards, then buys legendary
// gems at 1000 shards each when the target colour is shop-listed. Supreme
// (tier 4) gems can never be bought or salvaged. Gems are uniform over 18 types.
const UG_GEM_TYPES633=Object.freeze(['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy']);
const UG_GEM_SHARDS633=Object.freeze([5,10,20,50]);
const UG_GEM_UP633=Object.freeze([0.10,0.06,0.03]);
const UG_GEM_LEGEND_PRICE633=1000;
C.ugSalvageCompare=(snap,dayPlan,opts={})=>{
  const rows=Array.isArray(dayPlan)?dayPlan:(dayPlan&&(dayPlan.route||dayPlan.plan))||[];
  if(!rows.length)return null;
  const shards633=G.PCP?.GEM_SHARDS559||UG_GEM_SHARDS633;
  const fbOf=r=>{
    const fb=+r.fb;
    if(Number.isFinite(fb)&&fb>0&&fb<=0.5)return fb;
    const ob=+opts.friendBonus;
    return Number.isFinite(ob)&&ob>0&&ob<=0.5?ob:0;
  };
  let geo=[0,0,0,0,0],directShards=0,directLeg=0;
  for(const r of rows){
    if(!r)continue;
    let g,sh;
    if(Array.isArray(r.geo)){
      g=Array.from({length:5},(_,t)=>Math.max(0,+r.geo[t]||0));
      sh=Math.max(0,+r.shards||0);
    }else if(Number.isFinite(+r.floor)){
      const ev=C.ugLootEV(+r.floor,Number.isFinite(+r.start)?+r.start:1,snap?.under);
      g=[ev.geode0||0,ev.geode1||0,ev.geode2||0,ev.geode3||0,ev.geode4||0];
      sh=ev.shards||0;
    }else continue;
    const fb=fbOf(r);
    for(let t=0;t<5;t++)geo[t]+=g[t];
    // Friendship multiplies only boostable shards/cash/items, never geodes.
    directShards+=sh*(1+fb);
    directLeg+=g[3];
  }
  // Final gem tier distribution after the cascading upgrade odds. A gem that
  // upgrades is counted once at its final tier, never again as its lower tier.
  const up=UG_GEM_UP633,final=[0,0,0,0,0];
  final[0]=geo[0]*(1-up[0]);
  final[1]=geo[0]*up[0]*(1-up[1])+geo[1]*(1-up[1]);
  final[2]=geo[0]*up[0]*up[1]*(1-up[2])+geo[1]*up[1]*(1-up[2])+geo[2]*(1-up[2]);
  final[3]=geo[0]*up[0]*up[1]*up[2]+geo[1]*up[1]*up[2]+geo[2]*up[2]+geo[3];
  final[4]=geo[4];
  // Salvage only non-needed lower-tier gems (0..2). Legendary (3) gems are kept
  // and Supreme (4) gems are non-salvageable, so neither contributes shards.
  const targetColor=opts.color!=null?String(opts.color):null;
  const targetFraction=(targetColor&&UG_GEM_TYPES633.includes(targetColor))?1/UG_GEM_TYPES633.length:0;
  const salvageShards=(final[0]*shards633[0]+final[1]*shards633[1]+final[2]*shards633[2])*(1-targetFraction);
  const totalShards=salvageShards+directShards;
  const purchasableInt=Math.floor(totalShards/UG_GEM_LEGEND_PRICE633);
  const shardRemainder=totalShards-UG_GEM_LEGEND_PRICE633*purchasableInt;
  let shopAvailable;
  if(targetColor==null)shopAvailable='unknown';
  else if(opts.shop==null)shopAvailable='unknown';
  else shopAvailable=Array.isArray(opts.shop)&&opts.shop.includes(targetColor);
  return {directLegEV:directLeg,salvageShardsEV:salvageShards,directShardsEV:directShards,
    totalShardsEV:totalShards,purchasableInt,shardRemainder,shopAvailable,
    upgradeLegEV:final[3]-geo[3],strategyALegendary:final[3],
    strategyBLegendary:final[3]+(shopAvailable===true?purchasableInt:0),
    targetColor,targetFraction,supremeNonSalvageable:final[4],finalTiers:final};
};
C.ugBiomes=()=>Object.keys(D.ug.biomes);
C.ugSupports=(b,id)=>Boolean(D.ug?.biomes?.[b]&&(D.ug.biomes[b].cand[id]||(D.bloc&&D.bloc.sp&&D.bloc.sp[id]&&D.moves&&D.moves.mv&&D.moves.learn)));
C.compat=false;
// 0.4.14：游戏源码 levelOf(f)=min(100,round(LV0+(f-1)*STEP))，1～100 层对手不到 100 级；花费表按 100 级对手算，所以低层按同一套能力换算（(2L+5)/205，和我方等级换算一致）缩小对手强度
const lvK=f=>{const R=D.ug.rules;if(!(R&&R.LV0>0&&R.STEP>0))return 1;const L=Math.min(100,Math.round(R.LV0+(f-1)*R.STEP));return L>=100?1:(2*L+5)/205};
function foeK(f,u,isGuard=false){if(C.compat){const g=C.compat==="band"?100+Math.floor((f-100)/50)*50+25:f;return 1+Math.max(0,Math.min(g,200)-101)*0.007+Math.max(0,g-200)*0.002}const R=D.ug.rules,F=R.FOE_RANKS;let r=0;if(f>=F.FROM){const x=(f-F.FROM)/F.EVERY;if(x>=R.RANK_MAX)r=R.RANK_MAX;else{const lo=Math.floor(x),hi=lo+1;r=isGuard?hi:(u<x%1?hi:lo)}}
  return Math.pow(R.RANK_STAT,r)*(1+Math.max(0,f-(F.FROM+R.RANK_MAX*F.EVERY))*F.AFTER)*lvK(f)}
// P-01: 预建楼层对数强度表 + 满血检查点 O(1) 精确快进 + 无回复段紧循环 + 零初始化 Float32 表
// 0.5.5：修正源码规则对齐——守护者等阶固定取 oe(f).high（含 100/150/200/250/300 等整 50 层），每 10 层随机营地在守护者之前（不额外给战后回满）。
const UG_FL=701,UG_MAX_F=1000;
let ugTblSrc=null,ugFlFrac=null,ugFlLkLo=null,ugFlLkHi=null,ugFlLkGuard=null,ugPairLk=null,ugFlLkEnd=null,ugExFloor=null,ugExFrac=null;
function ensureUgTables(){
  if(ugTblSrc===D.ug)return;
  ugTblSrc=D.ug;LQ();
  const R=D.ug.rules,F=R.FOE_RANKS,E=R.EXTRA_FIGHTS,RMAX=R.RANK_MAX;
  ugFlFrac=new Float64Array(UG_MAX_F+2);ugFlLkLo=new Int16Array(UG_MAX_F+2);ugFlLkHi=new Int16Array(UG_MAX_F+2);
  ugFlLkGuard=new Int16Array(UG_MAX_F+2);ugFlLkEnd=new Int16Array(UG_MAX_F+2);
  ugExFloor=new Uint8Array(UG_MAX_F+2);ugExFrac=new Float64Array(UG_MAX_F+2);
  // Floors at the same level and rank share exactly the same cost row.
  const lkVals=[],ids=new Map();
  function row(mult){
    const x=Math.log(mult);
    if(!ids.has(x)){ids.set(x,lkVals.length);lkVals.push(x)}
    return ids.get(x);
  }
  for(let f=1;f<=UG_MAX_F+1;f++){
    const L=(R.LV0>0&&R.STEP>0)?Math.min(100,Math.round(R.LV0+(f-1)*R.STEP)):100;
    const lkLv=L>=100?1:(2*L+5)/205;
    const afterM=1+Math.max(0,f-(F.FROM+RMAX*F.EVERY))*F.AFTER;
    let lo=0,hi=0,frac=0;
    if(f>=F.FROM){const x=(f-F.FROM)/F.EVERY;if(x>=RMAX){lo=RMAX;hi=RMAX;frac=0}else{lo=Math.floor(x);hi=lo+1;frac=x-lo}}
    ugFlFrac[f]=frac;
    const idLo=row(Math.pow(R.RANK_STAT,lo)*afterM*lkLv);ugFlLkLo[f]=idLo;
    if(hi>lo){const idHi=row(Math.pow(R.RANK_STAT,hi)*afterM*lkLv);ugFlLkHi[f]=frac>0?idHi:idLo;ugFlLkGuard[f]=idHi}
    else{ugFlLkHi[f]=idLo;ugFlLkGuard[f]=idLo}
    ugFlLkEnd[f]=lkVals.length;
    const ex=f>E.FROM?E.MAX*Math.min(1,(f-E.FROM)/(E.TO-E.FROM)):0;
    ugExFloor[f]=1+Math.floor(ex);ugExFrac[f]=ex-Math.floor(ex);
  }
  ugPairLk=new Float64Array(lkVals);
}
const plans=new Map();
let lastPlan590=null;
function plan(b,start,n,seed){
  // A shortlist typically scores many teams on the very same sequence.
  // The last plan is already MRU. Check the source too (setData clears plans).
  const last=lastPlan590;
  if(last&&last.ug===D.ug&&last.b===b&&last.start===start&&last.seed===seed&&
     last.compat===C.compat&&last.all.runs.length>=n&&plans.size<=48)return last.all;
  const key=b+'|'+start+'|'+seed+'|'+(C.compat||'');
  let all=plans.get(key);
  if(C.compat){
    const N=Math.max(n,200);
    if(!all||all.runs.length<N)all=planCompat(b,start,N,seed);
  }else{
    if(!all)all=planFastInit(b,start,seed);
    if(all.runs.length<n)planFastExtend(all,n);
  }
  plans.delete(key);plans.set(key,all);
  lastPlan590={ug:D.ug,b,start,seed,compat:C.compat,all};
  // Six zones × six starts × two seeds (5 & 7). Retain full rotation so
  // screening and exact-check passes never evict and rebuild each other.
  if(plans.size>48){
    let total=0;for(const p of plans.values())total+=p.runs.length;
    while(plans.size>48&&(total>4800||plans.size>72)){
      const oldest=plans.keys().next().value;
      total-=plans.get(oldest).runs.length;plans.delete(oldest);
    }
  }
  return all;
}
function planFastInit(b,start,seed){
  ensureUgTables();
  const B=D.ug.biomes[b],nw=B.wild.length,ng=B.guards.length,nO=nw+ng;
  // After the final rank each floor has its own multiplier. Calculate
  // these uncommon rows on demand rather than retaining the entire tail.
  const r=D.ug.rules,maxF=Math.min(UG_MAX_F,r.FOE_RANKS.FROM+r.FOE_RANKS.EVERY*r.RANK_MAX);
  return {fast:1,b,start,nw,ng,nO,nPairs:ugFlLkEnd[maxF]*nO,rngA:seed>>>0,runs:[],costMap579:new Map(),monMap579:new WeakMap(),monSh579:null,depth579:new Map()};
}
function planFastExtend(P,targetN){
  const start=P.start,nw=P.nw,ng=P.ng,nO=P.nO,R=D.ug.rules;
  const guardEv=R.GUARD_EVERY,campP=R.CAMP;
  let a=P.rngA;const runs=P.runs;
  for(let k=runs.length;k<targetN;k++){
    const cap0=start>=250?2240:1850;
    let pid=new Int32Array(cap0),fiFloor=new Uint16Array(cap0),m=0;
    let cpFi=new Uint16Array(320),nCp=1;
    cpFi[0]=0;
    const pushCp=fi0=>{if(nCp+2>=cpFi.length){const nf2=new Uint16Array(cpFi.length*2);nf2.set(cpFi);cpFi=nf2}cpFi[nCp++]=fi0};
    for(let q=0;q<UG_FL;q++){
      const f=start+q;
      const ef=ugExFrac[f];let c=ugExFloor[f];
      if(ef!==0){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;if((((t^t>>>14)>>>0)*2.3283064365386963e-10)<ef)c++}
      const frac=ugFlFrac[f],lkLo=ugFlLkLo[f]*nO,lkHi=ugFlLkHi[f]*nO,lkGuard=ugFlLkGuard[f]*nO;
      if(m+c+2>=pid.length){const na=new Int32Array(pid.length*2);na.set(pid);pid=na;const nb=new Uint16Array(fiFloor.length*2);nb.set(fiFloor);fiFloor=nb}
      for(let j=0;j<c;j++){
        a=a+0x6D2B79F5|0;let t1=Math.imul(a^a>>>15,1|a);t1=t1+Math.imul(t1^t1>>>7,61|t1)^t1;
        const oo=Math.floor((((t1^t1>>>14)>>>0)*2.3283064365386963e-10)*nw);
        a=a+0x6D2B79F5|0;let t2=Math.imul(a^a>>>15,1|a);t2=t2+Math.imul(t2^t2>>>7,61|t2)^t2;
        const u=((t2^t2>>>14)>>>0)*2.3283064365386963e-10;
        fiFloor[m]=q;pid[m++]=(frac>0&&u<frac?lkHi:lkLo)+oo;
      }
      // 源码 Ne：随机营地在守护者之前；逢 10 层必先营地再打守护者，战后无额外营地
      a=a+0x6D2B79F5|0;let t3=Math.imul(a^a>>>15,1|a);t3=t3+Math.imul(t3^t3>>>7,61|t3)^t3;
      const hasCamp=(((t3^t3>>>14)>>>0)*2.3283064365386963e-10)<campP;
      if(f%guardEv===0){
        pushCp(m);
        a=a+0x6D2B79F5|0;let t1=Math.imul(a^a>>>15,1|a);t1=t1+Math.imul(t1^t1>>>7,61|t1)^t1;
        const o=nw+Math.floor((((t1^t1>>>14)>>>0)*2.3283064365386963e-10)*ng);
        fiFloor[m]=q;pid[m++]=lkGuard+o;
      }else if(hasCamp&&q+1<UG_FL){
        pushCp(m);
      }
    }
    cpFi[nCp]=m;
    runs.push({pid:pid.subarray(0,m),fiFloor:fiFloor.subarray(0,m),length:UG_FL,cpFi:cpFi.subarray(0,nCp+1),nCp});
  }
  P.rngA=a;
}
function planCompat(b,start,n,seed){
  const B=D.ug.biomes[b],nw=B.wild.length,ng=B.guards.length,R=D.ug.rules,rand=rng(seed);const runs=[];
  for(let k=0;k<n;k++){const nf=new Uint8Array(UG_FL),gc=new Uint8Array(UG_FL);let fo=new Int16Array(1024),lk=new Float64Array(1024),m=0;
    const push=(o,kk)=>{if(m>=fo.length){const a=new Int16Array(fo.length*2);a.set(fo);fo=a;const c=new Float64Array(lk.length*2);c.set(lk);lk=c}fo[m]=o;lk[m]=Math.log(kk);m++};
    for(let q=0;q<UG_FL;q++){const f=start+q,c=1;
      for(let j=0;j<c;j++){const oo=Math.floor(rand()*nw),kk=foeK(f,rand());push(oo,kk)}nf[q]=c;
      if(f%R.GUARD_EVERY===0){const o=nw+Math.floor(rand()*ng),kk=foeK(f,rand());push(o,kk);gc[q]|=1}
      if(rand()<R.CAMP)gc[q]|=2}
    runs.push({nf,gc,fo:fo.slice(0,m),lk:lk.slice(0,m),nfi:m,length:UG_FL})}
  return {fast:0,runs,nO:nw+ng};
}
const costMemo=new Map(),depthMemo=new Map(),depthPre=new Map(),depthSamples=new Map(),ugPoolMemo=new Map();let costGeneration=0;
C.ugStats={calls:0,simulations:0,hits:0};
C.resetUgStats=()=>{C.ugStats.calls=0;C.ugStats.simulations=0;C.ugStats.hits=0};
// Cost is independent of start and RNG. Checkpoint indices are not.
const sharedCosts176=new Map();
function costTbl(b,id,sm,cm,start,seed,P){
  const pm=P.costMap579;
  const subKey=id+'|'+sm+'|'+cm;
  let e=pm?pm.get(subKey):costMemo.get(b+'|'+subKey+'|'+start+'|'+seed);
  if(!e){
    const g=grid(b,id);if(!g)return null;
    const key=b+'|'+subKey+'|'+start+'|'+seed;
    if(costMemo.size>=8192){let k=0;for(const kk of costMemo.keys()){costMemo.delete(kk);if(++k>=512)break}}
    const cap=Math.max(P.runs.length,80);
    // 零初始化 Float32Array（任意合法费用 >5e-5，0 严格表示未算，免 fill(NaN) 与尾页分配）
    const profile=b+'|'+subKey;
    let tbl=sharedCosts176.get(profile);
    if(!tbl){
      tbl=new Float32Array(P.nPairs);
      if(sharedCosts176.size>=2048)sharedCosts176.delete(sharedCosts176.keys().next().value);
      sharedCosts176.set(profile,tbl);
    }
    e={id:++costGeneration,g,lsm:Math.log(sm),cm,tbl,safeCp:new Int16Array(cap).fill(-1),cpOk:[]};
    costMemo.set(key,e);
    if(pm)pm.set(subKey,e);
  }else if(e.safeCp.length<P.runs.length){
    const ns=new Int16Array(P.runs.length).fill(-1);ns.set(e.safeCp);e.safeCp=ns;
  }
  return e;
}
function getCostFast(e,p,nO,lq){
  const lid=(p/nO)|0,o=p-lid*nO;
  const c=Math.fround(costX(e.g,nO,o,e.lsm-ugPairLk[lid],lq)*e.cm);
  if(p<e.tbl.length)e.tbl[p]=c;
  return c;
}
// 满血检查点精确快进：单只若可从起点独自一路通过前 cp 个满血检查点，则任何含该只的队伍必以全员满血抵达 cp（零误差）。
function ensureSafeCp(e,r,run,nO,lq){
  let sc=e.safeCp[r];if(sc>=0)return sc;
  const cpFi=run.cpFi,pid=run.pid,nCp=run.nCp,tbl=e.tbl;
  let ok=e.cpOk[r];if(!ok)ok=e.cpOk[r]=new Uint8Array(nCp);
  let cp=0;
  for(;cp<nCp;cp++){
    let h=1;const fi0=cpFi[cp],fi1=cpFi[cp+1];
    for(let fi=fi0;fi<fi1;fi++){const p=pid[fi];let c=tbl[p];if(!c)c=getCostFast(e,p,nO,lq);h-=c;if(h<=0)break}
    if(h<=0){ok[cp]=2;break}
    ok[cp]=1;
  }
  e.safeCp[r]=cp;return cp;
}
// 任意满血检查点单只可单刷精确跳过（IEEE-754 单调性保证零误差）：
// 若任一队员满血独吃 [fi0,fi1) 全部战斗后仍严格有血 (h>0)，3人队绝不可能在该段减员，
// 抵达营地后全员同样回满，可直接 O(1) 跳过整段战斗。
function checkCpSolo579(e,ok,cp,run,nO,lq){
  const cpFi=run.cpFi,pid=run.pid,tbl=e.tbl,fi0=cpFi[cp],fi1=cpFi[cp+1];
  let h=1;
  for(let fi=fi0;fi<fi1;fi++){const p=pid[fi];let c=tbl[p];if(!c)c=getCostFast(e,p,nO,lq);h-=c;if(h<=0){ok[cp]=2;return 2}}
  ok[cp]=1;return 1;
}
const ugIsBorrowed=m=>!!(m&&(m.borrowed||m.lent||typeof m.u==='string'&&(m.u.startsWith('f:')||m.u.startsWith('lend440-'))));
const borrowedShinyBonus559=m=>m?.sb!=null&&m.sb!==''&&Number.isFinite(+m.sb)&&+m.sb>=0?Math.min(20,+m.sb)/100:.1;
C.borrowedShinyBonus559=borrowedShinyBonus559;
// 0.6.354 Underground.simulate clones all three members into the sandbox's
// box. Game.isMine is true there even for a loan. The dex belongs to the
// original trainer. Other modes still use the lender's sb outside that box.
C.ugShinyBonus689=ugShinyBonus;
function ugShinyBonus(m,sh){
  if(!m?.s)return 0;
  if(sh?.reg&&typeof sh.regionOf==='function')return sh.reg[sh.regionOf(m.i)]?.bonus||0;
  if(ugIsBorrowed(m))return borrowedShinyBonus559(m);
  if(!sh)return 0;
  if(typeof sh.bonus==='function')return sh.bonus(m);
  return 0;
}
function ugPromotes736(m,sh){
  return sh?.client640&&(m._o?.rank??m.r)>=5&&(!sh.god736||sh.god736.mastered&&!sh.god736.mastered.includes(m.i));
}
function ugGod736(m,sh){
  if(!(m.i===493||m.i>=49301&&m.i<=49317)||ugIsBorrowed(m))return 0;
  if(ugPromotes736(m,sh))return G.PCP.godBonus736((sh.god736?.count||0)+1);
  return +(sh?.god736?.bonus??m.god736??0);
}
function ugStatMult(m,sh,o={}){
  const lv=o.level??m.l,r=o.rank??m.r;
  return (Math.floor(2*100*lv/100)+5)/205*(1+ugShinyBonus(m,sh))*(1+ugGod736(m,sh))*(m.statMult||1)*(Number.isInteger(r)&&r>=0&&r<rankMult.length?rankMult[r]:Math.pow(1.15,r));
}
function ugDepthCompat(b,team,sh,start,n,seed,P,samples){
  const nO=P.nO,K=team.length,lq=LQ(),runs=P.runs;
  const gs=team.map(m=>grid(b,m.i)),lsms=team.map(m=>Math.log(ugStatMult(m,sh,m._o||{}))),cms=team.map(m=>(m._o&&m._o.cm)||1);
  const hp=new Float64Array(K),c=new Float64Array(K);let tot=0;
  for(let r=0;r<n;r++){const run=runs[r];hp.fill(1);let cleared=0,fi=0;
    for(let q=0;q<run.length;q++){const nfq=run.nf[q],gq=run.gc[q],camp=gq&2;let ok=true;const nl=nfq+(gq&1?2:0);
      for(let li=0;li<nl;li++){if(li===nfq){hp.fill(1);continue}
        const o=run.fo[fi],lk=run.lk[fi];fi++;
        for(let i=0;i<K;i++)c[i]=Math.fround(costX(gs[i],nO,o,lsms[i]-lk,lq)*cms[i]);
        let left=1;
        while(true){let best=-1;for(let i=0;i<K;i++)if(hp[i]>0&&(best<0||c[i]<c[best]))best=i;if(best<0)break;const need=c[best]*left;
          if(hp[best]>need){hp[best]-=need;left=0;break}left-=hp[best]/c[best];hp[best]=0}
        if(left>0){ok=false;break}}
      if(!ok)break;cleared++;if(camp)hp.fill(1)}
    samples?.push(start+cleared-1);tot+=start+cleared-1}
  return tot/n;
}
const EMPTY_O={};
function ugTasteCm(m,o){
  if(o&&o.cm)return o.cm;
  const g=D.taste&&D.taste.by&&D.taste.by[m.i];
  const stat=g&&g.up;
  let tm=1;
  if(m&&m.taste&&stat){
    const up=(m.taste.up&&m.taste.up[stat])||0;
    if(up>0)tm+=C.tasteGain(up);
    if(m.taste.h===stat)tm-=0.2;
  }
  if(o&&o.taste&&o.taste!==1)tm*=o.taste;
  return tm>0?1/tm:1;
}
function costMon579(b,m,o,sh,start,seed,P){
  if(o===EMPTY_O&&P.monMap579){
    if(P.monSh579!==sh){P.monMap579=new WeakMap();P.monSh579=sh}
    const rec=P.monMap579.get(m);
    if(rec&&rec.i===m.i&&rec.l===m.l&&rec.r===m.r&&rec.s===m.s&&rec.taste===m.taste){
      const e=rec.e;
      if(e&&e.safeCp.length<P.runs.length){const ns=new Int16Array(P.runs.length).fill(-1);ns.set(e.safeCp);e.safeCp=ns}
      return e;
    }
    const e=costTbl(b,m.i,ugStatMult(m,sh,o),ugTasteCm(m,o),start,seed,P);
    P.monMap579.set(m,{i:m.i,l:m.l,r:m.r,s:m.s,taste:m.taste,e});
    return e;
  }
  return costTbl(b,m.i,ugStatMult(m,sh,o),ugTasteCm(m,o),start,seed,P);
}
C.ugDepthFast=(b,team,sh,start=1,n=200,seed=7,samples=null)=>{
  if(C.tick)C.tick();C.ugStats.calls++;
  const K=team.length;if(!K)return 0;
  const P=plan(b,start,n,seed);
  if(!P.fast){for(let i=0;i<K;i++)if(!grid(b,team[i].i))return null;C.ugStats.simulations++;return ugDepthCompat(b,team,sh,start,n,seed,P,samples)}
  const nO=P.nO;
  if(K===3){
    const m0=team[0],m1=team[1],m2=team[2],o0=m0._o||EMPTY_O,o1=m1._o||EMPTY_O,o2=m2._o||EMPTY_O;
    const e0=costMon579(b,m0,o0,sh,start,seed,P);if(!e0)return null;
    const e1=costMon579(b,m1,o1,sh,start,seed,P);if(!e1)return null;
    const e2=costMon579(b,m2,o2,sh,start,seed,P);if(!e2)return null;
    let a0=e0.id,a1=e1.id,a2=e2.id;
    if(a0>a1){const t=a0;a0=a1;a1=t}if(a1>a2){const t=a1;a1=a2;a2=t}if(a0>a1){const t=a0;a0=a1;a1=t}
    const pk=a2<65536&&a0<2048?(a0*65536+a1)*65536+a2:(a0+'|'+a1+'|'+a2);
    const dm=P.depth579;
    let rec=dm.get(pk);
    if(rec){
      if(!samples){
        if(rec.n===n){C.ugStats.hits++;return rec.tot/n}
        const exact=rec.exact?.get(n);
        if(exact!==undefined){C.ugStats.hits++;return exact}
      }
      if(rec.samples&&rec.samples.length>=n){
        C.ugStats.hits++;
        let sum=0;const arr=rec.samples;
        for(let i=0;i<n;i++){sum+=arr[i];if(samples)samples.push(arr[i])}
        if(n<rec.n)(rec.exact||(rec.exact=new Map())).set(n,sum/n);
        return sum/n;
      }
    }
    C.ugStats.simulations++;
    const lq=LQ(),previous=rec?.samples||null;
    const offset=samples?.length||0;
    let rStart=0,tot=0;
    if(previous)for(let i=0;i<previous.length;i++){const fl=previous[i];if(samples)samples.push(fl);tot+=fl;rStart++}
    if(!samples&&rec&&rec.n<n&&rec.n>rStart){rStart=rec.n;tot=rec.tot}
    const runs=P.runs,t0=e0.tbl,t1=e1.tbl,t2=e2.tbl,sc0=e0.safeCp,sc1=e1.safeCp,sc2=e2.safeCp,co0=e0.cpOk,co1=e1.cpOk,co2=e2.cpOk;
    for(let r=rStart;r<n;r++){
      const run=runs[r];
      let cp=sc0[r];if(cp<0)cp=ensureSafeCp(e0,r,run,nO,lq);
      let cp1=sc1[r];if(cp1<0)cp1=ensureSafeCp(e1,r,run,nO,lq);if(cp1>cp)cp=cp1;
      let cp2=sc2[r];if(cp2<0)cp2=ensureSafeCp(e2,r,run,nO,lq);if(cp2>cp)cp=cp2;
      const cpFi=run.cpFi,pid=run.pid,nCp=run.nCp;
      const ok0=co0[r]||(co0[r]=new Uint8Array(nCp)),ok1=co1[r]||(co1[r]=new Uint8Array(nCp)),ok2=co2[r]||(co2[r]=new Uint8Array(nCp));
      let cleared=run.length;
      for(;cp<nCp;cp++){
        let s0=ok0[cp];if(!s0)s0=checkCpSolo579(e0,ok0,cp,run,nO,lq);if(s0===1)continue;
        let s1=ok1[cp];if(!s1)s1=checkCpSolo579(e1,ok1,cp,run,nO,lq);if(s1===1)continue;
        let s2=ok2[cp];if(!s2)s2=checkCpSolo579(e2,ok2,cp,run,nO,lq);if(s2===1)continue;
        let h0=1,h1=1,h2=1,deadFi=-1;
        const fi0=cpFi[cp],fi1=cpFi[cp+1];
        for(let fi=fi0;fi<fi1;fi++){
          const p=pid[fi];
          let c0=t0[p];if(!c0)c0=getCostFast(e0,p,nO,lq);
          let c1=t1[p];if(!c1)c1=getCostFast(e1,p,nO,lq);
          let c2=t2[p];if(!c2)c2=getCostFast(e2,p,nO,lq);
          // 满员快路径（~85% 场次）：免 Infinity/best 扫描与 while
          if(h0>0&&h1>0&&h2>0){
            if(c0<=c1&&c0<=c2){if(h0>c0){h0-=c0;continue}}
            else if(c1<=c2){if(h1>c1){h1-=c1;continue}}
            else{if(h2>c2){h2-=c2;continue}}
          }else{
            let b0=-1,bc0=Infinity;
            if(h0>0){b0=0;bc0=c0}
            if(h1>0&&c1<bc0){b0=1;bc0=c1}
            if(h2>0&&c2<bc0){b0=2;bc0=c2}
            if(b0===0){if(h0>c0){h0-=c0;continue}}
            else if(b0===1){if(h1>c1){h1-=c1;continue}}
            else if(b0===2){if(h2>c2){h2-=c2;continue}}
            else{deadFi=fi;break}
          }
          let left=1;
          while(true){
            let b2=-1,bc2=Infinity;
            if(h0>0){b2=0;bc2=c0}
            if(h1>0&&c1<bc2){b2=1;bc2=c1}
            if(h2>0&&c2<bc2){b2=2;bc2=c2}
            if(b2<0)break;
            const need=bc2*left;
            if(b2===0){if(h0>need){h0-=need;left=0;break}left-=h0/c0;h0=0}
            else if(b2===1){if(h1>need){h1-=need;left=0;break}left-=h1/c1;h1=0}
            else{if(h2>need){h2-=need;left=0;break}left-=h2/c2;h2=0}
          }
          if(left>0){deadFi=fi;break}
        }
        if(deadFi>=0){cleared=run.fiFloor[deadFi];break}
      }
      samples?.push(start+cleared-1);tot+=start+cleared-1;
    }
    const result=tot/n;
    if(!rec){
      if(dm.size>=16384)dm.delete(dm.keys().next().value);
      rec={n,tot,samples:samples&&n<=256?samples.slice(offset):null,exact:null};
      dm.set(pk,rec);
    }else{
      if(samples&&n<=256&&(!rec.samples||n>rec.samples.length))rec.samples=samples.slice(offset);
      if(n>rec.n){
        if(!rec.exact)rec.exact=new Map();
        rec.exact.set(rec.n,rec.tot/rec.n);
        rec.n=n;rec.tot=tot;
      }else if(n<rec.n){
        if(!rec.exact)rec.exact=new Map();
        rec.exact.set(n,result);
      }
    }
    return result;
  }
  const ents=[];for(let i=0;i<K;i++){const m=team[i],o=m._o||EMPTY_O,e=costTbl(b,m.i,ugStatMult(m,sh,o),ugTasteCm(m,o),start,seed,P);if(!e)return null;ents.push(e)}
  const dk=b+'|'+start+'|'+n+'|'+seed+'|'+ents.map(e=>e.id).join('|');
  const hit=depthMemo.get(dk);if(!samples&&hit!==undefined){C.ugStats.hits++;return hit}
  C.ugStats.simulations++;
  const lq=LQ(),runs=P.runs,hp=new Float64Array(K),c=new Float64Array(K);let tot=0;
  for(let r=0;r<n;r++){
    const run=runs[r];
    let cp=0;for(let i=0;i<K;i++){const ci=ensureSafeCp(ents[i],r,run,nO,lq);if(ci>cp)cp=ci}
    const cpFi=run.cpFi,pid=run.pid,nCp=run.nCp;
    let cleared=run.length;
    for(;cp<nCp;cp++){
      hp.fill(1);let deadFi=-1;
      for(let fi=cpFi[cp],fi1=cpFi[cp+1];fi<fi1;fi++){
        const p=pid[fi];
        for(let i=0;i<K;i++){const e=ents[i];let v=e.tbl[p];if(!v)v=getCostFast(e,p,nO,lq);c[i]=v}
        let left=1;
        while(true){let best=-1;for(let i=0;i<K;i++)if(hp[i]>0&&(best<0||c[i]<c[best]))best=i;if(best<0)break;const need=c[best]*left;
          if(hp[best]>need){hp[best]-=need;left=0;break}left-=hp[best]/c[best];hp[best]=0}
        if(left>0){deadFi=fi;break}
      }
      if(deadFi>=0){cleared=run.fiFloor[deadFi];break}
    }
    samples?.push(start+cleared-1);tot+=start+cleared-1;
  }
  const result=tot/n;
  depthMemo.set(dk,result);if(depthMemo.size>30000)depthMemo.delete(depthMemo.keys().next().value);
  return result;
};
// ---- 地下真实战斗引擎模拟器（照游戏源码 Underground / Adventure / Game 逐条还原）----
// 完整涵盖：敌我独立能力倍率 S_p/S_f（HP_LEVEL_SCALE=1.5、HP_LEVEL_MAX=2.5、HP_BOOST=1.1、FOE_RANKS 100层起每50层+1阶、350层后每层+1%）、
// 守护者固定取 oe(f).high 等阶与 GUARD_MULT=2、随机营地在守护者之前（逢10层战后无营地）、250~400层额外野生战、
// 战前洗牌 F() 与自动换人 ro()（含 +0.1 留场加成）、斩杀选招 Ds、多段/暴击/命中防连空 eo、
// 异常状态（灼伤/中毒/麻痹/睡眠/冰冻/混乱）跨战持续直至营地 healTeam()、口味糖与禁用招式、坑道百变怪(#132)、以及真实步数与挖墙耗时。
const UG_WALL_MS=30000,UG_WALL_FROM={25:28000,50:25000,75:22000,100:18000,150:10000};
const UG_WALL_DEEP={FROM:250,MS:5000},UG_WALL_SLOW=[1.8,1.8,1.2,1];
C.UG_WALL={WALL_MS:UG_WALL_MS,WALL_FROM:UG_WALL_FROM,WALL_DEEP:UG_WALL_DEEP,WALL_SLOW:UG_WALL_SLOW};
// Apply the alive multiplier before converting to steps, as in Underground.simulate.
const wallSteps=ms=>UG_WALL_SLOW.map(slow=>0.83+ms*slow/2800);
const ugWallSteps=Object.fromEntries(Object.entries({1:UG_WALL_MS,...UG_WALL_FROM}).map(([start,ms])=>[start,wallSteps(ms)]));
const ugDeepSteps=wallSteps(UG_WALL_DEEP.MS);

// Before Sinnoh some species are final evolutions only in the unlocked dex.
const regionalFinals={
  ancient:[[],[176],[176]],
  flooded:[[82,114,117,125],[82,114,125],[82,114,125,315]],
  volcanic:[[95,112,126],[112,126,207,221],[112,126,207,221,299]],
  crystal:[[82],[82,215,221],[82,215,221]],
  dark:[[42],[198,200,215],[198,200,215,315,356]],
  galleries:[[42,108,113,123],[108,176,190,193,198,207],[108,176,190,193,198,207]],
  lush:[[114,123],[114,176,193],[114,176,193,315]],
  industrial:[[42,82,125],[82,125],[82,125,315]],
  frozen:[[42,117,123],[176,193,198,207,215,221],[176,193,198,207,215,221]],
  ossuary:[[95,112],[112,200,207,221],[112,200,207,221,299,356]],
  hideout:[[108,113],[108,190,198,215],[108,190,198,215]],
  meteor:[[126],[126],[126]]
};
// The original compressed ancient grid omits Fairy. Use the app's
// dragon/fighting/fairy pool for battles, independent of the coarse grid.
const ancientFairies=[36,40,122,184,210,282,303,468,547,671,683,685,700,702,703,707];
const regionalWild=new Map(),regionalGuards=new Map();
C.ugGuards=b=>{
  if(regionalGuards.has(b))return regionalGuards.get(b);
  const row=D.ug.biomes[b];
  let ids=row.guards;
  if(b==='ancient'&&D.bloc.sp[468]&&!ids.includes(468)){
    const bst=id=>D.bloc.sp[id][0].reduce((a,v)=>a+v,0);
    ids=[...ids,468].sort((x,y)=>bst(y)-bst(x)||x-y).slice(0,10);
  }
  regionalGuards.set(b,ids);return ids;
};
C.ugWild=(b,limit=721)=>{
  const key=b+'|'+limit;
  if(regionalWild.has(key))return regionalWild.get(key);
  const row=D.ug.biomes[b],ids=new Set(row.wild.filter(id=>id<=limit));
  // Only the legacy galleries grid omitted Ditto. Hideout includes it in wild.
  if(b==='galleries'&&limit>=132&&D.bloc.sp[132])ids.add(132);
  if(b==='ancient')for(const id of ancientFairies)if(id<=limit&&D.bloc.sp[id])ids.add(id);
  for(const id of regionalFinals[b]?.[[151,251,386].indexOf(limit)]||[])ids.add(id);
  const wild=ids.size?[...ids].sort((x,y)=>x-y):row.guards;
  regionalWild.set(key,wild);return wild;
};
// SOLO expedition map: independent of team and combat RNG. Cache only the
// prefix actually visited. IDs/ranks and camp/guard events follow the game's
// ordering, including the camp draw on a guard floor and skipped start floors.
const ugPaths252=new Map(),ugRolls689=new Map();let ugPathOwner252=null;
// All candidate teams for the same departure consume the same stream, but
// each starts at position zero and can consume a different number of rolls.
function ugFightRolls689(seed,seq){
  let stream=ugRolls689.get(seq);
  if(stream)return stream;
  const roll=G.PCP.ugDice252(seed,seq,'fight');
  let values=new Float64Array(1024),end=0;
  stream=index=>{
    if(index===end){
      if(end===values.length){
        const larger=new Float64Array(end*2);larger.set(values);values=larger;
      }
      values[end++]=roll();
    }
    return values[index];
  };
  if(ugRolls689.size>=16)ugRolls689.delete(ugRolls689.keys().next().value);
  ugRolls689.set(seq,stream);return stream;
}
C.ugPathStats252={generated:0,hits:0};
function ugPath252(b,limit,start,seed,seq){
  if(!D.ug?.biomes?.[b]||![1,25,50,75,100,150].includes(start)||!seed||!Number.isSafeInteger(seq)||seq<0)return null;
  const owner=JSON.stringify([seed.since,seed.id]);
  if(ugPathOwner252!==owner){ugPaths252.clear();ugRolls689.clear();ugPathOwner252=owner}
  const key=[b,limit,start,seq].join('|');let path=ugPaths252.get(key);
  if(path){C.ugPathStats252.hits++;ugPaths252.delete(key);ugPaths252.set(key,path);return path}
  const roll=G.PCP.ugDice252(seed,seq,'plan');if(!roll)return null;
  const R=D.ug.rules,F=R.FOE_RANKS,E=R.EXTRA_FIGHTS,wild=C.ugWild(b,limit),guards=C.ugGuards(b),rows=[];
  const pick=list=>list[Math.floor(roll()*list.length)];
  let cursor=start-1,compiled=[],generation=foePool570.generation;
  // Store indices outside the public plan. Their lifetime ends with this
  // exact opponent pool. No member health or battle state is shared here.
  const last=F.FROM+R.RANK_MAX*F.EVERY;
  function opponents(f,pow){
    if(generation!==foePool570.generation){compiled=[];generation=foePool570.generation}
    if(compiled[f-start])return compiled[f-start];
    const row=path.at(f),list=[],level=Math.min(100,Math.round(R.LV0+(f-1)*R.STEP));
    const scale=f<=last?1:1+(f-last)*(F.AFTER||0);
    for(let j=0;j<row.foes.length;j+=2)list.push(foePoolIndex570(row.foes[j],level,pow[row.foes[j+1]]*scale));
    if(row.camp)list.push(-1);
    if(row.guard!=null)list.push(-1,foePoolIndex570(row.guard,level,scale*R.GUARD_MULT*pow[row.guardRank]));
    return compiled[f-start]=list;
  }
  path={opponents,at(f){while(cursor<f){const floor=++cursor;let low=0,high=0,frac=0;
    if(floor>=F.FROM){const x=(floor-F.FROM)/F.EVERY;low=Math.min(R.RANK_MAX,Math.floor(x));high=Math.min(R.RANK_MAX,low+1);frac=x>=R.RANK_MAX?1:x%1}
    const rank=()=>floor<F.FROM?0:(frac>=1||low===high||roll()<frac?high:low);
    const foes=[pick(wild),rank()];
    const extra=floor>E.FROM?E.MAX*Math.min(1,(floor-E.FROM)/(E.TO-E.FROM)):0;
    const count=Math.floor(extra)+(extra%1&&roll()<extra%1?1:0);
    for(let k=0;k<count;k++)foes.push(pick(wild),rank());
    const camp=roll()<R.CAMP,guard=floor%R.GUARD_EVERY===0?pick(guards):null;
    rows[floor-start]={foes,camp,guard,guardRank:high};C.ugPathStats252.generated++;
  }return rows[f-start]}};
  if(ugPaths252.size>=128)ugPaths252.delete(ugPaths252.keys().next().value);ugPaths252.set(key,path);return path;
}
C.ugPlan252=(b,limit,start,seed,seq,end=1000,from=start)=>{const p=ugPath252(b,limit,start,seed,seq);if(!p||!Number.isInteger(from)||from<start)return null;
  // The RNG stream still starts at the departure floor. Only copy the requested page.
  return Array.from({length:Math.max(0,Math.min(1000,end)-from+1)},(_,i)=>{const r=p.at(from+i);return {...r,foes:r.foes.slice()}})};
C.ugPlan252.ready745=()=>!!(D.ug?.biomes&&D.bloc?.sp);
const engUgMemo=new Map(),engUgFoeCache=new Map();
let ugLastTeam=null;
// Intern identical combat multipliers across starts and trials for this team.
// Normal wild and guard encounters share a key only at the same exact multiplier.
function ugEncounterKey(scales,id,lv,mult){
  if(!Number.isInteger(id)||id<0||id>=131072)return id+'|'+lv+'|'+mult;
  let slot=scales.get(mult);
  if(slot===undefined){slot=scales.size;scales.set(mult,slot)}
  return (slot*131072+id)*128+lv;
}
// Exact, bounded reuse across substitutions. One compiled ally may occur
// in many teams. Neither HP, turn order nor status lives in this table.
const allies176=new Map();
let actorSerial762=0;
const foePool570={byKey:new Map(),scales:new Map(),foes:[],foeDmg:NaN,generation:0};
function resetFoePool570(){
  foePool570.generation++;
  foePool570.byKey.clear();foePool570.scales.clear();foePool570.foes.length=0;foePool570.foeDmg=NaN;
  simMaps210.clear();fixedMaps218.clear();allies176.clear();ugLastTeam=null;
}
function foePoolIndex570(id,lv,sf){
  const hash=ugEncounterKey(foePool570.scales,id,lv,sf);
  let idx=foePool570.byKey.get(hash);
  if(idx===undefined){
    const base=ugFoeBaseOf(id,lv),st=sf===1?base.st:ugEngStatsOf(id,lv,sf,null,null);
    const foe={id,ty:base.ty,lv,st,imm:base.imm,copy:id===132?{mult:sf}:null,maxHp:Math.floor(st.hp*Math.min(2.5,1+1.5*lv/100)*1.1)};
    idx=foePool570.foes.length;foePool570.byKey.set(hash,idx);
    foePool570.foes.push({foe,idx,conf:Math.max(1,Math.floor((2*lv/5+2)*40*st.atk/Math.max(1,st.def)/50+2))});
  }
  return idx;
}
function intern176(al){
  let old=allies176.get(al.key);
  if(old)return old;
  if(allies176.size>=512)allies176.delete(allies176.keys().next().value);
  al.rows176=new Map();al.fastScore210=null;al.serial762=++actorSerial762;
  al.scores570=new Float64Array(2048);al.instant570=new Uint8Array(2048);al.pairsArr579=[];
  allies176.set(al.key,al);
  return al;
}
function ensureAllyCap570(al,idx){
  if(idx<al.scores570.length)return;
  let cap=al.scores570.length;while(cap<=idx)cap*=2;
  const ns=new Float64Array(cap);ns.set(al.scores570);al.scores570=ns;
  const ni=new Uint8Array(cap);ni.set(al.instant570);al.instant570=ni;
}
function resetUgEngCaches(){
  for(const k of Object.keys(grids))delete grids[k];
  plans.clear();costMemo.clear();sharedCosts176.clear();depthMemo.clear();depthPre.clear();depthSamples.clear();ugPoolMemo.clear();ugTblSrc=null;
  synthBiomeCache562.clear();synthAtkCache568.clear();synthRows689=null;
  resetFoePool570();ugPaths252.clear();ugRolls689.clear();ugPathOwner252=null;ugMoves.clear();regionalWild.clear();regionalGuards.clear();engUgMemo.clear();ugLastTeam=null;engUgFoeCache.clear();
}
C.canEngUg=(b,team)=>!!(!C.compat&&D.ug&&D.ug.biomes&&D.ug.biomes[b]&&D.bloc&&D.bloc.sp&&D.bloc.tc&&D.moves&&D.moves.mv&&D.moves.learn&&Array.isArray(team)&&team.length>0&&team.every(m=>m&&D.bloc.sp[m.i]));
function ugTasteMultOf(m,stat,o){
  const ta=m&&m.taste;let tm=1;
  if(ta){const up=(ta.up&&ta.up[stat])||0;if(up>0)tm+=C.tasteGain(up);if(ta.h===stat)tm-=0.2}
  const ot=o&&o.taste;
  if(ot&&ot!==1){const rec=D.taste&&D.taste.by&&D.taste.by[m.i]&&D.taste.by[m.i].up;
    if(rec){if(stat===rec)tm*=ot}else if(stat==='atk'||stat==='spa')tm*=ot}
  else if(o&&o.cm&&o.cm>0&&o.cm!==1){const rec=D.taste&&D.taste.by&&D.taste.by[m.i]&&D.taste.by[m.i].up;
    if(rec){if(stat===rec)tm/=o.cm}else if(stat==='atk'||stat==='spa')tm/=o.cm}
  return tm}
function ugEngStatsOf(id,lv,Yn,m,o){const b=D.bloc.sp[id][0];
  const st=(idx,k)=>Math.floor((Math.floor(2*b[idx]*lv/100)+5)*Yn*(m?ugTasteMultOf(m,k,o):1));
  return {hp:Math.floor((Math.floor(2*b[0]*lv/100)+lv+10)*Yn),atk:st(1,'atk'),def:st(2,'def'),spa:st(3,'spa'),spd:st(4,'spd'),spe:st(5,'spe')}}
// The training score consumes HP, one offensive stat, both defenses and
// speed. Calculate those exact same rounded stats, not an unused sixth stat.
function scoreTaste219(taste,atk){
  const up=taste&&taste.up,h=taste&&taste.h;
  const one=stat=>1+(up&&up[stat]>0?C.tasteGain(up[stat]):0)-(h===stat?.2:0);
  return [one(atk),one('def'),one('spd'),one('spe')];
}
function scoreValue213(b,atkIndex,lv,rank,bonus,tasteMult){
  const mult=(1+bonus)*rankMult[rank];
  const hp=Math.floor((Math.floor(2*b[0]*lv/100)+lv+10)*mult);
  const offense=Math.floor((Math.floor(2*b[atkIndex]*lv/100)+5)*mult*tasteMult[0]);
  const defense=Math.floor((Math.floor(2*b[2]*lv/100)+5)*mult*tasteMult[1]);
  const specialDefense=Math.floor((Math.floor(2*b[4]*lv/100)+5)*mult*tasteMult[2]);
  const speed=Math.floor((Math.floor(2*b[5]*lv/100)+5)*mult*tasteMult[3]);
  return (hp*offense*Math.sqrt(defense*specialDefense)*speed)**.25;
}
// Compare the same form at its current stats and at the solo board target.
// No battles, no worker startup. Retain only the latest roster, keyed by UID.
const scoreStatic219=new WeakMap();
// A displayed score also depends on the regional dex and the current board.
// Give the native grid an opaque identity, without exposing the data tables.
let scoreSource756;
C.scoreSource756=()=>{
  const {bloc,species}=D,sp=bloc?.sp,board=G.PCGIANT_GLOBAL;
  if(!scoreSource756||scoreSource756.bloc!==bloc||scoreSource756.sp!==sp||
     scoreSource756.species!==species||scoreSource756.board!==board)
    scoreSource756={bloc,sp,species,board,key:{}};
  return scoreSource756.key;
};
C.scoreIndex=board=>{
  let shared=scoreStatic219.get(board);
  if(!shared){shared={forms:new Map(board.rows.map(row=>[row.id,row])),targets:null};scoreStatic219.set(board,shared)}
  const forms=shared.forms;let targets=new Map();
  let previous=new Map(),previousOrder=[],blocData,blocSp;
  return (mons,sh,internal=false)=>{
    // The same score is valid for a new XP-only snapshot, but never for a
    // changed combat table, member order, level, rank, bonus or taste.
    if(blocData!==D.bloc||blocSp!==D.bloc.sp){
      blocData=D.bloc;blocSp=D.bloc.sp;
      if(!shared.targets||shared.targets.bloc!==blocData||shared.targets.sp!==blocSp)
        shared.targets={bloc:blocData,sp:blocSp,values:new Map()};
      targets=shared.targets.values;previous=new Map();previousOrder=[];
    }
    const sp=blocSp,stable=previousOrder.length===mons.length&&previous.size===mons.length;
    let next=stable?null:new Map(),computed=0,rebuild=!stable;
    const scores=internal?null:new Map(),nextOrder=stable?previousOrder:[];
    const materialize=index=>{
      // A changed order requires a fresh map in current box order. Already
      // validated prefix entries include any changed score from this call.
      rebuild=true;next=new Map();
      for(let k=0;k<index;k++)next.set(nextOrder[k][0],nextOrder[k][1]);
    };
    for(let index=0;index<mons.length;index++){
      const m=mons[index],old=stable?previousOrder[index]:null,ordered=!!old&&old[0]===m.u;
      let hit=ordered?old[1]:previous.get(m.u);
      // A validated old row of the same form and finite stats already knows
      // its offensive stat. No repeated form-table lookup on a warm scan.
      const known=ordered&&hit.i===m.i&&hit.l===m.l&&hit.r===m.r;
      let form=known?null:forms.get(m.i);
      if(!known&&(!form||!sp[m.i]||!Number.isFinite(m.l)||!Number.isFinite(m.r))){
        if(!rebuild)materialize(index);
        if(nextOrder)nextOrder[index]=null;
        continue;
      }
      const atk=known?old[2]:form.atkStat,bonus=m.s?sh.bonus(m):0,taste=m.taste,up=taste?.up;
      const changed=!hit||hit.i!==m.i||hit.l!==m.l||hit.r!==m.r||hit.s!==m.s||hit.bonus!==bonus||
          hit.h!==taste?.h||hit.at!==up?.[atk]||hit.df!==up?.def||hit.sd!==up?.spd||hit.sp!==up?.spe;
      if(!rebuild&&!ordered)materialize(index);
      if(changed){
        const key=m.i+'|'+m.l+'|'+m.r+'|'+(m.s==null?'':m.s)+'|'+bonus+'|'+(taste?.h==null?'':taste.h)+'|'+
          (up?.[atk]||0)+'|'+(up?.def||0)+'|'+(up?.spd||0)+'|'+(up?.spe||0);
        const stats=sp[m.i][0],atkIndex=atk==='atk'?1:3,tasteMult=scoreTaste219(taste,atk);
        const value=(lv,r,b)=>scoreValue213(stats,atkIndex,lv,r,b,tasteMult);
        if(!targets.has(m.i)){
          const trained=1+C.tasteGain(25);
          targets.set(m.i,scoreValue213(stats,atkIndex,100,5,.2,[trained,1,1,trained]));
        }
        const max=targets.get(m.i),base=(form||forms.get(m.i)).base;
        const current=value(m.l,m.r,bonus),ratio=Math.min(1,current/max);
        const after=m.l===100&&m.r===5?current:value(100,5,bonus);
        hit={i:m.i,l:m.l,r:m.r,s:m.s,bonus,h:taste?.h,at:up?.[atk],df:up?.def,sd:up?.spd,sp:up?.spe,key,base,training:100*ratio,now:base*ratio,after:base*Math.min(1,after/max)};
        computed++;
      }
      if(rebuild){next.set(m.u,hit);if(nextOrder)nextOrder[index]=[m.u,hit,atk]}
      else if(changed){
        // The map returned to a previous caller must stay unchanged. In the
        // common same-order case clone it natively, updating only dirty rows.
        next??=new Map(previous);next.set(m.u,hit);nextOrder[index]=[m.u,hit,atk];
      }
      if(!internal)scores.set(m.u,{key:hit.key,base:hit.base,training:hit.training,now:hit.now,after:hit.after,index});
    }
    if(next){previous=next;previousOrder=next.size===mons.length?nextOrder:[]}
    return {scores:internal?previous:scores,computed};
  };
};
// Shared by the underground, legendary and story simulators. Only matchups
// containing a usable conditional move need to revisit fixed move rankings.
const moveRules736=G.PCPCombatCore569||(typeof require==='function'&&typeof module==='object'?require('./combat-core569.js'):null);
function syncMoves736(){
  if(!moveRules736)return;
  const next=moveRules736.moveData736?.(D.moves,client640)??D.moves;
  const bloc=moveRules736.bloc736?.(D.bloc,client640)??D.bloc;
  if(next===D.moves&&bloc===D.bloc)return;
  D.moves=next;D.bloc=bloc;resetBossCaches();resetUgEngCaches();storyCache.clear();leagueMemo689=null;
}
function livePair736(options,level,source,target,sourceMax,targetMax,gap,ug=false){
  if(!options.dynamic||level<options.maxLv&&!options.options.some(m=>m.dyn&&m.level<=level))return null;
  const max=level>=options.maxLv;
  return {best:max?options.optionsMax:options.options,finish:max?options.lethalMax:options.lethal,
    source,target,sourceMax,targetMax,gap,level,ug,depends:options.hp689||0,range:null};
}
function liveMove736(pair,src,dst,hp,foeHp,scale){
  const {source:a,target:d,sourceMax:am,targetMax:dm,level,ug,gap}=pair,c=2*level/5+2;
  // One move wins throughout (lower, upper]. A previous KO candidate
  // becomes legal at its own threshold, so the lower bound stays open.
  // Limit reuse to the same statuses and every HP-dependent multiplier.
  const old=pair.range,mask=pair.depends;
  // Flail/Reversal have six discrete bands. Ask the live rules for the
  // exact power; Eruption/Water Spout and Crush Grip use continuous HP.
  const band=mask&1?hp:mask&8?moveRules736.power736(9,0,0,hp,am,0,0,1):0;
  const targetBand=mask&2?foeHp:mask&4?+(foeHp*2<=dm):0;
  // A fresh opponent brings the same pair back from a KO to an opening
  // attack. Keep up to three proven ranges for discrete powers only.
  for(let row=old,before=null;row;before=row,row=row.next){
    if(src!==row.src||dst!==row.dst||scale!==row.scale||band!==row.band||targetBand!==row.targetBand||
       !(foeHp>row.lower&&foeHp<=row.upper))continue;
    if(before){before.next=row.next;row.next=old;pair.range=row}
    return row.spec;
  }
  const ap=src===1?a.atk*.75:a.atk,as=src===2?a.spa*.75:a.spa;
  const dp=Math.max(1,dst===3?d.def*.75:d.def),ds=Math.max(1,dst===4?d.spd*.75:d.spd);
  let pick=null,boost=1,ko=false,lower=0,upper=Infinity;
  if(scale){
    const finish=pair.finish;
    for(let i=0;i<finish.length;i++){
      const m=finish[i];
      if(m.level>level)continue;
      const mult=m.dyn?moveRules736.power736(m.dyn,src,dst,hp,am,foeHp,dm,m.pow):1;
      const base=(c*((ug?m.minPower:m.mPow)*mult)*(m.phys?ap:as)/(m.phys?dp:ds)/50+2)*
        (ug?m.stab:m.stab*m.wm)*m.eff*gap;
      const raw=Math.max(1,Math.floor(base*.85));
      const limit=scale===1?raw:Math.max(1,Math.round(raw*scale));
      if(limit>=foeHp){pick=m;boost=mult;ko=true;upper=limit;break}
      if(limit>lower)lower=limit;
    }
  }
  if(!pick){
    const list=pair.best;
    let top=0;
    for(let i=0;i<list.length;i++){
      const m=list[i];
      if(m.level>level)continue;
      const mult=m.dyn?moveRules736.power736(m.dyn,src,dst,hp,am,foeHp,dm,m.pow,true):1;
      const value=(c*m.pow*mult*(m.phys?ap:as)/(m.phys?dp:ds)/50+2)*
        (ug?m.factor:m.accF*m.stab*m.wm)*m.eff;
      if(value>top){pick=m;top=value}
    }
    if(!pick)return null;
    if(pick.dyn)boost=moveRules736.power736(pick.dyn,src,dst,hp,am,foeHp,dm,pick.pow);
  }
  const atk=pick.phys?ap:as,def=pick.phys?dp:ds;
  const prior=pair.last;
  let spec;
  if(prior&&prior.pick===pick&&prior.atk===atk&&prior.def===def&&prior.boost===boost&&prior.spec.ko736===ko)spec=prior.spec;
  else{
    spec=ug?ugSpec(pick,level,atk,def,gap,boost):engSpecFromOpt571(pick,c,atk,def,gap,boost);
    spec.ko736=ko;
    spec.boost736=boost;
    pair.last={pick,atk,def,boost,spec};
  }
  if(ug){
    let slot=old;
    if(!old||!(mask&3)){
      slot=old?.next?.next||{};
      if(old?.next)old.next.next=null;
      slot.next=old;pair.range=slot;
    }
    slot.src=src;slot.dst=dst;slot.scale=scale;slot.band=band;slot.targetBand=targetBand;
    slot.lower=lower;slot.upper=upper;slot.spec=spec;
  }
  return spec;
}
function ugMoveInfo(mv,level,eff,stab){
  const key=mv[0],pow=mv[3],acc=mv[4],mh=ENG_MH[key],se=ENG_SD[key];
  let mhKind=0,mhN=1,hPow=pow,minPower=pow;
  if(typeof mh==='number'){mhKind=1;mhN=mh;hPow=pow/mh}
  else if(mh==='2-5'){mhKind=2;mhN=0;hPow=Math.round(pow/3.1);minPower=2*hPow}
  else if(Array.isArray(mh)){mhKind=3;mhN=mh.length;hPow=mh}
  const factor=acc/100*stab,mult=stab*eff,fe=factor*eff;
  return {level,key,phys:mv[2]==='phys',pow,acc,accU32:accCutoffU32_571(acc),eff,stab,mhKind,mhN,hPow,minPower,
    dyn:client640?moveRules736.dynamic736(key):0,
    factor,accF:acc/100,mult,fe,powFE:pow*fe,minM:minPower*mult,tl:key==='struggle',
    stCode:se?se[0]:0,stCh:se?se[1]:0,isFire:mv[1]==='fire'};
}
let ugFallback,ugNothing;
function ugSpec(opt,lv,atk,df,gap=1,boost=1){
  const c=2*lv/5+2;
  const m=opt.mult*gap;
  const k=opt.mhKind===3?opt.hPow.map(p=>c*p*atk/df/50):c*(opt.hPow*boost)*atk/df/50;
  const base579=opt.mhKind===3?k.map(kv=>(kv+2)*m):(k+2)*m;
  return {info:opt,k,base579};
}
// Reuse move/type calculations across opponents. Keep learn order for ties,
// and a separate accuracy ordering for the guaranteed KO rule.
// Exact Pareto dominance pruning removes moves that can never win under any
// stat ratio (preserves learn-order ties, level unlocks, Struggle/Nothing, and
// 100%-acc multi-hit markers for instant210).
const ugMoves=new Map();
const UG_DOM_EPS=1.000000000001;
function ugDomOpt(k,m,strict){
  if(k.phys!==m.phys||k.dyn||m.dyn)return false;
  if(k.pow>=m.pow&&k.factor>=m.factor&&k.eff>=m.eff){
    if(!strict||k.pow>m.pow||k.factor>m.factor||k.eff>m.eff)return true;
  }
  return k.powFE>m.powFE*UG_DOM_EPS&&k.fe>m.fe*UG_DOM_EPS;
}
function ugDomLethal(k,m){
  if(k.phys!==m.phys||k.dyn||m.dyn)return false;
  if(k.minPower>=m.minPower&&k.stab>=m.stab&&k.eff>=m.eff)return true;
  return k.minM>m.minM*UG_DOM_EPS&&k.mult>m.mult*UG_DOM_EPS;
}
function ugOptions(id,lv,ban,ty,target,night=false){
  // Only the effectiveness of types this member actually knows can change
  // the move frontier. Keep learn and accuracy ties in the original order.
  const key=!night&&!ban?.length&&D.bloc.sp[id]?.[1]===ty?id:
    (night?"night|":"")+id+'|'+ty+(ban?.length?'|'+lv+'|'+ban:'');
  let source=ugMoves.get(key);
  if(!source){
    const types=[],learn=[];
    let firstAttack=Infinity;
    for(const [level,mv] of engLearnOf(id,lv,ban)){
      if(mv[5]||mv[3]<=0)continue;
      if(level<firstAttack)firstAttack=level;
      const type=mv[1],stab=(ty.includes(type)?1.5:1)*(night&&(type==='dark'||type==='ghost')?1.1:1);
      let ix=types.indexOf(type);
      if(ix<0){ix=types.length;types.push(type)}
      learn.push({ix,level,mv,stab,byEff:new Map()});
    }
    source={types,learn,firstAttack,byTypes:new WeakMap(),profiles:new Map()};
    if(ugMoves.size>=1024)ugMoves.delete(ugMoves.keys().next().value);
    ugMoves.set(key,source);
  }
  let opts=source.byTypes.get(target);
  if(opts)return opts;
  const {types,learn,firstAttack}=source,effs=types.map(t=>clampEff(t,target));
  const profile=effs.join(',');
  opts=source.profiles.get(profile);
  if(opts){source.byTypes.set(target,opts);return opts}
  const raw=[],firstLearn=firstLearn504(id);
  let maxLv=0;
  for(const step of learn){
    const eff=effs[step.ix];
    if(!eff)continue;
    if(step.level>maxLv)maxLv=step.level;
    let info=step.byEff.get(eff);
    if(!info){info=ugMoveInfo(step.mv,step.level,eff,step.stab);step.byEff.set(eff,info)}
    raw.push(info);
  }
  const options=[];
  for(let i=0;i<raw.length;i++){
    const m=raw[i];let dom=false;
    for(let j=0;j<options.length;j++){const k=options[j];if(k.level<=m.level&&ugDomOpt(k,m,false)){dom=true;break}}
    if(!dom)options.push(m);
  }
  const optionsMax=[];
  for(let i=0;i<options.length;i++){
    const m=options[i];let dom=false;
    for(let j=0;j<options.length;j++){if(j===i)continue;if(ugDomOpt(options[j],m,j>i)){dom=true;break}}
    if(!dom)optionsMax.push(m);
  }
  options.firstAttack=optionsMax.firstAttack=firstAttack;
  options.firstLearn=optionsMax.firstLearn=firstLearn;
  const sortedLethal=raw.slice().sort((a,b)=>b.acc-a.acc||b.pow-a.pow);
  const lethal=[];
  for(let i=0;i<sortedLethal.length;i++){
    const m=sortedLethal[i];let dom=false;
    if(!(m.acc===100&&m.mhKind)){
      for(let j=0;j<lethal.length;j++){const k=lethal[j];if(k.level<=m.level&&ugDomLethal(k,m)){dom=true;break}}
    }
    if(!dom)lethal.push(m);
  }
  const lethalMax=[];
  for(let i=0;i<lethal.length;i++){
    const m=lethal[i];let dom=false;
    if(!(m.acc===100&&m.mhKind)){
      for(let j=0;j<lethalMax.length;j++){if(ugDomLethal(lethalMax[j],m)){dom=true;break}}
    }
    if(!dom)lethalMax.push(m);
  }
  let hp689=0;
  for(const m of raw){
    if(m.dyn===7)hp689|=1;
    if(m.dyn===9)hp689|=8;
    if(m.dyn===8)hp689|=2;
    if(m.dyn===4)hp689|=4;
  }
  opts={options,optionsMax,lethal,lethalMax,maxLv,dynamic:raw.some(m=>m.dyn),hp689};
  source.profiles.set(profile,opts);
  source.byTypes.set(target,opts);
  return opts;
}
// For switching we need only the score. Avoid building all the attack
// objects, status lists and per-status caches for the two idle teammates.
const ugGaps=G.PCPCombatCore569?.LEVEL_GAP||Float64Array.from({length:201},(_,i)=>Math.pow(1.06,i-100));
function ugOpening(att,def,opts,gap){
  const a=att.st,d=def.st,lv=2*att.lv/5+2,attLv=att.lv,aAtk=a.atk,aSpa=a.spa,dDef=d.def,dSpd=d.spd;
  let best=null,bv=0,base=0;
  for(let j=0;j<opts.length;j++){
    const opt=opts[j];
    if(opt.level>attLv)continue;
    const damage=lv*(opt.dyn===9?20:opt.pow)*(opt.phys?aAtk:aSpa)/(opt.phys?dDef:dSpd)/50+2;
    const v=damage*opt.factor*opt.eff;
    if(v>bv){bv=v;best=opt;base=damage}
  }
  if(!best){
    if(attLv<opts.firstAttack&&attLv>=opts.firstLearn)return 0;
    best=ugFallback??=ugMoveInfo(ENG_STRUGGLE,0,1,1);
    base=lv*best.pow*(best.phys?aAtk:aSpa)/(best.phys?dDef:dSpd)/50+2;
  }
  return (((base*best.mult*gap*.925)|0)||1)*best.accF;
}
function ugMatch(att,def,moves,gap){
  const live=livePair736(moves,att.lv,att.st,def.st,att.maxHp,def.maxHp,gap,true);
  return {moves,att,def,best:null,lethal:null,gap,l0:null,main:null,live};
}
function ugBest(side,idx){
  if(idx===0&&side.main)return side.main;
  if(idx!==0&&side.best?.[idx])return side.best[idx];
  const {att,def,moves}=side,a=att.st,d=def.st,ac=idx/3|0,dc=idx%3,lv=att.lv,c=2*lv/5+2;
  const aAtk=ac===1?a.atk*.75:a.atk,aSpa=ac===2?a.spa*.75:a.spa;
  const dDef=dc===1?Math.max(1,d.def*.75):Math.max(1,d.def),dSpd=dc===2?Math.max(1,d.spd*.75):Math.max(1,d.spd);
  const list=lv>=moves.maxLv?moves.optionsMax:moves.options;
  let best=null,bv=0;
  for(let j=0;j<list.length;j++){
    const opt=list[j];
    if(opt.level>lv)continue;
    const v=(c*opt.pow*(opt.phys?aAtk:aSpa)/(opt.phys?dDef:dSpd)/50+2)*opt.factor*opt.eff;
    if(v>bv){bv=v;best=opt}
  }
  if(!best)best=lv<moves.options.firstAttack&&lv>=moves.options.firstLearn
    ?(ugNothing??=ugMoveInfo(ENG_NOTHING,0,1,1))
    :(ugFallback??=ugMoveInfo(ENG_STRUGGLE,0,1,1));
  const spec=ugSpec(best,lv,best.phys?aAtk:aSpa,best.phys?dDef:dSpd,side.gap);
  if(!idx)side.main=spec;else (side.best??=[])[idx]=spec;
  return spec;
}
function ugFinisherHit(side,list,hp){
  for(let row=list.head;row;row=row.next)if(hp<=row.min)
    return row.spec||(row.spec=ugSpec(row.opt,side.att.lv,row.atk,row.df,side.gap));
  return null;
}
// Exact threshold for each move under the game's minimum roll. In priority
// order a move unable to beat a previous threshold can never be selected.
function ugFinisher(side,idx,hp,enemyMult){
  let list=idx===0?side.l0:side.lethal?.[idx];
  if(!list){
    const {att,def,gap,moves}=side,a=att.st,d=def.st,ac=idx/3|0,dc=idx%3,lv=att.lv,c=2*lv/5+2;
    const aAtk=ac===1?a.atk*.75:a.atk,aSpa=ac===2?a.spa*.75:a.spa;
    const dDef=dc===1?Math.max(1,d.def*.75):Math.max(1,d.def),dSpd=dc===2?Math.max(1,d.spd*.75):Math.max(1,d.spd);
    list={max:0,head:null};
    if(idx===0)side.l0=list;else (side.lethal??=[])[idx]=list;
    const src=lv>=moves.maxLv?moves.lethalMax:moves.lethal;
    let last=null,high=0;
    for(let j=0;j<src.length;j++){
      const opt=src[j];
      if(opt.level>lv)continue;
      const atk=opt.phys?aAtk:aSpa,df=opt.phys?dDef:dSpd;
      const base=c*opt.minPower*atk/df/50+2;
      const raw=((base*opt.stab*opt.eff*gap*.85)|0)||1;
      const min=enemyMult===1?raw:Math.max(1,Math.round(raw*enemyMult));
      if(min>high){
        high=min;const row={min,opt,atk,df,spec:null,next:null};if(last)last.next=row;else list.head=row;last=row;
        if(high>=def.maxHp)break;
      }
    }
    list.max=high;
  }
  if(hp>list.max)return null;
  return ugFinisherHit(side,list,hp);
}
let baseSeq210=0;
function ugFoeBaseOf(fid,fLv=100){
  const lv=fLv>=100?100:fLv,fk=lv===100?fid:-(fid*128+lv);
  let e=engUgFoeCache.get(fk);
  if(!e){const sp=D.bloc.sp[fid],st=ugEngStatsOf(fid,lv,1,null,null);
    let imm=0;if(sp[1].includes('fire'))imm|=2;if(sp[1].includes('poison')||sp[1].includes('steel'))imm|=4;if(sp[1].includes('ice'))imm|=16;if(sp[1].includes('electric'))imm|=32;
    e={ty:sp[1],st,imm,index:++baseSeq210};if(engUgFoeCache.size>=16384)engUgFoeCache.clear();engUgFoeCache.set(fk,e)}
  return e}
function ugAllyBase689(m,sh){
  const o=m._o||EMPTY_O,lv=Math.min(100,o.level??m.l??100),rk=Math.min(5,Math.max(0,Math.floor(+(o.rank??m.r)||0)));
  const shB=ugShinyBonus(m,sh),Yn=(1+shB)*(1+ugGod736(m,sh))*(m.statMult||1)*Math.pow(D.ug.rules.RANK_STAT,rk);
  const st=ugEngStatsOf(m.i,lv,Yn,m,o);
  const Et=Math.min(2.5,1+1.5*lv/100),maxHp=Math.floor(st.hp*Et*1.1);
  return {o,lv,Yn,st,maxHp};
}
function ugCompileAlly(m,sh,night=false,local252=false){
  const {o,lv,Yn,st,maxHp}=ugAllyBase689(m,sh),sp=D.bloc.sp[m.i];
  let imm=0;if(sp[1].includes('fire'))imm|=2;if(sp[1].includes('poison')||sp[1].includes('steel'))imm|=4;if(sp[1].includes('ice'))imm|=16;if(sp[1].includes('electric'))imm|=32;
  // Only effective stats influence combat. Training changes inside the
  // same rounded stat band can safely reuse the previous simulation.
  const key=[m.i,lv,st.hp,st.atk,st.def,st.spa,st.spd,st.spe,(m.b||[]).join(',')].join('|');
  const copy=m.i===132?{mult:Yn,m,o}:null;
  const copyKey=copy?'|'+JSON.stringify([Yn,m.taste,o.taste,o.cm]):'';
  return {id:m.i,lv,st,ty:sp[1],maxHp,spe:st.spe,imm,ban:m.b||null,key:key+copyKey+(night?"|night":"")+(local252?"|local252":""),night,local252,copy,matchups:new Map(),
    confSelf:Math.max(1,Math.floor((2*lv/5+2)*40*st.atk/Math.max(1,st.def)/50+2))}}
// Compare two individuals of the exact same form, not merely their family.
// Strict stat dominance wins. Prefer shiny only as a tie-breaker.
C.ugBetterCopy=(a,b,sh)=>{
  if(!a||!b||a.i!==b.i||a.u===b.u||!D.bloc?.sp[a.i]||!D.ug?.rules||
     a.l<b.l||JSON.stringify(a.b||[])!==JSON.stringify(b.b||[]))return false;
  const left=ugCompileAlly(a,sh),right=ugCompileAlly(b,sh);
  const stats=['atk','def','spa','spd','spe'];
  if(left.maxHp<right.maxHp||stats.some(k=>left.st[k]<right.st[k]))return false;
  return left.maxHp>right.maxHp||stats.some(k=>left.st[k]>right.st[k])||!!a.s&&!b.s;
};
function ugAttackForm(att,def){
  if(att.id!==132||def.id===132)return att;
  const {mult,m,o}=att.copy;
  const st=ugEngStatsOf(def.id,att.lv,mult,m,o);
  return {id:def.id,lv:att.lv,ty:def.ty,st,maxHp:Math.floor(st.hp*Math.min(2.5,1+1.5*att.lv/100)*1.1)};
}
function ugMatchup(ally,foe){
  let moves=ally.matchups.get(foe.id);
  if(!moves){
    const id=ally.id,fid=foe.id;
    moves={
      ally:ugOptions(id===132?fid:id,ally.lv,ally.ban,id===132?foe.ty:ally.ty,foe.ty,ally.night),
      foe:ugOptions(fid===132?id:fid,foe.lv,null,fid===132?ally.ty:foe.ty,ally.ty,ally.night),
      status:engStatusMoves(id,ally.lv,foe.ty,ally.ban)
    };
    ally.matchups.set(fid,moves);
  }
  return moves;
}
// The official switch score is the ratio of turns survived at full HP.
// Damage is mode-specific. Reuse only the ratio and form preference.
function switchRatio736(allyMaxHp,foeMaxHp,damageToFoe,damageToAlly){
  return (damageToAlly>0?Math.max(1,allyMaxHp/damageToAlly):1e3)/(damageToFoe>0?Math.max(1,foeMaxHp/damageToFoe):1e3);
}
function pickGod736(current,base,faces,ratioOf){
  let best=current,val=Math.log2(ratioOf(current))+.05;
  for(let j=-1;j<faces.length;j++){
    const cand=j<0?base:faces[j];
    if(cand===current)continue;
    const next=Math.log2(ratioOf(cand));
    if(next>val){val=next;best=cand}
  }
  return best;
}
C.switchRatio736=switchRatio736;
C.pickGod736=pickGod736;
function ugSwitchScore(ally,foe){
  // Two untransformed Ditto cannot copy a damaging move from each other.
  // Their opening damage estimates are both zero (a neutral switch score).
  if(ally.local252&&ally.id===132&&foe.id===132)return 1;
  const moves=ugMatchup(ally,foe),diff=ally.lv-foe.lv;
  const af=ally.id===132&&foe.id!==132?ugAttackForm(ally,foe):ally;
  const ff=foe.id===132&&ally.id!==132?ugAttackForm(foe,ally):foe;
  const da=ugOpening(af,foe,ally.lv>=moves.ally.maxLv?moves.ally.optionsMax:moves.ally.options,ugGaps[100+diff]);
  const df=ugOpening(ff,ally,foe.lv>=moves.foe.maxLv?moves.foe.optionsMax:moves.foe.options,ugGaps[100-diff]);
  return switchRatio736(ally.maxHp,foe.maxHp,da,df);
}
function ugCompilePair(ally,foe){
  const moves=ugMatchup(ally,foe),diff=ally.lv-foe.lv;
  const a=ugMatch(ugAttackForm(ally,foe),foe,moves.ally,ugGaps[100+diff]),f=ugMatch(ugAttackForm(foe,ally),ally,moves.foe,ugGaps[100-diff]);
  if(!a.live)ugBest(a,0);if(!f.live)ugBest(f,0);
  return {a,f,aSm:moves.status,fSm:engStatusMoves(foe.id,foe.lv,ally.ty,null)};
}
// Scale and round EACH foe stat before selecting moves, as in combat.
// One entry per encounter across the whole team, independent of current HP.
function ugEncounter(allies,fid,lv,sf){
  const base=ugFoeBaseOf(fid,lv);
  const st=sf===1?base.st:ugEngStatsOf(fid,lv,sf,null,null);
  const foe={id:fid,ty:base.ty,lv,st,imm:base.imm,copy:fid===132?{mult:sf}:null,maxHp:Math.floor(st.hp*Math.min(2.5,1+1.5*lv/100)*1.1)};
  const scores=[],pairs=[],records=[];
  for(let j=0;j<allies.length;j++){
    const al=allies[j],cache=al.rows176;
    if(!cache||lv!==100){
      if(cache&&sf===1&&al.lv===100){
        // Scores only, indexed by the exact compiled foe. A collision
        // replaces an entry, never reuses the wrong species or level.
        const score=al.fastScore210??=new Float64Array(8192);
        const ix=(base.index&4095)*2;
        if(score[ix]!==base.index){score[ix+1]=ugSwitchScore(al,foe);score[ix]=base.index}
        scores.push(score[ix+1]);
      }else scores.push(ugSwitchScore(al,foe));
      continue
    }
    let slot=cache.get(fid);
    if(!slot){
      if(cache.size>=96)cache.delete(cache.keys().next().value);
      cache.set(fid,slot=new Map());
    }
    let rec=slot.get(sf);
    if(!rec){
      if(slot.size>=8)slot.delete(slot.keys().next().value);
      slot.set(sf,rec={score:ugSwitchScore(al,foe),pair:null});
    }
    scores.push(rec.score);records[j]=rec;pairs[j]=rec.pair;
  }
  const conf=Math.max(1,Math.floor((2*lv/5+2)*40*st.atk/Math.max(1,st.def)/50+2));
  return {foe,scores,pairs,conf,records};
}
// The compressed grid omits certain regional evolutions, Fairy and Ditto.
// Screen eligible substitutes for those matchups separately. This only adds
// challengers; the full simulation still decides whether to replace anyone.
C.ugReserveRank=(m,sh)=>{
  if(!D.bloc?.sp?.[m.i])return 0;
  // Screening needs just the rounded stats, no ban keys or move tables.
  const {st:s,maxHp}=ugAllyBase689(m,sh);
  return maxHp*(s.def+s.spd)*Math.max(s.atk,s.spa);
};
C.ugCoverageProbe=(b,sh,team)=>{
  if(team.length!==3||!C.canEngUg(b,team))return null;
  const table=D.ug.biomes[b],wild=C.ugWild(b,sh.ugLimit??721),guards=C.ugGuards(b);
  const missing=wild.filter(i=>!table.wild.includes(i));
  const bosses=guards.filter(i=>!table.guards.includes(i));
  if(!missing.length&&!bosses.length)return null;
  const foes=[...missing.map(i=>ugEncounter([],i,100,1).foe),...bosses.map(i=>ugEncounter([],i,100,2).foe)];
  const cache=new Map();
  function profile(m){
    const ally=ugCompileAlly(m,sh,false);
    if(!cache.has(ally.key))cache.set(ally.key,foes.map(f=>Math.log1p(ugSwitchScore(ally,f))));
    return cache.get(ally.key);
  }
  const old=team.map(profile);
  const kept=old.map((_,k)=>foes.map((f,j)=>Math.max(old[(k+1)%3][j],old[(k+2)%3][j])));
  return m=>{
    if(!D.bloc.sp[m.i])return null;
    const next=profile(m);
    return kept.map((cover,k)=>{
      let gain=0;
      for(let j=0;j<foes.length;j++){
        const weight=j<missing.length?1/wild.length:1/(D.ug.rules.GUARD_EVERY*guards.length);
        gain+=weight*(Math.max(next[j],cover[j])-Math.max(old[k][j],cover[j]));
      }
      return gain;
    });
  };
};
// Extracted from the packaged simulator's BASE_EXP and Game.levelXp.
// The full ranking remains fixed-level. Reprice the selected party only.
const [ugBase123,ugLevel123]=[{"1":64,"2":142,"3":236,"4":62,"5":142,"6":240,"7":63,"8":142,"9":239,"10":39,"11":72,"12":178,"13":39,"14":72,"15":178,"16":50,"17":122,"18":216,"19":51,"20":145,"21":52,"22":155,"23":58,"24":157,"25":112,"26":218,"27":60,"28":158,"29":55,"30":128,"31":227,"32":55,"33":128,"34":227,"35":113,"36":217,"37":60,"38":177,"39":95,"40":196,"41":49,"42":159,"43":64,"44":138,"45":221,"46":57,"47":142,"48":61,"49":158,"50":53,"51":149,"52":58,"53":154,"54":64,"55":175,"56":61,"57":159,"58":70,"59":194,"60":60,"61":135,"62":230,"63":62,"64":140,"65":225,"66":61,"67":142,"68":227,"69":60,"70":137,"71":221,"72":67,"73":180,"74":60,"75":137,"76":223,"77":82,"78":175,"79":63,"80":172,"81":65,"82":163,"83":132,"84":62,"85":165,"86":65,"87":166,"88":65,"89":175,"90":61,"91":184,"92":62,"93":142,"94":225,"95":77,"96":66,"97":169,"98":65,"99":166,"100":66,"101":172,"102":65,"103":186,"104":64,"105":149,"106":159,"107":159,"108":77,"109":68,"110":172,"111":69,"112":170,"113":395,"114":87,"115":172,"116":59,"117":154,"118":64,"119":158,"120":68,"121":182,"122":161,"123":100,"124":159,"125":172,"126":173,"127":175,"128":172,"129":40,"130":189,"131":187,"132":101,"133":65,"134":184,"135":184,"136":184,"137":79,"138":71,"139":173,"140":71,"141":173,"142":180,"143":189,"144":261,"145":261,"146":261,"147":60,"148":147,"149":270,"150":306,"151":270,"152":64,"153":142,"154":236,"155":62,"156":142,"157":240,"158":63,"159":142,"160":239,"161":43,"162":145,"163":52,"164":158,"165":53,"166":137,"167":50,"168":140,"169":241,"170":66,"171":161,"172":41,"173":44,"174":42,"175":49,"176":142,"177":64,"178":165,"179":56,"180":128,"181":230,"182":221,"183":88,"184":189,"185":144,"186":225,"187":50,"188":119,"189":207,"190":72,"191":36,"192":149,"193":78,"194":42,"195":151,"196":184,"197":184,"198":81,"199":172,"200":87,"201":118,"202":142,"203":159,"204":58,"205":163,"206":145,"207":86,"208":179,"209":60,"210":158,"211":88,"212":175,"213":177,"214":175,"215":86,"216":66,"217":175,"218":50,"219":151,"220":50,"221":158,"222":144,"223":60,"224":168,"225":116,"226":170,"227":163,"228":66,"229":175,"230":243,"231":66,"232":175,"233":180,"234":163,"235":88,"236":42,"237":159,"238":61,"239":72,"240":73,"241":172,"242":608,"243":261,"244":261,"245":261,"246":60,"247":144,"248":270,"249":306,"250":306,"251":270,"252":62,"253":142,"254":239,"255":62,"256":142,"257":239,"258":62,"259":142,"260":241,"261":56,"262":147,"263":56,"264":147,"265":56,"266":72,"267":178,"268":72,"269":173,"270":44,"271":119,"272":216,"273":44,"274":119,"275":216,"276":54,"277":159,"278":54,"279":154,"280":40,"281":97,"282":233,"283":54,"284":159,"285":59,"286":161,"287":56,"288":154,"289":252,"290":53,"291":160,"292":83,"293":48,"294":126,"295":221,"296":47,"297":166,"298":38,"299":75,"300":52,"301":140,"302":133,"303":133,"304":66,"305":151,"306":239,"307":56,"308":144,"309":59,"310":166,"311":142,"312":142,"313":151,"314":151,"315":140,"316":60,"317":163,"318":61,"319":161,"320":80,"321":175,"322":61,"323":161,"324":165,"325":66,"326":165,"327":126,"328":58,"329":119,"330":234,"331":67,"332":166,"333":62,"334":172,"335":160,"336":160,"337":161,"338":161,"339":58,"340":164,"341":62,"342":164,"343":60,"344":175,"345":71,"346":173,"347":71,"348":173,"349":40,"350":189,"351":147,"352":154,"353":59,"354":159,"355":59,"356":159,"357":161,"358":159,"359":163,"360":52,"361":60,"362":168,"363":58,"364":144,"365":239,"366":69,"367":170,"368":170,"369":170,"370":116,"371":60,"372":147,"373":270,"374":60,"375":147,"376":270,"377":261,"378":261,"379":261,"380":270,"381":270,"382":302,"383":302,"384":306,"385":270,"386":270,"387":64,"388":142,"389":236,"390":62,"391":142,"392":240,"393":63,"394":142,"395":239,"396":49,"397":119,"398":218,"399":50,"400":144,"401":39,"402":134,"403":53,"404":127,"405":235,"406":56,"407":232,"408":70,"409":173,"410":70,"411":173,"412":45,"413":148,"414":148,"415":49,"416":166,"417":142,"418":66,"419":173,"420":55,"421":158,"422":65,"423":166,"424":169,"425":70,"426":174,"427":70,"428":168,"429":173,"430":177,"431":62,"432":158,"433":57,"434":66,"435":168,"436":60,"437":175,"438":58,"439":62,"440":110,"441":144,"442":170,"443":60,"444":144,"445":270,"446":78,"447":57,"448":184,"449":66,"450":184,"451":66,"452":175,"453":60,"454":172,"455":159,"456":66,"457":161,"458":69,"459":67,"460":173,"461":179,"462":241,"463":180,"464":241,"465":187,"466":243,"467":243,"468":245,"469":180,"470":184,"471":184,"472":179,"473":239,"474":241,"475":233,"476":184,"477":236,"478":168,"479":154,"480":261,"481":261,"482":261,"483":306,"484":306,"485":270,"486":302,"487":306,"488":270,"489":216,"490":270,"491":270,"492":270,"493":324,"494":270,"495":62,"496":145,"497":238,"498":62,"499":146,"500":238,"501":62,"502":145,"503":238,"504":51,"505":147,"506":55,"507":130,"508":225,"509":56,"510":156,"511":63,"512":174,"513":63,"514":174,"515":63,"516":174,"517":58,"518":170,"519":53,"520":125,"521":220,"522":59,"523":174,"524":56,"525":137,"526":232,"527":65,"528":149,"529":66,"530":178,"531":390,"532":61,"533":142,"534":227,"535":59,"536":134,"537":229,"538":163,"539":163,"540":62,"541":133,"542":225,"543":52,"544":126,"545":218,"546":56,"547":168,"548":56,"549":168,"550":161,"551":58,"552":123,"553":234,"554":63,"555":168,"556":161,"557":65,"558":170,"559":70,"560":171,"561":172,"562":61,"563":169,"564":71,"565":173,"566":71,"567":177,"568":66,"569":166,"570":66,"571":179,"572":60,"573":165,"574":58,"575":137,"576":221,"577":58,"578":130,"579":221,"580":61,"581":166,"582":61,"583":138,"584":241,"585":67,"586":166,"587":150,"588":63,"589":173,"590":59,"591":162,"592":67,"593":168,"594":165,"595":64,"596":165,"597":61,"598":171,"599":60,"600":154,"601":234,"602":55,"603":142,"604":232,"605":67,"606":170,"607":55,"608":130,"609":234,"610":64,"611":144,"612":243,"613":61,"614":177,"615":180,"616":61,"617":173,"618":165,"619":70,"620":179,"621":170,"622":61,"623":169,"624":68,"625":172,"626":172,"627":70,"628":179,"629":74,"630":179,"631":169,"632":169,"633":60,"634":147,"635":270,"636":72,"637":248,"638":261,"639":261,"640":261,"641":261,"642":261,"643":306,"644":306,"645":270,"646":297,"647":261,"648":270,"649":270,"650":63,"651":142,"652":239,"653":61,"654":143,"655":240,"656":63,"657":142,"658":239,"659":47,"660":148,"661":56,"662":134,"663":175,"664":40,"665":75,"666":185,"667":74,"668":177,"669":61,"670":130,"671":248,"672":70,"673":186,"674":70,"675":173,"676":165,"677":71,"678":163,"679":65,"680":157,"681":234,"682":68,"683":162,"684":68,"685":168,"686":58,"687":169,"688":61,"689":175,"690":64,"691":173,"692":66,"693":100,"694":58,"695":168,"696":72,"697":182,"698":72,"699":104,"700":184,"701":175,"702":151,"703":100,"704":60,"705":158,"706":270,"707":165,"708":62,"709":166,"710":67,"711":173,"712":61,"713":180,"714":49,"715":187,"716":306,"717":306,"718":270,"719":270,"720":270,"721":270,"17201":41,"20101":118,"20102":118,"20103":118,"20104":118,"20105":118,"20106":118,"20107":118,"20108":118,"20109":118,"20110":118,"20111":118,"20112":118,"20113":118,"20114":118,"20115":118,"20116":118,"20117":118,"20118":118,"20119":118,"20120":118,"20121":118,"20122":118,"20123":118,"20124":118,"20125":118,"20126":118,"20127":118,"35101":147,"35102":147,"35103":147,"38601":270,"38602":270,"38603":270,"41201":45,"41202":45,"41301":148,"41302":148,"42101":158,"42201":65,"42301":166,"47901":154,"47902":154,"47903":154,"47904":154,"47905":154,"48701":306,"49201":270,"49301":324,"49302":324,"49303":324,"49304":324,"49305":324,"49306":324,"49307":324,"49308":324,"49309":324,"49310":324,"49311":324,"49312":324,"49313":324,"49314":324,"49315":324,"49316":324,"49317":324,"52101":220,"55001":161,"55501":168,"58501":67,"58502":67,"58503":67,"58601":166,"58602":166,"58603":166,"59201":67,"59301":168,"64101":261,"64201":261,"64501":270,"64601":297,"64602":297,"64801":270,"64901":270,"64902":270,"64903":270,"64904":270,"66601":185,"66602":185,"66603":185,"66604":185,"66605":185,"66606":185,"66607":185,"66608":185,"66609":185,"66610":185,"66611":185,"66612":185,"66613":185,"66614":185,"66615":185,"66616":185,"66617":185,"66618":185,"66619":185,"66801":177,"66901":61,"66902":61,"66903":61,"66904":61,"67001":130,"67002":130,"67003":130,"67004":130,"67101":248,"67102":248,"67103":248,"67104":248,"67601":165,"67602":165,"67603":165,"67604":165,"67605":165,"67606":165,"67607":165,"67608":165,"67609":165,"67801":163,"68101":234,"70031":236,"70061":240,"70062":240,"70091":239,"70151":178,"70181":216,"70651":225,"70801":172,"70941":225,"71001":67,"71002":67,"71003":67,"71101":173,"71102":173,"71103":173,"71151":172,"71271":175,"71301":189,"71421":180,"71501":306,"71502":306,"71811":230,"72001":270,"72081":179,"72121":175,"72141":175,"72291":175,"72481":270,"72541":239,"72571":239,"72601":241,"72821":233,"73021":133,"73031":133,"73061":239,"73081":144,"73101":166,"73191":161,"73231":161,"73341":172,"73541":159,"73591":163,"73621":168,"73731":270,"73761":270,"73801":270,"73811":270,"73821":302,"73831":302,"73841":306,"74281":168,"74451":270,"74481":184,"74601":173,"74751":233,"75311":390,"77191":270,"90025":112,"90125":112,"90225":112},{"1":10,"2":14,"3":21,"4":32,"5":48,"6":68,"7":95,"8":127,"9":166,"10":210,"11":262,"12":321,"13":387,"14":460,"15":541,"16":630,"17":728,"18":833,"19":947,"20":1070,"21":1202,"22":1343,"23":1493,"24":1652,"25":1821,"26":2000,"27":2189,"28":2388,"29":2597,"30":2816,"31":3046,"32":3286,"33":3537,"34":3800,"35":4073,"36":4357,"37":4652,"38":4959,"39":5277,"40":5608,"41":5949,"42":6303,"43":6669,"44":7046,"45":7436,"46":7839,"47":8253,"48":8680,"49":9120,"50":9573,"51":10039,"52":10517,"53":11008,"54":11513,"55":12031,"56":12562,"57":13107,"58":13665,"59":14237,"60":14823,"61":15422,"62":16036,"63":16663,"64":17305,"65":17960,"66":18630,"67":19314,"68":20013,"69":20727,"70":21454,"71":22197,"72":22954,"73":23727,"74":24514,"75":25316,"76":26134,"77":26966,"78":27814,"79":28677,"80":29556,"81":30450,"82":31360,"83":32285,"84":33226,"85":34183,"86":35156,"87":36145,"88":37150,"89":38171,"90":39208,"91":40262,"92":41331,"93":42418,"94":43520,"95":44639,"96":45775,"97":46928,"98":48097,"99":49283,"100":50486}];
C.ugEarn123=(id,level,active)=>{
  const low=level<10?1+2*Math.min(1,(10-level)/8):1;
  return Math.round(low*ugLevel123[level]/15*Math.sqrt((ugBase123[id]||60)/60)*(active?1.1:1));
};
function pair210(encounter,i,ally){
  const r=encounter.records[i];
  return encounter.pairs[i]=r?(r.pair??=ugCompilePair(ally,encounter.foe)):ugCompilePair(ally,encounter.foe);
}
// Simulation-only paths. The map stream is independent of the fight stream.
// Reuse the same ordered opponents across substitutions, never current HP or status.
// Keep up to 24 (biome, limit, start, seed) simulation maps warm in LRU memory.
// Eliminates cache thrashing across 6 biomes and paired CRN streams.
const simMaps210=new Map();
// Share immutable foe stats and matchup rows across all teams on a cave.
// Scale participates in the exact index. Never cache HP, RNG or turn state.
const fixedMaps218=new Map();
function fixedMap218(b,limit,wild,guards,R,rankPow){
  const key=b+'|'+limit;
  let m=fixedMaps218.get(key);
  if(!m){
    m=trialMap210(b,limit,1,'fixed218',wild,guards,R,rankPow,true);
    if(fixedMaps218.size>=6)fixedMaps218.delete(fixedMaps218.keys().next().value);
    fixedMaps218.set(key,m);
  }
  return m;
}
function trialMap210(b,limit,start,seed,wild,guards,R,rankPow,noStore=false){
  const key=[b,limit,start,seed].join('|');
  if(!noStore){
    const old=simMaps210.get(key);
    if(old&&old.wild===wild&&old.rules===R){
      simMaps210.delete(key);simMaps210.set(key,old);
      return old;
    }
  }
  const foes=foePool570.foes,paths=[];
  const F=R.FOE_RANKS,E=R.EXTRA_FIGHTS,mx=R.RANK_MAX,last=F.FROM+mx*F.EVERY;
  function path(run){
    if(paths[run])return paths[run];
    const roll=rng(((seed>>>0)+Math.imul(run+1,2654435761))>>>0||1);
    // Statistical CRN draws for the two swaps depend on the fight position,
    // never on the combatants. Carry the permutation across camps and path
    // extensions. Keep its three 2-bit slots below the bounded foe index.
    const order=[0,1,2],runKey=(seed>>>0)^Math.imul(run+1,2654435761);
    let a=new Int32Array(1024),pos=0;
    function append(idx,f,k){
      let fa=(runKey^Math.imul(f,2246822519)^Math.imul(k,3266489917))||2;
      for(let i=2;i>0;i--){
        fa=fa+0x6D2B79F5|0;
        let t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;
        const j=(((t^t>>>14)>>>0)*2.3283064365386963e-10*(i+1))|0,tmp=order[i];
        order[i]=order[j];order[j]=tmp;
      }
      a[pos++]=(idx<<6)|(order[2]<<4)|(order[1]<<2)|order[0];
    }
    const ensure=need=>{if(pos+need>=a.length){const na=new Int32Array(a.length*2);na.set(a);a=na;p.a=a}};
    const p={a,until:start-1,extend(end){
    for(let f=p.until+1;f<=end;f++){
      ensure(10);
      const lv=Math.min(100,Math.round(R.LV0+(f-1)*R.STEP)),scale=f<=last?1:1+(f-last)*(F.AFTER||0);
      const x=f<F.FROM?0:Math.min(mx,(f-F.FROM)/F.EVERY),lo=x|0,hi=f<F.FROM?0:Math.min(mx,lo+1),chance=x-lo;
      let k=0;
      const add=()=>{const id=wild[(roll()*wild.length)|0],r=lo===hi||roll()<chance?hi:lo;append(foePoolIndex570(id,lv,rankPow[r]*scale),f,++k)};
      add();
      if(f>E.FROM){const ex=E.MAX*Math.min(1,(f-E.FROM)/(E.TO-E.FROM)),n=(ex|0)+(ex%1&&roll()<ex%1?1:0);for(let i=0;i<n;i++)add()}
      if(roll()<R.CAMP)a[pos++]=-2;
      if(f%R.GUARD_EVERY===0){a[pos++]=-2;append(foePoolIndex570(guards[(roll()*guards.length)|0],lv,(scale*R.GUARD_MULT)*rankPow[hi]),f,++k)}
      a[pos++]=-1;
    }
    p.until=end;
    }};
    paths[run]=p;return p
  }
  const built={key,wild,rules:R,foes,path,index:foePoolIndex570};
  if(!noStore){
    if(simMaps210.size>=48)simMaps210.delete(simMaps210.keys().next().value);
    simMaps210.set(key,built);
  }
  return built;
}
// Only skip a guaranteed first strike. Account for accuracy, crit and
// damage draws, even when damage cannot affect the surviving side.
function instant210(al,foe){
  if(al.spe<=foe.st.spe||al.id===132||foe.id===132)return false;
  const alMoves=ugMatchup(al,foe).ally,moves=al.lv>=alMoves.maxLv?alMoves.lethalMax:alMoves.lethal,st=al.st,d=foe.st;
  const gap=ugGaps[100+al.lv-foe.lv],c=2*al.lv/5+2;
  for(let i=0;i<moves.length;i++){
    const opt=moves[i];
    if(opt.level>al.lv)continue;
    if(opt.acc<100||opt.mhKind||opt.dyn)return false;
    const raw=c*opt.pow*(opt.phys?st.atk:st.spa)/Math.max(1,opt.phys?d.def:d.spd)/50+2;
    if(Math.floor(raw*opt.stab*opt.eff*gap*.85)>=foe.maxHp)
      return Math.floor(raw*(opt.mult*gap)*.85)>=foe.maxHp;
  }
  return false;
}
function fill210(row,allies){
  const {idx,foe}=row;
  for(let j=0;j<allies.length;j++){
    const al=allies[j];
    if(idx>=al.scores570.length)ensureAllyCap570(al,idx);
    if(!al.scores570[idx])al.scores570[idx]=ugSwitchScore(al,foe);
  }
}
function pair211(row,al){
  const table=al.pairsArr579,idx=row.idx;
  let item=table[idx];
  if(item)return item;
  return table[idx]=ugCompilePair(al,row.foe);
}
const UG_SR_RES=[1,0.6,0.36,0.25];
const ugRankPowCache=new Map();
const ugBufOrd252=new Int32Array(3),ugBufHp=new Int32Array(3),ugBufSt=new Uint8Array(3),ugBufSlp=new Uint8Array(3),ugBufBit=new Uint8Array(3),ugBufCnf=new Uint8Array(3),ugBufPity=new Uint8Array(3),ugBufSR=new Uint8Array(3),ugBufOrd=new Int32Array(3),ugStatOut570=new Int32Array(2);
const ugFa579=new Int32Array(1),ugStVal579=new Int32Array(1);
function ugU32_579(){
  let c=ugFa579[0]+0x6D2B79F5|0;ugFa579[0]=c;
  let t=Math.imul(c^c>>>15,1|c);t=t+Math.imul(t^t>>>7,61|t)^t;
  return (t^t>>>14)>>>0;
}
function ugRollMulti579(spec,mv,foeDmg,tHp){
  let fa=ugFa579[0],t;
  let hits=mv.mhN;
  if(mv.mhKind===2){
    fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;
    let u=((t^t>>>14)>>>0)*2.3283064365386963e-10;
    hits=2;for(let jj=0;jj<4;jj++){u-=ENG_MH_ODDS[jj];if(u<=0)break;hits=jj+3}
  }
  let d=0,rem=tHp;
  const bArr=mv.mhKind===3?spec.base579:null,bSc=bArr?0:spec.base579;
  for(let h=0;h<hits&&rem>0;h++){
    const bv=bArr?bArr[h]:bSc;
    fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;
    const crit=((t^t>>>14)>>>0)<178956971?1.5:1;
    fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;
    const roll=0.85+(((t^t>>>14)>>>0)*2.3283064365386963e-10)*0.15;
    let hd=(bv*crit*roll)|0;if(hd<1)hd=1;
    if(foeDmg!==1){hd=Math.round(hd*foeDmg);if(hd<1)hd=1}
    d+=hd;rem-=hd;
  }
  ugFa579[0]=fa;return d;
}
function ugTrySm579(smUse,sr){
  const code=smUse.code,res=code>=3&&code<=5?(sr<3?UG_SR_RES[sr]:0.25):1;
  if((ugU32_579()*2.3283064365386963e-10)*100<smUse.ch*res){
    if(code===6)ugStVal579[0]=2+((ugU32_579()*2.3283064365386963e-10*4)|0);
    else if(code===3)ugStVal579[0]=1+((ugU32_579()*2.3283064365386963e-10*3)|0);
    return code;
  }
  return 0;
}
function ugTrySec579(mv,sr,curSt,curCnf,imm){
  let sc=mv.stCode;
  if(sc===7)sc=(ugU32_579()*2.3283064365386963e-10)<1/3?1:(ugU32_579()<2147483648?5:4);
  const res=sc>=3&&sc<=5?(sr<3?UG_SR_RES[sr]:0.25):1;
  if((ugU32_579()*2.3283064365386963e-10)*100<mv.stCh*res&&(sc===6?curCnf===0:(curSt===0&&!(imm&(1<<sc))))){
    if(sc===6)ugStVal579[0]=2+((ugU32_579()*2.3283064365386963e-10*4)|0);
    else if(sc===3)ugStVal579[0]=1+((ugU32_579()*2.3283064365386963e-10*3)|0);
    return sc;
  }
  return 0;
}
// Compact single-entry kernel for statistical 3-ally fights (~3.4 KB bytecode);
// rare multi-hit and status application rolls delegate to tiny helpers so TurboFan
// keeps cursor, HP and status registers hot with zero trampoline call overhead.
function fightStat3(al0,al1,al2,encounter,runKey,fCur,fightIdx,aHp,aSt,aSlp,aBit,aCnf,aPity,aSR,slots,stOut,FOE_DMG){
  let steps=stOut[0]+1,aliveN=stOut[1];
  // The route already consumed both Fisher-Yates draws.
  let fa=((runKey^Math.imul(fCur,2246822519)^Math.imul(fightIdx,3266489917))||2)+2*0x6D2B79F5|0,t;
  const eidx=encounter.idx,fb=encounter.foe,fConfSelf=encounter.conf;
  let sc0=al0.scores570[eidx];if(!sc0)sc0=al0.scores570[eidx]=ugSwitchScore(al0,fb);
  let sc1=al1.scores570[eidx];if(!sc1)sc1=al1.scores570[eidx]=ugSwitchScore(al1,fb);
  let sc2=al2.scores570[eidx];if(!sc2)sc2=al2.scores570[eidx]=ugSwitchScore(al2,fb);
  const fMaxHp=fb.maxHp,fSpe=fb.st.spe;
  aSR[0]=aSR[1]=aSR[2]=0;aCnf[0]=aCnf[1]=aCnf[2]=0;
  let act=-1,bs=-1,oi;
  oi=slots&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
  oi=(slots>>>2)&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
  oi=(slots>>>4)&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
  if(act>=0&&!aSt[act]){
    const al=act===0?al0:act===1?al1:al2;
    let inst=al.instant570[eidx];
    if(!inst)inst=al.instant570[eidx]=instant210(al,fb)?2:1;
    if(inst===2){aPity[act]=0;stOut[0]=steps+1;stOut[1]=aliveN;return true}
  }
  let fHp=fMaxHp,fSt=0,fSlp=0,fBit=0,fCnf=0,fPity=0,fSR=0,turn=0,calm=0,pairSeat=-1,duel=null;
  while(fHp>0&&aliveN>0){
    if(act<0||aHp[act]<=0){
      act=-1;bs=-1;
      oi=slots&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
      oi=(slots>>>2)&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
      oi=(slots>>>4)&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
      steps++;if(act<0)break;
    }
    const alTurn=act===0?al0:act===1?al1:al2;
    const sA=aSt[act]===5?alTurn.spe*0.25:alTurn.spe,sF=fSt===5?fSpe*0.25:fSpe;
    let allyFirst;
    if(sA>sF)allyFirst=true;
    else if(sF>sA)allyFirst=false;
    else{fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;allyFirst=((t^t>>>14)>>>0)<2147483648}
    for(let step=0;step<2&&fHp>0&&aliveN>0;step++){
      const isAlly=step===0?allyFirst:!allyFirst;steps++;
      const al=act===0?al0:act===1?al1:al2;
      if(pairSeat!==act){
        const ptbl=al.pairsArr579;duel=ptbl[eidx];
        if(!duel)duel=ptbl[eidx]=ugCompilePair(al,fb);
        pairSeat=act;
      }
      const p=duel;
      if(isAlly){
        if(aHp[act]<=0){aCnf[act]=0;break}
        let skip=false;const st=aSt[act];
        if(st>=3){
          if(st===3){if(aSlp[act]>0){aSlp[act]--;skip=true}else aSt[act]=0}
          else if(st===4){fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)>=858993460)skip=true;else aSt[act]=0}
          else{aBit[act]++;fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)<1073741824)skip=true}
        }
        if(!skip&&aCnf[act]>0){if(--aCnf[act]>0){fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)<1417339208){calm=0;aHp[act]-=al.confSelf;if(aHp[act]<=0){aHp[act]=0;aliveN--;aCnf[act]=0}skip=true}}}
        if(!skip&&aHp[act]>0){
          const astNow=aSt[act];
          const aIdx=(astNow===0&&fSt===0)?0:(astNow===1?1:astNow===2?2:0)*3+(fSt===3?1:fSt===4?2:0);
          let lMv=null;
          const live=p.a.live&&liveMove736(p.a.live,astNow,fSt,aHp[act],fHp,1);
          const pa0=aIdx===0?p.a.l0:null;
          if(live){if(live.ko736)lMv=live}
          else if(pa0){
            if(fHp<=pa0.max){for(let row=pa0.head;row;row=row.next)if(fHp<=row.min){lMv=row.spec||(row.spec=ugSpec(row.opt,p.a.att.lv,row.atk,row.df,p.a.gap));break}}
          }else lMv=ugFinisher(p.a,aIdx,fHp,1);
          let smUse=null;if(!lMv&&p.aSm){for(let si=p.aSm.length-1;si>=0;si--){const sm=p.aSm[si];if(sm.code===6?fCnf===0:fSt===0){smUse=sm;break}}}
          const spec=live||lMv||(aIdx===0?p.a.main:ugBest(p.a,aIdx)),mv=spec.info;
          let doSm=false;
          if(smUse){fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)<1288490189||mv.tl)doSm=true}
          if(doSm){
            ugFa579[0]=fa;const code=ugTrySm579(smUse,fSR);fa=ugFa579[0];
            if(code){
              if(code===6)fCnf=ugStVal579[0];
              else{fSt=code;fBit=0;if(code===3)fSlp=ugStVal579[0];if(code>=3&&code<=5)fSR++}
              calm=0;
            }
          }else if(mv.pow>0){
            let hit=true;
            if(aPity[act])aPity[act]=0;
            else if(mv.acc>=100){fa=fa+0x6D2B79F5|0}
            else{fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)>mv.accU32){aPity[act]=1;hit=false}}
            if(hit&&mv.eff!==0){
              let d;
              if(mv.mhKind===0){
                fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;
                const crit=((t^t>>>14)>>>0)<178956971?1.5:1;
                fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;
                const roll=0.85+(((t^t>>>14)>>>0)*2.3283064365386963e-10)*0.15;
                d=(spec.base579*crit*roll)|0;if(d<1)d=1;
              }else{ugFa579[0]=fa;d=ugRollMulti579(spec,mv,1,fHp);fa=ugFa579[0]}
              if(d>0){
                calm=0;fHp-=d;if(fHp<=0){fHp=0;break}
                if(fSt===4&&mv.isFire)fSt=0;
                if(mv.dyn&&moveRules736.cure736(mv.key,fSt))fSt=fSlp=fBit=0;
                if(mv.stCode){
                  ugFa579[0]=fa;const sc=ugTrySec579(mv,fSR,fSt,fCnf,fb.imm);fa=ugFa579[0];
                  if(sc){
                    if(sc===6)fCnf=ugStVal579[0];
                    else{fSt=sc;fBit=0;if(sc===3)fSlp=ugStVal579[0];if(sc>=3&&sc<=5)fSR++}
                  }
                }
              }
            }
          }
        }
        if(aSt[act]!==0&&fHp>0&&aHp[act]>0){
          if(aSt[act]===5){if(aBit[act]>=3){aSt[act]=0;aBit[act]=0}}
          else if(aSt[act]===1||aSt[act]===2){calm=0;aHp[act]-=(al.maxHp>>3)||1;if(aHp[act]<=0){aHp[act]=0;aliveN--;aCnf[act]=0}else if(++aBit[act]>=5){aSt[act]=0;aBit[act]=0}}
        }
        if(aHp[act]<=0&&aliveN>0){
          act=-1;bs=-1;
          oi=slots&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
          oi=(slots>>>2)&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
          oi=(slots>>>4)&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
          steps++;break;
        }
      }else{
        if(fHp<=0||aHp[act]<=0)break;
        let skip=false;
        if(fSt>=3){
          if(fSt===3){if(fSlp>0){fSlp--;skip=true}else fSt=0}
          else if(fSt===4){fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)>=858993460)skip=true;else fSt=0}
          else{fBit++;fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)<1073741824)skip=true}
        }
        if(!skip&&fCnf>0){if(--fCnf>0){fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)<1417339208){calm=0;fHp-=fConfSelf;if(fHp<=0){fHp=0;break}skip=true}}}
        if(!skip&&fHp>0&&aHp[act]>0){
          const astNow=aSt[act];
          const fIdx=(fSt===0&&astNow===0)?0:(fSt===1?1:fSt===2?2:0)*3+(astNow===3?1:astNow===4?2:0);
          let lMv=null;
          const live=p.f.live&&liveMove736(p.f.live,fSt,astNow,fHp,aHp[act],FOE_DMG);
          const pf0=fIdx===0?p.f.l0:null;
          if(live){if(live.ko736)lMv=live}
          else if(pf0){
            if(aHp[act]<=pf0.max){for(let row=pf0.head;row;row=row.next)if(aHp[act]<=row.min){lMv=row.spec||(row.spec=ugSpec(row.opt,p.f.att.lv,row.atk,row.df,p.f.gap));break}}
          }else lMv=ugFinisher(p.f,fIdx,aHp[act],FOE_DMG);
          let smUse=null;if(!lMv&&p.fSm){for(let si=p.fSm.length-1;si>=0;si--){const sm=p.fSm[si];if(sm.code===6?aCnf[act]===0:astNow===0){smUse=sm;break}}}
          const spec=live||lMv||(fIdx===0?p.f.main:ugBest(p.f,fIdx)),mv=spec.info;
          let doSm=false;
          if(smUse){fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)<1288490189||mv.tl)doSm=true}
          if(doSm){
            ugFa579[0]=fa;const code=ugTrySm579(smUse,aSR[act]);fa=ugFa579[0];
            if(code){
              if(code===6)aCnf[act]=ugStVal579[0];
              else{aSt[act]=code;aBit[act]=0;if(code===3)aSlp[act]=ugStVal579[0];if(code>=3&&code<=5)aSR[act]++}
              calm=0;
            }
          }else if(mv.pow>0){
            let hit=true;
            if(fPity)fPity=0;
            else if(mv.acc>=100){fa=fa+0x6D2B79F5|0}
            else{fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)>mv.accU32){fPity=1;hit=false}}
            if(hit&&mv.eff!==0){
              let d;
              if(mv.mhKind===0){
                fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;
                const crit=((t^t>>>14)>>>0)<178956971?1.5:1;
                fa=fa+0x6D2B79F5|0;t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;
                const roll=0.85+(((t^t>>>14)>>>0)*2.3283064365386963e-10)*0.15;
                d=(spec.base579*crit*roll)|0;if(d<1)d=1;if(FOE_DMG!==1){d=Math.round(d*FOE_DMG);if(d<1)d=1}
              }else{ugFa579[0]=fa;d=ugRollMulti579(spec,mv,FOE_DMG,aHp[act]);fa=ugFa579[0]}
              if(d>0){
                calm=0;aHp[act]-=d;
                if(aHp[act]<=0){aHp[act]=0;aliveN--;aCnf[act]=0}
                else{
                  if(aSt[act]===4&&mv.isFire)aSt[act]=0;
                  if(mv.dyn&&moveRules736.cure736(mv.key,aSt[act]))aSt[act]=aSlp[act]=aBit[act]=0;
                  if(mv.stCode){
                    ugFa579[0]=fa;const sc=ugTrySec579(mv,aSR[act],aSt[act],aCnf[act],al.imm);fa=ugFa579[0];
                    if(sc){
                      if(sc===6)aCnf[act]=ugStVal579[0];
                      else{aSt[act]=sc;aBit[act]=0;if(sc===3)aSlp[act]=ugStVal579[0];if(sc>=3&&sc<=5)aSR[act]++}
                    }
                  }
                }
              }
            }
          }
        }
        if(fSt!==0&&fHp>0){
          if(fSt===5){if(fBit>=3){fSt=0;fBit=0}}
          else if(fSt===1||fSt===2){calm=0;fHp-=(fMaxHp>>3)||1;if(fHp<=0){fHp=0;break}else if(++fBit>=5){fSt=0;fBit=0}}
        }
        if(aHp[act]<=0&&aliveN>0){
          act=-1;bs=-1;
          oi=slots&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
          oi=(slots>>>2)&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
          oi=(slots>>>4)&3;if(aHp[oi]>0){const sc=oi===0?sc0:oi===1?sc1:sc2;if(sc>bs){bs=sc;act=oi}}
          steps++;break;
        }
      }
    }
    if(fHp>0&&aliveN>0){
      turn++;
      if(++calm>8||turn>200){
        steps++;
        const max=al0.maxHp+al1.maxHp+al2.maxHp;
        const hp=(aHp[0]>0?aHp[0]:0)+(aHp[1]>0?aHp[1]:0)+(aHp[2]>0?aHp[2]:0);
        if(max&&hp/max>fHp/fMaxHp){fHp=0;break}
        stOut[0]=steps;stOut[1]=aliveN;return true;
      }
    }
  }
  stOut[0]=steps;stOut[1]=aliveN;return aliveN>0;
}
// The local game shuffles slot indices independently of the cards. A different
// seating changes the fight only if it picks a different active member on a
// tie. Intersect the compatible seatings on every choice, including knockouts.
const orders689=Object.freeze([[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].map(Object.freeze));
C.ugOrders689=orders689;
function sameAct689(mask,tied,winner,order){
  for(let j=1;j<6;j++){
    if(!(mask&(1<<j)))continue;
    const p=orders689[j];
    for(let k=0;k<3;k++){
      const member=p[order[k]];
      if(!(tied&(1<<member)))continue;
      if(member!==winner)mask&=~(1<<j);
      break;
    }
  }
  return mask;
}
function engUgDepth(b,team,sh,start=1,n=64,seed=7,samples=null,metaOut=null,fixed=null){
  if(C.tick)C.tick();C.ugStats.calls++;
  const K=team.length;if(!K)return 0;
  const N=Math.max(1,n|0);
  const night=false;
  const R0=D.ug.rules;
  if(foePool570.foeDmg!==R0.FOE_DAMAGE||foePool570.foes.length>=32768){resetFoePool570();foePool570.foeDmg=R0.FOE_DAMAGE}
  // One immutable loan comparison may visit a member in many teams.
  // Statistical and local fights each own their lookup for this request.
  // A proposed fifth rank improves every owned form used during this
  // fight. Reuse the unmodified actor cache only for the original bonus.
  const godSlot=sh?.god736?.faces?.length?team.findIndex(m=>(m.i===493||m.i>=49301&&m.i<=49317)&&!ugIsBorrowed(m)):-1;
  const origin=team[godSlot];
  if(origin&&ugPromotes736(origin,sh)){
    const upgraded={...origin,r:5,l:origin._o?.level??origin.l};
    sh={...sh,god736:G.PCP.refreshGod736(sh,[upgraded]),ugActors689:null};
  }
  const actors=sh?.ugActors689;
  const compile=m=>{
    const cached=actors?.get(m);
    if(cached&&allies176.get(cached.key)===cached)return cached;
    const ally=intern176(ugCompileAlly(m,sh,night,!!fixed));
    actors?.set(m,ally);
    return ally;
  };
  let allies=team.map(compile);
  // The expedition sandbox keeps the chosen three plus owned Arceus forms
  // of the same color. Slot identity survives a transformation.
  const faces=origin?sh.god736.faces.filter(m=>String(m.u)!==String(origin.u)&&!!m.s===!!origin.s&&
    !ugIsBorrowed(m)&&!!D.bloc.sp[m.i]&&(!('link89' in origin)||!!m.link89===!!origin.link89)).map(compile):null;
  const changes=!!faces?.length;
  const limit=sh?.ugLimit??721;
  // Each run has an independent seed. When a larger sample is requested
  // for the same inputs, extend its prefix in the same summation order.
  const rules=sh?.ugXp123;
  const growing=!!(rules&&allies.some((a,i)=>a.lv<rules.cap&&!ugIsBorrowed(team[i])));
  // Statistical (non-fixed, non-growing) UG shuffles order every fight, so ally
  // slot order cannot affect outcomes. Canonicalize order for full cache reuse.
  if(!fixed&&!growing&&!changes&&K>1)allies.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
  // dispatchDay already memoizes every local trial (including equivalent
  // orders) by immutable actor identity. Avoid a second full string key,
  // result copy and three typed arrays for each of those single trials.
  const one=fixed?.owned689===true&&N===1&&!samples&&!fixed.trace;
  // Equal rounded stats at entry can diverge after a level-up. Match every
  // growth input, in seat order, including the original stat multipliers.
  // Borrowed members cannot gain XP. Only the final result is shared.
  const growth=growing?'|xp:'+JSON.stringify([rules.mult,rules.cap,team.map(m=>ugIsBorrowed(m)?null:
    [m.x||0,m.r||0,!!m.s,m.taste,m._o?.taste,m._o?.cm,m._o?.rank,m.statMult,ugGod736(m,sh),ugShinyBonus(m,sh)])]):'';
  // Paths isolate owner, rules, theme, start, limit and departure number.
  // Keep form changes and positional traces on the independent replay path.
  const bindProof689=list=>list.map((p,idx)=>{
    const m=team[idx];
    return m?{...p,u:m.u,l:m.l,i:m.i,r:m.r||0,s:!!m.s,startX:Math.max(0,Math.floor(+m.x||0))}:{...p};
  });
  let repeated,key762;
  if(one&&fixed.path&&K===3&&!changes){
    repeated=fixed.path.results762??=new Map();
    key762=allies[0].serial762+','+allies[1].serial762+','+allies[2].serial762+(sh?.ugCoin252?'c':'')+growth;
    const prev=repeated.get(key762);
    if(prev){
      C.ugStats.hits++;
      metaOut.seconds=prev.seconds;metaOut.sameOrders689=prev.mask;
      if(prev.growthProof)metaOut.growthProof=bindProof689(prev.growthProof);
      return prev.floor;
    }
  }
  const mk=one?null:[b,limit,start,seed,...allies.map(al=>al.key)].join(';')+(changes?'|forms:'+faces.map(a=>a.key).join(';'):'')+(fixed?'|local252:'+JSON.stringify([fixed.seed.since,fixed.seed.id,fixed.seq,!!sh?.ugCoin252]):'')+
    growth;
  const hit=one?null:engUgMemo.get(mk);
  if(hit?.meta.n===N&&(!samples||hit.floors)&&(!fixed?.trace||hit.meta.trace)){
    C.ugStats.hits++;
    if(samples)for(const floor of hit.floors)samples.push(floor);
    if(metaOut){
      Object.assign(metaOut,hit.meta);
      if(hit.meta.growthProof)metaOut.growthProof=bindProof689(hit.meta.growthProof);
    }
    return hit.floor;
  }
  // Retain the larger replay. A smaller request can read its exact first N
  // floors, seconds and steps without re-simulating.
  if(!fixed&&hit?.floors&&hit.meta.n>N&&(!metaOut||(hit.secs&&hit.stepArr))){
    let total=0,tSec=0,tSt=0,tKo=0;
    for(let i=0;i<N;i++){
      const f=hit.floors[i];total+=f;if(samples)samples.push(f);
      if(metaOut){tSec+=hit.secs[i];tSt+=hit.stepArr[i];tKo+=f>=UG_MAX_F?UG_MAX_F:f+1}
    }
    if(metaOut)Object.assign(metaOut,{seconds:tSec/N,steps:tSt/N,koFloor:tKo/N,n:N,...(hit.meta.growth?{growth:true}:{})});
    C.ugStats.hits++;return total/N;
  }
  const floors=!one&&N<=256?new Uint16Array(N):null;
  const secs=floors?new Float64Array(N):null;
  const stepArr=floors?new Uint32Array(N):null;
  const prefix=hit?.floors&&hit.meta.n<N?hit:null;
  if(prefix){
    if(floors){
      floors.set(prefix.floors);
      if(prefix.secs)secs.set(prefix.secs);
      if(prefix.stepArr)stepArr.set(prefix.stepArr);
    }
    if(samples)for(const floor of prefix.floors)samples.push(floor);
  }
  C.ugStats.simulations++;
  const wild=C.ugWild(b,limit),guards=C.ugGuards(b),nw=wild.length,ng=guards.length;
  const fixedPath=fixed&&(fixed.path||ugPath252(b,limit,start,fixed.seed,fixed.seq));
  const R=R0,F=R.FOE_RANKS,E=R.EXTRA_FIGHTS,RMAX=R.RANK_MAX,RSTAT=R.RANK_STAT,FOE_DMG=R.FOE_DAMAGE;
  const wallBase=ugWallSteps[start]??ugWallSteps[1];
  const rpk=RMAX+'|'+RSTAT;
  let rankPow=ugRankPowCache.get(rpk);
  if(!rankPow){rankPow=new Float64Array(RMAX+1);for(let r=0;r<=RMAX;r++)rankPow[r]=Math.pow(RSTAT,r);ugRankPowCache.set(rpk,rankPow)}
  // A level change replaces just that member's compiled stats. Identical
  // opponents and the other two matchups stay valid across every lineup.
  const sharedFixed=fixedPath&&K===3;
  const map=sharedFixed?fixedMap218(b,limit,wild,guards,R,rankPow):K===3&&!fixed&&!growing&&N<=256&&N>=1&&Number.isInteger(start)&&start>0&&start<=UG_MAX_F&&E.MAX<=2?trialMap210(b,limit,start,seed,wild,guards,R,rankPow):null;
  if(!map){
    const teamKey=allies.map(a=>a.key).join(';');
    if(ugLastTeam?.key!==teamKey)ugLastTeam={key:teamKey,allies,scales:new Map(),tables:[new Map(),new Map()]};
    else allies=ugLastTeam.allies;
  }
  const initial=allies,variants=growing?team.map(()=>new Map()):null;
  const groups=growing&&!map?new Map():null;
  let encounters=map?null:ugLastTeam.tables;
  const scales=map?null:ugLastTeam.scales;
  const teamOrder252=K<=3?ugBufOrd252:new Int32Array(K);
  const aHp=K<=3?ugBufHp:new Int32Array(K),aSt=K<=3?ugBufSt:new Uint8Array(K),aSlp=K<=3?ugBufSlp:new Uint8Array(K),aBit=K<=3?ugBufBit:new Uint8Array(K),aCnf=K<=3?ugBufCnf:new Uint8Array(K),aPity=K<=3?ugBufPity:new Uint8Array(K),aSR=K<=3?ugBufSR:new Uint8Array(K),order=K<=3?ugBufOrd:new Int32Array(K);
  // Fixed-route XP reuse is safe only inside the interval that keeps every
  // level-up on the same encounter. Keep this outside the statistical/fixed
  // branch so memo-hit handling can copy the proof without a TDZ lookup.
  const growthProofEnabled=!!(fixed&&growing&&N===1&&metaOut);
  const growthProof=growthProofEnabled?team.map(m=>({u:m.u,l:m.l,i:m.i,r:m.r||0,s:!!m.s,startX:Math.max(0,Math.floor(+m.x||0)),lo:0,hi:Infinity,earned:0,required:null})):null;
  let [totFloors,totSec,totSteps,totKo]=prefix?.totals||[0,0,0,0];
  let sameOrders=fixed&&K===3?63:1;
  const statFast=!!(map&&!fixed&&!growing&&!changes&&K===3);
  if(statFast){
    const al0=allies[0],al1=allies[1],al2=allies[2],mHp0=al0.maxHp,mHp1=al1.maxHp,mHp2=al2.maxHp,foes=map.foes;
    const stOut=ugStatOut570;
    for(let run=prefix?.meta.n||0;run<N;run++){
      if(C.tick&&(run&15)===15)C.tick();
      aHp[0]=mHp0;aHp[1]=mHp1;aHp[2]=mHp2;
      aSt[0]=aSt[1]=aSt[2]=0;aSlp[0]=aSlp[1]=aSlp[2]=0;aBit[0]=aBit[1]=aBit[2]=0;
      aCnf[0]=aCnf[1]=aCnf[2]=0;aPity[0]=aPity[1]=aPity[2]=0;
      const runKey=(seed>>>0)^Math.imul(run+1,2654435761);
      stOut[0]=0;stOut[1]=3;
      let prevAlive=3,cleared=start-1,wallExtra=0,lastAt=0;
      const path=map.path(run);
      let pos=0;
      floors570:for(let f=start;f<=UG_MAX_F;f++){
        let fightIdx=0;
        if(f>path.until)path.extend(Math.min(UG_MAX_F,f+15));
        const flen=foes.length;
        if(flen>al0.scores570.length)ensureAllyCap570(al0,flen-1);
        if(flen>al1.scores570.length)ensureAllyCap570(al1,flen-1);
        if(flen>al2.scores570.length)ensureAllyCap570(al2,flen-1);
        const scA0=al0.scores570,scA1=al1.scores570,scA2=al2.scores570;
        const inA0=al0.instant570,inA1=al1.instant570,inA2=al2.instant570;
        const pa=path.a;
        for(;;){
          const slots=pa[pos++];if(slots===-1)break;
          if(slots===-2){stOut[0]++;aHp[0]=mHp0;aHp[1]=mHp1;aHp[2]=mHp2;aSt[0]=aSt[1]=aSt[2]=0;aSlp[0]=aSlp[1]=aSlp[2]=0;aBit[0]=aBit[1]=aBit[2]=0;aCnf[0]=aCnf[1]=aCnf[2]=0;stOut[1]=3;continue}
          const idx=slots>>>6;
          fightIdx++;
          if(stOut[1]===3&&(aSt[0]|aSt[1]|aSt[2])===0){
            const s0=scA0[idx],s1=scA1[idx],s2=scA2[idx];
            if(s0&&s1&&s2&&s0!==s1&&s1!==s2&&s0!==s2){
              const bestAct=s0>s1?(s0>s2?0:2):(s1>s2?1:2);
              const inst=bestAct===0?inA0[idx]:bestAct===1?inA1[idx]:inA2[idx];
              if(inst===2){
                aCnf[0]=aCnf[1]=aCnf[2]=0;aPity[bestAct]=0;stOut[0]+=2;continue;
              }
            }
          }
          if(!fightStat3(al0,al1,al2,foes[idx],runKey,f,fightIdx,aHp,aSt,aSlp,aBit,aCnf,aPity,aSR,slots,stOut,FOE_DMG))break floors570;
        }
        cleared=f;
        wallExtra+=(f>=UG_WALL_DEEP.FROM?ugDeepSteps:wallBase)[prevAlive];
        lastAt=Math.round(stOut[0]+wallExtra);
        prevAlive=(aHp[0]>0&&(aHp[0]*100>=mHp0||Math.round(aHp[0]/mHp0*100)>0)?1:0)+(aHp[1]>0&&(aHp[1]*100>=mHp1||Math.round(aHp[1]/mHp1*100)>0)?1:0)+(aHp[2]>0&&(aHp[2]*100>=mHp2||Math.round(aHp[2]/mHp2*100)>0)?1:0);
      }
      const steps=stOut[0];
      const runEnd=cleared>=UG_MAX_F?lastAt:Math.max(lastAt,Math.round(steps+wallExtra));
      const runSec=(runEnd+1)*2.8;
      totSec+=runSec;totSteps+=steps;totFloors+=cleared;totKo+=cleared>=UG_MAX_F?UG_MAX_F:cleared+1;
      if(floors){floors[run]=cleared;secs[run]=runSec;stepArr[run]=steps}
      if(samples)samples.push(cleared);
    }
  }else{
  let pa=1,fa=2,fixedDice=null,aliveN=K,steps=0,fCur=start,fightIdx=0,curRun=0,progress=null,needed=null;
  const pRand=()=>{pa=pa+0x6D2B79F5|0;let t=Math.imul(pa^pa>>>15,1|pa);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)*2.3283064365386963e-10};
  const nextFa=()=>{fa=fa+0x6D2B79F5|0;let t=Math.imul(fa^fa>>>15,1|fa);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)*2.3283064365386963e-10};
  let fixedPos=0;
  const fRand=fixed?()=>fixedDice(fixedPos++):nextFa;
  const shuffle252=arr=>{for(let i=K-1;i>0;i--){const j=(fRand()*(i+1))|0,t=arr[i];arr[i]=arr[j];arr[j]=t}};
  let godBase=initial[godSlot];
  // A missed attack grants the same individual a guaranteed next hit.
  // This is per physical form, unlike transferred HP and status.
  const misses=changes?new Map():null;
  function setGod(face){
    const old=allies[godSlot];if(old===face)return;
    misses.set(old===godBase?null:old,aPity[godSlot]);
    aPity[godSlot]=misses.get(face===godBase?null:face)||0;
    allies[godSlot]=face;
  }
  // Scores are ratios, while the public client adds its 0.05 preference
  // in log2 units. The current face keeps ties. Only rescale living HP.
  function turnGod(foe,index){
    const prev=allies[godSlot];
    const best=pickGod736(prev,godBase,faces,a=>{
      if(!map)return ugSwitchScore(a,foe);
      if(index>=a.scores570.length)ensureAllyCap570(a,index);
      return a.scores570[index]||(a.scores570[index]=ugSwitchScore(a,foe));
    });
    if(prev===best)return false;
    aHp[godSlot]=Math.max(1,Math.round(best.maxHp*(aHp[godSlot]/prev.maxHp)));
    setGod(best);
    return true;
  }
  const healTeam=()=>{steps++;if(changes)setGod(godBase);if(fixed){shuffle252(teamOrder252);shuffle252(order);for(let i=0;i<K;i++)order[i]=teamOrder252[i]}for(let i=0;i<K;i++){aHp[i]=allies[i].maxHp;aSt[i]=0;aSlp[i]=0;aBit[i]=0;aCnf[i]=0}aliveN=K};
  const pickActive=encounter=>{
    let best=-1,bs=-1,tied=0;
    for(let oi=0;oi<K;oi++){
      const i=order[oi];if(aHp[i]<=0)continue;
      const sc=map?allies[i].scores570[encounter.idx]:encounter.scores[i];
      if(sc>bs){bs=sc;best=i;tied=1<<i}
      else if(sc===bs)tied|=1<<i;
    }
    if(sameOrders>1&&(tied&(tied-1)))sameOrders=sameAct689(sameOrders,tied,best,order);
    return best;
  };
  const fight=(fid,fLv,sf,index)=>{
    steps++;
    // Per-fight Common Random Numbers (CRN) in statistical mode: prevent an
    // early crit/miss on floor k from desynchronizing all subsequent floors.
    if(!fixed){
      fa=(((seed>>>0)^Math.imul(curRun+1,2654435761)^Math.imul(fCur,2246822519)^Math.imul(++fightIdx,3266489917))>>>0)||2;
    }
    if(fixed){shuffle252(teamOrder252);shuffle252(order);fRand()}else shuffle252(order);
    let encounter;
    if(map){
      encounter=map.foes[index];
      if(changes&&aHp[godSlot]>0)turnGod(encounter.foe,index);
      if(index>=allies[0].scores570.length||!allies[0].scores570[index]||index>=allies[1].scores570.length||!allies[1].scores570[index]||index>=allies[2].scores570.length||!allies[2].scores570[index])fill210(encounter,allies);
    }else{
    // Rare low-level encounters must not evict the recurring late-game set.
    if(changes&&aHp[godSlot]>0)turnGod(ugEncounter([],fid,fLv,sf).foe);
    const table=encounters[fLv===100?1:0],key=changes?ugEncounterKey(scales,fid,fLv,sf)+'|'+allies[godSlot].key:ugEncounterKey(scales,fid,fLv,sf);
    encounter=table.get(key);
    if(!encounter){
      encounter=ugEncounter(allies,fid,fLv,sf);
      // Below level 100 the next floor usually has a different level.
      // Keep only a small window here, without evicting the level-100 set.
      const cap=fLv===100?1024:256;
      if(table.size>=cap){
        const keys=table.keys();
        for(let i=0;i<cap/2;i++)table.delete(keys.next().value);
      }
      table.set(key,encounter);
    }
    }
    const {foe:fb,pairs:curPairs,conf:fConfSelf}=encounter,fMaxHp=fb.maxHp,fSpe=fb.st.spe;
    let fHp=fMaxHp,fSt=0,fSlp=0,fBit=0,fCnf=0,fPity=0,fSR=0;
    for(let i=0;i<K;i++){aSR[i]=0;aCnf[i]=0}
    let act=pickActive(encounter);let turn=0,calm=0,pairSeat=-1,duel;
    if(map&&!fixed&&K<=3&&act>=0&&!aSt[act]){
      const alFast=allies[act];
      if(index>=alFast.instant570.length)ensureAllyCap570(alFast,index);
      let inst=alFast.instant570[index];
      if(!inst)inst=alFast.instant570[index]=instant210(alFast,fb)?2:1;
      if(inst===2){
        steps++;fa=fa+Math.imul(aPity[act]?2:3,0x6D2B79F5)|0;aPity[act]=0;
        return true;
      }
    }
    while(fHp>0&&aliveN>0){
      if(act<0||aHp[act]<=0){act=pickActive(encounter);steps++;if(act<0)break}
      const al=allies[act];
      const sA=al.spe*(aSt[act]===5?0.25:1),sF=fSpe*(fSt===5?0.25:1);
      // The public client sorts [ally, enemy] with a random comparator
      // on speed ties. Engines can pass the two arguments in opposite orders.
      // Run exactly that two-item sort on the device consuming this sequence.
      const allyFirst=sA>sF?true:sF>sA?false:(fixed?[0,1].sort(()=>fRand()-.5)[0]===0:fRand()<.5);
      for(let step=0;step<2&&fHp>0&&aliveN>0;step++){
        const isAlly=step===0?allyFirst:!allyFirst;steps++;
        const al=allies[act];
        if(pairSeat!==act){duel=map?pair211(encounter,al):curPairs[act]||pair210(encounter,act,al);pairSeat=act}
        const p=duel,lgA=p.a.gap,lgF=p.f.gap;
        if(isAlly){
          if(aHp[act]<=0){aCnf[act]=0;break}
          let skip=false;const st=aSt[act];
          if(st===3){if(aSlp[act]>0){aSlp[act]--;skip=true}else aSt[act]=0}
          else if(st===4){if(fRand()>=0.2)skip=true;else aSt[act]=0}
          else if(st===5){aBit[act]++;if(fRand()<0.25)skip=true}
          if(!skip&&aCnf[act]>0){if(--aCnf[act]>0&&fRand()<0.33){calm=0;aHp[act]-=al.confSelf;if(aHp[act]<=0){aHp[act]=0;aliveN--;aCnf[act]=0}skip=true}}
          if(!skip&&aHp[act]>0){
            if(fixed)fRand();
            if(!(fixed&&al.id===132&&fid===132)){
            const aIdx=(aSt[act]===1?1:aSt[act]===2?2:0)*3+(fSt===3?1:fSt===4?2:0);
            const pa0=aIdx===0?p.a.l0:null;
            const live=p.a.live&&liveMove736(p.a.live,aSt[act],fSt,aHp[act],fHp,1);
            const lMv=live?(live.ko736?live:null):pa0?(fHp<=pa0.max?ugFinisherHit(p.a,pa0,fHp):null):ugFinisher(p.a,aIdx,fHp,1);
            let smUse=null;if(!lMv&&p.aSm){for(let si=p.aSm.length-1;si>=0;si--){const sm=p.aSm[si];if(sm.code===6?fCnf===0:fSt===0){smUse=sm;break}}}
            const spec=live||lMv||(aIdx===0&&p.a.main?p.a.main:ugBest(p.a,aIdx)),mv=spec.info;
            if(smUse&&(fRand()<0.3||mv.tl)){const res=smUse.code>=3&&smUse.code<=5?(fSR<3?UG_SR_RES[fSR]:0.25):1;
              if(fRand()*100<smUse.ch*res){if(smUse.code===6)fCnf=2+((fRand()*4)|0);else{fSt=smUse.code;fBit=0;if(fSt===3)fSlp=1+((fRand()*3)|0);if(fSt>=3&&fSt<=5)fSR++}calm=0}}
            else if(mv.pow>0){let hit=true;if(aPity[act])aPity[act]=0;else if(fRand()*100>mv.acc){aPity[act]=1;hit=false}
              if(hit&&mv.eff!==0){let d=0;const m=mv.mult*lgA;
                if(mv.mhKind===0){d=Math.floor((spec.k+2)*m*(fRand()<1/24?1.5:1)*(0.85+fRand()*0.15));if(d<1)d=1}
                else{let hits=mv.mhN;if(mv.mhKind===2){let u=fRand();hits=2;for(let j=0;j<4;j++){u-=ENG_MH_ODDS[j];if(u<=0)break;hits=j+3}}
                  let rem=fHp;for(let h=0;h<hits&&(fixed||rem>0);h++){const kv=mv.mhKind===3?spec.k[h]:spec.k;let hd=Math.floor((kv+2)*m*(fRand()<1/24?1.5:1)*(0.85+fRand()*0.15));if(hd<1)hd=1;if(rem>0)d+=hd;rem-=hd}}
                if(d>0){calm=0;fHp-=d;if(fHp<=0){fHp=0;break}if(fSt===4&&mv.isFire)fSt=0;
                  if(mv.dyn&&moveRules736.cure736(mv.key,fSt))fSt=fSlp=fBit=0;
                  if(mv.stCode){const sc=mv.stCode===7?(fixed?[1,5,4][Math.floor(fRand()*3)]:(fRand()<1/3?1:fRand()<0.5?5:4)):mv.stCode;
                    const res=sc>=3&&sc<=5?(fSR<3?UG_SR_RES[fSR]:0.25):1;
                    if(fRand()*100<mv.stCh*res&&(sc===6?fCnf===0:(fSt===0&&!(fb.imm&(1<<sc))))){
                      if(sc===6)fCnf=2+((fRand()*4)|0);else{fSt=sc;fBit=0;if(fSt===3)fSlp=1+((fRand()*3)|0);if(fSt>=3&&fSt<=5)fSR++}}}}}}}
          }
          if(fHp>0&&aHp[act]>0){if(aSt[act]===5){if(aBit[act]>=3){aSt[act]=0;aBit[act]=0}}
            else if(aSt[act]===1||aSt[act]===2){calm=0;aHp[act]-=Math.max(1,(al.maxHp>>3));if(aHp[act]<=0){aHp[act]=0;aliveN--;aCnf[act]=0}else if(++aBit[act]>=5){aSt[act]=0;aBit[act]=0}}}
          if(aHp[act]<=0&&aliveN>0){act=pickActive(encounter);steps++;if(!fixed||step===1)break}
        }else{
          if(fHp<=0||aHp[act]<=0)break;
          let skip=false;
          if(fSt===3){if(fSlp>0){fSlp--;skip=true}else fSt=0}
          else if(fSt===4){if(fRand()>=0.2)skip=true;else fSt=0}
          else if(fSt===5){fBit++;if(fRand()<0.25)skip=true}
          if(!skip&&fCnf>0){if(--fCnf>0&&fRand()<0.33){calm=0;fHp-=fConfSelf;if(fHp<=0){fHp=0;break}skip=true}}
          if(!skip&&fHp>0&&aHp[act]>0){
            if(fixed)fRand();
            if(!(fixed&&al.id===132&&fid===132)){
            const fIdx=(fSt===1?1:fSt===2?2:0)*3+(aSt[act]===3?1:aSt[act]===4?2:0);
            const pf0=fIdx===0?p.f.l0:null;
            const live=p.f.live&&liveMove736(p.f.live,fSt,aSt[act],fHp,aHp[act],FOE_DMG);
            const lMv=live?(live.ko736?live:null):pf0?(aHp[act]<=pf0.max?ugFinisherHit(p.f,pf0,aHp[act]):null):ugFinisher(p.f,fIdx,aHp[act],FOE_DMG);
            let smUse=null;if(!lMv&&p.fSm){for(let si=p.fSm.length-1;si>=0;si--){const sm=p.fSm[si];if(sm.code===6?aCnf[act]===0:aSt[act]===0){smUse=sm;break}}}
            const spec=live||lMv||(fIdx===0&&p.f.main?p.f.main:ugBest(p.f,fIdx)),mv=spec.info;
            if(smUse&&(fRand()<0.3||mv.tl)){const sr=aSR[act],res=smUse.code>=3&&smUse.code<=5?(sr<3?UG_SR_RES[sr]:0.25):1;
              if(fRand()*100<smUse.ch*res){if(smUse.code===6)aCnf[act]=2+((fRand()*4)|0);else{aSt[act]=smUse.code;aBit[act]=0;if(aSt[act]===3)aSlp[act]=1+((fRand()*3)|0);if(aSt[act]>=3&&aSt[act]<=5)aSR[act]++}calm=0}}
            else if(mv.pow>0){let hit=true;if(fPity)fPity=0;else if(fRand()*100>mv.acc){fPity=1;hit=false}
              if(hit&&mv.eff!==0){let d=0;const m=mv.mult*lgF;
                if(mv.mhKind===0){d=Math.floor((spec.k+2)*m*(fRand()<1/24?1.5:1)*(0.85+fRand()*0.15));if(d<1)d=1;d=Math.round(d*FOE_DMG);if(d<1)d=1}
                else{let hits=mv.mhN;if(mv.mhKind===2){let u=fRand();hits=2;for(let j=0;j<4;j++){u-=ENG_MH_ODDS[j];if(u<=0)break;hits=j+3}}
                  let rem=aHp[act];for(let h=0;h<hits&&(fixed||rem>0);h++){const kv=mv.mhKind===3?spec.k[h]:spec.k;let hd=Math.floor((kv+2)*m*(fRand()<1/24?1.5:1)*(0.85+fRand()*0.15));if(hd<1)hd=1;hd=Math.round(hd*FOE_DMG);if(hd<1)hd=1;if(rem>0)d+=hd;rem-=hd}}
                if(d>0){calm=0;aHp[act]-=d;if(aHp[act]<=0){aHp[act]=0;aliveN--;aCnf[act]=0}
                  else{if(aSt[act]===4&&mv.isFire)aSt[act]=0;
                    if(mv.dyn&&moveRules736.cure736(mv.key,aSt[act]))aSt[act]=aSlp[act]=aBit[act]=0;
                    if(mv.stCode){const sc=mv.stCode===7?(fixed?[1,5,4][Math.floor(fRand()*3)]:(fRand()<1/3?1:fRand()<0.5?5:4)):mv.stCode;
                      const sr=aSR[act],res=sc>=3&&sc<=5?(sr<3?UG_SR_RES[sr]:0.25):1;
                      if(fRand()*100<mv.stCh*res&&(sc===6?aCnf[act]===0:(aSt[act]===0&&!(al.imm&(1<<sc))))){
                        if(sc===6)aCnf[act]=2+((fRand()*4)|0);else{aSt[act]=sc;aBit[act]=0;if(aSt[act]===3)aSlp[act]=1+((fRand()*3)|0);if(aSt[act]>=3&&aSt[act]<=5)aSR[act]++}}}}}}}}
          }
          if(fHp>0){if(fSt===5){if(fBit>=3){fSt=0;fBit=0}}
            else if(fSt===1||fSt===2){calm=0;fHp-=Math.max(1,(fMaxHp>>3));if(fHp<=0){fHp=0;break}else if(++fBit>=5){fSt=0;fBit=0}}}
          if(aHp[act]<=0&&aliveN>0){act=pickActive(encounter);steps++;break}
        }
      }
      if(fHp>0&&aliveN>0){
        turn++;
        if(++calm>8||turn>200){
          steps++;
          let hp=0,max=0;
          for(let i=0;i<K;i++){max+=allies[i].maxHp;if(aHp[i]>0)hp+=aHp[i]}
          if(max&&hp/max>fHp/fMaxHp){fHp=0;break}
          return true;
        }
      }
    }
    if(fixed&&fHp<=0&&aliveN>0&&sh?.ugCoin252)fRand();
    if(growing&&fHp<=0&&aliveN>0){
      let changed=false;
      for(let i=0;i<K;i++){
        if(needed[i]===Infinity)continue;
        const old=changes&&i===godSlot?godBase:allies[i],m=team[i];let level=old.lv;
        // Enemy species and level belong to this encounter. Only the
        // participant bonus differs. Keep XP and level-ups per run.
        const beforeEarned=growthProofEnabled?growthProof[i].earned:0;
        const gain=i===act?(encounter.activeXp??=C.ugEarn123(fid,fLv,true)):
          (encounter.benchXp??=C.ugEarn123(fid,fLv,false));
        progress[i]+=gain;
        if(growthProofEnabled)growthProof[i].earned+=gain;
        while(level<rules.cap&&progress[i]>=needed[i]){
          if(growthProofEnabled){
            const p=growthProof[i],required=p.required;
            p.lo=Math.max(p.lo,required-p.earned);
            p.hi=Math.min(p.hi,required-beforeEarned-1);
            p.required=level+1<rules.cap?p.required+candyCost(level+1,m.r||0,rules):Infinity;
          }
          progress[i]-=needed[i];level++;
          needed[i]=level<rules.cap?candyCost(level,m.r||0,rules):Infinity;
        }
        if(level===old.lv)continue;
        changed=true;
        if(!variants[i].has(level)){
          const next=ugCompileAlly({...m,l:level,_o:{...m._o,level}},sh,night,!!fixed);
          variants[i].set(level,map?intern176(next):next);
        }
        if(changes&&i===godSlot){
          godBase=variants[i].get(level);
          if(allies[i]!==old)continue;
        }
        allies[i]=variants[i].get(level);
        if(aHp[i]>0)aHp[i]+=allies[i].maxHp-old.maxHp;
      }
      if(changed&&groups){
        const band=allies.map(x=>x.lv).join('/');
        if(!groups.has(band)){
          if(groups.size>=24)groups.delete(groups.keys().next().value);
          groups.set(band,[new Map(),new Map()]);
        }
        encounters=groups.get(band);
      }
    }
    return aliveN>0};
  for(let run=prefix?.meta.n||0;run<N;run++){
    curRun=run;
    if(C.tick&&(run&15)===15)C.tick();
    if(growing||changes){
      if(growing){
        progress=team.map(m=>m.x||0);
        needed=initial.map((a,i)=>a.lv<rules.cap&&!ugIsBorrowed(team[i])?candyCost(a.lv,team[i].r||0,rules):Infinity);
        if(growthProofEnabled){
          for(let i=0;i<K;i++){
            const p=growthProof[i];
            p.earned=0;p.required=needed[i];p.lo=0;p.hi=Infinity;
          }
        }
      }
      misses?.clear();allies=initial.slice();godBase=initial[godSlot];if(!map)encounters=ugLastTeam.tables;
    }
    pa=((seed>>>0)+Math.imul(run+1,2654435761))>>>0;if(!pa)pa=1;
    fa=(pa^0x9E3779B9)>>>0;if(!fa)fa=2;
    if(fixed){fixedDice=ugFightRolls689(fixed.seed,fixed.seq);fixedPos=0}
    for(let i=0;i<K;i++){aHp[i]=allies[i].maxHp;aSt[i]=0;aSlp[i]=0;aBit[i]=0;aCnf[i]=0;aPity[i]=0;order[i]=teamOrder252[i]=i}
    aliveN=K;steps=0;fCur=start;fightIdx=0;
    let prevAlive=K,cleared=start-1,wallExtra=0,lastAt=0;
    const path=!fixed&&map?.path(run);
    let pos=0;
    floors210:for(let f=start;f<=UG_MAX_F;f++){
      fCur=f;fightIdx=0;
      if(sharedFixed){
        const sequence=fixedPath.opponents(f,rankPow);
        for(let j=0;j<sequence.length;j++){
          const ix=sequence[j];
          if(ix<0){healTeam();continue}
          const enemy=map.foes[ix].foe;
          if(!fight(enemy.id,enemy.lv,0,ix))break floors210;
        }
      }else if(path){
        if(f>path.until)path.extend(Math.min(UG_MAX_F,f+15));
        for(;;){
          const idx=path.a[pos++];if(idx===-1)break;
          if(idx===-2){healTeam();continue}
          if(!fight(0,0,0,idx>>>6))break floors210;
        }
      }else{
      const fLv=Math.min(100,Math.round(R.LV0+(f-1)*R.STEP));
      const afterM=f<=F.FROM+RMAX*F.EVERY?1:1+(f-(F.FROM+RMAX*F.EVERY))*(F.AFTER||0);
      let lo=0,hi=0,pRank=0;
      if(f>=F.FROM){const x=(f-F.FROM)/F.EVERY;if(x>=RMAX){lo=RMAX;hi=RMAX;pRank=1}else{const bs=(x|0)+1;lo=bs-1;hi=bs;pRank=x-lo}}
      if(fixedPath){
        const row=fixedPath.at(f);let dead=false;
        for(let j=0;j<row.foes.length;j+=2)if(!fight(row.foes[j],fLv,rankPow[row.foes[j+1]]*afterM)){dead=true;break}
        if(dead)break;
        if(row.camp)healTeam();
        if(row.guard!=null){healTeam();if(!fight(row.guard,fLv,afterM*R.GUARD_MULT*rankPow[row.guardRank]))break}
      }else{
      const w1=wild[(pRand()*nw)|0],r1=f<F.FROM?0:(pRank>=1||lo===hi||pRand()<pRank?hi:lo);
      if(!fight(w1,fLv,rankPow[r1]*afterM))break;
      if(f>E.FROM){const ex=E.MAX*Math.min(1,(f-E.FROM)/(E.TO-E.FROM)),nEx=(ex|0)+(ex%1&&pRand()<ex%1?1:0);let dead=false;
        for(let ei=0;ei<nEx;ei++){const wk=wild[(pRand()*nw)|0],rk=pRank>=1||lo===hi||pRand()<pRank?hi:lo;if(!fight(wk,fLv,rankPow[rk]*afterM)){dead=true;break}}
        if(dead)break}
      if(pRand()<R.CAMP)healTeam();
      if(f%R.GUARD_EVERY===0){healTeam();const g1=guards[(pRand()*ng)|0];if(!fight(g1,fLv,(afterM*R.GUARD_MULT)*rankPow[hi]))break}
      }
      }
      cleared=f;
      wallExtra+=(f>=UG_WALL_DEEP.FROM?ugDeepSteps:wallBase)[prevAlive<0?0:prevAlive>3?3:prevAlive];
      lastAt=Math.round(steps+wallExtra);
      if(fixed?.trace)fixed.trace.push([lastAt,...allies.map((a,i)=>Math.max(0,Math.round(aHp[i]/a.maxHp*100)))]);
      // Game stores HP fractions rounded to 2 decimals for wall speed.
      prevAlive=0;
      for(let i=0;i<K;i++)if(Math.round(aHp[i]/allies[i].maxHp*100)>0)prevAlive++;
    }
    const runEnd=cleared>=UG_MAX_F?lastAt:Math.max(lastAt,Math.round(steps+wallExtra));
    const runSec=(runEnd+1)*2.8;
    totSec+=runSec;totSteps+=steps;totFloors+=cleared;totKo+=cleared>=UG_MAX_F?UG_MAX_F:cleared+1;
    if(floors){floors[run]=cleared;secs[run]=runSec;stepArr[run]=steps}
    if(samples)samples.push(cleared);
  }
  }
  if(growthProofEnabled){
    for(const p of growthProof){
      if(p.required!==Infinity)p.hi=Math.min(p.hi,p.required-p.earned-1);
      delete p.earned;delete p.required;
    }
    metaOut.growthProof=growthProof.map(p=>({...p}));
  }
  if(one){
    if(repeated){
      if(repeated.size>=128)repeated.delete(repeated.keys().next().value);
      repeated.set(key762,{seconds:totSec,mask:sameOrders,floor:totFloors,
        growthProof:growthProofEnabled?growthProof.map(p=>({...p})):null});
    }
    metaOut.seconds=totSec;metaOut.sameOrders689=sameOrders;return totFloors;
  }
  const out={floor:totFloors/N,floors,secs,stepArr,totals:[totFloors,totSec,totSteps,totKo],meta:{...(fixed?.trace?{trace:fixed.trace}:{}),seconds:totSec/N,steps:totSteps/N,koFloor:totKo/N,n:N,...(growing?{growth:true}:{})}};
  if(fixed)out.meta.sameOrders689=sameOrders;
  if(growthProofEnabled)out.meta.growthProof=growthProof;
  if(!hit||N>hit.meta.n||fixed?.trace){
    if(!hit&&engUgMemo.size>=4096)engUgMemo.delete(engUgMemo.keys().next().value);
    engUgMemo.set(mk,out);
  }
  if(metaOut)Object.assign(metaOut,out.meta);
  return out.floor}
// Do not present an approximate battle model as an exact official result.
C.ugFixed252=(b,team,sh,start,seed,seq,trace=false,proof=null)=>{
  const path=ugPath252(b,sh?.ugLimit??721,start,seed,seq);
  if(!path||!C.canEngUg(b,team))return null;
  const meta={},floor=engUgDepth(b,team,sh,start,1,7,null,meta,{seed,seq,path,owned689:!!(proof&&sh?.ugActors689),trace:trace?[]:null});
  const xpWindow=meta.growthProof?.map(p=>({
    u:p.u,l:p.l,i:p.i,r:p.r,s:p.s,startX:p.startX,
    lo:Math.max(0,Math.ceil(p.lo)),hi:Number.isFinite(p.hi)?Math.floor(p.hi):null
  })).sort((a,b)=>String(a.u).localeCompare(String(b.u)));
  if(proof&&!trace){proof.mask=meta.sameOrders689||1;if(xpWindow)proof.xpWindow=xpWindow;}
  return {floor,...(trace?{trace:meta.trace}:{}),...(xpWindow?{xpWindow}:{}),reach:Math.min(1000,floor+1),seconds:meta.seconds,seq,model:'local252-estimate'};
};
C.ugDepth=(b,team,sh,start=1,n=200,seed=7,samples=null,metaOut=null)=>{
  if(C.canEngUg(b,team))return engUgDepth(b,team,sh,start,samples||metaOut?n:Math.min(n,64),seed,samples,metaOut);
  if(!C.compat&&(D.bloc||D.moves))return null;
  return C.ugDepthFast(b,team,sh,start,n,seed,samples)};
C.late=()=>false;
C.ugPool=(b,mons,sh,top=18,bestByUid=null,workspace=null)=>{
  const B=D.ug.biomes[b],nw=B.wild.length,nO=nw+B.guards.length,lq=LQ(),invO=1/nO;
  const byS=new Map();
  let prepared=workspace?.get(mons);
  if(!prepared||prepared.top!==top||prepared.sh!==sh||prepared.all!==!!bestByUid){
    let smFloor583=0;
    if(!bestByUid&&mons.length>80){
      const sms=[];
      for(let mi=0;mi<mons.length;mi++){
        const m=mons[mi],o=m._o||EMPTY_O,sm=ugStatMult(m,sh,o);
        const sp=D.bloc?.sp?.[m.i];
        const bst=sp?sp[0][0]+sp[0][1]+sp[0][2]+sp[0][3]+sp[0][4]+sp[0][5]:450;
        sms.push(sm*bst);
      }
      sms.sort((x,y)=>y-x);
      if(sms.length>=48)smFloor583=sms[Math.min(sms.length-1,Math.max(48,top*3))]*0.62;
    }
    const rows=[],masks=new Map();
    for(let mi=0;mi<mons.length;mi++){
      const m=mons[mi],o=m._o||EMPTY_O,sm=ugStatMult(m,sh,o);
      if(smFloor583>0&&!m._o&&m.sb==null){
        const sp=D.bloc?.sp?.[m.i];
        const bst=sp?sp[0][0]+sp[0][1]+sp[0][2]+sp[0][3]+sp[0][4]+sp[0][5]:450;
        if(sm*bst<smFloor583&&!ENG_SM[m.i])continue;
      }
      const cm=ugTasteCm(m,o),lx=Math.log(sm/1.75);
      let q=0;
      while(q<lq.length-2&&lx>lq[q+1])q++;
      masks.set(m.i,(masks.get(m.i)||0)|(3<<q));
      const t=Math.max(0,Math.min(1,(lx-lq[q])*LQinv[q]));
      rows.push({m,sm,cm,q,t,key:m.i+'|'+sm+'|'+cm});
    }
    prepared={top,sh,all:!!bestByUid,rows,masks};
    workspace?.set(mons,prepared);
  }
  for(const {m,sm,cm,q,t,key} of prepared.rows){
    const g=grid(b,m.i,prepared.masks.get(m.i));if(!g)continue;
    const pk=b+'|'+key;
    let u=ugPoolMemo.get(pk);
    if(u===undefined){
      let s=0;
      if(g.bands){
        const lo=g.bands[q],hi=g.bands[q+1],idx=g.index;
        for(let oi=0;oi<nO;oi++){
          const k=idx[oi];s+=Math.exp(lo[k]+(hi[k]-lo[k])*t)*cm;
        }
      }else{
        const offset=q*nO;
        for(let oi=offset;oi<offset+nO;oi++)s+=Math.exp(g[oi]+(g[oi+nO]-g[oi])*t)*cm;
      }
      u=s*invO;if(ugPoolMemo.size>=8192)ugPoolMemo.clear();ugPoolMemo.set(pk,u);
    }
    // A score belongs to a biome, never to the shared monster snapshot.
    if(bestByUid)bestByUid[m.u]=Math.min(bestByUid[m.u]??1e9,u);
    const e=byS.get(m.i);
    if(!e)byS.set(m.i,{m1:m,u1:u,m2:null,u2:Infinity,g,sm,cm});
    else if(u<e.u1){e.m2=e.m1;e.u2=e.u1;e.m1=m;e.u1=u;e.sm=sm;e.cm=cm}
    else if(u<e.u2){e.m2=m;e.u2=u}
  }
  const pool=[];
  for(const e of byS.values()){pool.push({u:e.u1,m:e.m1,g:e.g,sm:e.sm,cm:e.cm});if(e.m2)pool.push({u:e.u2,m:e.m2,g:e.g,sm:ugStatMult(e.m2,sh,e.m2._o||EMPTY_O),cm:ugTasteCm(e.m2,e.m2._o||EMPTY_O)})}
  pool.sort((a,b)=>a.u-b.u);
  if(top<=3||pool.length<=top)return pool.slice(0,top).map(x=>x.m);
  // Multi-role pool: ~65% generalists + greedy marginal coverage specialists (2x guard weight) + status specialists.
  const genN=Math.max(3,Math.floor(top*0.65));
  const chosen=pool.slice(0,genN),used=new Set(chosen.map(x=>x.m.u));
  const bestU=chosen[0]?.u||1;
  const vecOf=x=>{
    if(x._v)return x._v;
    const lx=Math.log(x.sm/1.75),v=new Float64Array(nO);
    for(let oi=0;oi<nO;oi++)v[oi]=costX(x.g,nO,oi,lx,lq)*x.cm;
    return x._v=v;
  };
  // Track minimum cost per opponent across the leading 6 generalists
  const cover=new Float64Array(nO).fill(Infinity);
  for(let k=0;k<Math.min(6,chosen.length);k++){
    const v=vecOf(chosen[k]);
    for(let oi=0;oi<nO;oi++)if(v[oi]<cover[oi])cover[oi]=v[oi];
  }
  // Reserve up to floor(top/6) slots (max 3) for competitive status setters (Sleep/Burn/Poison/Paralysis)
  const stCap=Math.min(3,Math.floor(top/6));
  const stCands=[];
  if(stCap>0&&D.bloc?.sp){
    for(let k=genN;k<pool.length&&stCands.length<stCap;k++){
      const x=pool[k];if(x.u>bestU*2.4)break;
      const smRow=ENG_SM[x.m.i];if(!smRow)continue;
      const lv=Math.min(100,x.m._o?.level??x.m.l??100);
      let hasSt=false;
      for(let j=0;j<smRow.length;j+=2){
        if(smRow[j]>lv)continue;
        const code=ENG_SZ[smRow[j+1]]?.[1];
        if(code===1||code===2||code===3||code===5){hasSt=true;break}
      }
      if(hasSt)stCands.push(x);
    }
  }
  const remPool=pool.slice(genN,Math.min(pool.length,Math.max(top*3,72)));
  const covCap=top-chosen.length-stCands.length;
  for(let pick=0;pick<covCap;pick++){
    let bestIdx=-1,bestGain=0;
    for(let ci=0;ci<remPool.length;ci++){
      const x=remPool[ci];if(used.has(x.m.u))continue;
      const v=vecOf(x);let gain=0;
      for(let oi=0;oi<nO;oi++){
        if(v[oi]<cover[oi])gain+=(cover[oi]-v[oi])*(oi>=nw?2:1);
      }
      if(gain>bestGain){bestGain=gain;bestIdx=ci}
    }
    if(bestIdx<0)break;
    const picked=remPool[bestIdx];
    chosen.push(picked);used.add(picked.m.u);
    const v=vecOf(picked);
    for(let oi=0;oi<nO;oi++)if(v[oi]<cover[oi])cover[oi]=v[oi];
  }
  for(const x of stCands){if(chosen.length>=top)break;if(!used.has(x.m.u)){chosen.push(x);used.add(x.m.u)}}
  for(let k=genN;k<pool.length&&chosen.length<top;k++){const x=pool[k];if(!used.has(x.m.u)){chosen.push(x);used.add(x.m.u)}}
  return chosen.map(x=>x.m);
};
C.LV_CAP=100;// 各处队伍等级上限都是 100（源码 RAID.LEVEL、MAX_LEVEL），上限只会把等级往下调
C.ugBest=(b,mons,sh,start=1,prepared=null)=>{const pool=prepared||C.ugPool(b,mons,sh,22);if(pool.length<3)return null;const R=C.BOSSRULE.ug;
  const tried40=new Map(),tried120=new Map();const keyOf=t=>t.map(m=>String(m.u)).sort().join('|');
  const sc40=t=>{const k=keyOf(t);if(!tried40.has(k))tried40.set(k,{t:t.slice(),v:C.ugDepthFast(b,t,sh,start,40)});return tried40.get(k).v};
  const sc120=t=>{const k=keyOf(t);if(!tried120.has(k))tried120.set(k,{t:t.slice(),v:C.ugDepthFast(b,t,sh,start,120)});return tried120.get(k).v};
  let team=[];for(const p of pool){if(team.length<3&&C.canAdd(team,p,R))team.push(p)}if(team.length<3)return null;let best=sc40(team),imp=true;
  let gd=0;while(imp&&gd++<12&&!C.late()){imp=false;for(let s=0;s<3;s++)for(const p of pool){if(C.late())break;if(team.some(m=>m.u===p.u))continue;const t=team.slice();t[s]=p;if(!C.teamLegal(t,R))continue;const v=sc40(t);if(v>best+1e-9){team=t;best=v;imp=true}}}
  // 2-swap Mega check: if team has a Mega, check replacing Mega + 1 slot with another Mega + filler
  const megaIdx=team.findIndex(m=>C.isMegaForm(m.i));
  if(megaIdx>=0&&!C.late()){
    const otherMegas=pool.filter(p=>C.isMegaForm(p.i)&&!team.some(m=>m.u===p.u)).slice(0,3);
    for(const mg of otherMegas){
      for(let s=0;s<3&&!C.late();s++){
        if(s===megaIdx)continue;
        for(const p of pool.slice(0,8)){
          if(C.late()||p.u===mg.u||team.some((m,idx)=>idx!==megaIdx&&idx!==s&&m.u===p.u))continue;
          const t=team.slice();t[megaIdx]=mg;t[s]=p;
          if(!C.teamLegal(t,R))continue;
          const v=sc40(t);if(v>best+1e-9){team=t;best=v}
        }
      }
    }
  }
  // Promote top-8 screening finalists from 40 -> 120 runs (reuses prefix 0..39)
  const topFast=[...tried40.values()].sort((a,b)=>b.v-a.v).slice(0,8);
  for(const x of topFast)sc120(x.t);
  const finalists=[...tried120.values()].sort((a,b)=>b.v-a.v);
  if(finalists.length)team=finalists[0].t;
  if(C.canEngUg(b,team)&&!C.late()){
    // Engine-verify top-6 fast finalists + best status/diversity swap via paired CRN
    let ev=C.ugDepth(b,team,sh,start,32,7);
    const engSeen=new Set([keyOf(team)]);
    for(const x of finalists.slice(1,6)){
      if(C.late())break;
      const k=keyOf(x.t);if(engSeen.has(k))continue;engSeen.add(k);
      const v=C.ugDepth(b,x.t,sh,start,32,7);
      if(v>ev+1e-9){team=x.t;ev=v}
    }
    // Check top-4 fast-ranked 1-swap neighbors of the engine winner not yet verified
    const polish=[];
    for(let s=0;s<3;s++)for(const p of pool.slice(0,12)){
      if(team.some(m=>m.u===p.u))continue;
      const t=team.slice();t[s]=p;const k=keyOf(t);
      if(engSeen.has(k)||!C.teamLegal(t,R))continue;
      polish.push({t,k,v:sc40(t)});
    }
    polish.sort((a,b)=>b.v-a.v);
    for(const x of polish.slice(0,4)){
      if(C.late())break;
      if(engSeen.has(x.k))continue;engSeen.add(x.k);
      const v=C.ugDepth(b,x.t,sh,start,32,7);
      if(v>ev+1e-9){team=x.t;ev=v}
    }
  }
  const fin=C.ugDepth(b,team,sh,start,64,11);return {team,floor:fin,pool}};
// ---- 首领 ----
C.bossIdx=id=>bossIndex.get(+id)??-1;
// Keep legacy rows. A form added after the matrix was built requires
// complete combat data and must not be marked as excluded in the dex.
C.theoBossIds=(bid,ids)=>{
  const bi=C.bossIdx(bid),world=+bid===493&&client640;
  if(bi<0&&!world)return [];
  const legacy=D.boss.cand,eng=canEngSim(+bid);
  return ids.filter(i=>{
    if(world&&isArceus736(+i))return false;
    if(legacy?.[i]?.[bi])return true;
    const sp=D.species.sp[i];
    if(!eng||!sp||sp.x||!D.bloc.sp[i])return false;
    const learn=D.moves.learn[i];
    return !!learn?.length&&learn.length%2===0&&learn.every((k,j)=>j%2?D.moves.mv[k]:Number.isFinite(k));
  });
};
// Only the player's two slots participate in the daily raid recommendation.
// Compare legal pairs against the actual boss. Other trainers are not ours.
const dailyPairs=new WeakMap(),recentPairs=new Map();
C.dailyPair=(snap,bid,locked=new Set())=>{
  if(!snap?.mons||!D.species)return null;
  // A hit still feeds the four ally simulations. Restore the right moves
  // before the lookup, even if the chosen pair has not changed.
  C.ensureTiers(snap);
  if(!canEngSim(bid))return null;
  const key=bid+'|'+JSON.stringify([C.bossModel677(snap),[...locked].sort(),snap.under?.slots?.map(x=>x.mons),snap.candy?.run?.mons,snap.bossWeather?.[bid]]);
  let cache=dailyPairs.get(snap);
  if(!cache)dailyPairs.set(snap,cache=new Map());
  if(cache.has(key))return cache.get(key);
  const signature=G.PCP?.eventSignature?.(snap,'bloc');
  const shared=signature&&signature+'|'+key;
  if(shared&&recentPairs.has(shared))return recentPairs.get(shared);
  const sh=C.shinyCtx(snap),pool=[];
  for(const m of C.raidPool417(snap)){
    if(locked.has(String(m.u))||!D.moves.learn[m.i])continue;
    const unit=engUnitOf(m,bid,-1,sh,{dailyPair:true});
    if(unit)pool.push({m,...unit,extra:entryWeight458(m)-1});
  }
  pool.sort((a,b)=>b.off-a.off||raidOrder440(a.m,b.m));
  let best=-1,pair=null;
  for(let i=0;i<pool.length-1;i++){
    const a=pool[i];if(a.off+pool[i+1].off<=best)break;
    for(let j=i+1;j<pool.length;j++){
      const b=pool[j],total=a.off+b.off;if(total<=best)break;
      // The four ally slots each add one, even for max-rank loans.
      const aura=1+(a.extra+b.extra)/6;
      const value=(a.off*Math.min(1,a.def*total/aura)+b.off*Math.min(1,b.def*total/aura))/aura;
      if(value<=best||!C.canAdd([a.m],b.m,C.BOSSRULE.daily))continue;
      best=value;pair={team:[a.m.u,b.m.u],ids:[a.m.i,b.m.i]};
    }
  }
  if(shared){if(recentPairs.size>=16)recentPairs.clear();recentPairs.set(shared,pair)}
  if(cache.size>=24)cache.clear();cache.set(key,pair);return pair;
};
C.bossTeam=(bid,mons,sh,size=6,exclude=[],rule={})=>{const bi=C.bossIdx(bid);if(bi<0&&!(D.bloc&&D.bloc.sp&&D.bloc.sp[+bid]))return null;const sp=D.species.sp,base=id=>(sp[id]&&sp[id].b)||id;const bb=base(+bid);const ex=new Set([+bid,...exclude]);
  const useEng=canEngSim(+bid);const c=[];
  for(const m of mons){if(m.godAway736||ex.has(m.i)||base(m.i)===bb)continue;if(rule.legNoShiny&&m.s&&sp[m.i]&&sp[m.i].L)continue;
    const u=useEng?engUnitOf(m,+bid,bi,sh):unitOf(m,bi,sh);if(!u)continue;c.push({m,off:u.off,def:u.def})}
  // Same-species candidates have identical legality; a candidate no stronger
  // on either axis can never improve a one-team search. Keep incomparable
  // attack/survival trade-offs and deterministic first occurrences for ties.
  const speciesGroups=new Map();for(const x of c){const key=x.m.i+'|'+(rule.elite?0:!!x.m.s);let group=speciesGroups.get(key);if(!group)speciesGroups.set(key,group=[]);group.push(x)}
  const cand=[];for(const group of speciesGroups.values()){group.sort((a,b)=>b.off-a.off||b.def-a.def);let maxDef=-Infinity;for(const x of group)if(x.def>maxDef){cand.push(x);maxDef=x.def}}
  cand.sort((a,b)=>b.off*Math.min(1,b.def)-a.off*Math.min(1,a.def));
  // P-09: 预计算每只候选的队键/标记，贪心循环内 O(1) 合法性与零分配增量打分（与原版 100% 逐队一致）
  const maxMega=rule.maxMega??1,maxLeg=rule.maxLeg,legNoShiny=!!rule.legNoShiny;
  const nC=cand.length,cKey=new Array(nC),cMega=new Array(nC),cLeg=new Array(nC),cId=new Array(nC);
  for(let i=0;i<nC;i++){const m=cand[i].m,id=m.i;cId[i]=id;cKey[i]=C.teamKey(id,m.s,rule);cMega[i]=C.isMegaForm(id)?1:0;cLeg[i]=C.isLegend(id)?1:0}
  const team=[],used=new Set(),usedK=new Set(),teamIds=[];
  let nMega=0,nLeg=0,totOff=0;
  while(team.length<size&&team.length<nC){
    let bestIdx=-1,bv=-1;
    const tLen=team.length;
    for(let i=0;i<nC;i++){
      const x=cand[i],m=x.m;
      if(used.has(m.u))continue;
      const id=cId[i];
      if(legNoShiny&&m.s&&cLeg[i])continue;
      const k=cKey[i];
      if(k!=='mega'&&usedK.has(k))continue;
      if(cMega[i]&&nMega>=maxMega)continue;
      if(maxLeg!=null&&cLeg[i]&&nLeg>=maxLeg)continue;
      const tot=totOff+x.off;
      // All damage contributions are nonnegative and capped at their raw offense.
      // Ties keep the earlier candidate. No change to pool size or search order.
      if(tot<=bv)continue;
      let v=0;
      if(tot){
        const invT=tot; // def / (1/tot) === def * tot
        for(let j=0;j<tLen;j++){const tj=team[j];const d=tj.def*invT;v+=tj.off*(d<1?d:1)}
        const dx=x.def*invT;v+=x.off*(dx<1?dx:1);
      }
      if(!(v>bv))continue;
      let badApart=false;
      for(let j=0;j<tLen;j++){if(C.apart(teamIds[j],id)){badApart=true;break}}
      if(badApart)continue;
      bv=v;bestIdx=i;
    }
    if(bestIdx<0)break;
    const best=cand[bestIdx];
    team.push(best);used.add(best.m.u);if(cKey[bestIdx]!=='mega')usedK.add(cKey[bestIdx]);
    teamIds.push(cId[bestIdx]);nMega+=cMega[bestIdx];nLeg+=cLeg[bestIdx];totOff+=best.off;
  }
  let cover=0;if(totOff){for(let j=0;j<team.length;j++){const tj=team[j],d=tj.def*totOff;cover+=tj.off*(d<1?d:1)}}
  return {team:team.sort((a,b)=>b.off-a.off),rounds:totOff?1/totOff:Infinity,cover}};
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
// These keys depend only on the fixed form rules. Legend status still
// comes from the current species data and must never be cached here.
const formKeys689=new Map();
C.teamKey=(id,shiny=false,rule={})=>{
  let keys=formKeys689.get(id);
  if(!keys){
    const base=C.singleOf(id),shared=C.isMegaForm(id)?'mega':base?'single:'+base:null;
    keys=shared?[shared,shared,shared]:['mon:'+id,'shiny:'+id,'sp:'+id];
    if(Number.isInteger(id)&&id>0&&id<100000)formKeys689.set(id,keys);
  }
  return keys[rule.elite?2:shiny?1:0];
};
C.megaPair=(left,right)=>C.isMegaForm(left)&&Math.floor((left-70000)/10)===right||C.isMegaForm(right)&&Math.floor((right-70000)/10)===left;
// The exclusions are symmetric, independent of the team and the save.
// Index both ends once, including each mega and its base form.
const excludes689=new Map();
function exclude689(a,b){
  if(!excludes689.has(a))excludes689.set(a,new Set());
  excludes689.get(a).add(b);
}
for(const [left,others] of C.RULES.APART)for(const right of others){
  exclude689(left,right);exclude689(right,left);
}
for(const id of MEGA_FORMS){
  const base=Math.floor((id-70000)/10);
  exclude689(id,base);exclude689(base,id);
}
C.apart=(a,b)=>excludes689.get(a)?.has(b)===true;
// 能不能再加一只：rule.maxLeg（传说数上限）、rule.maxMega（默认 1）、rule.legNoShiny
C.canAdd=(team,m,rule={})=>{
  const id=m.i,uid=m.u==null?null:String(m.u);
  if(rule.legNoShiny&&m.s&&C.isLegend(id))return false;
  const k=C.teamKey(id,m.s,rule),mega=k==='mega',leg=rule.maxLeg!=null&&C.isLegend(id);
  let megas=0,legends=0;
  for(let i=0;i<team.length;i++){
    const x=team[i].m||team[i],other=x.i;
    if(uid!==null&&String(x.u)===uid)return false;
    if(mega){if(C.isMegaForm(other))megas++}
    else if(C.teamKey(other,x.s,rule)===k)return false;
    if(leg&&C.isLegend(other))legends++;
    if(C.apart(other,id))return false;
  }
  return !(mega&&megas>=(rule.maxMega??1)||leg&&legends>=rule.maxLeg);
};
// Check each member once. Keep UID identity separate from species keys:
// a normal and a shiny may coexist unless this is an elite or shared form.
C.teamLegal=(team,rule={})=>{
  // With one Mega and no legend quota the two- and three-seat rules
  // reduce to pairs. Keep identity, form, color and exclusion checks.
  if((team.length===2||team.length===3)&&(rule.maxMega??1)===1&&rule.maxLeg==null&&!rule.legNoShiny){
    const a=team[0].m||team[0],b=team[1].m||team[1];
    const x=C.teamKey(a.i,a.s,rule),y=C.teamKey(b.i,b.s,rule);
    if(x===y||b.u!=null&&String(a.u)===String(b.u)||C.apart(a.i,b.i))return false;
    if(team.length===2)return true;
    const c=team[2].m||team[2],z=C.teamKey(c.i,c.s,rule);
    return x!==z&&y!==z&&(c.u==null||String(c.u)!==String(a.u)&&String(c.u)!==String(b.u))&&
      !C.apart(a.i,c.i)&&!C.apart(b.i,c.i);
  }
  // Real lineups have at most ten seats. Use short arrays for larger teams.
  const keys=[],uids=[];
  let restricted,megas=0,legends=0;
  for(const x of team){
    const m=x.m||x,id=m.i,u=String(m.u);
    if(m.u!=null&&uids.includes(u))return false;
    uids.push(u);
    const key=C.teamKey(id,m.s,rule);
    if(key==='mega'){
      if(megas++>=(rule.maxMega??1))return false;
    }else{
      if(keys.includes(key))return false;
      keys.push(key);
    }
    if((rule.maxLeg!=null||rule.legNoShiny&&m.s)&&C.isLegend(id)&&
       (rule.legNoShiny&&m.s||legends++>=rule.maxLeg))return false;
    const excluded=excludes689.get(id);
    if(excluded){
      if(!restricted)restricted=[];
      for(const other of restricted)if(excluded.has(other))return false;
      restricted.push(id);
    }
  }
  return true;
};
// 传说超级团体战：源码里队伍选择器传 elite 档位（1~5，捕捉档按 5），所以走 eliteTeam，每队最多 1 只传说，不限制异色（源码里没有传说不能异色的规则）。
// 传说首领（传说区域的捕捉战，不是精英）游戏不限传说数量：plannedTeam 只在 zone.elite / league 时才过 eliteTeam（oneLegend）。精英和传说超级团体战每队最多 1 只传说。
C.BOSSRULE={legend:{maxMega:1},elite:{maxLeg:1,maxMega:1,elite:1},mega:{maxLeg:1,maxMega:1,elite:1},plain:{maxMega:1},league:{maxLeg:1,maxMega:1,elite:1},ug:{maxMega:1}};
C.BOSSRULE.daily={maxLeg:1,maxMega:1};
// ---- 口味糖：第 H 个公式（游戏 TASTES.mult：CAP .2，LIN .4，MAX 25，嫌弃 −20%）----
C.tasteGain=G.PCPCombatCore569?.tasteCurve||(n=>{const o=Math.min(Math.max(+n||0,0),25)/25;return 0.2*((1-0.4)*(1-(1-o)**2)+0.4*o)});
// 口味糖「再喂几颗」：照游戏 TASTES.feed 一颗一颗模拟（喂别的口味会把这一项往下拉，点数可以是小数；糖只能整颗喂），
// 从他现在的口味状态开始，喂到推荐口味到 25 点或不再涨为止，返回整颗数
const TG={MAX:25,CAP:.2,LIN:.4,RAISED:2};
const tEff=C.tasteGain;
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
const TFZ={atk:'辣',def:'酸',spa:'涩',spd:'苦',spe:'甜'};
const pt1=x=>{const v=Math.round(x*10)/10;return Number.isInteger(v)?String(v):v.toFixed(1)};
// 「捷克罗姆 辣味现在 20 点（满 25 点），再喂 5 颗辣糖」——颗数是照游戏喂糖规则一颗颗模拟出来的整颗数
function tasteTxt(m,t){const nmx=(D.species.sp[m.i]&&D.species.sp[m.i].n)||'这只';const r=C.tasteCandies(m,t.stat);const fz=TFZ[t.stat]||'';
  if(!r)return `给 ${nmx} 喂${fz}味的口味糖`;
  return `${nmx} ${fz}味现在 ${pt1(r.cur)} 点（满 25 点），再喂 ${r.n} 颗${fz}糖`}
C.tasteTxt=tasteTxt;
C.ugFeedPlan=m=>{
  if(!m?.taste?.h)return null;
  const stats=D.bloc?.sp?.[m.i]?.[0],guide=D.endgame565?.tastes?.[m.i]?.[0]||D.taste?.by?.[m.i]?.up;
  if(G.PCP?.trainingFull874?.(m))return null;
  const priorities=stats?['atk','spa','def','spd','spe'].sort((a,b)=>{
    const value=k=>stats[['hp','atk','def','spa','spd','spe'].indexOf(k)];
    return value(b)-value(a);
  }):[];
  const fed=G.PCP?.trainingOther874?.(m,guide)?.k;
  const stat=[fed,guide,...priorities].find(k=>k&&k!==m.taste.h);
  if(!stat)return null;
  let taste=m.taste,n=0;
  while(n<80&&(taste.up?.[stat]||0)<TG.MAX-1e-6){
    const next=tFeed(taste,stat);if(!next.t)return null;
    taste=next.t;n++;
  }
  return n&&taste.up?.[stat]>=TG.MAX-1e-6?{mon:{...m,taste},stat,label:TFZ[stat],n}:null;
};
C.feedTaste403=tFeed;
C.tasteCandies=(m,stat)=>{let t=m.taste?{...m.taste,up:{...(m.taste.up||{})},sw:{...(m.taste.sw||{})}}:{h:'__none__',up:{},sw:{}};if(!stat)return null;
  const cur=+(t.up[stat]||0);let n=0,guard=0;
  while(guard++<80){const r=tFeed(t,stat);if(r.no)break;const nx=+(r.t.up[stat]||0);if(nx<=+(t.up[stat]||0)+1e-9)break;t=r.t;n++;if(nx>=TG.MAX-1e-6)break}
  return {n,cur,end:+(t.up[stat]||0)}};
// Rainbow uses the individual draw counter, never the number of coloured candies.
const tasteInitial=Math.round(tInv(.1)*1e6)/1e6;
// Every fresh draw starts with just one equal-size increase. Its fill cost
// depends only on whether that increase already matches the desired stat.
const tasteDrawFill=[];
const TASTE_STATS680=['atk','def','spa','spd','spe'];
const TASTE_SKIP680=Object.fromEntries(TASTE_STATS680.map(k=>[k,TASTE_STATS680.filter(x=>x!==k)]));
C.tasteRoute=(mon,seed,key,plus,minus,show=0,previewOnly=false,firstOnly=false,options=null)=>{
  if(!TASTE_SKIP680[plus]||!TASTE_SKIP680[minus]||plus===minus)return null;
  const result={};
  show=Math.min(5,Math.max(0,show|0));
  if(show)result.preview=[];
  // One draw stream for all requested builds. Never restart the counter for a different penalty.
  function visit(t,n,freshH,freshUp){
    const up=n?freshUp:tUps(t)[0],h=n?freshH:t.h;
    if(n===1)result.next={up,h};
    if(n>0&&n<=show)result.preview.push({up,h});
    if(previewOnly&&n)return;
    if(h===minus)record(result,plus,t,n,h,up);
    if(options)for(let i=0;i<options.length;i++){const row=options[i];if(h===row.minus)record(row,row.plus,t,n,h,up)}
  }
  function record(result,plus,t,n,h,up){
    if(result.both||result.first&&(firstOnly||up!==plus))return;
    const index=Number(up===plus);
    let fill=n?tasteDrawFill[index]:undefined;
    if(fill===undefined){
      const dose=C.tasteCandies({taste:t||{h,up:{[up]:tasteInitial},sw:{},n:0}},plus);
      fill=dose.end>=TG.MAX-1e-6?dose.n:null;
      if(n)tasteDrawFill[index]=fill;
    }
    const hit={n,up,fill};
    result.first??=hit;
    if(up===plus)result.both??=hit;
  }
  if(mon.taste)visit(mon.taste,0);
  if(firstOnly&&result.first&&!show)return result;
  if(!seed||!mon.u||!Number.isSafeInteger(mon.td)||mon.td<0||key?.length!==4||!G.PCP?.mkRoll)return result;
  let roll;
  const draw=(idx,k)=>(roll??=G.PCP.mkRoll(key,seed.since,seed.id))('taste',mon.u+':'+(mon.td+idx),k);
  const value=G.PCP.tasteRoll174?.(seed,key,mon.u,mon.td,draw)||draw;
  let h=mon.taste?.h;
  for(let n=1;n<=(previewOnly?show:256);n++){
    const c0=TASTE_SKIP680[h]||TASTE_STATS680;
    h=c0[Math.floor(value(n-1,0)*c0.length)];
    const c1=TASTE_SKIP680[h]||TASTE_STATS680;
    const up=c1[Math.floor(value(n-1,1)*c1.length)];
    visit(null,n,h,up);
    if((result.both||firstOnly&&result.first)&&n>=show&&(!options||options.every(row=>row.both||row.first&&row.first.fill<=row.have)))break;
  }
  return result;
};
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
// ---- 首领战真实引擎模拟器（照游戏原版 app.js Adventure / Game / LegendZones / STATUS / TASTES / WEATHER 还原）----
// 完整涵盖：精英首领等阶 1.15^tier 全能力倍率、捕捉 ✨ 敌方异色 +10% 全能力倍率（SHINY_STAT_BONUS）、
// 玩家精英等阶压缩 fightRank（OVER=0.1）、普通战 rankAura（hp×A, power×A²）、口味糖实际倍率（+20%/-20%）、
// 6v1 真实回合队列（速度排序+麻痹减速）、反击 mo/yo（0.3×）与怒气爆发 burst（8怒1.0×，免疫时退回 jn 最痛招式）、
// 暴击 1/24、命中与防连空 eo、多段攻击、斩杀选招 Ds、状态招式与附加状态（含 ELITE.RESIST / ELITE.HURT / FADE / LOCK_CD）、
// 区域固定天气与夜间限定加成。无 bloc/moves 数据时退回修正后的 bossSim（同样补齐等阶/异色/压缩/光环/口味缩放）。
const LZT={"144":{"z":144,"n":[9.11,0.343],"e":[6,1.4],"c":[4.98,1.2376],"w":"snow","p353":[1.4,1.4]},"145":{"z":145,"n":[6.32,0.35],"e":[5.4,0.955],"c":[4.86,0.753495],"w":"storm","p353":[1.05,1.1025]},"146":{"z":146,"n":[11.84,0.268],"e":[6,0.909],"c":[4.8,0.855369],"w":"ash","p353":[1.01,1.01]},"150":{"z":150,"n":[5.29,0.324],"e":[6,0.559],"c":[5.1,0.519311],"b":"psystrike","p353":[0.6,0.6]},"151":{"z":151,"n":[4.59,0.509],"e":[6,1],"c":[5.1,0.898],"p353":[1,1]},"243":{"z":243,"n":[10,0.6],"e":[6,1.5],"c":[5.1,1.302],"w":"storm","rm":1,"p353":[1.5,1.5]},"244":{"z":244,"n":[10,0.6],"e":[[6.12,0.932],[6.12,0.932],[6.12,0.894],[6.12,0.932],[6.12,0.932]],"c":[4.896,0.734416],"w":"sun","rm":1,"p353":[1,1]},"245":{"z":245,"n":[10,0.6],"e":[4.8,0.914],"c":[4.08,0.786954],"w":"rain","rm":1,"p353":[0.97,0.97]},"249":{"z":249,"n":[4.33,0.494],"e":[3.78,1],"c":[3.024,0.912],"b":"aeroblast","p353":[1,1]},"250":{"z":250,"n":[10.89,0.409],"e":[6.12,1.395],"c":[4.896,1.23039],"b":"sacred-fire","p353":[1.43,1.43]},"251":{"z":251,"n":[6.76,0.52],"e":[6,1.371],"c":[4.8,1.240755],"p353":[1.5,1.5]},"377":{"z":377,"n":[5.07,0.784],"e":[[6.78,0.984],[6.66,0.984],[6.6,0.984],[6.6,0.984],[5.64,1.097]],"c":[5.64,0.78984],"b":"rock-slide","p353":[[1.05,1.05,1.05,1.05,1.17],0.9594]},"378":{"z":378,"n":[7.79,0.53],"e":[[7.14,1.1],[7.02,1.1],[7.08,1.074],[7.08,1.1],[7.02,1.1]],"c":[7.02,0.8283],"b":"blizzard","p353":[[1.1,1.1,1.1,1.1,1.1],0.902]},"379":{"z":379,"n":[5.59,0.7],"e":[[8.76,1.155],[8.7,1.19],[8.58,1.15],[8.46,1.2],[7.5,1.29]],"c":[6.675,1.05393],"b":"iron-head","p353":[[1.19,1.19,1.19,1.2,1.29],1.1481]},"380":{"z":380,"n":[10,0.6],"e":[[5.82,0.956],[5.7,0.937],[5.7,0.917],[5.52,0.947],[5.46,0.937]],"c":[4.368,0.795513],"w":"breeze","rm":1,"p353":[[1,0.98,0.98,0.99,0.98],0.98]},"381":{"z":381,"n":[10,0.6],"e":[[5.82,0.923],[5.76,0.923],[5.7,0.904],[5.58,0.913],[5.58,0.885]],"c":[4.5756,0.7611],"w":"breeze","rm":1,"p353":[[0.97,0.97,0.95,0.96,0.93],0.93]},"382":{"z":382,"n":[5.7,0.38],"e":[[4.98,0.75],[4.92,0.77],[4.8,0.749],[4.62,0.77],[4.62,0.723]],"c":[3.696,0.6507],"b":"origin-pulse","w":"storm","p353":[[0.78,0.77,0.78,0.77,0.75],0.75]},"383":{"z":383,"n":[6.81,0.4],"e":[3.12,1],"c":[3.12,0.812],"b":"precipice-blades","w":"sun","p353":[1,0.93]},"384":{"z":384,"n":[8.44,0.288],"e":[[5.16,0.904],[5.1,0.894],[4.92,0.923],[4.98,0.875],[4.8,0.885]],"c":[3.984,0.742515],"b":"dragon-ascent","p353":[[0.95,0.94,0.97,0.92,0.93],0.93]},"385":{"z":385,"n":[6.86,0.49],"e":[[6.84,1.05],[6.78,1.04],[6.78,1.04],[6.72,1.031],[6.72,1.031]],"c":[5.376,0.947489],"b":"doom-desire","p353":[[1.12,1.11,1.11,1.1,1.1],1.067]},"386":{"z":386,"n":[14.43,0.549],"e":[12,0.895],"c":[11.64,0.72674],"b":"psycho-boost","p353":[1.03,0.8755]},"480":{"z":480,"n":[4.54,1.094],"e":[5.94,1.942],"c":[3.564,2.22359],"b":"mystical-power","w":"snow","p353":[2,2.6]},"481":{"z":481,"n":[5,2.2],"e":[[6,1.66],[5.94,1.66],[5.88,1.64],[5.82,1.63],[4.5,2.04]],"c":[3.825,1.92168],"rm":1,"p353":[[1.66,1.66,1.64,1.63,2.04],2.04]},"482":{"z":482,"n":[8.36,0.555],"e":[6.96,1.355],"c":[5.7768,1.20053],"b":"mystical-power","p353":[1.41,1.41]},"483":{"z":483,"n":[4.92,0.239],"e":[3.48,0.455],"c":[2.7144,0.45955],"b":"roar-of-time","p353":[0.5,0.5]},"484":{"z":484,"n":[4.72,0.218],"e":[3.72,0.51],"c":[2.418,0.59823],"b":"spacial-rend","ni":1,"p353":[0.55,0.66]},"485":{"z":485,"n":[6.93,0.517],"e":[[6.24,0.965],[6.24,0.965],[6.24,0.946],[6.24,0.946],[6.18,0.928]],"c":[5.9328,0.708992],"b":"magma-storm","w":"ash","p353":[[1.04,1.04,1.02,1.02,1],0.8]},"486":{"z":486,"n":[6.81,0.262],"e":[2.16,1.06],"c":[1.9224,0.85754],"b":"giga-impact","p353":[1.06,0.9434]},"487":{"z":487,"n":[3.03,0.52],"e":[[1.38,1.46],[1.38,1.46],[1.38,1.349],[1.38,1.46],[1.38,1.46]],"c":[1.2696,1.13442],"b":"shadow-force","p353":[1.46,1.314]},"488":{"z":488,"n":[4.41,0.69],"e":[[5.64,1.35],[5.7,1.35],[5.7,1.35],[5.58,1.35],[4.86,1.5]],"c":[3.888,1.356],"b":"moonblast","p353":[[1.35,1.35,1.35,1.35,1.5],1.485]},"491":{"z":491,"n":[8.68,0.77],"e":[[6,1.451],[6,1.441],[6,1.422],[6,1.413],[6,1.498]],"c":[4.98,1.43059],"b":"dark-pulse","p353":[[1.54,1.53,1.51,1.5,1.59],1.59]},"492":{"z":492,"n":[6.35,1.483],"e":[[5.94,2.47],[5.88,2.46],[5.88,2.45],[5.82,2.44],[5.82,2.43]],"c":[4.947,2.18214],"b":"seed-flare","ni":1,"p353":[[2.47,2.46,2.45,2.44,2.43],2.43]},"493":{"z":493,"n":[3.9,0.8],"e":[6,1],"c":[6,1],"b":"judgment","wb":1},"494":{"z":494,"n":[4.5,0.71],"e":[[4.74,0.937],[4.8,0.937],[4.74,0.928],[4.68,0.928],[4.68,0.918]],"c":[3.744,0.796824],"p353":[[0.99,0.99,0.98,0.98,0.97],0.97]},"638":{"z":638,"n":[6.72,0.51],"e":[[6,1.626],[6,1.635],[6,1.548],[5.94,1.607],[5.88,1.597]],"c":[4.2336,1.560269],"p353":[[1.7,1.71,1.7,1.68,1.67],1.837]},"639":{"z":639,"n":[8.19,0.43],"e":[[6,0.947],[5.94,0.937],[5.94,0.937],[5.88,0.928],[5.82,0.918]],"c":[6.693,0.547128],"p353":[[1,0.99,0.99,0.98,0.97],0.679]},"640":{"z":640,"n":[12.81,0.81],"e":[[10.2,1.614],[10.14,1.605],[10.14,1.605],[10.08,1.596],[10.02,1.577]],"c":[8.9178,1.427185],"p353":[[1.74,1.73,1.73,1.72,1.7],1.513]},"641":{"z":641,"n":[10,0.6],"e":[6.06,0.974],"c":[5.6358,0.802576],"w":"gale","rm":1,"p353":[1.06,0.9858]},"642":{"z":642,"n":[10,0.6],"e":[[6,0.991],[6,0.973],[6,0.973],[6,0.964],[6,0.955]],"c":[5.1,0.780235],"w":"storm","rm":1,"p353":[[1.09,1.07,1.07,1.06,1.05],0.9975]},"643":{"z":643,"n":[5.89,0.245],"e":[[3.72,0.578],[3.6,0.559],[3.54,0.55],[3.54,0.55],[3.48,0.541]],"c":[3.132,0.45985],"p353":[[0.62,0.6,0.59,0.59,0.58],0.551]},"644":{"z":644,"n":[5.18,0.282],"e":[[4.8,0.658],[4.74,0.663],[4.74,0.663],[4.68,0.654],[4.14,0.73]],"c":[3.6432,0.60152],"ni":1,"p353":[[0.7,0.69,0.69,0.68,0.76],0.684]},"645":{"z":645,"n":[9.87,0.35],"e":[[6.18,1.076],[6.18,1.084],[6.18,1.132],[6.18,1.017],[6.18,0.991]],"c":[4.6968,0.965234],"p353":[[1.27,1.28,1.23,1.2,1.17],1.2285]},"646":{"z":646,"n":[4.95,0.44],"e":[[3.6,0.913],[3.6,0.903],[3.6,0.861],[3.54,0.903],[3.54,0.903]],"c":[3.1152,0.730527],"w":"snow","p353":[[0.94,0.93,0.93,0.93,0.93],0.8184]},"647":{"z":647,"n":[6.78,0.69],"e":[[6.24,1.241],[6.18,1.3],[6.06,1.222],[6.12,1.28],[5.94,1.26]],"c":[4.158,1.19952],"p353":[[1.32,1.3,1.28,1.28,1.26],1.386]},"648":{"z":648,"n":[5.15,0.47],"e":[4.86,1.185],"c":[4.131,1.089015],"p353":[1.33,1.33]},"649":{"z":649,"n":[16.59,0.45],"e":[6.42,2.004],"c":[5.136,1.79358],"p353":[2.16,2.16]},"716":{"z":716,"n":[6.05,0.63],"e":[6,0.942],"c":[6,0.749832],"b":"moonblast","p353":[0.97,0.97]},"717":{"z":717,"n":[5.62,0.439],"e":[6,0.546],"c":[6,0.41223],"b":"oblivion-wing","ni":1,"p353":[0.58,0.58]},"718":{"z":718,"n":[10.01,0.53],"e":[[6,1.452],[6,1.54],[6,1.471],[6,1.54],[6,1.54]],"c":[6,1.04258],"b":"thousand-arrows","p353":[1.54,1.54]},"719":{"z":719,"n":[10.07,0.826],"e":[6,1.855],"c":[6,1.36528],"b":"diamond-storm","p353":[1.92,1.92]},"720":{"z":720,"n":[19.94,0.542],"e":[11.34,1.464],"c":[11.34,1.045296],"b":"hyperspace-hole","p353":[1.61,1.61]},"721":{"z":721,"n":[6.72,0.332],"e":[6,0.899],"c":[6,0.689533],"b":"steam-eruption","w":"snow","p353":[0.95,0.95]},"38601":{"z":386,"n":[17.61,0.866],"e":[10.2,1.974],"c":[8.16,2.009532],"b":"psycho-boost","p353":[2.39,2.4856]},"38602":{"z":386,"n":[4.96,1.048],"e":[3.54,2.033],"c":[3.54,1.604037],"b":"psycho-boost","p353":[2.4,2.04]},"38603":{"z":386,"n":[6.16,1.152],"e":[6.78,1.345],"c":[6.102,1.222605],"b":"psycho-boost","p353":[1.51,1.51]},"48701":{"z":48701,"n":[4.06,0.38],"e":[1.86,1.06],"c":[1.488,0.99852],"b":"shadow-force","p353":[1.06,1.113]},"49201":{"z":49201,"n":[9.11,0.826],"e":[[6,2.03],[6,2.07],[6,2],[6,2],[6,1.96]],"c":[4.8,1.85416],"b":"seed-flare","p353":[[2.03,2.07,2,2,1.96],2.058]},"64101":{"z":64101,"n":[7.7,0.59],"e":[[6.12,1.102],[6.12,1.134],[6.12,1.087],[6.12,1.125],[6.12,1.105]],"c":[5.3856,0.885105],"p353":[[1.2,1.18,1.17,1.17,1.15],1.0235]},"64201":{"z":64201,"n":[9.22,0.36],"e":[6.12,0.918],"c":[4.896,0.832626],"p353":[1,1]},"64501":{"z":64501,"n":[10.73,0.269],"e":[[5.94,1.153],[5.94,1.16],[5.94,1.147],[5.94,1.13],[5.94,1.09]],"c":[6.6528,0.63983],"p353":[[1.25,1.16,1.17,1.13,1.09],0.7848]},"64601":{"z":64601,"n":[4.39,0.4],"e":[3.6,0.665],"c":[3.204,0.53466],"w":"snow","p353":[0.72,0.6408]},"64602":{"z":64602,"n":[6.12,0.218],"e":[[3,0.634],[3,0.615],[3,0.625],[3,0.597],[3,0.597]],"c":[2.7,0.493719],"w":"snow","p353":[[0.68,0.66,0.67,0.64,0.64],0.576]},"64801":{"z":64801,"n":[6.69,0.69],"e":[[6,1.288],[6,1.278],[6,1.278],[6,1.259],[5.28,1.382]],"c":[4.3296,1.213396],"ni":1,"p353":[[1.36,1.35,1.35,1.33,1.46],1.46]},"64901":{"z":64901,"n":[17.58,0.213],"e":[6,1],"c":[6,1],"ne":1},"64902":{"z":64902,"n":[16.41,0.46],"e":[6,1],"c":[6,1],"ne":1},"64903":{"z":64903,"n":[16.15,0.46],"e":[6,1],"c":[6,1],"ne":1},"64904":{"z":64904,"n":[16.72,0.43],"e":[6,1],"c":[6,1],"ne":1},"70181":{"z":70181,"n":[7.4,0.82],"mc":1,"w":"gale","p353":0.896},"70801":{"z":70801,"n":[7.2,0.56],"mc":1,"w":"rain","p353":0.6},"71301":{"z":71301,"n":[5.07,0.419],"mc":1,"w":"storm"},"71501":{"z":71501,"n":[3,0.925],"e":[[3,0.913],[3,0.904],[3,0.899],[3,0.89],[3,0.88]],"c":[2.4,0.75504],"b":"psystrike","mg":1,"w":"psyche","wd":{"psychic":1.1,"flying":0.75,"fairy":0.75},"p353":[[0.96,0.95,0.945,0.935,0.925],0.892625]},"71502":{"z":71502,"n":[3.6,0.87],"e":[[3.6,0.885],[3.6,0.87],[3.6,0.861],[3.6,0.846],[3.6,0.832]],"c":[2.88,0.723008],"b":"psystrike","mg":1,"w":"psyche","wd":{"psychic":1.1,"bug":0.75,"ghost":0.75},"p353":[[0.925,0.91,0.9,0.885,0.87],0.8439]},"72001":{"z":72001,"n":[20.17,0.168],"e":[6,1.098],"c":[6,0.79605],"b":"hyperspace-hole","p353":[1.19,1.19]},"73101":{"z":73101,"n":[7.27,2.15],"mc":1,"w":"storm"},"73191":{"z":73191,"n":[12.19,0.43],"mc":1,"w":"rain"},"73341":{"z":73341,"n":[5.2,0.755],"mc":1,"w":"gale","p353":0.82},"73591":{"z":73591,"n":[10.35,0.575],"mc":1,"w":"storm"},"73621":{"z":73621,"n":[10.21,0.635],"mc":1,"w":"snow"},"73801":{"z":73801,"n":[3.9,0.89],"e":[3.9,0.838],"c":[3.12,0.723194],"b":"mist-ball","w":"breeze","mg":1,"wd":{"ice":0.75,"bug":0.75},"p353":[0.89,0.8633]},"73811":{"z":73811,"n":[4.2,0.875],"e":[4.2,0.85],"c":[3.36,0.7055],"b":"luster-purge","w":"breeze","mg":1,"wd":{"ice":0.75,"bug":0.75},"p353":[0.875,0.8575]},"73821":{"z":73821,"n":[3.9,0.64],"e":[3.9,0.609],"c":[3.12,0.52374],"b":"origin-pulse","w":"storm","mg":1,"wd":{"water":1.1,"fire":0.9,"grass":0.75},"p353":[0.64,0.6144]},"73831":{"z":73831,"n":[3.6,0.55],"e":[3.6,0.526],"c":[2.88,0.446048],"b":"precipice-blades","w":"sun","mg":1,"wd":{"fire":1.1,"water":0.5},"p353":[0.55,0.528]},"73841":{"z":73841,"n":[3.6,0.615],"e":[3.6,0.594],"c":[2.88,0.496584],"b":"dragon-ascent","w":"gale","mg":1,"wd":{"flying":1.1,"ice":0.5,"rock":0.75},"p353":[0.615,0.5904]},"74481":{"z":74481,"n":[10,0.4],"mc":1,"sh":1,"p353":0.42},"74601":{"z":74601,"n":[14.68,0.5],"mc":1,"w":"blizzard"},"77191":{"z":77191,"n":[4.5,1.225],"e":[4.5,1.177],"c":[3.6,1.005158],"b":"diamond-storm","mg":1,"w":"sand","wd":{"steel":0.5},"p353":[1.225,1.176]}};
const ENG_SZ=[["will-o-wisp",1,75,"fire"],["toxic",2,75,"poison"],["sleep-powder",3,75,"grass"],["spore",3,75,"grass"],["hypnosis",3,60,"psychic"],["sing",3,55,"normal"],["lovely-kiss",3,75,"normal"],["stun-spore",5,75,"grass"],["thunder-wave",5,75,"electric"],["glare",5,75,"normal"],["poison-powder",2,75,"poison"],["poison-gas",2,75,"poison"],["confuse-ray",6,75,"ghost"],["supersonic",6,55,"normal"],["sweet-kiss",6,75,"fairy"],["dark-void",3,60,"dark"]];
const ENG_SD={"ember":[1,10],"fire-punch":[1,10],"flamethrower":[1,10],"fire-blast":[1,10],"flame-wheel":[1,10],"sacred-fire":[1,50],"fire-fang":[1,10],"lava-plume":[1,30],"heat-wave":[1,10],"flare-blitz":[1,10],"blaze-kick":[1,10],"inferno":[1,75],"thunder-fang":[5,10],"discharge":[5,30],"nuzzle":[5,75],"bounce":[5,30],"dragon-breath":[5,30],"scald":[1,30],"steam-eruption":[1,30],"searing-shot":[1,30],"scorching-sands":[1,30],"ice-burn":[1,30],"blue-flare":[1,20],"sandsear-storm":[1,20],"freeze-shock":[5,30],"bolt-strike":[5,20],"force-palm":[5,30],"wildbolt-storm":[5,20],"relic-song":[3,10],"chatter":[6,30],"rock-climb":[6,20],"signal-beam":[6,10],"axe-kick":[6,30],"poison-jab":[2,30],"poison-fang":[2,30],"cross-poison":[2,10],"gunk-shot":[2,30],"sludge-wave":[2,10],"poison-tail":[2,10],"ice-fang":[4,10],"freeze-dry":[4,10],"dynamic-punch":[6,75],"hurricane":[6,30],"water-pulse":[6,20],"thunder-shock":[5,10],"thunder-punch":[5,10],"thunderbolt":[5,10],"thunder":[5,30],"spark":[5,30],"zap-cannon":[5,75],"body-slam":[5,30],"lick":[5,30],"poison-sting":[2,30],"sludge":[2,30],"sludge-bomb":[2,30],"smog":[2,30],"twineedle":[2,20],"ice-beam":[4,10],"ice-punch":[4,10],"blizzard":[4,10],"powder-snow":[4,10],"confusion":[6,10],"psybeam":[6,10],"dizzy-punch":[6,20],"tri-attack":[7,20]};
const ENG_SM={"1":[30,10,34,2],"2":[30,10,35,2],"3":[30,10,35,2],"12":[5,13,18,10,22,7,27,2],"23":[14,9,38,1],"24":[15,9,43,1],"25":[5,8,14,14],"26":[10,8,23,14],"29":[43,1],"30":[50,1],"31":[79,1],"32":[40,1],"33":[50,1],"34":[69,1],"35":[10,5,15,14],"36":[9,5,14,14],"37":[29,12,38,0],"38":[29,12,37,0],"39":[6,5,15,14],"40":[5,5,23,14],"41":[5,13,28,1,53,12],"42":[6,13,28,1,55,12],"43":[16,10,30,7,34,2,44,1],"44":[17,10,31,7,35,2,44,1],"45":[17,10,30,7,39,2,48,1],"46":[5,2,9,10,14,7,45,3],"47":[6,2,10,10,14,7,46,3],"48":[11,13,19,10,47,7,60,2],"49":[10,13,19,10,42,7,55,2],"60":[5,4],"61":[6,4],"62":[6,4],"69":[15,2,42,10,46,7],"70":[15,2,42,10,46,7],"71":[15,2,42,10,47,7],"72":[24,13],"73":[23,13],"81":[11,13,15,8],"82":[10,13,15,8],"88":[5,11,33,1],"89":[6,11,34,1],"90":[33,13],"91":[24,13],"92":[10,12,15,4,19,11,28,0,41,1],"93":[9,12,14,4,19,11,32,0,45,1],"94":[10,12,14,4,19,11,32,0,46,1],"96":[5,4,19,11],"97":[5,4,19,11],"102":[9,4,34,7,38,10,47,2],"103":[9,4,35,7,39,10,43,2],"108":[14,13],"109":[6,11,38,1],"110":[6,11,42,1],"113":[14,14,28,5],"114":[11,7,29,10,46,2],"118":[6,13],"119":[6,13],"120":[15,12],"121":[14,12],"124":[33,5,55,14,60,6],"125":[35,8],"126":[30,12],"131":[5,5,33,12],"135":[33,8],"137":[28,8],"142":[24,13],"145":[5,8],"147":[11,8],"148":[10,8],"149":[10,8],"150":[9,12],"152":[11,10],"153":[11,10],"154":[10,10],"163":[59,4],"164":[50,4],"165":[6,13],"166":[6,13],"169":[5,13,28,1,59,12],"170":[6,13,14,8,24,12],"171":[6,13,15,8,24,12],"172":[8,14,28,8],"173":[5,5,9,14],"174":[6,5,10,14],"175":[6,14],"176":[6,14],"177":[20,12],"178":[20,12],"179":[6,8,38,12],"180":[11,8,37,12],"181":[11,8,42,12],"182":[17,10,30,7,35,2,43,1],"186":[5,4],"187":[15,10,19,7,23,2],"188":[19,10,24,7,28,2],"189":[19,10,24,7,29,2],"193":[31,13,59,4],"194":[47,1],"195":[46,1],"197":[24,12],"200":[15,12],"206":[19,9],"211":[55,1],"213":[101,1],"226":[24,13,28,12],"233":[28,8],"234":[12,4,25,12],"238":[32,5,46,14],"239":[35,8],"240":[35,12],"242":[15,14,29,5],"258":[27,13],"259":[37,13],"260":[42,13],"267":[33,7],"269":[24,10,42,1],"278":[10,13],"279":[10,13],"280":[11,4],"281":[11,4],"282":[10,4],"284":[55,7,73,13],"285":[11,7,29,10,42,1,51,3],"286":[10,7,41,10,59,1,69,3],"292":[25,12],"293":[39,13],"294":[39,13],"295":[42,13],"299":[15,8],"300":[8,5],"301":[8,5],"302":[10,12],"309":[5,8],"310":[5,8],"311":[9,8],"312":[10,8],"313":[8,12],"315":[5,7,40,1],"316":[8,11,25,1],"317":[10,11,25,1],"325":[22,12],"326":[22,12],"327":[23,4],"329":[36,13],"330":[35,13],"333":[37,5],"334":[37,5],"336":[25,9],"337":[24,4],"338":[15,4],"345":[14,12],"346":[15,12],"353":[16,0],"354":[16,0],"355":[13,12,26,0],"356":[13,12,26,0],"370":[46,14],"402":[24,5],"403":[34,8],"404":[42,8],"405":[48,8],"406":[6,7],"407":[6,7,40,1],"414":[37,10],"416":[19,12,64,1],"417":[30,14,43,8],"429":[14,12],"431":[13,4],"432":[13,4],"434":[5,11,41,1],"435":[6,11,42,1],"436":[11,12,24,4],"437":[10,12,28,4],"440":[8,14],"441":[13,5],"442":[10,12,58,4],"451":[39,1],"452":[43,1],"453":[69,1],"454":[74,1],"458":[10,13,19,12],"462":[9,13,14,8],"463":[14,13],"465":[10,7,32,10,59,2],"466":[35,8],"467":[26,12],"468":[6,14],"469":[32,13,54,4],"474":[28,8],"475":[11,4],"476":[20,8],"477":[12,12,26,0],"478":[52,12,62,0],"479":[10,12,33,8],"486":[23,12],"489":[29,13],"490":[29,13],"491":[28,15],"492":[82,14],"504":[25,4],"505":[25,4,29,12],"517":[10,4],"518":[10,4],"522":[16,8],"523":[15,8],"535":[15,13],"536":[15,13],"537":[14,13],"543":[47,1],"544":[48,1],"545":[52,1],"546":[10,7,28,10],"547":[9,7,32,10],"548":[6,7,20,2],"549":[11,7,18,2],"561":[10,4],"562":[16,0],"563":[17,0],"568":[6,11,38,1],"569":[5,11,47,1],"572":[12,5],"573":[12,5],"574":[30,4],"575":[31,4],"576":[30,4],"590":[9,7,45,1,55,3],"591":[10,7,46,1,55,3],"595":[19,8],"596":[19,8],"602":[14,8],"603":[15,8],"604":[14,8],"607":[15,12,32,0],"608":[14,12,32,0],"609":[14,12,37,0],"615":[11,12],"617":[52,1],"648":[14,5],"653":[48,0],"654":[53,0],"655":[62,0],"664":[6,7],"665":[6,7],"666":[6,7,33,13],"682":[6,14],"683":[5,14],"686":[11,4],"687":[11,4],"690":[37,1],"691":[56,1],"694":[51,8],"695":[51,8],"698":[30,8],"699":[30,8],"702":[38,8],"708":[14,12,32,0],"709":[14,12,32,0],"710":[11,12],"711":[10,12],"714":[19,13],"715":[19,13],"718":[56,9],"17201":[8,14,29,8],"47901":[10,12,33,8],"47902":[10,12,33,8],"47903":[10,12,33,8],"47904":[11,12,33,8],"47905":[10,12,33,8],"49201":[82,14],"64801":[14,5],"66601":[6,7,33,13],"66602":[6,7,34,13],"66603":[6,7,33,13],"66604":[6,7,33,13],"66605":[6,7,33,13],"66606":[6,7,33,13],"66607":[6,7,34,13],"66608":[6,7,33,13],"66609":[6,7,33,13],"66610":[6,7,32,13],"66611":[6,7,33,13],"66612":[6,7,34,13],"66613":[6,7,33,13],"66614":[6,7,33,13],"66615":[6,7,33,13],"66616":[6,7,34,13],"66617":[6,7,34,13],"66618":[6,7,33,13],"66619":[6,7,33,13],"70031":[30,10,35,2],"70941":[9,12,14,4,19,11,32,0,45,1],"71001":[10,12],"71002":[9,12],"71003":[10,12],"71101":[9,12],"71102":[10,12],"71103":[10,12],"71421":[24,13],"71501":[11,12],"71502":[10,12],"71811":[10,8,42,12],"72601":[41,13],"72821":[11,4],"73021":[10,12],"73101":[5,8],"73341":[37,5],"73541":[16,0],"74751":[11,4],"90025":[4,8],"90125":[9,8],"90225":[4,8]};
const ENG_MH={"double-kick":2,"bonemerang":2,"twineedle":2,"double-hit":2,"dual-chop":2,"gear-grind":2,"twin-beam":2,"double-iron-bash":2,"dragon-darts":2,"dual-wingbeat":2,"surging-strikes":3,"triple-dive":3,"triple-kick":[10,20,30],"triple-axel":[20,40,60],"fury-attack":"2-5","fury-swipes":"2-5","pin-missile":"2-5","bullet-seed":"2-5","icicle-spear":"2-5","rock-blast":"2-5","arm-thrust":"2-5","bone-rush":"2-5","double-slap":"2-5","comet-punch":"2-5","spike-cannon":"2-5","barrage":"2-5","tail-slap":"2-5","water-shuriken":"2-5","scale-shot":"2-5"};
const ENG_RADJ={"1":0.88,"19":0.9,"23":0.83,"24":0.86,"29":0.79,"30":0.84,"31":0.77,"32":0.79,"33":0.79,"34":0.79,"39":0.88,"40":0.89,"43":0.73,"44":0.82,"45":0.89,"56":0.83,"57":0.9,"66":0.74,"67":0.73,"68":0.88,"73":0.84,"80":0.89,"83":0.87,"84":0.87,"86":0.81,"88":0.66,"89":0.85,"96":0.74,"97":0.77,"103":0.86,"107":0.84,"108":0.78,"115":0.76,"118":0.92,"122":0.88,"128":0.83,"130":0.94,"133":0.83,"143":0.84,"147":0.88,"161":0.71,"162":0.87,"185":0.68,"199":0.89,"206":0.8,"209":0.83,"210":0.85,"211":0.86,"216":0.84,"217":0.71,"218":0.83,"220":0.86,"221":0.84,"224":0.85,"230":0.74,"236":0.88,"241":0.78,"261":0.76,"262":0.89,"287":0.76,"288":0.9,"289":0.76,"294":0.92,"295":0.89,"296":0.79,"297":0.87,"300":0.84,"302":0.81,"327":0.92,"328":0.74,"335":0.89,"338":0.83,"348":0.92,"355":0.84,"356":0.79,"363":0.89,"371":0.91,"372":0.95,"374":0.91,"375":0.93,"393":0.82,"394":0.86,"395":0.88,"398":0.84,"399":0.84,"438":0.86,"442":0.93,"452":0.88,"463":0.88,"473":0.89,"477":0.83,"499":0.9,"506":0.88,"507":0.94,"517":0.86,"518":0.91,"554":0.79,"559":0.81,"562":0.78,"563":0.86,"590":0.93,"607":0.73,"608":0.84,"609":0.89,"610":0.89,"618":0.92,"621":0.69,"622":0.79,"626":0.78,"628":0.85,"674":0.95,"690":0.65,"691":0.93,"692":0.92,"696":0.78,"697":0.84,"708":0.81,"709":0.81};
const ENG_RPL={"water":"rain","electric":"storm","fire":"sun","grass":"sun","ice":"snow","ground":"sand","rock":"sand","steel":"sand"};
const ENG_WX={rain:{water:1.1,fire:0.9},storm:{water:1.1,electric:1.1,fire:0.9},sun:{fire:1.1,water:0.9},fog:{ghost:1.1},blizzard:{ice:1.1,fire:0.9},gale:{flying:1.1},psyche:{psychic:1.1}};
const ENG_EL_HURT=[60,44,48,52,56,60],ENG_EL_RES=[1,0.92,0.84,0.76,0.68,0.6];
const ENG_FADE_SL=[2,1],ENG_FADE_PA=[3,2,1],ENG_MH_ODDS=[0.35,0.35,0.15,0.15];
const ENG_ST_IMM=[null,['fire'],['poison','steel'],[],['ice'],['electric'],[]];
// Use the direct-status immunities for the additional effects of attacks too.
function statusMask455(types){
  let mask=0;
  for(let code=1;code<ENG_ST_IMM.length;code++)
    for(const type of ENG_ST_IMM[code])if(types.includes(type)){mask|=1<<code;break}
  return mask;
}
// Compact learnsets omit status moves. These two public forms have no
// moves before Thunder Wave at Lv4. Game.mainMove uses Struggle until then.
function firstLearn504(id){return id===90025||id===90225?4:1}
function fallback504(id,lv,learn){
  return lv<firstLearn504(id)||learn.some(([l,m])=>l<=lv&&!m[5]&&m[3]>0);
}
const ENG_NOTHING=['nothing','normal','status',0,100,0,''];
const ENG_STRUGGLE=['struggle','normal','phys',50,100-20*(50-40)/110,0,'挣扎'];
const ENG_MAX_N=2000;
// Each screening summary includes all pruning checkpoints. Reuse only
// completed simulations with the same ordered squad and battle context.
const screening=new WeakMap();
const screenSizes212=[800,320,256,240,192,160,128,96,64,32,24];
const burstSpecs212=new WeakMap();
function burstRow212(ally,cfg,mv,weight,phys){
  let cache=burstSpecs212.get(ally);
  if(!cache){cache=new Map();burstSpecs212.set(ally,cache)}
  let row=cache.get(mv);if(row)return row;
  const specs=[],score=[];
  for(let mask=0;mask<4;mask++){
    const weakAtk=!!(mask&2),weakDef=!!(mask&1);
    const spec=engMoveSpec(mv,cfg.bStats,cfg.bTy,cfg.bLv,ally.aStats,ally.aTy,ally.lv,cfg.wx??cfg.weather,cfg.night,cfg.raidTypes,weakAtk,weakDef);
    const atk=(phys?cfg.bStats.atk:cfg.bStats.spa)*(weakAtk?0.75:1);
    const def=(phys?ally.aStats.def:ally.aStats.spd)*(weakDef?0.75:1);
    score.push(((2*cfg.bLv/5+2)*mv[3]*atk/Math.max(1,def)/50+2)*weight*spec.eff);
    specs.push(spec);
  }
  row={specs,score};cache.set(mv,row);return row;
}
const cutMemo=new Set(),raidPrefix440=new Map();

// 0.6.40: species -> [normal, Elite I–V factors, Chroma factors on Elite V].
// A single Elite row is shared by every tier. Keep the original precision:
// rounding a multiplier before the final HP floor can change a battle.
const LZT640={"144":[[11.336,0.272],[[2.322,0.952],[1.906,1.243],[1.763,1.499],[1.613,1.738],[1.452,2.024]],[0.843,0.899]],"145":[[6.156,0.352],[[1.719,0.867],[1.523,1.051],[1.354,1.263],[1.086,1.61],[0.998,1.832]],[0.894,0.801]],"146":[[10.343,0.293],[[2.565,0.654],[2.303,0.789],[1.889,1.09],[1.873,1.114],[1.579,1.346]],[0.813,0.887]],"150":[[4.607,0.349],[[1.061,1.206],[0.981,1.416],[0.922,1.566],[0.811,1.844],[0.718,2.141]],[0.792,0.935]],"151":[[4.593,0.509],[[1.119,1.643],[0.934,2.187],[0.885,2.619],[0.795,3.253],[0.716,3.727]],[0.842,0.858]],"243":[[10,0.6],[[1.609,1.767],[1.546,1.902],[1.403,2.313],[1.311,2.566],[1.141,3.039]],[0.832,0.862]],"244":[[10,0.6],[[1.471,1.234],[1.323,1.525],[1.153,1.919],[1.044,2.252],[0.971,2.525]],[0.839,0.846]],"245":[[10,0.6],[[1.003,1.334],[0.872,1.722],[0.777,2.133],[0.587,3.025],[0.614,2.92]],[0.836,0.817]],"249":[[4.569,0.463],[[0.93,1.315],[0.829,1.561],[0.808,1.762],[0.654,2.223],[0.579,2.601]],[0.816,0.861]],"250":[[13.467,0.305],[[3.004,0.898],[2.481,1.205],[2.269,1.536],[2.03,1.742],[1.804,2.035]],[0.83,0.866]],"251":[[6.576,0.533],[[1.581,1.33],[1.413,1.559],[1.292,1.888],[1.155,2.263],[1.03,2.628]],[0.815,0.931]],"377":[[6.637,0.6],[[1.329,1.419],[1.139,1.888],[1.041,2.315],[0.963,2.585],[0.861,2.902]],[0.787,0.914]],"378":[[8.008,0.517],[[1.734,1.075],[1.412,1.776],[1.278,2.138],[1.148,2.392],[1.046,2.651]],[0.806,0.892]],"379":[[4.915,0.771],[[1.124,2.251],[1.06,2.563],[0.963,3.038],[0.834,3.639],[0.783,3.919]],[0.801,0.901]],"380":[[10,0.6],[[1.416,1.078],[1.299,1.276],[1.015,1.808],[0.927,2.063],[0.839,2.407]],[0.909,0.776]],"381":[[10,0.6],[[1.255,1.217],[1.134,1.422],[1.026,1.77],[0.927,2.068],[0.838,2.385]],[0.78,1]],"382":[[5.289,0.397],[[1.294,0.799],[1.199,0.914],[1.084,1.117],[1.02,1.254],[0.905,1.441]],[0.811,0.853]],"383":[[6.703,0.4],[[1.601,0.744],[1.494,0.861],[1.325,1.079],[1.189,1.215],[1.03,1.464]],[0.866,0.834]],"384":[[8.828,0.277],[[1.963,0.749],[1.821,0.881],[1.63,1.087],[1.54,1.174],[1.28,1.474]],[0.82,0.879]],"385":[[5.999,0.54],[[1.473,1.386],[1.303,1.733],[1.136,2.261],[1.048,2.554],[0.871,3.116]],[0.889,0.781]],"386":[[14.206,0.556],[[3.209,1.151],[2.886,1.442],[2.574,1.867],[2.297,2.319],[2.07,2.786]],[0.822,0.916]],"480":[[4.325,1.04],[[1.037,3.14],[0.926,3.863],[0.802,5.11],[0.75,5.83],[0.673,6.658]],[0.795,0.911]],"481":[[5,2.2],[[1.154,2.935],[1.035,3.523],[0.927,4.212],[0.844,4.753],[0.745,5.579]],[0.843,0.86]],"482":[[9.154,0.512],[[1.634,2.013],[1.57,2.346],[1.417,2.919],[1.294,3.489],[1.157,4.019]],[0.826,0.859]],"483":[[4.989,0.244],[[1.191,0.515],[0.969,0.686],[0.933,0.835],[0.844,0.933],[0.766,1.054]],[0.802,0.883]],"484":[[4.439,0.218],[[1.057,0.665],[0.881,0.829],[0.783,1.014],[0.72,1.135],[0.64,1.314]],[0.777,0.959]],"485":[[8.452,0.405],[[1.775,1.206],[1.714,1.39],[1.527,1.733],[1.465,1.821],[1.264,2.217]],[0.801,0.964]],"486":[[6.579,0.271],[[1.112,0.617],[0.999,0.773],[0.901,0.984],[0.839,1.166],[0.767,1.397]],[0.82,0.871]],"487":[[4.08,0.374],[[0.907,0.712],[0.783,0.898],[0.753,1.074],[0.628,1.313],[0.59,1.432]],[0.822,0.864]],"488":[[3.261,0.908],[[0.833,2.352],[0.747,2.843],[0.611,3.714],[0.548,4.156],[0.483,4.841]],[0.848,0.838]],"491":[[7.865,0.848],[[1.873,1.845],[1.649,2.226],[1.475,2.705],[1.223,3.359],[1.116,3.693]],[0.792,0.88]],"492":[[5.921,1.583],[[1.487,3.198],[1.317,3.967],[1.19,4.818],[1.046,5.721],[1.016,6.167]],[0.784,0.898]],"493":[[3.9,0.48],[[0.81,1.223]],[0.79,0.889]],"494":[[5.981,0.53],[[1.244,1.008],[1.102,1.275],[0.983,1.686],[0.963,1.645],[0.846,1.917]],[0.779,0.914]],"638":[[10.071,0.366],[[2.086,1.104],[1.984,1.462],[1.833,1.756],[1.483,2.207],[1.417,2.414]],[0.756,0.969]],"639":[[8.814,0.409],[[1.736,1.006],[1.54,1.187],[1.369,1.496],[1.224,1.691],[1.064,2.016]],[0.835,0.851]],"640":[[14.803,0.698],[[3.235,1.632],[2.866,1.952],[2.619,2.349],[2.323,2.786],[2.053,3.286]],[0.801,0.905]],"641":[[10,0.6],[[2.044,0.977],[1.831,1.17],[1.805,1.31],[1.501,1.615],[1.42,1.754]],[0.799,0.855]],"642":[[10,0.6],[[1.894,0.918],[1.802,1.103],[1.623,1.347],[1.424,1.579],[1.3,1.804]],[0.799,0.921]],"643":[[6.188,0.229],[[1.164,0.68],[1.036,0.818],[0.936,0.999],[0.837,1.087],[0.726,1.325]],[0.912,0.761]],"644":[[4.543,0.369],[[1.07,0.734],[0.952,0.9],[0.88,1.097],[0.744,1.406],[0.658,1.703]],[0.772,0.97]],"645":[[16.905,0.205],[[3.311,0.613],[2.958,0.734],[2.579,0.892],[2.465,0.962],[2.097,1.165]],[0.782,0.966]],"646":[[5.181,0.432],[[0.933,1.13],[0.865,1.243],[0.78,1.519],[0.664,1.889],[0.596,2.157]],[0.84,0.893]],"647":[[7.125,0.643],[[1.448,1.494],[1.304,1.84],[1.175,2.087],[1.085,2.372],[0.913,2.923]],[0.794,0.935]],"648":[[6.22,0.4],[[1.13,1.268],[1.064,1.44],[0.942,1.759],[0.854,1.97],[0.771,2.309]],[0.868,0.844]],"649":[[17.382,0.436],[[4.199,0.925],[3.285,1.281],[3.451,1.344],[2.691,1.756],[2.721,1.779]],[0.807,0.87]],"716":[[4.867,0.577],[[1.12,1.021],[0.991,1.28],[0.864,1.595],[0.786,1.747],[0.741,1.924]],[0.8,0.88]],"717":[[5.542,0.443],[[1.206,0.795],[1.084,0.965],[0.947,1.262],[0.857,1.41],[0.801,1.533]],[0.835,0.84]],"718":[[10.159,0.531],[[2.304,0.858],[2.019,1.321],[1.931,1.45],[1.546,1.9],[1.507,2.007]],[0.766,1.002]],"719":[[9.138,0.853],[[2.077,1.372],[1.85,1.639],[1.68,2.018],[1.579,2.25],[1.383,2.631]],[0.813,0.922]],"720":[[17.439,0.619],[[4.021,1.149],[3.367,1.457],[3.03,1.776],[2.732,2.032],[2.399,2.376]],[0.825,0.871]],"721":[[5.476,0.509],[[1.106,1.252],[0.993,1.531],[0.843,1.957],[0.819,2.105],[0.747,2.319]],[0.807,0.87]],"38601":[[38.958,0.37],[[7.803,0.829],[6.681,1.031],[6.277,1.228],[5.742,1.448],[4.619,1.957]],[0.864,0.883]],"38602":[[4.731,1.091],[[1.098,2.506],[0.977,2.935],[0.884,3.65],[0.801,4.189],[0.709,4.851]],[0.784,0.949]],"38603":[[8.961,0.748],[[1.909,1.938],[1.705,2.333],[1.529,2.813],[1.37,3.094],[1.218,3.636]],[0.793,0.941]],"48701":[[4.633,0.319],[[1.056,0.584],[0.921,0.74],[0.883,0.88],[0.739,1.13],[0.664,1.279]],[0.893,0.789]],"49201":[[10.261,0.738],[[2.193,1.689],[1.956,2.087],[1.863,2.356],[1.554,3.049],[1.364,3.608]],[0.812,0.928]],"49301":[null,[[0.847,1.638]],[0.769,0.933]],"49302":[null,[[0.79,1.781]],[0.796,0.896]],"49303":[null,[[1.021,2.203]],[0.787,0.926]],"49304":[null,[[0.748,1.369]],[0.78,0.93]],"49305":[null,[[1.062,1.207]],[0.756,0.937]],"49306":[null,[[0.806,2.465]],[0.782,0.9]],"49307":[null,[[0.784,1.308]],[0.789,0.887]],"49308":[null,[[0.825,1.752]],[0.802,0.875]],"49309":[null,[[0.771,1.12]],[0.759,0.943]],"49310":[null,[[0.808,1.197]],[0.784,0.899]],"49311":[null,[[0.935,1.934]],[0.786,0.934]],"49312":[null,[[0.889,1.322]],[0.78,0.971]],"49313":[null,[[0.711,1.25]],[0.783,0.94]],"49314":[null,[[0.665,1.528]],[0.765,0.972]],"49315":[null,[[0.805,1.528]],[0.788,0.886]],"49316":[null,[[0.997,1.794]],[0.777,0.905]],"49317":[null,[[0.688,1.691]],[0.792,0.908]],"64101":[[8.255,0.543],[[1.908,1.009],[1.686,1.23],[1.566,1.45],[1.37,1.692],[1.194,1.979]],[0.869,0.814]],"64201":[[9.704,0.339],[[2.162,0.66],[1.816,0.827],[1.609,1.004],[1.434,1.191],[1.263,1.433]],[0.777,0.962]],"64501":[[16.535,0.175],[[4.003,0.4],[3.268,0.527],[2.92,0.638],[2.66,0.729],[2.36,0.893]],[0.795,0.949]],"64601":[[4.915,0.357],[[0.925,0.966],[0.814,1.178],[0.76,1.387],[0.657,1.694],[0.599,1.878]],[0.812,0.873]],"64602":[[6.979,0.19],[[1.477,0.374],[1.09,0.556],[0.953,0.723],[0.861,0.875],[0.874,0.868]],[0.799,0.942]],"64801":[[6.625,0.705],[[1.534,1.378],[1.373,1.648],[1.226,2.063],[1.076,2.491],[0.973,2.889]],[0.816,0.91]],"64901":[[17.388,0.247]],"64902":[[20.978,0.369]],"64903":[[20.95,0.361]],"64904":[[21.541,0.374]],"70181":[[5.9,0.731]],"70801":[[5.53,0.761]],"71301":[[4.41,0.421]],"71501":[[3,0.925],[[1.011,0.864],[0.907,1.041],[0.819,1.269],[0.728,1.464],[0.641,1.704]],[0.785,0.927]],"71502":[[3.6,0.87],[[1.961,0.553],[1.746,0.663],[1.552,0.791],[1.38,0.886],[1.235,0.999]],[0.782,0.916]],"72001":[[12.911,0.264],[[2.581,0.74],[2.43,0.85],[2.212,1.032],[1.979,1.182],[1.839,1.317]],[0.799,0.895]],"73101":[[6.72,2.215]],"73191":[[11.9,0.448]],"73341":[[4.62,0.878]],"73591":[[7.09,0.901]],"73621":[[6.56,0.992]],"73801":[[3.9,0.89],[[1.086,0.728],[0.959,0.91],[0.862,1.101],[0.754,1.279],[0.671,1.498]],[0.779,0.928]],"73811":[[4.2,0.875],[[1.522,0.533],[1.356,0.657],[1.222,0.869],[1.081,1.025],[0.974,1.188]],[0.786,0.937]],"73821":[[3.9,0.64],[[1.449,0.486],[1.304,0.572],[1.152,0.706],[1.026,0.811],[0.914,0.924]],[0.793,0.91]],"73831":[[3.6,0.55],[[1.563,0.393],[1.38,0.474],[1.233,0.584],[1.089,0.675],[0.966,0.779]],[0.789,0.895]],"73841":[[3.6,0.615],[[1.295,0.554],[1.163,0.648],[1.05,0.778],[0.937,0.916],[0.84,1.072]],[0.78,0.918]],"74481":[[8.12,0.447]],"74601":[[9.29,0.802]],"77191":[[4.5,1.225],[[1.967,0.777],[1.761,0.934],[1.582,1.1],[1.412,1.264],[1.272,1.427]],[0.786,0.892]]};
// 0.6.41 changed only power. Each row gives the Chroma factor and
// the new tier powers from five down. Unlisted tiers keep the same data.
const elitePower641={
  144:[0.778,1.92],145:[0.742,1.67,1.598],146:[0.821,1.291],150:[0.861,1.63,1.506,1.328],
  151:[0.805,2.561,2.544,2.341],243:[0.798,2.811,2.555],244:[0.753,2.275],245:[0.772,2.749],
  249:[0.808,2.474],250:[0.809,1.854,1.712],251:[0.815,2.458],377:[0.859,2.6,2.524],
  378:[0.829,2.338,2.298],379:[0.824,3.465,3.433],380:[0.734,2.018,1.97],381:[0.86,2.026,1.936],
  382:[0.826,1.334],383:[0.769,1.136,0.984,0.966],384:[0.819,1.253,1.09,0.993],385:[0.773,2.53,2.152,2.098],
  386:[0.789,2.596,2.216],480:[0.874,4.756,4.55,4.574],481:[0.795,4.402,4.106,3.871],482:[0.838,3.18,3.1,2.876],
  483:[0.811,0.766,0.744,0.701],484:[0.864,1.075,1.017,0.972],485:[0.836,1.827,1.665,1.621],486:[0.796,1.164,1.157],
  487:[0.808,1.304,1.283],488:[0.796,4.595,4.082],491:[0.846,3.486,3.318],492:[0.842,4.861,4.634,4.111],
  494:[0.834,1.761],638:[0.865,2.059,2.101],639:[0.794,1.853],640:[0.831,2.682,2.686],
  641:[0.835,1.674],642:[0.825,1.553,1.496],643:[0.699,1.107,1.084],644:[0.871,1.509,1.392],
  645:[0.88,1.077,0.952],646:[0.792,2.093],647:[0.841,2.758],648:[0.759,2.114,1.94],
  649:[0.809,1.678],716:[0.849,1.804],717:[0.799,1.462],718:[0.891,1.784,1.856],
  719:[0.83,2.492],720:[0.823,2.217],721:[0.824,2.236],38601:[0.765,1.593,1.418],
  38602:[1.244,4.142,4.059],38603:[1.14,3.311,3.081],48701:[0.757,1.208],49201:[0.816,2.816,2.61],
  64101:[0.77,1.868,1.673],64201:[0.877,1.265,1.182],64501:[0.859,0.784],64601:[0.813,1.724,1.666],
  64602:[0.825,0.813,0.857],64801:[0.82,2.449,2.363],71501:[0.846,1.612],71502:[0.858,0.859,0.822,0.77],
  72001:[0.887,1.181,1.135],73801:[0.866,1.38],73811:[0.855,1.121],73821:[0.837,0.859,0.797],
  73831:[0.859,0.721],73841:[0.851,1.003],77191:[0.834,1.364]
};
let client640=false,client641=false,world736=null,worldSig736='';
C.is640=()=>client640;
const worldTypes736=['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];
const worldForm736=state=>{
  if(state?.types?.length)return 493;
  const i=worldTypes736.indexOf(state?.type);
  return i>0?49300+i:493;
};
const isArceus736=i=>i===493||i>=49301&&i<=49317;
const worldReady736=(snap,w=snap?.world736)=>!!(w?.second&&(w.caught||snap.god736?.normal===18||
  w.caught==null&&snap.dexCaught?.some(id=>+id===493)));
const validTypes736=types=>Array.isArray(types)&&types.length===3&&types.every(t=>worldTypes736.includes(t));
C.worldIssue736=(bid,tier,team,w=world736)=>{
  if(+bid!==493)return '';
  if(team?.some(m=>isArceus736(+(m.i??m.id))))return '阿尔宙斯的所有形态都不能挑战自己';
  if(!tier)return '';
  if(!validTypes736(w?.live)&&!(w?.types?validTypes736(w.types):worldTypes736.includes(w?.type)))
    return '第二面护盾的属性尚未全部揭晓，暂不估算精英胜率';
  return '';
};
// A shield attack uses only the higher offensive stat and one shared roll.
// Keep the native picker's stable tie order. Type bonuses do not stretch time.
C.worldShield736=(snap,table,sp=D.species?.sp,tc=D.bloc?.tc,opt={})=>{
  const modern=!!snap?.client640,preview=modern&&opt.preview===true,w=modern&&!preview?snap.world736:null;
  const st=G.PCPCombatCore569?.wbStats735?.(table,modern)??table;
  const capture=!!opt.capture&&!modern;
  const boost=w?.boost>0?w.boost:1;
  const issue=!modern||preview?'':!w?.n||w.stale?'请先打开世界首领页同步本期进度':
    w.two&&!w.ready?'先完成本期普通捕获战':w.stage!=='shield'&&!w.two?'当前没有可攻击的护盾':
    !w.left?'今日护盾次数已用完':w.two&&(!w.type||!tc)?'等待第二面护盾属性':'';
  const used=new Set(capture||preview?[]:(w?.used||snap.wbUsed||[]).map(String));
  const power=m=>{
    const pair=st[m.i]||st[sp[m.i]?.b];
    if(!pair)return 0;
    const mult=(m.s?1.1:1)*1.15**Math.min(5,Math.max(0,m.r|0));
    return Math.floor((Math.floor(2*Math.max(pair[0],pair[1])*(m.l||1)/100)+5)*mult);
  };
  const row=m=>{
    const o=power(m),types=sp[m.i]?.t||[];
    const mul=w?.two&&types.some(t=>tc?.[t.toLowerCase()]?.[w.type]>1)?1.5:1;
    const score=capture?o*(types.includes('Fighting')?2:1)*(types.includes('Ghost')?.6:1):o*mul;
    return {m,o,mul,score};
  };
  const plan=(team,roll=.5)=>{
    const sum=team.reduce((a,x)=>a+x.o,0),dur=sum?Math.min(80,Math.max(20,60*Math.sqrt(sum/1300))):0;
    const spread=1+.1*(2*roll-1);
    const dmg=team.reduce((v,x)=>v+Math.round(x.o*dur*spread*boost*x.mul),0);
    return {team,sum,dur,dmg};
  };
  const runs=[],limit=issue?0:Math.min(opt.limit??3,w?.left??3);
  if(limit){
    const pool=[];
    for(const m of opt.mons||snap.mons||[]){
      const uid=String(m.u);
      if(m.w&&m.w!=='box'&&m.w!=='candy'||m.link89||isArceus736(+m.i)||dailyGuest505(m)||
          uid.startsWith('c:')||used.has(uid)||opt.locked?.has(uid))continue;
      const x=row(m);if(x.o)pool.push(x);
    }
    pool.sort((a,b)=>b.score-a.score);
    for(let i=0;i<limit;i++){
      const team=[];
      for(const x of pool){
        const uid=String(x.m.u);
        if(used.has(uid)||!C.canAdd(team,x.m,C.BOSSRULE.plain))continue;
        team.push(x);used.add(uid);
        if(team.length===6)break;
      }
      if(!team.length)break;
      runs.push(plan(team));
    }
  }
  return {runs,issue,boost,power,estimate:(team,roll)=>plan(team.map(row),roll)};
};
C.battleStamp736=(s,id)=>{
  if(!s?.client640)return '';
  const g=s.god736,w=+id===493&&s.world736;
  return g||w?JSON.stringify([g?.bonus||0,g?.away||0,g?.normal||0,
    w?[w.n,w.second,w.type,w.types,w.hpx,w.live,w.phase,w.caught,w.stage,w.stale]:null]):'';
};
function worldProgress736(snap){
  const w=snap.world736,e=snap.elite?.[worldForm736(w)];
  if(!worldReady736(snap)||C.worldIssue736(493,1,null,w))return 'normal';
  if(e?.cx?.caught&&(!w.n||e.cx.ed===w.n))return 'done';
  const best=w.types?.length&&w.n&&e?.ed!==w.n?0:+(e?.r?.t??e?.t)||0;
  return best>=5?'capture':String(best+1);
}
// A personal preview needs the current edition's combat data, not an
// available shield attempt. Ordinary capture never uses the rotating trio.
C.arcRaid873=(snap,now=Date.now())=>{
  const w=snap?.world736;
  let issue='';
  if(!snap?.client640)issue='请先同步新版游戏，再试算阿尔宙斯。';
  else if(w?.first&&w.n&&G.PCP.worldCalendar866(w,null,now)?.n===w.n&&
    (w.stage==='over'||w.stage==='gone'||w.stage==='capture'&&w.captureEnd<=now)){
    const at=G.PCR?.nextParis?.(5,18,0,now);
    issue='第 '+w.n+' 期已结束。'+(at?'第 '+(w.n+1)+' 期'+G.PCR.bjWhen(at,now)+'（北京时间）开始。':'等待新一期开放。');
  }
  else if(w?.stale||w?.stage==='over'||w?.stage==='gone'||w?.stage==='calm'||
    w?.stage==='capture'&&w.captureEnd<=now||w?.first&&!G.PCP.worldCalendar866(w,null,now)?.valid)
    issue='本期团战属性待同步，暂不沿用上期胜率';
  else if(snap.client641&&!validTypes736(w?.live)&&!validTypes736(w?.types)){
    const shown=w?.types?.filter(t=>worldTypes736.includes(t))||[];
    issue=w?.stage==='shield'?'第一面护盾尚未击破。第二面护盾会逐步揭晓三种属性。':
      (shown.length?'已揭晓 '+shown.length+'/3 · '+shown.map(t=>G.PCP.TYPE_ZH[t]).join('、')+'。':'')+
      '本期三种属性尚未全部揭晓，暂不估算精英和异色胜率';
  }
  else issue=C.worldIssue736(493,1,null,w||null);
  return {issue,stage:issue?'normal':worldProgress736(snap)};
};
// The first catch stays open while the second shield is being attacked.
// Only an eligible player can proceed to the current edition's elite ladder.
C.worldBattle736=(snap,now=Date.now())=>{
  const w=snap?.world736,stage=worldProgress736(snap);
  const issue=!w?.n||w.stale||w.first&&!G.PCP.worldCalendar866(w,null,now)?.valid?'请先打开世界首领页同步本期进度':
    w.stage!=='capture'||w.captureEnd<=now?'捕获战当前未开放':
    stage==='done'?'本期异色捕获已完成':
    (w.caught||w.ready&&(w.two||w.second))&&!w.second?'等待第二面护盾击破':
    w.second&&w.ready?C.worldIssue736(493,1,null,w):'';
  const elite=stage!=='normal';
  return {issue,stage,elite,tier:elite?+stage||5:0,chroma:stage==='capture'};
};
const wbHp736=[1.6,1.41,1.25,1.11,1,1],wbPower736=[.505,.618,.767,.883,1,1],wbPower641=[.505,.618,.767,.877,.96,.885];
function elitePair736(data,tier,chroma,power){
  const row=data[1][tier-1]||data[1][0];
  const p=power?.[6-tier]??row[1];
  return chroma?[2.7*row[0]*data[2][0],p*(power?.[0]??data[2][1])]:[2.7*row[0],p];
}
C.worldPair736=(tier,chroma,types,hpx,foe=493)=>{
  if(!tier)return LZT640[493][0];
  if(!Number.isInteger(tier)||tier<1||tier>5)return null;
  const index=chroma?5:tier-1;
  let pair;
  if(Array.isArray(types)&&types.length>1&&types.every(t=>worldTypes736.includes(t))){
    const p=Array.isArray(hpx)&&hpx.length>=2?hpx:[1.28,1.64,1.18,1.27];
    pair=[p[chroma?0:1],p[chroma?2:3]??1];
  }else{
    const data=foe>=49301&&foe<=49317?LZT640[foe]:null;
    pair=elitePair736(data||LZT640[493],tier,chroma);
  }
  return [pair[0]*wbHp736[index],pair[1]*(client641?wbPower641:wbPower736)[index]];
};
// Build the new profiles only once. Non-numeric rules and all combat logic
// stay shared with the older clients, including the four Genesect drives.
const profiles736=[];
function profile736(v,modern=client640){
  if(!modern||!v)return v;
  const key=+client641;
  let profiles=profiles736[key];
  if(!profiles){
    profiles=profiles736[key]=new WeakMap();
    for(const [id,old] of Object.entries(LZT)){
      const data=LZT640[id],p={...old,n:data[0]};
      if(data[1]&&!old.wb){
        const power=client641?elitePower641[id]:null;
        p.e=[1,2,3,4,5].map(t=>elitePair736(data,t,false,power));
        p.c=elitePair736(data,5,true,power);
      }
      if(+id===716)p.b='geomancy';
      // Only the first drive has its own capture multiplier on this build.
      if(client641&&+id===64901)p.c=elitePair736(LZT640[649],5,true,[.429,elitePower641[649][1]]);
      profiles.set(old,p);
    }
  }
  return profiles.get(v)||v;
}
let panelTiers=null,ZMODE=null,ZMODE_SIG='0',legacyBoss677=false;
// A game tab can still be on 0.6.353 while the new client rolls out.
// Only the coefficients that changed are stored alongside the current ones.
const basePower677=v=>legacyBoss677&&v.mc&&typeof v.p353==='number'?v.p353:profile736(v).n[1];
let engMvMap=null,engMvSrc=null;
const engAllyCache=new Map(),engWinMemo=new Map(),engUnitCache=new Map(),engLearnCache=new Map(),bossCfgCache=new Map(),engCounterCache=new Map(),bossOptionsCache571=new Map(),bossSubCkpt571=new Map(),bossBurstMovesCache571=new Map();
const TASTE_SIG_WM=typeof WeakMap!=='undefined'?new WeakMap():null;
function tasteSig(ta){if(!ta||typeof ta!=='object')return '';if(TASTE_SIG_WM){let s=TASTE_SIG_WM.get(ta);if(s===undefined){s=(ta.h||'')+':'+JSON.stringify(ta.up||'');TASTE_SIG_WM.set(ta,s)}return s}return (ta.h||'')+':'+JSON.stringify(ta.up||'')}
let tempoMemo647=new WeakMap();
function resetBossCaches(){tempoMemo647=new WeakMap();raidFrame440=null;raidPrefix440.clear();recentPairs.clear();engMvMap=null;engMvSrc=null;engAllyCache.clear();engWinMemo.clear();cutMemo.clear();engUnitCache.clear();engLearnCache.clear();bossCfgCache.clear();engCounterCache.clear();bossOptionsCache571.clear();bossSubCkpt571.clear();bossBurstMovesCache571.clear();bossSimMemo.clear()}
function mvByKey(k){if(!D.moves||!D.moves.mv)return null;if(engMvSrc!==D.moves){engMvSrc=D.moves;engMvMap=Object.create(null);for(let i=0;i<D.moves.mv.length;i++)engMvMap[D.moves.mv[i][0]]=D.moves.mv[i]}return engMvMap[k]||null}
// Drive modules have no elite ladder, but inherit Genesect's chroma multipliers.
const NO_DAILY_BOSS93=new Set([137,233,556,707,412,415,420,421,442,446]);
C.dailyBoss93=(id,requested)=>Number.isInteger(id)&&id>=1&&id<=721&&!LZT[id]&&!C.isLegend(id)&&
  !NO_DAILY_BOSS93.has(id)&&(!!requested||D.boss?.kind?.[id]!=='bloc');
C.skillGuest93=(m,i,daily)=>!!(m?.npc||m?.borrowed||m?.lent||m?.bot||
  /^(?:f:|f-|rl-|npc\d*:)/.test(String(m?.u??''))||daily&&i>=2);
C.isDrive93=bid=>bid>=64901&&bid<=64904&&Number.isInteger(bid);
function driveChroma(v){return v.ne&&C.isDrive93(+v.z)}
// The game checks both the zone's dex record and current ownership. Compute
// all four bits in a single pass so a changed roster invalidates panel tiers.
C.driveMask496=snap=>{
  if(Number.isInteger(snap?.driveOwned496))return snap.driveOwned496&15;
  if(!Array.isArray(snap?.mons)||!snap.mons.length||snap.lockOnly)return 0;
  let registered=0,owned=0;
  for(const list of [snap.dexCaught,snap.dexLost])for(const id of list||[]){
    if(C.isDrive93(+id))registered|=1<<(+id-64901);
  }
  if(!registered)return 0;
  for(const m of snap.mons){
    if(!C.isDrive93(+m?.i)||C.skillGuest93(m,0,false))continue;
    owned|=registered&(1<<(+m.i-64901));
    if(owned===registered)break;
  }
  return owned;
};
// A temporary subset of available fighters must not hide a zone owner
// currently working underground or in the nursery. This never touches saves.
C.availableBoss496=(snap,mons,bid)=>C.isDrive93(+bid)?
  {...snap,mons,driveOwned496:C.driveMask496(snap)}:{...snap,mons};
C.driveStage496=(bid,snap,mask=C.driveMask496(snap))=>{
  if(!(mask&(1<<(+bid-64901))))return 'normal';
  if(snap.elite?.[bid]?.cx?.caught)return 'done';
  return snap.elite?.[649]?.cx?.caught?'capture':'locked';
};
const eliteForm736=v=>driveChroma(v)&&!(client641&&+v.z===64901)?LZT[649]:v;
function lztElitePair(v,tier,chroma){
  if(client640&&v.wb)return C.worldPair736(tier,chroma,validTypes736(world736?.live)?world736.live:world736?.types,world736?.hpx,worldForm736(world736));
  v=profile736(chroma?eliteForm736(v):v);
  const pair=chroma?v.c||v.n:!v.e?v.n:Array.isArray(v.e[0])?v.e[tier-1]:v.e;
  if(!legacyBoss677||!Array.isArray(v.p353))return pair;
  const [elite,final]=v.p353;
  return [pair[0],chroma?final:Array.isArray(elite)?elite[tier-1]:elite];
}
// The historical boss matrix has no world-boss column. Keep the live
// Arceus mode in its own map slot without inventing a static candidate row.
function zoneIndex736(id){
  const bi=C.bossIdx(+id);
  return bi<0&&client640&&+id===493?(D.boss?.bosses?.length||0):bi;
}
// A mode override replaces a row, never mutates it. Reuse the base rows
// and their indices while the worker serves the same data and client.
let baseModes736;
function zoneMode(){
  if(ZMODE)return ZMODE;
  const version=client641?641:client640?640:legacyBoss677?353:354;
  if(baseModes736?.index!==bossIndex||baseModes736.version!==version){
    const initial=new Map(),tiers=[];
    for(const [id,v] of Object.entries(LZT)){
      const bi=zoneIndex736(id);
      if(bi<0)continue;
      initial.set(bi,battleMode496(v,v.mg?1:0,false));
      if(!v.mc)tiers.push([+id,v,bi]);
    }
    baseModes736={index:bossIndex,version,initial,tiers};
  }
  return ZMODE=new Map(baseModes736.initial);
}
// Offline replays are enabled only for the verified current client.
C.awayKnobs736=(zone,foe,chroma,modern)=>{
  const v=LZT[foe];
  if(!v||+v.z!==+zone||v.mg||v.wb||v.mc||v.ne&&!driveChroma(v)||v.rm&&!chroma)return null;
  const p=profile736(chroma?eliteForm736(v):v,!!modern);
  return (chroma?p.c:p.n)||null;
};
C.awayChroma685=(zone,foe)=>C.awayKnobs736(zone,foe,true,client640);
C.bossZone=bid=>LZT[bid]?.z||+bid;
// Resolve only the copy attached to this saved zone or the active road.
C.bossPresetKey646=id=>'zone:'+(LZT[id]?.mc?9000000+Number(id):C.bossZone(id));
const zoneSaved507=(s,id)=>s.eventTeams?.[C.bossPresetKey646(id)];
// A linked region is a separate box. The encounter chooses the side, even if
// the player is visiting the opposite side. Chapter Megas use the raid's region.
C.bossRegion670=id=>{
  const zone=LZT[+id];
  if(zone?.mg)return 'kalos';
  if(zone?.mc)return D.live?.raids?.find(r=>+r.mega===+id)?.reg||null;
  const base=D.species?.sp?.[id]?.b||+id;
  for(const [key,r] of Object.entries(D.species?.regions||{}))if(base>=r.lo&&base<=r.hi)return key;
  return null;
};
C.isZoneBoss671=id=>!!LZT[+id];
const bossBoxes670=new WeakMap();
C.bossRoster670=(s,id)=>{
  const mons=s.mons||[],to=s.league89?.link||s.towerInput?.to;
  const region=to&&C.bossRegion670(id);
  // A linked box cannot be used until the encounter table has loaded.
  if(to&&!region)return {byUid:new Map(),pool:[],ideal:[],pending:true};
  const side=!!(to&&region===to);
  // Only these few away IDs can change outside the immutable list of mons.
  const slots=s.under?.slots;
  const away=slots?.length?slots.flatMap(slot=>slot?.mons||[]).map(String):null;
  const key=away?JSON.stringify(away):'';
  let view=bossBoxes670.get(mons);
  if(!view||view.key!==key){
    view={key};
    bossBoxes670.set(mons,view);
  }
  if(view[side])return view[side];
  const blocked=new Set(away),byUid=new Map(),returning=new Set(),pool=[],ideal=[];
  for(const m of mons){
    if(m?.u==null||!!m.link89!==side||ugIsBorrowed(m))continue;
    const uid=String(m.u);
    // PCP.slim marks the original in S.mons as 'candy'. Only its c: copy
    // is in the factory. This exception is specific to zone encounters.
    if(uid.startsWith('c:')||byUid.has(uid))continue;
    if(m.godAway736||blocked.has(uid)||m.w&&m.w!=='box'&&m.w!=='candy'){
      if(m.godAway736||blocked.has(uid)||m.w==='pension'||/^under\d+$/.test(m.w)){ideal.push(m.godAway736?{...m,godAway736:false}:m);returning.add(uid)}
      continue;
    }
    byUid.set(uid,m);pool.push(m);ideal.push(m);
  }
  return view[side]={byUid,returning,pool,ideal:ideal.length===pool.length?pool:ideal};
};
// The same visible box can have a different set of legal members when the
// destination changes. Ignore the view tab, money, XP and battle counters.
C.bossSideStamp671=(s,id)=>{
  const to=s?.league89?.link||s?.towerInput?.to;
  if(!to||!C.isZoneBoss671(id))return '';
  const view=C.bossRoster670(s,id);
  if(view.pending)return 'pending';
  return to+'|'+(view.stamp??=G.PCP.inputHash(JSON.stringify([...view.byUid.keys()])));
};
C.bossMembers671=(s,id,uids)=>{
  const live=C.isZoneBoss671(id)&&C.bossRoster670(s,id).byUid;
  return (uids||[]).map(u=>live?live.get(String(u)):s.mons.find(m=>String(m.u)===String(u)));
};
// Keep the active-team sample count and failures identical in the MV3
// background and the Firefox Worker. Duel cache keys can include two teams,
// so uniqueness belongs here, not in bossMembers671.
C.throwSteps845=r=>{
  const t=C.bossTrial674(r);
  if(!t?.wins||r.cut||r.invalid||r.partial||!(t.meanWinSteps>0)||!Number.isFinite(t.meanWinSteps))return null;
  if(t.wins===t.n)return t.meanWinSteps;
  return Number.isSafeInteger(t.lossSteps)&&t.lossSteps>0?t.meanWinSteps+t.lossSteps/t.wins:null;
};
C.bossEval671=(snap,bid,uids,mode)=>{
  if(!Array.isArray(uids)||!uids.length||uids.length>6||new Set(uids.map(String)).size!==uids.length)return {err:'队伍信息不全'};
  const team=C.bossMembers671(snap,bid,uids);
  if(team.some(m=>!m))return {err:'队伍信息不全'};
  C.setTiers(snap);
  // The live HUD sends tier 0 even for a chapter Mega. Its single
  // encounter is fixed, and setBattleMode only accepts scalable zones.
  if(mode&&(LZT[+bid]?.mc?+mode.elite!==0||!!mode.chroma:!C.setBattleMode(+bid,+mode.elite,!!mode.chroma)))return {err:'invalid-battle-mode'};
  const sh=C.shinyCtx(snap);
  const r=LZT[+bid]?.mg&&team.length===6?C.raidReplay91(+bid,team,sh):C.bossWin(+bid,team,sh,800,mode?.clock845?{lossSteps667:true}:undefined);
  return r&&!r.invalid?{win:r.win,dealt:r.dealt,n:team.length,...(mode?.clock845?{steps845:C.throwSteps845(r)}:{})}:{err:'队伍或战斗参数无效'};
};
C.bossOwnIds647=(s,id)=>{
  const ids=s&&C.raidIds417(s,+id);
  if(!Array.isArray(ids)||ids.length!==6||ids.some(u=>u==null||String(u).startsWith('f:')))return null;
  return ids;
};
C.bossOwnStamp647=(s,id)=>{
  const ids=C.bossOwnIds647(s,id);
  return ids?G.PCP.inputHash(JSON.stringify(ids.map(String).sort())):'';
};
function zoneGuest507(s,uid,foe){
  const p=G.PCP,fl=s.zoneCopies507;
  if(!fl||s.linkSide)return null;
  const onRoad=+s.cur?.foe===+foe&&Array.isArray(s.zoneRoad)&&s.zoneRoad.includes(uid);
  if(!onRoad&&fl.day!==p.ugDate())return null;
  const saved=zoneSaved507(s,foe);
  if(!onRoad&&!saved?.includes(uid)&&!(+s.cur?.foe===+foe&&C.raidIds417(s,foe)?.includes(uid)&&
     s.eventTeams?.['zone:'+s.cur.zone]?.length))return null;
  const key=p.inputHash(uid),m=fl.copies?.[key],sp=D.species?.sp?.[m?.i];
  if(!m||m.road555&&!onRoad||!sp||sp.L||!Number.isInteger(m.i)||!Number.isInteger(m.l)||m.l<1||m.l>100||
     !Number.isInteger(m.r)||m.r<0||m.r>5||![0,1].includes(m.s)||
     s.under?.slots?.some(slot=>slot?.mons?.includes(uid)))return null;
  const end=(sp.b||m.i),last=end<=151?13:end<=251?29:end<=386?47:end<=493?64:end<=649?82:end<=721?100:0;
  if(!last||!(s.story?.unlocked>last||s.story?.badges?.includes(champions[last])||
      last===100&&s.story?.paid?.includes('100:Dianthéa')))return null;
  const {road555:_,...clean}=m;
  return {...clean,u:'lend440-'+key,borrowed:true,x:0};
}
C.zoneStamp507=(s,id)=>{
  const uid=C.raidIds417(s,id)?.find(u=>String(u).startsWith('f:'));
  return uid?JSON.stringify([G.PCP.ugOwner(s),G.PCP.ugDate(),zoneGuest507(s,uid,id)]):'';
};
// Actual road wins over the saved preset. For an elite/legendary Mega,
// apply species/forme conflicts first, then the one-legend rule in slot order.
C.zoneTeam164=(snap,ids,foe=snap.cur?.foe,elite=snap.cur?.elite)=>{
  const order=ids||C.raidIds417(snap,foe);
  if(!Array.isArray(order)||!order.length)return [];
  const limited=!!(+elite||LZT[+foe]?.mg),team=[];
  const hasGuest=order.some(u=>String(u).startsWith('f:'));
  if(hasGuest&&(order.length>6||order.filter(u=>String(u).startsWith('f:')).length>1))return [];
  const own=C.isZoneBoss671(foe)&&C.bossRoster670(snap,foe).byUid;
  for(const u of order.slice(0,6)){
    const guest=String(u).startsWith('f:');
    const m=guest?zoneGuest507(snap,u,foe):own?own.get(String(u)):snap.mons?.find(m=>String(m.u)===String(u));
    if(!m||!own&&m.w&&m.w!=='box')continue;
    if(!limited&&!hasGuest||C.canAdd(team,m,limited?{elite:1,maxMega:1}:C.BOSSRULE.plain))team.push(m);
  }
  let legends=0;
  const ready=team.filter(m=>!limited||!C.isLegend(m.i)||++legends<=1);
  // A stale or missing loan is not evidence of a five-member lineup.
  return hasGuest&&ready.length!==order.length?[]:ready;
};
C.bossStage=(tag,snap)=>{
  const match=/^(?:boss(?:Alt|Ups)?\||theo\|boss\||lv\|boss:)(\d+)/.exec(tag);
  if(!match)return null;
  const bid=+match[1],zone=LZT[bid];
  if(!snap)return null;
  if(zone&&driveChroma(zone))return bid+':'+C.driveStage496(bid,snap);
  if(zone?.wb&&snap.client640)return bid+':'+worldProgress736(snap);
  if(!zone||zone.mc||zone.ne||zone.wb)return null;
  const caught=zone.mg||snap?.dexCaught?.some(id=>+id===+zone.z||+id===bid);
  if(!caught||(!zone.mg&&!tag.endsWith('|e')&&!tag.startsWith('lv|')))return bid+':normal';
  const record=snap?.elite?.[zone.z],best=+(record?.r?.t??record?.t)||0;
  if(zone.mg&&!record?.mcCaught&&!best&&!record?.cx?.caught)return bid+':initial';
  return bid+':'+(best<5?best+1:record?.cx?.caught?'done':'capture');
};
// Capture records only affect this party through the actual regional bonus.
// Stage, availability and the selected preset are checked separately per boss.
C.bossMember739=(m,sh)=>[m.u,m.i,m.l,m.r,!!m.s,m.s?sh?.bonus?.(m):0,G.PCP.battleTaste403(m.taste),
  m.b||null,m._o,!!m.link89,!!m.borrowed,!!m.lent,m.sb,m.statMult,m.god736,!!m.godAway736];
C.bossFaces739=sh=>sh?.god736?.faces?.map(m=>C.bossMember739(m,sh));
const keys91=new WeakMap();
C.roster91=snap=>{
  if(!snap)return '';
  if(!keys91.has(snap)){
    const sh=D.species?.regions&&C.shinyCtx(snap);
    const rows=(snap.mons||[]).map(m=>C.bossMember739(m,sh));
    const key=G.PCP.inputHash(JSON.stringify([rows,sh?C.bossFaces739(sh):snap.dexShiny,snap.god736?.bonus,snap.god736?.away]));
    if(!sh)return key;
    keys91.set(snap,key);
  }
  return keys91.get(snap);
};
C.BOSS_MODEL=14;
C.bossModel677=snap=>snap?.client640?(snap.client641?16:15):snap?.legacyBoss677?13:C.BOSS_MODEL;
C.bossUsesClockNight559=(bid,elite)=>!!(LZT[+bid]?.rm&&!elite);
C.bossMatches=(tag,snap,result)=>{
  const stage=C.bossStage(tag,snap);
  if(stage!==null&&result?.bossStage!==stage)return false;
  const training=String(tag).startsWith('lv|boss:');
  const theoretical=String(tag).startsWith('theo|boss|');
  const id=training?+tag.slice(8):+String(tag).split('|')[theoretical?2:1];
  if((training||/^boss(?:Alt|Ups|Cur)?\|/.test(tag))&&(result?.side671||'')!==C.bossSideStamp671(snap,id))return false;
  if(LZT[id]?.mg&&result?.team?.length&&/^boss(?:Alt|Ups)?\|/.test(tag)&&result.raidStamp440!==C.raidStamp440(snap,id))return false;
  if(!LZT[id]?.mg&&result?.team?.length===6&&/^boss(?:Alt)?\|/.test(tag)&&
     result.ownStamp647!=null&&result.ownStamp647!==C.bossOwnStamp647(snap,id))return false;
  if(!training&&!theoretical&&!/^boss(?:Alt|Ups|Cur)?\|/.test(tag))return true;
  if(result?.bossModel!==C.bossModel677(snap)||(result.battleStamp736||'')!==C.battleStamp736(snap,id))return false;
  if('bossOwner739' in result&&result.bossOwner739!==G.PCP.ugOwner(snap))return false;
  if(theoretical)return true;
  const usesClock=result.bossClock739??!!(LZT[id]?.rm&&(stage?.endsWith(':normal')||stage===null));
  return (usesClock?result.bossNight===!!snap?.bossNight:typeof result?.bossNight==='boolean')&&
    result.bossWeather===(snap?.bossWeather?.[id]||null);
};
// Only the panel can reuse a fully restored snapshot. Combat callers always
// force a reset, even when a temporary mode has the same tier and colour.
C.ensureTiers=snap=>{
  if(!snap)return C.setTiers(null);
  const drives=snap.elite?.[649]?.cx?.caught?C.driveMask496(snap):0;
  const w=snap.world736;
  const key=JSON.stringify([snap.seed,snap.dexCaught,snap.elite,drives,C.bossModel677(snap),snap.client640===true,
    w&&[w.n,!!w.second,w.types,w.hpx,w.type,w.live,w.caught,snap.god736?.normal]]);
  if(panelTiers?.snap===snap&&panelTiers.key===key)return;
  C.setTiers(snap,drives);
  panelTiers={snap,key};
};
C.setTiers=(snap,drives,source=snap)=>{
  const modern=source?.client640===true,legacy=!modern&&!!source?.legacyBoss677;
  world736=modern?source?.world736:null;
  const sig736=world736?JSON.stringify([world736.types,world736.hpx,world736.type,world736.live]):'';
  const v41=modern&&source.client641===true;
  if(legacy!==legacyBoss677||modern!==client640||v41!==client641||sig736!==worldSig736){
    legacyBoss677=legacy;client640=modern;client641=v41;worldSig736=sig736;
    bossCfgCache.clear();engUnitCache.clear();
  }
  if(typeof syncMoves736==='function')syncMoves736();
  panelTiers=null;ZMODE=null;const zm=zoneMode();
  if(!snap){const prev=ZMODE_SIG;ZMODE_SIG='0';if(prev!=='0'){bossCfgCache.clear();if(engUnitCache.size>32768)engUnitCache.clear()}return}
  const E=snap.elite||{};const caught=new Set((snap.dexCaught||[]).map(Number));
  if(drives==null)drives=E[649]?.cx?.caught?C.driveMask496(snap):0;
  for(const [id,v,bi] of baseModes736.tiers){
    if(v.wb){
      if(world736){
        const stage=worldProgress736(source);
        if(stage!=='normal')zm.set(bi,battleMode496(v,+stage||5,!+stage));
      }
      continue;
    }
    if(v.ne){
      if(drives&&driveChroma(v)&&C.driveStage496(+id,snap,drives)==='capture')zm.set(bi,battleMode496(v,5,true));
      continue;
    }
    if(!v.mg&&!caught.has(+v.z)&&!caught.has(+id))continue;
    const e=E[v.z]||{};
    const best=+(e.r?.t??e.t)||0;
    zm.set(bi,battleMode496(v,Math.min(5,best+1),best>=5))}
  const newSig=C.tierKey();
  if(newSig!==ZMODE_SIG){ZMODE_SIG=newSig;bossCfgCache.clear();if(engUnitCache.size>32768)engUnitCache.clear()}};
C.tierKey=()=>JSON.stringify([...zoneMode()].filter(x=>!x[1].aura).map(x=>[x[0],x[1].tier,x[1].chroma]));
// Override the next-challenge mode for an already running legendary-zone
// battle. Call setTiers(snapshot) before this; a later setTiers restores the
// snapshot's future-challenge modes. Unknown/non-zone bosses are untouched.
C.setBattleMode=(bid,tier,chroma)=>{const v=LZT[+bid],bi=zoneIndex736(bid);
  if(!v||v.mc||bi<0||!Number.isInteger(+tier)||+tier<0||+tier>5)return false;
  if(v.ne&&(chroma?+tier!==5||!driveChroma(v):+tier!==0))return false;
  panelTiers=null;
  tier=+tier;chroma=!!chroma&&tier>0;
  zoneMode().set(bi,{...battleMode496(v,tier,chroma),active:true});
  const sig=C.tierKey();if(sig!==ZMODE_SIG){ZMODE_SIG=sig;bossCfgCache.clear()}
  return true};
function battleMode496(v,tier,chroma){
  v=profile736(v);
  const k=tier?lztElitePair(v,tier,chroma):v.n;
  return {hs:k[0]/v.n[0],ps:k[1]/v.n[1],hp:k[0],pwr:tier?k[1]:basePower677(v),aura:tier?0:1,tier,chroma,bRank:chroma?5:tier,bShiny:chroma||!!(!tier&&v.sh)};
}
C.tierScaleOf=bid=>{const x=zoneMode().get(zoneIndex736(bid));return x?[x.hs,x.ps,x.aura,x.tier||0,x.chroma?1:0]:null};
C.zoneInfo=bid=>{const x=zoneMode().get(zoneIndex736(bid));return x?{...x}:null};
function entryWeight458(m){
  if(!m||m.s)return 1;
  const o=m._o||{},lv=Math.min(o.level??m.l??1,100),rk=Math.min(5,Math.max(0,Math.floor(+(o.rank??m.r)||0)));
  return Math.max(1,lv/100*Math.pow(1.15,rk));
}
C.auraOf=(team,daily=false)=>{
  if(!team?.length)return 1;
  let sum=0;
  for(let i=0;i<team.length;i++){
    const m=team[i];
    sum+=daily&&(i>=2||dailyGuest505(m))?1:entryWeight458(m);
  }
  return sum/team.length;
};
C.CHROMA_SHINY=1.1;

function canEngSim(bid){return !!(D.bloc&&D.bloc.sp&&D.bloc.tc&&D.moves&&D.moves.mv&&D.moves.learn&&D.bloc.sp[bid])}
C.canBossModel=bid=>C.bossIdx(+bid)>=0||canEngSim(+bid);
function rawEff(t,tys){
  const m=effMat569,K=G.PCPCombatCore569;
  if(m&&K)return K.rawEffMatrix(m,t,tys);
  const r=D.bloc.tc[t];if(!r)return 1;let e=1;for(let i=0;i<tys.length;i++){const v=r[tys[i]];if(v!==undefined)e*=v}return e;
}
function clampEff(t,tys){const e=rawEff(t,tys);return e>4?4:e<0?0:e}
function wxMult(w,night,t,raidTypes){let m=1;const d=w&&typeof w==='object'?w:(w&&ENG_WX[w]);if(d&&d[t])m*=d[t];if(raidTypes&&w&&raidTypes.includes(t))m*=1.2;if(night&&(t==='ghost'||t==='dark'))m*=1.1;return m}
// VX581: tasteMultOf / engStatsOf 直接复用 ugTasteMultOf / ugEngStatsOf（o.cm 仅在地下路线传入，无副作用）
const tasteMultOf=ugTasteMultOf;
let engStatsOf=ugEngStatsOf;
function engLearnOf(id,lv,ban){
  let all=engLearnCache.get(id);
  if(!all){const row=D.moves.learn[id]||[];const mvs=D.moves.mv;all=[];for(let j=0;j<row.length;j+=2)all.push([row[j],mvs[row[j+1]]]);engLearnCache.set(id,all)}
  if(!ban||!ban.length)return all;const bs=new Set(ban);const f=all.filter(([,mv])=>!bs.has(mv[0]));
  return f.some(([l,mv])=>l<=lv&&mv[3]>0)?f:all}
function accCutoffU32_571(acc){
  if(acc>=100)return 4294967295;
  if(acc<=0)return acc<0?-1:0;
  let lim=Math.floor(acc*42949672.96);
  if(lim>4294967295)lim=4294967295;
  while(lim<4294967295&&((lim+1)*2.3283064365386963e-10)*100<=acc)lim++;
  while(lim>=0&&(lim*2.3283064365386963e-10)*100>acc)lim--;
  return lim;
}
function engMoveSpec(mv,aSt,aTy,aLv,dSt,dTy,dLv,w,ni,rTy,aDeb,dDeb){
  const key=mv[0],type=mv[1],phys=mv[2]==='phys',pow=mv[3],acc=mv[4],tl=key==='struggle';
  const eff=tl?1:clampEff(type,dTy);
  const atk=(phys?aSt.atk:aSt.spa)*(aDeb?0.75:1),def=Math.max(1,(phys?dSt.def:dSt.spd)*(dDeb?0.75:1));
  const stab=tl?1:(aTy.includes(type)?1.5:1),wm=tl?1:wxMult(w,ni,type,rTy),dLvDiff=aLv-dLv,lg=dLvDiff>=-100&&dLvDiff<=100?ugGaps[100+dLvDiff]:Math.pow(1.06,dLvDiff);
  const mh=tl?null:ENG_MH[key];let mhKind=0,mhN=1,mhArr=null,hPow=pow,mPow=pow;
  if(typeof mh==='number'){mhKind=1;mhN=mh;hPow=pow/mh;mPow=pow}
  else if(mh==='2-5'){mhKind=2;mhN=0;hPow=Math.round(pow/3.1);mPow=2*hPow}
  else if(Array.isArray(mh)){mhKind=3;mhN=mh.length;mhArr=mh;mPow=pow}
  const c=2*aLv/5+2;
  const bOf=p=>pow<=0?0:(c*p*atk/def/50+2)*stab*wm*eff*lg;
  const se=ENG_SD[key];
  const spec={key,type,phys,pow,acc,accU32:accCutoffU32_571(acc),eff,tl,mhKind,mhN,base:mhKind===3?mhArr.map(bOf):bOf(hPow),minBase:bOf(mPow),stCode:se?se[0]:0,stCh:se?se[1]:0,isFire:!tl&&type==='fire'};
  const dyn=client640&&moveRules736.dynamic736(key);
  if(dyn)spec.conditional736={dyn,c,atk,def,mult:stab*wm,lg};
  return spec;
}
function specialBase736(m,src,dst,hp,max,foeHp,foeMax){
  const p=m.conditional736;
  if(!p)return m.base;
  const boost=moveRules736.power736(p.dyn,src,dst,hp,max,foeHp,foeMax,m.pow);
  return (p.c*(m.pow*boost)*p.atk/p.def/50+2)*p.mult*m.eff*p.lg;
}
function bossDomOpt571(k,m,strict){
  if(k.phys!==m.phys||k.dyn||m.dyn)return false;
  if(k.pow>=m.pow&&k.accF>=m.accF&&k.stab>=m.stab&&k.wm>=m.wm&&k.eff>=m.eff){
    if(!strict||k.pow>m.pow||k.accF>m.accF||k.stab>m.stab||k.wm>m.wm||k.eff>m.eff)return true;
  }
  return k.powFE>m.powFE*UG_DOM_EPS&&k.fe>m.fe*UG_DOM_EPS;
}
function bossDomLethal571(k,m){
  if(k.phys!==m.phys||k.dyn||m.dyn)return false;
  if(k.mPow>=m.mPow&&k.stab>=m.stab&&k.wm>=m.wm&&k.eff>=m.eff)return true;
  return k.minM>m.minM*UG_DOM_EPS&&k.mult>m.mult*UG_DOM_EPS;
}
function bossOptions571(attId,lv,ban,aTy,dTy,w,ni,rTy,rankOnly=false){
  const wk=w&&typeof w==='object'?JSON.stringify(w):(w||'');
  const rk=rTy?rTy.join(','):'';
  const bk=ban?.length?lv+'|'+ban.join(',')+'|':'';
  const ck=bk+attId+'|'+aTy.join(',')+'|'+dTy.join(',')+'|'+wk+'|'+(ni?1:0)+'|'+rk;
  let opts=bossOptionsCache571.get(ck);
  // A ranking never asks for a finishing move. Upgrade the same cache
  // entry if the candidate later enters a real simulation.
  if(opts&&(rankOnly||opts.lethal))return opts;
  const raw=[];
  let firstAttack=Infinity,maxLv=0;
  const firstLearn=firstLearn504(attId);
  for(const [level,mv] of engLearnOf(attId,lv,ban)){
    if(mv[5]||mv[3]<=0)continue;
    if(level<firstAttack)firstAttack=level;
    const eff=clampEff(mv[1],dTy);
    if(!eff)continue;
    if(level>maxLv)maxLv=level;
    const key=mv[0],type=mv[1],pow=mv[3],acc=mv[4],accF=acc/100;
    const stab=aTy.includes(type)?1.5:1,wm=wxMult(w,ni,type,rTy);
    const mh=ENG_MH[key],se=ENG_SD[key];
    let mhKind=0,mhN=1,mhArr=null,hPow=pow,mPow=pow;
    if(typeof mh==='number'){mhKind=1;mhN=mh;hPow=pow/mh;mPow=pow}
    else if(mh==='2-5'){mhKind=2;mhN=0;hPow=Math.round(pow/3.1);mPow=2*hPow}
    else if(Array.isArray(mh)){mhKind=3;mhN=mh.length;mhArr=mh;mPow=pow}
    const mult=stab*wm*eff,fe=accF*mult;
    raw.push({level,key,type,phys:mv[2]==='phys',pow,acc,accU32:accCutoffU32_571(acc),accF,stab,wm,eff,mult,fe,powFE:pow*fe,
      dyn:client640?moveRules736.dynamic736(key):0,
      mhKind,mhN,mhArr,hPow,mPow,minM:mPow*mult,stCode:se?se[0]:0,stCh:se?se[1]:0,isFire:type==='fire'});
  }
  const options=[];
  for(let i=0;i<raw.length;i++){
    const m=raw[i];let dom=false;
    for(let j=0;j<options.length;j++){const k=options[j];if(k.level<=m.level&&bossDomOpt571(k,m,false)){dom=true;break}}
    if(!dom)options.push(m);
  }
  const optionsMax=[];
  for(let i=0;i<options.length;i++){
    const m=options[i];let dom=false;
    for(let j=0;j<options.length;j++){if(j===i)continue;if(bossDomOpt571(options[j],m,j>i)){dom=true;break}}
    if(!dom)optionsMax.push(m);
  }
  opts={options,optionsMax,maxLv,firstAttack,firstLearn,dynamic:raw.some(m=>m.dyn)};
  if(!rankOnly)bossFinish778(opts,raw);
  if(bossOptionsCache571.size>=8192&&!bossOptionsCache571.has(ck))bossOptionsCache571.delete(bossOptionsCache571.keys().next().value);
  bossOptionsCache571.set(ck,opts);return opts;
}
function bossFinish778(opts,raw){
  const sortedLethal=raw.slice().sort((a,b)=>(b.acc-a.acc)||(b.pow-a.pow));
  const lethal=[];
  for(let i=0;i<sortedLethal.length;i++){
    const m=sortedLethal[i];let dom=false;
    for(let j=0;j<lethal.length;j++){const k=lethal[j];if(k.level<=m.level&&bossDomLethal571(k,m)){dom=true;break}}
    if(!dom)lethal.push(m);
  }
  const lethalMax=[];
  for(let i=0;i<lethal.length;i++){
    const m=lethal[i];let dom=false;
    for(let j=0;j<lethalMax.length;j++){if(bossDomLethal571(lethalMax[j],m)){dom=true;break}}
    if(!dom)lethalMax.push(m);
  }
  opts.lethal=lethal;opts.lethalMax=lethalMax;
}
function engSpecFromOpt571(opt,c,atk,def,lg,boost=1){
  const stab=opt.stab,wm=opt.wm,eff=opt.eff;
  let base;
  if(opt.mhKind===3){
    const arr=opt.mhArr,out=new Array(arr.length);
    for(let i=0;i<arr.length;i++)out[i]=(c*arr[i]*atk/def/50+2)*stab*wm*eff*lg;
    base=out;
  }else base=(c*(opt.hPow*boost)*atk/def/50+2)*stab*wm*eff*lg;
  const minBase=(c*(opt.mPow*boost)*atk/def/50+2)*stab*wm*eff*lg;
  return {key:opt.key,type:opt.type,phys:opt.phys,pow:opt.pow,acc:opt.acc,accU32:opt.accU32,eff,tl:false,
    mhKind:opt.mhKind,mhN:opt.mhN,base,minBase,stCode:opt.stCode,stCh:opt.stCh,isFire:opt.isFire};
}
function engBestMove(attId,aLv,ban,aSt,aTy,dSt,dTy,dLv,w,ni,rTy,aBn,aPs,dSl,dFz,mean=false,rankOnly=false){
  const opts=bossOptions571(attId,aLv,ban,aTy,dTy,w,ni,rTy,rankOnly);
  const list=aLv>=opts.maxLv?opts.optionsMax:opts.options;
  const c=2*aLv/5+2;
  const atkP=aSt.atk*(aBn?0.75:1),atkS=aSt.spa*(aPs?0.75:1);
  const defP=Math.max(1,dSt.def*(dSl?0.75:1)),defS=Math.max(1,dSt.spd*(dFz?0.75:1));
  let best=null,bv=0;
  for(let i=0;i<list.length;i++){
    const m=list[i];
    if(m.level>aLv)continue;
    const power=!m.dyn?m.pow:mean?m.pow*moveRules736.mean736(m.key):m.dyn===9?20:m.pow;
    const sc=(c*power*(m.phys?atkP:atkS)/(m.phys?defP:defS)/50+2)*m.accF*m.stab*m.wm*m.eff;
    if(sc>bv){bv=sc;best=m}
  }
  if(!best){
    const mv=(aLv<opts.firstLearn||opts.firstAttack<=aLv)?ENG_STRUGGLE:ENG_NOTHING;
    const phys=mv[2]==='phys';
    return engMoveSpec(mv,aSt,aTy,aLv,dSt,dTy,dLv,w,ni,rTy,(phys&&aBn)||(!phys&&aPs),(phys&&dSl)||(!phys&&dFz));
  }
  const diff=aLv-dLv,lg=diff>=-100&&diff<=100?ugGaps[100+diff]:Math.pow(1.06,diff);
  const boost=!best.dyn?1:mean?moveRules736.mean736(best.key):best.dyn===9?20/best.pow:1;
  return engSpecFromOpt571(best,c,best.phys?atkP:atkS,best.phys?defP:defS,lg,boost);
}
function engLethalMoves(attId,aLv,ban,aSt,aTy,dSt,dTy,dLv,w,ni,rTy,scale,index){
  const opts=bossOptions571(attId,aLv,ban,aTy,dTy,w,ni,rTy);
  const list=aLv>=opts.maxLv?opts.lethalMax:opts.lethal;
  const c=2*aLv/5+2,ac=(index/3)|0,dc=index%3;
  const atkP=aSt.atk*(ac===1?0.75:1),atkS=aSt.spa*(ac===2?0.75:1);
  const defP=Math.max(1,dSt.def*(dc===1?0.75:1)),defS=Math.max(1,dSt.spd*(dc===2?0.75:1));
  const diff=aLv-dLv,lg=diff>=-100&&diff<=100?ugGaps[100+diff]:Math.pow(1.06,diff);
  const fr=[];let mx=0;
  for(let i=0;i<list.length;i++){
    const m=list[i];
    if(m.level>aLv)continue;
    const atk=m.phys?atkP:atkS,def=m.phys?defP:defS;
    const minBase=(c*m.mPow*atk/def/50+2)*m.stab*m.wm*m.eff*lg;
    const r0=Math.max(1,Math.floor(minBase*0.85)),md=scale===1?r0:Math.max(1,Math.round(r0*scale));
    if(md>mx){
      mx=md;
      fr.push({minDmg:md,acc:m.acc,pow:m.pow,sp:engSpecFromOpt571(m,c,atk,def,lg)});
    }
  }
  return fr;
}
function engCounterMove(bid,bLv,bSt,bTy,dSt,dTy,dLv,w,ni,rTy,isZone,ctKey,bBn,bPs,aSl,aFz){
  if(ctKey){const cm=mvByKey(ctKey);if(cm&&rawEff(cm[1],dTy)!==0){const ph=cm[2]==='phys';return engMoveSpec(cm,bSt,bTy,bLv,dSt,dTy,dLv,w,ni,rTy,(ph&&bBn)||(!ph&&bPs),(ph&&aSl)||(!ph&&aFz))}}
  if(isZone&&(!ctKey||!client640)){
    const ck=bid+'|'+bLv+'|'+bTy.join(',')+'|'+dTy.join(',');
    let ch=engCounterCache.get(ck);
    if(ch===undefined){
      const learn=engLearnOf(bid,bLv,null),seen=new Set(),stabs=[];
      for(let i=0;i<learn.length;i++){const [lv,mv]=learn[i];if(lv>bLv||mv[5]||mv[3]<=0||rawEff(mv[1],dTy)===0)continue;if(bTy.includes(mv[1])&&!seen.has(mv[0])){seen.add(mv[0]);stabs.push(mv)}}
      if(stabs.length){stabs.sort((a,b)=>a[3]-b[3]);ch=stabs[(stabs.length-1)>>1]}else ch=null;
      if(engCounterCache.size>4096)engCounterCache.clear();
      engCounterCache.set(ck,ch);
    }
    if(ch){const ph=ch[2]==='phys';return engMoveSpec(ch,bSt,bTy,bLv,dSt,dTy,dLv,w,ni,rTy,(ph&&bBn)||(!ph&&bPs),(ph&&aSl)||(!ph&&aFz))}
  }
  const learn=engLearnOf(bid,bLv,null),usable=[];
  for(let i=0;i<learn.length;i++){const [lv,mv]=learn[i];if(lv>bLv||mv[5]||mv[3]<=0||rawEff(mv[1],dTy)===0)continue;usable.push(mv)}
  const bm=engBestMove(bid,bLv,null,bSt,bTy,dSt,dTy,dLv,w,ni,rTy,bBn,bPs,aSl,aFz);
  // Exclude the live best move. Only the first two distinct candidates can
  // be selected, so no per-turn learnset scan or sort is necessary.
  if(client640&&usable.some(m=>moveRules736.dynamic736(m[0]))){
    usable.sort((a,b)=>Number(bTy.includes(a[1]))-Number(bTy.includes(b[1]))||a[3]-b[3]);
    const compiled=mv=>{
      const ph=mv[2]==='phys';
      return engMoveSpec(mv,bSt,bTy,bLv,dSt,dTy,dLv,w,ni,rTy,ph?bBn:bPs,ph?aSl:aFz);
    };
    const first=compiled(usable[0]),alt=usable.find(m=>m[0]!==first.key),second=alt?compiled(alt):first;
    return {...(first.key===bm.key?second:first),counter736:[first,second]};
  }
  const oth=usable.filter(mv=>mv[0]!==bm.key),ns=oth.filter(mv=>!bTy.includes(mv[1])),pl=(ns.length?ns:oth).sort((a,b)=>a[3]-b[3]);
  if(!pl.length)return bm;
  const ch=pl[0];
  const ph=ch[2]==='phys';return engMoveSpec(ch,bSt,bTy,bLv,dSt,dTy,dLv,w,ni,rTy,(ph&&bBn)||(!ph&&bPs),(ph&&aSl)||(!ph&&aFz))}
function engBurstMove(bid,bLv,bSt,bTy,dSt,dTy,dLv,w,ni,rTy,bKey,bBn,bPs,aSl,aFz){
  const bmv=bKey&&mvByKey(bKey);
  if(bmv&&rawEff(bmv[1],dTy)!==0){const ph=bmv[2]==='phys';return engMoveSpec(bmv,bSt,bTy,bLv,dSt,dTy,dLv,w,ni,rTy,(ph&&bBn)||(!ph&&bPs),(ph&&aSl)||(!ph&&aFz))}
  const best=engBestMove(bid,bLv,null,bSt,bTy,dSt,dTy,dLv,w,ni,rTy,bBn,bPs,aSl,aFz);
  if(client640)best.fallback736=true;
  return best;
}
function engStatusMoves(attId,aLv,dTy,ban){const row=ENG_SM[attId];if(!row)return null;const out=[];
  const filtered=ban?.length&&engLearnOf(attId,aLv,ban)!==engLearnOf(attId,aLv,null);
  for(let j=0;j<row.length;j+=2){if(row[j]>aLv)continue;const sz=ENG_SZ[row[j+1]];if((filtered&&ban.includes(sz[0]))||rawEff(sz[3],dTy)===0)continue;
    const imm=ENG_ST_IMM[sz[1]];if(imm&&imm.some(t=>dTy.includes(t)))continue;out.push({code:sz[1],ch:sz[2]})}
  return out.length?out:null}
const dayZones=new Set([483,643,648,716,49201]),EMPTY_SH={bonus:()=>0};
function bossNight(bid,bi,sh){
  const zone=LZT[bid];
  if(!zone)return false;
  if(zone.ni||zone.z===488||zone.z===491)return true;
  if(zone.rm&&!zoneMode().get(bi)?.tier)return !!sh?.night;
  return false}
// Every face keeps the same battle, HP, turn order and status. Only the
// opponent's species, typing and moves are recompiled at a phase boundary.
const wbOrders736=[[0,1,2],[1,2,0],[2,0,1],[0,2,1],[2,1,0],[1,0,2]];
function worldFace736(cfg,type){
  const id=worldForm736({type}),key=cfg.burstKey+'-'+type;
  return {...cfg,bid:id,bTy:D.bloc.sp[id][1],burstKey:mvByKey(key)?key:cfg.burstKey,
    ckPrefix579:cfg.ckPrefix579+id+'|'};
}
function bossModeCfg(bid,bi,team,opt,sh){
  const asDaily=!!(opt?.daily472||opt?.dailyPair);
  if(!asDaily&&+bid===493&&bi<0)bi=zoneIndex736(bid);
  const z=asDaily?null:profile736(LZT[bid]),zm=!asDaily&&bi>=0?zoneMode().get(bi):null;
  const tier=z&&z.mc?0:(zm?zm.tier||0:(z&&z.mg?1:0));
  const isElite=tier>0;
  const isRoamWild=!!(z&&z.rm&&!isElite);
  const isChapterMega=!!(z&&z.mc);
  const isWild=isChapterMega||isRoamWild;
  const isZone=!!(z&&!isWild);
  const daily=!z&&bid!==493&&bid<=721&&(!D.boss?.kind?.[bid]||D.boss.kind[bid]==='raid'||asDaily);
  const unitAura=opt?.unitAura562;
  const dailyAura=unitAura!=null?unitAura:(daily&&!opt?.dailyPair?C.auraOf(team,true):1);
  const usesAura=daily||isChapterMega||(isZone&&!isElite);
  const auraVal=usesAura?(daily?dailyAura:(unitAura??C.auraOf(team))):1;
  const night=opt?.night??bossNight(bid,bi,sh);
  const chroma=isElite&&!!(zm&&zm.chroma);
  const bSp=D.bloc.sp[bid],bTy=bSp[1];
  const extWx=sh?.weather?.[bid]||null;
  const weather=z?(isChapterMega||(z.rm&&isElite)?(z.w||null):(z.w||extWx)):(bTy.map(t=>ENG_RPL[t]).find(Boolean)||null);
  const ck=ZMODE_SIG+'|'+bid+'|'+(asDaily?1:0)+'|'+tier+'|'+(chroma?1:0)+'|'+(isWild?1:0)+'|'+(night?1:0)+'|'+(weather||'')+'|a'+auraVal;
  {
    const hit=bossCfgCache.get(ck);if(hit)return hit;
  }
  let hpP,pwr,aura=1,bRank=0,bShiny=false,raidTypes=null;
  if(isZone){
    if(isElite){const k=lztElitePair(z,tier,chroma);hpP=k[0];pwr=k[1];bRank=chroma?5:tier;bShiny=chroma}
    else{aura=auraVal;hpP=z.n[0]*aura;pwr=z.n[1]*aura*aura}}
  else if(isRoamWild){hpP=4;pwr=0.6}
  else if(isChapterMega){aura=auraVal;hpP=z.n[0]*aura;pwr=basePower677(z)*aura*aura;bShiny=!!z.sh}
  else{const bst=bSp[0][0]+bSp[0][1]+bSp[0][2]+bSp[0][3]+bSp[0][4]+bSp[0][5];const no=500/bst,bo=ENG_RADJ[bid]??1;
    aura=dailyAura;hpP=3.3*Math.pow(no,1.8)*bo*dailyAura;pwr=0.7*no*bo;bShiny=true;if(weather)raidTypes=bTy}
  const normPwr=isWild?pwr*0.85:pwr;
  const ss=isZone?1:1.1;
  const bYn=(1+(chroma&&!legacyBoss677?0.15:bShiny?0.1:0))*Math.pow(1.15,bRank);
  const bStats=engStatsOf(bid,100,bYn,null,null);
  const bMaxHp=Math.floor(bStats.hp*2.5*ss*4.5*hpP);
  const pwrS=pwr.toFixed(5),normPwrS=normPwr.toFixed(5),burstKey=isZone&&z.b||null;
  const ckPrefix579=bid+'|'+bYn.toFixed(6)+'|'+pwrS+'|'+normPwrS+'|'+(isZone?1:0)+'|'+(burstKey||'')+'|'+(weather||'')+'|'+(raidTypes?1:0)+'|'+(night?1:0)+'|';
  const ctxMid579=(client640?'|640|'+(z?.wb?worldSig736:''):legacyBoss677?'|353|':'|354|')+bid+'|'+bMaxHp+'|'+pwrS+'|'+normPwrS+'|'+(isZone?1:0)+'|'+(bShiny?1:0)+'|'+(raidTypes?1:0)+'|'+(weather||'')+'|'+(tier||0)+'|'+(chroma?1:0)+'|'+(night?1:0)+'|';
  const cfg={bid,z,aura,dailyAura,legacyBoss677,bTy,bLv:100,tier,chroma,isElite,isZone,isWild,hpP,pwr,normPwr,bRank,bShiny,bYn,bStats,bMaxHp,ss,weather,wx:(isZone&&z.wd)||weather,raidTypes,night,
    hurtDiv:isElite?ENG_EL_HURT[tier]:60,elRes:isElite?ENG_EL_RES[tier]:1,burstKey,ctKey:isZone&&z.ct||null,ckPrefix579,ctxMid579};
  if(client640&&z?.wb&&isElite){
    const live=validTypes736(world736?.live),types=live?world736.live:world736?.types;
    if(validTypes736(types)){
      const faces=types.map(t=>worldFace736(cfg,t));
      Object.assign(cfg,faces[0],{faces,live,limits:[1,2,3].map(j=>j===3?0:Math.max(1,Math.round(bMaxHp*(1-j/3))))});
    }else if(!types&&worldTypes736.includes(world736?.type))Object.assign(cfg,worldFace736(cfg,world736.type));
  }
  if(bossCfgCache.size>=4096)bossCfgCache.clear();bossCfgCache.set(ck,cfg);
  return cfg}
function compileAlly(m,sh,cfg){
  const o=m._o||EMPTY_O;const lv=Math.min(cfg.bLv,o.level??m.l??100);
  const rk0=Math.min(5,Math.max(0,Math.floor(+(o.rank??m.r)||0)));
  const fRk=cfg.isElite&&rk0>cfg.tier?cfg.tier+(rk0-cfg.tier)*0.1:rk0;
  const shB=battleBonus472(m,typeof sh?.bonus==='function'?sh:EMPTY_SH);
  const tSig=tasteSig(m.taste);
  const oSig=(o.taste||'')+'|'+(m.b&&m.b.length?m.b.join(','):'');
  const normPwr=cfg.normPwr??cfg.pwr;
  const wx=cfg.wx??cfg.weather;
  const ck=cfg.ckPrefix579+m.i+'|'+lv+'|'+fRk+'|'+shB+'|'+tSig+'|'+oSig+
    (client640?'|'+cfg.bMaxHp+'|'+cfg.bTy.join(',')+'|'+(cfg.ctKey||''):'');
  const hit=engAllyCache.get(ck);if(hit)return hit;
  const aYn=(1+shB)*Math.pow(1.15,fRk);
  const attId=(m.i===132&&cfg.bid!==132)?cfg.bid:m.i;
  const aTy=D.bloc.sp[m.i][1];const aStats=engStatsOf(m.i,lv,aYn,m,o);
  // Transform applies to outgoing moves only, including guaranteed KOs.
  const atkStats=attId===m.i?aStats:engStatsOf(attId,lv,aYn,m,o),atkTy=D.bloc.sp[attId][1];
  const Et=Math.min(2.5,1+1.5*lv/100),maxHp=Math.floor(aStats.hp*Et*cfg.ss);
  const ban=m.b||null,bStats=cfg.bStats,bTy=cfg.bTy,bLv=cfg.bLv,night=cfg.night,raidTypes=cfg.raidTypes,isZone=cfg.isZone,ctKey=cfg.ctKey,burstKey=cfg.burstKey,bid=cfg.bid;
  const aBest=[engBestMove(attId,lv,ban,atkStats,atkTy,bStats,bTy,bLv,wx,night,raidTypes,false,false,false,false),null,null,null,null,null,null,null,null];
  const bBest=[engBestMove(bid,bLv,null,bStats,bTy,aStats,aTy,lv,wx,night,raidTypes,false,false,false,false),null,null,null,null,null,null,null,null];
  const bCnt=[engCounterMove(bid,bLv,bStats,bTy,aStats,aTy,lv,wx,night,raidTypes,isZone,ctKey,false,false,false,false),null,null,null,null,null,null,null,null];
  const bBst=[burstKey?engBurstMove(bid,bLv,bStats,bTy,aStats,aTy,lv,wx,night,raidTypes,burstKey,false,false,false,false):null,null,null,null,null,null,null,null,null];
  function getA(idx){const a=(idx/3)|0,b=idx%3;return aBest[idx]=engBestMove(attId,lv,ban,atkStats,atkTy,bStats,bTy,bLv,wx,night,raidTypes,a===1,a===2,b===1,b===2)}
  function getB(idx){const a=(idx/3)|0,b=idx%3;return bBest[idx]=engBestMove(bid,bLv,null,bStats,bTy,aStats,aTy,lv,wx,night,raidTypes,a===1,a===2,b===1,b===2)}
  function getCnt(idx){const a=(idx/3)|0,b=idx%3;return bCnt[idx]=engCounterMove(bid,bLv,bStats,bTy,aStats,aTy,lv,wx,night,raidTypes,isZone,ctKey,a===1,a===2,b===1,b===2)}
  function getBst(idx){const a=(idx/3)|0,b=idx%3;return bBst[idx]=engBurstMove(bid,bLv,bStats,bTy,aStats,aTy,lv,wx,night,raidTypes,burstKey,a===1,a===2,b===1,b===2)}
  const lList=[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],lMax=new Int32Array(18).fill(-1);
  function lethalHit(slot,hp){
    const moves=lList[slot];
    let i=0;while(moves[i].minDmg<hp)i++;
    return moves[i].sp;
  }
  function lethal(enemy,index,hp){
    const slot=enemy?9+index:index;
    let max=lMax[slot];
    if(max<0){
      const moves=lList[slot]=enemy?
        engLethalMoves(bid,bLv,null,bStats,bTy,aStats,aTy,lv,wx,night,raidTypes,normPwr,index):
        engLethalMoves(attId,lv,ban,atkStats,atkTy,bStats,bTy,bLv,wx,night,raidTypes,1,index);
      max=lMax[slot]=moves.length?moves[moves.length-1].minDmg:0;
    }
    if(hp<=max)return lethalHit(slot,hp);
    return null}
  const aImm=statusMask455(aTy);
  const liveA736=client640&&livePair736(bossOptions571(attId,lv,ban,atkTy,bTy,wx,night,raidTypes),lv,atkStats,bStats,
    attId===m.i?maxHp:Math.floor(atkStats.hp*Et*cfg.ss),cfg.bMaxHp,ugGaps[100+lv-bLv]);
  const liveB736=client640&&livePair736(bossOptions571(bid,bLv,null,bTy,aTy,wx,night,raidTypes),bLv,bStats,aStats,
    cfg.bMaxHp,maxHp,ugGaps[100+bLv-lv]);
  const res={id:m.i,lv,spe:aStats.spe,maxHp,dotDmg:Math.max(1,Math.floor(maxHp/8)),aStats,aTy,aBest,bBest,bCnt,bBst,liveA736,liveB736,
    getA,getB,getCnt,getBst,lMax,lethalHit,lethal,aSm:engStatusMoves(m.i,lv,bTy,ban),bSm:engStatusMoves(bid,bLv,aTy),aImm,
    confSelf:Math.max(1,Math.floor((2*lv/5+2)*40*aStats.atk/Math.max(1,aStats.def)/50+2))};
  if(engAllyCache.size>=8192)engAllyCache.clear();engAllyCache.set(ck,res);return res}
// Bosses without fixed zone.burst choose one team-wide move via jn(boss, aliveAllies) on Rage Burst.
function bossBurstMoves571(cfg){
  const wx=cfg.wx??cfg.weather;
  const wk=wx&&typeof wx==='object'?JSON.stringify(wx):(wx||'');
  const rk=cfg.raidTypes?cfg.raidTypes.join(','):'';
  const ck=cfg.bid+'|'+cfg.bLv+'|'+wk+'|'+(cfg.night?1:0)+'|'+rk+'|'+cfg.bTy.join(',');
  let list=bossBurstMovesCache571.get(ck);
  if(list!==undefined)return list;
  const learn=engLearnOf(cfg.bid,cfg.bLv,null),seen=new Set(),raw=[];
  for(let i=0;i<learn.length;i++){const [lv,mv]=learn[i];if(lv>cfg.bLv||mv[5]||mv[3]<=0||seen.has(mv[0]))continue;seen.add(mv[0]);raw.push(mv)}
  if(!raw.length){bossBurstMovesCache571.set(ck,null);return null}
  // Exact same-type same-category dominance pruning: for identical (type, phys),
  // eff/stab/wm/atk/def are identical across every ally and status mask.
  const kept=[];
  for(let i=0;i<raw.length;i++){
    const m=raw[i];let dom=false;
    for(let j=0;j<raw.length;j++){
      if(j===i)continue;
      const k=raw[j];
      if(client640&&(moveRules736.dynamic736(m[0])||moveRules736.dynamic736(k[0])))continue;
      if(k[1]===m[1]&&k[2]===m[2]&&k[3]>=m[3]&&k[4]>=m[4]&&(j<i||k[3]>m[3]||k[4]>m[4])){dom=true;break}
    }
    if(!dom)kept.push(m);
  }
  kept.push(ENG_STRUGGLE);
  list=kept.map((mv,idx)=>({mv,phys:mv[2]==='phys',isLast:idx===kept.length-1,
    weight:mv[4]/100*(cfg.bTy.includes(mv[1])?1.5:1)*wxMult(wx,cfg.night,mv[1],cfg.raidTypes)}));
  if(bossBurstMovesCache571.size>=1024)bossBurstMovesCache571.clear();
  bossBurstMovesCache571.set(ck,list);return list;
}
function buildBossBurstPool(cfg,allies){
  if(cfg.burstKey)return null;
  const mvs=bossBurstMoves571(cfg);
  if(!mvs)return null;
  const K=allies.length,pool=[],nSc=4*K;
  for(let mi=0;mi<mvs.length;mi++){
    const entry=mvs[mi],mv=entry.mv,phys=entry.phys,weight=entry.weight,isLast=entry.isLast;
    const specs=new Array(nSc),sc=new Float64Array(nSc);
    for(let j=0;j<K;j++){
      const row=burstRow212(allies[j],cfg,mv,weight,phys);
      for(let mask=0;mask<4;mask++){
        const k=mask*K+j;specs[k]=row.specs[mask];sc[k]=row.score[mask];
      }
    }
    const dyn=client640&&moveRules736.dynamic736(mv[0]);
    if(!isLast&&!dyn){
      let dom=false;
      for(let pi=0;pi<pool.length;pi++){
        if(pool[pi].phys!==phys)continue;
        if(pool[pi].dyn)continue;
        const prev=pool[pi].sc;let ge=true;
        for(let q=0;q<nSc;q++){if(prev[q]<sc[q]){ge=false;break}}
        if(ge){dom=true;break}
      }
      if(dom)continue;
    }
    if(dyn===4||dyn===8||dyn===5||dyn===6)pool.recheck736=true;
    pool.push({specs,sc,phys,dyn,weight})}
  return pool}
// 性能：engUnitOf 只用 aBest[0]/bBest[0]/bCnt[0]/bBst[0]/aSm/maxHp，选队时要给几百上千只宝可梦打分，这里只编这几项（结果与完整 compileAlly 的同名字段一致），入选队伍时再完整编译并缓存
function compileLite(m,sh,cfg,attackOnly=false){
  const o=m._o||{};const lv=Math.min(cfg.bLv,o.level??m.l??100);
  const rk0=Math.min(5,Math.max(0,Math.floor(+(o.rank??m.r)||0)));
  const fRk=cfg.isElite&&rk0>cfg.tier?cfg.tier+(rk0-cfg.tier)*0.1:rk0;
  const shB=battleBonus472(m,typeof sh?.bonus==='function'?sh:EMPTY_SH);const aYn=(1+shB)*Math.pow(1.15,fRk);
  const attId=(m.i===132&&cfg.bid!==132)?cfg.bid:m.i;
  const aTy=D.bloc.sp[m.i][1];const aStats=engStatsOf(m.i,lv,aYn,m,o);
  // Transform applies to outgoing moves only, including guaranteed KOs.
  const atkStats=attId===m.i?aStats:engStatsOf(attId,lv,aYn,m,o),atkTy=D.bloc.sp[attId][1];
  const Et=Math.min(2.5,1+1.5*lv/100),maxHp=Math.floor(aStats.hp*Et*cfg.ss);
  const wx=cfg.wx??cfg.weather;
  const aBest=[engBestMove(attId,lv,m.b,atkStats,atkTy,cfg.bStats,cfg.bTy,cfg.bLv,wx,cfg.night,cfg.raidTypes,false,false,false,false,!attackOnly,true)];
  if(attackOnly)return aBest[0];
  const bBest=[engBestMove(cfg.bid,cfg.bLv,null,cfg.bStats,cfg.bTy,aStats,aTy,lv,wx,cfg.night,cfg.raidTypes,false,false,false,false,true)];
  const bCnt=[engCounterMove(cfg.bid,cfg.bLv,cfg.bStats,cfg.bTy,aStats,aTy,lv,wx,cfg.night,cfg.raidTypes,cfg.isZone,cfg.ctKey,false,false,false,false)];
  const bBst=[engBurstMove(cfg.bid,cfg.bLv,cfg.bStats,cfg.bTy,aStats,aTy,lv,wx,cfg.night,cfg.raidTypes,cfg.burstKey,false,false,false,false)];
  return {maxHp,aBest,bBest,bCnt,bBst,aSm:engStatusMoves(m.i,lv,cfg.bTy,m.b)}}
function expectedHit458(m){
  const base=m.mhKind===3?m.base.reduce((a,b)=>a+b,0):m.base*(m.mhKind===1?m.mhN:m.mhKind===2?3.1:1);
  return base*(0.925*(1+0.5/24))*(m.acc/100);
}
function dailyGuest505(m){
  return !!(m?.borrowed||m?.npc||m?.bot||/^(?:f:|rl-f-)/.test(m?.u??m?.uid));
}
function battleBonus472(m,sh){
  if(dailyGuest505(m))return ((m.s??m.shiny)?1+borrowedShinyBonus559(m):1)*(m.statMult??1)-1;
  const bonus=m.s?sh.bonus(m):0;
  if(!client640||!isArceus736(m.i)||m.foe)return bonus;
  const owned=m.god736!=null||sh.god736?.faces?.some(x=>String(x.u)===String(m.src??m.u));
  return owned?(1+bonus)*(1+(m.god736??sh.god736.bonus))*(m.statMult||1)-1:bonus;
}
function engUnitOf(m,bid,bi,sh,o){
  if(!canEngSim(bid)||!D.bloc.sp[m.i])return null;
  const ov=o||m._o||{};
  const lv=Math.min(100,ov.level??m.l??100),rk0=Math.min(5,Math.max(0,Math.floor(+(ov.rank??m.r)||0)));
  const shB=battleBonus472(m,sh);
  const tSig=tasteSig(m.taste);
  // Other zones' progress cannot affect this matchup. Avoid hashing the
  // complete tier table for every member of every raid shortlist.
  const mode=zoneMode().get(bid===493?zoneIndex736(bid):bi);
  const uk=(ov.dailyPair?'daily|':'')+(mode?.tier||0)+'|'+(+!!mode?.chroma)+'|'+(sh.weather?.[bid]||'')+'|'+(bossNight(bid,bi,sh)?1:0)+'|'+bid+'|'+m.i+'|'+lv+'|'+rk0+'|'+shB+'|'+(m.s?1:0)+'|'+tSig+'|'+(ov.taste||'')+'|'+(m.b&&m.b.length?m.b.join(','):'');
  const hit=engUnitCache.get(uk);if(hit)return hit;
  // Evaluate individual unit using marginal 6-slot aura (1 + (w-1)/6) so a
  // single non-shiny R5 mon is not penalized 4x as if 6 clones were fielded.
  const unitAura562=ov.dailyPair?1:(1+(entryWeight458(m)-1)/6);
  const cfg=bossModeCfg(bid,bi,[m],ov.dailyPair?ov:{...ov,unitAura562},sh);
  let u;
  if(cfg.faces){
    const phase=cfg.faces.map(face=>unitMatch736(m,sh,face));
    u={};
    for(const k of ['off','def','hit','status','eff'])u[k]=(phase[0][k]+phase[1][k]+phase[2][k])/3;
  }else u=unitMatch736(m,sh,cfg);
  if(engUnitCache.size>=32768)engUnitCache.clear();engUnitCache.set(uk,u);return u;
}
function unitMatch736(m,sh,cfg){
  const al=compileLite(m,sh,cfg);
  const am=al.aBest[0];
  const dAlly=expectedHit458(am);
  // Credit full status utility (Sleep, Freeze, Paralysis, Confusion, Burn, Poison)
  const bSpA=cfg.bStats.spa>=cfg.bStats.atk;
  const bImm=statusMask455(cfg.bTy);
  let dotBonus=0,debuffDef=1,statusScore=0;
  const stBest=stBest571;stBest.fill(0);
  if(al.aSm){
    for(const s of al.aSm){
      if(s.code!==6&&(bImm&(1<<s.code)))continue;
      const p=(s.ch/100)*cfg.elRes*0.3;
      if(p>stBest[s.code])stBest[s.code]=p;
    }
  }
  if(am.stCode&&am.eff>0){
    const codes=am.stCode===7?[1,5,4]:[am.stCode];
    const scale=am.stCode===7?1/3:1;
    for(const c of codes){
      if(c!==6&&(bImm&(1<<c)))continue;
      const p=(am.stCh/100)*(am.acc/100)*cfg.elRes*scale;
      if(p>stBest[c])stBest[c]=p;
    }
  }
  if(stBest[2]>0){const v=stBest[2]*(4/cfg.hurtDiv)/3;dotBonus+=v;statusScore+=v*2;if(bSpA)debuffDef*=1.12}
  else if(stBest[1]>0){const v=stBest[1]*(4/cfg.hurtDiv)/3;dotBonus+=v;statusScore+=v*2;if(!bSpA)debuffDef*=1.12}
  if(stBest[3]>0){statusScore+=stBest[3]*0.18;debuffDef*=1+stBest[3]*0.35}
  if(stBest[4]>0){statusScore+=stBest[4]*0.16;debuffDef*=1+stBest[4]*0.30}
  if(stBest[5]>0){statusScore+=stBest[5]*0.10;debuffDef*=1+stBest[5]*0.20}
  if(stBest[6]>0){statusScore+=stBest[6]*0.08;debuffDef*=1+stBest[6]*0.15}
  const dNorm=expectedHit458(al.bBest[0]),dCnt=expectedHit458(al.bCnt[0]),dBst=expectedHit458(al.bBst[0]);
  const dBoss=(dNorm/6+0.3*dCnt+0.75*dBst)*cfg.pwr;
  const off=dAlly/cfg.bMaxHp+dotBonus;
  const def=(al.maxHp/Math.max(1,dBoss))*debuffDef;
  return {off,def,hit:am.eff===0?0:dAlly/cfg.bMaxHp,status:statusScore,eff:am.eff};
}
const stBest571=new Float64Array(7);
const ebHp571=new Int32Array(6),ebSt571=new Uint8Array(6),ebSlp571=new Uint8Array(6),ebBit571=new Uint8Array(6),ebCnf571=new Uint8Array(6),ebPity571=new Uint8Array(6),ebSR571=new Uint8Array(6),ebAlive571=new Int32Array(6),ebQAct571=new Int32Array(7),ebQSpe571=new Float64Array(7),ebCur571=new Int32Array(1),ebInit571=new Int32Array(7),ebSpd571=new Float64Array(7),ebBurst571=new Int32Array(5);
const BOSS_CKPT571=new Set([24,32,64,96,128,160,192,200,320,400,800]);
function bossU32_571(){
  let c=ebCur571[0]+0x6D2B79F5|0;ebCur571[0]=c;
  let t=Math.imul(c^c>>>15,1|c);t=t+Math.imul(t^t>>>7,61|t)^t;
  return (t^t>>>14)>>>0;
}
function bossRollMulti571(mv,sc,tHp){
  let cursor=ebCur571[0],t;
  let hits=mv.mhN;
  if(mv.mhKind===2){
    cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
    let u=((t^t>>>14)>>>0)*2.3283064365386963e-10;
    hits=2;for(let j=0;j<4;j++){u-=ENG_MH_ODDS[j];if(u<=0)break;hits=j+3}
  }
  let tot=0,rem=tHp;
  for(let h=0;h<hits&&rem>0;h++){
    const b=mv.mhKind===3?mv.base[h]:mv.base;
    cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
    const cr=((t^t>>>14)>>>0)<178956971?1.5:1;
    cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
    const rl=0.85+(((t^t>>>14)>>>0)*2.3283064365386963e-10)*0.15;
    let d=Math.floor(b*cr*rl);if(d<1)d=1;
    if(sc!==1){d=Math.round(d*sc);if(d<1)d=1}
    tot+=d;rem-=d;
  }
  ebCur571[0]=cursor;return tot;
}
function bossBuildQueue571(allies,K,bSpe,bSt,aHp,aSt,qAct,qSpe){
  let cursor=ebCur571[0],t,qLen=0;
  for(let i=0;i<K;i++)if(aHp[i]>0){
    qAct[qLen]=i;
    cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
    qSpe[qLen]=allies[i].spe*(aSt[i]===5?0.25:1)+(((t^t>>>14)>>>0)*2.3283064365386963e-10-0.5)*1e-4;qLen++;
  }
  qAct[qLen]=K;
  cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
  qSpe[qLen]=bSpe*(bSt===5?0.25:1)+(((t^t>>>14)>>>0)*2.3283064365386963e-10-0.5)*1e-4;qLen++;
  for(let i=1;i<qLen;i++){const a0=qAct[i],s0=qSpe[i];let j=i-1;while(j>=0&&qSpe[j]<s0){qAct[j+1]=qAct[j];qSpe[j+1]=qSpe[j];j--}qAct[j+1]=a0;qSpe[j+1]=s0}
  ebCur571[0]=cursor;return qLen;
}
function selectBurst736(allies,K,burstPool,aliveIdx,nAl,bDeb,aHp,aSt,bSt,bHp,bMaxHp){
    let bestScore=0,burst=burstPool[burstPool.length-1];
    for(let pi=0;pi<burstPool.length-1;pi++){
      const move=burstPool[pi],base=bDeb===(move.phys?1:2)?2*K:0;
      let score=0;
      for(let ai=0;ai<nAl;ai++){
        const target=aliveIdx[ai],k=base+target+(aSt[target]===(move.phys?3:4)?K:0);
        if(!move.dyn){score+=move.sc[k];continue}
        const m=move.specs[k],p=m.conditional736;
        const mult=moveRules736.power736(move.dyn,bSt,aSt[target],bHp,bMaxHp,aHp[target],allies[target].maxHp,m.pow,true);
        score+=(p.c*m.pow*mult*p.atk/p.def/50+2)*move.weight*m.eff;
      }
      if(score>bestScore){bestScore=score;burst=move}
    }
    return burst;
}
function bossDoBurst571(allies,K,burstPool,aliveIdx,nAl,bDeb,pwr,aHp,aSt,bSt,bHp,bMaxHp,aBit,aSlp){
  let cursor=ebBurst571[0],bPity=ebBurst571[1],calm=ebBurst571[2],aliveN=ebBurst571[3],anyPara=ebBurst571[4],t;
  let burst=null;
  for(let ai=0;ai<nAl;ai++){
    const ti=aliveIdx[ai],tAl=allies[ti];
    let bm;
    if(burstPool){
      // The native loop rescans the same target array after each hit. A
      // teammate already hit can alter the score of Brine or Crush Grip.
      if(!burst||burstPool.recheck736)burst=selectBurst736(allies,K,burstPool,aliveIdx,nAl,bDeb,aHp,aSt,bSt,bHp,bMaxHp);
      const offset=bDeb===(burst.phys?1:2)?2*K:0;
      bm=burst.specs[offset+ti+(aSt[ti]===(burst.phys?3:4)?K:0)];
    }else{
      const bi0=(bDeb===0&&aSt[ti]===0)?0:bDeb*3+(aSt[ti]===3?1:aSt[ti]===4?2:0);
      bm=bi0===0?tAl.bBst[0]:(tAl.bBst[bi0]||tAl.getBst(bi0));
      if(bm?.fallback736&&tAl.liveB736)bm=liveMove736(tAl.liveB736,bSt,aSt[ti],bHp,aHp[ti],0);
    }
    let hit=bm.pow>0;
    if(hit){if(bPity)bPity=0;else if(bm.acc>=100){cursor=cursor+0x6D2B79F5|0}else{cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)>bm.accU32){bPity=1;hit=false}}}
    if(hit&&bm.eff!==0){
      let d;
      if(!bm.mhKind){
        cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
        const cr=((t^t>>>14)>>>0)<178956971?1.5:1;
        cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
        const rl=0.85+(((t^t>>>14)>>>0)*2.3283064365386963e-10)*0.15;
        const base=bm.conditional736?specialBase736(bm,bSt,aSt[ti],bHp,bMaxHp,aHp[ti],tAl.maxHp):bm.base;
        d=(base*cr*rl)|0;if(d<1)d=1;if(pwr!==1){d=(d*pwr+.5)|0;if(d<1)d=1}
      }else{ebCur571[0]=cursor;d=bossRollMulti571(bm,pwr,aHp[ti]);cursor=ebCur571[0]}
      if(d>0){
        calm=0;aHp[ti]-=d;
        if(aHp[ti]<=0){if(aSt[ti]===5)anyPara--;aHp[ti]=0;aliveN--}
        else if(client640&&moveRules736.cure736(bm.key,aSt[ti])){if(aSt[ti]===5)anyPara--;aSt[ti]=aBit[ti]=aSlp[ti]=0}
      }
    }
  }
  ebBurst571[0]=cursor;ebBurst571[1]=bPity;ebBurst571[2]=calm;ebBurst571[3]=aliveN;ebBurst571[4]=anyPara;
}
function saveRaidCkpt571(raidKey,parts,slot,ran,wins,dealtSum,totalTurns,winSteps,cursor,checks){
  if(!parts){
    if(raidPrefix440.size>=BOSS_MEMO_MAX)raidPrefix440.delete(raidPrefix440.keys().next().value);
    raidPrefix440.set(raidKey,parts=new Map());
  }
  parts.set(slot,{ran,wins,dealtSum,totalTurns,winSteps,cursor,checks:checks.slice(0,(ran>>4)+1)});
  return parts;
}
function saveSubCkpt571(baseKey,ran,wins,dealtSum,totalTurns,winSteps){
  let map=bossSubCkpt571.get(baseKey);
  if(!map){
    if(bossSubCkpt571.size>=BOSS_MEMO_MAX)bossSubCkpt571.delete(bossSubCkpt571.keys().next().value);
    bossSubCkpt571.set(baseKey,map=new Map());
  }
  map.set(ran,{ran,wins,dealtSum,totalTurns,winSteps});
}
function remapBossRes571(res,perm,K){
  if(!perm)return {...res};
  const out={...res};
  if(res.damage){const d=new Array(K);for(let i=0;i<K;i++)d[perm[i]]=res.damage[i];out.damage=d}
  if(res.trial?.moves){const mv=new Array(K);for(let i=0;i<K;i++)mv[perm[i]]=res.trial.moves[i];out.trial={...res.trial,moves:mv}}
  return out;
}
// Compact, closure-free trial loop for engBossWin. Cold paths (burst, tie-sort,
// status rolls, multi-hit) delegate to tiny helpers so bytecode stays compact
// (~5 KB) and TurboFan keeps cursor/accumulators in registers without spilling.
function bossRunTrials571(allies,K,N,seed,cfg,bImm,bConfSelf,bHurtDmg,partyHp,burstPool,initiative,distinct,damage,checks,floorWin,zc,raidKey,subKey,state){
  const bMaxHp=cfg.bMaxHp,bSpe=cfg.bStats.spe,pwr=cfg.pwr,normPwr=cfg.normPwr??pwr,isElite=cfg.isElite,elRes=cfg.elRes;
  const aHp=K<=6?ebHp571:new Int32Array(K),aSt=K<=6?ebSt571:new Uint8Array(K),aSlp=K<=6?ebSlp571:new Uint8Array(K),aBit=K<=6?ebBit571:new Uint8Array(K),aCnf=K<=6?ebCnf571:new Uint8Array(K),aPity=K<=6?ebPity571:new Uint8Array(K),aSR=K<=6?ebSR571:new Uint8Array(K);
  const aliveIdx=K<=6?ebAlive571:new Int32Array(K),qAct=K<=6?ebQAct571:new Int32Array(K+1),qSpe=K<=6?ebQSpe571:new Float64Array(K+1);
  const fixedRage=cfg.legacyBoss677?6/K:0,pwrCnt=pwr*0.3,hasFloor=floorWin!=null;
  const floorVar=hasFloor?Math.max(floorWin*(1-floorWin),0.02):0;
  const floorNeed=hasFloor?floorWin*N-1e-9:0;
  const stepInitK1=Math.imul(K+1,0x6D2B79F5);
  for(let i=0;i<K;i++){const al=allies[i];if(!al.liveA736&&al.lMax[0]<0)al.lethal(false,0,bMaxHp+1);if(!al.liveB736&&al.lMax[9]<0)al.lethal(true,0,al.maxHp+1)}
  let wins=state.wins,dealtSum=state.dealtSum,ran=state.ran,totalTurns=state.totalTurns,winSteps=state.winSteps,parts=state.parts,lossSteps=0;
  const faces=state.faces;
  // Give each battle a local frame. The hot action loop can then stay
  // compiled independently of checkpoint, pruning and reporting branches.
  function battle(run,allies,bImm,burstPool){
    let t,cursor=(((seed|0)^Math.imul(run+1,0x9e3779b1))>>>0)||1;
    let bHp=bMaxHp,bSt=0,bSlp=0,bLost=0,bBit=0,bCap=0,bCnf=0,bLockCd=0,bRage=0,bPity=0,bSR=0;
    let phase=0,limit=0,order;
    if(faces){
      // Use all six orders equally over each six consecutive samples.
      // A revealed order is fixed for every replay of that battle.
      order=wbOrders736[cfg.live?0:run%6];
      const start=faces[order[0]];
      allies=start.allies;bImm=start.imm;burstPool=start.pool;limit=cfg.limits[0];
    }
    let aliveN=K,listed=K,anyPara=0;
    for(let i=0;i<K;i++){aliveIdx[i]=i;aHp[i]=allies[i].maxHp;aSt[i]=0;aSlp[i]=0;aBit[i]=0;aCnf[i]=0;aPity[i]=0;aSR[i]=0}
    let turn=0,calm=0,won=0,steps=0;
    while(bHp>0&&aliveN>0){
      turn++;
      let qLen,qArr;
      if(distinct&&bSt!==5&&!anyPara){
        if(aliveN===K){
          qLen=K+1;qArr=initiative;cursor=cursor+stepInitK1|0;
        }else{
          qLen=0;qArr=qAct;
          for(let j=0;j<=K;j++){const i=initiative[j];if(i===K||aHp[i]>0)qAct[qLen++]=i}
          cursor=cursor+Math.imul(qLen,0x6D2B79F5)|0;
        }
      }else{
        qArr=qAct;ebCur571[0]=cursor;qLen=bossBuildQueue571(allies,K,bSpe,bSt,aHp,aSt,qAct,qSpe);cursor=ebCur571[0];
      }
      for(let qi=0;qi<qLen&&bHp>0&&aliveN>0;qi++){
        const act=qArr[qi];
        if(act<K){
          if(aHp[act]<=0)continue;
          steps++;
          const al=allies[act];let skip=false;
          let ast=aSt[act];
          if(ast!==0){
            if(ast===3){if(aSlp[act]>0){aSlp[act]--;skip=true}else{aSt[act]=0;ast=0}}
            else if(ast===4){ebCur571[0]=cursor;const u=bossU32_571();cursor=ebCur571[0];if(u>=858993460)skip=true;else{aSt[act]=0;ast=0}}
            else if(ast===5){aBit[act]++;ebCur571[0]=cursor;const u=bossU32_571();cursor=ebCur571[0];if(u<1073741824)skip=true}
          }
          if(!skip&&aCnf[act]>0){if(--aCnf[act]>0){ebCur571[0]=cursor;const u=bossU32_571();cursor=ebCur571[0];if(u<1417339208){calm=0;aHp[act]-=al.confSelf;if(aHp[act]<=0){if(ast===5)anyPara--;aHp[act]=0;aliveN--}skip=true}}}
          let dealtHit=false;
          if(!skip&&aHp[act]>0){
            const aIdx=(ast===0&&bSt===0)?0:(ast===1?1:ast===2?2:0)*3+(bSt===3?1:bSt===4?2:0);
            let lMv=null;
            const lmA=al.lMax[aIdx];
            const live=al.liveA736&&liveMove736(al.liveA736,ast,bSt,aHp[act],bHp,1);
            if(live){if(live.ko736)lMv=live}
            else if(lmA>=0){if(bHp<=lmA)lMv=al.lethalHit(aIdx,bHp)}
            else lMv=al.lethal(false,aIdx,bHp);
            let smUse=null;
            if(!lMv&&al.aSm){for(let si=al.aSm.length-1;si>=0;si--){const sm=al.aSm[si];if(sm.code===6?bCnf===0:(bSt===0&&!((sm.code===3||sm.code===4)&&bLockCd>0))){smUse=sm;break}}}
            const mv=live||lMv||(aIdx===0?al.aBest[0]:(al.aBest[aIdx]||al.getA(aIdx)));
            let doSm=false;
            if(smUse){ebCur571[0]=cursor;const u=bossU32_571();cursor=ebCur571[0];if(u<1288490189||mv.tl)doSm=true}
            if(doSm){
              const res=elRes*(smUse.code>=3&&smUse.code<=5?(bSR<3?UG_SR_RES[bSR]:0.25):1);
              ebCur571[0]=cursor;
              if((bossU32_571()*2.3283064365386963e-10)*100<smUse.ch*res){
                if(smUse.code===6)bCnf=2+((bossU32_571()*2.3283064365386963e-10*4)|0);
                else{bSt=smUse.code;bLost=0;bBit=0;bCap=0;
                  if(bSt===3)bSlp=1+((bossU32_571()*2.3283064365386963e-10*3)|0);
                  if(bSt>=3&&bSt<=5){bSR++;bCap=bSt===5?ENG_FADE_PA[bSR<3?bSR-1:2]:ENG_FADE_SL[bSR<2?bSR-1:1];if(bSt===3)bSlp=1+((bossU32_571()*2.3283064365386963e-10*bCap)|0)}}
                calm=0;
              }
              cursor=ebCur571[0];
            }else if(mv.pow>0){
              let hit=true;
              if(aPity[act])aPity[act]=0;
              else if(mv.acc>=100){cursor=cursor+0x6D2B79F5|0}
              else{cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)>mv.accU32){aPity[act]=1;hit=false}}
              if(hit&&mv.eff!==0){
                let d;
                if(!mv.mhKind){
                  cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
                  const cr=((t^t>>>14)>>>0)<178956971?1.5:1;
                  cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
                  const rl=0.85+(((t^t>>>14)>>>0)*2.3283064365386963e-10)*0.15;
                  d=(mv.base*cr*rl)|0;if(d<1)d=1;
                }else{ebCur571[0]=cursor;d=bossRollMulti571(mv,1,bHp);cursor=ebCur571[0]}
                if(d>0){
                  calm=0;dealtHit=true;
                  if(d>bHp-limit)d=bHp-limit;
                  if(damage)damage[act]+=d;
                  bHp-=d;if(bHp<=0){won=1;break}
                  if(bSt===4&&mv.isFire){bSt=0;bSlp=0;bLost=0;bCap=0;bLockCd=3}
                  if(live&&moveRules736.cure736(mv.key,bSt)){if(bSt===3)bLockCd=3;bSt=bBit=bSlp=bLost=bCap=0}
                  if(mv.stCode){
                    ebCur571[0]=cursor;
                    let sc=mv.stCode;
                    if(sc===7)sc=(bossU32_571()*2.3283064365386963e-10)<1/3?1:(bossU32_571()<2147483648?5:4);
                    const res=elRes*(sc>=3&&sc<=5?(bSR<3?UG_SR_RES[bSR]:0.25):1);
                    if((bossU32_571()*2.3283064365386963e-10)*100<mv.stCh*res&&(sc===6?bCnf===0:(bSt===0&&!((sc===3||sc===4)&&bLockCd>0)&&!(bImm&(1<<sc))))){
                      if(sc===6)bCnf=2+((bossU32_571()*2.3283064365386963e-10*4)|0);
                      else{bSt=sc;bLost=0;bBit=0;bCap=0;
                        if(bSt===3)bSlp=1+((bossU32_571()*2.3283064365386963e-10*3)|0);
                        if(bSt>=3&&bSt<=5){bSR++;bCap=bSt===5?ENG_FADE_PA[bSR<3?bSR-1:2]:ENG_FADE_SL[bSR<2?bSR-1:1];if(bSt===3)bSlp=1+((bossU32_571()*2.3283064365386963e-10*bCap)|0)}}
                    }
                    cursor=ebCur571[0];
                  }
                }
              }
            }
          }
          if(ast!==0&&bHp>0&&aHp[act]>0){
            if(ast===5){if(aBit[act]>=3){aSt[act]=0;aBit[act]=0;anyPara--}}
            else if(ast===1||ast===2){calm=0;aHp[act]-=al.dotDmg;if(aHp[act]<=0){aHp[act]=0;aliveN--}else if(++aBit[act]>=5){aSt[act]=0;aBit[act]=0}}
          }
          if(dealtHit&&bHp>0&&aliveN>0&&!skip&&bSt!==3&&bSt!==4){
            let paraSkip=false;
            if(bSt===5){ebCur571[0]=cursor;const u=bossU32_571();cursor=ebCur571[0];if(u<858993460)paraSkip=true}
            if(!paraSkip){
              // 0.6.354 counts the allies still standing at the counter,
              // including a possible status KO after this attack.
              bRage+=fixedRage||6/Math.min(6,aliveN);if(bRage>8)bRage=8;
              if(listed!==aliveN){listed=0;for(let i=0;i<K;i++)if(aHp[i]>0)aliveIdx[listed++]=i}
              const nAl=listed,bDeb=bSt===1?1:bSt===2?2:0;
              if(bRage>=8-1e-9){bRage=0;
                ebBurst571[0]=cursor;ebBurst571[1]=bPity;ebBurst571[2]=calm;ebBurst571[3]=aliveN;ebBurst571[4]=anyPara;
                bossDoBurst571(allies,K,burstPool,aliveIdx,nAl,bDeb,pwr,aHp,aSt,bSt,bHp,bMaxHp,aBit,aSlp);
                cursor=ebBurst571[0];bPity=ebBurst571[1];calm=ebBurst571[2];aliveN=ebBurst571[3];anyPara=ebBurst571[4];
              }else if(nAl>0){
                cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
                const ti=aliveIdx[(((t^t>>>14)>>>0)*2.3283064365386963e-10*nAl)|0],tAl=allies[ti];
                const ci0=(bDeb===0&&aSt[ti]===0)?0:bDeb*3+(aSt[ti]===3?1:aSt[ti]===4?2:0);
                let cm=ci0===0?tAl.bCnt[0]:(tAl.bCnt[ci0]||tAl.getCnt(ci0));
                if(cm.counter736&&tAl.liveB736){
                  const best=liveMove736(tAl.liveB736,bSt,aSt[ti],bHp,aHp[ti],0);
                  cm=cm.counter736[cm.counter736[0].key===best.key?1:0];
                }
                let hit=cm.pow>0;
                if(hit){if(bPity)bPity=0;else if(cm.acc>=100){cursor=cursor+0x6D2B79F5|0}else{cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)>cm.accU32){bPity=1;hit=false}}}
                if(hit&&cm.eff!==0){
                  let d;
                  if(!cm.mhKind){
                    cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
                    const cr=((t^t>>>14)>>>0)<178956971?1.5:1;
                    cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
                    const rl=0.85+(((t^t>>>14)>>>0)*2.3283064365386963e-10)*0.15;
                    const base=cm.conditional736?specialBase736(cm,bSt,aSt[ti],bHp,bMaxHp,aHp[ti],tAl.maxHp):cm.base;
                    d=(base*cr*rl)|0;if(d<1)d=1;if(pwrCnt!==1){d=(d*pwrCnt+.5)|0;if(d<1)d=1}
                  }else{ebCur571[0]=cursor;d=bossRollMulti571(cm,pwrCnt,aHp[ti]);cursor=ebCur571[0]}
                  if(d>0){calm=0;aHp[ti]-=d;
                    if(aHp[ti]<=0){if(aSt[ti]===5)anyPara--;aHp[ti]=0;aliveN--}
                    else if(client640&&moveRules736.cure736(cm.key,aSt[ti])){if(aSt[ti]===5)anyPara--;aSt[ti]=aBit[ti]=aSlp[ti]=0}
                  }}}}}
        }else{
          steps++;
          let skip=false;
          if(bSt!==0){
            if(bSt===3||bSt===4){const cap=bCap>0?(bCap<2?bCap:2):2;
              let keep=false;
              if(bLost<cap){if(bSt===3)keep=bLost<bSlp;else{ebCur571[0]=cursor;keep=bossU32_571()>=858993460;cursor=ebCur571[0]}}
              if(keep){bLost++;skip=true}else{bSt=0;bSlp=0;bLost=0;bCap=0;bLockCd=3}}
            else if(bSt===5){bBit++;ebCur571[0]=cursor;if(bossU32_571()<1073741824)skip=true;cursor=ebCur571[0]}
          }
          if(!skip&&bCnf>0){if(--bCnf>0){ebCur571[0]=cursor;const u=bossU32_571();cursor=ebCur571[0];if(u<1417339208){calm=0;bHp=Math.max(limit,bHp-bConfSelf);if(bHp<=0){won=1;break}skip=true}}}
          if(!skip&&bHp>0&&aliveN>0){
            if(listed!==aliveN){listed=0;for(let i=0;i<K;i++)if(aHp[i]>0)aliveIdx[listed++]=i}
            const nAl=listed;
            cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
            const ti=aliveIdx[(((t^t>>>14)>>>0)*2.3283064365386963e-10*nAl)|0],tAl=allies[ti];
            const tSt=aSt[ti];
            const bIdx=(bSt===0&&tSt===0)?0:(bSt===1?1:bSt===2?2:0)*3+(tSt===3?1:tSt===4?2:0);
            let lMv=null;
            const bSlot=9+bIdx,lmB=tAl.lMax[bSlot];
            const live=tAl.liveB736&&liveMove736(tAl.liveB736,bSt,tSt,bHp,aHp[ti],normPwr);
            if(live){if(live.ko736)lMv=live}
            else if(lmB>=0){if(aHp[ti]<=lmB)lMv=tAl.lethalHit(bSlot,aHp[ti])}
            else lMv=tAl.lethal(true,bIdx,aHp[ti]);
            let smUse=null;
            if(!lMv&&tAl.bSm){for(let si=tAl.bSm.length-1;si>=0;si--){const sm=tAl.bSm[si];if(sm.code===6?aCnf[ti]===0:tSt===0){smUse=sm;break}}}
            const mv=live||lMv||(bIdx===0?tAl.bBest[0]:(tAl.bBest[bIdx]||tAl.getB(bIdx)));
            let doSm=false;
            if(smUse){ebCur571[0]=cursor;const u=bossU32_571();cursor=ebCur571[0];if(u<1288490189||mv.tl)doSm=true}
            if(doSm){
              const sr=aSR[ti],res=smUse.code>=3&&smUse.code<=5?(sr<3?UG_SR_RES[sr]:0.25):1;
              ebCur571[0]=cursor;
              if((bossU32_571()*2.3283064365386963e-10)*100<smUse.ch*res){
                if(smUse.code===6)aCnf[ti]=2+((bossU32_571()*2.3283064365386963e-10*4)|0);
                else{aSt[ti]=smUse.code;aBit[ti]=0;if(aSt[ti]===5)anyPara++;if(aSt[ti]===3)aSlp[ti]=1+((bossU32_571()*2.3283064365386963e-10*3)|0);if(aSt[ti]>=3&&aSt[ti]<=5)aSR[ti]++}
                calm=0;
              }
              cursor=ebCur571[0];
            }else if(mv.pow>0){
              let hit=true;
              if(bPity)bPity=0;
              else if(mv.acc>=100){cursor=cursor+0x6D2B79F5|0}
              else{cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;if(((t^t>>>14)>>>0)>mv.accU32){bPity=1;hit=false}}
              if(hit&&mv.eff!==0){
                let d;
                if(!mv.mhKind){
                  cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
                  const cr=((t^t>>>14)>>>0)<178956971?1.5:1;
                  cursor=cursor+0x6D2B79F5|0;t=Math.imul(cursor^cursor>>>15,1|cursor);t=t+Math.imul(t^t>>>7,61|t)^t;
                  const rl=0.85+(((t^t>>>14)>>>0)*2.3283064365386963e-10)*0.15;
                  d=(mv.base*cr*rl)|0;if(d<1)d=1;if(normPwr!==1){d=(d*normPwr+.5)|0;if(d<1)d=1}
                }else{ebCur571[0]=cursor;d=bossRollMulti571(mv,normPwr,aHp[ti]);cursor=ebCur571[0]}
                if(d>0){
                  calm=0;aHp[ti]-=d;
                  if(aHp[ti]<=0){if(aSt[ti]===5)anyPara--;aHp[ti]=0;aliveN--}
                  else{
                    if(aSt[ti]===4&&mv.isFire)aSt[ti]=0;
                    if(live&&moveRules736.cure736(mv.key,aSt[ti])){if(aSt[ti]===5)anyPara--;aSt[ti]=aBit[ti]=aSlp[ti]=0}
                    if(mv.stCode){
                      ebCur571[0]=cursor;
                      let sc=mv.stCode;
                      if(sc===7)sc=(bossU32_571()*2.3283064365386963e-10)<1/3?1:(bossU32_571()<2147483648?5:4);
                      const sr=aSR[ti],res=sc>=3&&sc<=5?(sr<3?UG_SR_RES[sr]:0.25):1;
                      if((bossU32_571()*2.3283064365386963e-10)*100<mv.stCh*res&&(sc===6?aCnf[ti]===0:(aSt[ti]===0&&!(tAl.aImm&(1<<sc))))){
                        if(sc===6)aCnf[ti]=2+((bossU32_571()*2.3283064365386963e-10*4)|0);
                        else{aSt[ti]=sc;aBit[ti]=0;if(aSt[ti]===5)anyPara++;if(aSt[ti]===3)aSlp[ti]=1+((bossU32_571()*2.3283064365386963e-10*3)|0);if(aSt[ti]>=3&&aSt[ti]<=5)aSR[ti]++}
                      }
                      cursor=ebCur571[0];
                    }
                  }
                }
              }
            }
          }
          if(bSt!==0&&bHp>0&&aliveN>0){
            if(bSt===5){if(bBit>=(bCap>0?bCap:3)){bSt=0;bBit=0;bCap=0}}
            else if(bSt===1||bSt===2){calm=0;bHp=Math.max(limit,bHp-bHurtDmg);if(bHp<=0){won=1;break}if(++bBit>=4){bSt=0;bBit=0}}
          }
        }
        // The original face takes the hit AND counters. The next action,
        // even in this same turn, sees the new Judgment and immunities.
        if(limit&&bHp<=limit){
          const next=faces[order[++phase]];
          allies=next.allies;bImm=next.imm;burstPool=next.pool;limit=cfg.limits[phase];
        }
      }
      if(bHp>0&&aliveN>0){
        if(bLockCd>0)bLockCd--;
        if(++calm>8||turn>200){
          if(!isElite){
            let left=0;
            for(let i=0;i<K;i++)if(aHp[i]>0)left+=aHp[i];
            if(left/partyHp>bHp/bMaxHp)won=1;
          }
          break;
        }
      }
    }
    ran++;totalTurns+=turn;
    if(won){wins++;winSteps+=steps;dealtSum+=1}
    else {lossSteps+=steps;dealtSum+=(bMaxHp-bHp)/bMaxHp}
    state.cursor=cursor;
    return won;
  }
  for(let run=ran;run<N;run++){
    if(C.tick&&(run&63)===63)C.tick();
    const won=battle(run,allies,bImm,burstPool);
    const cursor=state.cursor;
    if(checks&&(ran&15)===0)checks[ran>>4]=wins;
    if(subKey&&(ran&7)===0&&(ran===64||ran===96||ran===160||ran===192||ran===200||ran===320||ran===400||ran===800))saveSubCkpt571(subKey,ran,wins,dealtSum,totalTurns,winSteps);
    if(raidKey&&(ran===24||ran===32||ran===64||ran===128||ran===160||ran===320))parts=state.parts=saveRaidCkpt571(raidKey,parts,ran,ran,wins,dealtSum,totalTurns,winSteps,cursor,checks);
    if(hasFloor){
      if(!won&&(wins+N-ran)<floorNeed){if(raidKey)parts=state.parts=saveRaidCkpt571(raidKey,parts,'cut',ran,wins,dealtSum,totalTurns,winSteps,cursor,checks);state.cut=true;return}
      if(ran>=16&&(ran&15)===0){const zEff=ran<32?zc+0.4:zc;if(wins/ran+zEff*Math.sqrt(floorVar/ran)<floorWin){if(raidKey)parts=state.parts=saveRaidCkpt571(raidKey,parts,'cut',ran,wins,dealtSum,totalTurns,winSteps,cursor,checks);state.cut=true;return}}
    }
  }
  state.wins=wins;state.dealtSum=dealtSum;state.ran=ran;state.totalTurns=totalTurns;state.winSteps=winSteps;state.lossSteps=lossSteps;
}
// One slot occurs in many competing teams. Reuse its serialized combat key,
// checking resolved values (including borrowed bonuses and move bans) on every use.
const bossParts590=new WeakMap();
function bossPart590(m,sh){
  const o=m._o||EMPTY_O,id=m.i,lv=o.level??m.l,rk=o.rank??m.r,s=m.s?1:0,
    bonus=battleBonus472(m,sh),taste=tasteSig(m.taste),mult=o.taste||'',ban=m.b?.length?m.b.join('/'):'';
  const hit=bossParts590.get(m);
  if(hit&&hit.id===id&&hit.lv===lv&&hit.rk===rk&&hit.s===s&&hit.bonus===bonus&&
     hit.taste===taste&&hit.mult===mult&&hit.ban===ban)return hit.key;
  const key=id+','+lv+','+rk+','+s+','+bonus+','+taste+','+mult+','+ban;
  bossParts590.set(m,{id,lv,rk,s,bonus,taste,mult,ban,key});
  return key;
}
// Adventure evaluates only the first Arceus, independently of the
// auto-switch preference. The party entered already, so its aura stays put.
function bossFace736(m,sh,cfg){
  const faces=sh.god736?.faces;
  if(!faces?.length||dailyGuest505(m)||m.godAway736)return m;
  const same=x=>String(x.u)===String(m.u);
  const own=faces.find(same);
  if(!own||!!own.s!==!!m.s)return m;
  const candidates=faces.filter(x=>!same(x)&&!!x.s===!!m.s&&!!x.link89===!!own.link89&&
    !x.godAway736&&D.bloc.sp[x.i]);
  if(!candidates.length)return m;
  const score=x=>{
    const a=compileAlly(x,sh,cfg);
    const at=(mv,src,dst,ty,lv,goal)=>{
      if(!mv.pow||!mv.eff)return 0;
      const power=mv.conditional736?.dyn===9?20:mv.pow;
      const base=(2*lv/5+2)*power*(mv.phys?src.atk:src.spa)/Math.max(1,mv.phys?dst.def:dst.spd)/50+2;
      const boost=mv.tl?1:(ty.includes(mv.type)?1.5:1)*wxMult(cfg.wx??cfg.weather,cfg.night,mv.type,cfg.raidTypes);
      return Math.max(1,Math.floor(base*boost*mv.eff*ugGaps[100+lv-goal]*.925))*mv.acc/100;
    };
    return switchRatio736(a.maxHp,cfg.bMaxHp,
      at(a.aBest[0],a.aStats,cfg.bStats,a.aTy,a.lv,cfg.bLv),
      at(a.bBest[0],cfg.bStats,a.aStats,cfg.bTy,cfg.bLv,a.lv));
  };
  return pickGod736(m,m,candidates,score);
}
function engBossWin(bid,team,sh,n=SIMN,opt=null,floorWin=null,zc=3.5,sure=false){
  if(C.tick)C.tick();
  const bi=C.bossIdx(bid);if(!team||!team.length)return {win:0,dealt:0};
  const shx=typeof sh?.bonus==='function'?sh:(sh&&typeof sh==='object'?{...sh,bonus:EMPTY_SH.bonus}:EMPTY_SH);
  const cfg=bossModeCfg(bid,bi,team,opt,shx);
  if(client640&&bid!==493&&shx.god736?.faces?.length){
    const slot=team.findIndex(m=>isArceus736(m.i)&&!dailyGuest505(m));
    if(slot>=0){
      const selected=bossFace736(team[slot],shx,cfg);
      if(selected!==team[slot]){team=team.slice();team[slot]=selected}
    }
  }
  const normPwr=cfg.normPwr??cfg.pwr;
  const N=Math.max(1,Math.min(n||SIMN,ENG_MAX_N));
  const K=team.length;
  const rawParts=new Array(K);
  for(let i=0;i<K;i++)rawParts[i]=bossPart590(team[i],shx);
  // Non-daily 6v1 boss battles are completely slot-order invariant. Canonicalize
  // ally ordering so permutations hit cache and yield identical outcomes.
  const isDailyOrder=!!(opt?.daily472||opt?.dailyPair||(!cfg.z&&bid!==493&&bid<=721&&(!D.boss?.kind?.[bid]||D.boss.kind[bid]==='raid')));
  let simTeam=team,perm=null,tKey;
  if(!isDailyOrder&&K>1){
    let sorted=true;
    for(let i=1;i<K;i++)if(rawParts[i]<rawParts[i-1]){sorted=false;break}
    if(!sorted){
      // Stable insertion sort for at most six keys, retaining the inverse
      // permutation for per-slot damage and moves.
      const order=new Array(K);
      for(let i=0;i<K;i++){
        const part=rawParts[i];let j=i;
        while(j>0&&rawParts[j-1]>part){rawParts[j]=rawParts[j-1];order[j]=order[j-1];j--}
        rawParts[j]=part;order[j]=i;
      }
      perm=order;simTeam=new Array(K);
      for(let i=0;i<K;i++)simTeam[i]=team[order[i]];
      tKey=rawParts.join(';');
    }else tKey=rawParts.join(';');
  }else tKey=rawParts.join(';');
  const seed=opt?.trialSeed??20261210;
  // This report needs all failed actions. Prefix caches only store winning actions.
  const timed=!!opt?.lossSteps667;
  const context=(timed?'timed|':'')+seed+cfg.ctxMid579;
  const mk=context+N+'|'+tKey;
  const cached=engWinMemo.get(mk);if(cached){engWinMemo.delete(mk);engWinMemo.set(mk,cached);return perm?remapBossRes571(cached,perm,K):{...cached}}
  // Exact smaller-N hit from a previously completed larger run's checkpoint.
  const subKey=context+tKey;
  const needDmg=!timed&&!!(cfg.z?.mg&&(seed===7353323||seed===9713291));
  if(!timed&&!needDmg&&floorWin==null&&BOSS_CKPT571.has(N)){
    const sub=bossSubCkpt571.get(subKey)?.get(N);
    if(sub){
      const result={win:sub.wins/sub.ran,dealt:sub.dealtSum/sub.ran,samples:sub.ran,
        trial:{wins:sub.wins,n:sub.ran,...(sub.wins?{meanWinSteps:sub.winSteps/sub.wins}:{}),meanTurns:sub.totalTurns/sub.ran,...(cfg.z?.mc?{turns:sub.totalTurns/sub.ran,weather:cfg.weather,
          moves:simTeam.map(m=>{const a=compileAlly(m,shx,cfg).aBest[0];return {id:m.i,key:a.key,type:a.type,eff:a.eff}})}:{}),aura:cfg.aura??(cfg.z&&!cfg.isElite?C.auraOf(team):cfg.dailyAura??1),hp:cfg.bMaxHp}};
      engWinMemo.set(mk,result);if(engWinMemo.size>BOSS_MEMO_MAX)engWinMemo.delete(engWinMemo.keys().next().value);
      return perm?remapBossRes571(result,perm,K):{...result};
    }
  }
  // A pruning decision only applies to the identical comparison. Never use
  // it as a completed win rate or across different pruning thresholds.
  const cutKey=floorWin!=null?mk+'|'+floorWin+'|'+zc:null;
  if(cutKey&&cutMemo.has(cutKey))return {win:-1,dealt:0,cut:true};
  const allies=new Array(K);
  // The health denominator is fixed at entry. Rage uses the live count.
  let partyHp=0;
  for(let i=0;i<K;i++){
    const ally=allies[i]=compileAlly(simTeam[i],shx,cfg);
    partyHp+=ally.maxHp;
  }
  const burstPool=buildBossBurstPool(cfg,allies);
  const bImm=statusMask455(cfg.bTy);
  const bConfSelf=Math.max(1,Math.floor((2*cfg.bLv/5+2)*40*cfg.bStats.atk/Math.max(1,cfg.bStats.def)/50+2));
  const bHurtDmg=Math.max(1,Math.floor(cfg.bMaxHp/cfg.hurtDiv));

  // A rejected or screened candidate can be requested again at a higher N or
  // stricter floorWin (e.g. bossPlan passes or bossPlan -> bossUps). Reuse the
  // exact stream prefix for all default-seed bosses, never partial estimates.
  const raidKey=!timed&&opt?.trialSeed==null?context+tKey:null;
  // Count direct damage on the two final replay streams, without extra
  // battles or random draws. Overkill, self-hits and status ticks stay out.
  const damage=needDmg?new Float64Array(K):null;
  let prefix,parts=raidKey&&raidPrefix440.get(raidKey);
  if(parts)for(const p of parts.values())if(p.ran<=N&&(!prefix||p.ran>prefix.ran))prefix=p;
  if(!timed&&N>24)for(const k of screenSizes212){
    if(k>=N)continue;
    if(prefix&&prefix.ran>=k)break;
    const record=engWinMemo.get(context+k+'|'+tKey);
    if(!record||!screening.has(record))continue;
    prefix=screening.get(record);
    break;
  }
  if(prefix&&floorWin!=null){
    if(prefix.wins+N-prefix.ran<floorWin*N-1e-9){if(cutMemo.size>=BOSS_MEMO_MAX)cutMemo.delete(cutMemo.values().next().value);cutMemo.add(cutKey);return {win:-1,dealt:0,cut:true}}
    const variance=Math.max(floorWin*(1-floorWin),0.02);
    for(let i=16;i<=prefix.ran;i+=16){
      const zEff=i<32?zc+0.4:zc;
      if(prefix.checks[i>>4]/i+zEff*Math.sqrt(variance/i)<floorWin){if(cutMemo.size>=BOSS_MEMO_MAX)cutMemo.delete(cutMemo.values().next().value);cutMemo.add(cutKey);return {win:-1,dealt:0,cut:true}}
    }
  }
  const checks=raidKey||!timed&&screenSizes212.includes(N)?new Uint16Array((N>>4)+1):null;
  if(checks&&prefix)checks.set(prefix.checks);
  // With distinct speeds and no paralysis, initiative jitter cannot
  // change the order. Advance the identical stream without sorting.
  const initiative=K<=6?ebInit571:new Int32Array(K+1),speeds=K<=6?ebSpd571:new Float64Array(K+1);
  for(let i=0;i<K;i++){initiative[i]=i;speeds[i]=allies[i].spe}
  initiative[K]=K;speeds[K]=cfg.bStats.spe;
  for(let i=1;i<=K;i++){const id0=initiative[i],sp0=speeds[id0];let j=i-1;while(j>=0&&speeds[initiative[j]]<sp0){initiative[j+1]=initiative[j];j--}initiative[j+1]=id0}
  let distinct=true;
  for(let i=1;i<=K;i++)if(speeds[initiative[i-1]]-speeds[initiative[i]]<=.0001){distinct=false;break}

  const state={wins:prefix?prefix.wins:0,dealtSum:prefix?prefix.dealtSum:0,ran:prefix?prefix.ran:0,totalTurns:prefix?prefix.totalTurns:0,winSteps:prefix?.winSteps||0,cursor:prefix?prefix.cursor:seed|0,parts,cut:false};
  if(cfg.faces)state.faces=cfg.faces.map((face,i)=>{
    if(!i)return {allies,imm:bImm,pool:burstPool};
    const row=simTeam.map(m=>compileAlly(m,shx,face));
    return {allies:row,imm:statusMask455(face.bTy),pool:buildBossBurstPool(face,row)};
  });
  bossRunTrials571(allies,K,N,seed,cfg,bImm,bConfSelf,bHurtDmg,partyHp,burstPool,initiative,distinct,damage,checks,floorWin,zc,raidKey,!timed&&!damage&&N>64?subKey:null,state);
  if(state.cut){if(cutMemo.size>=BOSS_MEMO_MAX)cutMemo.delete(cutMemo.values().next().value);cutMemo.add(cutKey);return {win:-1,dealt:0,cut:true}}
  const {wins,dealtSum,ran,totalTurns,winSteps,cursor}=state;
  // A completed estimate must use all requested (capped) trials. Candidate
  // pruning above may return cut:true, but never caches a partial estimate.
  const result={win:wins/ran,dealt:dealtSum/ran,samples:ran,
    trial:{wins,n:ran,...(wins?{meanWinSteps:winSteps/wins}:{}),meanTurns:totalTurns/ran,...(cfg.z?.mc?{turns:totalTurns/ran,weather:cfg.weather,
      moves:allies.map(a=>{const m=a.aBest[0];return {id:a.id,key:m.key,type:m.type,eff:m.eff}})}:{}),aura:cfg.aura??(cfg.z&&!cfg.isElite?C.auraOf(team):cfg.dailyAura??1),hp:cfg.bMaxHp}};
  if(timed)result.trial.lossSteps=state.lossSteps;
  if(damage)result.damage=Array.from(damage,(d,i)=>d+(prefix?.damage?.[i]||0));
  if(checks&&N<ENG_MAX_N)screening.set(result,{ran,wins,dealtSum,totalTurns,winSteps,cursor,checks,damage:result.damage});
  engWinMemo.set(mk,result);if(engWinMemo.size>BOSS_MEMO_MAX)engWinMemo.delete(engWinMemo.keys().next().value);
  return perm?remapBossRes571(result,perm,K):{...result}}

// Fallback (Tier B, when D.bloc/D.moves are not loaded): still fixes boss rank/shiny, player fightRank, taste, aura, and boss.json def calibration!
const unitOf=(m,bi,sh,o)=>{const r=D.boss&&D.boss.cand&&D.boss.cand[m.i];if(!r||bi<0||!r[bi])return null;
  const ov=o||m._o||{};const x=zoneMode().get(bi);const tier=x&&x.tier||0;
  const rk0=Math.min(5,Math.max(0,Math.floor(+(ov.rank??m.r)||0)));
  const fRk=tier&&rk0>tier?tier+(rk0-tier)*0.1:rk0;
  const lv=ov.level??m.l??100;
  const s=(Math.floor(2*100*lv/100)+5)/205*(1+(m.s?sh.bonus(m):0))*Math.pow(1.15,fRk);
  const [of,df]=r[bi];
  const rec=D.taste&&D.taste.by&&D.taste.by[m.i]&&D.taste.by[m.i].up;
  let tm=1;if(m.taste&&rec)tm=tasteMultOf(m,rec,ov);else if(ov.taste)tm=ov.taste;
  return {off:of*s*tm,def:df*s*s}};
const unitsOf=(team,bi,sh,bid=D.boss?.bosses?.[bi])=>{
  if(bid!=null&&canEngSim(+bid)&&team.every(m=>D.bloc.sp[m.i])){
    const out=[];
    for(const m of team){const u=engUnitOf(m,+bid,bi,sh);if(u)out.push(u)}return out}
  const x=zoneMode().get(bi);const A=x&&x.aura?C.auraOf(team):1;
  const bRank=x&&x.bRank||0,bShiny=!!(x&&x.bShiny),B=(1+(x?.chroma&&!legacyBoss677?0.15:bShiny?0.1:0))*Math.pow(1.15,bRank);
  const z=bid!=null?LZT[bid]:null;const defCal=z&&z.n&&z.n[1]>0?(2.5/(0.925*(1+0.5/24))/basePower677(z)):1;
  const hs=(x?x.hs:1)*A*B*B,ps=(x?x.ps:1)*A*A*B;
  const out=[];for(const m of team){const u=unitOf(m,bi,sh);if(u)out.push({off:u.off/hs,def:u.def*defCal/ps})}return out};
C.unitsOf=unitsOf;
C.dailyStrength472=(m,bid,sh)=>{
  const u=engUnitOf(m,+bid,-1,sh,{dailyPair:true});
  return u?u.off*Math.min(1,u.def):0;
};
C.bossWin=(bid,team,sh,n,opt,floorWin,zc,sure)=>{const id=+bid;
  const rule=opt?.daily472?C.BOSSRULE.daily:LZT[id]?.mg||zoneMode().get(zoneIndex736(id))?.tier?C.BOSSRULE.elite:C.BOSSRULE.plain;
  if(client640&&team?.length){
    if(id===493){
      const reason=C.worldIssue736(id,zoneMode().get(zoneIndex736(id))?.tier,team);
      if(reason)return {invalid:true,win:0,dealt:0,reason};
    }
    if(team.some(m=>m.godAway736))return {invalid:true,win:0,dealt:0,reason:'同色阿尔宙斯正在地下派遣'};
  }
  if(!team?.length||team.length>6||!C.teamLegal(opt?.daily472?team.filter(m=>!m.npc):team,rule))return {invalid:true,win:0,dealt:0};
  if(canEngSim(id)&&team&&team.length&&team.every(m=>D.bloc.sp[m.i]))return engBossWin(id,team,sh,n,opt,floorWin,zc,sure);
  if(D.bloc||D.moves)return {invalid:true,reason:'missing-combat-data'};
  const bi=C.bossIdx(id);if(bi<0)return {win:0,dealt:0};
  return C.bossSim(unitsOf(team,bi,sh),n)};
// Public Adventure: ACTION_MS=2800, SPEED_PACE[4]=2.5. Visible animations,
// entry and wall-clock delays vary. Report a normalized estimate only.
// A percentage rounded for display cannot certify an undefeated team. The
// list, detail and cache must agree on what constitutes a completed trial.
C.bossTrial674=p=>{
  const t=p?.trial;
  return Number.isSafeInteger(t?.n)&&t.n>0&&Number.isSafeInteger(t.wins)&&t.wins>=0&&t.wins<=t.n&&
    t.wins/t.n===p.win?t:null;
};
C.bossCached674=(job,snap,r)=>{
  if(job.size!==6||!['boss','bossAlt'].includes(job.k)||!C.isZoneBoss671(job.bid))return true;
  if(r.quick||r.first||r.partial||r.stale||r.invalid||r.cut)return false;
  if(r.none&&!r.team?.length)return true;
  if(!Array.isArray(r.team)||!r.team.length||r.team.length>6||!C.bossTrial674(r))return false;
  const ids=new Set(r.team.map(String)),view=C.bossRoster670(snap,job.bid);
  if(ids.size!==r.team.length||view.pending)return false;
  for(const id of ids)if(!view.byUid.has(id)&&(job.k==='bossAlt'||!view.returning.has(id)))return false;
  return true;
};
C.bossTime514=(res,speed=1)=>{
  const t=res?.trial;
  if(!t||res.cut||res.invalid||!(t.wins>0)||!Number.isFinite(t.meanWinSteps)||t.meanWinSteps<=0)return null;
  return t.meanWinSteps*2800/(speed===4?2.5:1);
};
C.bossDuration782=(res,fights=1,speed=4)=>{
  const n=Number(fights),ms=C.bossTime514(res,speed);
  return ms!=null&&Number.isFinite(n)&&n>=0?ms*n/1000:null;
};
C.bossClock782=seconds=>{
  const n=Number(seconds);
  if(!Number.isFinite(n)||n<0)return '';
  if(n<60)return Math.max(1,Math.ceil(n))+' 秒';
  const minutes=n/60;
  if(minutes<60)return Math.ceil(minutes)+' 分钟';
  const hours=minutes/60;
  return hours<10?hours.toFixed(1)+' 小时':Math.ceil(hours)+' 小时';
};
// One throw per win. Never run a squad search on a map repaint.
C.legendEta758=(s,id,shiny,plan)=>{
  const P=G.PCP;
  if(!s?.client640||s.bossN==null||!LZT[id]||+id===493||LZT[id].mc||LZT[id].mg||P.roamTarget222?.(s,id))return '';
  const berry=!shiny&&P.huntActive(s,'capture',Date.now());
  const mult=berry?.key==='golden-razz-berry'?1.5:berry?.key==='razz-berry'?1.25:1;
  const tries=shiny?0:P.legendThrows(s,id);
  if(tries==null)return '';
  const f=P.bossForecast736(s,{mode:shiny?'fixed':'legend',tries,mult});
  if(!f)return '';
  const n=f.first;
  if(!n)return f.limit+' 球内未中';
  let text=(shiny?'异色 ':'')+(f.base!==n?'果效持续 ':'')+'还需 '+n+' 胜（第 '+n+' 球）';
  if(f.base!==n)text+=' · 无果'+(f.base?'第 '+f.base+' 球':f.limit+' 球内未中');
  const t=C.bossTrial674(plan);
  if(!t||plan.quick||plan.partial||plan.first||plan.stale||plan.invalid||plan.cut||plan.err)return text+' · 待配队估时';
  if(!t.wins)return text+' · 推荐队模拟未胜';
  const fights=n/plan.win,ms=C.bossTime514(plan,4);
  const exact=plan.win===1||Number.isFinite(t.lossSteps)&&t.lossSteps>0;
  const seconds=ms*(exact?n:fights)/1000+(plan.win<1&&exact?n*t.lossSteps/t.wins*1.12:0);
  text+=' · 推荐队约 '+Math.ceil(fights)+' 场';
  if(ms)text+=' · 4×约 '+(seconds<60?Math.ceil(seconds)+' 秒':seconds<3600?Math.ceil(seconds/60)+' 分钟':(seconds/3600).toFixed(1)+' 小时')+(exact?'':'（按胜场用时）');
  return text;
};
C.bossPerfect514=(r,n=r?.trial?.n)=>Number.isSafeInteger(n)&&n>0&&r?.win===1&&
  r.trial?.n===n&&r.trial.wins===n&&C.bossTime514(r)!=null;
C.bossPace514=r=>C.bossPerfect514(r)?' · 4×约 '+(C.bossTime514(r,4)/1000).toFixed(1)+'秒':'';
C.bossFaster514=(next,old,n=ENG_MAX_N)=>C.bossPerfect514(next,n)&&C.bossPerfect514(old,n)&&
  next.trial.meanWinSteps<old.trial.meanWinSteps;
// A speed comparison is meaningful only for complete, equally sized samples.
// Render at the precision actually used for the decision.
C.bossRace647=(before,after,agreed=true)=>{
  if(!C.bossPerfect514(before)||![ENG_MAX_N,2*ENG_MAX_N].includes(before.trial.n)||!C.bossPerfect514(after,before.trial.n))return '';
  const a=C.bossTime514(before,4)/1000,b=C.bossTime514(after,4)/1000,d=a-b;
  const amount=Math.abs(d)<.1?'不到 0.1':Math.abs(d).toFixed(1);
  const gain=d===0?'用时相同':d<0?'原队快 '+amount+' 秒':agreed?'每场省 '+amount+' 秒':'两轮没有一致提速';
  return '各 '+before.trial.n+' 场全胜 · 4×约 '+a.toFixed(1)+' → '+b.toFixed(1)+' 秒 · '+gain;
};
// Rank by wins and clear time. Automatically replacing a complete team
// additionally requires two independent replays to agree on the gain.
C.bossUpgrade514=(next,old)=>{
  const n=2*ENG_MAX_N;
  const valid=r=>!r?.invalid&&!r?.cut&&r?.trial?.n===n&&Number.isInteger(r.trial.wins)&&
    r.trial.wins/n===r.win&&Array.isArray(r.streams)&&r.streams.length===2&&
    r.streams.every(v=>Number.isFinite(v)&&v>=0&&v<=1&&Math.abs(v*ENG_MAX_N-Math.round(v*ENG_MAX_N))<1e-8)&&
    Math.round((r.streams[0]+r.streams[1])*ENG_MAX_N)===r.trial.wins;
  if(!valid(next)||!valid(old))return false;
  if(C.bossFaster514(next,old,n)){
    const timed=r=>Array.isArray(r.stepStreams)&&r.stepStreams.length===2&&
      r.stepStreams.every(v=>Number.isFinite(v)&&v>0)&&
      Math.abs((r.stepStreams[0]+r.stepStreams[1])/2-r.trial.meanWinSteps)<1e-9;
    return timed(next)&&timed(old)&&next.stepStreams.every((v,i)=>v<old.stepStreams[i]);
  }
  return (next.trial.wins-old.trial.wins)*100>=2*n&&next.streams.every((v,i)=>v>old.streams[i]);
};
// Rows are already sorted by expected contribution. Keep small lists exhaustive.
// For large lists reserve specialist slots before filling the 24 replay slots.
function loanShortlist590(rows){
  if(rows.length<=32)return rows;
  const keep=new Set(rows.slice(0,4)),tiers=new Set();
  let counter,runner,status,secondStatus,power,secondPower;
  for(const row of rows){
    const {guest:m,unit}=row,tier=m.statMult??1;
    if(m.selected||!tiers.has(tier)){keep.add(row);tiers.add(tier)}
    // engUnitOf already applied move bans, immunity, weather and elite resistance.
    if(unit.eff>1){
      if(!counter||unit.eff>counter.unit.eff){runner=counter;counter=row}
      else if(!runner||unit.eff>runner.unit.eff)runner=row;
    }
    if(unit.status>0){
      if(!status||unit.status>status.unit.status){secondStatus=status;status=row}
      else if(!secondStatus||unit.status>secondStatus.unit.status)secondStatus=row;
    }
    const s=D.bloc.sp[m.i][0];
    row.power=(s[0]+s[1]+s[2]+s[3]+s[4]+s[5])*(m.l??100)*(rankMult[m.r]??1)*(1+battleBonus472(m));
    if(!power||row.power>power.power){secondPower=power;power=row}
    else if(!secondPower||row.power>secondPower.power)secondPower=row;
  }
  for(const row of [counter,runner,status,secondStatus,power,secondPower])if(row)keep.add(row);
  for(let i=0;keep.size<24;i++)keep.add(rows[i]);
  return rows.filter(row=>keep.has(row));
}
// A voluntary friendship option uses only the five or six owned starters.
// Both the five alone and the six with one guest must pass two complete replays.
C.friendTeam746=(bid,base,offers,rule,input,regular,replay,canReplay)=>{
  const zone=LZT[+bid],mode=C.zoneInfo(bid);
  if(!zone||zone.wb||zone.mc||zone.ne||zone.mg||zone.rm||+bid===493||mode?.tier||mode?.chroma||rule?.elite||
     input?.zone!==+zone.z||!Array.isArray(input.eligible)||![5,6].includes(base?.length)||
     !D.species?.sp||!D.bloc?.sp)return null;
  const family=i=>D.species.sp[i]?.b||i,foe=family(+bid);
  const legal=m=>m&&m.u!=null&&Number.isInteger(m.i)&&D.bloc.sp[m.i]&&family(m.i)!==foe;
  if(!base.every(m=>legal(m)&&!m.borrowed)||!C.teamLegal(base,rule))return null;
  const quotas=new Map(input.eligible.filter(x=>x&&Number.isInteger(x.used)&&x.used>=0&&x.used<3).map(x=>[x.u,x.used]));
  const current=offers.find(m=>regular.includes(m.u))?.group;
  const guests=offers.filter(m=>legal(m)&&m.borrowed===true&&m.statMult===1&&!C.isLegend(m.i)&&quotas.has(m.u))
    .sort((a,b)=>Number(a.group===current)-Number(b.group===current)||quotas.get(a.u)-quotas.get(b.u));
  if(!guests.length)return null;
  function check(team){
    const ids=team.map(m=>m.u);
    if(!canReplay(ids))return null;
    const r=replay(ids,team),t=r?.trial;
    if(t?.n!==4000||!Number.isInteger(t.wins)||t.wins<3998||t.wins>4000||
       !Array.isArray(r.streams)||r.streams.length!==2||!r.streams.every(v=>v===1||v===1999/2000)||
       Math.round(2000*(r.streams[0]+r.streams[1]))!==t.wins)return null;
    return {ids,wins:t.wins,steps:t.meanWinSteps};
  }
  const five=[];
  for(let j=5;j>=(base.length===5?5:0);j--){
    const t=base.filter((_,i)=>i!==j);
    if(!guests.some(m=>C.canAdd(t,m,rule)))continue;
    const r=check(t);
    if(r)five.push({...r,t});
    if(r?.wins===4000&&guests.every(m=>C.canAdd(t,m,rule)))break;
  }
  five.sort((a,b)=>b.wins-a.wins||a.steps-b.steps);
  for(const m of guests){
    const row=five.find(({t})=>C.canAdd(t,m,rule));
    if(!row)continue;
    const six=check([...row.t,m]);
    if(six)return {team:six.ids,borrowed:m.u,fiveWins:row.wins,wins:six.wins,n:4000};
  }
  return null;
};
// Anonymous, request-local comparison. Caller sets tiers and shiny context as for bossPlan.
C.friends472=(bid,own,offers,sh,rule,base,deadline582=0,pace=null)=>{
  const id=+bid,bi=C.bossIdx(id);
  if(!canEngSim(id)||!D.species?.sp||!Array.isArray(own)||!Array.isArray(base)||base.length<5||base.length>6)return null;
  rule=rule||((LZT[id]?.mg||C.zoneInfo(id)?.tier)?C.BOSSRULE.elite:C.BOSSRULE.legend);
  const family=i=>D.species.sp[i]?.b||i,foe=family(id);
  const valid=m=>m&&['string','number'].includes(typeof m.u)&&String(m.u).length&&
    Number.isInteger(m.i)&&D.bloc.sp[m.i]&&m.i!==id&&family(m.i)!==foe;
  const pool=new Map();
  for(const m of own)if(valid(m)&&!m.borrowed&&!pool.has(String(m.u)))pool.set(String(m.u),m);
  const start=base.map(u=>pool.get(String(u)));
  if(!start.every(Boolean)||!C.teamLegal(start,rule))return null;
  const run=(t,n,trialSeed)=>{
    const memo=pace?.screenMemo;
    if(!memo)return C.bossWin(id,t,sh,n,{trialSeed});
    const key=JSON.stringify([n,trialSeed,...t.map(m=>String(m.u))]);
    if(!memo.has(key))memo.set(key,C.bossWin(id,t,sh,n,{trialSeed}));
    return memo.get(key);
  };
  const n=512,seed=47201,initial=run(start,n,seed);
  if(initial.invalid||!Number.isFinite(initial.win))return null;
  const result={team:start.map(m=>m.u),win:initial.win,baseWin:initial.win,trial:initial.trial,baseTrial:initial.trial,borrowed:null,n,seed,screened:0,eligible:0,checked:0};
  if(!offers?.length)return result;
  const score=x=>x.off*Math.min(4,x.def)+(x.status||0)*0.4;
  const seen=new Set(pool.keys()),guests=[],equivalent=new Map();
  for(const m of offers){
    if(!valid(m)||D.species.sp[m.i]?.L||m.borrowed!==true||seen.has(String(m.u)))continue;
    seen.add(String(m.u));
    const {u,i,l,r,s,sb,taste,b,statMult}=m,guest={u,i,l,r,s,taste,sb,b:b?.length?b:undefined,statMult,borrowed:true,selected:!!m.selected};
    if(!C.canAdd([],guest,rule))continue;
    result.eligible++;
    // A single guest slot makes identical guest combat stats interchangeable.
    // Never merge the caller's roster, permissions or daily quota across owners.
    const key=JSON.stringify([i,l,r,!!s,s?borrowedShinyBonus559(guest):0,tasteSig(taste),b?.length?b:[],statMult??1]);
    const copy=equivalent.get(key);
    if(copy){copy.count++;if(guest.selected&&!copy.guest.selected)copy.guest=guest;continue}
    const unit=engUnitOf(guest,id,bi,sh);
    const row={guest,unit,v:score(unit),count:1,power:0};
    equivalent.set(key,row);guests.push(row);
  }
  if(!guests.length)return result;
  // With exactly five legal owners the only refill is a permutation of
  // those five and the guest. A zone battle canonicalizes that order.
  const fixedFive=LZT[id]&&start.length===5&&pool.size===5;
  const ranked=fixedFive?null:Array.from(pool.values(),m=>({m,v:score(engUnitOf(m,id,bi,sh))})).sort((a,b)=>b.v-a.v);
  const trials=[];
  function screen(t,guest){
    if(t.length!==6||!C.teamLegal(t,rule))return;
    const q=run(t,48,47202);
    if(!q.invalid)trials.push({t,guest,win:q.win,dealt:q.dealt,trial:q.trial});
  }
  guests.sort((a,b)=>b.v-a.v);
  const activeGuests=loanShortlist590(guests);
  const softStop582=deadline582>0?deadline582-2200:0;
  for(let k=0;k<activeGuests.length;k++){
    const {guest,count}=activeGuests[k],before=trials.length;
    if(softStop582&&k>=6&&!guest.selected&&Date.now()>=softStop582){
      if(pace)pace.limited=true;
      continue;
    }
    if(k<4||start.length===5){
      for(let j=start.length===5?5:0;j<6;j++){
        const t=start.slice();t[j]=guest;screen(t,guest);
      }
    }
    if(fixedFive){
      if(trials.length!==before)result.checked+=count;
      continue;
    }
    // A guest can conflict with several starters. Refill from the entire roster.
    const t=[guest];
    for(const {m} of ranked){
      if(C.canAdd(t,m,rule))t.push(m);
      if(t.length===6)break;
    }
    // Each guest UID is unique. Only its slot-zero substitution can be the
    // same ordered team as its greedy refill.
    const first=trials[before]?.t;
    let repeated=first&&first[0]===guest&&first.every((m,j)=>m===t[j]);
    // The zone simulator sorts the same six members before combat. A
    // differently ordered refill must not displace another candidate.
    if(!repeated&&LZT[id]&&t.length===6){
      for(let i=before;i<trials.length;i++)if(trials[i].t.every(m=>t.includes(m))){repeated=true;break}
    }
    if(!repeated)screen(t,guest);
    // A greedy refill can be blocked by a mutually exclusive form.
    if(trials.length===before&&start.length===6)for(let j=0;j<6&&trials.length===before;j++){
      const candidate=start.slice();candidate[j]=guest;screen(candidate,guest);
    }
    if(trials.length!==before)result.checked+=count;
  }
  result.screened=trials.length;
  // Keep the original three placements. A 48-fight sample can miss all
  // wins for a difficult boss. Also test the best damage dealer once.
  trials.sort((a,b)=>b.win-a.win||tempoRank514(a,b)||b.dealt-a.dealt);
  const shortlist=trials.slice(0,3);
  if(trials.length>3&&trials[0].win<1){
    const damage=trials.reduce((best,row)=>row.dealt>best.dealt?row:best);
    if(!shortlist.includes(damage))shortlist.push(damage);
  }else if(pace){
    const seen=new Set(shortlist.map(x=>x.guest.u));
    for(const row of trials){
      if(seen.size>=3||row.win!==1)break;
      if(seen.has(row.guest.u))continue;
      seen.add(row.guest.u);shortlist.push(row);
    }
  }
  for(const {t,guest} of shortlist){
    if(pace&&softStop582&&Date.now()>=softStop582){pace.limited=true;break}
    const q=run(t,n,seed);
    if(pace&&C.bossPerfect514(q,n))
      pace.teams.push({team:t.map(m=>m.u),borrowed:guest.u,steps:q.trial.meanWinSteps});
    if(!q.invalid&&(result.team.length<6||q.win>result.win||C.bossFaster514(q,result,n))){
      result.team=t.map(m=>m.u);result.win=q.win;result.trial=q.trial;result.borrowed=guest.u;
    }
  }
  return result;
};
C.savedZoneEstimate=(bid,snap,sh,recommended,elite)=>{
  const zone=LZT[bid];if(!zone||snap.linkSide)return null;
  const saved=zoneSaved507(snap,bid);
  if(saved?.length>6)return null;
  let team=C.zoneTeam164(snap,saved||[],bid,elite||0);
  const fallback=!team.length;
  if(fallback){
    if(saved?.some(u=>String(u).startsWith('f:'))||snap.team?.length>6)return null;
    team=C.zoneTeam164(snap,snap.team||[],bid,elite||0);
  }
  if(!team.length||team.length>6)return null;
  const members=new Set(team.map(mon=>mon.u));
  if(team.length===recommended.length&&recommended.every(mon=>members.has(mon.u)))return null;
  try{C.setTiers(elite?snap:null,undefined,snap);
    if(!!C.zoneInfo(bid)?.tier!==!!elite)return null;
    const result=C.bossWin(bid,team,sh,2000);return result.invalid?null:{team,fallback,...result}
  }finally{C.setTiers(snap)}};
// 选队（贪心）+ 用真实引擎胜率换人爬山；只用他拥有的；返回队伍和胜率
// Assess one switch at a time. Only numerical combat inputs enter the worker.
C.skillAudit=spec=>{
  if(!spec||!Array.isArray(spec.team)||!spec.team.length)throw Error('模型不可用');
  const {team,bid,biome,limit,night,weather,mode}=spec,ug=!!biome;
  const validBid=!ug&&(typeof bid==='number'||typeof bid==='string'&&/^\s*\d+\s*$/.test(bid));
  const id=validBid?+bid:0,z=validBid?LZT[id]:null;
  const isDaily=validBid&&C.dailyBoss93(id,spec.daily472);
  const modern=spec.client640===true,legacy=!modern&&!!spec.legacyBoss677;
  const world=modern&&z?.wb?spec.world736:null;
  const sh={night:!!night,weather:ug?{}:{[id]:weather},ugLimit:limit,bonus:m=>m.bonus||0,
    client640:modern,god736:modern?spec.god736:null};
  if(modern&&team.some(m=>m?.godAway736))throw Error('同色阿尔宙斯正在地下派遣');
  if(ug){
    if(!limit||team.length>3||!C.canEngUg(biome,team)||!C.teamLegal(team,C.BOSSRULE.ug))throw Error('模型不可用');
    if(mode!=null&&(typeof mode!=='object'||mode.tier||mode.chroma))throw Error('难度未知');
  }else{
    if(!validBid||!Number.isInteger(id)||id<=0||team.length>6||!canEngSim(id)||!team.every(m=>m&&D.bloc.sp[m.i]))throw Error('模型不可用');
    if(spec.daily472&&z||!z&&!isDaily)throw Error('模型不可用');
    if(mode!=null&&(typeof mode!=='object'||Array.isArray(mode)||mode.chroma!=null&&typeof mode.chroma!=='boolean'))throw Error('难度未知');
    const hasTier=mode?.tier!=null,tier=hasTier?mode.tier:0,chroma=!!mode?.chroma;
    if(!Number.isInteger(tier)||tier<0||tier>5||chroma&&tier!==5)throw Error('难度未知');
    if(z?.mg){if(hasTier&&tier===0)throw Error('难度未知')}
    else if(z?.wb&&modern){
      if(!Number.isSafeInteger(world?.n)||world.n<=0||world.stale||world.stage!=='capture'||!(world.captureEnd>Date.now()))throw Error('世界首领进度已过期');
      if(tier&&(!world.second||!world.ready))throw Error('世界首领精英档未开放');
      const issue=C.worldIssue736(id,tier,team,world);
      if(issue)throw Error(issue);
    }else if(tier>0&&(!z||z.mc||z.wb||z.ne&&!(chroma&&driveChroma(z))))throw Error('难度未知');
  }
  const prevPanel=panelTiers,prevZMode=ZMODE,prevSig=ZMODE_SIG;
  const prevModern=client640,prev641=client641,prevLegacy=legacyBoss677,prevWorld=world736,prevWorldSig=worldSig736;
  try{
    // This synchronous comparison uses one matchup. Never rebuild every
    // other zone or leave a temporary matchup active in the shared panel.
    client640=modern;client641=modern&&spec.client641===true;legacyBoss677=legacy;world736=world;
    worldSig736=world?JSON.stringify([world.types,world.hpx,world.type,world.live]):'';
    if(modern!==prevModern)syncMoves736();
    if(ug)return runSkillAudit496(spec,sh,id,-1,false);
    const bi=zoneIndex736(id);
    const tier=mode?.tier||(z?.mg?1:0),chroma=!!mode?.chroma;
    panelTiers=null;ZMODE=new Map();ZMODE_SIG='skill|'+(client641?641:modern?640:legacy?353:354)+'|'+tier+'|'+Number(chroma)+'|'+worldSig736;
    if(z&&bi>=0){
      const scoped=battleMode496(z,tier,chroma);
      if(spec.active93)scoped.active=true;
      ZMODE.set(bi,scoped);
    }
    return runSkillAudit496(spec,sh,id,bi,isDaily);
  }finally{
    client640=prevModern;client641=prev641;legacyBoss677=prevLegacy;world736=prevWorld;worldSig736=prevWorldSig;
    if(modern!==prevModern)syncMoves736();
    panelTiers=prevPanel;ZMODE=prevZMode;ZMODE_SIG=prevSig;
  }
};
function runSkillAudit496(spec,sh,id,bi,isDaily){
  const {team,biome,start}=spec,ug=!!biome;
  const isGuest=(m,i)=>C.skillGuest93(m,i,isDaily);
  const bossOpt=isDaily?{daily472:true}:null;
  if(spec.status93&&!ug){
    // Work only on these teammates. Never touch the player's switches or the
    // roster chosen by the boss planner. The game requires a damage move.
    const cfg=bossModeCfg(id,bi,team,bossOpt,sh);
    const choices=[],active=[],open=[],general=[],restore=[],status=[];
    const damage=team.map((m,i)=>{
      if(isGuest(m,i)||m.i===132)return new Set();
      const lv=Math.max(1,Math.min(100,+m.l||1)),plan=G.PCP.plan98(m,client640),banned=new Set(m.b||[]);
      if(!plan)throw Error('缺少招式表');
      const hit=new Set(engLearnOf(m.i,lv,null).filter(([l,mv])=>l<=lv&&mv[3]>0&&!mv[5]).map(([,mv])=>mv[0]));
      if(!hit.size)return hit;
      const targets=cfg.faces||[cfg];
      const mains=new Set(targets.map(face=>compileAlly(m,sh,face).aBest[0].key));
      const learn=ENG_SM[m.i]||[],effects=new Map();
      for(let j=0;j<learn.length;j+=2)if(learn[j]<=lv){
        const [key,code,,type]=ENG_SZ[learn[j+1]];
        effects.set(key,targets.some(face=>rawEff(type,face.bTy)!==0&&!ENG_ST_IMM[code]?.some(t=>face.bTy.includes(t))));
      }
      for(const {key,name} of plan.moves){
        const enable=banned.has(key),standard=enable!==plan.target.includes(key);
        const attack=hit.has(key);
        // Older status93 callers do not accept attack changes.
        if(attack?!spec.moves440:!effects.has(key))continue;
        if(!enable&&!standard&&!(attack?mains.has(key)&&hit.size>1:effects.get(key)))continue;
        const id=choices.push({i,key,name,enable})-1;
        if(enable)open.push(id);
        if(standard)general.push(id);
        if(attack&&enable)restore.push(id);
        if(attack?enable||mains.has(key):effects.get(key)){
          active.push(id);
          if(!attack)status.push(id);
        }
      }
      return hit;
    });
    const evalTeam=(t,n,trialSeed)=>{
      const r=C.bossWin(id,t,sh,n,bossOpt?{...bossOpt,trialSeed}:{trialSeed});
      if(r.trial?.n!==n||r.invalid)throw Error('战斗复核未完成');
      return r.win;
    };
    // The last available move wins within each status class. Sleep/freeze
    // share a cooldown, confusion has a separate slot. Keep the order of the
    // surviving classes and every enabled damage move, including finishers.
    const tried=new Map(),profiles=new Map();
    function profile(m,i){
      const result=[...damage[i]].filter(key=>!m.b.includes(key));
      for(const face of cfg.faces||[cfg]){
        const skills=engStatusMoves(m.i,Math.max(1,Math.min(100,+m.l||1)),face.bTy,m.b);
        if(cfg.faces)result.push('/');
        let seen=0;
        for(let j=(skills?.length||0)-1;j>=0;j--){
          const {code,ch}=skills[j],kind=code===6?1:code===3||code===4?2:4;
          if(seen&kind)continue;
          seen|=kind;result.push(code+':'+ch);
        }
      }
      return result.join(',');
    }
    function check(list){
      const ids=[...list].sort((a,b)=>a-b),k=ids.join(',');
      if(tried.has(k))return tried.get(k);
      const t=team.map(m=>({...m,b:[...(m.b||[])]}));
      for(const id of ids){
        const {i,key,enable}=choices[id];
        if(enable)t[i].b=t[i].b.filter(x=>x!==key);else t[i].b.push(key);
      }
      for(const i of new Set(ids.map(id=>choices[id].i))){
        if(![...damage[i]].some(key=>!t[i].b.includes(key)))return null;
      }
      const signature=t.map(profile).join('|');
      let group=profiles.get(signature);
      if(!group){
        group={win:evalTeam(t,192,219301)};
        profiles.set(signature,group);
      }
      const row={ids,t,win:group.win,group};
      if(!group.shortest||ids.length<group.shortest.ids.length)group.shortest=row;
      tried.set(k,row);return row;
    }
    const order=(a,b)=>b.win-a.win||a.ids.length-b.ids.length;
    const base=check([]),all=check(open),usual=check(general);
    if(!all||!usual)throw Error('招式方案缺少攻击招');
    check(restore);
    for(const enable of [false,true]){
      const changes=status.filter(i=>choices[i].enable===enable);
      check(changes);check(restore.concat(changes));
    }
    let beam=[base];
    for(let depth=0;depth<5&&tried.size<96;depth++){
      for(const p of beam)for(const i of active){
        if(tried.size>=96)break;
        check(p.ids.includes(i)?p.ids.filter(j=>j!==i):p.ids.concat(i));
      }
      const next=[...tried.values()].sort(order).slice(0,4);
      if(next.length===beam.length&&next.every((p,i)=>p===beam[i]))break;
      beam=next;
    }
    // Reduce noisy 192-battle ties before selecting the single search finalist.
    // The two final streams never enter the search or its pruning.
    let topPick=[...profiles.values()].map(g=>g.shortest).sort(order).slice(0,4).map(row=>({
      row,win:evalTeam(row.t,768,5271403),ids:row.ids
    })).sort(order)[0];
    let top=topPick.row,top768=topPick.win;
    for(const i of [...top.ids]){
      const shorter=top.ids.filter(j=>j!==i);
      if(tried.size>=100&&!tried.has(shorter.join(',')))continue;
      const simpler=check(shorter);
      if(simpler){
        const s768=evalTeam(simpler.t,768,5271403);
        if(s768>=top768-.01){top=simpler;top768=s768}
      }
    }
    function verify(row){
      if(!row.group.result){
        const streams=[7353323,9713291].map(seed=>evalTeam(row.t,2000,seed));
        row.group.result={streams,win:(streams[0]+streams[1])/2,n:4000};
      }
      return row.group.result;
    }
    const current=verify(base),from=current.win;
    let best=current,winner=base;
    const cands=[...new Set([all,usual,top].map(x=>x.group.shortest))].sort((a,b)=>a.ids.length-b.ids.length);
    for(const row of cands){
      const result=verify(row);
      if(result.win-from<.02-1e-12||!result.streams.every((v,i)=>v>current.streams[i]))continue;
      const need=winner!==base&&row.ids.length>winner.ids.length?.01-1e-12:0;
      if(result.win-best.win>need||!need&&result.win===best.win&&row.ids.length<winner.ids.length){
        best=result;winner=row;
      }
    }
    const changes=winner.ids.map(i=>choices[i]).sort((a,b)=>Number(b.enable)-Number(a.enable)||a.i-b.i);
    return {changes,count:choices.length,checked:tried.size,simulated:profiles.size,from,to:best.win,
      current,open:verify(all),general:verify(usual),search:verify(top),best};
  }
  function run(t,full){
    if(ug){
      const meta={},floor=C.ugDepth(biome,t,sh,start,full?128:16,full?91:17,null,meta);
      if(!Number.isFinite(floor))throw Error('楼层未知');
      return {floor};
    }
    const r=C.bossWin(id,t,sh,full?2000:192,bossOpt);
    if(r.invalid||!r.trial?.meanTurns)throw Error('战斗不可用');
    return {win:r.win,turns:r.trial.meanTurns};
  }
  const base=run(team,true),probe=run(team,false),tests=[];
  const cfg=!ug&&bossModeCfg(id,bi,team,bossOpt,sh);
  for(const [i,m] of team.entries()){
    if(isGuest(m,i)||m.i===132)continue;
    const ban=new Set(m.b||[]),level=Math.max(1,Math.min(100,+m.l||1));
    const known=new Map(engLearnOf(m.i,level,null).filter(([l])=>l<=level).map(([,mv])=>[mv[0],mv]));
    const actions=new Map();
    for(const [k,mv] of known)if(mv[3]>0&&!mv[5])actions.set(k,mv[6]||k);
    const status=ENG_SM[m.i]||[];
    const labels=['鬼火','剧毒','催眠粉','蘑菇孢子','催眠术','唱歌','恶魔之吻','麻痹粉','电磁波','大蛇瞪眼','毒粉','毒瓦斯','奇异之光','超音波','天使之吻'];
    for(let j=0;j<status.length;j+=2)if(status[j]<=level){
      const key=ENG_SZ[status[j+1]][0];
      actions.set(key,known.get(key)?.[6]||D.moves.mv.find(x=>x?.[0]===key)?.[6]||labels[status[j+1]]||key);
    }
    if(!actions.size)continue;
    const mains=ug?null:new Set((cfg.faces||[cfg]).map(face=>compileAlly(m,sh,face).aBest[0].key));
    for(const [key,name] of actions){
      const enable=ban.has(key),next=new Set(ban);
      if(enable)next.delete(key);else next.add(key);
      if(![...known.values()].some(mv=>!mv[5]&&mv[3]>0&&!next.has(mv[0])))continue;
      const isStatus=status.some((x,j)=>j%2&&ENG_SZ[x][0]===key);
      if(!ug&&!enable&&!isStatus&&!mains.has(key))continue;
      const t=team.slice();t[i]={...m,b:[...next]};
      const r=run(t,false);
      const gain=ug?r.floor-probe.floor:(r.win-probe.win)*100+probe.turns-r.turns;
      tests.push({i,key,name,enable,t,gain});
    }
  }
  const changes=[];
  for(const c of tests.sort((a,b)=>b.gain-a.gain).slice(0,ug?4:6)){
    const result=run(c.t,true);
    const ok=ug?result.floor>=base.floor+2:result.win>=base.win+.01||
      result.win>=base.win&&result.win>=.8&&result.turns<=base.turns-.1;
    if(ok)changes.push({i:c.i,name:c.name,enable:c.enable,result});
  }
  changes.sort((a,b)=>ug?b.result.floor-a.result.floor:b.result.win-a.result.win||a.result.turns-b.result.turns);
  return {base,count:tests.length,checked:Math.min(tests.length,ug?4:6),changes:changes.slice(0,3)};
}
// Repeatable chapter raids: compare completion time only after checking wins.
// Legendary Mega raids. Search the two restricted slots together, including
// a single Mega legend consuming both. Always keep the completed incumbent.
// Holdout trials never participate in the candidate search.
function completeBossTrial661(r,n){
  const t=r?.trial;
  return !r?.invalid&&!r?.cut&&t?.n===n&&(r.samples==null||r.samples===n)&&
    Number.isInteger(t.wins)&&t.wins>=0&&t.wins<=n&&r.win===t.wins/n;
}
// The panel and the recommendation worker share the same independent
// verification seeds. A short run never supplies a completed win rate.
C.bossTrials661=(bid,team,sh,n,opt=null)=>{
  if(n<=ENG_MAX_N){
    const r=C.bossWin(bid,team,sh,n,opt);
    return completeBossTrial661(r,n)?r:null;
  }
  if(n!==2*ENG_MAX_N)return null;
  const runs=[];
  for(const trialSeed of [7353323,9713291]){
    const r=C.bossWin(bid,team,sh,ENG_MAX_N,{...opt,trialSeed});
    if(!completeBossTrial661(r,ENG_MAX_N))return null;
    runs.push(r);
  }
  const [a,b]=runs,wins=a.trial.wins+b.trial.wins;
  const timed=wins>0&&runs.every(r=>!r.trial.wins||C.bossTime514(r)!=null);
  return {win:wins/n,dealt:(a.dealt+b.dealt)/2,samples:n,streams:runs.map(r=>r.win),stepStreams:runs.map(r=>r.trial.meanWinSteps),
    ...(a.damage&&b.damage?{damage:a.damage.map((d,i)=>(d+b.damage[i])/(n*a.trial.hp))}:{}),
    trial:{...a.trial,wins,n,...(opt?.lossSteps667?{lossSteps:a.trial.lossSteps+b.trial.lossSteps}:{}),meanWinSteps:timed?((a.trial.meanWinSteps||0)*a.trial.wins+
      (b.trial.meanWinSteps||0)*b.trial.wins)/wins:null,meanTurns:(a.trial.meanTurns+b.trial.meanTurns)/2}};
};
// Compare only the chosen six and their 21 four- or five-member subsets.
// A faster single replay or a rounded 99.975% cannot win a perfect-team race.
C.canBossSizes667=(bid,tier)=>{
  const zone=LZT[+bid];
  return !!zone&&!zone.wb&&!zone.mc&&(!zone.rm||!!tier);
};
C.bossSizes667=(bid,team,sh,onProgress)=>{
  if(!C.canBossSizes667(bid,C.zoneInfo(bid)?.tier)||team?.length!==6||
     team.some(m=>!m||!D.bloc?.sp?.[m.i])||team.filter(m=>m.borrowed).length>1||
     team.some(m=>m.u==null||m.npc||m.borrowed&&C.isLegend(m.i))||
     new Set(team.map(m=>String(m.u))).size!==6)return null;
  const rows=[];
  let base;
  for(let mask=0;mask<64;mask++){
    const omit=[],members=[];
    for(let i=0;i<6;i++)if(mask&(1<<i))omit.push(i);else members.push(team[i]);
    if(omit.length>2)continue;
    const r=C.bossTrials661(+bid,members,sh,4000,{lossSteps667:true});
    const t=r?.trial;
    if(!t||!Number.isSafeInteger(t.lossSteps)||t.lossSteps<0||t.wins<4000&&t.lossSteps===0||
       t.wins===4000&&t.lossSteps!==0||t.wins>0&&!C.bossTime514(r))return null;
    if(!mask)base=r;
    const cost=t.wins?C.bossTime514({trial:{wins:t.wins,meanWinSteps:t.meanWinSteps+t.lossSteps/t.wins}},4)/1000:null;
    const faster=!!mask&&C.bossPerfect514(base,4000)&&C.bossPerfect514(r,4000)&&C.bossUpgrade514(r,base);
    rows.push({omit,wins:t.wins,cost,faster});
    onProgress?.(rows.length);
  }
  const original=rows[0];
  rows.sort((a,b)=>Number(b.faster)-Number(a.faster)||b.wins-a.wins||a.cost-b.cost||a.omit.length-b.omit.length);
  return {rows,original,better:rows[0].faster?rows[0]:null};
};
C.raidReplay91=(bid,team,sh)=>{
  const r=C.bossTrials661(bid,team,sh,2*ENG_MAX_N);
  if(!r)throw Error('复测未完成');
  return r;
};
// All six previews and the actual picker use the same legal pool, ordered
// search and independent final trials. Never carry a winner from one tier
// to another without testing it at the target tier.
const tempoRank514=(a,b)=>C.bossPerfect514(a)&&C.bossPerfect514(b,a.trial.n)?a.trial.meanWinSteps-b.trial.meanWinSteps:0;
const raidRank440=(a,b)=>b.win-a.win||(a.win===1?tempoRank514(a,b):b.dealt-a.dealt||a.trial.meanTurns-b.trial.meanTurns);
function raidOrder440(a,b){
  return a.i-b.i||Number(!!a.s)-Number(!!b.s)||(String(a.u)<String(b.u)?-1:String(a.u)>String(b.u)?1:0);
}
let raidFrame440;
C.raidPlanner440=(bid,pool,sh,team,s,training=false)=>{
  const id=+bid,arc=id===493,rule=arc?C.BOSSRULE.elite:C.BOSSRULE.mega;
  if(arc){
    const {issue}=C.arcRaid873(s);
    if(issue)throw Error(issue);
    pool=pool.filter(m=>!isArceus736(+m.i));
    if(team.some(m=>isArceus736(+m.i))||new Set(team.map(m=>String(m.u))).size!==team.length||!C.teamLegal(team,rule))team=[];
  }
  const ordered=pool.slice().sort(raidOrder440);
  // Retain only one roster, with at most eight bosses x six stages. Store
  // identifiers, not members: a hit must return the latest XP for pricing.
  // The same six can face two different rage rules during a game rollout.
  const frame=JSON.stringify([G.PCP.ugOwner(s),G.PCP.ugDate(),!!s.legacyBoss677,s.dexShiny,s.dexCaught,
    ordered.map(m=>[m.u,m.i,m.l,m.r,!!m.s,G.PCP.battleTaste403(m.taste),m.b,m._o,m.c,m.o])]);
  if(raidFrame440?.frame!==frame)raidFrame440={frame,rows:new Map()};
  const rows=raidFrame440.rows,by=new Map(ordered.map(m=>[String(m.u),m]));
  const raidStamp=arc?[C.bossModel677(s),C.battleStamp736(s,id)]:null;
  const stageKey=(tier,chroma)=>JSON.stringify([id,tier,!!chroma,sh.weather?.[id],raidStamp]);
  function shortlist(){
    const quick=C.bossTeam(id,ordered,sh,6,[],rule);
    if(quick?.team.length!==6)return null;
    const t=quick.team.map(x=>x.m);
    const q=C.bossWin(id,t,sh,ENG_MAX_N,null,.9995,999);
    return !q.cut&&q.win>=.9995?{team:t,...q,cand:[]}:C.bossPlan(id,ordered,sh,6,rule,quick);
  }
  return ()=>{
    const mode=C.zoneInfo(id);
    if(!mode?.tier||!arc&&!LZT[id]?.mg)throw Error('缺少团战档位');
    const key=stageKey(mode.tier,mode.chroma);
    const borrowed=team.some(m=>m.borrowed);
    const currentKey=JSON.stringify(team.map(m=>m.borrowed?m:String(m.u)));
    const hit=rows.get(key);
    if(hit){
      const {ids,cand,other}=hit;
      const roster=ids.map(u=>by.get(u));
      return compare(roster,other,cand.map(u=>by.get(u)),hit);
    }
    function compare(roster,other,cand,memo){
      const rSet=new Set(roster.map(m=>String(m.u)));
      const same=team.length===6&&rSet.size===6&&team.every(m=>rSet.has(String(m.u)));
      const current=same?other:team.length!==6?null:memo.currentKey===currentKey?memo.current:C.raidReplay91(id,team,sh);
      // Require both independent 2000-trial streams to agree before replacing
      // an owned 6-mon lineup, eliminating single-stream Monte Carlo jitter.
      const dualBeats=(a,b)=>{
        if(!a||!b)return false;
        if(a.win===1&&b.win===1)return C.bossUpgrade514(a,b);
        if(a.win>b.win){
          if(a.streams?.length===2&&b.streams?.length===2)
            return a.streams[0]>=b.streams[0]&&a.streams[1]>=b.streams[1];
          return true;
        }
        return a.win===b.win&&a.dealt>b.dealt+0.002;
      };
      // A valid saved guest can win the fight comparison. Only owned
      // members are eligible for training, pricing and editable presets.
      const savedBest=!!(borrowed&&current&&raidRank440(current,other)<0);
      const useAlt=!current||borrowed&&(training||!savedBest)||dualBeats(other,current);
      // A saved all-owned team can be stronger than the generic shortlist.
      // Keep the refinement separate: it is only valid for this preset.
      if(memo.currentKey!==currentKey)delete memo.refined647;
      memo.currentKey=currentKey;memo.current=current;
      if(!borrowed&&!same&&!useAlt&&C.bossPerfect514(current,ENG_MAX_N*2)){
        if(!memo.refined647&&!C.late()){
          const r=C.bossWin(id,team,sh,ENG_MAX_N,null,1,999);
          if(C.bossPerfect514(r,ENG_MAX_N)){
            const fast=C.raidTempo(id,ordered,sh,rule,team,r);
            if(C.late())throw Error('团战队伍筛选未完成');
            if(fast.team!==team){
              const next=C.raidReplay91(id,fast.team,sh);
              if(C.bossUpgrade514(next,current))
                memo.refined647={ids:fast.team.map(m=>String(m.u)),base:next,tempo647:fast.tempo647};
            }
          }
          memo.refined647??={};
        }
        const fast=memo.refined647;
        if(fast?.ids)return {current:structuredClone(current),savedBest:false,useAlt:true,
          base:structuredClone(fast.base),roster:fast.ids.map(u=>by.get(u)),cand,memo,tempo647:fast.tempo647};
      }
      return {current:current&&structuredClone(current),savedBest,useAlt,base:structuredClone(useAlt?other:current),
        roster:useAlt?roster:team,cand,memo,tempo647:useAlt||same?memo.tempo647:null};
    }
    let plan=shortlist();
    // Five available owners plus a validated loan can be the only legal six.
    if(arc&&!plan&&team.length===6){
      const current=C.raidReplay91(id,team,sh);
      return {current,base:current,useAlt:false,roster:team,savedBest:borrowed};
    }
    if(!plan||plan.team.length!==6)return null;
    if(mode.chroma&&plan.win<.995){
      let first=rows.get(stageKey(1,false))?.shortlist?.map(u=>by.get(u));
      if(!first){
        try{C.setBattleMode(id,1,false);first=shortlist()?.team}
        finally{C.setBattleMode(id,mode.tier,true)}
      }
      if(first&&first.some((m,i)=>m.u!==plan.team[i].u)){
        const check=C.bossWin(id,first,sh,ENG_MAX_N,null,plan.win,999);
        if(check.trial&&raidRank440(check,plan)<0)plan={...plan,...check,team:first};
      }
    }
    let pick=C.legendRaid(id,ordered,sh,plan.team,plan);
    if(C.bossPerfect514(pick.result,ENG_MAX_N)&&!C.late())
      pick=C.raidTempo(id,ordered,sh,rule,pick.team,pick.result);
    // A timed-out search must not become the next cached recommendation.
    if(C.late())throw Error('团战队伍筛选未完成');
    const other=C.raidReplay91(id,pick.team,sh);
    const memo={ids:pick.team.map(m=>String(m.u)),cand:plan.cand.map(m=>String(m.u)),other,tempo647:pick.tempo647};
    if(mode.tier===1&&!mode.chroma)memo.shortlist=plan.team.map(m=>String(m.u));
    const out=compare(pick.team,other,plan.cand,memo);
    rows.set(key,memo);
    return out;
  };
};
C.legendRaid=(bid,mons,sh,initial,baseline)=>{
  const id=+bid,bi=C.bossIdx(id),rule=C.BOSSRULE.mega;
  let best={team:initial,result:baseline};
  if(!LZT[id]?.mg||initial.length!==6||baseline?.trial?.n!==ENG_MAX_N||C.late())return best;
  const base=i=>D.species.sp[i]?.b||+i,groups=[[],[],[],[]];
  for(const m of mons){
    if(base(m.i)===base(id))continue;
    const u=engUnitOf(m,id,bi,sh);if(!u)continue;
    const kind=+!!C.isLegend(m.i)+2*!!C.isMegaForm(m.i);
    groups[kind].push({m,u,value:u.off*Math.min(2,u.def)+(u.status||0)*0.35,off:u.off,bulk:u.off*Math.min(6,u.def),tank:u.def*(u.hit>0?1:0.25),status:u.status||0});
  }
  // Include fast attackers, durable counters, resist tanks and status setters outside the raw score top 20.
  const pools=groups.map((group,k)=>{
    const chosen=new Map();
    for(const [metric,cap] of [['value',k?4:10],['off',2],['bulk',2],['tank',k?1:2],['status',k?1:2]]){
      group.sort((a,b)=>b[metric]-a[metric]);
      for(const x of group.slice(0,cap)){
        if(metric==='status'&&!(x.status>0.03))continue;
        chosen.set(x.m.u,x.m);
      }
    }
    return [...chosen.values()];
  });
  const [regular,leg,mega,both]=pools;
  const keyOf=t=>JSON.stringify(t.map(m=>String(m.u)).sort());
  const seen=new Set([keyOf(initial)]),short=[];
  const rank=raidRank440;
  function screen(team){
    if(team.length!==6||!C.teamLegal(team,rule)||C.late())return;
    const ids=team.map(m=>m.u),key=keyOf(team);
    if(seen.has(key)||new Set(ids).size!==6)return;
    seen.add(key);
    const fl=best.result.win>=0.15?Math.max(0,best.result.win-0.08):null;
    const r=C.bossWin(id,team,sh,24,null,fl,2.0);
    if(r.trial)short.push({team,...r});
  }
  const keep=initial.filter(m=>!C.isMegaForm(m.i)&&!C.isLegend(m.i));
  for(const a of [null,...leg])for(const b of [null,...mega,...(a?[]:both)]){
    const team=[a,b].filter(Boolean);
    for(const m of [...keep,...regular]){
      if(team.length===6)break;
      if(C.canAdd(team,m,rule))team.push(m);
    }
    screen(team);
  }
  function swaps(team,bench){
    for(const m of bench){
      if(team.some(x=>x.u===m.u))continue;
      for(let j=0;j<6;j++){
        const t=team.slice();t[j]=m;screen(t);
      }
    }
  }
  swaps(initial,pools.flat());
  const lead=short.sort(rank)[0];
  if(lead)swaps(lead.team,regular);
  const finals=[];
  for(const x of short.sort(rank).slice(0,6)){
    if(C.late())break;
    const r=C.bossWin(id,x.team,sh,128,null,best.result.win>=0.1?best.result.win-0.04:null,2.0);
    if(r.trial)finals.push({team:x.team,...r});
  }
  // A fresh stream prevents selecting a lucky screening run. Close calls
  // require both streams to improve; clear >2.5% jumps at 2000 trials accept directly.
  const verify=t=>C.bossWin(id,t,sh,ENG_MAX_N,{trialSeed:825071});
  let reference;
  for(const x of finals.sort(rank).slice(0,2)){
    if(C.late())break;
    const r=C.bossWin(id,x.team,sh,ENG_MAX_N,null,best.result.win,999);
    if(r.cut||r.trial?.n!==ENG_MAX_N||rank(r,best.result)>=0)continue;
    if(r.win>best.result.win+0.025){best={team:x.team,result:r};reference=null;continue}
    reference??=verify(best.team);
    const check=verify(x.team);
    if(check.trial?.n===ENG_MAX_N&&rank(check,reference)<0){
      best={team:x.team,result:r};reference=check;
    }
  }
  // Recheck single substitutions against the final lineup. Keep physical
  // and special counters even when the initial survival heuristic ranks them low.
  if(best.result.win<.995&&!C.late()){
    const starters=best.team,bench=new Map();
    for(const x of groups.flat()){
      const m=x.m,u=x.u;
      if(m.r<3||m.l<90||starters.some(a=>a.u===m.u))continue;
      // Check actual move effectiveness or status utility rather than species type alone
      if(!((u?.eff>1)||(u?.status>0.04)||D.bloc.sp[m.i]?.[1].some(t=>rawEff(t,D.bloc.sp[id][1])>1)))continue;
      const prev=bench.get(m.i);
      if(!prev||prev.value<x.value)bench.set(m.i,x);
    }
    const list=[...bench.values()].sort((a,b)=>b.value-a.value).slice(0,8);
    const slots=starters.map((m,i)=>({i,v:engUnitOf(m,id,bi,sh)?.off||0}));
    slots.sort((a,b)=>a.v-b.v);
    const checks=[];
    for(const {m} of list)for(const {i} of slots){
      if(C.late())break;
      const t=starters.slice();t[i]=m;
      if(!C.teamLegal(t,rule))continue;
      const floor=checks.length===2?checks[1].win:(best.result.win>=0.1?best.result.win-0.05:null);
      const r=C.bossWin(id,t,sh,64,{trialSeed:570141},floor,2.2);
      if(r.trial){
        const item={team:t,...r};
        let at=checks.length;
        while(at&&rank(item,checks[at-1])<0)at--;
        if(at<2){checks.splice(at,0,item);if(checks.length>2)checks.pop()}
      }
    }
    for(const x of checks.slice(0,2)){
      if(C.late())break;
      const r=C.bossWin(id,x.team,sh,ENG_MAX_N,null,best.result.win,999);
      if(r.trial?.n!==ENG_MAX_N||r.win<=best.result.win)continue;
      if(r.win>best.result.win+0.025){best={team:x.team,result:r};reference=null;continue}
      reference??=verify(best.team);
      const check=verify(x.team);
      if(check.trial?.n===ENG_MAX_N&&check.win>reference.win){
        best={team:x.team,result:r};reference=check;
      }
    }
  }
  return best;
};
// The short trials select challengers only. A faster clear must remain
// perfect over the original trials AND the two independent picker replays.
// Use the same battle-time statistic as the visible 4x estimate.
function perfectTempo647(id,mons,sh,rule,start,initialResult){
  const incumbent={team:start,result:initialResult};
  if(start.length!==6||!C.teamLegal(start,rule)||new Set(start.map(m=>String(m.u))).size!==6)return incumbent;
  const bi=C.bossIdx(id),base=i=>D.species.sp[i]?.b||+i,foe=base(id);
  const starters=new Set(start.map(m=>String(m.u)));
  const regular=[],attack=[],weather=[],keep=(list,row,k,metric)=>{
    let at=list.length;
    if(at>=k&&row[metric]<=list[k-1][metric])return;
    while(at&&row[metric]>list[at-1][metric])at--;
    list.splice(at,0,row);if(list.length>k)list.pop();
  };
  // Keep the best individual of each legal form for this shortlist only.
  // Same-species shiny and ordinary members get distinct slots.
  const byForm=new Map();
  for(const m of mons){
    if(!m||m.u==null||base(m.i)===foe||!D.bloc.sp[m.i]||ugIsBorrowed(m))continue;
    if(LZT[id]?.w==='storm'&&D.bloc.sp[m.i][1].includes('electric'))weather.push(m);
    if(starters.has(String(m.u)))continue;
    const unit=engUnitOf(m,id,bi,sh);if(!unit)continue;
    const row={m,v:unit.off*Math.min(1,unit.def),off:unit.off};
    const key=m.i*2+Number(!!m.s),prev=byForm.get(key);
    if(!prev||row.v>prev.v||row.v===prev.v&&row.off>prev.off)byForm.set(key,row);
  }
  for(const row of byForm.values()){
    keep(regular,row,8,'v');keep(attack,row,4,'off');
  }
  const bench=[...new Set([...regular,...attack].map(x=>x.m))];
  if(!bench.length)return {...incumbent,tempo647:{tested:0,full:0,verified:0,limited:false,
    initial:initialResult.trial.meanWinSteps,chosen:initialResult.trial.meanWinSteps}};
  // Repeated calls by the picker and recommendation panel share combat work.
  // The key only needs the actual challengers, not all box members. Always
  // return the caller's live member objects (XP, display details, etc.).
  const storm=weather.length>=6?C.bossTeam(id,weather,sh,6,[],rule)?.team?.map(x=>x.m)||[]:[];
  const slots=[...start,...bench,...storm];
  const useMemo=sh&&typeof sh==='object'&&canEngSim(id)&&start.every(m=>D.bloc.sp[m.i]);
  const stamp=useMemo&&JSON.stringify([bossModeCfg(id,bi,start,null,sh).ctxMid579,rule,initialResult.trial.meanWinSteps,
    bench.length,slots.map(m=>[m.u,bossPart590(m,sh),m.statMult,m.c,m.o])]);
  const memo=useMemo&&tempoMemo647.get(sh);
  if(memo&&memo.win===C.bossWin&&memo.stamp===stamp){
    const team=memo.indices.map(i=>slots[i]);
    return {team,result:memo.kept?initialResult:structuredClone(memo.result),tempo647:{...memo.stats}};
  }
  const seen=new Set(),short=[],key=t=>JSON.stringify(t.map(m=>String(m.u)).sort());
  const rank=(a,b)=>a.steps-b.steps||a.changes-b.changes;
  seen.add(key(start));
  function screen(t){
    if(C.late()||t.length!==6||!C.teamLegal(t,rule))return;
    const k=key(t);if(seen.has(k))return;
    seen.add(k);
    // Use an exact first-loss cut, never a statistical cut. The prefix is
    // reusable by the full 2,000-trial verification.
    const probe=C.bossWin(id,t,sh,96,null,1,999);
    if(!C.bossPerfect514(probe,96))return;
    const incoming=t.filter(m=>!starters.has(String(m.u)));
    short.push({team:t,steps:probe.trial.meanWinSteps,changes:incoming.length,group:key(incoming)});
  }
  if(storm.length===6)screen(storm);
  function substitute(t,m,j){
    const next=t.slice();next[j]=m;screen(next);
  }
  for(const m of bench)for(let j=0;j<6;j++)substitute(start,m,j);
  const singles=short.sort(rank).slice(0,3);
  // Try pairs even if neither single wins the short race. For a small
  // shortlist cover every pair of seats. Otherwise target the weakest
  // attacks and separately refine the best one-member challenger.
  const seats=start.map((m,j)=>({j,v:engUnitOf(m,id,bi,sh)?.off||0})).sort((a,b)=>a.v-b.v);
  const count=bench.length<=3?6:3;
  for(let a=0;a<Math.min(bench.length,5);a++)for(let b=a+1;b<Math.min(bench.length,5);b++){
    for(let i=0;i<count;i++)for(let j=i+1;j<count;j++){
      const t=start.slice();t[seats[i].j]=bench[a];t[seats[j].j]=bench[b];screen(t);
    }
  }
  if(bench.length===3){
    for(let i=0;i<4;i++)for(let j=i+1;j<5;j++)for(let k=j+1;k<6;k++){
      const t=start.slice();[t[i],t[j],t[k]]=bench;screen(t);
    }
  }
  if(bench.length>3){
    const lead=singles[0]?.team;
    if(lead)for(const m of bench.slice(0,6))if(!lead.includes(m)){
      for(let j=0;j<6;j++)if(starters.has(String(lead[j].u)))substitute(lead,m,j);
    }
    for(const rows of [regular,attack]){
      const t=[];
      for(const m of [...rows.map(x=>x.m),...seats.slice().reverse().map(x=>start[x.j])]){
        if(C.canAdd(t,m,rule))t.push(m);
        if(t.length===6)break;
      }
      screen(t);
    }
  }
  const finalists=new Set(singles),groups=new Set();
  // Do not let minor variations of one volatile challenger crowd out a
  // different, reliable pair. Retain the previous single-swap finalists.
  for(const x of short.sort(rank)){
    if(groups.has(x.group))continue;
    groups.add(x.group);finalists.add(x);
    if(groups.size>=6)break;
  }
  // The panel reports the primary 2,000-trial mean. Rank on exactly that
  // statistic, then corroborate the fastest eligible challenger. Once a
  // candidate passes both replays, a slower primary mean cannot displace it.
  // Legendary Mega results report 4,000 trials: rank those by the replays.
  const contenders=[];
  for(const x of [...finalists].sort(rank)){
    if(C.late())break;
    const r=C.bossWin(id,x.team,sh,ENG_MAX_N,null,1,999);
    if(C.bossFaster514(r,initialResult))contenders.push({...x,result:r});
  }
  const mega=!!LZT[id]?.mg;
  let best=incumbent,baseline,winningSteps=Infinity,verified=0;
  for(const x of contenders.sort((a,b)=>a.result.trial.meanWinSteps-b.result.trial.meanWinSteps||a.changes-b.changes)){
    if(C.late())break;
    baseline??=C.raidReplay91(id,start,sh);
    if(C.late())break;
    const check=C.raidReplay91(id,x.team,sh);
    verified++;
    if(!C.bossPerfect514(check,2*ENG_MAX_N))continue;
    if(C.bossPerfect514(baseline,2*ENG_MAX_N)&&!C.bossUpgrade514(check,baseline))continue;
    const steps=check.trial.meanWinSteps;
    if(steps>=winningSteps)continue;
    best={team:x.team,result:x.result};winningSteps=steps;
    if(!mega)break;
  }
  const stats={tested:seen.size-1,full:contenders.length,verified,limited:!!C.late(),
    initial:initialResult.trial.meanWinSteps,chosen:best.result.trial.meanWinSteps};
  if(useMemo&&!stats.limited){
    const indices=best.team.map(m=>slots.indexOf(m));
    if(indices.every(i=>i>=0))tempoMemo647.set(sh,{win:C.bossWin,stamp,indices,kept:best===incumbent,
      result:best===incumbent?null:structuredClone(best.result),stats:{...stats}});
  }
  return {...best,tempo647:stats};
}
// A preset can already be perfect even if the first proposed squad is not.
// Keep it as the starting point unless the proposal beats it on both replays.
// Never turn the player's borrowed member into an owned recommendation.
C.bossSeed647=(id,sh,rule,team,result,current)=>{
  const orig={team,result};
  if(current?.length!==6||!current.every(m=>m&&!ugIsBorrowed(m)&&(!m.w||m.w==='box'||m.w==='candy'&&C.isZoneBoss671(id)))||
     !C.teamLegal(current,rule)||current.every(m=>team.some(x=>String(x.u)===String(m.u)))||C.late())return orig;
  const ref=C.bossWin(id,current,sh,ENG_MAX_N,null,1,999);
  if(!C.bossPerfect514(ref,ENG_MAX_N)||C.late())return orig;
  const old=C.raidReplay91(id,current,sh);
  if(!C.bossPerfect514(old,ENG_MAX_N*2))return orig;
  if(C.bossFaster514(result,ref)&&C.bossUpgrade514(C.raidReplay91(id,team,sh),old))return orig;
  return {team:current,result:ref};
};
C.raidTempo=(bid,mons,sh,rule,initial,initialResult,current)=>{
  const id=+bid;
  if(current?.length===6&&initial.length===6){
    const seed=C.bossSeed647(id,sh,rule,initial,initialResult,current);
    initial=seed.team;initialResult=seed.result;
  }
  const fallback={team:initial,result:initialResult};
  const perfect=C.bossPerfect514(initialResult,ENG_MAX_N);
  if(initialResult?.win===1&&!perfect)return fallback;
  if((!perfect&&(!LZT[id]?.mc||!initialResult?.trial?.turns))||initialResult.trial.n!==ENG_MAX_N||!initial.length||C.late())return fallback;
  if(perfect&&initial.length===6)return perfectTempo647(id,mons,sh,rule,initial,initialResult);
  const bi=C.bossIdx(id),base=i=>D.species.sp[i]?.b||+i;
  const type=LZT[id]?.w==='storm'?'electric':null;
  const scores=[],weather=[];
  for(const m of mons){
    if(base(m.i)===base(id)||!D.bloc.sp[m.i])continue;
    const u=engUnitOf(m,id,bi,sh);if(!u)continue;
    scores.push({m,v:u.off*Math.min(1,u.def)});
    if(type&&D.bloc.sp[m.i][1].includes(type))weather.push(m);
  }
  const seen=new Set(),key=t=>JSON.stringify(t.map(m=>m.u));
  seen.add(key(initial));
  const candidates=[];
  function screen(t){
    if(C.late()||t.length!==initial.length||!C.teamLegal(t,rule)||seen.has(key(t))||new Set(t.map(m=>m.u)).size!==t.length)return;
    seen.add(key(t));
    const test=C.bossWin(id,t,sh,96);
    if(perfect){
      if(C.bossPerfect514(test,96))candidates.push({team:t,turns:test.trial.meanWinSteps,win:test.win});
    }else if(test.win>=.98&&test.trial?.turns)candidates.push({team:t,turns:test.trial.turns,win:test.win});
  }
  if(initial.length===6&&weather.length>=6)screen(C.bossTeam(id,weather,sh,6,[],rule).team.map(x=>x.m));
  const bench=new Set();
  for(const {m} of scores.sort((a,b)=>b.v-a.v)){
    if(initial.some(x=>x.u===m.u)||bench.has(m.i))continue;
    bench.add(m.i);
    for(let j=0;j<initial.length;j++){
      const t=initial.slice();t[j]=m;screen(t);
    }
    if(bench.size>=8)break;
  }
  let best=fallback;
  for(const item of candidates.sort((a,b)=>b.win-a.win||a.turns-b.turns).slice(0,3)){
    if(C.late())break;
    const r=C.bossWin(id,item.team,sh,ENG_MAX_N,null,best.result.win,999);
    if(r.cut||!r.trial||r.trial.n!==ENG_MAX_N)continue;
    if(r.win===1&&!C.bossPerfect514(r,ENG_MAX_N))continue;
    if(r.win>best.result.win||(r.win===best.result.win&&(r.win===1?C.bossFaster514(r,best.result):
        r.trial.turns<best.result.trial.turns-.02)))best={team:item.team,result:r};
  }
  return best;
};
C.bossPlan=(bid,mons,sh,size=6,rule={},g0=null,quickProbe583=false,current647=null)=>{const id=+bid,bi=C.bossIdx(id);if(bi<0&&!canEngSim(id))return null;
  const g=g0||C.bossTeam(id,mons,sh,size,[],rule);if(!g||!g.team.length)return null;
  let team=g.team.map(x=>x.m||x);const team0=team.slice();
  const HILL_N=canEngSim(id)?64:400;
  let best=C.bossWin(id,team,sh,HILL_N);
  const sp=D.species.sp,base=x=>(sp[x]&&sp[x].b)||x,bb=base(id);
  const useEng=canEngSim(id);const HILL_CAND=useEng?12:24;
  const pool0=mons.filter(m=>!m.godAway736&&m.i!==id&&base(m.i)!==bb&&(useEng?D.bloc.sp[m.i]:D.boss.cand[m.i]));
  // Multi-role candidate pool: value + raw DPS + durable bulk + status setters
  const byK=new Map();
  for(const m of pool0){
    const u=useEng?engUnitOf(m,id,bi,sh):unitsOf([m],bi,sh)[0];if(!u)continue;
    const v=u.off*Math.min(2,u.def)+(u.status||0)*0.35;
    const row={m,v,off:u.off,bulk:u.off*Math.min(6,u.def),status:u.status||0};
    const k=m.i+'|'+(rule.elite?0:!!m.s);const prev=byK.get(k);if(!prev||v>prev.v)byK.set(k,row);
  }
  const rows=[...byK.values()];
  const chosen=new Map();
  const pickBy=(metric,cap,minV=0)=>{
    rows.sort((a,b)=>b[metric]-a[metric]);
    for(const r of rows){if(chosen.size>=HILL_CAND||cap<=0)break;if(r[metric]<=minV)break;if(!chosen.has(r.m.u)){chosen.set(r.m.u,r.m);cap--}}
  };
  pickBy('v',useEng?8:24,-1);
  if(useEng){pickBy('bulk',2,0);pickBy('off',1,0);pickBy('status',1,0.03);pickBy('v',HILL_CAND,-1)}
  const cand=[...chosen.values()];
  const topList=[{team:team0.slice(),win:best.win,dealt:best.dealt}],topKeys=new Set([team0.map(m=>String(m.u)).sort().join('|')]);
  const noteTop=(t,r)=>{
    const k=t.map(m=>String(m.u)).sort().join('|');
    if(topKeys.has(k))return;topKeys.add(k);
    topList.push({team:t.slice(),win:r.win,dealt:r.dealt});
    topList.sort((a,b)=>b.win-a.win||b.dealt-a.dealt);
    if(topList.length>4)topList.length=4;
  };
  let timedOut=false;
  let imp=best.win<0.995,guard=0;
  const hillScreen=(t2)=>{
    if(useEng){
      const s24=C.bossWin(id,t2,sh,24,null,best.win,1.8);
      if(s24.cut)return s24;
      if(best.win===0&&s24.win===0&&s24.dealt<best.dealt-0.015)return {win:-1,dealt:0,cut:true};
    }
    return C.bossWin(id,t2,sh,HILL_N,null,best.win,2);
  };
  while(imp&&guard++<(useEng?2:4)&&!C.late()){
    imp=false;
    for(let s=0;s<team.length&&!C.late()&&best.win<0.995;s++)for(const c of cand.slice(0,HILL_CAND)){
      if(C.late()){timedOut=true;break}
      if(best.win>=0.995)break;
      if(team.some(t=>t.u===c.u))continue;
      const t2=team.slice();t2[s]=c;const rest=t2.filter((_,j)=>j!==s);
      if(!C.canAdd(rest,c,rule)||!C.teamLegal(t2,rule))continue;
      const r=hillScreen(t2);
      if(r.cut)continue;
      noteTop(t2,r);
      if(r.win>best.win+1e-9||(r.win===best.win&&r.dealt>best.dealt+0.005)){team=t2;best=r;imp=true}
    }
    if(C.late())timedOut=true;
  }
  // Joint 2-slot swap for Elite/Mega rules ({maxLeg:1, maxMega:1}): allow replacing
  // separate Legend + Mega with a Mega-Legend + regular filler (or vice versa).
  if(useEng&&size===6&&(rule.elite||rule.maxLeg===1&&rule.maxMega===1)&&best.win<0.995&&!C.late()){
    const legIdx=team.findIndex(m=>C.isLegend(m.i));
    const megaIdx=team.findIndex(m=>C.isMegaForm(m.i));
    const megaLegs=cand.filter(m=>C.isLegend(m.i)&&C.isMegaForm(m.i)&&!team.some(x=>x.u===m.u));
    const regs=cand.filter(m=>!C.isLegend(m.i)&&!C.isMegaForm(m.i)&&!team.some(x=>x.u===m.u));
    if(legIdx>=0&&megaIdx>=0&&legIdx!==megaIdx&&megaLegs.length&&regs.length){
      for(const ml of megaLegs.slice(0,3))for(const rg of regs.slice(0,3)){
        if(C.late()){timedOut=true;break}
        const t2=team.slice();t2[legIdx]=ml;t2[megaIdx]=rg;
        if(!C.teamLegal(t2,rule))continue;
        const r=C.bossWin(id,t2,sh,HILL_N,null,best.win,2);
        if(r.cut)continue;
        noteTop(t2,r);
        if(r.win>best.win+1e-9||(r.win===best.win&&r.dealt>best.dealt+0.005)){team=t2;best=r}
      }
    }
  }
  if(quickProbe583)return {team,win:best.win,dealt:best.dealt,trial:best.trial,cand,...(timedOut?{partial:true}:{})};
  const FIN_N=useEng&&(best.win<0.02&&!LZT[id]?.mg)?400:SIMN;
  let fin=C.bossWin(id,team,sh,FIN_N,null,null,null,true);
  if(useEng&&FIN_N<ENG_MAX_N&&fin.win>=0.02)fin=C.bossWin(id,team,sh,SIMN,null,null,null,true);
  // 爬山用的模拟次数少，最后用满次数复核起点队伍与最接近的亚军，不让它越爬越差
  const finKey=team.map(m=>String(m.u)).sort().join('|');
  // Include a one-win gap at 64 trials (1/64 > 0.015). Exclude the
  // incumbent before taking two challengers. Keep the original baseline.
  const checkList=topList.filter(alt=>alt.win>=best.win-Math.max(0.015,1/HILL_N)&&
    alt.team.map(m=>String(m.u)).sort().join('|')!==finKey).slice(0,2);
  checkList.push({team:team0,win:best.win});
  const checkedKeys=new Set([finKey]);
  for(const alt of checkList){
    if(C.late()){timedOut=true;break}
    if(useEng&&fin.win<0.01&&alt.dealt!=null&&alt.dealt<=fin.dealt+0.01)continue;
    const ak=alt.team.map(m=>String(m.u)).sort().join('|');
    if(checkedKeys.has(ak))continue;checkedKeys.add(ak);
    // The short screen already pruned the field. Don't statistically cut
    // the surviving finalists on a second, unlucky prefix.
    const f0=C.bossWin(id,alt.team,sh,fin.trial?.n||SIMN,null,null,null,true);
    if(!f0.cut&&(f0.win>fin.win+1e-9||(f0.win===fin.win&&(fin.win===1?C.bossFaster514(f0,fin):f0.dealt>fin.dealt)))){team=alt.team;fin=f0}
  }
  let tempo647;
  if((fin.win===1||current647?.length===6)&&useEng&&!LZT[id]?.mg&&!timedOut){
    const pick=C.raidTempo(id,mons,sh,rule,team,fin,current647);
    team=pick.team;fin=pick.result;tempo647=pick.tempo647;
  }
  return {team,win:fin.win,dealt:fin.dealt,trial:fin.trial,cand,...(tempo647?{tempo647}:{}),...(timedOut?{partial:true}:{})}};
// 想更稳先升谁：每一项都重新模拟，只列胜率（没胜率就看打掉的血）真的变高的
C.bossUpgrades=(bid,plan,all,sh,rule={})=>{const team=plan.team;const base=plan.win,baseD=plan.dealt;const out=[];
  const sim=t=>C.bossWin(bid,t,sh,400);
  const push=(kind,m,txt,r,extra)=>{const dw=r.win-base,dd=r.dealt-baseD;if(dw>0.005||(base<0.02&&r.win<0.02&&dd>0.02))out.push({kind,u:m.u,i:m.i,txt,w0:base,w1:r.win,d0:baseD,d1:r.dealt,gain:dw>0.005?dw:dd*0.01,...extra})};
  team.forEach((m,i)=>{const rep=(x)=>team.map((y,j)=>j===i?x:y);
    if(m.r<5&&m.l>=100)push('rank',m,`升到 ${m.r+1} 阶（升完回到 5 级，要再练回 100 级）`,sim(rep({...m,_o:{...(m._o||{}),rank:m.r+1,level:100}})),{need:m.r+1});
    if(m.l<100)push('level',m,'练到 100 级',sim(rep({...m,_o:{...(m._o||{}),level:100}})));
    const t=C.tasteOf(m);if(t&&t.ratio>1.002&&t.left>0&&(t.stat==='atk'||t.stat==='spa')){const r=sim(rep({...m,_o:{...(m._o||{}),taste:t.ratio}}));push('taste',m,tasteTxt(m,t),r)}
    if(!m.s){const sm=all.find(x=>x.i===m.i&&x.s&&x.u!==m.u);if(sm)push('shiny',sm,'换成你已有的异色',sim(rep(sm)));
      else{const r=sim(rep({...m,s:1}));push('shinyWish',m,'要是有一只同样等级阶数的异色',r,{hypo:1})}}
    for(const c of plan.cand){if(team.some(t=>t.u===c.u))continue;const t2=rep(c);if(!C.teamLegal(t2,rule))continue;push('swap',c,'换进来',sim(t2),{out:m.i})}});
  out.sort((a,b)=>b.gain-a.gain);const seen=new Set(),res=[];for(const o of out){const k=o.kind+o.u+(o.out||'');if(seen.has(k))continue;seen.add(k);res.push(o)}return res.slice(0,8)};

// 首领「期望伤害」：去随机的解析值，每回合打首领血量的比例；胜率已经 100% 时用它区分强弱（每回合多打 = 打得更快更稳）
C.bossPower=(bid,team,sh)=>{const bi=C.bossIdx(bid);if(bi<0&&!canEngSim(+bid))return 0;let t=0;for(const u of unitsOf(team,bi,sh,bid))t+=u.off*Math.min(1,u.def);return t};
// 首领升级清单（含练级页共用）。每一项：{kind,u,i,txt,w0,w1,p0,p1}
C.bossUps=(bid,plan,all,sh,rule={},n=SIMN)=>{const out=[];const team=plan.team;
  // P-09: 已经稳赢（>99.5%）直接返回，免重跑基线；基线与候选共用 800 场配对随机数，方差更小
  if(plan&&plan.win>0.995)return [];
  const UP_N=800,useEng=canEngSim(+bid),baseN=useEng?Math.min(n,UP_N):n;
  const base=C.bossWin(bid,team,sh,baseN);const bp=C.bossPower(bid,team,sh);
  if(base.win>0.995)return [];
  const NS=useEng?Math.min(160,baseN):Math.min(1000,baseN);const base1=baseN>NS?C.bossWin(bid,team,sh,NS):base;
  const f1=base1.dealt*1.05>1?base1.win-0.05:null,f2=base.win>=0.02?base.win+0.005:null; // 精确的提前判负阈值（见 engBossWin floorWin）
  const add=(kind,m,txt,t,x={})=>{if(!C.teamLegal(t,rule))return;if(baseN>NS&&f2==null){const q=C.bossWin(bid,t,sh,NS,null,f1,2.5);if(q.cut||(q.win<base1.win-0.05&&q.dealt<base1.dealt*1.05))return}const r=C.bossWin(bid,t,sh,baseN,null,f2,2);if(r.cut)return;const pp=C.bossPower(bid,t,sh);const dw=r.win-base.win,dp=bp>0?(pp-bp)/bp:0,dd=base.dealt>0?r.dealt/base.dealt-1:0;
    // 只收真的更好的：胜率至少高 0.5 个点；或者两队都几乎赢不了时，平均多打掉首领至少 2% 的血
    if(dw>=0.005||(base.win<0.02&&r.win<0.02&&r.dealt-base.dealt>=0.02))out.push({kind,u:m.u,i:m.i,txt,w0:base.win,w1:r.win,p0:bp,p1:pp,dw,dp,dd,d0:base.dealt,d1:r.dealt,...x})};
  // Eligibility against the original team is shared. Each replacement still
  // checks its own legal team and runs the same simulations in seat order.
  const pool=team.length?(plan.cand||[]).filter(c=>!team.some(y=>y.u===c.u)).slice(0,useEng?12:24):[];
  team.forEach((m,i)=>{const rep=x=>team.map((y,j)=>j===i?x:y);
    if(m.r<5&&m.l>=100)add('rank',m,`给 ${nm2(m.i)} 升到 ${m.r+1} 阶（升完回到 5 级，要再练回 100 级）`,rep({...m,_o:{...(m._o||{}),rank:m.r+1,level:100}}),{slot:i});
    if(m.l<100)add('level',m,`把 ${nm2(m.i)} 练到 100 级`,rep({...m,_o:{...(m._o||{}),level:100}}),{slot:i});
    const t=C.tasteOf(m);if(t&&t.left>0&&t.ratio>1.002&&(t.stat==='atk'||t.stat==='spa'))add('taste',m,tasteTxt(m,t),rep({...m,_o:{...(m._o||{}),taste:t.ratio}}),{slot:i});
    if(!m.s){const sm=all.find(x=>x.i===m.i&&x.s&&x.u!==m.u&&!team.some(y=>y.u===x.u));if(sm)add('shiny',sm,`把 ${nm2(m.i)} 换成你已有的异色`,rep(sm),{slot:i});
      else add('shinyWish',m,`要是能弄到一只同样等级阶数的异色 ${nm2(m.i)}`,rep({...m,s:1}),{slot:i,hypo:1})}
    for(const c of pool)add('swap',c,`换进 ${nm2(c.i)}，换下 ${nm2(m.i)}`,rep(c),{slot:i,out:m.i})});
  out.sort((a,b)=>(b.dw-a.dw)||((b.dd||0)-(a.dd||0))||(b.dp-a.dp));const seen=new Set(),res=[];for(const o of out){const k=o.kind+'|'+o.u;if(seen.has(k))continue;seen.add(k);res.push(o)}return res};
const nm2=id=>(D.species&&D.species.sp[id]&&D.species.sp[id].n)||('#'+id);
// ---- 练级 ----
C.xpTo=(m,target,mult=C.XP_RATE_REF)=>C.candyXpTo(m,target,{mult,cap:100});
// ---- 地区经验倍率（游戏源码 CONFIG.REGION_XP；关都不在表里默认 1.0）----
// xp.json.rate_base 按卡洛斯/合众/神奥的 1.35 倍标定；对战塔、活动、精英战给 0 经验（见主线最佳练级地图排除）。
C.REGION_XP={johto:1.25,hoenn:1.25,sinnoh:1.35,unova:1.35,kalos:1.35};
C.XP_RATE_REF=1.35;
C.regionXpMult=reg=>C.REGION_XP[reg]||1;
// reg 省略时保持旧行为（按 1.35 标定的 rate_base）；传入地区键时按真实倍率换算。
C.xpRate=(reg,slot,buddy,X=D.xp||{})=>{const sm=(X.slot_mult&&X.slot_mult[slot>=0&&slot!=null?slot:5])||1;
  const scale=reg==null?1:(C.regionXpMult(reg)/C.XP_RATE_REF);
  return (X.rate_base||0)*scale*(X.pinap||1)*sm*(buddy?(X.buddy||1.3):1)};
// 兼容旧调用：C.hours(xp,buddy) / C.simRate(slot,buddy)；第三参可选地区。
C.hours=(xp,buddy,reg)=>xp/Math.max(1,C.xpRate(reg,-1,buddy));
C.simRate=(slot,buddy,reg)=>C.xpRate(reg,slot,buddy);
C.remain=(m,target)=>C.xpTo(m,target);
C.cum=(l,x,r,mult)=>-C.xpTo({l,x,r},100,mult);
// 实测速度：用扩展存的读档记录（每条：t 时间，c 糖果总数，m {uid:[等级,经验,阶]}）。只用相邻两次读取相隔 ≤15 分钟的区间（说明游戏当时开着在跑）；用过糖果的区间作废。
C.measure=(log,uid,now=Date.now(),hours=6,mult)=>{const S=(log&&log.s)||[];const from=now-hours*3600e3;let dt=0,dx=0,pairs=0;
  for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i];if(b.t<from)continue;const ga=a.m&&a.m[uid],gb=b.m&&b.m[uid];if(!ga||!gb)continue;const gap=b.t-a.t;if(gap<=0||gap>15*60000)continue;if(!a.candies||!b.candies)continue;const keys=new Set([...Object.keys(a.candies),...Object.keys(b.candies)]);if([...keys].some(k=>(+a.candies[k]||0)!==(+b.candies[k]||0)))continue;if(ga[2]!==gb[2]||gb[0]<ga[0])continue;
    const d=C.cum(gb[0],gb[1],gb[2],mult)-C.cum(ga[0],ga[1],ga[2],mult);if(d<0)continue;dt+=gap;dx+=d;pairs++}
  const mins=dt/60000;if(mins<30||pairs<2)return {ok:false,mins,pairs};return {ok:true,mins,pairs,rate:dx/(dt/3600e3)}};

// ---- 主线道馆/联盟战模拟器（照 src-live/app.js 真实战斗公式 + 精确上下界跳过 + 全盒 6 只推荐与排列搜索）----
// 还原源码规则：Def/SpD、LEVEL_GAP=1.06^(aLv-dLv)、STAB=1.5、GYM_DAMAGE=1.3*power、
// GYM_HP_MULT=1.3*power*max(1,6/nFoes)^0.7、HP_LEVEL_SCALE=min(2.5,1+1.5*lv/100)*1.1、
// CRIT=1/24(×1.5)、命中与防连空(eo)、多段攻击、百变怪(132)变身、同速 50/50 先手、双打 2v2(小枫与小南)、autoSwitch(co+0.1)、主线编队合法性(ko/Vn)、0× 免疫退回挣扎、口味糖倍率。
const storyCache=new Map();
const STORY_CRIT_EV=1+(1/24)*0.5;
const STORY_GYM_DMG=1.3,STORY_GYM_HP=1.3,STORY_GYM_EXP=0.7,STORY_HP_BOOST=1.1;
const storyAHpBuf=new Float64Array(8),storyFHpBuf=new Float64Array(8);
const storyAPityBuf=new Uint8Array(8),storyFPityBuf=new Uint8Array(8);
const storySpecABuf=new Array(64),storySpecFBuf=new Array(64);
const storyCoBuf=new Float64Array(64),storySpeBuf=new Int8Array(64);
const storyEvABuf=new Float64Array(64),storyEvFBuf=new Float64Array(64);
const storyPermCur=new Int8Array(8),storyPermUsed=new Uint8Array(8);
const story2QId=new Int8Array(4),story2QSide=new Uint8Array(4),story2QSpe=new Float64Array(4);
function storyEffRaw(t,defTypes){
  if(!D.bloc?.tc||!defTypes?.length)return 1;
  return clampEff(t,defTypes);
}
C.storyUnit=(m,sh,opt)=>{
  const sp=D.bloc&&D.bloc.sp&&D.bloc.sp[m.i];if(!sp||!sp[0])return null;
  const b=sp[0],types=(sp[1]||[]).map(t=>String(t).toLowerCase());
  const lv=Math.max(1,Math.min(100,+m.l||1));
  const r=Math.max(0,Math.min(5,+m.r||0));
  const rk=Math.pow(1.15,r);
  const shb=1+((sh&&typeof sh.bonus==='function'&&m.s)?sh.bonus(m):0);
  const mult=rk*shb;
  const o=m._o||EMPTY_O;
  const st=(idx,k)=>Math.floor((Math.floor(2*b[idx]*lv/100)+5)*mult*(m.taste||o.taste?tasteMultOf(m,k,o):1));
  const hpRaw=Math.floor((Math.floor(2*b[0]*lv/100)+lv+10)*mult);
  const et=Math.min(2.5,1+1.5*lv/100);
  const hpMult=(opt&&opt.hpMult)||1;
  const hp=Math.max(1,Math.floor(hpRaw*et*STORY_HP_BOOST*hpMult));
  const atk=st(1,'atk'),def=st(2,'def'),spa=st(3,'spa'),spd=st(4,'spd'),spe=st(5,'spe');
  const off=Math.max(atk,spa),bulk=hp*((def+spd)/2);
  const unit={i:+m.i,u:m.u||null,l:lv,r,s:!!m.s,hp,atk,def,spa,spd,spe,off,bulk,types,phys:atk>=spa,ban:m.b||null,night:!!opt?.night,elite:opt?.elite||0,dmgMult:(opt&&opt.dmgMult)||1};
  if(unit.i===132)unit.copy={mult,m,o};
  return unit;
};
const STORY_BOX_WM=typeof WeakMap!=='undefined'?new WeakMap():null;
// Bt, Jn and Wa use different scores. Cache status variants only on first use.
function storyPairSpec(a,d,night=a.night||d.night,index=0){
  const lg=Math.pow(1.06,a.l-d.l),lvF=2*a.l/5+2;
  const dDef=d.def>1?d.def:1,dSpd=d.spd>1?d.spd:1;
  const dm=a.dmgMult||1;
  const isDitto=(a.i===132&&d.i!==132);
  const attId=isDitto?d.i:a.i,aTy=isDitto?d.types:a.types,dTy=d.types;
  if(D.moves&&D.moves.mv&&D.moves.learn&&D.bloc&&D.bloc.tc){
    const ban=a.ban,at=index/3|0,de=index%3;
    const st=isDitto?engStatsOf(attId,a.l,a.copy?.mult??Math.pow(1.15,a.r||0),a.copy?.m,a.copy?.o):a;
    const mv=engBestMove(attId,a.l,ban,st,aTy,d,dTy,d.l,null,night,null,at===1,at===2,de===1,de===2);
    const hits=mv.mhKind===2?3.1:mv.mhN;
    const sum=mv.mhKind===3?mv.base.reduce((x,y)=>x+y,0):mv.base*hits;
    const bonus=(mv.tl?1:(aTy.includes(mv.type)?1.5:1)*wxMult(null,night,mv.type)*mv.eff)*lg;
    const total=mv.mhKind===2?(mv.base-2*bonus)*mv.pow/Math.round(mv.pow/3.1)+2*bonus:mv.minBase;
    const coEv=mv.pow>0?Math.max(1,Math.floor(total*.925))*mv.acc/100:0;
    const live=!index&&client640&&livePair736(bossOptions571(attId,a.l,ban,aTy,dTy,null,night,null),a.l,st,d,a.hp,d.hp,lg);
    const lethal=live?null:engLethalMoves(attId,a.l,ban,st,aTy,d,dTy,d.l,null,night,null,dm,index);
    const status=index?null:engStatusMoves(a.i,a.l,dTy,a.ban);
    return {a,d,night,dm,mv,lethal,live,variants:index?null:[],status,
      immune:statusMask455(dTy),base:mv.base,acc:mv.acc,mhKind:mv.mhKind,mhN:hits,coEv,
      ev:sum*.925*STORY_CRIT_EV*mv.acc/100*dm};
  }
  let best=0;
  for(let i=0;i<aTy.length;i++){
    const eff=storyEffRaw(aTy[i],dTy);if(eff===0)continue;
    const pDmg=((lvF*80*a.atk/dDef)/50+2)*1.5*eff*lg;
    const sDmg=((lvF*80*a.spa/dSpd)/50+2)*1.5*eff*lg;
    const v=pDmg>sDmg?pDmg:sDmg;if(v>best)best=v;
  }
  if(best<=0)best=((lvF*50*a.atk/dDef)/50+2)*lg;
  const coEv=Math.max(1,Math.floor(best*0.925));
  return {base:best,acc:100,mhKind:0,mhN:1,dm,ev:best*0.925*STORY_CRIT_EV*dm,coEv};
}
function storyFoeOpt(target,nFoes,snap,opts){
  const pwr=(target&&+target.power>0)?+target.power:1;
  const n=Math.max(1,nFoes||1);
  const autoSwitch=opts&&opts.autoSwitch!=null?!!opts.autoSwitch:!!(snap&&snap.training&&snap.training.autoSwitch);
  return {night:!!(opts?.night??snap?.bossNight),elite:opts?.elite??target?.leagueElite??target?.elite??0,hpMult:STORY_GYM_HP*pwr*Math.pow(Math.max(1,6/n),STORY_GYM_EXP),dmgMult:STORY_GYM_DMG*pwr,power:pwr,double:!!(target&&target.double&&n>=2),autoSwitch};
}
function storyPrepUnit(u,foeU,pairMap,night=foeU[0]?.night){
  if(pairMap){const hit=pairMap.get(u);if(hit&&hit.foeU===foeU&&hit.night===night)return hit}
  const nf=foeU.length;
  const specA=new Array(nf),specF=new Array(nf),co=new Float64Array(nf),sp=new Int8Array(nf);
  const evA=new Float64Array(nf),evF=new Float64Array(nf);
  for(let fi=0;fi<nf;fi++){
    const f=foeU[fi];
    const sa=storyPairSpec(u,f,night),sf=storyPairSpec(f,u,night);
    specA[fi]=sa;specF[fi]=sf;
    evA[fi]=sa.ev;evF[fi]=sf.ev;
    // 源码 co(r,h)=log2(ttk(h->r)/ttk(r->h))，用于 autoSwitch 选人
    const ttkFtoA=sf.coEv>0?Math.max(1,u.hp/sf.coEv):1e3;
    const ttkAtoF=sa.coEv>0?Math.max(1,f.hp/sa.coEv):1e3;
    co[fi]=Math.log2(ttkFtoA/ttkAtoF);
    sp[fi]=u.spe>f.spe?1:(f.spe>u.spe?-1:0);
  }
  const rec={night,foeU,specA,specF,co,sp,evA,evF,da:evA,df:evF};
  if(pairMap)pairMap.set(u,rec);
  return rec;
}
const {floor:storyFloor,round:storyRound,imul:storyImul,max:storyMax,min:storyMin}=Math;
function storyRollSpec(spec,tHp,rngFn,pityArr,pIdx,dm){
  if(spec.pow===0||spec.mv?.pow===0)return 0;
  if(pityArr[pIdx])pityArr[pIdx]=0;
  else if(rngFn()*100>spec.acc){pityArr[pIdx]=1;return 0}
  if(spec.mhKind===0){
    let d=storyFloor(spec.base*(rngFn()<1/24?1.5:1)*(0.85+0.15*rngFn()));
    if(d<1)d=1;if(dm!==1){d=storyRound(d*dm);if(d<1)d=1}return d;
  }
  let hits=spec.mhN;
  if(spec.mhKind===2){let u=rngFn();hits=2;for(let j=0;j<4;j++){u-=ENG_MH_ODDS[j];if(u<=0)break;hits=j+3}}
  let tot=0,rem=tHp;
  for(let h=0;h<hits;h++){
    const b=spec.mhKind===3?spec.base[h]:spec.base;
    let d=storyFloor(b*(rngFn()<1/24?1.5:1)*(0.85+0.15*rngFn()));
    if(d<1)d=1;if(dm!==1){d=storyRound(d*dm);if(d<1)d=1}
    if(rem>0){tot+=d;rem-=d}
  }
  return tot;
}
// Per-combatant state persists across switches. 0..7 allies, 8..15 foes.
const storyStatus=new Uint8Array(16),storyAge=new Uint8Array(16),storyConf=new Uint8Array(16),storyLocks=new Uint8Array(16);
function storyReset(ally,foe){
  storyStatus.fill(0);storyAge.fill(0);storyConf.fill(0);storyLocks.fill(0);
  storyAPityBuf.fill(0);storyFPityBuf.fill(0);
  for(let i=0;i<ally.length;i++)storyAHpBuf[i]=ally[i].hp;
  for(let i=0;i<foe.length;i++)storyFHpBuf[i]=foe[i].hp;
}
function storyVariant(pair,i,j){
  const a=storyStatus[i],d=storyStatus[j],k=(a<=2?a*3:0)+(d===3?1:d===4?2:0);
  return k&&pair.mv?(pair.variants[k]??=storyPairSpec(pair.a,pair.d,pair.night,k)):pair;
}
function storyInflict(j,code,ch,immune,elite,rand){
  const lock=code>=3&&code<=5;
  const resist=(ENG_EL_RES[elite]??1)*(lock?storyMax(.25,.6**storyLocks[j]):1);
  if(rand()*100>=ch*resist||(immune&(1<<code)))return false;
  if(code===6){
    if(storyConf[j])return false;
    storyConf[j]=2+(rand()*4|0);
  }else{
    if(storyStatus[j])return false;
    storyStatus[j]=code;storyAge[j]=code===3?1+(rand()*3|0):0;
    if(lock)storyLocks[j]++;
  }
  return true;
}
function storyBlocked(i,u,hp,rand){
  const st=storyStatus[i];
  if(st===3){
    if(storyAge[i]){storyAge[i]--;return 1}
    storyStatus[i]=0;
  }else if(st===4){
    if(rand()>=.2)return 1;
    storyStatus[i]=0;
  }else if(st===5){storyAge[i]++;if(rand()<.25)return 1}
  if(storyConf[i]&&--storyConf[i]&&rand()<.33){
    hp[i&7]-=storyMax(1,storyFloor((2*u.l/5+2)*40*u.atk/u.def/50+2));
    return 2;
  }
  return 0;
}
function storyAfter(i,u,hp){
  const st=storyStatus[i];
  if(st===5&&storyAge[i]>=3)storyStatus[i]=0;
  if(st!==1&&st!==2)return false;
  hp[i&7]-=storyMax(1,storyFloor(u.hp/8));
  if(++storyAge[i]>=5)storyStatus[i]=0;
  return true;
}
function storyStrike(pair,i,j,hp,rand,elite){
  const k=j&7,pity=i<8?storyAPityBuf:storyFPityBuf;
  const spec=pair.live?pair:storyVariant(pair,i,j);
  const live=pair.live&&liveMove736(pair.live,storyStatus[i],storyStatus[j],(i<8?storyAHpBuf:storyFHpBuf)[i&7],hp[k],pair.dm);
  let move=live||spec.mv;
  if(move){
    let finish=!!live?.ko736;
    if(!live)for(let h=0;h<spec.lethal.length;h++){
      const f=spec.lethal[h];
      if(f.minDmg>=hp[k]){move=f.sp;finish=true;break}
    }
    if(!finish&&pair.status){
      for(let h=pair.status.length-1;h>=0;h--){
        const m=pair.status[h];
        if(m.code===6?storyConf[j]:storyStatus[j])continue;
        if(rand()<.3||move.tl)return storyInflict(j,m.code,m.ch,pair.immune,elite,rand);
        break;
      }
    }
  }
  const damage=storyRollSpec(move||spec,hp[k],rand,pity,i&7,spec.dm);
  if(!damage)return false;
  if((hp[k]-=damage)>0&&move){
    if(live&&moveRules736.cure736(move.key,storyStatus[j]))storyStatus[j]=storyAge[j]=0;
    if(storyStatus[j]===4&&move.isFire)storyStatus[j]=0;
    if(move.stCode)storyInflict(j,move.stCode===7?[1,5,4][rand()*3|0]:move.stCode,move.stCh,pair.immune,elite,rand);
  }
  return true;
}
function storySpeed(u,i){return storyStatus[i]===5?u.spe*.25:u.spe}
function storyPickAlly1(na,nf,fi,curAi,allAlive=false){
  let best=-1,bs=-1e9;
  for(let k=0;k<na;k++){
    if(!allAlive&&storyAHpBuf[k]<=0)continue;
    const s=storyCoBuf[k*nf+fi]+(k===curAi?0.1:0);
    if(s>bs){bs=s;best=k}
  }
  return best;
}
function storyTargetSeed(foeU,dbl,autoSw){
  let s=20261212^(dbl?0x5a5a5a5a:0)^(autoSw?0x3c3c3c3c:0);
  for(let i=0;i<foeU.length;i++)s=(storyImul(s,31)+(foeU[i].i|0)*131+(foeU[i].l|0)*17+storyRound(foeU[i].hp))>>>0;
  return s>>>0;
}
function storyHpMargin(allyU,foeU,na,nf){
  let aCur=0,aMax=0,fCur=0,fMax=0;
  for(let i=0;i<na;i++){if(storyAHpBuf[i]>0)aCur+=storyAHpBuf[i];aMax+=allyU[i].hp}
  for(let i=0;i<nf;i++){if(storyFHpBuf[i]>0)fCur+=storyFHpBuf[i];fMax+=foeU[i].hp}
  return (aMax>0?aCur/aMax:0)-(fMax>0?fCur/fMax:0);
}
function storyLastAlly(na){
  for(let i=0;i<na;i++)if(storyAHpBuf[i]>0)return false;
  return true;
}
function storySingleTrial(ally,foe,na,nf,autoSw,rand,elite){
  storyReset(ally,foe);
  let ai=autoSw?storyPickAlly1(na,nf,0,-1):0,fi=0,turns=0,calm=0;
  while(ai>=0&&ai<na&&fi<nf&&turns<200&&calm<8){
    turns++;calm++;
    const idx=ai*nf+fi,as=storySpeed(ally[ai],ai),fs=storySpeed(foe[fi],fi+8);
    const first=as>fs||(as===fs&&rand()>=.5);
    for(let half=0;half<2;half++){
      const mine=half?!first:first,i=mine?ai:fi+8,u=mine?ally[ai]:foe[fi],hp=mine?storyAHpBuf:storyFHpBuf;
      const block=storyBlocked(i,u,hp,rand);
      if(block===2)calm=0;
      if(!block){
        rand(); // Is and X also draw with one target
        if(mine?storyStrike(storySpecABuf[idx],ai,fi+8,storyFHpBuf,rand,elite):
          storyStrike(storySpecFBuf[idx],fi+8,ai,storyAHpBuf,rand,0))calm=0;
      }
      const killed=mine?storyFHpBuf[fi]<=0:storyAHpBuf[ai]<=0;
      if(killed&&(mine?fi+1===nf:storyLastAlly(na)))break;
      if(hp[i&7]>0&&storyAfter(i,u,hp))calm=0;
      if(killed||hp[i&7]<=0)break;
    }
    const fk=storyFHpBuf[fi]<=0,ak=storyAHpBuf[ai]<=0;
    if(fk)fi++;
    if(fi<nf&&(ak||fk))ai=autoSw?storyPickAlly1(na,nf,fi,ak?-1:ai):ai+(ak?1:0);
  }
  const hpMargin=storyHpMargin(ally,foe,na,nf);
  return {won:fi>=nf||(!elite&&hpMargin>0),hpMargin,turns};
}
function storyTargetScore(pair,i,j,hp,rand){
  const mv=pair.live?liveMove736(pair.live,storyStatus[i],storyStatus[j],(i<8?storyAHpBuf:storyFHpBuf)[i&7],hp,0):storyVariant(pair,i,j).mv;
  return (mv?mv.pow*(mv.boost736||1)*mv.eff:pair.ev)/storyMax(1,hp)*(.95+.1*rand());
}
function storyRun2v2Trial(allyU,foeU,na,nf,autoSw,rngFn,elite=foeU[0]?.elite){
  storyReset(allyU,foeU);
  let a0=-1,a1=-1,f0=-1,f1=-1;
  const fillFoes=()=>{
    if(f0>=0&&storyFHpBuf[f0]<=0)f0=-1;
    if(f1>=0&&storyFHpBuf[f1]<=0)f1=-1;
    for(let i=0;i<nf&&(f0<0||f1<0);i++){
      if(storyFHpBuf[i]<=0||i===f0||i===f1)continue;
      if(f0<0)f0=i;else if(f1<0)f1=i;
    }
  };
  const fillAllies=()=>{
    if(a0>=0&&storyAHpBuf[a0]<=0)a0=-1;
    if(a1>=0&&storyAHpBuf[a1]<=0)a1=-1;
    if(!autoSw){
      for(let i=0;i<na&&(a0<0||a1<0);i++){
        if(storyAHpBuf[i]<=0||i===a0||i===a1)continue;
        if(a0<0)a0=i;else if(a1<0)a1=i;
      }
      return;
    }
    const fn=(f0>=0?1:0)+(f1>=0?1:0);if(!fn)return;
    let b0=-1,s0=-1e9,b1=-1,s1=-1e9;
    for(let k=0;k<na;k++){
      if(storyAHpBuf[k]<=0)continue;
      let sc=((f0>=0?storyCoBuf[k*nf+f0]:0)+(f1>=0?storyCoBuf[k*nf+f1]:0))/fn;
      if(k===a0||k===a1)sc+=0.1;
      if(sc>s0){b1=b0;s1=s0;b0=k;s0=sc}else if(sc>s1){b1=k;s1=sc}
    }
    if(a0>=0&&(a0===b0||a0===b1)){if(a1<0||(a1!==b0&&a1!==b1))a1=(b0===a0?b1:b0)}
    else if(a1>=0&&(a1===b0||a1===b1)){a0=(b0===a1?b1:b0)}
    else{a0=b0;a1=b1}
  };
  fillFoes();fillAllies();
  let guard=0,calm=0;
  const qId=story2QId,qSide=story2QSide,qSpe=story2QSpe;
  while((f0>=0||f1>=0)&&(a0>=0||a1>=0)&&guard<200&&calm<8){
    guard++;calm++;
    let qn=0;
    for(let slot=0;slot<4;slot++){
      const id=slot===0?a0:slot===1?a1:slot===2?f0:f1;
      if(id<0)continue;
      const side=slot>>1,sp=storySpeed(side?foeU[id]:allyU[id],id+8*side);
      let j=qn++;
      while(j&&(qSpe[j-1]<sp||(qSpe[j-1]===sp&&rngFn()<.5))){
        qId[j]=qId[j-1];qSide[j]=qSide[j-1];qSpe[j]=qSpe[j-1];j--;
      }
      qId[j]=id;qSide[j]=side;qSpe[j]=sp;
    }
    for(let qi=0;qi<qn&&(f0>=0||f1>=0)&&(a0>=0||a1>=0);qi++){
      const u=qId[qi],mine=!qSide[qi],i=mine?u:u+8;
      if(mine?u!==a0&&u!==a1:u!==f0&&u!==f1)continue;
      const actor=mine?allyU[u]:foeU[u],hp=mine?storyAHpBuf:storyFHpBuf;
      const block=storyBlocked(i,actor,hp,rngFn);
      if(block===2)calm=0;
      let killed=false;
      if(!block&&mine){
        const v0=f0<0?-1:storyTargetScore(storySpecABuf[u*nf+f0],i,f0+8,storyFHpBuf[f0],rngFn);
        const v1=f1<0?-1:storyTargetScore(storySpecABuf[u*nf+f1],i,f1+8,storyFHpBuf[f1],rngFn);
        const tf=v1>v0?f1:f0;
        if(storyStrike(storySpecABuf[u*nf+tf],i,tf+8,storyFHpBuf,rngFn,elite))calm=0;
        killed=storyFHpBuf[tf]<=0;
      }else if(!block){
        const roll=rngFn(),ta=a0<0?a1:a1<0||roll<.5?a0:a1;
        if(storyStrike(storySpecFBuf[ta*nf+u],i,ta,storyAHpBuf,rngFn,0))calm=0;
        killed=storyAHpBuf[ta]<=0;
      }
      if(killed){fillFoes();fillAllies();if((a0<0&&a1<0)||(f0<0&&f1<0))break}
      if(hp[u]>0&&storyAfter(i,actor,hp))calm=0;
      if(hp[u]<=0){fillFoes();fillAllies()}
    }
  }
  const margin=storyHpMargin(allyU,foeU,na,nf);
  const fAlive=(f0>=0||f1>=0),aAlive=(a0>=0||a1>=0);
  const won=!fAlive?1:(!aAlive||elite?0:(margin>0?1:0));
  return {won,hpMargin:margin,turns:guard};
}
C.storyFightOnce=(ally,foe,rngFn,simOpt=null)=>{
  const na=ally.length,nf=foe.length;if(!na||!nf)return false;
  for(let ai=0;ai<na;ai++){
    const rec=storyPrepUnit(ally[ai],foe,null,simOpt?.night),off=ai*nf;
    for(let fi=0;fi<nf;fi++){storySpecABuf[off+fi]=rec.specA[fi];storySpecFBuf[off+fi]=rec.specF[fi];storyCoBuf[off+fi]=rec.co[fi];storySpeBuf[off+fi]=rec.sp[fi];storyEvABuf[off+fi]=rec.evA[fi];storyEvFBuf[off+fi]=rec.evF[fi]}
  }
  const dbl=!!(simOpt&&simOpt.double&&nf>=2),autoSw=!!(simOpt&&simOpt.autoSwitch);
  return !!(dbl?storyRun2v2Trial:storySingleTrial)(ally,foe,na,nf,autoSw,rngFn,simOpt?.elite??foe[0].elite).won;
};
// In singles without an allied knockout the picker only runs after a foe
// falls. Its choices then depend on the matchup, tie order and previous
// fighter. Two lineups selecting the same individual in every such position
// fight exactly the same seeded trial until the first ally faints. Reserve
// health still changes the margin, so store damage rather than a win score.
function leagueLine689(round,units,nf,auto,N){
  let at=-1,hp=0;
  const path=[];
  for(const u of units)hp+=u.hp;
  if(!Number.isSafeInteger(hp)||hp<=0||hp>65535)return null;
  for(let fi=0;fi<nf;fi++){
    at=auto?storyPickAlly1(units.length,nf,fi,at,true):0;
    if(at<0)return null;
    path.push(round.identify(units[at]));
  }
  const key=path.join(',');
  let row=round.lines.get(key);
  if(!row||row.turns.length<N){
    if(!row&&round.lines.size>=384)round.lines.delete(round.lines.keys().next().value);
    const turns=new Uint8Array(N),lost=new Uint16Array(N);
    if(row){turns.set(row.turns);lost.set(row.lost)}
    row={turns,lost};
    round.lines.set(key,row);
  }
  return {hp,...row};
}
function storyWinUnits(allyU,foeU,n=1000,floorWin=-1,pairMap=null,simOpt=null){
  simOpt?.checkpoint?.();
  const na=allyU.length,nf=foeU.length;
  if(!na||!nf)return {win:0,hpMargin:-1,turns:0,n:0,ally:na,foe:nf};
  const N=storyMax(16,storyMin(8000,n|0));
  // Only the league owns this per-opponent cache. Rebuild the candidate
  // pool on every request. An unavailable loan can never be returned by it.
  const tape=simOpt?.leagueTape,round=tape?.results&&floorWin<0?tape:null;
  let record;
  if(round){
    const key=allyU.map(unit=>round.identify(unit)).join(',');
    record=round.results.get(key);
    if(!record){
      if(round.results.size>=768)round.results.delete(round.results.keys().next().value);
      round.results.set(key,record={});
    }
    if(record[N])return record[N].result;
  }
  for(let ai=0;ai<na;ai++){
    const rec=storyPrepUnit(allyU[ai],foeU,pairMap,simOpt?.night);
    const off=ai*nf;
    for(let fi=0;fi<nf;fi++){
      storySpecABuf[off+fi]=rec.specA[fi];storySpecFBuf[off+fi]=rec.specF[fi];
      storyCoBuf[off+fi]=rec.co[fi];storySpeBuf[off+fi]=rec.sp[fi];
      storyEvABuf[off+fi]=rec.evA[fi];storyEvFBuf[off+fi]=rec.evF[fi];
    }
  }
  const dbl=!!(simOpt&&simOpt.double&&nf>=2);
  const autoSw=!!(simOpt&&simOpt.autoSwitch);
  // Status, finishers and residual damage invalidate fixed-move bounds.
  // 同一目标共用固定随机种子，并按试次独立重置状态（CRN），避免单次暴击导致后续所有试次失配
  const seed176=((simOpt&&simOpt.seed!=null)?simOpt.seed:storyTargetSeed(foeU,dbl,autoSw))>>>0;
  let state176=seed176||1;
  const nextRand=()=>{
    state176=state176+0x6D2B79F5|0;
    let t=storyImul(state176^state176>>>15,1|state176);
    t=t+storyImul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
  const minWinsNeeded=floorWin>=0?storyFloor(floorWin*N+1e-9)+1:0;
  // The final 1,000-trial replay begins with the same 64 independent
  // trials. Continue from the integer wins and unrounded running sums.
  const first=N>64&&record?.[64];
  let w=first?.w||0,marginSum=first?.marginSum??0,turnSum=first?.turnSum||0;
  const run=dbl?storyRun2v2Trial:storySingleTrial,elite=simOpt?.elite??foeU[0].elite;
  const line=round&&!dbl?leagueLine689(round,allyU,nf,autoSw,N):null;
  for(let trial=first?64:0;trial<N;trial++){
    const turns=line?.turns[trial];
    if(turns&&turns!==255){
      w++;marginSum+=(line.hp-line.lost[trial])/line.hp;turnSum+=turns;
      continue;
    }
    state176=((seed176^storyImul(trial+1,0x9e3779b1))>>>0)||1;
    const r=run(allyU,foeU,na,nf,autoSw,nextRand,elite);
    if(line&&!turns){
      let hp=0;
      if(r.won&&storyFHpBuf[nf-1]<=0)for(let i=0;i<na;i++){
        if(storyAHpBuf[i]<=0){hp=0;break}
        hp+=storyAHpBuf[i];
      }
      // 255 forbids reuse for this trial (combat limit is 200 turns).
      line.turns[trial]=hp?r.turns:255;
      if(hp)line.lost[trial]=line.hp-hp;
    }
    if(r.won)w++;marginSum+=r.hpMargin;turnSum+=r.turns;
    if(floorWin>=0&&w+(N-1-trial)<minWinsNeeded)return {win:-1,hpMargin:-1,turns:200,n:N,ally:na,foe:nf};
  }
  const result={win:w/N,hpMargin:marginSum/N,turns:turnSum/N,n:N,ally:na,foe:nf};
  if(record)record[N]={result,w,marginSum,turnSum};
  return result;
}
function storyBetter(a,b){
  if(!b)return true;
  if(a.win>b.win+1e-9)return true;
  if(a.win<b.win-1e-9)return false;
  if((a.hpMargin??-1)>(b.hpMargin??-1)+1e-6)return true;
  if((a.hpMargin??-1)<(b.hpMargin??-1)-1e-6)return false;
  return (a.turns??200)<(b.turns??200)-1e-6;
}
// Keep only the current series. Matchups use complete combat profiles
// including bans, transformations and the effective borrowed shiny bonus.
let leagueMemo689=null;
C.league89=(s,gyms,tier,region,offers=[],replayN=1000)=>{
  // Both worker entry points share this solver with the panel. Select the
  // request's rules before compiling either side or consulting the round memo.
  C.setTiers(s);
  const sh=C.shinyCtx(s),rule=C.BOSSRULE.league,start=Date.now();
  const owner=G.PCP?.ugOwner?.(s),day=G.PCP?.ugDate?.();
  const scope=JSON.stringify([owner,day,C.bossModel677(s),region,tier,!!s.bossNight,s.autoSwitch!==false,C.compat,gyms]);
  if(!owner||!day||leagueMemo689?.scope!==scope||leagueMemo689.profiles.size>512){
    const profiles=new Map(),keys=new WeakMap();
    const profile=unit=>{
      const known=keys.get(unit);
      if(known)return known;
      const key=JSON.stringify(unit);
      let entry=profiles.get(key);
      if(!entry){
        // The caller may edit ban lists or a Ditto's copied stats in place.
        // Own this small compiled record, never the caller's mutable array.
        entry={unit:JSON.parse(key),id:profiles.size};
        profiles.set(key,entry);
        keys.set(entry.unit,entry);
      }
      keys.set(unit,entry);
      return entry;
    };
    const rounds=gyms.map(g=>{
      const opt=storyFoeOpt(g,g.team.length,s,{elite:tier,autoSwitch:s.autoSwitch!==false});
      const enemies=g.team.map(([i])=>C.storyUnit({i:region==='unova'&&s.bossNight&&i===643?644:i,l:100,r:tier},null,opt));
      if(enemies.some(x=>!x))throw Error('缺少对手数据');
      opt.leagueTape={identify:unit=>profile(unit).id,results:new Map(),lines:new Map()};
      return {opt,enemies,cache:new WeakMap(),name:g.leaderZh||g.leader};
    });
    leagueMemo689={scope,rounds,profiles,profile};
  }
  const {rounds,profile}=leagueMemo689;
  if(!rounds.length)throw Error('尚未同步联盟名单');
  const best=new Map(),byUid=new Map();
  const guests=offers.filter(m=>m.borrowed&&!C.isLegend(m.i));
  for(const m of guests.length?s.mons.concat(guests):s.mons){
    if(!m.borrowed&&(m.w!=='box'||(s.league89?.link&&((region===s.league89.link)!==!!m.link89))))continue;
    const u=C.storyUnit({...m,r:m.r>tier?tier+(m.r-tier)*.1:m.r},sh);
    if(!u)continue;
    const weight=Math.sqrt(u.hp*(u.def+u.spd))*u.off*Math.pow(1.06,u.l-100)*(1+u.spe/1800);
    // An identical battle profile needs one trial. A second friend with
    // the same species can have a different level, rank, shiny or flavour.
    const x={m,u,weight},key=m.borrowed?'guest:'+JSON.stringify([m.i,m.l,m.r,!!m.s,m.s?borrowedShinyBonus559(m):0,tasteSig(m.taste),m.b]):
      m.i+'|'+(m.b||[]).join(',');
    byUid.set(String(m.u),x);
    if(!best.has(key)||best.get(key).weight<weight)best.set(key,x);
  }
  const base=[...best.values()].sort((a,b)=>b.weight-a.weight);
  const own=base.filter(x=>!x.m.borrowed),loans=base.filter(x=>x.m.borrowed);
  const pool=loans.length?own.slice(0,120).concat(loans).sort((a,b)=>b.weight-a.weight):own.slice(0,120);
  for(const x of pool){
    x.u=profile(x.u).unit;
    x.scores=rounds.map(r=>{
      const rec=storyPrepUnit(x.u,r.enemies,r.cache);
      return Array.from(rec.co).reduce((a,b)=>a+b,0)/r.enemies.length;
    });
    x.score=x.scores.reduce((a,b)=>a+b)/rounds.length+Math.min(...x.scores)*.4;
  }
  const legal=(t,x)=>(!x.m.borrowed||!t.some(y=>y.m.borrowed))&&C.canAdd(t.map(y=>y.m),x.m,rule);
  const seed=order=>{const t=[];for(const x of order.concat(base)){if(legal(t,x))t.push(x);if(t.length===6)return t}return null};
  const orders=[pool,[...pool].sort((a,b)=>b.score-a.score),...rounds.map((_,i)=>[...pool].sort((a,b)=>b.scores[i]-a.scores[i]))];
  const evaluate=(t,n)=>{
    const units=t.map(x=>x.u);
    const rows=rounds.map(r=>{const z=storyWinUnits(units,r.enemies,n,-1,r.cache,r.opt);
      return {name:r.name,win:z.win,margin:z.hpMargin,turns:z.turns}});
    const win=rows.reduce((v,x)=>v*x.win,1),slow=rows.reduce((v,x)=>v+x.turns,0);
    const score=rows.reduce((v,x)=>v+Math.log(x.win+.001),0)+Math.min(...rows.map(x=>x.margin))*.01-slow*.00001;
    return {t,rows,win,score,slow,loan:Number(t.some(x=>x.m.borrowed)),
      changes:valid?t.reduce((count,x,i)=>count+Number(x!==current[i]),0):0};
  };
  // The whole series must be perfect before pace can outweigh the margin.
  // Rows are means of the same n trials. Ignore floating-point summation noise.
  function pace(a,b){
    if(a.win!==1||b.win!==1)return 0;
    const delta=a.slow-b.slow;
    return (Math.abs(delta)>1e-8?delta:0)||a.loan-b.loan||a.changes-b.changes;
  }
  const screenRank=(a,b)=>a.win===1||b.win===1?b.win-a.win||pace(a,b)||b.score-a.score:b.score-a.score;
  const seen=new Set(),finals=[];
  let top=null;
  function trial(t){
    if(!t||Date.now()-start>12000)return;
    const key=JSON.stringify(t.map(x=>x.m.u));if(seen.has(key))return;seen.add(key);
    const v=evaluate(t,64);
    if(!top||screenRank(v,top)<0)top=v;
    finals.push(v);
  }
  const saved=s.eventTeams?.['league:'+region]||[];
  const current=(saved.length?saved:s.team||[]).map(u=>byUid.get(String(u)));
  const valid=current.length===6&&current.every(Boolean)&&current.filter(x=>x.m.borrowed).length<=1&&C.teamLegal(current.map(x=>x.m),rule);
  if(valid)trial(current);
  for(const order of orders){trial(seed(order));if(loans.length)trial(seed(order.filter(x=>!x.m.borrowed).concat(own)))}
  // Every legal loan gets a complete 64-trial series before any local
  // search. Borrowing can be necessary when only five own slots are usable.
  const anchor=top?.t,screened=new Set();
  for(const x of loans){
    let team=null,weak=Infinity;
    if(anchor)for(let i=0;i<6;i++){
      const rank=anchor[i].m.borrowed?-Infinity:anchor[i].score??-1e9;
      if(rank>=weak||!legal(anchor.filter((_,j)=>j!==i),x))continue;
      weak=rank;team=anchor.slice();team[i]=x;
    }
    if(!team){
      const t=[x];
      for(const v of own){if(legal(t,v))t.push(v);if(t.length===6)break}
      if(t.length===6)team=t.slice(1).concat(x);
    }
    if(!team)continue;
    trial(team);
    if(!seen.has(JSON.stringify(team.map(v=>v.m.u))))throw Error('好友合排尚未完成，保留原队');
    screened.add(x);
  }
  if(!top)throw Error('可上场成员不足，无法组成符合规则的六人队');
  const options=[...new Set(orders.flatMap(a=>a.slice(0,12)))];
  for(let pass=0;pass<3&&Date.now()-start<12000;pass++){
    const old=top;
    for(let i=0;i<6;i++){
      const t=top.t.slice(),other=t.filter((_,j)=>j!==i);
      for(const x of options)if(legal(other,x)){t[i]=x;trial(t.slice())}
    }
    for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
      const t=top.t.slice();[t[i],t[j]]=[t[j],t[i]];trial(t);
    }
    if(old===top)break;
  }
  const verified=new Map();
  function replay(t){
    const key=JSON.stringify(t.map(x=>x.m.u));
    if(!verified.has(key))verified.set(key,evaluate(t,1000));
    return verified.get(key);
  }
  for(const v of finals.sort(screenRank).slice(0,8))replay(v.t);
  const prev=valid?replay(current):null;
  if(loans.length){
    const solo=finals.find(v=>v.t.every(x=>!x.m.borrowed));
    if(solo)replay(solo.t);
  }
  const chosen=[...verified.values()].sort((a,b)=>b.win-a.win||pace(a,b)||a.loan-b.loan||b.score-a.score)[0];
  // The earnings view varies only the final replay, never the shortlist or ranking.
  const result=replayN===1000?chosen:evaluate(chosen.t,replayN);
  return {team:result.t.map(x=>x.m.u),win:result.win,rows:result.rows,prev:prev?.win??null,checked:seen.size,
    turns:result.win===1?result.slow:null,prevTurns:prev?.win===1?prev.slow:null,
    eligible:guests.length,screened:screened.size,finalists:verified.size};
};

C.storyWin=(team,foes,sh,n=1000,foeOpt=null)=>{
  const allyU=team.map(m=>C.storyUnit(m,sh)).filter(Boolean);
  const fOpt=foeOpt||storyFoeOpt(null,foes.length);
  const foeU=foes.map(m=>C.storyUnit(m,null,fOpt)).filter(Boolean);
  return storyWinUnits(allyU,foeU,n,-1,null,fOpt);
};
function storyBoxCandidates(pool,foeU,sh,uMap,pairMap,extraMons){
  const rule=C.BOSSRULE.plain;
  const bestByKey=new Map();
  for(let i=0;i<pool.length;i++){
    const m=pool[i];if(!m||!m.u)continue;
    if(m.w&&m.w!=='box')continue;
    let u=uMap.get(m.u);if(u===undefined){u=C.storyUnit(m,sh);uMap.set(m.u,u)}
    if(!u)continue;
    // 同键（非 Mega 按 mon:/shiny:/single:，Mega 按物种）只保留基础能力最强的 1 只
    const k=C.isMegaForm(m.i)?('mega:'+m.i):C.teamKey(m.i,m.s,rule);
    const pow=u.off*u.hp*(u.def+u.spd)*(1+u.spe*1e-4);
    const prev=bestByKey.get(k);
    if(!prev||pow>prev.pow)bestByKey.set(k,{m,u,pow});
  }
  const uniq=[...bestByKey.values()];
  // 大仓库先按基础战力保前 180 只（另确保当前队与微调队成员必在池内）
  uniq.sort((a,b)=>b.pow-a.pow);
  const pre=uniq.slice(0,180);
  const preU=new Set(pre.map(x=>x.m.u));
  for(const m of extraMons||[]){
    if(!m||!m.u||preU.has(m.u))continue;
    if(m.w&&m.w!=='box')continue;
    let u=uMap.get(m.u);if(u===undefined){u=C.storyUnit(m,sh);uMap.set(m.u,u)}
    if(!u)continue;
    pre.push({m,u,pow:u.off*u.hp*(u.def+u.spd)});preU.add(m.u);
  }
  const nf=foeU.length;
  const scored=[];
  for(let i=0;i<pre.length;i++){
    const item=pre[i],u=item.u,rec=storyPrepUnit(u,foeU,pairMap);
    const byFoe=new Float64Array(nf);let sc=0,maxF=0;
    for(let fi=0;fi<nf;fi++){
      const f=foeU[fi];
      const ttkF=f.hp/Math.max(1,rec.evA[fi]),ttkA=u.hp/Math.max(1,rec.evF[fi]);
      const hitsTaken=Math.max(0,Math.ceil(ttkF)-(u.spe>f.spe?1:0));
      const cleanBonus=hitsTaken<ttkA?1.2:1;
      const ms=(ttkA/Math.max(0.25,ttkF))*cleanBonus;
      byFoe[fi]=ms;sc+=ms;if(ms>maxF)maxF=ms;
    }
    scored.push({m:item.m,u,sc,byFoe,maxF});
  }
  scored.sort((a,b)=>b.sc-a.sc||(b.u.l-a.u.l)||(b.u.r-a.u.r));
  const picked=[],seenU=new Set();
  const add=c=>{if(c&&!seenU.has(c.m.u)){seenU.add(c.m.u);picked.push(c)}};
  for(let i=0;i<Math.min(36,scored.length);i++)add(scored[i]);
  // 每个对手单独保前 4 只克制专精，防止对多属性冠军队漏掉关键对策
  for(let fi=0;fi<nf;fi++){
    const sp=scored.slice().sort((a,b)=>b.byFoe[fi]-a.byFoe[fi]);
    for(let j=0;j<Math.min(4,sp.length);j++)add(sp[j]);
  }
  for(const m of extraMons||[]){
    if(!m||!m.u||seenU.has(m.u))continue;
    const hit=scored.find(c=>c.m.u===m.u);
    if(hit)add(hit);
  }
  return {picked,scored};
}
// 从箱子找微调换人：严格遵循主线编队合法性（最多 1 只 Mega、无重复同体/互斥形态）
C.storyBestSwaps=(team,foes,pool,sh,n=150,foeOpt=null,pairMap=null,uMap=null)=>{
  const fOpt=foeOpt||storyFoeOpt(null,foes.length);
  const foeU=foes.map(m=>C.storyUnit(m,null,fOpt)).filter(Boolean);
  const um=uMap||new Map(),pm=pairMap||new Map();
  const getU=m=>{let u=um.get(m.u);if(u===undefined){u=C.storyUnit(m,sh);um.set(m.u,u)}return u};
  const nSearch=Math.min(n,fOpt.double?90:120),nScr=Math.min(40,nSearch);
  let cur=team.slice(),curU=cur.map(getU).filter(Boolean);
  const base0=storyWinUnits(curU,foeU,nSearch,-1,pm,fOpt);
  let best=base0;
  const rule=C.BOSSRULE.plain;
  if(best.win<1-1e-9&&curU.length===cur.length&&cur.length>0){
    const {picked:cands}=storyBoxCandidates(pool,foeU,sh,um,pm,cur);
    const lim=Math.min(24,cands.length);
    let improved=true,guard=0;
    while(improved&&guard++<2&&best.win<1-1e-9){
      improved=false;
      for(let s=0;s<cur.length&&best.win<1-1e-9;s++){
        let local=null,lb=best;
        const tM=cur.slice(),tU=curU.slice();
        const rest=cur.filter((_,j)=>j!==s);
        for(let ci=0;ci<lim;ci++){
          const c=cands[ci];
          if(cur.some(x=>x.u===c.m.u))continue;
          if(!C.canAdd(rest,c.m,rule))continue;
          tM[s]=c.m;tU[s]=c.u;
          const q=storyWinUnits(tU,foeU,nScr,-1,pm,fOpt);
          if(q.win<lb.win-0.12||(q.win<=1e-9&&lb.win<=1e-9&&q.hpMargin<lb.hpMargin-0.02))continue;
          const r=nScr===nSearch?q:storyWinUnits(tU,foeU,nSearch,lb.win<1-1e-9&&lb.win>0?lb.win:-1,pm,fOpt);
          if(r.win>=0&&storyBetter(r,lb)){lb=r;local={slot:s,out:cur[s],inn:c.m,u:c.u,res:r};if(lb.win>=1-1e-9)break}
        }
        if(local){
          cur[local.slot]=local.inn;curU[local.slot]=local.u;
          best=local.res;improved=true;
        }
      }
    }
  }
  const finN=Math.max(n,800);
  const fin=storyWinUnits(curU,foeU,finN,-1,pm,fOpt);
  const baseFin=storyWinUnits(team.map(getU).filter(Boolean),foeU,finN,-1,pm,fOpt);
  if(fin.win<baseFin.win-1e-12){
    return {team:team.slice(),win:baseFin.win,hpMargin:baseFin.hpMargin,turns:baseFin.turns,n:baseFin.n,swaps:[],baseWin:baseFin.win};
  }
  const swaps=[];
  for(let s=0;s<cur.length;s++)if(cur[s]&&team[s]&&cur[s].u!==team[s].u)swaps.push({slot:s,out:team[s],inn:cur[s],win:fin.win});
  return {team:cur,win:fin.win,hpMargin:fin.hpMargin,turns:fin.turns,n:fin.n,swaps,baseWin:baseFin.win};
};
// 出战顺序排列搜索（K!<=720：先 O(K!) 确定性速评剪枝取前 12 名，再固定种子精算 + 两两局部交换）
function storyBestOrder(team,foeU,sh,fOpt,uMap,pairMap,nPerm=150){
  const K=team.length;
  if(K<=1){
    const u=team.map(m=>uMap.get(m.u)||C.storyUnit(m,sh)).filter(Boolean);
    const r=storyWinUnits(u,foeU,nPerm,-1,pairMap,fOpt);
    return {team:team.slice(),res:r};
  }
  const nf=foeU.length;
  const units=team.map(m=>{let u=uMap.get(m.u);if(!u){u=C.storyUnit(m,sh);uMap.set(m.u,u)}return u});
  const preps=units.map(u=>storyPrepUnit(u,foeU,pairMap));
  const candPerms=[];
  const seenKey=new Set();
  const addPerm=p=>{const k=p.join(',');if(!seenKey.has(k)){seenKey.add(k);candPerms.push(p.slice())}};
  // 1) 原顺序 + 贪心首领对位顺序（第 i 位优先配第 min(i,nf-1) 个对手）
  addPerm(Array.from({length:K},(_,i)=>i));
  {
    const used=new Uint8Array(K),gp=[];
    for(let s=0;s<K;s++){
      const fi=Math.min(s,nf-1);let bi=-1,bs=-1e9;
      for(let k=0;k<K;k++){if(used[k])continue;const v=preps[k].co[fi];if(v>bs){bs=v;bi=k}}
      if(bi>=0){used[bi]=1;gp.push(bi)}
    }
    if(gp.length===K)addPerm(gp);
  }
  // 2) 全排列确定性预期伤害速评（K<=6 最多 720 次，耗时 <1ms）
  const topDet=[];
  const evalDetSeq=perm=>{
    for(let i=0;i<K;i++){
      const u=units[perm[i]],rec=preps[perm[i]],off=i*nf;
      storyAHpBuf[i]=u.hp;
      for(let fi=0;fi<nf;fi++){storyEvABuf[off+fi]=rec.evA[fi];storyEvFBuf[off+fi]=rec.evF[fi];storySpeBuf[off+fi]=rec.sp[fi]}
    }
    for(let fi=0;fi<nf;fi++)storyFHpBuf[fi]=foeU[fi].hp;
    let ai=0,fi=0,guard=0;
    while(ai<K&&fi<nf&&guard++<200){
      const idx=ai*nf+fi;
      const da=storyEvABuf[idx]>1?storyEvABuf[idx]:1;
      const df=storyEvFBuf[idx]>1?storyEvFBuf[idx]:1;
      if(storySpeBuf[idx]>=0){storyFHpBuf[fi]-=da;if(storyFHpBuf[fi]>0)storyAHpBuf[ai]-=df}
      else{storyAHpBuf[ai]-=df;if(storyAHpBuf[ai]>0)storyFHpBuf[fi]-=da}
      if(storyFHpBuf[fi]<=0)fi++;
      if(storyAHpBuf[ai]<=0)ai++;
    }
    let aCur=0,aMax=0,fCur=0,fMax=0;
    for(let i=0;i<K;i++){if(storyAHpBuf[i]>0)aCur+=storyAHpBuf[i];aMax+=units[perm[i]].hp}
    for(let i=0;i<nf;i++){if(storyFHpBuf[i]>0)fCur+=storyFHpBuf[i];fMax+=foeU[i].hp}
    const margin=(aMax>0?aCur/aMax:0)-(fMax>0?fCur/fMax:0);
    const won=fi>=nf?1:(ai>=K?0:(margin>0?1:0));
    return won*10+margin-guard*1e-4;
  };
  storyPermUsed.fill(0);
  const dfs=d=>{
    if(d===K){
      const sc=evalDetSeq(storyPermCur);
      if(topDet.length<12||sc>topDet[topDet.length-1].sc){
        topDet.push({p:Array.from(storyPermCur.subarray(0,K)),sc});
        topDet.sort((x,y)=>y.sc-x.sc);
        if(topDet.length>12)topDet.length=12;
      }
      return;
    }
    for(let i=0;i<K;i++){
      if(storyPermUsed[i])continue;
      storyPermUsed[i]=1;storyPermCur[d]=i;dfs(d+1);storyPermUsed[i]=0;
    }
  };
  if(K<=6)dfs(0);
  for(let i=0;i<topDet.length;i++)addPerm(topDet[i].p);
  // 3) 固定种子 MC 精评候选排列；autoSwitch 开启时以顺序出战表现作次级排位，使推荐顺序始终有实战意义
  const nP=fOpt.double?Math.min(100,nPerm):nPerm;
  const seqOpt=fOpt.autoSwitch?{...fOpt,autoSwitch:false}:null;
  const evalPerm=p=>{
    const u=p.map(i=>units[i]);
    const main=storyWinUnits(u,foeU,nP,-1,pairMap,fOpt);
    const tie=seqOpt?storyWinUnits(u,foeU,Math.min(80,nP),-1,pairMap,seqOpt):main;
    return {p,main,tie};
  };
  const betterPerm=(a,b)=>{
    if(!b)return true;
    if(Math.abs(a.main.win-b.main.win)>1e-9)return a.main.win>b.main.win;
    if(Math.abs(a.main.hpMargin-b.main.hpMargin)>1e-6)return a.main.hpMargin>b.main.hpMargin;
    if(seqOpt){
      if(Math.abs(a.tie.win-b.tie.win)>1e-9)return a.tie.win>b.tie.win;
      if(Math.abs(a.tie.hpMargin-b.tie.hpMargin)>1e-6)return a.tie.hpMargin>b.tie.hpMargin;
    }
    return a.main.turns<b.main.turns-1e-6;
  };
  let best=null;
  for(let i=0;i<candPerms.length;i++){
    const ev=evalPerm(candPerms[i]);
    if(betterPerm(ev,best))best=ev;
  }
  // 4) 对最优排列再做一轮相邻/全对调保证局部最优（已 100% 且双打时跳过冗余对调）
  if(!(fOpt.double&&best.main.win>=1-1e-9)){
    const baseP=best.p.slice();
    for(let i=0;i<K;i++){
      for(let j=i+1;j<K;j++){
        const p2=baseP.slice();const tmp=p2[i];p2[i]=p2[j];p2[j]=tmp;
        const k=p2.join(',');if(seenKey.has(k))continue;seenKey.add(k);
        const ev=evalPerm(p2);
        if(betterPerm(ev,best))best=ev;
      }
    }
  }
  return {team:best.p.map(i=>team[i]),res:best.main};
}
// 从全盒子（非打工/占用，含当前队）从零挑选最强主线 6 只并做最优出战顺序排列搜索
C.storyBestTeam=(foes,pool,sh,foeOpt=null,seedTeams=[],pairMap=null,uMap=null,nFinal=1000)=>{
  const fOpt=foeOpt||storyFoeOpt(null,foes.length);
  const foeU=foes.map(m=>C.storyUnit(m,null,fOpt)).filter(Boolean);
  const um=uMap||new Map(),pm=pairMap||new Map();
  const rule=C.BOSSRULE.plain;
  const avail=(pool||[]).filter(m=>m&&m.u&&(!m.w||m.w==='box')&&C.storyUnit(m,sh));
  if(!avail.length)return {team:[],order:[],win:0,hpMargin:-1,turns:0,n:0};
  // 盒子总数 <= 6 时取全部合法（若全员本就合法则全部入选）
  if(avail.length<=6){
    const chosen=C.teamLegal(avail,rule)?avail.slice():(()=>{const t=[];for(const m of avail)if(C.canAdd(t,m,rule))t.push(m);return t.length?t:avail.slice()})();
    const ord=storyBestOrder(chosen,foeU,sh,fOpt,um,pm,Math.min(180,nFinal));
    const u=ord.team.map(m=>um.get(m.u)||C.storyUnit(m,sh)).filter(Boolean);
    const fin=storyWinUnits(u,foeU,nFinal,-1,pm,fOpt);
    return {team:ord.team,order:ord.team.map(m=>m.u),win:fin.win,hpMargin:fin.hpMargin,turns:fin.turns,n:fin.n};
  }
  const extra=[];
  for(const st of seedTeams||[])for(const m of st||[])extra.push(m);
  const {picked:cands}=storyBoxCandidates(pool,foeU,sh,um,pm,extra);
  if(!cands.length)return {team:[],order:[],win:0,hpMargin:-1,turns:0,n:0};
  const nf=foeU.length;
  // 种子 A：多属性覆盖贪心（快速构造克制全队的均衡 6 只）
  const covTeam=[];const covMax=new Float64Array(nf);
  while(covTeam.length<6){
    let bestC=null,bestGain=-1e9;
    for(let i=0;i<cands.length;i++){
      const c=cands[i];
      if(covTeam.some(x=>x.u===c.m.u))continue;
      if(!C.canAdd(covTeam,c.m,rule))continue;
      let gain=0;
      for(let fi=0;fi<nf;fi++){
        const v=c.byFoe[fi];
        if(v>covMax[fi])gain+=(v-covMax[fi]);
        gain+=v*0.35;
      }
      if(gain>bestGain){bestGain=gain;bestC=c}
    }
    if(!bestC)break;
    covTeam.push(bestC.m);
    for(let fi=0;fi<nf;fi++)if(bestC.byFoe[fi]>covMax[fi])covMax[fi]=bestC.byFoe[fi];
  }
  // 种子 B：模拟贪心（逐槽模拟加人，优先抬升实际胜率与剩余血量）
  const nFast=fOpt.double?40:50,nSearch=fOpt.double?90:120,nScr=40;
  const topG=cands.slice(0,18);
  const simTeam=[];const simU=[];
  while(simTeam.length<6){
    let bestC=null,bestR=null;
    for(let i=0;i<topG.length;i++){
      const c=topG[i];
      if(simTeam.some(x=>x.u===c.m.u))continue;
      if(!C.canAdd(simTeam,c.m,rule))continue;
      simU.push(c.u);
      const r=storyWinUnits(simU,foeU,nFast,-1,pm,fOpt);
      simU.pop();
      if(storyBetter(r,bestR)){bestR=r;bestC=c}
    }
    if(!bestC)break;
    simTeam.push(bestC.m);simU.push(bestC.u);
  }
  // 收集所有合法种子（覆盖贪心、模拟贪心、微调队、当前队），取最优种子做局部 1-swap 精修
  const seedList=[],seedSet=new Set();
  const pushSeed=t=>{
    if(!t||!t.length)return;
    const clean=t.filter(m=>m&&m.u&&(!m.w||m.w==='box')&&(um.get(m.u)||C.storyUnit(m,sh)));
    if(!clean.length||!C.teamLegal(clean,rule))return;
    const k=clean.map(m=>m.u).slice().sort().join(',');
    if(seedSet.has(k))return;seedSet.add(k);
    const u=clean.map(m=>{let x=um.get(m.u);if(!x){x=C.storyUnit(m,sh);um.set(m.u,x)}return x});
    seedList.push({team:clean.slice(),u,res:storyWinUnits(u,foeU,nSearch,-1,pm,fOpt)});
  };
  pushSeed(covTeam);pushSeed(simTeam);
  for(const st of seedTeams||[])pushSeed(st);
  seedList.sort((a,b)=>storyBetter(a.res,b.res)?-1:storyBetter(b.res,a.res)?1:0);
  const swapPool=cands.slice(0,24);
  let bestBeam=seedList[0];
  {
    let cur=bestBeam.team.slice(),curU=bestBeam.u.slice(),curR=bestBeam.res;
    const maxPass=curR.win>=1-1e-9?1:2;
    const lim=curR.win>=1-1e-9?12:swapPool.length;
    for(let pass=0;pass<maxPass;pass++){
      let imp=false;
      for(let s=0;s<cur.length;s++){
        const rest=cur.filter((_,j)=>j!==s);
        let local=null,lb=curR;
        const tU=curU.slice();
        for(let ci=0;ci<lim;ci++){
          const c=swapPool[ci];
          if(cur.some(x=>x.u===c.m.u))continue;
          if(!C.canAdd(rest,c.m,rule))continue;
          tU[s]=c.u;
          const q=storyWinUnits(tU,foeU,nScr,-1,pm,fOpt);
          if(q.win<lb.win-0.12||(q.win<=1e-9&&lb.win<=1e-9&&q.hpMargin<lb.hpMargin-0.02))continue;
          const fl=lb.win<1-1e-9&&lb.win>0?lb.win:-1;
          const r=storyWinUnits(tU,foeU,nSearch,fl,pm,fOpt);
          if(r.win>=0&&storyBetter(r,lb)){lb=r;local={m:c.m,u:c.u,res:r}}
        }
        if(local){cur[s]=local.m;curU[s]=local.u;curR=local.res;imp=true}
      }
      if(!imp)break;
    }
    bestBeam={team:cur,u:curU,res:curR};
  }
  // 最优出战顺序排列搜索
  const ord=storyBestOrder(bestBeam.team,foeU,sh,fOpt,um,pm,Math.min(150,nFinal));
  const ordU=ord.team.map(m=>um.get(m.u)||C.storyUnit(m,sh)).filter(Boolean);
  const fin=storyWinUnits(ordU,foeU,nFinal,-1,pm,fOpt);
  return {team:ord.team,order:ord.team.map(m=>m.u),win:fin.win,hpMargin:fin.hpMargin,turns:fin.turns,n:fin.n};
};
// 主线最佳练级地图：按真实经验效率排（剔除神奥/卡洛斯 post 低经验刷钱图；合众通关/解锁巨人洞窟后纳入巨人洞窟）。
C.NO_XP_PLACE=/对战塔|活动|精英|Battle Tower|tower|elite|event/i;
C.storyBestFarm=(snap,farm,live)=>{
  const regs=(farm&&farm.regions)||[];
  const to=snap?.towerInput?.to??snap?.link?.to,side=snap?.linkSide??snap?.link?.side;
  const allowed=rg=>!to||((rg===to)===(side==='to'));
  const badges=new Set((snap&&snap.story&&snap.story.badges)||[]);
  const unlocked=Math.max(0,+(snap&&snap.story&&snap.story.unlocked)||0);
  const order=['kanto','johto','hoenn','sinnoh','unova','kalos'];
  const champ={kanto:'Maître',johto:'Maître Johto',hoenn:'Maître Hoenn',sinnoh:'Maître Sinnoh',unova:'Maître Unys',kalos:'Maître Kalos'};
  const liveCh=(live&&live.ch)||(D.live&&D.live.ch)||[];
  const clearedAll=!!(champ.kalos&&badges.has(champ.kalos))||unlocked>=(liveCh.length?liveCh.length-1:101);
  let maxRegIdx=clearedAll?order.length-1:0;
  if(!clearedAll){for(let i=0;i<=Math.min(unlocked,liveCh.length-1);i++){const rg=liveCh[i]&&liveCh[i][1];const ix=order.indexOf(rg);if(ix>maxRegIdx)maxRegIdx=ix}}
  const unlockedLabels=new Set();
  for(let i=0;i<=Math.min(unlocked,liveCh.length-1);i++)if(liveCh[i]?.[0])unlockedLabels.add(liveCh[i][0]);
  const chUnlocked=(row,rg)=>{
    if(clearedAll||!unlockedLabels.size)return true;
    const lbl=String(row.ch||'');
    if(unlockedLabels.has(lbl))return true;
    const idx=liveCh.findIndex(x=>x&&x[1]===rg&&x[0]===lbl);
    if(idx>=0)return idx<=unlocked;
    const m=lbl.match(/第(\d+)章/);
    if(m){
      const first=liveCh.findIndex(x=>x&&x[1]===rg);
      if(first>=0)return first+Number(m[1])-1<=unlocked;
    }
    return true;
  };
  const out=[];
  for(const r of regs){
    const rg=r.rg;if(!rg||!allowed(rg))continue;const rix=order.indexOf(rg);if(rix<0||rix>maxRegIdx)continue;
    const cleared=!!(champ[rg]&&badges.has(champ[rg]));
    const cands=[r.pre,r.xp,cleared?r.post:null].filter(x=>x&&x.ch&&!C.NO_XP_PLACE.test(x.ch)&&(+x.xp||0)>0&&chUnlocked(x,rg));
    if(!cands.length)continue;
    const maxRegXp=Math.max(...cands.map(x=>+x.xp||0));
    // 剔除刷钱图（如神奥银河队基地 xp=19566、卡洛斯闪焰队 xp=57668）
    const xpCands=cands.filter(x=>(+x.xp||0)>=maxRegXp*0.6);
    const measured=xpCands.filter(x=>x.xpPerTurn>0).sort((a,b)=>(+b.xpPerTurn)-(+a.xpPerTurn));
    const ref=measured[0]||null;
    let bestRow=null;
    for(const row of xpCands){
      const xp=+row.xp||0;
      const xpt=row.xpPerTurn>0?+row.xpPerTurn:(ref?(+ref.xpPerTurn)*(xp/Math.max(1,+ref.xp||1)):null);
      const turns=xpt>0?xp/xpt:null;
      const loopMin=turns!=null?turns*10/60:(xp/Math.max(1,C.xpRate(rg,0,false)))*60;
      const xpPerHour=loopMin>0?xp/(loopMin/60):0;
      if(!bestRow||xpPerHour>bestRow.xpPerHour){
        bestRow={reg:rg,zh:r.zh||rg,place:row.ch,xp,xpPerTurn:xpt,loopMin,xpPerHour,cleared,team:row.team||null,name:row.name||null};
      }
    }
    if(bestRow)out.push(bestRow);
  }
  // 合众第18章「巨人洞窟」（ch 83）：解锁或拿合众冠军徽章后纳入，口径与 xp.json / 巨人洞窟一拖五一致
  if(allowed('unova')&&(clearedAll||badges.has('Maître Unys')||unlocked>=83)){
    const gcRate=(D.xp&&D.xp.rate_base)||7270000;
    const gcLoopMin=74/60; // ~74s 完整一循环（见 giant.js）
    out.push({reg:'unova',zh:'合众',place:'合众第18章「巨人洞窟」',xp:Math.round(gcRate*gcLoopMin/60),xpPerTurn:null,loopMin:gcLoopMin,xpPerHour:gcRate,cleared:true,team:null,name:'巨人洞窟'});
  }
  out.sort((a,b)=>b.xpPerHour-a.xpPerHour||b.xp-a.xp);
  return out;
};
// 队伍 6 只并行获得经验（非串行求和）：领队 ×1.1、第2位 ×1.02081、第3位 ×1.006、拍档 ×1.3，总耗时取瓶颈成员 max。
C.storyLevelHours=(mons,targetLv,farmRow,buddyUid)=>{
  if(!farmRow||!targetLv)return null;
  const rate=farmRow.xpPerHour||0;if(rate<=0)return null;
  const smArr=(D.xp&&D.xp.slot_mult)||[1.1,1.02081,1.006,1,1,1];
  const bMult=(D.xp&&D.xp.buddy)||1.3;
  let need=0,maxHs=0;const detail=[];
  (mons||[]).forEach((m,idx)=>{
    const level=Array.isArray(targetLv)?targetLv[idx]:targetLv;
    if(!m||!level||(m.l||0)>=level)return;
    const xp=C.xpTo(m,level,C.regionXpMult(farmRow.reg));
    const slotM=smArr[idx<smArr.length?idx:smArr.length-1]||1;
    const isBuddy=buddyUid!=null&&String(m.u)===String(buddyUid);
    const mRate=rate*slotM*(isBuddy?bMult:1);
    const hs=xp/Math.max(1,mRate);
    need+=xp;if(hs>maxHs)maxHs=hs;
    detail.push({u:m.u,i:m.i,xp,hs,rate:mRate});
  });
  return {need,hours:maxHs,detail,place:farmRow.place,reg:farmRow.reg,xpPerHour:rate};
};
// Per-frontier training ceilings. In a split collection, the newly opened
// region has its own ceiling until its league is cleared. Chapter 20 skips
// the non-gym chapter. Previews never assume future badges.
C.storyCap=snap=>{
  const front=snap.story?.unlocked,side=snap.linkSide??snap.link?.side;
  if(!Number.isInteger(front)||side==='from')return 100;
  if(!side&&front>=14&&!snap.travelTo?.includes(D.live?.ch?.[front]?.[1]))return 100;
  return chapterCaps[front]||chapterCaps[front+1]||100;
};
// Compare legal teams with the same number of slots. Screen with short
// trials, then verify each finalist at full precision including the order.
// No hypothetical ranks, evolutions, shinies, moves or taste upgrades.
function storyPotential(pool,foes,foeU,sh,fOpt,required,n,cap,seeds,snap,target,soloOnly){
  // Keep a margin between the fast approximation and the requested replay rate.
  const gate=required===.8 ? .88 : required;
  const replayGate=required===.8 ? .86 : required;
  const until=Date.now()+21000,refineUntil=until-10500;
  const rule=C.BOSSRULE.plain,by=new Map(pool.map(m=>[m.u,m]));
  if(!foeU.length)return null;
  const probe=Math.min(cap,Math.max(...foes.map(m=>m.l)));
  const units=new Map(),pairs=new Map(),memo=new Map();
  const unit=(m,l)=>{
    let levels=units.get(m.u);
    if(!levels)units.set(m.u,levels=new Map());
    if(!levels.has(l))levels.set(l,C.storyUnit({...m,l},sh));
    return levels.get(l);
  };
  const ids=new Map(pool.map((m,i)=>[m.u,i]));
  const score=(team,levels,trials,cut=false)=>{
    const k=team.map((m,i)=>ids.get(m.u)*101+levels[i]).join('.')+'/'+trials;
    if(memo.has(k))return memo.get(k);
    const us=team.map((m,i)=>unit(m,levels[i]));
    const win=storyWinUnits(us,foeU,trials,cut?gate-0.5/trials:-1,pairs,fOpt).win;
    if(win>=0)memo.set(k,win);
    return win;
  };
  // Zero training wins the tie-break only. A high-level current party
  // is a safe fallback, not a lower bound on the mean level.
  let ready=null;
  const minTotal=pool.map(m=>m.l).sort((a,b)=>a-b).slice(0,6).reduce((a,b)=>a+b,0);
  const finish=r=>{
    if(!ready)return r;
    if(!r?.reachable||r.total>=ready.total)return ready;
    return {...r,ready};
  };
  const checks=new Map();
  let sent=false;
  function preview(t,lv,separate){
    if(sent||!C.storyPreview)return;
    sent=true;
    C.storyPreview({scope:C.storyRoster(snap).scope,team:t.map(m=>m.u),
      levels:lv.slice(),solo:!!soloOnly,separate,win:score(t,lv,n)});
  }
  for(const t of seeds){
    if(t.length!==Math.min(6,pool.length)||!C.teamLegal(t,rule)||!t.every(m=>by.has(m.u)&&unit(m,m.l)))continue;
    const lv=t.map(m=>m.l),key=t.map(m=>ids.get(m.u)).join('.')+'/'+lv.join('.');
    if(checks.has(key)||score(t,lv,n,true)<gate||!C.verifyStory)continue;
    preview(t,lv,false);
    const verified=C.verifyStory(target,snap,t,lv,fOpt.autoSwitch,replayGate,null,fOpt.checkpoint);
    checks.set(key,verified);
    if(verified?.win>=replayGate){
      ready={t,lv,total:lv.reduce((a,b)=>a+b,0),extra:0,win:score(t,lv,n),reachable:true,verified};
      if(ready.total===minTotal)return ready;
      break;
    }
  }
  const rows=[];
  for(const m of pool){
    const u=unit(m,probe);if(!u)continue;
    const {co,sp}=storyPrepUnit(u,foeU,pairs);
    const match=Array.from(co,(x,i)=>Math.max(-8,Math.min(8,x))+0.2*sp[i]);
    rows.push({m,match,power:match.reduce((a,b)=>a+b,0)/match.length});
  }
  if(!rows.length||!foeU.length)return ready;
  const ranked=rows.slice().sort((a,b)=>b.power-a.power||a.m.l-b.m.l);
  const top=ranked.map(x=>x.m);
  const cheap=ranked.slice().sort((a,b)=>a.m.l-b.m.l).map(x=>x.m);
  const orders=[],seen=new Set();
  function add(list,fill=top){
    const team=[];
    for(const m of [...list,...fill]){
      const real=by.get(m?.u);
      if(real&&unit(real,probe)&&C.canAdd(team,real,rule))team.push(real);
      if(team.length===6)break;
    }
    const key=team.map(m=>ids.get(m.u)).join('.');
    if(key&&!seen.has(key)){seen.add(key);orders.push(team)}
  }
  for(const team of seeds)add(team);
  add(top);add(cheap);
  // Try an already trained lead with the least costly legal back line.
  // This matters when the box contains multiple generations of levels.
  if(ready){
    for(const m of ready.t)add([m],cheap);
    if(fOpt.double)for(let i=1;i<ready.t.length;i++)add([ready.t[0],ready.t[i]],cheap);
  }
  const specialists=foeU.map((_,i)=>rows.slice().sort((a,b)=>b.match[i]-a.match[i]).slice(0,3).map(x=>x.m));
  add(specialists.flat());
  const projected=pool.map(m=>({...m,l:probe}));
  const ordered=C.storyBestTeam(foes,projected,sh,fOpt,[],new Map(),new Map(),150).team;
  add(ordered);
  for(const count of [1,2,3,4,5]){
    add(ordered.slice(0,count),cheap);
    add(top.slice(0,count),cheap);
  }
  for(const m of new Set([...top.slice(0,5),...specialists.map(x=>x[0]),...seeds.flat()])){
    if(m)add([m],cheap);
  }
  const size=Math.max(...orders.map(t=>t.length));
  const sum=a=>a.reduce((x,y)=>x+y,0);
  const base=t=>t.map(m=>m.l);
  const costs=(t,lv,win)=>({t,lv,win,total:sum(lv),extra:sum(lv)-sum(base(t)),trainees:lv.reduce((n,l,i)=>n+(l>t[i].l),0)});
  const compare=(a,b)=>a.total-b.total||a.extra-b.extra||a.trainees-b.trainees||b.win-a.win;
  const quick=fOpt.double?32:40;
  const short=[],fallback=[];
  // A threshold can be applied to only the front part of a team. The rest
  // can remain at their current level if the lead already covers the fight.
  function ladder(t,count){
    const start=base(t),at=l=>start.map((v,i)=>i<count?Math.max(v,l):v);
    let low=Math.min(...start.slice(0,count)),high=cap;
    const max=at(cap),peak=score(t,max,quick);
    if(count===size)fallback.push(costs(t,max,peak));
    if(peak<gate-.10)return;
    while(low<high){
      const mid=(low+high)>>1;
      if(score(t,at(mid),quick,true)>=gate)high=mid;else low=mid+1;
    }
    const lv=at(high),r=costs(t,lv,score(t,lv,quick));
    r.count=count;short.push(r);
  }
  for(const t of orders){
    if(t.length!==size)continue;
    ladder(t,size);
    if(size>1)ladder(t,1);
    if(size>2)ladder(t,2);
  }
  short.sort(compare);fallback.sort((a,b)=>b.win-a.win||compare(a,b));
  let best=null,near=null;
  function verify(t,lv){
    const win=score(t,lv,n);
    const r=costs(t,lv,win);
    if(!near||win>near.win||win===near.win&&compare(r,near)<0)near=r;
    if(win>=gate&&(!best||compare(r,best)<0))best=r;
    return win>=gate;
  }
  for(const t of orders.slice(0,3))if(t.length===size)verify(t,base(t));
  const tested=new Set();
  for(const r of short){
    const k=r.t.map(m=>ids.get(m.u)).join('.')+'/'+r.lv.join('.');
    if(tested.has(k))continue;
    tested.add(k);if(tested.size>6)break;
    if(!verify(r.t,r.lv)){
      for(const step of [1,2]){
        const lv=r.lv.map((v,i)=>i<r.count&&v<cap?Math.min(cap,v+step):v);
        if(verify(r.t,lv))break;
      }
    }
  }
  if(!best)for(const r of fallback.slice(0,6))verify(r.t,r.lv);
  // If the cap prevents leveling further, test legal substitutions and order
  // changes at the cap before giving up. Validate with the full replay below.
  function atLimit(){
    if(!fallback.length||Date.now()>=until)return null;
    let seed=fallback.slice(0,8).map(r=>costs(r.t,r.lv,score(r.t,r.lv,n))).sort((a,b)=>b.win-a.win)[0];
    const bench=[...new Set([...specialists.flat(),...top.slice(0,18)])];
    const max=t=>t.map(m=>Math.max(m.l,cap));
    const seen=new Set();
    for(let pass=0;pass<3&&Date.now()<until;pass++){
      const trials=[];
      function addTest(t){
        const key=t.map(m=>m.u).join(',');
        if(seen.has(key)||!C.teamLegal(t,rule))return;
        seen.add(key);const lv=max(t);
        trials.push(costs(t,lv,score(t,lv,96)));
      }
      for(let i=0;i<size;i++){
        for(let j=0;j<i;j++){const t=seed.t.slice();[t[i],t[j]]=[t[j],t[i]];addTest(t)}
        for(const m of bench)if(!seed.t.includes(m)){const t=seed.t.slice();t[i]=m;addTest(t)}
      }
      const ranked=trials.sort((a,b)=>b.win-a.win).slice(0,10).map(r=>costs(r.t,r.lv,score(r.t,r.lv,n))).sort((a,b)=>b.win-a.win);
      if(!ranked.length||ranked[0].win<=seed.win)break;
      seed=ranked[0];
    }
    if(seed.win<required||Date.now()>=until||!C.verifyStory)return null;
    const test=C.verifyStory(target,snap,seed.t,seed.lv,fOpt.autoSwitch,Math.min(replayGate,required+.035),null,fOpt.checkpoint);
    if(test?.win>=Math.min(replayGate,required+.035)&&!test.failed)return {...seed,reachable:true,verified:test,separate:!!soloOnly};
    return null;
  }
  if(!best){
    const atCap=fallback.slice(0,6).map(r=>costs(r.t,r.lv,score(r.t,r.lv,n)));
    const strongest=atCap.sort((a,b)=>b.win-a.win||compare(a,b))[0]||near;
    return finish(atLimit()||(strongest&&{...strongest,reachable:false}));
  }
  // Individual level reductions and lower-cost substitutes. Re-evaluate
  // each accepted change together with earlier edits, never in isolation.
  const improve=(t,lv)=>{
    if(Date.now()>refineUntil)return false;
    const r=costs(t,lv,0);
    if(r.total>best.total||r.total===best.total&&(r.extra>best.extra||r.extra===best.extra&&r.trainees>=best.trainees))return false;
    if(score(t,lv,quick)<gate-.14||score(t,lv,n,true)<gate)return false;
    return verify(t,lv);
  };
  function trim(){
    for(let i=size-1;i>=0;i--){
      const m=best.t[i],start=m.l;
      if(start>=best.lv[i])continue;
      const reduce=l=>{const lv=best.lv.slice();lv[i]=l;return improve(best.t,lv)};
      if(reduce(start))continue;
      let lo=start+1;
      while(lo<best.lv[i]){
        const mid=(lo+best.lv[i])>>1;
        if(!reduce(mid))lo=mid+1;
      }
    }
  }
  trim();
  const shortlist=[...new Set([...cheap.slice(0,8),...top.slice(0,9),...specialists.flat(),...seeds.flat()])];
  for(let i=size-1;i>=0;i--){
    for(const m of shortlist){
      if(!m||m.l>best.lv[i]||best.t.includes(m)||!unit(m,probe))continue;
      const test=best.t.slice();test[i]=m;
      if(!C.teamLegal(test,rule))continue;
      const lv=best.lv.slice();lv[i]=m.l;
      if(improve(test,lv))continue;
      if(best.lv[i]>m.l){
        lv[i]=best.lv[i]-(m.l>best.t[i].l?0:1);
        improve(test,lv);
      }
    }
  }
  trim();
  // During team training all members receive experience. Search the discrete
  // level-up events rather than advancing a timer or holding five slots flat.
  if(soloOnly){const solo=audit(best,true);return finish(solo?.failedCheck?atLimit()||solo:solo)}
  const sharedOrders=orders.filter(t=>t.length===size);
  if(best)sharedOrders.unshift(best.t);
  const cheapestReady=sharedOrders.filter(t=>score(t,base(t),n,true)>=gate)
    .map(t=>costs(t,base(t),score(t,base(t),n))).sort(compare)[0];
  const mult=C.regionXpMult(snap.linkSide==='to'?snap.towerInput?.to:D.live?.ch?.[snap.story?.unlocked]?.[1]);
  const slotRates=D.xp?.slot_mult||[1.1,1.02081,1.006,1,1,1];
  const thresholds=new Map();
  function curve(m,i){
    const key=ids.get(m.u)*6+i;
    if(thresholds.has(key))return thresholds.get(key);
    const rate=slotRates[i]*(m.u===snap.buddy?(D.xp?.buddy||1.3):1);
    const arr=[],source=m.r==null?{...m,r:0}:m;
    for(let l=m.l+1;l<=cap;l++)arr.push(C.xpTo(source,l,mult)/rate);
    thresholds.set(key,arr);return arr;
  }
  function timeline(t){
    const tracks=t.map(curve),steps=[0,...new Set(tracks.flat().sort((a,b)=>a-b))];
    const levels=idx=>tracks.map((track,i)=>{
      let l=0,h=track.length;
      while(l<h){const mid=(l+h)>>1;if(track[mid]<=steps[idx])l=mid+1;else h=mid}
      return t[i].l+l;
    });
    return {levels,last:steps.length-1};
  }
  const finalists=[],unique=new Set();
  let joint=cheapestReady||null;
  function screen(t){
    const k=t.map(m=>ids.get(m.u)).join('.');
    if(unique.has(k))return;
    unique.add(k);
    if(joint&&sum(base(t))>joint.total)return;
    const {levels,last}=timeline(t);
    if(score(t,levels(last),quick)<gate-.12)return;
    let l=0,h=last;
    while(l<h){
      const mid=(l+h)>>1;
      if(score(t,levels(mid),quick,true)>=gate)h=mid;else l=mid+1;
    }
    const lv=levels(l);
    finalists.push({...costs(t,lv,score(t,lv,quick)),idx:l,levels,last});
  }
  for(const t of sharedOrders)screen(t);
  // Also try assigning the most useful lead to the faster training slot.
  for(const m of top.slice(0,6)) {
    const t=[m];
    for(const v of [...ordered.map(x=>by.get(x.u)),...top]){
      if(t.length===size)break;
      if(v&&C.canAdd(t,v,rule))t.push(v);
    }
    if(t.length===size)screen(t);
  }
  const viable=new Map();
  function refine(r){
    const test=i=>{
      const lv=r.levels(i),w=score(r.t,lv,n,true);
      if(w<gate)return false;
      const item=costs(r.t,lv,w);
      const key=r.t.map(m=>ids.get(m.u)).join('.');
      if(!viable.has(key)||compare(item,viable.get(key))<0)viable.set(key,item);
      if(!joint||compare(item,joint)<0)joint=item;
      return true;
    };
    let idx=r.idx;
    if(!test(idx)){
      let delta=1;
      while(idx<r.last){
        idx=Math.min(r.last,idx+delta);
        if(test(idx))break;
        delta*=2;
      }
    }
    // Include the preceding few transitions: a new move or a speed tie
    // can produce a local dip in the otherwise rising win rate.
    for(let i=idx-1,failures=0;i>=0&&failures<2&&i>=idx-14;i--)
      if(!test(i))failures++;
  }
  for(const r of finalists.sort(compare).slice(0,5))refine(r);
  if(joint&&Date.now()<refineUntil){
    // Replace weak matchups and prefer members already close to the target
    // when their projected team average is identical.
    const swap=[...new Set([...top.slice(0,7),...specialists.flat(),...seeds.flat()])];
    finalists.length=0;
    for(let i=0;i<size;i++){
      for(const m of swap){
        if(!m||joint.t.includes(m)||!unit(m,probe))continue;
        const t=joint.t.slice();t[i]=m;
        if(C.teamLegal(t,rule))screen(t);
      }
    }
    for(const r of finalists.sort(compare).slice(0,3))refine(r);
  }

  function audit(r,separate){
    if(!r)return null;
    const t=r.t,key=t.map(m=>ids.get(m.u)).join('.');
    let lv=r.lv.slice(),curve=separate?null:timeline(t);
    if(!C.verifyStory)return {...r,reachable:false,unchecked:true,separate};
    for(let attempt=0;attempt<5&&Date.now()<until;attempt++){
      const fast=score(t,lv,n);
      if(fast>=gate){
        const k=key+'/'+lv.join('.');
        preview(t,lv,separate);
        if(!checks.has(k))checks.set(k,C.verifyStory(target,snap,t,lv,fOpt.autoSwitch,replayGate,null,fOpt.checkpoint));
        const test=checks.get(k);
        if(!test)return {...costs(t,lv,fast),reachable:false,unchecked:true,separate};
        if(!test.failed&&test.win>=replayGate)return {...costs(t,lv,fast),reachable:true,verified:test,separate};
      }
      if(attempt===4)break;
      // When double battles are misranked by the cheap model, skip small
      // one-slot level steps and test a complete training cycle.
      if(!separate&&(fOpt.double||Date.now()>until-5500)){
        const target=Math.min(cap,Math.max(...lv)+1);
        let lo=0,hi=curve.last;
        while(lo<hi){
          const mid=(lo+hi)>>1;
          if(curve.levels(mid).every((v,i)=>v>=Math.min(target,Math.max(t[i].l,lv[i]+1))))hi=mid;
          else lo=mid+1;
        }
        const next=curve.levels(lo);
        if(sum(next)<=sum(lv))break;
        lv=next;continue;
      }
      if(separate){
        let next=null,value=-1;
        for(let i=0;i<size;i++){
          if(lv[i]>=cap)continue;
          const probe=lv.slice();probe[i]++;
          const v=score(t,probe,180);
          if(v>value){next=probe;value=v}
        }
        if(!next)break;
        lv=next;
      }else{
        let l=0,h=curve.last;
        while(l<h){
          const mid=(l+h)>>1;
          if(sum(curve.levels(mid))>sum(lv))h=mid;else l=mid+1;
        }
        const next=curve.levels(l);
        if(sum(next)<=sum(lv))break;
        lv=next;
      }
    }
    return {...r,reachable:false,failedCheck:true,separate};
  }
  let shared=audit(joint,false);
  // The full replay may raise the cost, or reject the quick model's winner.
  if(shared?.failedCheck||shared?.reachable&&shared.total>joint.total){
    for(const next of [...viable.values()].filter(r=>r!==joint).sort(compare).slice(0,3)){
      if(shared.reachable&&compare(next,shared)>=0)break;
      const alt=audit(next,false);
      if(alt?.reachable&&(!shared.reachable||compare(alt,shared)<0))shared=alt;
    }
  }
  // Separate training is an explicit alternative, not a second automatic job.
  if(!shared?.reachable&&!ready){const capTeam=atLimit();if(capTeam)return capTeam}
  return finish(shared||audit(best,true));
}
// Link separates individuals by where they were acquired, including evolved
// and traded forms. A species number or the previewed gym cannot tell us that.
C.storyRoster=(snap,poolOnly=false)=>{
  const to=snap.towerInput?.to??snap.link?.to,side=snap.linkSide??snap.link?.side;
  const region=r=>r==='kanto2'?'johto':['johto','hoenn','sinnoh','unova','kalos'].includes(r)?r:'kanto';
  const valid=!to&&!side||!!to&&(side==='from'||side==='to');
  const busy=new Set((snap.mons||[]).filter(m=>m?.w&&m.w!=='box').map(m=>String(m.u)));
  const pool=(snap.mons||[]).filter(m=>m?.u&&!busy.has(String(m.u))&&valid&&
    (!to||((region(m.towerRegion??m.reg)===to)===(side==='to'))));
  if(poolOnly)return {pool,side,to,valid};
  // XP changes ETA, not battle strength. Reuse until a level changes;
  // the panel recomputes the time from the live XP of the selected members.
  const signature=JSON.stringify([snap.seed?.id,snap.seed?.since,snap.dexCaught,to,side,C.storyCap(snap),snap.story?.unlocked,snap.team,snap.buddy,snap.training?.autoSwitch,snap.story?.badges,snap.dexShiny,
    pool.map(m=>[m.u,m.i,m.l,m.r,!!m.s,m.taste||null,m.b||null])]);
  const scope=signature?(G.PCP?.inputHash?.(signature)||signature):'all';
  return {pool,scope,side,to,valid};
};
// A waiting team needs no simulation key or bench sorting. Only check
// passengers, then reuse the region/occupancy checks before a real change.
// Share the training panel's exact potential and progress formula. Score only
// eligible replacements, and only after verifying a passenger reached its line.
let rating165;
function passengerBonus166(s){
  return {bonus:C.shinyCtx(s).bonus};
}
C.passengerData165=()=>!!(G.PCGIANT_GLOBAL?.rows&&D.species?.regions&&D.bloc?.sp&&D.evo);
// Keep the same stable prefix as Array.sort. Never truncate the original pool:
// a later seat may accept someone an earlier seat rejected.
function passengerPrefix443(candidates,order,scores){
  const top=[];
  for(const m of candidates){
    // Leave missing scores and non-finite keys to the original sort.
    const score=scores.get(m.u);
    if(!Number.isFinite(m.r)||!Number.isFinite(m.l)||
       !Number.isFinite(score?.base)||!Number.isFinite(score.training))return null;
    if(top.length===8&&order(m,top[7])>=0)continue;
    let i=top.length;
    while(i>0&&order(m,top[i-1])<0)i--;
    top.splice(i,0,m);
    if(top.length>8)top.pop();
  }
  return top;
}
// Queue membership may change ordering, never eligibility. The account,
// game day and exact owned form must still match at the time of selection.
C.passengerOrder645=(s,order,day=G.PCP.ugDate())=>{
  if(!order||!day||order.day!==day||s?.lockOnly||!order.owner||order.owner!==G.PCP.ugOwner(s)||
    !Array.isArray(order.targets)||order.targets.length>2)return null;
  const skip=order.skip??[];
  if(!Array.isArray(skip)||skip.length>180||(!order.targets.length&&!skip.length)||
    skip.some(id=>typeof id!=='string'||!/^[a-z0-9]{1,18}$/.test(id)))return null;
  const targets=[];
  for(const x of order.targets){
    if(!Number.isSafeInteger(x?.i)||x.i<=0||typeof x.s!=='boolean'||typeof x.id!=='string'||
      !/^[a-z0-9]{1,18}$/.test(x.id)||skip.includes(x.id)||targets.some(y=>y.id===x.id))return null;
    targets.push({i:x.i,s:x.s,id:x.id});
  }
  return {owner:order.owner,day,targets,skip:[...new Set(skip)]};
};
const passengerId645=m=>G.PCP.inputHash(JSON.stringify([String(m.u),m.i,!!m.s]));
C.validPassengerSwap645=(s,before,team,lines,order,requireMatch=true)=>{
  const queue=C.passengerOrder645(s,order);
  if(!queue||before?.length!==6||team?.length!==6||s.team?.length!==6||
    before.some((u,j)=>String(u)!==String(s.team[j]))||String(team[0]?.u)!==String(before[0]))return false;
  const held=new Set(G.PCP.raidGuard106(s,queue.day).held.map(String));
  for(const bay of s.under?.slots||[])for(const u of bay?.mons||[])held.add(String(u));
  for(const u of s.candy?.run?.mons||[])held.add(String(u));
  const by=new Map(s.mons.map(m=>[String(m.u),m]));
  let matched=false,changed=false;
  for(let j=1;j<6;j++){
    const a=by.get(String(before[j])),m=team[j];
    if(!m||!a)return false;
    if(String(m.u)===String(a.u))continue;
    if(a.l<(lines?.[a.r]||100)||a.protected||held.has(String(a.u))||m.w!=='box'||m.protected||m.noEgg||
      m.link89||m.l>=(lines?.[m.r]||100)||held.has(String(m.u))||String(m.u).startsWith('f:'))return false;
    const id=passengerId645(m);
    if(queue.skip.includes(id)||!(m.fav||m.r>0||m.s))return false;
    changed=true;
    if(queue.targets.some(t=>t.i===m.i&&t.s===!!m.s&&t.id===id))matched=true;
  }
  return changed&&(!requireMatch||!queue.targets.length||matched);
};
function queueCandidates645(candidates,list){
  if(!list)return null;
  const targets=[];
  for(const t of list){
    let chosen=null;
    for(const m of candidates){
      if(m.i!==t.i||!!m.s!==t.s||m.link89||String(m.u).startsWith('f:'))continue;
      if(t.id!==passengerId645(m))continue;
      if(chosen)return null;
      chosen=m;
    }
    if(chosen)targets.push(chosen);
  }
  return targets.length?targets:null;
}
function scoredPassengers165(s,lines,legal,team,queue){
  const day=G.PCP.ugDate(),held=new Set(G.PCP.raidGuard106(s,day).held.map(String));
  for(const bay of s.under?.slots||[])for(const id of bay?.mons||[])held.add(String(id));
  for(const id of s.candy?.run?.mons||[])held.add(String(id));
  if(!team.some((m,j)=>j&&m.l>=(lines?.[m.r]||100)&&!m.protected&&!held.has(String(m.u))))return null;
  if(new Set(team.map(m=>String(m.u))).size!==6)return null;
  const done=m=>m.l>=(lines?.[m.r]||100),teamRefs=new Set(team);
  const eligible=m=>m.w==='box'&&!m.protected&&!m.noEgg&&!done(m)&&
    (m.fav||m.r>0||m.s)&&!teamRefs.has(m)&&(!held.size||!held.has(String(m.u)));
  let candidates=[],unrestricted=!(s.towerInput?.to??s.link?.to)&&!(s.linkSide??s.link?.side);
  // Fuse the unrestricted-roster validation and shortlist into one pass.
  // Busy/linked snapshots still use storyRoster, including duplicate UIDs.
  if(unrestricted)for(const m of s.mons){
    if(!m.u||m.w!=='box'){unrestricted=false;break}
    if(eligible(m))candidates.push(m);
  }
  if(!unrestricted){
    const pool=C.storyRoster(s,true).pool;
    if(team.some(m=>!pool.includes(m)))return null;
    candidates=pool.filter(eligible);
  }
  if(!candidates.length)return null;
  const board=G.PCGIANT_GLOBAL;
  if(!rating165||rating165.board!==board||rating165.bloc!==D.bloc)
    rating165={board,bloc:D.bloc,index:C.scoreIndex(board)};
  const plan=queue&&C.passengerOrder645(s,queue,day);
  const preferred=plan&&queueCandidates645(candidates,plan.targets);
  // If the selected members fill every available position there is no
  // reason to rank hundreds of other box members.
  let scores=preferred?null:rating165.index(candidates,passengerBonus166(s,day),true).scores;
  const priority=m=>{
    const x=scores.get(m.u);
    return x?x.base*.7+x.training*.3:-1;
  };
  // Preserve explicitly starred members first. Ranks/levels only break ties.
  const order=(a,b)=>Number(!!b.fav)-Number(!!a.fav)||priority(b)-priority(a)||b.r-a.r||b.l-a.l;
  const changes=[];
  let sorted=false,prefix;
  for(let j=1;j<6;j++){
    const prev=team[j];
    if(!done(prev)||prev.protected||held.has(String(prev.u)))continue;
    const install=(m,queued=false)=>{
      // Check only proposed replacements, not the whole box.
      if(plan?.skip.length&&plan.skip.includes(passengerId645(m)))return false;
      team[j]=m;
      if(!legal(team)){team[j]=prev;return false}
      const x=scores?.get(m.u);
      changes.push({j,from:prev.i,to:m.i,...(queued?{queued:true,shiny:!!m.s}:{}),...(x?{base:x.base,training:x.training,priority:priority(m)}:{})});
      return true;
    };
    if(preferred?.some(m=>!team.includes(m)&&install(m,true)))continue;
    scores??=rating165.index(candidates,passengerBonus166(s,day),true).scores;
    // The usual single-seat case still requires just one linear selection.
    if(!sorted&&!changes.length){
      let best=candidates[0],bestFav=Number(!!best.fav),bestPriority=priority(best);
      for(let i=1;i<candidates.length;i++){
        const m=candidates[i],fav=Number(!!m.fav);
        if(fav<bestFav)continue;
        const p=priority(m);
        if(fav>bestFav||(bestPriority-p||best.r-m.r||best.l-m.l)<0){
          best=m;bestFav=fav;bestPriority=p;
        }
      }
      if(install(best))continue;
    }
    let start=0;
    if(!sorted){
      if(candidates.length>24)prefix??=passengerPrefix443(candidates,order,scores);
      if(prefix){
        if(prefix.some(m=>!team.includes(m)&&install(m)))continue;
        // Continue after the checked prefix for this seat only.
        start=prefix.length;
      }
      candidates.sort(order);sorted=true;
    }
    for(let i=start;i<candidates.length;i++){
      const m=candidates[i];
      if(!team.includes(m)&&install(m))break;
    }
  }
  return changes.length?{changes,team}:null;
}
// The fallback can receive mutable frames. Validate every contender, not just
// the previous winner. The scored path retains its species/stat index.
  function singleSeat300(mons,team,seat,lines,legal,last){
    let best=null,score=-Infinity,rank=-1;
    for(let i=last===6?6:0;i<mons.length;i++){
      const m=mons[i];
      // One lower rank cannot win on level (0..100), except with a star.
      if(m.r<rank&&!m.fav)continue;
      // Score is an upper bound before eligibility. Equal scores retain box order.
      const v=(m.fav?1000:0)+m.r*101+m.l;
      if(!(v>score)||m.w!=='box'||m.l>=(lines?.[m.r]||100)||m.noEgg||m.protected||!(m.fav||m.r>0||m.s)||!m.u)continue;
      if(i>=last||!team.includes(m)){score=v;best=m;rank=m.r}
    }
    if(!best)return null;
    const prev=team[seat];team[seat]=best;
    if(legal(team))return {changes:[{j:seat,from:prev.i,to:best.i}],team};
  }

C.pilotPassengers162=(s,lines,legal,requireScores=false,queue=null)=>{
  const ids=s.team,mons=s.mons;
  if(ids?.length!==6||!mons)return null;
  // Find the six seats once. The common one-passenger swap only needs
  // the top candidate, not an allocated and sorted copy of the whole box.
  let found=0,due=0,seat=0,last=0;
  // For teams stored together there is no need to allocate any roster
  // when no passenger has reached the threshold.
  if(mons.length>=6&&mons[0].u===ids[0]&&mons[1].u===ids[1]&&mons[2].u===ids[2]&&
    mons[3].u===ids[3]&&mons[4].u===ids[4]&&mons[5].u===ids[5]){
    for(let j=1;j<6;j++)if(mons[j].l>=(lines?.[mons[j].r]||100)){due++;seat=j}
    if(!due)return null;
    for(let j=0;j<6;j++)if(mons[j].w!=='box'||!mons[j].u)return null;
    found=last=6;
  }
  const team=found?mons.slice(0,6):[];
  for(;last<mons.length&&found<6;last++){
    const m=mons[last],j=ids[found]===m.u?found:ids.indexOf(m.u);
    if(j<0||team[j])continue;
    if(m.w!=='box'||!m.u)return null;
    team[j]=m;found++;
    if(j&&m.l>=(lines?.[m.r]||100)){due++;seat=j}
  }
  if(!due||found!==6)return null;
  if(D.species&&C.passengerData165())return scoredPassengers165(s,lines,legal,team,queue);
  if(requireScores||queue&&C.passengerOrder645(s,queue))return {needsData:true};
  if(due===1&&!(s.towerInput?.to??s.link?.to)&&!(s.linkSide??s.link?.side)){
    const result=singleSeat300(mons,team,seat,lines,legal,last);
    if(result!==undefined)return result;
  }
  return PCP.passengers({...s,mons:C.storyRoster(s,true).pool},lines,legal);
};
// Compare unowned encounters with the available team at the same training
// level. A forecast can never be passed to the real team switcher.
// Rank by the same relative knockout times used by the story matchup model.
C.roamTeam219=(pool,id,sh)=>{
  const foe=C.storyUnit({i:id,l:100},null,{hpMult:4,dmgMult:0.6});
  if(!foe)return [];
  const rows=[];
  for(const m of pool){
    const u=C.storyUnit(m,sh);
    if(u)rows.push({m,score:storyPrepUnit(u,[foe]).co[0]});
  }
  const team=[];
  for(const {m} of rows.sort((a,b)=>b.score-a.score)){
    if(C.canAdd(team,m,C.BOSSRULE.plain))team.push(m);
    if(team.length===6)break;
  }
  return team;
};
C.storyRecruits=(candidates,team,target,snap,sh)=>{
  const foes=target.team.map(([i,l])=>({i,l,r:0,s:0}));
  const opt=storyFoeOpt(target,foes.length,snap,{});
  const enemy=foes.map(m=>C.storyUnit(m,null,opt)).filter(Boolean);
  if(!enemy.length)return [];
  const level=Math.min(C.storyCap(snap),Math.max(...foes.map(m=>m.l)));
  const allies=team.map(m=>({...m,l:Math.max(m.l,level)}));
  const pairs=new Map(),units=allies.map(m=>C.storyUnit(m,sh));
  if(units.some(u=>!u))return [];
  const score=us=>storyWinUnits(us,enemy,96,-1,pairs,opt);
  const base=score(units),rank=[];
  if(base.win===1)return [];
  for(const row of candidates){
    const m={i:row.id,u:'wild:'+row.id,l:level,s:0,r:0};
    const unit=C.storyUnit(m,sh);if(!unit)continue;
    const {co}=storyPrepUnit(unit,enemy,pairs);
    rank.push({m,unit,row,rate:co.reduce((a,b)=>a+b,0)+Math.max(...co)});
  }
  const out=[];
  for(const {m,unit,row} of rank.sort((a,b)=>b.rate-a.rate).slice(0,12)){
    let best=base;
    for(let j=allies.length<6?allies.length:0;j<6&&j<=allies.length;j++){
      const test=allies.slice();test[j]=m;
      if(!C.teamLegal(test,C.BOSSRULE.plain))continue;
      const t=units.slice();t[j]=unit;
      const r=score(t);
      if(r.win>best.win)best=r;
    }
    if(best.win-base.win>=.05)out.push({...row,level,gain:best.win-base.win});
  }
  return out.sort((a,b)=>b.gain-a.gain).slice(0,3);
};
C.storyPlan=(snap,target,sh,opts={})=>{
  if(!target||!target.team||!target.team.length)return null;
  if(!(D.bloc&&D.bloc.sp))return {err:'缺 bloc 种族值数据'};
  const {pool,scope}=C.storyRoster(snap);
  if(!pool.length)return {err:'当前地区暂无可用宝可梦',scope};
  const by=new Map(pool.map(m=>[m.u,m]));
  let team=(snap.team||[]).map(u=>by.get(u)).filter(Boolean).slice(0,6);
  const actual=team.slice();
  if(!team.length){
    team=[];
    for(const m of pool.slice().sort((a,b)=>(b.l-a.l)||(b.r-a.r))){
      if(C.canAdd(team,m,C.BOSSRULE.plain))team.push(m);
      if(team.length===6)break;
    }
  }
  const shK=sh&&sh.reg?Object.entries(sh.reg).map(([k,r])=>k+r.step).join(''):'';
  const tSig=team.map(m=>m.u+':'+m.i+':'+m.l+':'+m.r+':'+(m.s?1:0)+':'+tasteSig(m.taste)+':'+(m.b&&m.b.length?m.b.join('.'):'')).join(';');
  let boxKey=STORY_BOX_WM&&snap.mons?STORY_BOX_WM.get(snap.mons):undefined;
  if(boxKey===undefined){
    let h1=0x811c9dc5,h2=0x9e3779b1,cnt=0;
    const mons=snap.mons||[];
    for(let i=0;i<mons.length;i++){
      const m=mons[i];if(m.w&&m.w!=='box')continue;cnt++;
      const s=m.u+':'+m.i+':'+m.l+':'+m.r+':'+(m.s?1:0)+':'+tasteSig(m.taste)+':'+(m.b&&m.b.length?m.b.join('.'):'');
      let x=0x811c9dc5;for(let j=0;j<s.length;j++)x=Math.imul(x^s.charCodeAt(j),16777619);
      h1=(h1+x)|0;h2^=Math.imul(x,2246822519);
    }
    boxKey=cnt+':'+(h1>>>0).toString(36)+':'+(h2>>>0).toString(36);
    if(STORY_BOX_WM&&snap.mons)STORY_BOX_WM.set(snap.mons,boxKey);
  }
  const st=snap.story||{};
  const autoSw=opts.autoSwitch!=null?!!opts.autoSwitch:!!(snap.training&&snap.training.autoSwitch);
  const gate=opts.gate||0.8;
  const nFinal=Math.max(200,opts.n||1000);
  // 精确依赖缓存键（剔除 snap.readAt，同一设备/不同设备完全一致）
  opts.checkpoint?.();
  const key=[JSON.stringify([opts.version,snap.seed,snap.dexCaught,!!C.verifyStory]),!!opts.solo,scope,shK,tSig,boxKey,snap.buddy||'',st.unlocked||0,JSON.stringify(st.badges||[]),target.ch,target.leader||target.leaderZh||'',target.power||1,target.double?1:0,autoSw?1:0,target.team.map(x=>x.join?x.join(':'):x).join(';'),nFinal,gate].join('|');
  if(storyCache.has(key)){
    const cached=storyCache.get(key);
    storyCache.delete(key);storyCache.set(key,cached);return structuredClone(cached);
  }
  const foes=target.team.map(([id,lv])=>({i:+id,l:+lv||1,r:0,s:0,u:'foe-'+id+'-'+lv}));
  const fOpt=storyFoeOpt(target,foes.length,snap,opts);
  fOpt.checkpoint=opts.checkpoint;
  const foeU=foes.map(m=>C.storyUnit(m,null,fOpt)).filter(Boolean);
  const uMap=new Map(),pairMap=new Map();
  const getU=m=>{let u=uMap.get(m.u);if(u===undefined){u=C.storyUnit(m,sh);uMap.set(m.u,u)}return u};
  const teamU=team.map(getU).filter(Boolean);
  C.ugStage?.(.05,.35,2);C.tick?.();
  const base=storyWinUnits(teamU,foeU,nFinal,-1,pairMap,fOpt);
  if(C.storyPreview&&actual.length&&C.teamLegal(actual,C.BOSSRULE.plain))
    C.storyPreview({scope,baseline:true,team:actual.map(m=>m.u),levels:actual.map(m=>m.l),solo:!!opts.solo,win:base.win});
  const sameOrder=(a,b)=>a.length===b.length&&a.every((m,i)=>m.u===b[i].u);
  const finalFor=t=>sameOrder(t,team)?base:storyWinUnits(t.map(getU).filter(Boolean),foeU,nFinal,-1,pairMap,fOpt);
  const swapped=C.storyBestSwaps(team,foes,pool,sh,Math.min(150,nFinal),fOpt,pairMap,uMap);
  let bestTeam=swapped.team,bestWin=swapped.win,bestMargin=swapped.hpMargin,swaps=swapped.swaps;
  // 同一批固定种子与 nFinal 精算，确保 bestWin >= baseWin
  const bestFin=finalFor(bestTeam);
  bestWin=bestFin.win;bestMargin=bestFin.hpMargin;
  if(bestWin<base.win-1e-12){bestTeam=team.slice();bestWin=base.win;bestMargin=base.hpMargin;swaps=[]}
  const cap=C.storyCap(snap);
  C.ugStage?.(.32,.65,4);C.tick?.();
  const began=Date.now();
  const solution=storyPotential(pool,foes,foeU,sh,fOpt,gate,nFinal,cap,[bestTeam,team],snap,target,opts.solo);
  if(!solution)return {err:'缺少可用的主线战斗数据',scope};
  const slimMon=m=>({u:m.u,i:m.i,l:m.l,r:m.r||0,s:m.s?1:0,x:m.x||0,w:m.w||'box',...(m.taste?{taste:m.taste}:{}),...(m.fav?{fav:1}:{}),...(m.b&&m.b.length?{b:m.b}:{})});
  const farms=C.storyBestFarm(snap,D.farm,D.live);
  const bestFarm=farms[0]||null;
  function trainingPlan(item,separate){
    const recTeam=item.t.map(slimMon),recOrder=recTeam.map(m=>m.u);
    const recWin=!item.extra&&item.verified?item.verified.win:sameOrder(item.t,bestTeam)?bestWin:finalFor(item.t).win;
    const recLevel={need:item.extra>0,gate,win:recWin,atWin:item.win,reachable:item.reachable,
      levels:item.lv,extra:item.extra,average:item.total/recTeam.length,cap,n:nFinal,separate,
      verified:item.verified,unchecked:item.unchecked,failedCheck:item.failedCheck};
    const recEta=!separate&&recLevel.need&&recLevel.reachable&&bestFarm?C.storyLevelHours(recTeam,item.lv,bestFarm,snap.buddy):null;
    return {recTeam,recOrder,recWin,recLevel,recEta};
  }
  const res={
    scope,team:actual.map(slimMon),baseWin:actual.length?base.win:0,
    bestTeam:bestTeam.map(slimMon),bestWin,swaps:actual.length?swaps:[],
    ...trainingPlan(solution,!!solution.separate),solo:solution.solo?trainingPlan(solution.solo,true):null,
    ready:solution.ready?trainingPlan(solution.ready,false):null,
    storyModel:13,soloOnly:!!opts.solo,farms:farms.slice(0,5),bestFarm,
    foes,gate,autoSwitch:!!fOpt.autoSwitch,double:!!fOpt.double,power:fOpt.power
  };
  // Only project uncomplicated level evolutions. The plan never treats
  // the hypothetical species as selectable until the real box changes.
  if(!solution.reachable&&!solution.unchecked&&C.verifyStory&&Date.now()-began<14500&&D.evo?.from){
    const branches=new Map();
    for(const [id,rs] of Object.entries(D.evo.from))for(const r of rs){
      if(r.level>0&&r.level<=cap&&Object.keys(r).every(k=>k==='from'||k==='level')){
        if(!branches.has(r.from))branches.set(r.from,[]);
        branches.get(r.from).push({id:+id,level:r.level});
      }
    }
    const evolved=pool.map(m=>{
      const paths=branches.get(m.i);
      return !m.noEgg&&paths?.length===1&&D.bloc.sp[paths[0].id]?
        {...m,i:paths[0].id,l:Math.max(m.l,paths[0].level),before:m.i,at:paths[0].level}:m;
    });
    if(evolved.some(m=>m.before)){
      const raised=evolved.map(m=>({...m,l:Math.max(cap,m.l)}));
      const pick=C.storyBestTeam(foes,raised,sh,fOpt,[],new Map(),new Map(),240).team;
      if(pick.length===solution.t.length&&pick.some(m=>m.before)&&C.teamLegal(pick,C.BOSSRULE.plain)&&Date.now()-began<20000){
        const levels=pick.map(m=>m.l);
        const replay=C.verifyStory(target,snap,pick,levels,autoSw,gate===.8 ? .86 : gate,null,fOpt.checkpoint);
        if(replay?.win>=gate)res.evolution={members:pick.map(m=>({i:m.i,before:m.before,at:m.at,l:m.l})),replay};
      }
    }
  }
  // A strong incumbent can skip switching, even if a different lineup scored higher.
  if(C.verifyStory&&actual.length===6&&actual.length===snap.team.length&&base.win>=.92&&
     !sameOrder(actual,res.recTeam)&&C.teamLegal(actual,C.BOSSRULE.plain)&&Date.now()-began<18000){
    const current=C.verifyStory(target,snap,actual,actual.map(m=>m.l),autoSw,.86,null,fOpt.checkpoint);
    if(current?.win>=Math.max(.92,gate))res.keepCurrent=current;
  }
  if(storyCache.size>=64)storyCache.delete(storyCache.keys().next().value);
  opts.checkpoint?.();
  if(!solution.unchecked&&Date.now()-began<21000)storyCache.set(key,structuredClone(res));
  return res;
};
C.storyCacheClear=()=>storyCache.clear();

// ---- 地下主题轮次（游戏源码 variants/live.js：D / V / z / 出发时写 next，约 1261xxx–1276xxx）----
// 12 个主题；每个湾出发前 V(bay) 保证 next[bay] 已掷好；出发时 next[bay]=D([刚用的主题], 其它湾当前/展示, 其它湾 next)。
// D(...lists)：按 lists 从前到后整段排除，若空则少排除一段，直到有候选，再均随机。
C.UG_THEMES=['flooded','volcanic','crystal','dark','ancient','galleries','lush','industrial','frozen','ossuary','hideout','meteor'];
C.ugThemePool=(...lists)=>{const T=C.UG_THEMES;
  for(let n=lists.length;n>=0;n--){const ban=new Set();for(const L of lists.slice(0,n))for(const x of (Array.isArray(L)?L:[L]))if(x)ban.add(x);
    const pool=T.filter(k=>!ban.has(k));if(pool.length)return pool}return T.slice()};
C.ugBays=under=>{
  if(!under)return [];
  const slots=Array.isArray(under.slots)?under.slots:[],next=under.next||{};
  // Slot capacity, not the length of a sparse next queue, determines which
  // bays participate. Older snapshots sometimes only recorded the queue.
  const inferred=under.extra==null?Math.max(0,...Object.keys(next).filter(k=>/^[0-3]$/.test(k)).map(Number)):0;
  const size=Math.max(1+Math.min(3,Math.max(0,Math.floor(+under.extra||inferred))),slots.length);
  const assigned=G.PCP?.ugResolveSlots?.(slots,size)?.bays||slots.map((s,i)=>s?.bay??i);
  const bays=Array.from({length:size},(_,bay)=>{
    const sl=slots[assigned.indexOf(bay)];
    return {bay,cur:sl?.theme||null,next:next[bay]||null,floor:sl?.floor||null,
      active:!!sl,mons:sl?.mons||[],end:sl?.end||null};
  });
  // The client rerolls a duplicate on an idle bay only when another
  // occupied bay or a lower numbered idle bay already displays that theme.
  for(const r of bays)r.conflict=!!r.next&&bays.some(o=>o!==r&&(o.cur||o.next)===r.next&&(o.active||o.bay<r.bay));
  return bays;
};
C.ugKnownThemes=(under,bays=C.ugBays(under))=>{
  const out=[];
  for(const b of bays){
    if(b.cur)out.push({theme:b.cur,kind:'now',bay:b.bay,floor:b.floor,mons:b.mons,end:b.end});
    if(b.next&&(b.active||!b.conflict))out.push({theme:b.next,kind:'next',bay:b.bay,waiting:b.active});
  }
  return out;
};
// Each branch asks what the client would draw if that bay were used first.
// Sibling branches cannot be chained: a send immediately changes next[bay].
C.ugThemeForecast=(under,source={})=>{
  const bays=C.ugBays(under),known=C.ugKnownThemes(under,bays),future=[];
  const server=!!source?.eggServer,unverified=!!source?.lockOnly||!server&&source?.localUnder689===false;
  const note=unverified?'unknown-client':server?'server':known.length?'from-save':'no-queue';
  if(!bays.length||unverified)return {bays,known,future,note};
  for(const b of bays){
    const others=bays.filter(o=>o!==b);
    const shown=others.map(o=>o.cur||o.next).filter(Boolean),queued=others.map(o=>o.next).filter(Boolean);
    const after=b.conflict?null:b.next;
    // On reveal there is no previous map to exclude. On departure priority
    // is just-used > displayed > queued; ugThemePool drops the last list first.
    const pool=after?C.ugThemePool([after],shown,queued):C.ugThemePool(shown,queued);
    if(!pool.length)continue;
    future.push({bay:b.bay,step:1,after,waiting:b.active,reroll:b.conflict,
      pool,prob:1/pool.length,label:pool.length+' 选 1'});
  }
  return {bays,known,future,note};
};
// Reroll planning is deliberately probabilistic. The native client decides the
// actual themes after the player confirms the spend, so this helper only
// compares the current known themes with the candidate pools and never mutates
// the save. A caller can provide score(theme) to compare a real planner result.
C.ugRerollPlan=(under,source={},opts={})=>{
  const bays=C.ugBays(under),idle=bays.filter(b=>!b.active),forecast=C.ugThemeForecast(under,source);
  // The live client has used more than one field name across underground
  // revisions. Prefer a structured/canonical record and never combine stale
  // aliases with it. When no receipt exposes the count, keep costKnown=false
  // instead of claiming that every day starts at 20 shards.
  const u=under||{}, su=source?.under||{};
  const records=[u.themeReroll,u.reroll,su.themeReroll,su.reroll,source?.themeReroll,source?.reroll];
  const scalar=[u.themeRerollCount,u.themeRerolls,u.rerollCount,u.rr,su.themeRerollCount,su.themeRerolls,su.rerollCount,su.rr,source?.themeRerollCount,source?.themeRerolls,source?.rerollCount,source?.rr];
  let count=null,recordDay=null;
  for(const r of records){
    if(r==null||typeof r!=='object')continue;
    const n=Number(r.count??r.used??r.n);
    if(Number.isFinite(n)&&n>=0){count=Math.floor(n);recordDay=r.day??r.date??r.resetDay??null;break}
  }
  if(count==null){
    for(const v of scalar){const n=Number(v);if(Number.isFinite(n)&&n>=0){count=Math.floor(n);break}}
  }
  const currentDay=source?.gameDay??u.day??su.day??null;
  if(count!=null&&recordDay!=null&&currentDay!=null&&String(recordDay)!==String(currentDay))count=0;
  const countKnown=count!=null;
  if(count==null)count=0;
  const cost=20*(count+1),nextCost=20*(count+2);
  const balance=Number.isFinite(+opts.balance)?Math.max(0,Math.floor(+opts.balance)):null;
  const score=typeof opts.score==='function'?opts.score:()=>0;
  const byBay=new Map((forecast.future||[]).map(x=>[x.bay,x]));
  let scoreUnknown=false;
  const readScore=(theme,b)=>{
    const n=Number(score(theme,b));
    if(!Number.isFinite(n)){scoreUnknown=true;return null}
    return n;
  };
  const rows=idle.map(b=>{
    const f=byBay.get(b.bay),pool=Array.isArray(f?.pool)?f.pool.slice():[];
    const current=b.cur||b.next||null,base=readScore(current,b);
    const values=pool.map(k=>readScore(k,b));
    const ev=pool.length&&values.every(Number.isFinite)?values.reduce((n,v)=>n+v,0)/pool.length:base;
    return {bay:b.bay,current,pool,values,prob:pool.length?1/pool.length:0,base,expected:ev,gain:Number.isFinite(ev)&&Number.isFinite(base)?ev-base:null};
  });
  const gain=scoreUnknown?null:rows.reduce((n,r)=>n+(Number.isFinite(r.gain)?r.gain:0),0),expected=scoreUnknown?null:rows.reduce((n,r)=>n+(Number.isFinite(r.expected)?r.expected:0),0),current=scoreUnknown?null:rows.reduce((n,r)=>n+(Number.isFinite(r.base)?r.base:0),0);
  const joint=scoreUnknown?null:{
    slots:rows.length,
    outcomes:rows.reduce((n,r)=>n*Math.max(1,r.pool.length),1),
    expectedGain:gain,
    bestCaseGain:rows.reduce((n,r)=>n+(r.values.length?Math.max(...r.values)-r.base:0),0),
    worstCaseGain:rows.reduce((n,r)=>n+(r.values.length?Math.min(...r.values)-r.base:0),0),
    model:'independent-pool'
  };
  const canPay=balance==null?null:balance>=cost;
  const recommendation=!idle.length?'skip':!rows.some(r=>r.pool.length)||scoreUnknown?'unknown':canPay===false?'keep':!countKnown?'unknown':gain>1e-9?'reroll':'keep';
  return Object.freeze({count,cost,nextCost,balance,canPay,costKnown:countKnown,idleBays:idle.map(b=>b.bay),rows,current,expected,gain,joint,
    recommendation,model:'independent-marginal',confidence:scoreUnknown?'limited':forecast.note==='from-save'?'known-pool':'limited',
    note:forecast.note});
};

function expense304(m,r,l,rules){
  let big=0,xp=0;
  if(!rules||rules.cap<l||r>m.r&&rules.cap<100)return null;
  for(let i=m.r;i<=r;i++){
    const need=C.candyXpTo(i===m.r?m:{r:i,l:5,x:0},i===r?l:100,rules);
    if(!Number.isFinite(need))return null;
    xp+=need;big+=Math.ceil(need/rules.amount.big);
  }
  return {gems:(r*(r+1)-m.r*(m.r+1))/2,xp,big};
}
// One hit under equal conditions is useful for comparing species. A team's
// actual damage and change in win rate come only from the two full replays.
function raidRanks458(bid,sh,pool,roster,base,changes,test,rules){
  const bi=C.bossIdx(bid),sp=D.species.sp,family=i=>sp[i]?.b||i,foe=family(+bid);
  const eligible=i=>family(i)!==foe&&sp[i]&&!sp[i].x&&D.bloc.sp[i]&&D.moves.learn[i]?.length;
  const slots=new Set(roster.map(m=>String(m.u))),owned=new Map(),dex=[],bench=new Map();
  const score=m=>engUnitOf(m,+bid,bi,sh);
  const order=(a,b)=>b.hit-a.hit||a.i-b.i||String(a.u).localeCompare(String(b.u));
  const cap=Math.min(100,rules?.cap||0),canTrain=base.win<1&&cap>0;
  for(const m of pool){
    if(!eligible(m.i))continue;
    const unit=score(m);if(!unit||!Number.isFinite(unit.hit))continue;
    const row={i:m.i,u:m.u,l:m.l,r:m.r,s:!!m.s,hit:unit.hit};
    if(!owned.has(m.i)||order(row,owned.get(m.i))<0)owned.set(m.i,row);
    if(!canTrain||slots.has(String(m.u))||m.l>=cap&&(cap<100||m.r>=5))continue;
    const raised={...m,l:cap,r:cap===100?5:m.r,x:0},q=score(raised);
    if(!q)continue;
    const potential=q.off*Math.min(6,q.def),prev=bench.get(m.i);
    if(!prev||potential>prev.potential||potential===prev.potential&&
      (m.r>prev.m.r||m.r===prev.m.r&&(m.l>prev.m.l||m.l===prev.m.l&&raidOrder440(m,prev.m)<0)))
      bench.set(m.i,{m,raised,potential});
  }
  const cfg=bossModeCfg(+bid,bi,roster,null,sh);
  let dexCount=0;
  for(const i of C.theoBossIds(bid,Object.keys(sp).map(Number))){
    if(!eligible(i))continue;
    // The species comparison needs no enemy counter, burst or status scan.
    const mv=compileLite({i,l:100,r:5,s:0},sh,cfg,true);
    const hit=mv.eff===0?0:expectedHit458(mv)/cfg.bMaxHp;
    if(!Number.isFinite(hit))continue;
    dexCount++;
    if(dex.length===10&&hit<dex[9].hit)continue;
    dex.push({i,hit});dex.sort(order);if(dex.length>10)dex.pop();
  }
  const summary={box:[...owned.values()].sort(order).slice(0,10),dex,
    boxCount:owned.size,dexCount,singles:[],benchCount:0};
  if(!canTrain)return summary;
  // Reuse the incumbent screens. A reserve must be legal in the exact
  // proposed slot, including the legendary/Mega restrictions.
  const short=new Map(),better=(a,b)=>raidRank440(a.q,b.q)||a.gems-b.gems||a.big-b.big||
    raidOrder440(a.m,b.m)||a.j-b.j;
  const offer=x=>{
    const old=short.get(x.m.u);
    if(!old||better(x,old)<0)short.set(x.m.u,x);
  };
  for(const x of changes)offer(x);
  const candidates=[...bench.values()].sort((a,b)=>b.potential-a.potential||raidOrder440(a.m,b.m));
  for(const {m,raised} of candidates){
    if(summary.benchCount>=16)break;
    const cost=expense304(m,raised.r,raised.l,rules);if(!cost)continue;
    let tried=false;
    for(let j=0;j<roster.length;j++){
      const t=roster.with(j,raised);
      if(!C.teamLegal(t,C.BOSSRULE.mega))continue;
      tried=true;
      offer({m,upgraded:raised,j,t,q:test(t),...cost});
    }
    if(tried)summary.benchCount++;
  }
  const entrants=[...short.values()].sort(better);
  const finals=entrants.filter(x=>slots.has(String(x.m.u))).concat(entrants.filter(x=>!slots.has(String(x.m.u))).slice(0,4));
  for(const {m,upgraded,j,t,gems,big,xp} of finals){
    const swap=String(m.u)!==String(roster[j].u);
    const q=C.raidReplay91(bid,t,sh);
    const before=swap?C.raidReplay91(bid,roster.with(j,m),sh):base;
    summary.singles.push({from:m,m:upgraded,j,gems,big,xp,q,before,swap});
  }
  summary.singles.sort((a,b)=>b.q.win-a.q.win||a.gems-b.gems||a.big-b.big||raidOrder440(a.from,b.from));
  return summary;
}
function* trials304(bid,s,sh,team,pool,rules,overview=false){
  const stages=['精英 I','精英 II','精英 III','精英 IV','精英 V','异色捕获'];
  if(+bid===493)overview=true;
  const plan=C.raidPlanner440(bid,pool,sh,team,s,+bid!==493);
  for(let i=0;i<stages.length;i++){
    let row;
    try{
      if(!C.setBattleMode(bid,Math.min(i+1,5),i===5))throw Error('该档缺资料');
      const pick=plan();
      if(!pick)return;
      if(overview){
        const {current,useAlt,roster,base}=pick;
        row={stage:stages[i],current,useAlt,roster,base,list:[],overview:true};
      }else row=compare(stages[i],pick);
      if(pick.savedBest)row.savedBest=true;
    }finally{C.setTiers(s)}
    // A suspended generator must never leak the preview mode to another job.
    yield row;
  }
  function compare(stage,{current,useAlt,roster,base,memo:entry}){
    const memo=new Map();
    function test(t){
      const key=JSON.stringify(t.map(m=>[m.u,m.r,m.l]));
      if(memo.has(key))return memo.get(key);
      const q=C.bossWin(bid,t,sh,64,{trialSeed:30401});
      if(!q||q.invalid||q.cut||q.trial?.n!==64||!Number.isFinite(q.win))throw Error('本档战斗样本不足');
      memo.set(key,q);return q;
    }
    const plans=[],changes=[],trainingKey=JSON.stringify([roster.map(m=>String(m.u)),rules]);
    const hit=entry.trainingKey===trainingKey;
    if(hit)for(const {label,edits,q} of entry.training){
      const t=roster.slice();
      for(const [j,r,l] of edits)t[j]={...roster[j],r,l,x:0};
      plans.push([label,t,structuredClone(q)]);
    }
    else if(base.win<1&&rules?.cap>0&&roster.some(m=>m.l<rules.cap||rules.cap===100&&m.r<5)){
      const initial=test(roster);
      for(const [j,m] of roster.entries()){
        for(const [r,l] of [[m.r,90],[m.r,95],[m.r,rules.cap],...Array.from({length:5-m.r},(_,k)=>[m.r+1+k,100])]){
          if(r===m.r&&l<=m.l)continue;
          const cost=expense304(m,r,l,rules);if(!cost)continue;
          const upgraded={...m,r,l,x:0},t=roster.with(j,upgraded);
          const q=test(t);
          changes.push({j,m,r,l,upgraded,...cost,q,t});
        }
      }
      const cheap=(a,b)=>a.gems-b.gems||a.xp-b.xp||b.q.win-a.q.win;
      const best=(a,b)=>b.q.win-a.q.win||b.q.dealt-a.q.dealt||cheap(a,b);
      const above=changes.filter(x=>x.q.win>initial.win);
      const low=above.filter(x=>x.q.win>=.8).sort(cheap)[0]||above.sort((a,b)=>
        (b.q.win-initial.win)/Math.max(1,b.big)-(a.q.win-initial.win)/Math.max(1,a.big)||cheap(a,b))[0];
      const selected=new Set();
      if(low){plans.push(['低',low.t]);selected.add(low.j)}
      let t=low?.t||roster;
      for(const x of changes.filter(x=>x.r<=x.m.r+1).sort(best)){
        if(selected.size>=3)break;
        if(selected.has(x.j))continue;
        const trial=t.with(x.j,x.upgraded);
        const q=test(trial),prior=test(t);
        if(q.win>prior.win||q.win===prior.win&&q.dealt>prior.dealt){selected.add(x.j);t=trial}
      }
      if(t!==roster&&t!==low?.t)plans.push(['中',t]);
      plans.push(['高',roster.map(m=>rules.cap===100?m.r===5&&m.l===100?m:{...m,r:5,l:100,x:0}:
        m.l>=rules.cap?m:{...m,l:rules.cap,x:0})]);
    }
    const list=[],seen=new Set(),training=[];
    for(const [label,t,prior] of plans){
      const edits=t.flatMap((m,j)=>m===roster[j]?[]:[{from:roster[j],m,...expense304(roster[j],m.r,m.l,rules)}]);
      const key=JSON.stringify(edits.map(x=>[x.m.u,x.m.l,x.m.r]));
      if(!edits.length||seen.has(key))continue;seen.add(key);
      const q=prior||C.raidReplay91(bid,t,sh);
      if(!hit)training.push({label,q:structuredClone(q),edits:t.flatMap((m,j)=>m===roster[j]?[]:[[j,m.r,m.l]])});
      list.push({label,edits,q,gems:edits.reduce((a,x)=>a+x.gems,0),big:edits.reduce((a,x)=>a+x.big,0)});
    }
    if(!hit){
      entry.ranking=raidRanks458(bid,sh,pool,roster,base,changes,test,rules);
      entry.training=training;entry.trainingKey=trainingKey;
    }
    const ranking=structuredClone(entry.ranking);
    if(hit&&ranking.singles.length){
      const by=new Map(pool.map(m=>[String(m.u),m]));
      for(const plan of ranking.singles){
        const from=by.get(String(plan.from.u));
        if(from.x!==plan.from.x)Object.assign(plan,{from},expense304(from,plan.m.r,plan.m.l,rules));
      }
    }
    list.sort((a,b)=>b.q.win-a.q.win||a.gems-b.gems||a.big-b.big);
    return {stage,current,base,roster,useAlt,list,ranking};
  }
}
// A stored event team can include members loaned or dispatched since
// its last save. Apply the same availability to it and to the new lineup.
C.savedBossIds670=(s,id)=>{
  if(+s.cur?.foe===+id&&s.zoneRoad?.length)return s.zoneRoad;
  return +s.cur?.foe===+id&&s.cur.zone!=null?s.eventTeams?.['zone:'+s.cur.zone]:zoneSaved507(s,id);
};
C.raidIds417=(s,id)=>{
  const saved=C.savedBossIds670(s,id);
  return saved?.length?saved:s.team;
};
// The on-demand worker receives a prefiltered box. Match the caller by the
// resulting eligible roster so occupied members can't make a fresh reply stale.
const raidStamps440=new WeakMap();
C.raidStamp440=(s,id)=>{
  const day=G.PCP.ugDate();
  let memo=raidStamps440.get(s);
  const view=C.bossRoster670(s,id),to=s.league89?.link||s.towerInput?.to;
  const model=C.bossModel677(s);
  if(!memo||memo.day!==day||memo.view!==view||memo.to!==to||memo.model!==model){
    memo={day,view,to,model,pool:G.PCP.inputHash(JSON.stringify(['raid440',model,G.PCP.ugOwner(s),day,C.bossSideStamp671(s,id),C.roster91({...s,mons:view.pool})]))};
    raidStamps440.set(s,memo);
  }
  return G.PCP.inputHash(memo.pool+'|'+JSON.stringify(C.raidIds417(s,id))+C.zoneStamp507(s,id));
};
C.raidPool417=s=>{
  const busy=new Set();
  for(const sl of s.under?.slots||[])for(const u of sl.mons||[])busy.add(String(u));
  for(const u of s.candy?.run?.mons||[])busy.add(String(u));
  return (s.mons||[]).filter(m=>(!m.w||m.w==='box')&&!m.link89&&m.u!=null&&!ugIsBorrowed(m)&&!busy.has(String(m.u)));
};
C.trials304=trials304;C.expense304=expense304;
// One optional replay of the active, legal team per stage. Never use a forecast
// for another tier, an occupied team's score, or a truncated search as a win.
C.eliteTrial876=(s,cell,n,gyms,sh=C.shinyCtx(s))=>{
  const {bid,reg,t}=cell;
  if(![400,2000,4000].includes(n)||!Number.isInteger(t)||t<1||t>(reg?5:6))throw Error('复测条件无效');
  if(reg){
    const r=C.league89(s,gyms,t,reg,[],n);
    return {n,team:r.team,win:r.win,rounds:r.rows.map(g=>g.win)};
  }
  const rule=C.BOSSRULE.elite,mega=G.PCP.megaIds417.includes(bid);
  C.setTiers(s);
  try{
    if(!C.setBattleMode(bid,Math.min(5,t),t===6))throw Error('该档暂无战斗资料');
    const pool=C.bossRoster670(s,bid).pool;
    const saved=C.zoneTeam164(s,C.raidIds417(s,bid),bid,1);
    const valid=a=>a?.length===6&&C.teamLegal(a,rule);
    const current=valid(saved)?saved:[];
    const plan=mega?C.raidPlanner440(bid,pool,sh,current,s)():C.bossPlan(bid,pool,sh,6,rule);
    if(plan?.partial)throw Error('配队未算完，点此关重试');
    const candidate=mega?plan?.roster:plan?.team;
    let team=valid(candidate)?candidate:current;
    if(!valid(team))throw Error('可上场成员不足六只');
    const replay=a=>{
      const r=C.bossTrials661(bid,a,sh,n);
      if(!r||C.bossTrial674(r)?.n!==n)throw Error('战斗未算完，点此关重试');
      return r;
    };
    let result=replay(team);
    if(!mega&&current.length===6&&!current.every(m=>team.some(x=>x.u===m.u))){
      const prior=replay(current);
      if(prior.win>result.win||prior.win===result.win&&(prior.win===1?C.bossFaster514(prior,result):prior.dealt>=result.dealt)){
        team=current;result=prior;
      }
    }
    const {wins,meanTurns}=result.trial;
    return {n,team:team.map(m=>m.u),win:result.win,wins,turns:meanTurns,dealt:result.dealt};
  }finally{C.setTiers(s)}
};
// LEAGUE029 (0.6.332): League trainers pay a one-time 1.8x first-clear bonus and
// 0.5x on repeat. A trainer is repeatable once its key is in story.paid, or once
// its chapter is already unlocked (cleared region). Without story.paid the result
// is 'unknown' unless the chapter alone proves it cleared.
C.leagueMoneyMult=(story,ch,trainerKey)=>{
  const hasCh=ch!=null&&Number.isFinite(+ch);
  const unlocked=story&&Number.isFinite(+story.unlocked)?+story.unlocked:null;
  const clearedByChapter=hasCh&&unlocked!=null&&(+ch)<unlocked;
  const paid=story&&story.paid;
  const key=trainerKey==null?(hasCh?String(+ch):''):(String(trainerKey).includes(':')?String(trainerKey):`${ch??''}:${trainerKey}`);
  if(paid==null)return clearedByChapter?0.5:'unknown';
  const list=Array.isArray(paid)?paid:(typeof paid==='object'?Object.keys(paid).filter(k=>paid[k]):[]);
  return (list.includes(key)||clearedByChapter)?0.5:1.8;
};
G.PCC=C;
})(typeof window!=='undefined'?window:globalThis);
