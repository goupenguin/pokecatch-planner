// Shared native and planner display. No work until one of the three pages is visible.
(function(G){
'use strict';
const titles={candy:'糖果工厂',tower:'对战塔',bloc:'方块'};
const labels={'exp-candy-xl':'XL 糖','exp-candy-big':'特大糖','rare-candy':'神奇糖果',bp:'过层 BP',stepBP:'里程碑 BP',eggs:'蛋',tower:'塔头像框',towerElite:'金框',look:'外观',rb:'彩虹方块',got:'当日方块'};
const fmt=n=>String(Math.round(n*100)/100),signed=n=>(n>0?'+':'')+fmt(n);
function items(pay,k=1){
  const parts=Object.entries(pay).filter(([,v])=>Math.abs(v*k)>.001).map(([id,v])=>(labels[id]||id)+' '+signed(v*k));
  if(pay.bp&&pay.stepBP&&Math.abs(pay.bp+pay.stepBP)>.01)return '合计 '+signed((pay.bp+pay.stepBP)*k)+' BP（'+parts.slice(0,2).join('、')+'）'+(parts.length>2?'、'+parts.slice(2).join('、'):'');
  return parts.join('、')||'奖励不变';
}
function add(el,txt,css='',tag='div'){
  const v=document.createElement(tag);v.textContent=txt;v.style.cssText=css;el.append(v);return v;
}
function button(el,txt,on,click){
  const b=add(el,txt,'flex:1;min-width:0;border-radius:8px;border:0;padding:7px 2px;color:#fff;font:inherit;cursor:pointer;background:'+(on?'#126959':'#304363'),'button');
  b.type='button';b.setAttribute('aria-pressed',String(on));b.onclick=click;return b;
}
// The first screen answers the player's goal; diagnostics remain expandable.
function towerGoal215(body,res,job,by,label){
  const n=res.base.values.length,target=res.next?.f||200,h=res.base.values.filter(f=>f>=target).length;
  add(body,'冲击 '+target+' 层','font-size:19px;font-weight:800;color:#ffda88');
  add(body,'当前阵容：'+h+'/'+n+' 趟通过 · 平均 '+fmt(res.base.mean)+' 层','color:#c6d6e9');
  add(body,job.snap.tower?.runFloor?(job.runNotice||'仅模拟下一轮从第 1 层重打，不改变本轮。'):'从第 1 层重打 · 自动换人开启（不改游戏设置）','font-size:12px;color:#b4c9e0');
  if(res.uncalibrated184){add(body,'本周已过 '+res.record+' 层，高于本批重打最高 '+Math.max(...res.base.values)+' 层。暂不能可靠推荐；请重算。','color:#ffcd75');return;}
  if(h===n){
    add(body,'当前阵容在本批样本中已全部达标，建议先打，不必急着花糖。','font-weight:700;color:#82e4c4');
  }else{
    const single=res.rows.find(x=>x.hits===n),path=res.path174||[],last=path.at(-1);
    const chosen=single?[single]:last&&path.length>1?path:res.rows.slice(0,1);
    const result=chosen.at(-1);
    if(!result)add(body,res.checked<res.total?'本批尚未找到有效培养对象，可继续比较余下候选。':'已比较全部候选，未找到有效单练提升。','color:#ffda88');
    else{
      const complete=result.hits===n;
      add(body,complete?'推荐先练 '+chosen.length+' 只 · 本批样本全部通过': '暂定方案 · 先练 '+chosen.length+' 只（尚未全部达标）','font-weight:800;color:'+(complete?'#82e4c4':'#ffda88'));
      for(const [i,row] of chosen.entries()){
        const m=by.get(row.u);if(!m)continue;
        const card=add(body,'','margin-top:6px;padding:8px;border-radius:8px;background:#0e1e34');
        add(card,(i+1)+'　'+label(m)+' · '+m.r+' 阶 '+m.l+' 级 → 五阶 100 级','font-weight:800;color:#fff');
        add(card,'练后 '+row.hits+'/'+n+' 趟通过 '+target+' 层 · 平均 '+fmt(row.mean)+' 层','color:#82e4c4');
        const cost=res.rows.find(x=>x.u===row.u);
        if(cost)add(card,(cost.need?'升阶宝石 '+cost.need+' 颗'+(cost.lack==null?'':cost.lack?'（缺 '+cost.lack+'）':'（库存够）'):'只需练级')+(m.w&&m.w!=='box'?' · 当前占用中':''),'font-size:12px;color:#b4c9e0');
      }
      add(body,complete?'这是已试方案中可达标的路线，模拟不保证实战；换周或练完后再核对。':'尚不能保证达标，继续比较候选或合练后再投入资源。','font-size:12px;color:#b4c9e0');
    }
  }
  add(body,'已比较 '+res.checked+'/'+res.total+' 只候选 · '+n+' 个配对种子','font-size:12px;color:#c6d6e9');
}
// Show the measured change, including a zero reward change at a plateau.
function first216(body,res,job,by,label,unit){
  const card=add(body,'','padding:7px 9px;border-radius:9px;background:#0e1e34;overflow-wrap:anywhere');
  card.dataset.first216=res.kind;
  const top=res.rows[0],joint=res.extra?.joint;
  const usePair=joint&&joint.steps?.length===2&&joint.score>(top?.score||0)&&joint.mean>res.base.mean;
  const pick=usePair?joint:top;
  const names=usePair?joint.steps.map(step=>by.get(step.u)):[by.get(top?.u)];
  if(!pick||!names.every(Boolean)||!(pick.mean>res.base.mean||pick.score>0)){
    add(card,'先留资源 · 已试 '+res.checked+' 只，单练到五阶 100 级未见有效提升','font-weight:700;color:#ffda88');
    if(res.next)add(card,'下一档 '+(res.next.label||res.next.f+unit)+' · '+items(res.next.extra));
    return;
  }
  add(card,(usePair?'合练 ':'先练 ')+names.map(label).join(' 和 ')+' → 五阶 100 级','font-weight:750;color:#fff');
  add(card,fmt(res.base.mean)+' → '+fmt(pick.mean)+unit+'（'+signed(pick.mean-res.base.mean)+'） · 余 '+job.left+' 趟预计 '+items(pick.delta,job.left),'color:#82e4c4');
  const gems=names.reduce((a,m)=>a+15-(m.r||0)*((m.r||0)+1)/2,0);
  const q=pick.price,lack=usePair?q?.missing:pick.lack;
  add(card,(gems?'升阶宝石 '+gems+' 颗'+(lack==null?'，库存待核对':lack?'，缺 '+lack+' 颗':'，已够'):'只需练级')+
    (q?q.short?' · 还缺 '+Math.ceil(q.short/10000)+' 万经验':' · 预计糖够':' · 用糖待核对'),'color:#ffda88');
}
function paint(body,res,job,name){
  const {base,rows,kind,next}=res,{left,snap}=job,tower=kind==='tower',bloc=kind==='bloc';
  const by=new Map(snap.mons.map(m=>[m.u,m])),label=m=>(m?.s?'✨':'')+name(m?.i);
  const unit=bloc?' 档':' 层',times=tower?'本周新纪录才计奖 · 已过 '+res.record+' 层 · 已结至 '+res.paid+' 层':'今天剩 '+left+' 次';
  const mark=g=>(g.label||(g.f-1)+' → '+g.f+unit)+' · '+items(g.extra);
  body.replaceChildren();
  if(!tower)first216(body,res,job,by,label,unit);
  if(tower){
    towerGoal215(body,res,job,by,label);
    if(res.uncalibrated184)return;
    const d=add(body,'','margin-top:8px','details');
    add(d,'查看全部单练排名、收益及阵容','cursor:pointer;color:#b4c9e0','summary');
    body=d;
  }
  add(body,(bloc?name(job.arg)+' · '+res.flavor+' · ':tower?'':PCT.ZH[job.arg]+' · ')+times);
  add(body,'现有阵容预计 '+fmt(base.mean)+unit+' / 趟 · '+items(base.pay),'color:#c6d6e9');
  if(kind==='candy'&&res.team?.length)add(body,'不花糖基准 · '+res.team.map(u=>label(by.get(u))).join(' → '));
  if(next)add(body,'下一档 '+mark(next)+' · 现状 '+next.before+'/'+next.n+' 达标','color:#ffda88');
  if(tower){
    const t=res.rotation,n=base.values.length,target=next?.f||200,h=base.values.filter(x=>x>=target).length;
    const gap=x=>x>=target?'均值达标':'均值还差 '+fmt(target-x)+' 层';
    add(body,'冲击 '+target+' 层 · 自动换人开启重打 · 现状 '+h+'/'+n+' 趟通过 · '+gap(base.mean),'color:#ffda88;font-weight:bold');
    add(body,'已比较 '+res.checked+'/'+res.total+' 只 · 仅列每趟参战且平均增层的个体。同名额只留一个，样本全部达标时优先少用宝石。');
    if(res.path174){
      add(body,'合练路线 · 每步重新模拟全队，未提升或通过次数下降则跳过','color:#81dbff');
      res.path174.forEach((x,i)=>add(body,(i+1)+' '+label(by.get(x.u))+' → '+fmt(x.mean)+' 层（本步 '+signed(x.gain)+'） · '+x.hits+'/'+n+' 趟通过 · '+gap(x.mean)));
      if(res.done174)add(body,'本组已算完，模拟达标不保证实战通过。');
    }
    add(body,(job.quick?'满级名单 ':'全名单 ')+t.roster.length+' 只 · 首层达标 '+t.eligible+' 只 · 首趟上场 '+t.entered.length+' 只','color:#81dbff');
    const d=add(body,'','','details');
    add(d,'查看首趟实际轮换（模拟）','cursor:pointer','summary');
    d.ontoggle=()=>{if(d.open&&d.childElementCount===1)for(const [u,f] of t.entered)add(d,'第 '+f+' 层上场 · '+label(by.get(u)));};
  }
  if(kind==='candy'&&res.steps164){
    const d=add(body,'','margin:5px 0','details');
    add(d,'对比 '+res.steps164.map(x=>x.f).join(' / ')+' 层奖励','cursor:pointer;color:#91e8cf','summary');
    add(d,'每趟比打到 '+Math.floor(base.mean)+' 层多拿，按同一起点比较，不累加。');
    for(const x of res.steps164)add(d,x.f+' 层 · '+items(x.gain)+' · 当前达标 '+x.hits+'/'+base.values.length,'margin-top:3px');
  }
  if(res.extra){
    const {joint,alt,target,hits,extra}=res.extra;
    add(body,'冲 '+target+' 层 · 单过这层 '+items(extra)+' · 当前 '+hits+'/'+base.values.length+' 趟达标','color:#ffd890');
    for(const option of [joint,alt]){
      if(!option)continue;
      const steps=option.steps.map(x=>label(by.get(x.u))+' '+x.action+(x.from===x.u?'':'，替下'+label(by.get(x.from))));
      add(body,(option===joint?'两只合练 · ':'其他方案 · ')+steps.join(' ＋ '),'margin-top:5px;font-weight:700');
      add(body,fmt(base.mean)+' → '+fmt(option.mean)+' 层 · 达标 '+option.values.filter(v=>v>=target).length+'/'+option.values.length+' · 今日 '+items(option.delta,left),'color:#82e4c4');
      const d=add(body,'','','details');add(d,'看队伍与资源','cursor:pointer','summary');
      add(d,option.team.map(u=>label(by.get(u))).join(' / '));
      if(option===joint){
        const single=rows[0];
        if(single&&option.score<=single.score)add(d,'这组没有超过单练第一名的期望奖励，先别同时投入。');
        const gems=option.steps.reduce((n,x)=>{const r=by.get(x.u)?.r||0;return n+15-r*(r+1)/2},0);
        const price=joint.price;
        add(d,'合计需 '+gems+' 颗升阶宝石'+(price?.missing==null?'，需核对属性和品级':price.missing?'，按顺序还缺 '+price.missing+' 颗':'，库存足够')+'。升阶后从 5 级重练。');
        if(price)add(d,'按上次库存依次喂 · 特大 '+price.big+'、XL '+price.xl+'、神奇糖果 '+price.rare+'。'+(price.short?'还要练约 '+Math.ceil(price.short/10000)+' 万经验。':'预计糖够。')+'不提前计入挑战奖励。');

      }
    }
    if(joint&&joint.score<=(rows[0]?.score||0))add(body,'单练榜首就能拿到相同或更多的期望奖励，优先省资源。','color:#ffda88');
    if(!joint)add(body,'本轮没有找到能提高收益或层数的双人组合。');
    add(body,'按本次属性和对手试算。换异色和超级进化按原等级、阶位与口味估算，需另行取得对应形态。','color:#afc6de');
  }
  if(!rows.length){
    add(body,tower&&res.total?'这批单练没有提高平均层数，先留资源。':kind==='candy'?'已试 '+res.checked+' 只 · 单只练到五阶 100 级未找到有效提升。'+(res.extra?.joint?'可比较上方合练方案。':'先留糖。'):'可用成员均已五阶满级。');return
  }
  if(rows[0].score<=.001)add(body,'这批候选单练一只都没有增加预期奖励。','color:#ffda88');
  if(!tower){
    const detail=add(body,'','margin:6px 0','details');
    add(detail,'全部单练排名、用糖和站位（已试 '+res.checked+' 只）','cursor:pointer;line-height:2;color:#b4c9e0','summary');
    body=detail;
  }
  let i=0;
  for(const row of rows){
    const m=by.get(row.u),g=row.gate;
    const card=add(body,'','margin-top:7px;border-radius:9px;background:#0e1e34;padding:7px 9px');
    add(card,(++i)+'　'+label(m)+' · '+(m.r||0)+' 阶 '+m.l+' 级 → 五阶 100 级','color:#fff;font-weight:700');
    if(tower){const target=next?.f||200;add(card,'通过 '+target+' 层 '+row.hits+'/'+base.values.length+' 趟 · '+(row.mean>=target?'均值达标':'均值还差 '+fmt(target-row.mean)+' 层')+(row.hits<base.values.filter(f=>f>=target).length?' · 达标次数下降，慎投':''),'color:#ffda88');}
    if(row.rating)add(card,'潜力 '+fmt(row.rating[0])+' · 培养 '+fmt(row.rating[1]),'color:#b4c9e0');
    add(card,fmt(base.mean)+' → '+fmt(row.mean)+unit+'（'+signed(row.gain)+'） · '+(tower?'每趟预计':'今日预计')+' '+items(row.delta,tower?1:left),'color:'+(row.score>0?'#80e8bc':'#c3cbd9'));
    if(!tower&&left>1)add(card,'平均每趟 '+items(row.delta));
    if(g)add(card,'关键档 '+mark(g)+' · '+(bloc?'可达场次 ':'模拟达标 ')+g.before+'/'+g.n+' → '+g.next+'/'+g.n,'color:#ffd890');
    add(card,(row.need?'还需 '+row.need+' 颗升阶宝石'+(row.lack==null?'':row.lack?'，缺 '+row.lack+' 颗':'，库存足够')+'，升阶后需重练':'只需练级')+(m.w&&m.w!=='box'?' · 当前占用中':''),'color:#a9bbd4');
    if(row.price){
      const q=row.price;
      add(card,'单独培养 · 特大 '+q.big+'、XL '+q.xl+'、神奇糖果 '+q.rare+(q.short?' · 还差 '+Math.ceil(q.short/10000)+' 万经验':' · 预计糖够'));
    }
    if(row.lineups){
      const d=add(card,'','','details');add(d,'查看培养后站位','cursor:pointer','summary');
      row.lineups.forEach((ids,j)=>add(d,'第 '+(job.used+j+1)+' 趟 · '+ids.map(u=>label(by.get(u))).join(' / ')));
    }
  }
  add(body,'已试 '+res.checked+' / '+res.total+' 只候选 · '+(tower?'全名单筛选，按满阶能力、后备上场和提升量交替试算。同种子各跑 '+base.values.length+' 趟，按平均增层排序，单练结果不可相加。':bloc?'按剩余各场的顺序和口味模拟，按方块总数排序。':'按今日属性模拟 12 种战况，先看神奇糖，再看层数。')+'单只榜独立试算，合练另算。默认开打前练完。跨档奖励已计入。','color:#a9bbd4;margin-top:6px');
}
function request(kind,snap,info){
  const day=PCP.ugDate(),p=snap.program8?.day===day?snap.program8:{};
  const d=info?.[kind]?.day===day?info[kind]:null;
  const b=d?.boss?d:p.bloc,ev=kind==='tower'?{left:1,used:0}:PCP.eventDaily(snap,kind);
  const arg=kind==='tower'?PCT.weekKey(snap.lastTick||Date.now()):kind==='candy'?d?.type||p.candy:b?.boss;
  const taste=kind==='bloc'?(b?.taste||(p.bloc?.boss===arg?p.bloc?.taste:null)):null;
  if(kind==='tower'&&!snap.tower?.bestWeek&&!snap.tower?.runFloor&&!(snap.story?.unlocked>47)&&!snap.story?.badges?.includes('Maître Hoenn'))return '对战塔尚未解锁。';
  if(kind==='candy'&&snap.candy?.run)return '挑战进行中，结束后再比较下一趟。';
  if(!ev.left)return ev.used?'今天次数已用完，今日额外收益为 0。':'当前未解锁或没有可用次数。';
  if(!arg||kind==='bloc'&&!['all','atk','def','spa','spd','spe'].includes(taste))return '请打开今天的'+titles[kind]+'同步活动信息。';
  const runNotice=kind==='tower'&&snap.tower?.runFloor?'挑战进行中，仅模拟下一轮从第 1 层重打，不改变本轮。':null;
  return {kind,snap,day,arg,taste,runNotice,held:kind==='candy'?PCP.raidGuard106(snap,day).held:[],left:ev.left,used:ev.used,t:'run',invest:true,goalFirst215:kind==='tower'};
}
// Only completed runs can advance a type's record. Never mix estimates into it.
let lastRun150='';
async function track150(snap){
  const owner=PCP.ugOwner(snap),last=snap?.candy?.last,store=(G.browser||G.chrome)?.storage?.local;
  if(!store||!owner||!last?.day||!Object.hasOwn(PCT.ZH,last.type)||!Number.isSafeInteger(last.floor)||last.floor<1)return;
  const key='pcpFactory150_'+owner+'_'+last.type,stamp=[key,last.day,last.at,last.floor].join('|');
  if(lastRun150===stamp)return;
  lastRun150=stamp;
  try{
    const old=(await store.get(key))[key];
    if((old?.best||0)>=last.floor)return;
    await store.set({[key]:{best:last.floor,day:last.day}});
  }catch(_){lastRun150=''}
}
async function progress150(host,snap,current){
  const owner=PCP.ugOwner(snap),store=(G.browser||G.chrome)?.storage?.local;
  if(!store||!owner)return;
  const keys=Object.keys(PCT.ZH).map(t=>'pcpFactory150_'+owner+'_'+t);
  try{
    const rows=await store.get(keys);
    if(!host.isConnected||!current())return;
    const scores=keys.map(k=>Number(rows[k]?.best)||0);
    const d=add(host,'','margin:4px 0;color:#adebcf','details');
    add(d,'属性轮换 · 实战过 100 层 '+scores.filter(v=>v>=100).length+' / '+scores.length,'cursor:pointer','summary');
    add(d,'从安装后读到的实战记录取各属性最高层，未记录的显示 — 。对手按日变化。');
    const grid=add(d,'','display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px');
    Object.values(PCT.ZH).forEach((t,i)=>add(grid,t+' '+(scores[i]||'—'),scores[i]>=100?'color:#79efb9':'color:#b9c7de'));
  }catch(_){}
}


const HOUR=3600000;
function controller(makeWorker,url,name){
  let box,body,active,origin,key='',running=null,ctx,failed=false,full=true,expires=0,fold,summary,anchor,shownSnap;
  const cache=new Map(),store=(G.browser||G.chrome)?.storage?.local;
  function cancel(){if(running){clearTimeout(running.timer);running.w?.terminate();running=null}}
  function stop(){
    cancel();key='';anchor?.removeAttribute('data-pcp-native-tip');
    // A queued details toggle can fire after removal, even after a new
    // host mounts. It must not open or cancel that host's worker.
    if(fold){fold.ontoggle=null;fold.remove()}
    box?.remove();box=body=origin=ctx=fold=summary=anchor=shownSnap=null;full=true;
  }
  function budgetStamp(s){
    return JSON.stringify([s.items?.['exp-candy-big'],s.items?.['exp-candy-xl'],s.items?.['rare-candy'],s.under?.gems]);
  }
  const event=kind=>kind==='bloc'||kind==='candy';
  // Save-worker snapshots are immutable. Reuse their roster index between
  // draws and compare experience only for the priced training candidates.
  const flags216=new WeakMap();
  function input216(s,kind){
    let protectedIds=flags216.get(s);
    if(!protectedIds){
      protectedIds=s.mons.filter(m=>m.protected).map(m=>m.u);
      flags216.set(s,protectedIds);
    }
    return JSON.stringify([PCP.eventSignature(s,kind),s.travelTo,s.linkSide,s.under?.slots?.map(x=>x?.mons),protectedIds]);
  }
  function stale216(res,job){
    if(!event(job.kind))return '';
    if(res.stock172!==budgetStamp(job.snap))return '库存已变化，旧用糖和宝石方案已隐藏。';
    if(res.priced216?.some(([index,uid,xp])=>{
      const m=job.snap.mons[index];return !m||m.u!==uid||(m.x||0)!==xp;
    }))return '成员已变化，旧经验缺口已隐藏。';
    if(res.input216!==input216(job.snap,job.kind))return '成员已变化或赛事已更新，旧培养榜已隐藏。';
    return '';
  }
  function show(res,job){
    const by=new Map(job.snap.mons.map(x=>[String(x.u),x]));
    const old=res.members||[],changed=old.some(m=>{
      const x=by.get(String(m.u));return !x||x.i!==m.i||x.l!==m.l||x.r!==m.r||x.w!==m.w||!!x.s!==!!m.s;
    });
    const stale=stale216(res,job);
    if(summary&&job.kind===origin){
      const valid=!stale&&!changed&&(!res.uncalibrated184)&&(job.kind!=='candy'||res.stock172===budgetStamp(job.snap));
      const gain=res.rows?.[0]?.gain, joint=res.extra?.joint;
      const improvement=Math.max(0,Number(gain)||0,Number(joint?.mean-res.base?.mean)||0);
      const short=valid&&Number.isFinite(res.base?.mean)?'估 '+fmt(res.base.mean)+(job.kind==='bloc'?' 档':' 层')+(improvement>0?' · 可增 '+fmt(improvement):' · 暂无提升'):'培养详情 · 待核对';
      summary.textContent=short;shownSnap=ctx?.snap; if(anchor)anchor.dataset.pcpNativeTip=short;
    }
    const saved={...job,snap:{...job.snap,mons:old.length?old:job.snap.mons}};
    if(job.kind==='under'){
      body.replaceChildren();
      const label=u=>name(by.get(String(u))?.i);
      const reward=n=>PCP.ugAmount(res.goal,n);
      add(body,'第 '+(1+job.bay)+' 队 · '+PCP_NAMES.biome[job.b]+' · '+job.start+' 层起');
      add(body,job.team.map(label).join('、')+' · 预计通过 '+fmt(res.base)+' 层');
      if(res.goal!=='depth')add(body,'每趟预计'+PCP.ugGoals[res.goal]+' '+reward(res.value));
      for(const x of res.rows){
        add(body,label(x.u)+' · '+x.action+(String(x.u)===String(x.from)?'':'，替下'+label(x.from))+
          ' → '+fmt(x.mean)+' 层（'+signed(x.mean-res.base)+'）','color:#83ebc8;margin-top:7px');
        if(res.goal!=='depth')add(body,'每趟'+PCP.ugGoals[res.goal]+(x.value>res.value?' +'+reward(x.value-res.value):'不变'));
        const c=x.cost;
        if(c)add(body,'现有糖可用 特大 '+c.big+'、XL '+c.xl+'、神奇 '+c.rare+
          (c.short?' · 还差 '+Math.ceil(c.short/10000)+' 万经验':'')+
          (c.missing==null?' · 宝石未核实':c.missing?' · 缺 '+c.missing+' 颗升阶宝石':' · 升阶宝石够用'),'font-size:12px;color:#bdd0ea');
      }
      add(body,res.rows.length?'同一起点各跑 12 趟，按目标收益排序。各方案独立使用库存，不能叠加。':'这轮没找到能提高目标收益或层数的替换。');
    }else if(changed&&job.kind==='tower'){body.replaceChildren();add(body,'阵容已变化，请按当前名单重算。');return;
    }else if(changed&&event(job.kind)){
      body.replaceChildren();add(body,'成员已变化，旧培养榜已隐藏。请按当前阵容重算。');
    }else if(stale){
      body.replaceChildren();add(body,stale+'请按当前阵容重算。');
    }else paint(body,res,saved,name);
    add(body,new Date(res.at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})+(job.kind==='tower'?' 估算 · 同周同阵容及时段复用':' 估算 · 1 小时复用')+(changed&&job.kind!=='candy'?' · 成员已变化，显示上次方案':''),'color:#ffda88');
    if(job.kind==='tower'&&!changed&&res.rows.length>1&&!res.done174&&res.signature===PCT.signature(job.snap))
      button(body,res.path174?'继续合练模拟':'比较合练方案 · 冲 '+(res.next?.f||200)+' 层',false,()=>run(true,false,false,true));
    if(res.resume&&!changed&&res.signature===PCT.signature(job.snap))button(body,'继续比较余下 '+(res.total-res.checked)+' 只',false,()=>run(true,true));
    const again=button(body,'按当前阵容重算',false,()=>run(true,false,true));
    if(event(job.kind)){
      const first=body.querySelector('[data-first216]');
      if(first)first.after(again);
      if(fold)window.dispatchEvent(new Event('pcp-panel140'));
    }
  }
  async function run(manual=false,more=false,refresh=false,route=false){
    if(document.hidden||!box?.isConnected||!ctx)return stop();
    if(fold&&!fold.open)return;
    const s=ctx.snap,owner=PCP.ugOwner(s);
    const job=active==='under'?{...ctx.info,t:'run',invest:true,kind:'under',snap:s,day:PCP.ugDate()}:request(active,s,ctx.info);
    if(active==='tower'&&typeof job!=='string'&&!full){
      const max=PCT.pool(s).filter(x=>x.l===100);
      if(max.length){job.snap={...s,mons:max};job.quick=true}
    }
    const next=JSON.stringify([owner,active,typeof job==='string'?job:[job.day,job.arg,job.taste,
      active==='candy'?['gain172',job.held,s.under?.slots?.map(x=>x?.mons),s.mons.filter(m=>m.protected||m.link89||m.w&&m.w!=='box').map(m=>m.u),s.dexShiny,s.story?.unlocked]:job.used,job.bay,job.start,job.b,job.team,job.goal,job.choices,active==='under'?s.mons.map(m=>m.u):null,
      active==='tower'?['goal215',PCT.signature(job.snap),job.snap.under?.gems,!!job.quick,s.tower?.bestWeek,s.tower?.bestFloor,s.tower?.paid]:null]]);
    if(!manual&&key===next&&Date.now()<expires){
      if(event(active)&&!running&&!failed&&typeof job!=='string'&&cache.has(next)){
        const hit=cache.get(next),changed=stale216(hit,job);
        if(ctx.lastLeft!==job.left||ctx.stale172!==changed){
          ctx.lastLeft=job.left;ctx.stale172=changed;show(hit,job);
        }
      }
      return;
    }
    ctx.lastLeft=job.left;ctx.stale172='';
    // Planner tower uses the outer page scroll, not a second hidden viewport.
    box.style.maxHeight=active==='tower'&&!anchor?'none':'60vh';
    box.style.overflow=active==='tower'&&!anchor?'visible':'auto';
    const priorTop=refresh||more||route||!manual?box.scrollTop:0;
    cancel();key=next;expires=Date.now()+HOUR;box.replaceChildren();box.scrollTop=0;
    const retain=()=>{if(priorTop&&box?.isConnected&&!box.scrollTop)box.scrollTop=priorTop};
    add(box,active==='under'?'地下培养 · 先看能多走几层':active==='tower'?'对战塔 · 下一轮培养推荐':'五阶培养 · 先看能跨哪一档','font-size:14px;font-weight:750');
    if(active==='under'&&job.choices?.length>1){
      const bar=add(box,'','display:flex;gap:5px;margin:6px 0');
      for(const bay of job.choices)button(bar,'队伍 '+(bay+1),job.bay===bay,e=>{
        e.stopPropagation();if(bay!==job.bay)ctx?.switchBay?.(bay);
      });
    }
    if(active!=='under'){
      const holder=add(box,'','margin:6px 0','details');
      holder.open=origin!==active||failed;
      add(holder,'对比其他赛事 · 当前看'+titles[active],'cursor:pointer;line-height:38px;color:inherit','summary');
      const bar=add(holder,'','display:flex;gap:5px;margin:6px 0');
      for(const k of Object.keys(titles))button(bar,titles[k],active===k,()=>{if(k!==active||failed){active=k;run(true)}});
    }
    if(active==='tower'&&typeof job!=='string'){const advanced=add(box,'','','details');add(advanced,'高级选项','cursor:pointer;color:#b4c9e0','summary');button(advanced,job.quick?'仅算 100 级 · 切换全名单':full?'全名单 · 切换满级估算':'暂无满级成员 · 全名单',full,()=>{full=!full;run(true)});}
    body=add(box,'');body.setAttribute('aria-live','polite');
    if(active==='tower'||fold&&event(active)&&active===origin)box.insertBefore(body,box.children[1]||null);
    window.dispatchEvent(new Event('pcp-panel140'));failed=false;
    if(active==='candy'){const initial=body;progress150(box,s,()=>initial===body)}
    if(typeof job==='string'){
      if(summary&&active===origin){summary.textContent='培养详情 · 待核对';anchor?.removeAttribute('data-pcp-native-tip')}
      body.textContent=job;return;
    }
    const work=running={},slot='pcpInvest150_'+active+(job.bay??'')+(job.quick?'_100':'');
    const current=()=>running===work&&box?.isConnected&&!document.hidden&&(!fold||fold.open&&anchor?.isConnected)&&
      owner===PCP.ugOwner(ctx.snap)&&PCP.ugDate()===job.day;
    const liveJob=()=>event(job.kind)?{...job,snap:ctx.snap,left:ctx.lastLeft}:job;
    let hit=cache.get(next);
    if(!refresh&&!hit&&owner&&store){
      try{const saved=(await store.get(slot))?.[slot];if(saved?.key===next)hit=saved.res}catch(_){}
    }
    if(!current()){if(running===work){cancel();key=''}return}
    if(active==='under'&&hit?.rows.some(x=>!s.mons.some(y=>String(y.u)===String(x.u))))hit=null;
    if(!refresh&&hit&&Date.now()>=hit.at&&(job.kind==='tower'||Date.now()-hit.at<HOUR)){
      cache.set(next,hit);expires=active==='tower'?Infinity:hit.at+HOUR;
      if(route)job.route174=hit;
      else if(!more){cancel();ctx.stale172=stale216(hit,liveJob());show(hit,liveJob());retain();return}
      if(hit.signature===PCT.signature(job.snap))job.resume=hit.resume;
    }
    const plans=ctx.plan,r=plans?.[plans?.['last|'+active+'|'+job.arg]?.key]?.res;
    if(r?.kind===active&&r.eventSignature&&r.eventSignature===PCP.eventSignature(s,active)&&
      (active==='candy'?r.type===job.arg:active==='bloc'&&r.taste===job.taste&&r.attempt===job.used+1&&+r.bid===+job.arg))job.team=r.team;
    const status=add(body,active==='tower'?'正在找最值得培养的宝可梦…':'正在比较培养前后的奖励…');
    button(body,'停止模拟',false,()=>finish(null,'已停止'));
    function finish(res,msg='本轮未算完'){
      if(running!==work)return;
      if(!current()){cancel();key='';return}
      cancel();
      if(!box?.isConnected||document.hidden||PCP.ugDate()!==job.day)return stop();
      if(!res&&hit){body.replaceChildren();show(hit,liveJob());add(body,msg+'，已保留上批结果。');return}
      if(!res){failed=true;body.replaceChildren();button(body,msg+' · 重试',false,()=>run(true));return}
      const ids=new Set([...(res.team||[]),...(res.rotation?.roster||[]),...res.rows.flatMap(x=>[x.u,x.from,...(x.lineups||[]).flat()]),
        ...(res.extra?.joint?.team||[]),...(res.extra?.alt?.team||[]),...(job.team||[])].map(String));
      res.members=[];
      job.snap.mons.forEach(({u,i,l,r,w,s},index172)=>{if(ids.has(String(u)))res.members.push({u,i,l,r,w,s:!!s,index172})});
      if(event(job.kind)){
        res.stock172=budgetStamp(job.snap);
        res.input216=input216(job.snap,job.kind);
        const priced=new Set([...res.rows,...(res.extra?.joint?.steps||[])].map(x=>x.u));
        res.priced216=res.members.filter(m=>priced.has(m.u)).map(m=>[m.index172,m.u,job.snap.mons[m.index172].x||0]);
        ctx.stale172=stale216(res,liveJob());
        if(ctx.stale172){failed=true;show(res,liveJob());return}
      }
      if(job.kind==='tower')res.signature=PCT.signature(job.snap);
      res.at=Date.now();expires=active==='tower'?Infinity:res.at+HOUR;
      if(cache.size>=8)cache.delete(cache.keys().next().value);
      cache.set(next,res);
      if(owner&&store)try{store.set({[slot]:{key:next,res}})?.catch(()=>{})}catch(_){}
      show(res,liveJob());retain();
    }
    work.timer=setTimeout(()=>finish(null),29000);
    Promise.resolve().then(makeWorker).then(w=>{
      if(!current()){w.terminate();if(running===work){cancel();key=''}return}
      work.w=w;w.onmessage=e=>{
        if(running!==work)return;
        if(e.data.t==='progress'){status.textContent='正在比较 · 已完成 '+e.data.completed+' 只';return}
        finish(e.data.res);
      };
      w.onerror=()=>finish(null);
      w.postMessage({...job,base:url,deadline:Date.now()+25500});
    }).catch(()=>finish(null));
  }

  function mount(host,kind,snap,info,plan,switchBay,nativeAnchor){
    if(!host||!kind||!snap?.mons?.length||snap.lockOnly||document.hidden)return stop();
    if(origin!==kind||ctx&&PCP.ugOwner(ctx.snap)!==PCP.ugOwner(snap)){stop();origin=active=kind;expires=0}
    ctx={snap,info,plan,switchBay,stale172:ctx?.stale172,lastLeft:ctx?.lastLeft};
    if(anchor!==nativeAnchor&&running){cancel();key='';expires=0}
    if(anchor!==nativeAnchor){anchor?.removeAttribute('data-pcp-native-tip');anchor=nativeAnchor;shownSnap=null}
    if(!box){
      box=document.createElement('section');box.dataset.pcp='training140';
      box.style.cssText='display:block;box-sizing:border-box;flex:0 0 auto;width:100%;max-width:100%;min-width:0;max-height:60vh;overflow:auto;margin:9px 0;padding:10px;border-radius:12px;background:#192d45;color:#eff5ff;white-space:normal;overflow-wrap:anywhere;text-align:left;font:500 13px/1.6 system-ui';
    }
    if(nativeAnchor){
      if(!fold){
        fold=document.createElement('details');fold.dataset.pcp='training-fold';
        summary=add(fold,'先练谁 · 展开计算','cursor:pointer;min-height:40px;line-height:40px;color:var(--text,inherit);font-weight:650','summary');
        fold.append(box);fold.ontoggle=()=>{if(fold.open){run()}else{cancel();key='';expires=0;active=origin}};
      }
      if(fold.parentNode!==host){
        host.append(fold);window.dispatchEvent(new Event('pcp-panel140'));
      }
      // The event feed and saved recommendation can change without a new
      // game snapshot. Compare only the visible event, not the entire plan.
      const day=PCP.ugDate(),feed=info?.[kind],program=snap.program8;
      const live=feed?.day===day?feed:null;
      const arg=kind==='candy'?live?.type||(program?.day===day?program.candy:null):
        live?.boss||(program?.day===day?program.bloc?.boss:null);
      const hit=plan?.[plan?.['last|'+kind+'|'+arg]?.key]?.res;
      const preview=[day,arg,live?.taste,hit?.at,hit?.avg,hit?.cal,hit?.eventSignature].join('|');
      if(preview!==fold.preview216){
        fold.preview216=preview;shownSnap=null;
        summary.textContent='先练谁 · 展开计算';anchor.removeAttribute('data-pcp-native-tip');
      }
      if(!fold.open){
        if(shownSnap!==snap){
          // Cached event prediction, no new simulation. Do not display a changed lineup as current.
          const job=request(kind,snap,info);
          const cached=typeof job!=='string'&&job.arg===arg&&hit;
          const valid=kind==='candy'&&cached?.kind==='candy'&&cached.type===job.arg&&cached.eventSignature===PCP.eventSignature(snap,kind);
          const short=valid&&Number.isFinite(cached.avg)?'推荐阵容估 '+fmt(cached.avg*(cached.cal||1))+' 层':'先练谁 · 展开计算';
          if(summary.textContent!==short)summary.textContent=short;
          if(valid)anchor.dataset.pcpNativeTip=short;else anchor.removeAttribute('data-pcp-native-tip');
          shownSnap=snap;
        }
        return;
      }
    }else if(box.parentNode!==host)host.prepend(box);
    run();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  return {mount,stop};
}
G.PCInvestView={track150,controller,request,items,paint};
})(globalThis);
