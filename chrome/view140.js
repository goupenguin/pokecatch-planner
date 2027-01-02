// Shared native and planner display. No work until one of the three pages is visible.
(function(G){
'use strict';
// A second injection may be rejected by the live game owner. Preserve the
// controllers and their storage subscription until that owner detaches.
if(G.PCInvestView?.listenGoals645)return;
const titles={candy:'糖果工厂',tower:'对战塔',bloc:'方块'};
const labels={'exp-candy-xl':'XL 糖','exp-candy-big':'特大糖','rare-candy':'神奇糖果',bp:'过层 BP',stepBP:'里程碑 BP',eggs:'蛋',tower:'塔头像框',towerElite:'金框',look:'外观',rb:'彩虹方块',got:'当日方块'};
const fmt=n=>String(Math.round(n*100)/100),signed=n=>(n>0?'+':'')+fmt(n);
// Both the planner goal card and the expanded native route render these notes
// as escaped text. Keep the comparison out of the goal, solver and timers.
function salvageNote590(result,reset){
  if(!Array.isArray(result?.route)||!result.route.length||typeof G.PCC?.ugSalvageCompare!=='function')return '';
  const rows=result.route.filter((r,i)=>r&&reset?.departures?.[i]?.today!==false&&
    (Array.isArray(r.geo)||Number.isFinite(r.floor)));
  if(!rows.length)return '';
  try{
    const ev=G.PCC.ugSalvageCompare(null,rows);
    if(!ev||![ev.strategyALegendary,ev.purchasableInt,ev.shardRemainder].every(Number.isFinite))return '';
    const shop=ev.shopAvailable===true?'':ev.shopAvailable===false?'（商店未挂牌）':'（商店挂牌未知）';
    return '策略A 直掉＋升档≈'+fmt(ev.strategyALegendary)+'颗传说 · 策略B 拆多余低阶＋直掉：'+
      (ev.shopAvailable===false?'若挂牌':'')+'可买 '+ev.purchasableInt+' 颗 / 余 '+Math.floor(ev.shardRemainder)+' 碎片'+shop+'· 至尊不可拆';
  }catch{ return '' }
}
const branchNotes590=G.PCP?.ugBranch218;
if(typeof branchNotes590==='function'&&!branchNotes590.salvage590){
  G.PCP.ugBranch218=Object.assign(function(result,names,member,reset=result?.search?.reset){
    const notes=branchNotes590(result,names,member,reset);
    const note=salvageNote590(result,reset);
    return note?[note,...notes]:notes;
  },{salvage590:true});
}

// Shared by the native dialog and planner. The slim snapshot carries only
// posted shiny orders and the daily debit counters, never settlement history.
function tradeLedgerView590(snap,data,now){
  const t=snap?.trade107;
  if(!t||!Array.isArray(t.offers)||typeof G.PCP?.tradeLedger107!=='function')return null;
  try{
    return G.PCP.tradeLedger107({
      client640:snap.client640===true,
      adv:{badges:snap.story?.badges},worldDay:{d:t.day,ns:t.used},worldReset1912:Array.isArray(t.used),
      worldOuts:t.offers.map(o=>({mon:{id:o.id},day:o.day,expires:o.expires,status:o.status,
        sending:o.sending,settled:o.settled,accepted:o.accepted,cancelled:o.cancelled,rejected:o.rejected}))
    },data,now);
  }catch{ return null }
}
// Old snapshots may have a day but no trustworthy debit counters. Zero is
// meaningful only when all three tiers were read from the game.
function quotaKnown(t){
  return !!t?.day&&Array.isArray(t.used)&&[0,1,2].every(i=>Number.isSafeInteger(t.used[i])&&t.used[i]>=0);
}
G.PCTradeView590={ledger:tradeLedgerView590,quotaKnown};
function items(pay,k=1){
  const parts=Object.entries(pay).filter(([,v])=>Math.abs(v*k)>.001).map(([id,v])=>(labels[id]||id)+' '+signed(v*k));
  if(pay.bp&&pay.stepBP&&Math.abs(pay.bp+pay.stepBP)>.01)return '合计 '+signed((pay.bp+pay.stepBP)*k)+' BP（'+parts.slice(0,2).join('、')+'）'+(parts.length>2?'、'+parts.slice(2).join('、'):'');
  return parts.join('、')||'奖励不变';
}
function add(el,txt,css='',tag='div'){
  const v=document.createElement(tag);v.textContent=txt;v.style.cssText=css;el.append(v);return v;
}
function button(el,txt,on,click){
  const b=add(el,(/重算|重试/.test(txt)?'↻ ': /比较|合练/.test(txt)?'⚔ ':'')+txt,'flex:1;min-width:0;border-radius:8px;border:0;padding:7px 2px;color:#fff;font:inherit;cursor:pointer;background:'+(on?'#126959':'#304363'),'button');
  b.type='button';b.setAttribute('aria-pressed',String(on));b.onclick=click;return b;
}
// Preferences live in planner storage. Do not put a target or a simulated
// switch state in the game save. Ignore a late read after a manual edit.
const goals635=new Map(),goalPrefix635='pcpTowerGoal635-',goalApi635=G.browser||G.chrome;
function update635(key,value){
  const previous=goals635.get(key);
  goals635.set(key,value||null);
  if(previous?.week!==value?.week||previous?.floor!==value?.floor)
    G.dispatchEvent?.(new Event('pcp-goal635'));
}
function selected635(snap,week){
  const owner=G.PCP?.ugOwner?.(snap);
  if(!owner)return;
  const key=goalPrefix635+owner;
  if(!goals635.has(key)){
    const pending={};goals635.set(key,pending);
    try{goalApi635?.storage?.local?.get(key)?.then(data=>{
      if(goals635.get(key)===pending)update635(key,data?.[key]);
    },()=>{})}catch(_){}
  }
  const choice=goals635.get(key);
  return choice?.week===week&&PCT.validGoal635(choice.floor)?choice.floor:null;
}
function switchAdvice635(host,snap,kind,grid=false){
  const off=(snap?.autoSwitch??snap?.training?.autoSwitch)===false;
  let node=host.querySelector(':scope > [data-switch635]');
  if(!off||!['tower','candy'].includes(kind)){node?.remove();return}
  if(node)return;
  node=add(host,'','margin:5px 0 8px;border:1px solid #ffac69;border-radius:10px;background:#47241e;padding:8px 10px;color:#ffe8cf;font:600 13px/1.55 system-ui;overflow-wrap:anywhere;text-align:left;grid-column:1/-1');
  node.dataset.switch635=kind;node.setAttribute('role','alert');
  add(node,'⚠ 自动换人没开','color:#ffd084;font-size:15px;font-weight:800');
  add(node,'请到游戏设置开启「自动替换」。下方按开启估算。');
  if(grid)node.style.gridRow='4';else host.prepend(node);
}
function goalControl635(host,snap,week){
  const owner=PCP.ugOwner(snap),record=PCT.record635(snap,week),manual=selected635(snap,week);
  const target=PCT.nextTarget(snap,week),key=goalPrefix635+owner;
  const line=add(host,'','display:grid;grid-template-columns:auto minmax(60px,1fr) auto auto;gap:6px;align-items:center;max-width:460px');
  const less=button(line,'−10',false,()=>apply(target-10));
  const field=add(line,'','display:flex;align-items:center;border:1px solid #8cacc9;border-radius:8px;padding:0 8px;gap:3px;color:#c6d6e9;background:#0e1e34','label');
  const input=add(field,'','flex:1;width:100%;min-width:0;text-align:center;height:40px;box-sizing:border-box;border:0;color:#fff;background:transparent;font:700 17px system-ui','input');
  add(field,'层','','span');
  input.type='number';input.min='1';input.max='1000000';input.step='1';input.inputMode='numeric';input.value=String(target);
  input.dataset.towerGoal635='';input.setAttribute('aria-label','对战塔目标层数');
  const more=button(line,'+10',false,()=>apply(target+10));
  const go=button(line,'设目标',true,()=>apply(input.valueAsNumber));
  less.disabled=target<=10;more.disabled=target>999990;
  for(const b of [less,more,go]){
    b.removeAttribute('aria-pressed');b.style.cssText+=';min-height:40px;padding:6px 10px;font-weight:700';
    if(b.disabled)b.style.opacity='.45';
  }
  less.setAttribute('aria-label','目标减少十层');more.setAttribute('aria-label','目标增加十层');
  go.dataset.applyGoal635='';
  input.onfocus=()=>input.select();
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply(input.valueAsNumber)}};
  const sub=add(host,'','display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;margin:4px 0 1px;color:#bcd2e3;font-size:12px;max-width:460px');
  const info=add(sub,(record.floor?record.label+' '+record.floor+' 层':'暂无纪录')+' · '+(manual?'本周自选':'默认 +10 层'),'flex:1 0 auto');
  if(manual){
    const reset=button(sub,'恢复默认',false,()=>apply(null));
    reset.dataset.resetGoal635='';reset.removeAttribute('aria-pressed');
    reset.style.cssText+=';flex:0 0 auto;padding:7px 9px;color:#ffda88';
  }
  function apply(floor){
    if(!line.isConnected)return;
    if(floor!==null&&!PCT.validGoal635(floor)){
      info.textContent='请输入 1 至 1000000 的整数层数';info.style.color='#ffae75';input.focus();return;
    }
    const value=floor===null?null:{week,floor};
    if(!owner){info.textContent='请先同步训练家资料';return}
    if(floor===manual){input.value=String(target);return}
    update635(key,value);
    const failed=()=>{const tip=host.querySelector('[data-tower-goal635]');if(tip)add(host,'仅本次有效，目标未保存。','color:#ffb481')};
    try{goalApi635?.storage?.local?.set({[key]:value})?.catch(failed)}catch(_){failed()}
  }
}
// The first screen answers the player's goal; diagnostics remain expandable.
function towerRoute303(res){
  const n=res.base.values.length,target=res.next?.f||200;
  if(n&&res.base.values.every(f=>f>=target))return [];
  const single=res.rows.find(x=>x.hits===n),path=res.path174||[];
  return single?[single]:path.length>1?path:res.rows.slice(0,1);
}
// Render the cost comparison produced by the idle tower worker.  The worker
// result is a fixed-seed sample, so the card deliberately shows hit rate and
// sample size and never labels a plan as guaranteed.
function towerCostPlans642(body,res,by){
  const report=res?.costPlans642||res?.costPlans||res?.towerCostPlans;
  const targets=Array.isArray(report?.targets)?report.targets:
    Array.isArray(report)?report:[];
  const box=add(body,'','margin:8px 0 2px;padding:8px;border-radius:9px;background:#10243a;border:1px solid #31506e');
  if(!targets.length){
    const reason=report?.reason||'后台尚未完成 6 / 8 / 10 只完整队伍的固定种子回放';
    add(box,'230 / 240 层最低培养成本','font-weight:800;color:#ffda88');
    add(box,reason+'。当前单只试算不能替代整队结论，暂时不能据此承诺“练完谁就一定到 230 层”。',
      'font-size:12px;color:#ffbd82');
    if(report?.evidence==='fixed-seed-replay')
      add(box,'保持页面静置后会由后台补算。结果出来后这里会直接列出 6、8、10 只方案、名单、成本和样本命中率。',
        'font-size:12px;color:#b9cbe1');
    return;
  }
  const targetLabel=targets.map(t=>Number(t?.target??t?.floor)).filter(Number.isFinite).join(' / ')||'下一目标';
  add(box,targetLabel+' 层培养成本比较（固定种子样本）','font-weight:800;color:#ffda88');
  add(box,'按样本命中率、总成本、平均层数排序。样本不能保证实战必过。','font-size:12px;color:#b9cbe1');
  const costText=(price,costKnown)=>{
    if(costKnown===false)return '成本待同步';
    if(!price||typeof price!=='object')return '成本待同步';
    if(price.costKnown===false)return '成本待同步';
    try{const t=G.PCC?.candyText?.(price);if(t)return t}catch{}
    const p=[];
    for(const [k,label] of [['big','特大糖'],['xl','XL 糖'],['m','大糖'],['s','小糖'],['rare','神奇糖果'],['short','经验缺口'],['missing','缺少宝石']]){
      const v=Number(price[k]);if(Number.isFinite(v)&&v>0)p.push(label+' '+fmt(v));
    }
    return p.join('、')||'成本待同步';
  };
  const memberText=(row)=>{
    const list=Array.isArray(row.members)?row.members:(Array.isArray(row.ids)?row.ids:[]);
    const names=list.map(x=>{
      const id=typeof x==='object'?(x.id??x.u??x.key):x;
      const m=by?.get?.(String(id));
      return m?(m.s?'✨':'')+name(m.i):String(id??'未知');
    }).filter(Boolean);
    return names.length?names.join('、'):'名单待同步';
  };
  for(const [targetIndex,target] of targets.entries()){
    const floor=Number(target?.target??target?.floor);
    const title=Number.isFinite(floor)?floor+' 层目标':'目标层待同步';
    const d=add(box,'','margin-top:6px','details');
    d.open=targetIndex===0;
    add(d,title,'cursor:pointer;color:#9ed8ff;font-weight:750','summary');
    const solutions=target?.solutions||target?.plans||target;
    for(const size of [6,8,10]){
      const row=solutions?.[size]??solutions?.[String(size)];
      if(!row){add(d,size+' 只：暂无结果','font-size:12px;color:#b9cbe1');continue;}
      if(row.status==='unavailable'||row.available===false){add(d,size+' 只：'+(row.reason||'当前样本不可行'),'font-size:12px;color:#ffbd82');continue;}
      const hit=Number(row.hitRate),samples=Number(row.sampleCount??row.samples??target.sampleCount);
      const mean=Number(row.meanFloor??row.mean??row.meanLayer);
      const hitText=Number.isFinite(hit)?(hit*100).toFixed(1)+'%':'待同步';
      const sampleText=Number.isFinite(samples)?' · '+samples+' 趟样本':'';
      const meanText=Number.isFinite(mean)?' · 平均 '+fmt(mean)+' 层':'';
      const price=row.price||row.cost||row.trainingCost;
      add(d,'结论：练这 '+size+' 只（'+memberText(row)+'） · 命中 '+hitText+sampleText+meanText+' · '+costText(price,row.costKnown),
        'font-size:12px;color:'+(row.guaranteed===true?'#ffbd82':'#d2e1f3'));
    }
  }
}
function towerGoal215(body,res,job,by,label,portrait){
  const n=res.base.values.length,target=res.next?.f||200,h=res.base.values.filter(f=>f>=target).length;
  add(body,'冲击 '+target+' 层','font-size:19px;font-weight:800;color:#ffda88');
  const shortfall=target-res.base.mean;
  add(body,'重打平均 '+fmt(res.base.mean)+' 层 · '+h+'/'+n+' 趟达标'+(shortfall>0?' · 平均差 '+fmt(shortfall)+' 层':''),'color:#c6d6e9;margin-bottom:4px');
  if(res.uncalibrated184){add(body,'本周已过 '+res.record+' 层，高于本批重打最高 '+Math.max(...res.base.values)+' 层。请重算。','color:#ffcd75');return;}
  towerCostPlans642(body,res,by);
  if(h===n){
    add(body,((job.snap.autoSwitch??job.snap.training?.autoSwitch)===false?'先开自动换人，':'')+'模拟每趟都能过，先用现有阵容打，不用花糖。','font-weight:700;color:#82e4c4');
    return;
  }
  const chosen=towerRoute303(res);
  const result=chosen.at(-1);
  if(!result){
    add(body,res.checked<res.total?'这批还没找到能提高达标率或平均层数的单练方案。先留糖，可继续深搜。':'单练没找到提升，先留糖。','color:#ffda88');
    return;
  }
  const complete=result.hits===n;
  const gap=Math.max(0,target-result.mean);
  const headText=complete
    ?'按顺序练 '+chosen.length+' 只，模拟 '+n+'/'+n+' 趟过 '+target+' 层'
    :'练这 '+chosen.length+' 只后预计 '+fmt(result.mean)+' 层'+(gap>0?'，平均还差 '+fmt(gap)+' 层':'，仍有未达标的趟数');
  add(body,headText,'font-weight:800;color:'+(complete?'#82e4c4':'#ffda88'));
  if(!result.hits)add(body,'模拟还没有一趟通过，先别为这个目标花糖。','color:#ffbd82');
  for(const [i,row] of chosen.entries()){
    const m=by.get(row.u);if(!m)continue;
    const card=add(body,'','margin-top:6px;padding:8px;border-radius:8px;background:#0e1e34');
    add(card,(i+1)+'　'+(m.s?'异色':'普通')+label(m)+' · '+(m.r||0)+'阶 '+m.l+'级 → 五阶 100级','font-weight:800;color:#fff');
    portrait?.(card.lastElementChild,m);
    const stepGain=i===0?row.mean-res.base.mean:(row.mean-chosen[i-1].mean);
    add(card,'练后 '+fmt(row.mean)+' 层（'+signed(stepGain)+'）· '+row.hits+'/'+n+' 趟过 '+target+' 层'+
      (stepGain<0?' · 过关次数增加，平均层数下降':''),stepGain<0?'color:#ffcf83':'color:#82e4c4');
    const cost=res.rows.find(x=>x.u===row.u);
    if(cost){
      const gemTxt=cost.need?'宝石 '+cost.need+' 颗'+(cost.lack==null?'':cost.lack?'（缺 '+cost.lack+'）':'（够用）'):'只需练级';
      add(card,gemTxt+(m.w&&m.w!=='box'?' · 占用中':''),'font-size:12px;color:#b4c9e0');
    }
  }
  const team=chosen.map(x=>by.get(x.u)).filter(Boolean);
  if(team.length===chosen.length&&G.PCC?.trainingPrice172){
    const p=G.PCC.trainingPrice172(team,job.snap,job.reserve635||0);
    if(p){
      const costs=G.PCC.candyText(p);
      const xp=p.short>=1e8?Math.ceil(p.short/1e6)/100+' 亿':Math.ceil(p.short/10000)+' 万';
      add(body,'按黄线合计 · '+(costs||'没有可用糖')+(p.short?' · 还需练 '+xp+'经验':' · 糖够用')+
        (p.missing==null?' · 宝石库存待核':p.missing?' · 共缺 '+p.missing+' 颗宝石':'')+(job.reserve635?' · 已留 '+job.reserve635+' 颗神奇糖':''),'margin-top:5px;color:#c6d6e9');
      p.split726?.forEach((step,i)=>{if(step)add(body,label(team[i])+' · '+step,'color:#ffda88')});
    }else add(body,'当前等级上限或库存未核实，暂不估算用糖。','color:#ffcf83');
  }
}
function splitCandidates558(res,by){
  const tower=res.kind==='tower';
  const target=res.next?.f||200;
  const baseHits=tower&&Array.isArray(res.base?.values)?res.base.values.filter(f=>f>=target).length:0;
  const strict=[],tradeoff=[];
  for(const x of res.rows||[]){
    if(!by.has(x.u)||!Number.isFinite(x.mean))continue;
    const rewardUp=Number(x.score)>0.001;
    const floorUp=Number(x.gain)>1e-6;
    const hitDrop=tower&&Number.isInteger(x.hits)&&x.hits<baseHits;
    if(tower){
      if((rewardUp||floorUp||x.hits>baseHits)&&!hitDrop&&x.gain>=0)strict.push(x);
      else if(floorUp||rewardUp||x.hits>baseHits)tradeoff.push({...x,why558:hitDrop?'平均增层但达标趟数下降':x.gain<0?'平均层数下降':'增幅未跨下一奖励档'});
    }else{
      if(rewardUp&&x.gain>=-1e-6)strict.push(x);
      else if(floorUp||rewardUp)tradeoff.push({...x,why558:rewardUp?'单项奖励提高但平均层数略降':'层数提高但未跨奖励档'});
    }
  }
  strict.sort((a,b)=>(tower?b.hits-a.hits:0)||(Number(b.score)||0)-(Number(a.score)||0)||(Number(b.hits)||0)-(Number(a.hits)||0)||(Number(b.gain)||0)-(Number(a.gain)||0)||(Number(a.need)||0)-(Number(b.need)||0));
  const top10=strict.slice(0,10);
  const extra=strict.slice(10).map(x=>({...x,why558:'排名前十以外的可提升候选'})).concat(tradeoff);
  return {top10,strictCount:strict.length,tradeoffs:extra,baseHits};
}
function shortlist304(body,res,job,name,portrait,by){
  const unit=res.kind==='bloc'?'档':'层',tower=res.kind==='tower';
  const {top10:good,strictCount,tradeoffs}=splitCandidates558(res,by);
  const chosenU=tower?new Set(towerRoute303(res).map(x=>x.u)):new Set();
  // On tower, skip candidates already featured in the top goal route & hide tiny <0.5 floor noise into fold
  const visible=tower?good.filter(x=>!chosenU.has(x.u)&&x.gain>=0.5):good;
  const folded=tower?good.filter(x=>!chosenU.has(x.u)&&x.gain<0.5):[];
  const drawMini=(host,x,note='')=>{
    const m=by.get(x.u);
    const card=add(host,'','border-bottom:1px solid #ffffff24;padding:6px 0;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 6px;align-items:center');
    const head=add(card,(m.s?'✨':'')+name(m.i)+' · '+(m.r||0)+'阶 '+m.l+'级','font-weight:700');
    portrait?.(head,m);
    add(card,fmt(x.mean)+unit+' ('+signed(x.gain)+')','color:'+(note?'#ffda88':'#8cebd0')+';font-weight:700');
    const tags=[note,tower?x.hits+'/'+res.base.values.length+' 趟达标':'',x.need?'宝石 ×'+x.need+(x.lack==null?'（库存待核）':x.lack>0?'（缺'+x.lack+'）':'（够）'):'只需练级',m.w&&m.w!=='box'?'占用中':''].filter(Boolean);
    if(tags.length)add(card,tags.join(' · '),'grid-column:1/-1;font-size:12px;color:#c5d6ed');
  };
  if(tower){
    if(visible.length){
      add(body,'其他单练备选','margin-top:8px;font-weight:750;color:#8cebd0');
      let wrap=body;
      for(const [index,x] of visible.entries()){
        if(index===3){wrap=add(body,'','margin-top:4px','details');add(wrap,'另 '+(visible.length-3)+' 只备选','cursor:pointer;color:#a9d9ff','summary')}
        drawMini(wrap,x);
      }
    }
    if(folded.length||tradeoffs.length){
      const tf=add(body,'','margin-top:5px','details');
      tf.dataset.tradeoff558='short';
      add(tf,'微幅提升或有取舍（'+(folded.length+tradeoffs.length)+' 只）','cursor:pointer;color:#b4c9e0','summary');
      for(const x of folded.slice(0,8))drawMini(tf,x,'微幅提升');
      for(const x of tradeoffs.slice(0,8))drawMini(tf,x,x.why558||'有取舍');
    }
    return;
  }
  const count=good.length;
  add(body,'单练能提高 '+strictCount+' 只'+(strictCount>10?'（列前 10）':''),'font-weight:750;color:#8cebd0');
  if(!count&&!tradeoffs.length){add(body,'五阶 100 级试算暂无提升');return}
  let wrap=body;
  for(const [index,x] of good.entries()){
    if(index===3){wrap=add(body,'','margin-top:5px','details');add(wrap,'另 '+(count-3)+' 只可提升','cursor:pointer;color:#a9d9ff','summary')}
    drawMini(wrap,x);
  }
  if(tradeoffs.length){
    const tf=add(body,'','margin-top:5px','details');
    tf.dataset.tradeoff558='short';
    add(tf,'有取舍方案（'+tradeoffs.length+' 只）','cursor:pointer;color:#ffda88','summary');
    for(const x of tradeoffs.slice(0,10))drawMini(tf,x,x.why558||'有取舍');
  }
}
function paint(body,res,job,name,portrait){
  const {base,rows,kind,next}=res,{left,snap}=job,tower=kind==='tower',bloc=kind==='bloc';
  const by=new Map(snap.mons.map(m=>[m.u,m])),label=m=>(m?.s?'✨':'')+name(m?.i);
  const unit=bloc?' 档':' 层',times=tower?'本周新纪录才计奖 · 已过 '+res.record+' 层 · 已结至 '+res.paid+' 层':'今天剩 '+left+' 次';
  const mark=g=>(g.label||(g.f-1)+' → '+g.f+unit)+' · '+items(g.extra);
  body.replaceChildren();
  if(tower&&res.uncalibrated184){towerGoal215(body,res,job,by,label,portrait);return}
  if(tower)towerGoal215(body,res,job,by,label,portrait);
  shortlist304(body,res,job,name,portrait,by);
  if(kind==='candy'&&res.steps164){
    const d=add(body,'','margin:5px 0','details');
    add(d,'对比 '+res.steps164.map(x=>x.f).join(' / ')+' 层奖励','cursor:pointer;color:#91e8cf','summary');
    add(d,'每趟比打到 '+Math.floor(base.mean)+' 层多拿，按同一起点比较，不累加。');
    for(const x of res.steps164)add(d,x.f+' 层 · '+items(x.gain)+' · 当前达标 '+x.hits+'/'+base.values.length,'margin-top:3px');
  }
  const detail304=add(body,'','margin-top:8px','details');
  add(detail304,tower?'查看全部单练排名、收益及阵容':'奖励、用糖与阵容','cursor:pointer;color:#b4c9e0','summary');
  body=detail304;
  add(body,(bloc?name(job.arg)+' · '+res.flavor+' · ':tower?'':PCT.ZH[job.arg]+' · ')+times);
  add(body,'现有阵容预计 '+fmt(base.mean)+unit+' / 趟 · '+items(base.pay),'color:#c6d6e9');
  if(kind==='candy'&&res.team?.length)add(body,'不花糖基准 · '+res.team.map(u=>label(by.get(u))).join(' → '));
  if(next)add(body,(tower?'目标层 ':'下一档 ')+mark(next)+' · 现状 '+next.before+'/'+next.n+' 达标','color:#ffda88');
  if(tower){
    const wk477=typeof PCT!=='undefined'&&PCT.week477&&job?.arg?PCT.week477(job.arg,job.snap?.tower,Math.floor(res.base.mean),next?.f||200):null;
    if(wk477?.themeText&&wk477.themeText!=='下周主题未知')add(body,wk477.themeText,'font-size:12px;color:#9ed4ff');
    const t=res.rotation,n=base.values.length,target=next?.f||200,h=base.values.filter(x=>x>=target).length;
    const gap=x=>x>=target?'均值达标':'均值还差 '+fmt(target-x)+' 层';
    add(body,'冲击 '+target+' 层 · 自动换人开启重打 · 现状 '+h+'/'+n+' 趟通过 · '+gap(base.mean),'color:#ffda88;font-weight:bold');
    add(body,'已比较 '+res.checked+'/'+res.total+' 只候选 · 同条件各打 '+n+' 趟，优先看过目标层的次数。');
    if(res.path174){
      add(body,'合练路线 · 每步重算全队，达标次数相同就看平均层数','color:#81dbff');
      res.path174.forEach((x,i)=>add(body,(i+1)+' '+label(by.get(x.u))+' → '+fmt(x.mean)+' 层（本步 '+signed(x.gain)+'） · '+x.hits+'/'+n+' 趟通过 · '+gap(x.mean)));
      if(res.done174)add(body,'本组已算完，模拟达标不保证实战通过。');
    }
    add(body,(job.quick?'满级名单 ':'全名单 ')+t.roster.length+' 只 · 首层达标 '+t.eligible+' 只 · 首趟上场 '+t.entered.length+' 只','color:#81dbff');
    const d=add(body,'','','details');
    add(d,'查看首趟实际轮换（模拟）','cursor:pointer','summary');
    d.ontoggle=()=>{if(d.open&&d.childElementCount===1)for(const [u,f] of t.entered)add(d,'第 '+f+' 层上场 · '+label(by.get(u)));};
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
        price?.split726?.forEach((step,i)=>{if(step)add(d,label(by.get(option.steps[i].u))+' · '+step,'color:#ffda88')});
        if(price)add(d,'按上次库存依次喂 · 特大 '+price.big+'、XL '+price.xl+'、M '+(price.m||0)+'、S '+(price.s||0)+'、神奇糖果 '+price.rare+'。'+(price.short?'还要练约 '+Math.ceil(price.short/10000)+' 万经验。':'预计糖够。')+'不提前计入挑战奖励。');

      }
    }
    if(joint&&joint.score<=(rows[0]?.score||0))add(body,'单练榜首就能拿到相同或更多的期望奖励，优先省资源。','color:#ffda88');
    if(!joint)add(body,'本轮没有找到能提高收益或层数的双人组合。');
    add(body,'按本次属性和对手试算。换异色和超级进化按原等级、阶位与口味估算，需另行取得对应形态。','color:#afc6de');
  }
  if(!rows.length){
    add(body,tower&&res.total?'这批单练没有提高平均层数，先留资源。':kind==='candy'?'已试 '+res.checked+' 只 · 单只练到五阶 100 级未找到有效提升。'+(res.extra?.joint?'可比较上方合练方案。':'先留糖。'):'可用成员均已五阶满级。');return
  }
  const split558=splitCandidates558(res,by);
  const topRows558=split558.top10;
  const restRows558=rows.filter(r=>by.has(r.u)&&!topRows558.some(t=>t.u===r.u));
  if(!topRows558.length)add(body,'这批候选单练一只都没有增加无损预期奖励，可按需展开下方有取舍或持平方案对照。','color:#ffda88');
  const drawDetailCard=(host,row,rankIdx,tag558='')=>{
    const m=by.get(row.u),g=row.gate;
    if(!m)return;
    const card=add(host,'','margin-top:7px;border-radius:9px;background:#0e1e34;padding:7px 9px');
    add(card,rankIdx+'　'+label(m)+' · '+(m.r||0)+' 阶 '+m.l+' 级 → 五阶 100 级'+(tag558?' · '+tag558:''),'color:#fff;font-weight:700');
    portrait?.(card.lastElementChild,m);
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
  };
  let i=0;
  for(const row of topRows558)drawDetailCard(body,row,++i);
  if(restRows558.length){
    const more558=add(body,'','margin-top:8px','details');
    more558.dataset.tradeoff558='detail';
    add(more558,'主动对照：有取舍、未跨档或前十外方案（'+restRows558.length+' 只）','cursor:pointer;color:#ffda88','summary');
    let j=0;
    for(const row of restRows558){
      const tf=split558.tradeoffs.find(t=>t.u===row.u);
      drawDetailCard(more558,row,++j,tf?.why558||(row.gain<0?'平均层数退步':'无额外奖励'));
    }
  }
  add(body,'已试 '+res.checked+' / '+res.total+' 只候选 · 同种子 '+base.values.length+' 趟单练比较','color:#a9bbd4;margin-top:6px');
}
function request(kind,snap,info,allowReceipt=false){
  const day=PCP.ugDate(),p=snap.program8?.day===day?snap.program8:{};
  const d=info?.[kind]?.day===day?info[kind]:null;
  const b=d?.boss?d:p.bloc,ev=kind==='tower'?{left:1,used:0}:PCP.eventDaily(snap,kind);
  const arg=kind==='tower'?PCT.weekKey():kind==='candy'?d?.type||p.candy:b?.boss;
  const taste=kind==='bloc'?(b?.taste||(p.bloc?.boss===arg?p.bloc?.taste:null)):null;
  if(kind==='tower'&&!snap.tower?.bestWeek&&!snap.tower?.runFloor&&!(snap.story?.unlocked>47)&&!snap.story?.badges?.includes('Maître Hoenn'))return '对战塔尚未解锁。';
  if(kind==='candy'&&snap.candy?.run)return '挑战进行中，结束后再比较下一趟。';
  if(!ev.left){
    if(allowReceipt&&ev.used>0&&['candy','bloc'].includes(kind)&&PCP.ugOwner(snap)){
      const last=snap[kind]?.last,same=last?.day===day;
      return {kind,snap,day,left:0,used:ev.used,receiptOnly:true,
        arg:arg||(same?(kind==='bloc'?last.boss:last.type):null),
        taste:taste||(same&&kind==='bloc'?last.taste:null)};
    }
    return ev.used?'今天次数已用完，今日额外收益为 0。':'当前未解锁或没有可用次数。';
  }
  if(!arg||kind==='bloc'&&!['all','atk','def','spa','spd','spe'].includes(taste))return '请打开今天的'+titles[kind]+'同步活动信息。';
  return {kind,snap,day,arg,taste,held:kind==='candy'?PCP.raidGuard106(snap,day).held:[],left:ev.left,used:ev.used,t:'run',invest:true,goalFirst215:kind==='tower',
    ...(d&&!p[kind]&&kind!=='tower'?{observed689:JSON.stringify([day,arg,taste])}:{}),
    ...(kind==='tower'?{target635:PCT.nextTarget(snap,arg)}:{})};
}
// Only completed runs can advance a type's record. Never mix estimates into it.
let lastRun150='';
async function track150(snap){
  const owner=PCP.ugOwner(snap),last=snap?.candy?.last,store=(globalThis.browser||globalThis.chrome)?.storage?.local;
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
async function progress150(host,snap){
  const owner=PCP.ugOwner(snap),store=(globalThis.browser||globalThis.chrome)?.storage?.local;
  if(!store||!owner)return;
  const keys=Object.keys(PCT.ZH).map(t=>'pcpFactory150_'+owner+'_'+t);
  try{
    const rows=await store.get(keys);
    if(!host.isConnected)return;
    const scores=keys.map(k=>Number(rows[k]?.best)||0);
    const d=add(host,'','margin:4px 0;color:#adebcf','details');
    add(d,'属性轮换 · 实战过 100 层 '+scores.filter(v=>v>=100).length+' / '+scores.length,'cursor:pointer','summary');
    add(d,'从安装后读到的实战记录取各属性最高层，未记录的显示 — 。对手按日变化。');
    const grid=add(d,'','display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px');
    Object.values(PCT.ZH).forEach((t,i)=>add(grid,t+' '+(scores[i]||'—'),scores[i]>=100?'color:#79efb9':'color:#b9c7de'));
  }catch(_){}
}


function pendingTypes735(s){
  let pending=null;
  for(const m of s.god736?.faces||[])if(m.pickType735)(pending??=[]).push(m.u);
  return pending;
}
function sampleKey635(s,job){
  const owner=PCP.ugOwner(s);
  // Choosing Normal changes eligibility without changing combat stats or ID.
  // Use the indexed forms so a training refresh need not scan the box again.
  const pending=pendingTypes735(s);
  return JSON.stringify(['v418',owner,'tower',pending,[job.day,job.arg,job.taste,job.used,job.bay,job.start,job.b,job.team,job.goal,job.choices,null,
    ['goal640',PCT.signature(job.snap),job.snap.under?.gems,!!job.quick,s.tower?.bestWeek,s.tower?.bestFloor,s.tower?.paid]]]);
}
const towerKey577=(s,job)=>sampleKey635(s,job)+'|'+job.target635;
const HOUR=3600000;
function controller(makeWorker,url,name,portrait){
  let box,body,active,origin,key='',running=null,ctx,failed=false,full=true,expires=0,fold,summary,anchor,shownSnap;
  let bar635,barKey635='',lastSamples635,costKey635='';
  const cache=new Map(),store=(globalThis.browser||globalThis.chrome)?.storage?.local;
  const graduate=G.PCGraduateView?.controller(makeWorker,url,name,portrait);
  function cancel(){if(running){clearTimeout(running.timer);running.wake?.();running.w?.terminate();running=null}}
  function stop(){graduate?.stop();cancel();key='';anchor?.removeAttribute('data-pcp-native-tip');fold?.remove();box?.remove();bar635?.remove();bar635=lastSamples635=null;barKey635=costKey635='';box=body=origin=ctx=fold=summary=anchor=shownSnap=null;full=true}
  function toolbar635(s,job){
    if(!['tower','candy'].includes(active)||typeof job==='string'&&active==='tower'){
      bar635?.remove();barKey635='';return;
    }
    const tower=active==='tower',week=tower&&job.arg;
    const stamp=JSON.stringify([PCP.ugOwner(s),active,week,tower&&PCT.record635(s,week),tower&&job.target635,
      tower&&selected635(s,week),(s.autoSwitch??s.training?.autoSwitch)!==false]);
    if(!bar635){
      bar635=document.createElement('div');bar635.dataset.pcp='goals635';
      bar635.style.cssText='width:100%;min-width:0;box-sizing:border-box;padding:5px 8px 0;text-align:left;color:#eff5ff;font:500 14px/1.5 system-ui';
    }
    if(bar635.nextElementSibling!==box)box.before(bar635);
    if(barKey635===stamp)return;
    barKey635=stamp;bar635.replaceChildren();
    // The native preview has its own warning outside the collapsed guide.
    if(!anchor||active!==origin)switchAdvice635(bar635,s,active);
    if(tower)goalControl635(bar635,s,week);
    bar635.hidden=!bar635.childElementCount;
  }
  G.addEventListener?.('pcp-goal635',()=>{
    if(active==='tower'&&ctx&&box?.isConnected&&(!fold||fold.open))run(true);
  });
  function budgetStamp(s){
    return JSON.stringify([s.items?.['exp-candy-big'],s.items?.['exp-candy-xl'],s.items?.['rare-candy'],s.under?.gems]);
  }
  function show(res,job){
    // An exact hit for an older floor must not discard later group trials.
    if(job.kind==='tower'&&res.samples635&&
      (lastSamples635?.key!==job.sampleKey635||res.at>lastSamples635.res.at))
      lastSamples635={key:job.sampleKey635,res};
    const by=new Map(job.snap.mons.map(x=>[String(x.u),x]));
    const old=res.members||[],changed=old.some(m=>{
      const x=by.get(String(m.u));return !x||x.i!==m.i||x.l!==m.l||x.r!==m.r||
        (x.w!==m.w&&(job.kind!=='tower'||PCT.place739(x.w)!==PCT.place739(m.w)))||
        !!x.s!==!!m.s||m.t304!==undefined&&m.t304!==JSON.stringify(x.taste||null);
    });
    if(!changed&&job.kind==='tower'&&res.kind==='tower')towerGoals642(job,res,by);
    if(summary&&job.kind===origin){
      const valid=!changed&&(!res.uncalibrated184)&&(job.kind!=='candy'||res.stock172===budgetStamp(job.snap));
      const gain=res.rows?.[0]?.gain, joint=res.extra?.joint;
      const improvement=Math.max(0,Number(gain)||0,Number(joint?.mean-res.base?.mean)||0);
      const tower=job.kind==='tower',route=tower?towerRoute303(res):null;
      const top=tower?(route.at(-1)?.hits?route[0]:null):res.rows?.find(x=>x.gain>0),mon=by.get(String(top?.u));
      const cost=tower?res.rows.find(x=>x.u===top?.u):top;
      const lead=valid&&mon&&(tower||top.gain>0)&&Number.isFinite(top.mean)&&Number.isFinite(res.base?.mean);
      const unit=job.kind==='bloc'?' 档':' 层';
      const short=tower&&valid&&!top?'冲 '+(res.next?.f||200)+' 层 · '+(res.base.values.every(f=>f>=(res.next?.f||200))?'先打，暂时不用练':'暂未找到有效提升'):lead?'先练 '+(mon.s?'✨':'')+name(mon.i)+' 到五阶 100 级 · 预计 '+fmt(res.base.mean)+' → '+fmt(top.mean)+unit+(cost?.lack>0?' · 缺 '+cost.lack+' 颗宝石':'')+(mon.w&&mon.w!=='box'?' · 占用中':''):valid&&Number.isFinite(res.base?.mean)?'估 '+fmt(res.base.mean)+(job.kind==='bloc'?' 档':' 层')+(improvement>0?' · 可增 '+fmt(improvement):' · 暂无提升'):'阵容或战绩有变化 · 展开重算';
      summary.textContent=short+(lead?' · 现'+(mon.r||0)+'阶'+mon.l+'级':'')+(valid&&res.rows?.some(x=>x.gain>0)?' · '+res.rows.filter(x=>x.gain>0).length+' 只可提升':'');shownSnap=ctx?.snap;
      if(lead&&Number.isSafeInteger(+mon.i)&&+mon.i>0){
        const img=document.createElement('img');img.width=img.height=32;img.alt='';
        img.src='https://pokecatch-online.app/assets/pokemon/'+(mon.s?'shiny/':'')+Number(mon.i)+'.png';
        img.style.verticalAlign='middle';summary.prepend(img);
      }
      if(anchor)anchor.removeAttribute('data-pcp-native-tip');
    }
    if(fold&&!fold.open&&job.kind===origin){
      body.replaceChildren();return;
    }
    const saved=job;
    if(job.kind==='under'){
      body.replaceChildren();
      const label=u=>name(by.get(String(u))?.i);
      const reward=n=>PCP.ugAmount(res.goal,n);
      add(body,'第 '+(1+job.bay)+' 队 · '+(PCP_NAMES.biome[job.b]||'主题待确认')+' · '+job.start+' 层起');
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
    }else if(changed&&(job.kind==='tower'||job.kind==='bloc')){body.replaceChildren();add(body,'阵容已变化，请按当前名单重算。');return;
    }else if(changed&&job.kind==='candy'){
      body.replaceChildren();add(body,'成员已变化，旧培养榜已隐藏。请按当前阵容重算。');
    }else if(job.kind==='candy'&&res.stock172!==budgetStamp(job.snap)){
      body.replaceChildren();add(body,'库存已变化，旧用糖和宝石方案已隐藏。请按当前阵容重算。');
    }else paint(body,res,saved,name,portrait);
    const target577=res.next?.f||200;
    const towerDone577=job.kind==='tower'&&(res.base?.values?.every(f=>f>=target577)||towerRoute303(res).at(-1)?.hits===res.base?.values?.length);
    const actBar=add(body,'','display:flex;gap:6px;flex-wrap:wrap;margin-top:8px');
    if(job.kind==='tower'&&!changed&&!towerDone577&&res.rows.length>1&&!res.done174&&res.signature===PCT.signature(job.snap))
      button(actBar,res.path174?'继续合练冲 '+target577+' 层':'算合练冲 '+target577+' 层',true,()=>run(true,false,false,true));
    if(res.resume&&!changed&&res.signature===PCT.signature(job.snap)&&(!towerDone577||job.kind!=='tower'))
      button(actBar,'继续深搜（余 '+(res.total-res.checked)+' 只）',false,()=>run(true,true));
    if(!actBar.childElementCount)actBar.remove();
    const tools=add(body,'','margin-top:6px','details');
    add(tools,'刷新与估算时间 · '+new Date(res.at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}),'cursor:pointer;font-size:12px;color:#9db4cf','summary');
    add(tools,(job.kind==='tower'?'同周同阵容自动复用 · 后台空闲自动更新':'1 小时内复用')+(changed&&job.kind!=='candy'?' · 成员已变化':''),'font-size:12px;color:#b4c9e0;margin:4px 0');
    button(tools,'按当前阵容重算',false,()=>run(true,false,true));
  }
  async function run(manual=false,more=false,refresh=false,route=false){
    if(document.hidden||!box?.isConnected||!ctx)return stop();
    if(fold&&!fold.open&&active!==origin)return;
    const s=ctx.snap,owner=PCP.ugOwner(s);
    const job=active==='under'?{...ctx.info,t:'run',invest:true,kind:'under',snap:s,day:PCP.ugDate()}:request(active,s,ctx.info,!!graduate);
    toolbar635(s,job);
    if(graduate&&['candy','bloc'].includes(active)&&typeof job!=='string'){
      cancel();key='';expires=Infinity;
      if(fold&&!fold.open){
        graduate.stop();
        const label=job.receiptOnly?'今日次数已用完 · 查看上阵对照':'今日培养 · 展开对比奖励';
        if(summary.textContent!==label)summary.textContent=label;
        return;
      }
      return graduate.mount(box,job,summary,ctx.plan,!manual);
    }
    graduate?.stop();
    if(active==='tower'&&typeof job!=='string'&&!full){
      const max=PCT.quick736(s);
      if(max){job.snap=max;job.quick=true}
    }
    if(active==='tower'&&typeof job!=='string')job.reserve635=ctx.reserve635;
    const next=active==='tower'&&typeof job!=='string'?towerKey577(s,job):JSON.stringify(['v304',owner,active,!!s.client640,active==='bloc'||active==='candy'?[s.mons.map(m=>[m.u,m.i,m.r,m.l,m.s,m.w,m.taste,m.b]),s.under?.gems,s.dexShiny,s.eventTeams?.[active],job.used]:null,typeof job==='string'?job:[job.day,job.arg,job.taste,
      active==='candy'?['gain311',job.held,s.under?.slots?.map(x=>x?.mons),s.mons.filter(m=>m.protected||m.link89||m.w&&m.w!=='box').map(m=>m.u),s.dexShiny,s.story?.unlocked]:job.used,job.bay,job.start,job.b,job.team,job.goal,job.choices,active==='under'?[
        // Underground advice consumes the complete combat identity.  UID-only
        // keys reused a result after level, rank, taste, moves or loan bonus
        // changed. Include verified friend cards and occupied slots as well.
        s.mons.map(m=>[m.u,m.i,m.l,m.r,!!m.s,m.taste||null,m.b||null,m.god736??null,m.sb??null,m.statMult??null,!!m.borrowed,!!m.lent,m.w||null,m.link89??null]),
        (s.ugFriends||[]).map(m=>[m.u,m.i,m.l,m.r,!!m.s,m.taste||null,m.b||null,m.god736??null,m.sb??null,m.statMult??null,m.group??m.friendGroup??null]),
        s.under?.slots?.map(x=>x?.mons?.map(m=>m?.u))||null
      ]:null,pendingTypes735(s)]]);
    if(active==='tower'&&typeof job!=='string'){
      // Only the final key component is the goal. All combat/owner/week,
      // roster, mode, gem and reward inputs must match before reusing trials.
      job.sampleKey635=next.slice(0,next.lastIndexOf('|'));
      // Update occupancy and available training goals without replaying battles.
      const priceStamp=JSON.stringify([job.reserve635,...['s','m','xl','big'].map(k=>s.items?.['exp-candy-'+k]),s.items?.['rare-candy'],s.candy?.run?.mons]);
      if(priceStamp!==costKey635&&key===next&&cache.has(next)&&!running)show(cache.get(next),job);
      costKey635=priceStamp;
    }
    if(!manual&&key===next&&Date.now()<expires){
      if(active==='candy'&&cache.has(next)){
        const hit=cache.get(next);
        const changed=hit.members?.some(m=>{
          const x=s.mons[m.index172];return !x||x.u!==m.u||x.l!==m.l||x.r!==m.r||x.i!==m.i||!!x.s!==m.s||x.w!==m.w;
        })||hit.stock172!==budgetStamp(s);
        if(ctx.lastLeft!==job.left||!!ctx.stale172!==!!changed){
          ctx.lastLeft=job.left;ctx.stale172=changed;show(hit,job);
        }
      }
      return;
    }
    ctx.lastLeft=job.left;
    // Planner tower uses the outer page scroll, not a second hidden viewport.
    box.style.maxHeight=active==='tower'&&!anchor?'none':'60vh';
    box.style.overflow=active==='tower'&&!anchor?'visible':'auto';
    const priorTop=manual?0:box.scrollTop;
    const memHit578=!refresh&&!more&&!route&&typeof job!=='string'?cache.get(next):null;
    const memValid578=memHit578&&Date.now()>=memHit578.at&&(job.kind==='tower'||Date.now()-memHit578.at<HOUR)&&
      !(active==='under'&&memHit578.rows?.some(x=>!s.mons.some(y=>String(y.u)===String(x.u))));
    if(memValid578&&body?.isConnected&&box.contains(body)&&key&&active!=='under'){
      cancel();key=next;expires=active==='tower'?Infinity:memHit578.at+HOUR;
      show(memHit578,job);
      if(priorTop&&box.isConnected&&!box.scrollTop)box.scrollTop=priorTop;
      return;
    }
    cancel();key=next;expires=Date.now()+HOUR;box.replaceChildren();box.scrollTop=0;
    const retain=()=>{if(priorTop&&box?.isConnected&&!box.scrollTop)box.scrollTop=priorTop};
    if(active!=='tower')add(box,active==='under'?'地下培养 · 先看能多走几层':'五阶培养 · 先看能跨哪一档','font-size:14px;font-weight:750');
    if(active==='under'&&job.choices?.length>1){
      const bar=add(box,'','display:flex;gap:5px;margin:6px 0');
      for(const bay of job.choices)button(bar,'队伍 '+(bay+1),job.bay===bay,e=>{
        e.stopPropagation();if(bay!==job.bay)ctx?.switchBay?.(bay);
      });
    }
    if(active!=='under'){
      const moreOpts=add(box,'','margin:6px 0','details');
      moreOpts.open=origin!==active||failed;
      add(moreOpts,'切换赛事与高级选项','cursor:pointer;font-size:12px;line-height:32px;color:#9db4cf','summary');
      const bar=add(moreOpts,'','display:flex;gap:5px;margin:4px 0');
      for(const k of Object.keys(titles))button(bar,titles[k],active===k,()=>{if(k!==active||failed){active=k;run(true)}});
      if(active==='tower'&&typeof job!=='string')button(moreOpts,job.quick?'当前仅算满级 · 切换全名单':full?'当前全名单 · 切换仅算满级':'暂无满级成员 · 全名单',full,()=>{full=!full;run(true)});
    }
    body=add(box,'');body.setAttribute('aria-live','polite');
    if(active!=='under')box.insertBefore(body,box.firstChild);
    window.dispatchEvent(new Event('pcp-panel140'));failed=false;
    if(active==='candy')progress150(box,s);
    if(summary&&active===origin)summary.textContent=typeof job==='string'?job:'正在比较培养收益…';
    if(typeof job==='string'){body.textContent=job;return}
    const work=running={},slot='pcpInvest150_'+active+(job.bay??'')+(job.quick?'_100':'');
    let hit=cache.get(next);
    if(!refresh&&!hit&&owner&&store){
      try{const saved=(await store.get(slot))?.[slot];if(saved?.key===next)hit=saved.res}catch(_){}
    }
    if(work!==running)return;
    if(active==='under'&&hit?.rows.some(x=>!s.mons.some(y=>String(y.u)===String(x.u))))hit=null;
    if(!refresh&&hit&&Date.now()>=hit.at&&(job.kind==='tower'||Date.now()-hit.at<HOUR)){
      cache.set(next,hit);expires=active==='tower'?Infinity:hit.at+HOUR;
      if(route)job.route174=hit;
      else if(!more){cancel();show(hit,job);retain();return}
      if(hit.signature===PCT.signature(job.snap))job.resume=hit.resume;
    }
    const plans=ctx.plan,r=plans?.[plans?.['last|'+active+'|'+job.arg]?.key]?.res;
    if(r?.kind===active&&r.eventSignature&&r.eventSignature===PCP.eventSignature(s,active)&&
      (active==='candy'?r.type===job.arg:active==='bloc'&&r.taste===job.taste&&r.attempt===job.used+1&&+r.bid===+job.arg))job.team=r.team;
    if(active==='tower'&&!refresh&&owner&&lastSamples635?.key===job.sampleKey635){
      const last=lastSamples635.res,samples=last.samples635;
      if(!more&&!route){
        const ranked=PCT.retarget640(last,job.target635,job.arg);
        if(ranked)return finish(ranked);
        job.reuse635=samples;
      }else if(hit?.clock174===samples.clock&&hit.base.values.length===samples.values.length){
        // Continue the requested answer, with newer evidence for the same seeds.
        if(job.resume)job.resume={...job.resume,routes640:samples.routes640};
        if(job.route174)job.route174={...hit,samples635:{...hit.samples635,routes640:samples.routes640}};
      }
    }
    if(active==='tower'&&!job.quick&&!job.resume&&!job.reuse635&&!job.route174&&PCT.report418){
      const version=(globalThis.browser||globalThis.chrome)?.runtime?.getManifest?.()?.version;
      const report=version&&PCT.report418(s,job.arg,version,plans,ctx.towerIdle);
      if(report?.samples===11&&report.first418?.floor===report.floors[0]&&report.first418?.seed===1)
        job.baseline418={first:report.first418,values:report.floors.slice(0,5)};
    }
    const status=add(body,active==='tower'?'正在找最值得培养的宝可梦…':'正在比较培养前后的奖励…');
    button(body,'停止模拟',false,()=>finish(null,'已停止'));
    function finish(res,msg='本轮未算完'){
      if(running!==work)return;
      cancel();
      if(!box?.isConnected||document.hidden||PCP.ugDate()!==job.day)return stop();
      if(!res&&hit){body.replaceChildren();show(hit,job);add(body,msg+'，已保留上批结果。');return}
      if(!res){if(summary)summary.textContent=msg+' · 展开重试';failed=true;body.replaceChildren();button(body,msg+' · 重试',false,()=>run(true));return}
      const ids=new Set([...(res.team||[]),...(res.rotation?.roster||[]),...res.rows.flatMap(x=>[x.u,x.from,...(x.lineups||[]).flat()]),
        ...(res.extra?.joint?.team||[]),...(res.extra?.alt?.team||[]),...(job.team||[])].map(String));
      // Firefox wraps worker results in an Xray. Attach our own fields to a local object.
      res={...res,members:[]};
      job.snap.mons.forEach(({u,i,l,r,w,s},index172)=>{if(ids.has(String(u)))res.members.push({u,i,l,r,w,s:!!s,index172,t304:JSON.stringify(job.snap.mons[index172].taste||null)})});
      if(job.kind==='candy')res.stock172=budgetStamp(job.snap);
      if(job.kind==='tower')res.signature=PCT.signature(job.snap);
      res.at=Date.now();expires=active==='tower'?Infinity:res.at+HOUR;
      if(job.kind==='tower'&&res.samples635){
        if(refresh||more){
          for(const k of cache.keys())if(k.startsWith(job.sampleKey635+'|'))cache.delete(k);
        }
        lastSamples635={key:job.sampleKey635,res};
      }
      if(cache.size>=8)cache.delete(cache.keys().next().value);
      cache.set(next,res);
      if(owner&&store)try{store.set({[slot]:{key:next,res}})?.catch(()=>{})}catch(_){}
      show(res,{...job,snap:job.kind==="candy"||job.kind==="tower"&&!job.quick?ctx.snap:job.snap,reserve635:ctx.reserve635,left:ctx.lastLeft});retain();
    }
    // Keep cached answers and explicit comparisons immediate.
    if(!manual&&job.kind==='tower'){
      await new Promise(resolve=>{work.wake=resolve;work.timer=setTimeout(resolve,150)});work.wake=null;
      if(work!==running)return;
      if(document.hidden||!box?.isConnected||PCP.ugDate()!==job.day)return stop();
      if(fold&&!fold.open){cancel();key='';return}
    }
    const limit=job.kind==='tower'||job.kind==='under'?19300:29000;
    const until=Date.now()+limit-300;
    work.timer=setTimeout(()=>finish(null),limit);
    Promise.resolve().then(makeWorker).then(w=>{
      if(work!==running){w.terminate();return}
      work.w=w;w.onmessage=e=>{
        if(e.data.t==='progress'){status.textContent=e.data.combined?'正在比较合练方案…':'正在比较 · 已完成 '+e.data.completed+' 只';return}
        finish(e.data.res);
      };
      w.onerror=w.onmessageerror=()=>finish(null);
      w.postMessage({...job,base:url,deadline:Math.min(until,Date.now()+25500)});
    }).catch(()=>finish(null));
  }

  function mount(host,kind,snap,info,plan,switchBay,nativeAnchor,towerIdle,reserve635=0){
    if(!host||!kind||!snap?.mons?.length||snap.lockOnly||document.hidden)return stop();
    if(origin!==kind||ctx&&PCP.ugOwner(ctx.snap)!==PCP.ugOwner(snap)){stop();origin=active=kind;expires=0}
    ctx={snap,info,plan,switchBay,towerIdle,reserve635,stale172:ctx?.stale172,lastLeft:ctx?.lastLeft};
    if(anchor!==nativeAnchor){anchor?.removeAttribute('data-pcp-native-tip');anchor=nativeAnchor;shownSnap=null}
    if(!box){
      box=document.createElement('section');box.dataset.pcp='training140';
      box.style.cssText='display:block;box-sizing:border-box;flex:0 0 auto;width:100%;max-width:100%;min-width:0;max-height:60vh;overflow:auto;margin:9px 0;padding:10px;border-radius:12px;background:#192d45;color:#eff5ff;white-space:normal;overflow-wrap:anywhere;text-align:left;font:500 13px/1.6 system-ui';
    }
    if(nativeAnchor){
      if(!fold){
        fold=document.createElement('details');fold.dataset.pcp='training-fold';fold.dataset.kind304=kind;
        summary=add(fold,'先练谁 · 展开计算','cursor:pointer;min-height:36px;padding:6px;line-height:1.6;white-space:normal;overflow-wrap:anywhere;color:var(--text,inherit);font-weight:650','summary');
        fold.append(box);fold.ontoggle=event=>{
          if(event.currentTarget!==fold)return;
          if(fold.open){if(!running&&!body?.childElementCount)key='';run()}else{graduate?.stop();cancel();key='';expires=0;active=origin}};
      }
      if(fold.parentNode!==host){
        if(kind==='tower'){
          const report=host.querySelector('[data-pcp=tower-advice]');
          if(report)report.after(fold);else host.append(fold);
          fold.style.cssText='padding:0 10px;border-radius:9px;background:#192d45;color:#eff5ff;font:500 13px/1.5 system-ui';
        }else if(nativeAnchor.parentNode===host)nativeAnchor.after(fold);else host.prepend(fold);
      }
      if(!fold.open){
        if(kind==='tower'){
          summary.textContent='培养对比 · 练谁能多过几层';
          return;
        }
        if(active===origin&&(shownSnap!==snap||Date.now()>=expires)){shownSnap=snap;run()}
        return;
      }
    }else if(box.parentNode!==host)host.prepend(box);
    run();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  return {mount,stop};
}
// Reuse only completed, like-for-like comparisons. Expired plans are dropped
// before any row can affect the queue. No worker is started by the queue.
const goalCache642=new Map(),goalReads642=new Set(),goalVersion642=new Map(),goalStamps642=new WeakMap();
let refreshed642=null,detachGoals645=null,epoch645=0;
const goalKinds642=['candy','bloc','tower'];
function goalKey642(owner,kind){return 'pcpQueueProof642_'+owner+'_'+kind}
function goalMember642(m){
  return m?.u&&!String(m.u).startsWith('f:')?PCP.inputHash(JSON.stringify([String(m.u),m.i,!!m.s])):null;
}
function goalStamp642(job){
  if(job.kind==='tower'){
    // A Factory entrant can fight in the tower but cannot be trained in the box.
    const occupied=job.snap.candy?.run?.mons;
    return PCP.inputHash(towerKey577(job.snap,job)+(occupied?.length?'|'+JSON.stringify(occupied):''));
  }
  return G.PCGraduateView?.signature?.(job);
}
// Slim roster rows are immutable within one snapshot. Pickers, held members,
// daily counters and a user-selected goal can still change in place.
function matchesGoal642(job,saved){
  const s=job.snap,k=job.kind;
  const tag=JSON.stringify([job.day,job.arg,job.taste,job.used,job.left,job.held,job.target635,saved.quick,
    s.eventTeams?.[k],s.under?.slots?.map(x=>x?.mons),s.autoSwitch,s.towerSwitchAt,
    k==='tower'?[s.tower?.bestWeek,s.tower?.bestFloor,s.tower?.paid,s.under?.gems,s.candy?.run?.mons]:PCP.eventSignature(s,k)]);
  let entries=goalStamps642.get(s);
  if(!entries)goalStamps642.set(s,entries={});
  const prev=entries[k];
  if(prev&&prev.tag===tag&&prev.mons===s.mons)return prev.stamp===saved.stamp;
  if(k==='tower'&&saved.quick)job={...job,snap:PCT.quick736(s)||s,quick:true};
  const stamp=goalStamp642(job);
  entries[k]={mons:s.mons,tag,stamp};
  return !!stamp&&stamp===saved.stamp;
}
function saveGoals642(job,plans,sourceStamp){
  const owner=PCP.ugOwner(job.snap);
  if(!owner||job.day!==PCP.ugDate()||!goalKinds642.includes(job.kind)||job.includeFuture||job.receiptOnly||
    !job.left||job.snap.lockOnly)return;
  const key=goalKey642(owner,job.kind),stamp=sourceStamp||goalStamp642(job);
  if(!stamp)return;
  const data={day:job.day,kind:job.kind,arg:job.arg,taste:job.taste,quick:!!job.quick,stamp,plans:plans.slice(0,16)};
  const version=PCP.inputHash(JSON.stringify(data));
  if(goalVersion642.get(key)===version)return;
  goalCache642.set(key,data);goalVersion642.set(key,version);
  try{(G.browser||G.chrome)?.storage?.local?.set({[key]:data})?.catch?.(()=>{})}catch{}
}
function eventGoals642(job,now,n,paid,by,sourceStamp){
  if(!now||!(n>0)||job.kind==='candy'&&n<12||job.kind==='bloc'&&n!==job.left)return;
  const plans=[];
  for(const r of paid){
    if(!r.safe||!r.paid||r.keys.length>2||new Set(r.keys).size!==r.keys.length)continue;
    const members=r.keys.map(k=>{
      const x=by.get(k),m=x?.now;
      if(!m||x.rewash||x.future||x.modeled||!x.can||!x.plus||!x.minus)return null;
      const id=goalMember642(m);
      return id?{id,i:m.i,s:!!m.s,plus:x.plus,minus:x.minus}:null;
    });
    if(!members.length||members.some(x=>!x))continue;
    const a=r.after,unit=job.kind==='bloc'?' 档':' 层';
    const diff=Object.entries(r.total).filter(([,v])=>v>1e-8).map(([k,v])=>(labels[k]||k)+' '+(v<.005?'+不足 0.01':signed(v))).join('、');
    if(!diff)continue;
    const note=titles[job.kind]+' · 平均 '+fmt(now.score)+' → '+fmt(a.score)+unit+' · 剩余 '+job.left+' 场预计 '+diff;
    plans.push({members,note,gate:a.hits>now.hits,n,hits:a.hits,before:now.hits,threshold:a.gate});
    if(plans.length>=16)break;
  }
  saveGoals642(job,plans,sourceStamp);
}
function towerGoals642(job,res,by){
  const n=res.base?.values?.length,target=res.next?.f,plans=[];
  if(!n||!target||res.uncalibrated184||target!==job.target635||res.signature!==PCT.signature(job.snap))return;
  const before=res.base.values.filter(f=>f>=target).length;
  function step(list){
    const last=list.at(-1);
    if(!last||!Number.isInteger(last.hits)||last.hits<=before||last.hits>n||!Number.isFinite(last.mean)||last.mean<res.base.mean)return;
    const members=list.map(row=>{
      const m=by.get(String(row.u)),id=goalMember642(m);
      if(!id||m.protected||m.w!=='box'||m.r===5&&m.l>=100)return null;
      return {id,i:m.i,s:!!m.s,levelOnly:true};
    });
    if(members.some(x=>!x)||new Set(members.map(x=>x.id)).size!==members.length)return;
    const note='对战塔 · 到 '+target+' 层 '+before+'/'+n+' → '+last.hits+'/'+n+' 趟 · 平均 '+fmt(res.base.mean)+' → '+fmt(last.mean)+' 层';
    plans.push({members,note,n,before,hits:last.hits,gate:true,threshold:target});
  }
  if(before<n){
    for(const r of res.rows||[])step([r]);
    if(res.path174?.length>1)step(res.path174.slice(0,2));
    plans.sort((a,b)=>b.hits-a.hits||a.members.length-b.members.length);
  }
  saveGoals642(job,plans);
}
function goalStore642(){return (G.browser||G.chrome)?.storage?.local}
function warmGoals642(snap,notify){
  const owner=PCP.ugOwner(snap),store=goalStore642(),epoch=epoch645;
  refreshed642=notify;
  if(!owner||!store?.get||goalReads642.has(owner))return;
  goalReads642.add(owner);
  const keys=goalKinds642.map(k=>goalKey642(owner,k));
  try{
    const pending=store.get(keys);
    if(!pending?.then){goalReads642.delete(owner);return}
    pending.then(obj=>{
      if(epoch!==epoch645)return;
      let changed=false;
      for(const k of keys)if(!goalCache642.has(k)&&obj?.[k]?.day===PCP.ugDate()){
        goalCache642.set(k,obj[k]);changed=true;
      }
      if(changed)refreshed642?.();
    }).catch(()=>{if(epoch===epoch645)goalReads642.delete(owner)});
  }catch{goalReads642.delete(owner)}
}
function onGoals645(changes,area){
  if(area!=='local')return;
  let changed=false;
  for(const key of Object.keys(changes)){
    if(key.startsWith(goalPrefix635)&&goals635.has(key))update635(key,changes[key].newValue);
    if(!key.startsWith('pcpQueueProof642_'))continue;
    const row=changes[key]?.newValue;
    const version=row&&PCP.inputHash(JSON.stringify(row));
    if(version&&goalVersion642.get(key)===version)continue;
    if(row&&row.day===PCP.ugDate()){
      goalCache642.set(key,row);
      goalVersion642.set(key,version);
    }else{goalCache642.delete(key);goalVersion642.delete(key)}
    changed=true;
  }
  if(changed)refreshed642?.();
}
function listenGoals645(){
  if(detachGoals645)return detachGoals645;
  const event=goalApi635?.storage?.onChanged;
  if(!event?.addListener)return;
  try{event.addListener(onGoals645)}catch{return}
  const detach=()=>{
    if(detachGoals645!==detach)return;
    detachGoals645=null;epoch645++;
    refreshed642=null;
    goals635.clear();goalReads642.clear();goalCache642.clear();goalVersion642.clear();
    event.removeListener?.(onGoals645);
  };
  return detachGoals645=detach;
}
// The standalone planner has no game lifecycle.
listenGoals645();
function readGoals642(snap,info){
  const owner=PCP.ugOwner(snap),plans=[];
  if(!owner||snap.lockOnly)return plans;
  for(const kind of goalKinds642){
    const saved=goalCache642.get(goalKey642(owner,kind));
    if(!saved||saved.kind!==kind||saved.day!==PCP.ugDate()||!Array.isArray(saved.plans)||!saved.plans.length)continue;
    try{
      const job=request(kind,snap,info);
      if(typeof job==='string'||job.arg!==saved.arg||job.taste!==saved.taste)continue;
      if(!matchesGoal642(job,saved))continue;
      for(const p of saved.plans.slice(0,16)){
        if(!p||typeof p.note!=='string'||!Array.isArray(p.members)||!p.members.length||p.members.length>2||
          !p.members.every(m=>m&&Number.isSafeInteger(+m.i)&&m.id&&
          (kind==='tower'?m.levelOnly:['atk','def','spa','spd','spe'].includes(m.plus)&&['atk','def','spa','spd','spe'].includes(m.minus))))continue;
        const off=kind!=='bloc'&&(snap.autoSwitch??snap.training?.autoSwitch)===false;
        plans.push({...p,kind,note:p.note+(off?' · 需先开启自动替换':'')});
      }
    }catch{/* Partial input or missing mode data: keep the ordinary roster. */}
  }
  return plans;
}

// Both Underground surfaces use the same read-only projection. The controls
// below never write a queue objective, dispatch a team or spend a geode.
function geodeTabs867(open){
  return '<div data-geo-tabs867 style="display:flex;gap:6px;margin:0 0 8px">'+
    ['派遣计划','晶洞规划'].map((name,i)=>'<button type="button" data-geo-page867="'+i+'" aria-pressed="'+(+open===i)+
      '" style="flex:1;min-width:0;min-height:40px;margin:0;padding:5px;border:1px solid '+(+open===i?'#75ded1':'#7083ab')+
      ';border-radius:10px;font:600 13px/1.4 system-ui;cursor:pointer;color:'+(+open===i?'#0a3338;background:#96e7dc':'#e1eaff;background:#253553')+'">'+name+'</button>').join('')+'</div>';
}
function geodeView867(){
  let owner=null,tier=4,total=false,manual={},facts,loading,failed=false,active,signature='',cached,wake;
  const num=v=>v>0&&v<.01?'<0.01':String(Math.round(v*100)/100);
  const button=(action,value,label,on)=>`<button type="button" data-geo-${action}="${value}" aria-pressed="${on}">${label}</button>`;
  const style=`<style>
    [data-pcp-geodes867],.pcp-geo867 :is(button,input,summary){scroll-margin-block:116px 80px}
    .pcp-geo867{box-sizing:border-box;width:100%;max-width:760px;min-width:0;margin:0 auto;color:#edf3ff;background:#151e34;border-radius:12px;padding:10px;font:500 13px/1.5 -apple-system,"PingFang SC","Microsoft YaHei",system-ui,sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;text-align:left}
    .pcp-geo867 *{box-sizing:border-box;letter-spacing:normal}
    .pcp-geo867 .gg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
    .pcp-geo867 button,.pcp-geo867 input{width:100%;min-width:0;height:auto;min-height:38px;margin:0;padding:5px 3px;background:#222f4b;color:#dce7ff;border:1px solid #475d87;border-radius:8px;box-shadow:none;font:600 13px/1.35 system-ui;cursor:pointer;text-align:center;white-space:normal}
    .pcp-geo867 button[aria-pressed=true]{color:#fff3d1;border-color:#edbe70;background:#493825}
    .pcp-geo867 b,.pcp-geo867 strong{color:inherit;line-height:1.35}
    .pcp-geo867 small,.pcp-geo867 .muted{font-size:12px;line-height:1.5;color:#b8cae6}
    .pcp-geo867 .lead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:3px 6px;margin:12px 0 6px}
    .pcp-geo867 .lead b{font-size:14px}
    .pcp-geo867 .sequence{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;text-align:center}
    .pcp-geo867 .sequence span,.pcp-geo867 .figures span{display:grid;gap:1px;align-content:center;padding:5px 0;border-radius:8px;background:#22304e}
    .pcp-geo867 .sequence span:first-child,.pcp-geo867 .sequence .focus{box-shadow:inset 0 0 0 1px #83e1d3;color:#99f2df;background:#1a3947}
    .pcp-geo867 .figures{grid-template-columns:repeat(3,minmax(0,1fr));text-align:center;margin:8px 0}
    .pcp-geo867 .figures b{font-size:16px;color:#ffe3a1}
    .pcp-geo867 details{background:none;border:0;padding:0;margin:6px 0 0}
    .pcp-geo867 summary{min-height:36px;line-height:1.6;padding:7px 0;cursor:pointer;color:#9cebdc}
    .pcp-geo867 .rate{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:5px 0}
    .pcp-geo867 .rate input{width:6em;cursor:text;color-scheme:dark}
    .pcp-geo867 .rate button{width:auto;padding:5px 10px}
    .pcp-geo867 table{display:table;table-layout:fixed;border-collapse:collapse;width:100%;min-width:0;margin:8px 0 0;border:0;background:transparent;color:inherit}
    .pcp-geo867 th,.pcp-geo867 td{border:0;border-bottom:1px solid #344461;text-align:center;white-space:normal;padding:7px 1px;background:transparent;color:inherit;font-size:12px;line-height:1.5}
    .pcp-geo867 th{font-weight:600}
    .pcp-geo867 thead th{background:#293856;color:#d9e7ff}
    .pcp-geo867 tr>:first-child{width:20%}
    .pcp-geo867 tr.focus{background:#1e3c4c;color:#aef7ea}
    .pcp-geo867 td b,.pcp-geo867 td small,.pcp-geo867 th small{display:block;font-variant-numeric:tabular-nums}
    .pcp-geo867 td small,.pcp-geo867 th small{font-weight:400;font-size:11px}
    .pcp-geo867 .ready{color:#90edce}
    .pcp-geo867 .outside{color:#adbedc}
    .pcp-geo867 .foot{margin:8px 0 1px}
  </style>`;
  function cell(r,n){
    const j=total?n-r.stock:n;
    if(j<=0)return '<td class="ready">已够</td>';
    if(!r.available)return '<td class="outside">池外</td>';
    const h=r.hits[j-1];
    if(!h)return '<td>前 2048 个未见</td>';
    const label=h.day===0?'现在可开':h.day==null?'待估算':h.source==='return'&&h.day===1?'今天领回':h.day===1?'预计今天':'约 '+h.day+' 天';
    return `<td data-geo-at="${h.at}" data-geo-need="${h.need}" data-geo-day="${h.day??''}"><b class="${!h.need?'ready':''}">${label}</b><small>第 ${h.at} 个</small>${h.need&&h.need!==h.at?'<small>还缺 '+h.need+' 个</small>':''}</td>`;
  }
  function body(p,s){
    if(p.issue)return '<div class="foot" role="status">'+p.issue+'</div>';
    const goal=PCP.ugGoal(s),focus=goal==='mega'&&tier===4?s.ugGem745:'';
    const names=Object.fromEntries(p.rows.map(r=>[r.type,r.name]));
    const name=tier===4?'至尊':'传说',mode=PCP.ugGoals[goal]+(goal==='mega'&&names[s.ugGem745]?' · 优先'+names[s.ugGem745]:'');
    const rows=p.rows.slice().sort((a,b)=>Number(b.type===focus)-Number(a.type===focus)||(a.hits[0]?.at??Infinity)-(b.hits[0]?.at??Infinity));
    const order=p.next.map((type,i)=>`<span data-geo-next="${i+1}" class="${type===focus?'focus':''}"><small>${i+1}</small><b>${names[type]}</b></span>`).join('');
    const count=rows.filter(r=>r.available).length;
    const auto=p.sample?'按'+(p.exhausted?'已派出的':'当前路线的')+p.sample+' 趟的起点、层数和耗时，折算每天约 '+num(p.pace)+' 趟。':'当前没有可用的新路线，可按平时一天拿到的数量试算。';
    const rate=p.daily?(p.manual?'自定':'预计')+'日均 '+num(p.daily)+' 个':'暂无日均产量';
    const min=tier===4?150:100;
    const threshold=p.sample&&!p.daily&&p.peak<min?'这批预计最深到 '+p.peak+' 层，'+name+'晶洞从第 '+min+' 层开始掉。':'';
    const target=focus&&rows.find(r=>r.type===focus);
    const note=!target?'':!target.available?target.name+'系不在至尊奖池里，换队也开不到。':
      !target.hits.length?'':!target.hits[0].need?'库存够开到第 '+target.hits[0].at+' 个，能拿到'+target.name+'系宝石。':
      '第 '+target.hits[0].at+' 个会开出'+target.name+'系。优先该属性也不能跳号。';
    const asOf=PCP.saveLabel435(s);
    return `<div class="lead"><b>接下来 10 个</b><small>已开 ${p.opened} 个 · 本池 ${count} 种</small></div>
      <div class="gg sequence">${order}</div>
      <div class="lead"><b>${name}晶洞</b><small>当前目标 · ${mode}</small></div>
      <div class="gg figures"><span><small>未开库存</small><b>${p.stock}</b></span><span><small>在途及待领</small><b>${p.pending}</b></span><span><small>今天另可得</small><b>${p.planned?'≈ '+num(p.today):p.exhausted?'0':'待排队'}</b></span></div>
      <div class="muted">换队会影响产量，同档开洞顺序不变。${tier===3?'地区奖池变动后会重算。低档升出的传说宝石另计。':note||'传说和至尊分开计数。'}</div>
      ${threshold?'<div class="foot">'+threshold+'</div>':''}
      <details data-geo-details><summary>${rate} · ${p.daily?'查看或调整天数估算':'填写日均产量'}</summary>
        <div class="muted">${auto}${p.manual?' 已采用自定日均。':''}${p.exhausted?' 今天已派满，日均从明天起算。':p.planned?' 今天按剩余路线单算，日均从明天起算。':' 自定日均从今天按完整探险日算。'}${p.pending?' 已派出的按预计回队日计入，今天可领 '+p.returnToday+' 个。':''}${p.carry>0?' 新路线约有 '+num(p.carry)+' 个要跨日领取。':''} 地图和队伍会变，天数只作估算。</div>
        <div class="rate"><label>日均 <input data-geo-rate aria-label="日均${name}晶洞" type="number" inputmode="decimal" min="0.01" max="10000" step="any" value="${manual[tier]??''}" placeholder="自动"> 个</label><button type="button" data-geo-apply>试算</button><button type="button" data-geo-auto>自动</button></div>
      </details>
      <div class="lead"><b>18 属性培养表</b><small>按${name}宝石数量算</small></div>
      <div class="gg">${button('total',0,'再获得',!total)}${button('total',1,'凑到总数',total)}</div>
      <div class="muted foot">${total?'扣除现有宝石。':'只看新增宝石。'}第几个从下一颗未开晶洞算起，天数已扣库存，今天算第 1 天。</div>
      <table aria-label="${name}宝石培养计划"><thead><tr><th scope="col">属性<small>已有</small></th>${[1,2,3].map(n=>'<th scope="col">'+(total?'凑到':'再得')+' '+n+' 颗</th>').join('')}</tr></thead>
        <tbody>${rows.map(r=>`<tr data-geo-type="${r.type}" class="${r.type===focus?'focus':r.available?'':'outside'}"><th scope="row">${r.name}<small>${r.stock} 颗</small></th>${!r.available&&(!total||!r.stock)?'<td colspan="3">当前奖池开不到</td>':[1,2,3].map(n=>cell(r,n)).join('')}</tr>`).join('')}</tbody></table>
      <div class="foot muted">${tier===4?'池外属性可查精英首领奖励，阿尔宙斯限当期可选属性。':'仅统计传说晶洞直掉，商店、合成和其他来源未计入。'}<div data-geo-time>${asOf}</div></div>`;
  }
  function draw(force=false){
    if(!active?.host.isConnected)return;
    const {host,s,result,delay}=active;
    if(!facts){
      const text=failed?'晶洞资料暂时无法读取。<button type="button" data-geo-retry>重试</button>':'正在读取晶洞奖池…';
      if(host._geoMessage!==text){host.innerHTML=text;host._geoMessage=text}
      return;
    }
    const u=s.under,now=Date.now(),day=PCP.ugDate(now);
    const key=JSON.stringify([tier,manual[tier],s.client640,s.localUnder689,s.eggServer,s.lockOnly,
      u?.['opened'+tier],u?.geodes?.[tier],u?.gems,u?.sent,u?.day,u?.extra,u?.slots,u?.lootMask640,
      u?.plateOpen,u?.plateRemaining252,u?.megaReady,s.story?.unlocked,s.story?.badges,s.travelTo,
      s.ugGoal,s.ugGem745,s.ugStart,day,delay,result?.goal,result?.over,result?.budgetLimited,
      result?.fixedPlan252!=null,result?.search?.reset?.at,result?.gem745?.type,
      result?.route?.map(r=>[r.bay,r.team?.length,r.start,r.floor,r.seconds,r.direct,r.mega,r.value,r.current535&&r.fixed252?.loot?.geo])]);
    if(key!==signature||!cached||now>=cached.until){
      const plan=PCP.geodePlan867(s,facts,tier,result,{now,delay,daily:manual[tier]});
      signature=key;cached={plan,until:plan.nextAt||Infinity};force=true;
      clearTimeout(wake);
      if(Number.isFinite(cached.until)&&cached.until>now)wake=setTimeout(()=>draw(),cached.until-now+5);
    }
    if(!force&&host._geoPainted===cached&&host._geoTotal===total){
      const label=host.querySelector('[data-geo-time]'),stamp=PCP.saveLabel435(s);
      if(label&&label.textContent!==stamp)label.textContent=stamp;
      return;
    }
    const wasOpen=host.querySelector('[data-geo-details]')?.open;
    host.innerHTML=style+'<div class="pcp-geo867"><div class="gg">'+button('tier',4,'至尊晶洞',tier===4)+button('tier',3,'传说晶洞',tier===3)+'</div>'+body(cached.plan,s)+'</div>';
    host._geoPainted=cached;host._geoTotal=total;
    const details=host.querySelector('[data-geo-details]');
    if(details)details.open=!!wasOpen;
  }
  function read(){
    if(loading||facts||failed)return;
    loading=active.load().then(d=>{if(!d?.top||!d.by)throw Error('rewards');facts=d},()=>{failed=true})
      .catch(()=>{failed=true}).finally(()=>{loading=null;draw()});
  }
  function click(e){
    const btn=e.target.closest('button'),host=active?.host;
    if(!btn||!host?.contains(btn))return;
    if(btn.hasAttribute('data-geo-tier'))tier=+btn.dataset.geoTier;
    else if(btn.hasAttribute('data-geo-total'))total=!!+btn.dataset.geoTotal;
    else if(btn.hasAttribute('data-geo-auto'))delete manual[tier];
    else if(btn.hasAttribute('data-geo-apply')){
      const field=host.querySelector('[data-geo-rate]');
      if(!field.reportValidity())return;
      if(field.value)manual[tier]=field.valueAsNumber;else delete manual[tier];
    }else if(btn.hasAttribute('data-geo-retry')){failed=false;read()}
    else return;
    draw();
  }
  function mount(host,s,result,load,delay=0){
    if(!host)return;
    const id=PCP.ugOwner(s);
    if(owner!==id){owner=id;cached=null;manual={};tier=4;total=false}
    active={host,s,result,load,delay};
    if(host.onclick!==click)host.onclick=click;
    read();draw();
  }
  return {mount,close(){clearTimeout(wake);active=null;cached=null},
    update(s){if(active&&owner===PCP.ugOwner(s)){active.s=s;draw()}}};
}
G.PCInvestView={geodeTabs867,geodeView867,listenGoals645,eventGoals642,towerGoals642,readGoals642,warmGoals642,track150,controller,request,items,paint,towerKey577,selected635,switchAdvice635};
})(globalThis);
