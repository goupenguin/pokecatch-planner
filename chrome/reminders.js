/* 提醒规则：只读存档快照，算出「什么时候该提醒」。不点游戏、不吃树果、不做任何操作。
   被三处用到：规划器页面（提醒设置页）、后台（闹钟 + Windows 通知）、游戏页（顶部横幅 + 悬浮按钮）。 */
(function(G){
'use strict';
const MIN=60000,CLOSING441=3*3600000;
function tradeTimers214(snap,now){
  let raw;
  if(Array.isArray(snap.tradeDeadlines214)){
    raw=snap.tradeDeadlines214;
  }else{
    const seen=new Set(),list=[];
    for(const v of [snap.tradeExp,...(snap.trade107?.offers||[]).map(o=>o?.expires)]){
      const at=Math.round(+v);
      if(Number.isSafeInteger(at)&&at>0&&!seen.has(at)){seen.add(at);list.push(at)}
    }
    raw=list;
  }
  const rows=raw.map(v=>Math.round(+v)).filter(at=>Number.isSafeInteger(at)&&at>now).sort((a,b)=>a-b);
  if(!rows.length)return [];
  const owner=G.PCP?.ugOwner?.(snap)||JSON.stringify([snap.seed?.since,snap.seed?.id]);
  let prior=0,duplicate=0;
  return rows.map((at,i,a)=>{
    duplicate=at===prior?duplicate+1:0;prior=at;
    return {at,key:`trade|${owner}|${at}|${duplicate}`,label:'交换报价'+(a.length>1?' '+(i+1)+' 号':'')};
  });
}
const KINDS=[
 ['berry','树果快用完 / 已用完',true,'生效中的树果快结束和刚结束时各提醒一次。同种树果剩余 7 小时 55 分及以下可续。'],
 ['egg','培育屋的蛋孵好了',true,'培育屋里每个蛋到了孵化时间就提醒。'],
 ['daily','每日刷新（北京时间，欧洲夏令时 06:00，冬令时 07:00）',true,'今日异色团体战换新、地下探险次数重置。'],
 ['weekly','每周二轮换（北京时间，欧洲夏令时 06:00，冬令时 07:00）',true,'传说超级团体战换首领。'],
 ['world','世界首领开放（北京时间周六凌晨）',false,'每周五晚（欧洲时间）开放，折合北京时间是周六凌晨 01:00 左右，默认关闭。'],
 ['mega','想要的超级石：刷取时段快开始',false,'只提醒你还缺（普通或异色）的超级石的时段，提前提醒。默认关闭（时段很多，会比较吵）。'],
 ['pad','垫球快到目标',true,'打每日闪光团体战时，距固定 1% 的传说捕获还剩 5～10 球时提醒一次。请自行停手。'],
 ['trade','交换报价快到期',true,'你挂出去的交换报价还剩不到提前提醒的时间。']];
const defaultOn=Object.fromEntries(KINDS.map(k=>[k[0],k[2]]));
const DEFAULTS=()=>({on:{...defaultOn},leadMin:10,notify:true,banner:true,ring:true,mark:true,bossTip:true});
const norm=p=>{const d=DEFAULTS();if(!p||typeof p!=='object')return d;const o={...d,...p,on:{...d.on,...(p.on||{})}};o.leadMin=[5,10,20,30].includes(+o.leadMin)?+o.leadMin:10;return o};
// ---- 北京时间换算：游戏按欧洲（巴黎）日期换日，这里只算出对应的绝对时刻，界面上一律写北京时间 ----
let FMT=null;const fm=()=>FMT||(FMT=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',hourCycle:'h23',weekday:'short',hour:'2-digit',minute:'2-digit'}));
const DOW={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
// 蛋的种类名：e.id 是种类编号，用 species.json 的名字；解不出来就不写括号，绝不显示裸编号
function eggName(id,data){const sp=data&&data.species&&data.species.sp;const n=sp&&sp[String(id)]&&sp[String(id)].n;return (typeof n==='string'&&n&&!/^#?\d+$/.test(n))?n:null}
function eggBody(e,data,t){const n=eggName(e.id,data);return n?`培育屋里的${n}蛋${e.shiny?'（异色）':''}孵化时间到了，${HM(t)}。`:`培育屋里有一个${e.shiny?'异色':''}蛋孵化时间到了，${HM(t)}。`}
const PARIS_MIN557=new Map();
function parisAt(ts){
  const bucket=Math.floor(ts/60000);
  let v=PARIS_MIN557.get(bucket);
  if(v!==undefined)return v;
  const o={};for(const p of fm().formatToParts(new Date(ts)))o[p.type]=p.value;
  v={dow:DOW[o.weekday],h:+o.hour,m:+o.minute};
  if(PARIS_MIN557.size>2048)PARIS_MIN557.clear();
  PARIS_MIN557.set(bucket,v);
  return v;
}
// 0.2.9.6 省电：同一个目标时刻在到点之前答案不变，记住它，不再每 20 秒做几百次时区换算
// 北京时间字符串换成时刻：同一个字符串只换算一次
const PARC=new Map();const PAR=x=>{let v=PARC.get(x);if(v===undefined){v=new Date(String(x).replace(' ','T')+':00+08:00').getTime();if(PARC.size>5000)PARC.clear();PARC.set(x,v)}return v};
function stoneColour(m,k){
  const has=shiny=>{
    if(G.PCP?.ownCnt)return G.PCP.ownCnt(m,k,shiny)>0;
    const n=m?.[shiny?'s':'g']?.[k];
    return Array.isArray(n)?n.some(x=>x>0):n>0;
  };
  return Number(has(false))+2*Number(has(true));
}
function needsWindows(snap,data){
  if(!data?.mega)return false;
  if(!data.route?.r)return true; // previous bundles supplied an explicit schedule
  if((snap.story||snap.adv)&&G.PCP?.stoneCheck?.(null,'',snap).block)return false;
  return data.mega.stones?.some(s=>stoneColour(snap.mega,s.k)!==3);
}
// Cache public route groups only. Never retain inventory or player identities.
const windowTimes=new WeakMap();
function megaWindows(data,snap,now){
  const calendar=G.PCP?.stoneCalendar?.(data,snap,now);
  if(calendar){
    if(windowTimes.has(calendar))return windowTimes.get(calendar);
    const groups=new Map();
    for(const x of calendar.slots){
      const key=x.s+'|'+x.e+'|'+x.ci+'|'+x.raid;
      let slot=groups.get(key);
      if(!slot){
        slot={st:x.s,en:x.e,w:{s:x.s,ch:x.ch,st:[],id:key}};
        groups.set(key,slot);
      }
      if(!slot.w.st.includes(x.stone.zh))slot.w.st.push(x.stone.zh);
    }
    const slots=[...groups.values()];
    windowTimes.set(calendar,slots);
    return slots;
  }
  // A previous JSON package can still supply explicit clock ranges.
  const rows=data.mega.windows;
  if(!Array.isArray(rows))return [];
  if(!windowTimes.has(rows))windowTimes.set(rows,rows.map(w=>({w,st:PAR(w.s),en:PAR(w.e)})));
  return windowTimes.get(rows);
}
// Only cache the public membership of a slot, in catalogue order.
// A hot update may reuse the windows but replace the catalogue.
function missingStones723(slot,stones,missing){
  if(slot.source!==stones){
    slot.members=(stones||[]).filter(s=>slot.w.st?.includes(s.zh));
    slot.source=stones;
  }
  return slot.members.filter(s=>missing.has(s));
}
// Cache the public shortlist, never the inventory. A finished collection
// skips every slot even when the same save object is updated in place.
function missingColours723(range,stones,snap){
  if(!range.rows.length||!stones?.length)return;
  if(range.source!==stones){
    const names=new Set();
    for(const {w} of range.rows)for(const name of w.st||[])names.add(name);
    range.candidates=stones.filter(x=>names.has(x.zh));
    range.source=stones;
  }
  let missing;
  for(const stone of range.candidates){
    const colour=stoneColour(snap.mega,stone.k);
    if(colour!==3)(missing??=new Map()).set(stone,colour);
  }
  return missing;
}
function nextStones(nearby,stones,missing,now){
  let cur=null,nx=null;
  for(const slot of nearby){
    const {st,en,w}=slot;
    if(!(en>now)||st>now+86400000)continue;
    const active=st<=now;
    if(active?cur&&cur.en<=en:cur||nx&&nx.st<=st)continue;
    const want=missingStones723(slot,stones,missing);
    if(!want.length)continue;
    if(active)cur={st,en,w,want};else nx={st,en,w,want};
  }
  return cur||nx;
}
// Cache just the visible time slice. A changed inventory is read on every
// call. Ignore already expired schedules without filtering all stones.
let range441;
function nearbyStones441(data,snap,now){
  const all=megaWindows(data,snap,now);
  if(range441?.all===all&&range441.from<=now&&now<range441.until)return range441;
  const rows=[];let until=Infinity;
  for(const slot of all){
    if(!(slot.en>now))continue;
    // Alerts look ahead 48 h. nextStones still enforces the 24 h todo limit.
    const enter=slot.st-48*3600000;
    if(enter>now){until=Math.min(until,enter);continue}
    rows.push(slot);
    until=Math.min(until,slot.en);
  }
  range441={all,from:now,until,rows};
  return range441;
}
const NPC={};function nextParis(dow,h,m,ts){const ck=dow+'|'+h+'|'+m,c=NPC[ck];if(c&&ts>=c.from&&ts<c.at)return c.at;const r=nextParis0(dow,h,m,ts);if(r!=null)NPC[ck]={from:Math.floor(ts/(15*MIN))*15*MIN,at:r};return r}
function nextParis0(dow,h,m,ts){
  // Daily reset, Tuesday rotation and Friday world boss are outside
  // the repeated/skipped Paris hour. Check the actual time zone at the
  // destination too, since a Sunday clock change may intervene.
  if(m===0&&(h===0||h===18)&&Number.isFinite(ts)&&(dow==null||Number.isInteger(dow)&&dow>=0&&dow<7)){
    const p=parisAt(ts);
    let minutes=(h-p.h)*60-p.m;
    if(dow!=null)minutes+=((dow-p.dow+7)%7)*1440;
    if(minutes<=0)minutes+=dow==null?1440:7*1440;
    const estimate=(Math.floor(ts/MIN)+minutes)*MIN;
    for(const at of [estimate,estimate-60*MIN,estimate+60*MIN]){
      if(at<=ts)continue;
      const q=parisAt(at);
      if((dow==null||q.dow===dow)&&q.h===h&&q.m===m)return at;
    }
  }
  let t=Math.floor(ts/(15*MIN))*15*MIN+15*MIN;
  for(let i=0;i<8*96+4;i++,t+=15*MIN){
    const p=parisAt(t);
    if((dow==null||p.dow===dow)&&p.h===h&&p.m===m)return t;
  }
  return null;
}
// 每天换日 = 巴黎时间 0 点：冬令时是北京时间 07:00，夏令时是 06:00。显示下一次实际换日的时刻。
function parisSummer(ts){if(ts==null)ts=Date.now();const off=t=>{const p=parisAt(t);return (p.h*60+p.m)-(new Date(t).getUTCHours()*60+new Date(t).getUTCMinutes())};let d=off(ts);if(d<-720)d+=1440;if(d>720)d-=1440;return d===120}
const resetHM=(ts,dow=null)=>HM(nextParis(dow,0,0,ts??Date.now()));
const resetNote=ts=>'下次在北京时间 '+resetHM(ts);

// 0.2.9.6：时间格式化器建一次反复用（以前每写一个时间就新建一个，手机上很费）
const IF={};const IFX=(k,loc,o)=>IF[k]||(IF[k]=new Intl.DateTimeFormat(loc,o));
const BJ=t=>IFX('bj','zh-CN',{timeZone:'Asia/Shanghai',hour12:false,month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(t));
const HM=t=>IFX('hm','zh-CN',{timeZone:'Asia/Shanghai',hour12:false,hour:'2-digit',minute:'2-digit'}).format(new Date(t));
const NAMES={'razz-berry':'蔓莓果','golden-razz-berry':'金色蔓莓果','cheri-berry':'樱子果','bluk-berry':'墨莓果','nanab-berry':'蕉香果','enigma-berry':'谜芝果','pinap-berry':'凰梨果','lansat-berry':'兰萨果','starf-berry':'星桃果','rowap-berry':'雾莲果','pomeg-berry':'榴石果'};
const FAM={'razz-berry':'捕捉率','golden-razz-berry':'捕捉率','cheri-berry':'只出现常见种类','bluk-berry':'少见种类出现率','nanab-berry':'稀有种类出现率','enigma-berry':'未捕获种类出现率','pinap-berry':'战斗经验','lansat-berry':'金钱','starf-berry':'野生异色率','rowap-berry':'游走宝可梦','pomeg-berry':'宝可梦群'};
// Also used by the standalone reminder page before core.js is available.
function visibleBerry510(s,v){
  return !!v&&Number.isFinite(+v.until)&&(G.PCP?.berryVisible510?G.PCP.berryVisible510(s,v):!(v.side==='from'&&(s.linkSide||s.link?.side)==='to'));
}
// Shared by the game banner and the background scheduler. Neither needs
// the party, box, battle counters or the snapshot's capture time.
function eventInputs(s,p,scheduledOnly=false){
  const trade=p.on.trade&&(Array.isArray(s?.tradeDeadlines214)?s.tradeDeadlines214:
    [s?.tradeExp,Array.isArray(s?.trade107?.offers)?s.trade107.offers.map(o=>o?.expires):null]);
  return [!!s,s?.seed,p,p.on.berry&&[s?.linkSide||s?.link?.side,s?.buffs],
    p.on.egg&&s?.eggs,trade,p.on.mega&&[s?.mega?.g,s?.mega?.s,G.PCP?.skyInputs?.(s),s?.story?.unlocked,s?.story?.badges,s?.story?.paid],
    !scheduledOnly&&p.on.pad&&s?.rst?.padDay?[s.rst.padDay,s.bossN]:null];
}
// Live reminders follow the current throw. They never arm a clock alarm.
function padEvent(s,p,now=Date.now()){
  if(!p.on.pad||!s?.rst?.padDay||!Number.isFinite(s.readAt)||s.readAt>now||now-s.readAt>=MIN)return;
  const cue=G.PCP?.padCue?.(s,now);
  if(cue)return {kind:'pad',key:cue.key,at:s.readAt,span:MIN,urgent:true,title:'可以停下垫球了',
    body:'固定 1% 的传说捕获还需 '+cue.balls+' 球。想换目标，请先暂停团体战。'};
}
// 返回提醒列表：每项 {key,kind,at(提醒时刻),title,body,urgent,span(显示多久)}
function events(snap,prefs,data,now=Date.now()){const P=norm(prefs),out=[];if(!snap)return out;const lead=P.leadMin*MIN;
  const add=e=>{if(P.on[e.kind]){if(e.startMs==null)e.startMs=e.at;if(e.endMs==null)e.endMs=e.at+(e.span||30*MIN);out.push(e)}};
  const pad=padEvent(snap,P,now);
  if(pad)add(pad);
  if(P.on.berry)for(const [fam,v] of Object.entries(snap.buffs||{})){if(!visibleBerry510(snap,v))continue;const until=+v.until;if(until<now-30*MIN)continue;
    const nm=NAMES[v.key]||v.key,eff=FAM[v.key]||fam;
    const tag=`${nm}（${eff}）`;
    add({key:`berry|lead|${fam}|${v.key}|${until}`,kind:'berry',at:until-lead,startMs:until,endMs:until,span:lead,urgent:true,
      title:`${nm}快用完了`,body:`${tag}还剩约 ${P.leadMin} 分钟，${HM(until)} 结束。同种最多续到 8 小时。只提醒，不会替你吃。`});
    add({key:`berry|end|${fam}|${v.key}|${until}`,kind:'berry',at:until,span:30*MIN,urgent:true,
      title:`${nm}已经用完`,body:`${tag}在${HM(until)} 结束了。需要的话回游戏续上。只提醒，不会替你吃。`})}
  if(P.on.egg&&snap.eggs?.length){
    const count=new Map();
    for(const e of snap.eggs){
      const t=+e?.hatchAt;if(!Number.isFinite(t)||t<=now-60*MIN)continue;
      const old=`egg|${e.id}|${t}|${e.laidAt||''}`;
      // Two eggs can share their species and the same hatch time. Keep
      // their receipts separate, including on older snapshots without uid.
      const id=e.uid==null?old:old+'|u'+e.uid,dup=count.get(id)||0;
      count.set(id,dup+1);
      add({key:id+(dup?'|n'+dup:''),legacyKey:e.uid==null?undefined:old,kind:'egg',at:t,span:60*MIN,
        urgent:false,title:'培育屋的蛋孵好了',brief:(e.shiny?'异色':'')+(eggName(e.id,data)||'蛋孵好'),body:eggBody(e,data,t)});
    }
  }
  // nextParis is strictly in the future. Keep the active window too, even
  // on a cold start. Paris changes offset outside the first hour on Sunday,
  // never during the Tuesday rotation.
  if(P.on.daily||P.on.weekly){
    const p=parisAt(now),midnight=(Math.floor(now/MIN)-p.h*60-p.m)*MIN;
    const daily=d=>{if(d)add({key:`daily|${d}`,kind:'daily',at:d,span:60*MIN,urgent:false,title:'每日刷新了',body:`${HM(d)}：今日异色团体战换新，地下探险次数重置。`})};
    const weekly=w=>{if(w)add({key:`weekly|${w}`,kind:'weekly',at:w,span:3*60*MIN,urgent:false,title:'每周二轮换',body:`${BJ(w)}：传说超级团体战换首领。`})};
    if(P.on.daily){if(p.h===0)daily(midnight);daily(nextParis(null,0,0,now))}
    if(P.on.weekly){if(p.dow===2&&p.h<3)weekly(midnight);weekly(nextParis(2,0,0,now))}
  }
  const wb=P.on.world&&nextParis(5,18,0,now);if(wb)add({key:`world|${wb}`,kind:'world',at:wb-lead,startMs:wb,endMs:wb,span:lead,urgent:false,title:'世界首领快开放',body:`${BJ(wb)} 开放世界首领。`});
  const schedule=P.on.mega&&needsWindows(snap,data)&&nearbyStones441(data,snap,now);
  const missing=schedule&&missingColours723(schedule,data.mega.stones,snap);
  if(missing){
    const starts=new Map();
    const name=s=>s.zh+(missing.get(s)===1?'（只缺异色）':missing.get(s)===2?'（只缺普通）':'');
    for(const slot of schedule.rows){
      const want=missingStones723(slot,data.mega.stones,missing);if(!want.length)continue;
      const {w,st,en}=slot;
      const key=w.id?st:w;
      if(!starts.has(key))starts.set(key,{st,en,legacy:w.id?null:w,places:new Map()});
      const group=starts.get(key);
      group.en=Math.min(group.en,en);
      for(const stone of want){
        let places=group.places.get(stone);
        if(!places)group.places.set(stone,places=new Set());
        places.add(w.ch+'至 '+HM(en));
      }
    }
    const owner=G.PCP?.ugOwner?.(snap)||'';
    for(const {st,en,legacy,places} of starts.values()){
      const names=[...places].map(([s,loc])=>legacy?name(s):name(s)+' · '+[...loc].join(' / ')).join('、');
      const first=!legacy&&places.size>1?'最早一场':'';
      add({key:legacy?`mega|${legacy.s}|${legacy.ch}`:`mega|${owner}|${st}`,kind:'mega',
        at:st-lead,startMs:st,endMs:en,span:en-(st-lead),urgent:false,
        title:now>=st?`超级石时段已开始，${first}剩余 ${Math.ceil((en-now)/MIN)} 分钟`:`超级石时段 ${Math.ceil((st-now)/MIN)} 分钟后开始`,
        body:legacy?`${HM(st)} 起：${legacy.ch}，可刷 ${names}。`:`${HM(st)} 起，${names}。`});
    }
  }
  if(P.on.trade)for(const {at,key,label} of tradeTimers214(snap,now))
    add({key,kind:'trade',at:at-lead,startMs:at,endMs:at,span:lead,urgent:false,title:label+'快到期',body:`你挂出的${label}于 ${HM(at)} 到期。`});
  out.sort((a,b)=>a.at-b.at);return out}
// 现在该显示的：已到点、还没过期
const due=(ev,now=Date.now())=>ev.filter(e=>e.at<=now&&now<(e.endMs==null?e.at+(e.span||30*MIN):e.endMs));

// ---- 最近收获：只读存档快照的差值（本地小日志，只存摘要，不存任何登录信息）----
const GAIN_KEEP=150*MIN;
function gainEntry(s){const m={};for(const x of s.mons||[])m[x.u]=[x.l,Math.round(x.x),x.r,x.s?1:0,x.i];
  const mg=Object.keys((s.mega&&s.mega.g)||{}),ms=Object.keys((s.mega&&s.mega.s)||{});
  return {t:s.readAt,money:s.money,items:s.items||{},mg,ms,dx:s.dexCaught||[],ds:s.dexShiny||[],m}}
function gainPush(L,s){L=L&&Array.isArray(L.s)?L:{v:1,s:[]};const last=L.s[L.s.length-1];if(last&&s.readAt-last.t<4*MIN)return null;
  L.s.push(gainEntry(s));const cut=s.readAt-GAIN_KEEP;L.s=L.s.filter(e=>e.t>=cut).slice(-40);return L}
const cumXp=(X,l,x,r)=>{const R=X.rem_r0;return -((l>=100?0:(R[Math.max(5,l)]||R[5]))*Math.pow(X.rank_xp,r)-(x||0))};
// 返回 null（数据不够）或 {from,to,mins,full,expH,goldH,exp,gold,caught:[{i,s,newSp}],megas:[{k,t}],items:[{k,d}]}
// 金币不是物品：钱的变化只看存档里的 money 差值，物品列表里不列金币类条目
const COINKEY=/^(coin|coins|gold|money|gcoin|pcoin|gold-coin|coin-bag)$/i;
function gains(L,now,X,winMin){winMin=winMin||60;const S=(L&&L.s)||[];if(S.length<2)return null;const b=S[S.length-1];
  const want=b.t-winMin*MIN;let a=S[0];for(const e of S){if(e.t<=want)a=e;else break}
  if(a===b)return null;const mins=(b.t-a.t)/MIN;if(mins<3)return null;
  let exp=0;if(X)for(const u in b.m){const p=a.m[u];if(!p)continue;const q=b.m[u];if(p[2]!==q[2])continue;exp+=Math.max(0,cumXp(X,q[0],q[1],q[2])-cumXp(X,p[0],p[1],p[2]))}
  const gold=(Number.isFinite(+b.money)&&Number.isFinite(+a.money))?b.money-a.money:null;
  const dxa=new Set(a.dx),dsa=new Set(a.ds);const caught=[];for(const u in b.m){if(a.m[u])continue;const q=b.m[u];caught.push({i:q[4],s:!!q[3],newSp:!dxa.has(q[4]),newShinyDex:!!q[3]&&!dsa.has(q[4])})}
  const ga=new Set(a.mg),sa=new Set(a.ms);const megas=[];for(const k of b.mg)if(!ga.has(k))megas.push({k,t:'g'});for(const k of b.ms)if(!sa.has(k))megas.push({k,t:'s'});
  const items=[];for(const k in b.items){const d=(+b.items[k]||0)-(+((a.items||{})[k])||0);if(d>0&&!/candy/i.test(k)&&!COINKEY.test(k))items.push({k,d})}
  let candy=0;for(const k in b.items)if(/candy/i.test(k))candy+=(+b.items[k]||0)-(+((a.items||{})[k])||0);
  return {from:a.t,to:b.t,mins,full:mins>=winMin-5,exp,gold,expH:exp/(mins/60),goldH:gold==null?null:gold/(mins/60),caught,megas,items,candy}}


// 0.2.9.7 地下队伍回来时间：游戏源码里 slot.end 到了（或已召回 recalled）就能领。北京时间写成「今天 18:25 / 明天 01:10」
const bjDay=t=>IFX('bjd','en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
function bjWhen(at,now=Date.now()){const d=bjDay(at),t0=bjDay(now),t1=bjDay(now+86400e3);const hm=HM(at);if(d===t0)return '今天 '+hm;if(d===t1)return '明天 '+hm;const p=d.split('-');return (+p[1])+'月'+(+p[2])+'日 '+hm}
function ugTeams(snap,now=Date.now()){const U=snap&&snap.under;if(!U||!Array.isArray(U.slots))return [];const N=PCP_NAMES_G();
  return U.slots.map((s,i)=>{const end=+s.end||0;if(!end&&!s.rc)return null;const done=!!s.rc||end<=now;const bay=Number.isInteger(+s.bay)?+s.bay:i;
    const th=s.theme&&N.biome[String(s.theme).split(':')[0]]||'';const result=!done&&s.trip;
    const depth=result?(result.complete?' · 预计通关1000层':' · 预计到第'+result.reach+'层'):'';
    return {i,bay,end,done,depth,theme:th,n:(s.mons||[]).length,when:done?'已可领取':bjWhen(end,now)}}).filter(Boolean).sort((a,b)=>a.end-b.end)}
const PCP_NAMES_G=()=>((typeof self!=='undefined'?self:window).PCP_NAMES)||{biome:{}};
// Cache the active schedule only up to the next open/close. Never cache a player's inventory.
let activeSchedule;
function activeWindows(data,snap,now){
  const rows=nearbyStones441(data,snap,now).rows;
  if(activeSchedule?.rows===rows&&now>=activeSchedule.from&&now<activeSchedule.until)return activeSchedule.slots;
  const slots=[];let until=Infinity;
  for(const x of rows){
    if(x.en<=now)continue;
    if(x.st>now)until=Math.min(until,x.st);
    else if(x.st<=now&&x.en>now){slots.push(x);until=Math.min(until,x.en)}
  }
  activeSchedule={rows,from:now,until,slots};return slots;
}
let scheduleIndex;
function megaEnds(snap,data,now,push){
  const mega=data?.mega;if(!mega?.stones||!needsWindows(snap,data))return;
  if(scheduleIndex?.source!==mega.stones){
    const byName=new Map(),day=[],night=[];
    for(const stone of mega.stones){
      byName.set(stone.zh,stone.k);
      if(stone.when==='day')day.push(stone);
      if(stone.when==='night')night.push(stone);
    }
    scheduleIndex={source:mega.stones,byName,day,night};
  }
  const missing=k=>stoneColour(snap.mega,k)!==3;
  const h=3600000,day=24*h,bj=((now+8*h)%day+day)%day,night=bj<8*h||bj>=20*h;
  const phase=(night?scheduleIndex.night:scheduleIndex.day).filter(s=>missing(s.k)).map(s=>s.zh);
  const ends=new Map();
  for(const {w,en} of activeWindows(data,snap,now)){
    const want=(w.st||[]).filter(zh=>scheduleIndex.byName.has(zh)&&missing(scheduleIndex.byName.get(zh)));
    if(!want.length)continue;
    const key=w.id?en:en+'|'+want.slice(0,2).join('、')+(want.length>2?'…':'');
    if(!ends.has(key))ends.set(key,{en,names:new Set()});
    for(const name of want)ends.get(key).names.add(name);
  }
  for(const {en,names} of ends.values()){
    push(en,'mega','超级石时段结束（'+[...names].slice(0,2).join('、')+(names.size>2?'…':'')+'）');
  }
  if(phase.length&&!data.route?.r){
    const at=now-bj+(bj<8*h?8:night?32:20)*h;
    push(at,'mega',(night?'夜晚':'白天')+'超级石时段结束（'+phase.slice(0,2).join('、')+(phase.length>2?'…':'')+'）');
  }
}
// 快要到期的事：按绝对时刻排序，给收起后的底栏用（只读存档，不估计）
function deadlines(snap,data,now=Date.now()){const out=[];if(!snap)return out;
  const push=(at,kind,title)=>{if(!Number.isFinite(+at)||at<now-5*MIN)return;out.push({at:+at,kind,title})};
  for(const e of snap.eggs||[])if(e&&Number.isFinite(+e.hatchAt)){const n=eggName(e.id,data);push(+e.hatchAt,'egg',n?`${n}蛋孵好`:'培育屋的蛋孵好')}
  for(const v of Object.values(snap.buffs||{})){if(!visibleBerry510(snap,v))continue;
    const nm=NAMES[v.key]||v.key;push(+v.until,'berry',`${nm}用完`)}
  for(const {at,label} of tradeTimers214(snap,now))push(at,'trade',label+'到期');
  const d=nextParis(null,0,0,now);if(d)push(d,'daily','每日刷新（异色团体战 / 地下次数）');
  const w=nextParis(2,0,0,now);if(w)push(w,'weekly','每周二轮换（传说超级团体战）');
  megaEnds(snap,data,now,push);
  out.sort((a,b)=>a.at-b.at);const seen=new Set(),res=[];for(const e of out){const k=e.kind+'|'+e.at+'|'+e.title;if(seen.has(k))continue;seen.add(k);res.push(e)}return res}

// 底部小条用：一件事一行，按紧急程度排好（只读存档，不写任何东西）。每行 {pri,at,icon,txt}
function hud(snap,data,now=Date.now(),prefs){const out=[];if(!snap)return out;const P=norm(prefs),on=P.on||{};
  const ok=k=>on[k]!==false;
  const sh=at=>{const m=Math.max(0,Math.round((at-now)/MIN));if(m<1)return '不到 1 分';if(m<60)return m+' 分';const h=Math.floor(m/60),mm=m%60;return mm?h+' 小时 '+mm+' 分':h+' 小时'};
  if(ok('berry')){const berries={};for(const v of Object.values(snap.buffs||{})){if(visibleBerry510(snap,v))berries[v.key]=+v.until}
    for(const [k,at] of Object.entries(berries)){const nm=NAMES[k]||k;
      if(at<=now){if(now-at<36*3600000)out.push({pri:0,at,icon:'🍓',kind:'berry',txt:nm+' 已用完'})}
      else if(at-now<=45*MIN)out.push({pri:2,at,icon:'🍓',kind:'berry',txt:nm+' 还剩 '+sh(at)})}}
  if(ok('egg'))for(const e of snap.eggs||[]){if(!e||!Number.isFinite(+e.hatchAt))continue;const at=+e.hatchAt;const n=eggName(e.id,data);
    if(at<=now)out.push({pri:1,at,icon:'🥚',kind:'egg',txt:(n?n+'蛋':'蛋')+' 可以领了'});else if(at-now<=45*MIN)out.push({pri:3,at,icon:'🥚',kind:'egg',txt:(n?n+'蛋':'蛋')+' '+sh(at)+'后孵好'})}
  if(ok('mega'))megaEnds(snap,data,now,(at,kind,title)=>{const d={at,title};
    const m=String(d.title).match(/（(.+)）/);out.push({pri:2,at:d.at,icon:'💎',kind:'mega',txt:'超级石时段 还剩 '+sh(d.at)+(m?'（'+m[1].replace(/进化石/g,'')+'）':'')})});
  try{const U=snap.under||{};const perDay=8+[0,1,2,2][Math.max(0,Math.min(3,+U.extra||0))];const left=Math.max(0,perDay-(U.sent||0));
    if(snap.under&&left>0)out.push({pri:4,at:now+1e9,icon:'⛏️',kind:'under',txt:'地下 还能去 '+left+' 趟'})}catch(e){}
  try{for(const t of ugTeams(snap,now))out.push(t.done?{pri:1,at:t.end,icon:'⛏️',kind:'under',txt:`地下${t.bay+1}号队 已可领取`}:{pri:3,at:t.end,icon:'⛏️',kind:'under',txt:`地下${t.bay+1}号队 ${t.when} 回来${t.depth}（还剩 ${sh(t.end)}）`})}catch(e){}
  if(ok('daily')){const d=nextParis(null,0,0,now);if(d&&d-now<=CLOSING441)out.push({pri:5,at:d,icon:'🔄',kind:'daily',txt:'每日刷新 还剩 '+sh(d)})}
  if(ok('trade')&&snap.trade107?.offers?.length&&G.PCP?.tradeNotes221){
    const notes=G.PCP.tradeNotes221(snap.trade107.offers,now);
    for(const [i,n] of notes.entries())if(n.late)out.push({pri:1,at:n.checkAt,icon:'🔁',kind:'trade',
      txt:'高需求异色 '+(data?.species?.sp?.[n.id]?.n||'#'+n.id)+(notes.length>1?'（第 '+(i+1)+' 笔）':'')+' 已满 '+(n.winTxt||'30 分钟')+'，请核对成交'});
  }
  if(ok('trade'))for(const {at,label} of tradeTimers214(snap,now))if(at-now<=12*3600e3)
    out.push({pri:5,at,icon:'🔁',kind:'trade',txt:`${label} ${sh(at)}后到期`});
  out.sort((a,b)=>a.pri-b.pri||a.at-b.at);return out}

// 首页「今天还没做的事」：只用存档里能核对的东西（地下次数、树果、蛋、超级石时段、宝可方块首领、交换报价、每日刷新），不估计、不替你做。
// 每项 {icon,txt,sub,pri}，pri 越小越急
const parisDay=ts=>{try{const o={};for(const p of IFX('pd','en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(ts)))o[p.type]=p.value;return o.year+'-'+o.month+'-'+o.day}catch(e){return null}};
// Align with the HUD's three-hour window. Only a dispatch or a factory
// entry consumes the quota on start. Never promise its eventual loot.
function close441(s,data,now,reset,day,quota,sh){
  if(!day||!reset||reset-now>CLOSING441||s.lockOnly)return null;
  const at=Math.max(s.savedAt435||0,s.lastTick||0)||s.readAt;
  if(at&&(!Number.isSafeInteger(at)||at>now||G.PCP.ugDate(at)!==day))return null;
  const wait=data?.pilotUntil441||0,start=Math.max(now,wait);
  // Leave a full displayed minute for a manual start, not an estimated run time.
  if(reset-start<MIN)return null;
  const names=[],notes=[];
  if(wait>now)notes.push('挂机还剩 '+sh(wait)+'，结束后再安排');
  const free=!s.story?.activity&&!s.candy?.run&&!s.bloc?.run&&!s.rst?.battleShiny;
  if(free)for(const [key,name] of [['bloc','方块'],['candy','糖厂']]){
    const e=s[key];
    if(!e||e.played&&(!/^\d{4}-\d{2}-\d{2}$/.test(e.played)||e.played>day)||e.played!==day&&!at||
      e.played===day&&(!Number.isInteger(e.runs)||e.runs<0))continue;
    const daily=G.PCP.eventDaily(s,key,now);
    if(!daily.left||daily.bonus&&!(s.program8.candyReset<=now))continue;
    if(key==='bloc'){
      const fits=Math.min(daily.left,Math.floor((reset-start-1)/150000));
      if(fits)names.push(fits<daily.left?'方块可排 '+fits+' 场':'方块余 '+fits+' 次');
    }else names.push('糖厂'+(daily.bonus?'额外':'余')+' '+daily.left+' 次');
  }
  // Use only the actual draw or reroll. A published regional roster alone
  // does not tell us which daily raid the player can enter.
  const r=s.raidDaily,f=s.program8;
  if(free&&r?.day===day&&f?.day===day&&Array.isArray(r.done)){
    const reg=G.PCP.raidStatus488(s,day).current;
    const boss=reg&&f.bosses?.[reg],name=boss&&data?.species?.sp?.[boss]?.n;
    if(name&&!r.done.includes(reg))names.push('异色团战 · '+name);
  }
  let progress;
  if(quota&&Array.isArray(s.under.slots)){
    const slots=s.under.slots.filter(Boolean),size=1+s.under.extra;
    const byBay=new Map(slots.map(x=>[x.bay,x]));
    if(byBay.size===slots.length&&slots.every(x=>Number.isInteger(x.bay)&&x.bay>=0&&x.bay<size)){
      // Empty bays share one agenda check. Returning teams release different members.
      const candidates=slots.length<size?[{bay:null,back:now}]:[];
      for(const x of slots){
        const back=x.rc!=null?now:Number.isSafeInteger(x.end)&&x.end>0?Math.max(now,x.end):Infinity;
        if(reset-Math.max(back,start)>=MIN)candidates.push({bay:x.bay,back});
      }
      candidates.sort((a,b)=>a.back-b.back||(a.bay??-1)-(b.bay??-1));
      for(const {bay,back} of candidates){
        if(!data?.canSend441?.(bay))continue;
        progress=quota;
        names.push('地下余 '+(quota[1]-quota[0])+' 趟');
        if(back>start)notes.push('地下等到 '+HM(back)+' 领队');
        else if(bay!=null)notes.push('地下先领队');
        break;
      }
    }
  }
  if(!names.length)return null;
  return {pri:2,icon:'🔄',close441:names.length,progress,txt:'今日收尾 · '+names.join('、'),
    sub:['北京时间 '+HM(reset)+' 重置',...notes].join(' · ')};
}
function todo(snap,data,now=Date.now()){const out=[];if(!snap)return out;
  const sh=at=>{const m=Math.max(0,Math.round((at-now)/MIN));if(m<1)return '不到 1 分钟';if(m<60)return m+' 分钟';const h=Math.floor(m/60),mm=m%60;return mm?h+' 小时 '+mm+' 分':h+' 小时'};
  const reset=nextParis(null,0,0,now);
  const day=G.PCP?.ugDate?.(now)||parisDay(now),u=snap.under;
  const cap=u&&Number.isInteger(u.extra)&&u.extra>=0&&u.extra<=3?8+Math.min(2,u.extra):0;
  const quota=u?.day===day&&Number.isInteger(u.sent)&&u.sent>=0&&u.sent<cap?[u.sent,cap]:null;
  const closing=G.PCP?.eventDaily&&close441(snap,data,now,reset,day,quota,sh);
  try{
    for(const t of ugTeams(snap,now))out.push(t.done?{pri:0,icon:'⛏️',txt:`地下${t.bay+1}号队已经回来了，可以领`,sub:`${t.theme?t.theme+'，':''}${t.n} 只宝可梦`}:{pri:4,icon:'⛏️',txt:`地下${t.bay+1}号队 ${t.when}回来${t.depth}`,sub:`还剩 ${sh(t.end)}${t.theme?'，'+t.theme:''}，${t.n} 只宝可梦`});
    if(quota&&(!reset||reset-now>CLOSING441))out.push({pri:3,progress:quota,icon:'⛏️',txt:`地下通道还能派 ${cap-u.sent} 趟`,sub:`今天一共 ${cap} 趟，已经派了 ${u.sent} 趟${reset?`，北京时间 ${HM(reset)} 重置`:''}`})}catch(e){}
  for(const v of Object.values(snap.buffs||{})){if(!v||!Number.isFinite(+v.until))continue;const at=+v.until;const nm=NAMES[v.key]||v.key;const eff=FAM[v.key]||'';
    if(at<=now){if(now-at<36*3600e3)out.push({pri:1,icon:'🍓',txt:`${nm}已经用完`,sub:`${eff?eff+'加成，':''}${HM(at)} 结束的，要的话回游戏续上`})}
    else if(at-now<=60*MIN)out.push({pri:2,icon:'🍓',txt:`${nm}还剩 ${sh(at)}`,sub:`${HM(at)} 结束${eff?'（'+eff+'）':''}`})}
  const eggs=(snap.eggs||[]).filter(e=>e&&Number.isFinite(+e.hatchAt));const ready=eggs.filter(e=>+e.hatchAt<=now);
  if(ready.length){const ns=[...new Set(ready.map(e=>eggName(e.id,data)).filter(Boolean))];out.push({pri:0,portraits:[...new Set(ready.map(e=>e.id))].slice(0,4),icon:'🥚',txt:`培育屋有 ${ready.length} 个蛋可以领了`,sub:ns.length?ns.slice(0,4).join('、')+(ns.length>4?' 等':''):'回培育屋领一下'})}
  else{const nx=eggs.filter(e=>+e.hatchAt>now).sort((a,b)=>a.hatchAt-b.hatchAt)[0];if(nx&&+nx.hatchAt-now<=12*3600e3){const n=eggName(nx.id,data);out.push({pri:6,portraits:[nx.id],icon:'🥚',txt:`下一个蛋 ${sh(+nx.hatchAt)}后孵好`,sub:`${n?n+'蛋，':''}${HM(+nx.hatchAt)}`})}}
  const nearby=needsWindows(snap,data)&&nearbyStones441(data,snap,now);
  const missing=nearby&&missingColours723(nearby,data.mega.stones,snap);
  if(missing){
    // 游戏掉落规则：有普通的只会掉异色；有异色的只会掉普通；都没有时两种都可能（异色约 10%）
    const drop=s=>missing.get(s)===1?'能掉异色':missing.get(s)===2?'能掉普通':'普通和异色都能掉';
    const slot=nextStones(nearby.rows,data.mega.stones,missing,now);
    if(slot){
      const {st,en,w,want}=slot;
      const active=st<=now,shown=want.slice(0,3);
      const common=shown.every(s=>drop(s)===drop(shown[0]));
      const names=shown.map(s=>common?s.zh:s.zh+'（'+drop(s)+'）').join('、');
      const hint=common?' · '+drop(shown[0]):'';
      out.push({pri:active?(closing&&w.id?3:1):5,stones:shown,icon:'💎',txt:active?`超级石 · 还剩 ${sh(en)}`:`超级石 · ${HM(st)} 开始`,
        sub:`${w.ch||''}${hint} · ${names}${want.length>3?' 等':''}`});
    }
  }

  for(const {at,label} of tradeTimers214(snap,now))if(at-now<=12*3600e3)out.push({pri:5,icon:'🔁',txt:`${label} ${sh(at)}后到期`,sub:HM(at)});
  if(closing)out.push(closing);
  out.sort((a,b)=>a.pri-b.pri);
  if(reset&&!closing){
    const end=data?.pilotUntil441;
    const note=reset-now>CLOSING441?' · 地下次数、异色团体战、宝可方块首领换新':
      Number.isFinite(end)&&end>=reset?' · 挂机还剩 '+sh(end)+'，会跨过这次重置':'';
    out.push({pri:9,icon:'🔄',txt:`每日刷新还剩 ${sh(reset)}`,sub:`北京时间 ${HM(reset)}`+note,info:1});
  }
  return out}
const leftTxt=(at,now=Date.now())=>{const m=Math.max(0,Math.round((at-now)/MIN));if(m<1)return '不到 1 分钟';if(m<60)return `还有 ${m} 分钟`;const h=Math.floor(m/60),mm=m%60;return mm?`还有 ${h} 小时 ${mm} 分`:`还有 ${h} 小时`};
G.PCR={ugTeams,bjWhen,todo,parisDay,hud,resetHM,resetNote,parisSummer,gainPush,gains,KINDS,DEFAULTS,norm,eventInputs,padEvent,events,due,deadlines,leftTxt,nextParis,BJ,HM};
})(typeof window!=='undefined'?window:globalThis);
