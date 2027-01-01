(function(PCP){
'use strict';
const eggMs=240*60000;
const parentTip422='用一只百变怪配皮卡丘或雷丘。放皮丘不行，奖励蛋也会占用蛋序。';
const serverTip422='闪光待孵化结算';
// Cloud saves and server egg resolution are independent. The current SOLO
// game has cloud saves but rolls eggs locally. Only honor an explicit signal.
function eggServerOn(s){return s?.eggServer===true}
let cached=null;

// Keep the official parent order. null is another family, false is a
// non-shiny Pikachu/Raichu. Without a usable pair show a conditional plan.
const pichuParent880=id=>id===25||id===26;
function spikyLayers880(p){
  if(!p.ditto||!p.verified||!p.ids.some(pichuParent880))return [];
  return p.ids.map((id,i)=>pichuParent880(id)?p.colors[i]:null);
}
const eligible880=(roll,k,mixed)=>!mixed||mixed[Math.floor(roll('egg',k,1)*mixed.length)]!==null;
// Spiky Pichu cannot have a twin. A different family at the same roll can.
// Only a contiguous run of possible twin rolls can affect a given serial.
function second734(roll,start,k,rate,mixed){
  let second=false;
  while(rate&&k>start&&roll('two',--k,0)*100<rate){
    if(roll('egg',k,2)<.01&&eligible880(roll,k,mixed))break;
    second=!second;
  }
  return second;
}
function nextChance(seed,start,key,twin=0,mixed){
  const tag=JSON.stringify([key,seed.since,seed.id,start,twin,mixed]);
  if(cached&&cached.tag===tag)return cached.hit;
  const roll=PCP.mkRoll(key,seed.since,seed.id);
  let target=PCP.eggRoll105(key,seed,start);
  while(target!=null&&(!eligible880(roll,target,mixed)||second734(roll,start,target,twin,mixed))){
    target=PCP.eggRoll105(key,seed,target+1);
    if(target>=start+100000)target=null;
  }
  const hit=target==null?null:{target,count:target-start+1,shinyRoll:roll('egg',target,0)};
  cached={tag,hit};
  return hit;
}

// Dex entries survive releasing a monster. The game checks duplicate color
// separately for each side of a live link. Never infer a second slot from a badge.
function owned(snap){
  return !!snap.mons?.some(m=>+m.i===17201&&!m.borrowed&&!m.lent);
}
function spikyStatus527(s){
  const linked=s.linkSide==='to'||s.linkSide==='from',here=[0,0],there=[0,0];
  let unknown=0;
  for(const m of s.mons||[]){
    if(+m.i!==17201||m.lent||m.borrowed)continue;
    if(linked&&typeof m.link89!=='boolean'){unknown++;continue}
    const bucket=linked&&m.link89!==(s.linkSide==='to')?there:here;
    bucket[m.s?1:0]++;
  }
  const queued=(s.eggs||[]).filter(e=>+e.id===17201).length;
  const counts=a=>'普通 '+a[0]+' · 闪光 '+a[1];
  const registered=s.dexCaught?.includes(17201)||s.dexShiny?.includes(17201)||s.dexLost?.includes(17201);
  const need=unknown?'归属待核 '+unknown:here[0]&&here[1]?'同侧同色判重':here[0]?'缺闪光':here[1]?'缺普通':
    registered&&!there[0]&&!there[1]?'曾登记，当前未持有':'两色均缺';
  return '刺刺耳皮丘 · '+(linked?'本侧 ':'')+counts(here)+' · '+need+
    (linked?' · 另侧 '+counts(there):'')+(queued?' · 在槽 '+queued:'')+
    (s.spikyHeld527?' · 交换或寄售待结算 '+s.spikyHeld527:'');
}
function collection527(counts){
  return '<div data-spiky527 style="color:#ffe49d;margin:4px 0;overflow-wrap:anywhere">'+counts+'<br><small>蛋跟产蛋亲本归属。同侧同色重复通常转糖。联结两侧各有一只时，合并留一只普通、两只闪光。</small></div>';
}
// Compare only a recorded serial. Never infer it from the slot number or hatch order.
function audit165(eggs,mons,seed,key,start){
  let roll,last=-1,message='';
  function inspect(k,id,parent,where){
    if(+id===17201||!Number.isSafeInteger(k)||k<0||k>=start||k<=last)return;
    roll??=PCP.mkRoll(key,seed.since,seed.id);
    if(roll('egg',k,2)>=.01)return;
    last=k;
    const label=parent===26?'雷丘':parent===25?'皮卡丘':'';
    const what=+id===172?'普通形态皮丘':'其他蛋';
    message='第 '+(k+1)+' 颗'+where+' · '+(label?label+'亲本':parent?'其他亲本':'无亲本记录，可能是奖励蛋')+' · '+what+
      (label?'。预测与实际不符，请以实蛋为准。':'。未确认满足条件。');
  }
  for(const e of eggs)inspect(e.k,e.id,e.parent,'在槽');
  for(const m of mons)if(m.eggK165!=null)inspect(m.eggK165,m.i,m.eggParent165,'已孵');
  return message;
}
function plan(snap,key,parentsView){
  const mons=snap.mons||[], eggs=snap.eggs||[];
  const ready=eggs.find(egg=>+egg.id===17201);
  if(ready){
    const hatch=+ready.hatchAt;
    return {headline:'已有蛋待孵化 · 见孵蛋预测',serial:Number.isSafeInteger(ready.k)?ready.k+1:null,hatch,hint:Number.isFinite(hatch)&&hatch>0&&hatch<8e15?
      '刺刺耳皮丘已产蛋 · 北京时间 '+beijing(hatch)+' 可孵化。':'孵蛋槽里已有刺刺耳皮丘蛋。'};
  }
  const seed=snap.seed, start=snap.eggLaid;
  if(!key||!seed||(seed.since==null&&seed.id==null)||!Number.isSafeInteger(start)||start<0){
    return {headline:'等待存档',hint:'等待游戏同步训练家信息或蛋序。'};
  }
  if(snap.johtoEgg183===false)return {headline:'城都尚未开放',hint:'开放城都后再看皮丘形态机会。'};
  const deposited=[],retained=[];
  for(const m of mons){
    if(!parentsView&&m.w==='pension')deposited.push(m);
    if(m.eggK165!=null)retained.push(m);
  }
  const pair=parentsView||pensionParents207(snap,deposited),ditto=pair.ditto>0;
  const layers=spikyLayers880(pair),mixed=layers.includes(null)?layers:null;
  const hit=nextChance(seed,start,key,snap.pen734?.twin,mixed);
  if(!hit)return {headline:'暂未找到机会',hint:'未来 10 万颗蛋中未找到符合条件的蛋序。'};
  const parents=pair.ids.filter(pichuParent880).length;
  const slots=Math.max(1,snap.incubators||1), reasons=[];
  if(snap.eggEstimated165)reasons.push('存档缺少总蛋序，暂按已孵和在槽数量推算');
  if(snap.eggWait165>0)reasons.push('待发奖励蛋 '+snap.eggWait165+' 颗，入槽会占用蛋序，发放后复核');
  if(eggs.length>=slots)reasons.push('孵蛋槽已满，腾位后复核');
  if(!ditto)reasons.push('未寄放百变怪');
  if(!pair.verified)reasons.push('有亲本的产蛋资格待确认');
  if(pair.ids.includes(132))reasons.push('多只百变怪混放，第二只也可能产蛋');
  if(!parents)reasons.push('缺可产蛋的皮卡丘或雷丘');
  else if(mixed)reasons.push('混养已按寄放顺序计算，换亲本后重新核对');
  const progress=Number.isFinite(snap.eggProgress)?Math.max(0,Math.min(1,snap.eggProgress)):0;
  const duration=Math.round((hit.count-progress)*eggMs);
  const hatchMinutes=snap.pen734?.hatch||240;
  if(snap.pen734?.twin)reasons.push('双蛋会连占两个序号，形态只在第一颗判定');
  if(snap.pen734?.autoFruit)reasons.push('谢米会自动用果，时间按实际进度更新');
  const base=[snap.eggTick,snap.lastTick,snap.readAt].find(time=>Number.isFinite(time)&&time>0&&time<8e15)||Date.now();
  const audit=audit165(eggs,retained,seed,key,start);
  const warning=reasons.join(' · ');
  return {...hit,audit,ditto,parents,slots,used:eggs.length,duration,base,
    eta:warning?null:base+duration,hatch:warning?null:base+duration+hatchMinutes*60000,hatchMinutes,
    headline:warning?'第 '+hit.count+' 颗可能出刺刺耳皮丘':'再生 '+hit.count+' 颗可能出刺刺耳皮丘',
    hint:parentTip422+' 形态概率 1%，'+(eggServerOn(snap)?serverTip422+'。':'闪光另算。'),
    warning};
}

function durationText(ms){
  const minutes=Math.ceil(ms/60000), days=Math.floor(minutes/1440), hours=Math.floor(minutes/60)%24;
  if(!minutes)return '进度已满';
  return '约 '+[days&&days+' 天',hours&&hours+' 小时',minutes%60&&minutes%60+' 分钟'].filter(Boolean).join(' ');
}
const beijing=ms=>new Date(ms+8*3600000).toISOString().slice(0,16).replace('T',' ');
function remaining(eta){
  const left=eta-Date.now();
  return left>0?durationText(left):'预计时间已到，刷新存档确认';
}
function updateCountdown(node){
  if(!node?.dataset.eta)return;
  const slot=node.querySelector('.pp-duration'),text=remaining(Number(node.dataset.eta));
  if(slot&&slot.textContent!==text)slot.textContent=text;
}
function fields(state){
  const found=state.target!=null;
  return {serial:found?'已入槽累计 '+(state.target+1-state.count)+' · 目标第 '+(state.target+1)+' 颗':state.serial?'第 '+state.serial+' 颗':'',headline:state.headline,
    duration:found&&state.eta?remaining(state.eta):'',
    eta:found&&state.eta?'预计产蛋 '+beijing(state.eta)+' · 可孵 '+beijing(state.hatch)+'（北京时间）':'',
    base:found?'连续有空槽、无加速且无插入蛋时，每 4 小时产 1 颗，孵化另需 '+(state.hatchMinutes===240?'4 小时':state.hatchMinutes+' 分钟')+'。':'',
    hint:state.hint,warning:[state.audit,state.warning].filter(Boolean).join(' · ')};
}

function style(){
  if(typeof document==='undefined'||document.getElementById('pcp-pichu-style'))return;
  const sheet=document.createElement('style');
  sheet.id='pcp-pichu-style';
  sheet.textContent=`
    /* One clutch occupies one slot. The serials below are per egg. */
    .pcp-clutch767{--ink767:#f2f6ff;--soft767:#b8c9e3;--line767:#354964;--spark767:#ffdc89;
      box-sizing:border-box;min-width:0;max-width:100%;padding:12px;margin:4px 0 9px;border:1px solid var(--line767);
      border-radius:14px;color:var(--ink767);background:#17263d;text-align:left;overflow-wrap:anywhere;
      font:500 13px/1.48 system-ui,"Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums}
    .pcp-clutch767 *{box-sizing:border-box;min-width:0}
    .pcp-clutch767 .nest-title767,.pcp-clutch767 .nest-foot767{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:3px 10px}
    .pcp-clutch767 .nest-title767 strong{font-size:16px;letter-spacing:.01em;color:var(--ink767)}
    .pcp-clutch767 .nest-title767 span,.pcp-clutch767 .nest-foot767{font-size:12px;color:var(--soft767)}
    .pcp-clutch767 .nest-units767{display:grid;grid-auto-columns:minmax(0,1fr);grid-auto-flow:column;gap:8px;margin-block:9px}
    .pcp-clutch767 .nest-egg767{border-radius:10px;padding:9px 10px;background:#0e1a2e;border:1px solid #314360;line-height:1.4}
    .pcp-clutch767 .nest-egg767 span{display:block;color:var(--soft767);font-size:12px}
    .pcp-clutch767 .nest-egg767 b{display:block;font-weight:700;font-size:15px;margin-top:2px;color:var(--ink767)}
    .pcp-clutch767 [data-color767=shiny]{background:#382e21;border-color:#d9ab58}
    .pcp-clutch767 [data-color767=shiny] :is(span,b){color:var(--spark767)}
    .pcp-clutch767 [data-color767=berry]{border-color:#4caa9b;background:#123934}
    .pcp-clutch767 [data-color767=berry] b{color:#93f4d8}
    .pcp-clutch767 .nest-note767{font-weight:640;line-height:1.5;color:#dceaff}
    .pcp-clutch767 .nest-foot767{margin-top:7px;padding-top:7px;border-top:1px solid var(--line767)}
    .pcp-clutch767:only-child{margin-bottom:0}
    :is([data-egg-content],[data-breed-lazy=eggs]) table[data-egg-grid767]{border-collapse:separate;border-spacing:0 3px;color:inherit;font-variant-numeric:tabular-nums}
    :is([data-egg-content],[data-breed-lazy=eggs]) [data-egg-grid767] :is(td,th){white-space:normal;vertical-align:middle;line-height:1.4;border:0;padding:6px 2px;text-align:center}
    :is([data-egg-content],[data-breed-lazy=eggs]) [data-egg-grid767] td:first-child{padding-inline:5px;text-align:left;border-radius:7px 0 0 7px}
    :is([data-egg-content],[data-breed-lazy=eggs]) [data-egg-grid767] td:last-child{border-radius:0 7px 7px 0}
    :is([data-egg-content],[data-breed-lazy=eggs]) [data-egg-grid767] td{background:#8ca9e00b}
    :is([data-egg-content],[data-breed-lazy=eggs]) [data-egg-grid767] [data-current446]{font-size:12px;line-height:1.4;color:var(--muted,#b8c9e3)}
    :is([data-egg-content],[data-breed-lazy=eggs]) [data-egg-grid767] [data-current446=shiny]{color:#ffdf8a;font-weight:750}
    :is([data-egg-content],[data-breed-lazy=eggs]) [data-egg-grid767] [data-twin767] td:first-child{box-shadow:inset 3px 0 #69cfc4}
    [data-egg-content]>details>summary{cursor:pointer;padding:10px 0;min-height:40px;line-height:1.5}
    #screen-pension details[data-pcp="eggs171"]{border-radius:13px!important;padding:4px 10px!important;font:500 13px/1.5 system-ui,sans-serif!important}
    #screen-pension details[data-pcp="eggs171"]>summary{font-weight:700;min-height:44px!important;align-content:center}
    #screen-pension details[data-pcp="eggs171"]>summary [data-short527]{font-weight:500;font-size:12px;margin-top:3px}
    html[data-skin=oled] .pcp-clutch767{background:#000}
    /* Obsolete card uses the form roll as shiny and guesses "normal" on missing data. */
    #screen-pension[data-pcp-eggs171] .pcp-native-slot[data-pcp-slot="pension-eggs"]{display:none!important}
    #screen-pension details[data-pcp="eggs171"]>summary [data-short527]{display:block;color:#ffe49d}
    #screen-pension details[open][data-pcp="eggs171"]>summary [data-short527]{display:none}
    #pcp-pichu{box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:8px 24px;position:static;
      margin:10px 0;padding:12px 16px;border:2px solid #edbd42;border-radius:15px;color:#fff9e6;
      background:var(--panel,var(--card,#242234));font:inherit;font-size:13px;line-height:1.45;
      text-align:left;letter-spacing:normal;font-variant-numeric:tabular-nums;text-shadow:none;overflow-wrap:anywhere}
    #pcp-pichu .pp-top,#pcp-pichu .pp-time{pointer-events:none}
    #screen-pension #pen-eggs :is(.pen-egg,.pen-nest)[data-pcp-egg-mark]{position:relative}
    #screen-pension #pen-eggs :is(.pen-egg,.pen-nest)[data-pcp-egg-mark]::after{content:attr(data-pcp-egg-mark);position:absolute;right:3px;top:3px;z-index:2;font:700 10px/1.3 sans-serif;padding:1px 4px;border-radius:5px;color:#dce9f6;background:#243248;pointer-events:none;white-space:nowrap}
    #screen-pension #pen-eggs :is(.pen-egg,.pen-nest)[data-egg][data-pcp-egg-mark]::after{left:3px;right:auto;writing-mode:vertical-rl;text-orientation:upright;line-height:12px;padding:2px 1px}
    #screen-pension #pen-eggs :is(.pen-egg,.pen-nest)[data-egg][data-pcp-egg-mark="✨ 预计闪"]::after{content:"预闪"}
    #screen-pension #pen-eggs :is(.pen-egg,.pen-nest)[data-egg][data-pcp-egg-mark="✨ 闪"]::after{content:"闪"}
    #screen-pension #pen-eggs :is(.pen-egg,.pen-nest)[data-egg][data-pcp-egg-mark="待同步"]::after{content:"待"}
    #screen-pension #pen-eggs :is(.pen-egg,.pen-nest)[data-pcp-egg-shiny]{outline:2px solid #e9bb42;outline-offset:-2px}
    #screen-pension #pen-eggs :is(.pen-egg,.pen-nest)[data-pcp-egg-shiny]::after{color:#332400;background:#ffe28a}
    #screen-pension #pen-eggs :is(.pen-egg,.pen-nest)[data-pcp-egg-mark="普"]::after,#screen-pension #pen-eggs :is(.pen-egg,.pen-nest).empty[data-pcp-egg-mark]::after{visibility:hidden}
    #screen-pension #pen-eggs :is(.pen-egg,.pen-nest).empty[data-pcp-egg-shiny]{outline:none}
    #screen-pension #pcp-pichu[data-no-warn] {padding:5px 8px;margin:4px 0;border:1px solid #ffffff30;gap:4px 12px}
    #screen-pension #pcp-pichu[data-no-warn] .pp-icon{display:none}
    #pcp-pichu details{flex-basis:100%;font-size:12px;line-height:1.4}
    #pcp-pichu summary{cursor:pointer;min-height:32px;display:list-item;padding:5px 0;box-sizing:border-box}
    #pcp-pichu .pp-warning:not(:empty){display:block;flex-basis:100%;font-size:12px}
    #screen-pension #pcp-pichu{margin:10px 12px 0}
    [data-pcp="minbar"][data-pichu540]{display:none!important}
    #screen-pension:not(.active) #pcp-pichu,#pcp-pichu span:empty{display:none}
    #pcp-pichu .pp-top{display:flex;align-items:center;gap:12px;min-width:0;flex-wrap:wrap}
    #pcp-pichu .pp-icon{display:flex;align-items:center;justify-content:center;width:60px;height:60px;overflow:hidden;
      border-radius:50%;background:#ffe695;box-shadow:inset 0 0 0 3px #ffca47}
    #pcp-pichu img{display:block;flex:none;width:100%;height:100%;object-fit:contain;image-rendering:pixelated}
    #pcp-pichu .pp-name{font-weight:750;font-size:15px}
    #pcp-pichu .pp-serial{display:inline-block;margin-left:10px;color:#ffdb79;font-size:13px;white-space:nowrap}
    #pcp-pichu .pp-headline{display:block;font-size:clamp(17px,4vw,22px);line-height:1.24;font-weight:850;color:#ffdc62}
    #pcp-pichu .pp-time{display:flex;flex-direction:column;align-items:flex-start;min-width:0}
    #pcp-pichu .pp-duration{font-size:17px;font-weight:750}
    #pcp-pichu .pp-base{font-size:12px;color:#c8ccdd}
    #pcp-pichu .pp-note{display:flex;flex-wrap:wrap;gap:2px 16px;flex-basis:100%;border-top:1px solid #ffffff26;padding-top:7px;color:#f1edf7}
    #pcp-pichu .pp-warning{color:#ffb998;font-weight:650}
    /* Nursery planner hierarchy: action first, conclusion second, details last. */
    #screen-pension [data-pcp-slot600="pension-eta"]{margin:8px 12px 10px!important;padding:0 0 8px!important;border:1px solid #5a7197!important;border-radius:12px!important;background:#151e30!important;overflow:hidden}
    #screen-pension [data-pcp-slot600="pension-eta"]>div:first-child{padding:9px 10px 7px;background:#1d2a40;border-bottom:1px solid #ffffff1c}
    #screen-pension [data-pcp-slot600="pension-eta"]>div:first-child>div:first-child{gap:3px 8px!important}
    #screen-pension [data-pcp-slot600="pension-eta"]>div:first-child>div:first-child>b{display:block;font-size:15px;line-height:1.3;color:#ffe08a!important}
    #screen-pension [data-pcp-slot600="pension-eta"]>div:first-child>div:first-child>span{display:block;color:#c7d4e8;font-size:12px;line-height:1.4}
    #screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-actions678]{margin:7px 8px 0!important;padding:7px 0 0!important;border-top:1px solid #ffffff22!important;gap:6px!important}
    #screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-actions678]::before{content:"现在可以做";flex:1 0 100%;font-size:11px;font-weight:800;letter-spacing:.04em;color:#83f2d2}
    #screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-actions678] button{min-height:38px!important;padding:6px 9px!important;font-size:12px!important;line-height:1.3!important}
    #screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-actions678] button[data-pcp-pen-ditto678],#screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-actions678] button[data-pcp-pen-fill678]{flex:1 1 46%!important;font-size:12.5px!important;font-weight:750!important}
    #screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-pair730]{display:block;margin:8px 8px 0!important;padding:8px 10px!important;border-left:3px solid #6de1ba!important;border-radius:0 8px 8px 0!important;background:#1b3a3c!important;color:#e8fff8!important;font-size:13px!important;line-height:1.5!important}
    #screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-pair730]::before{content:"当前结论";display:block;margin-bottom:2px;font-size:11px;font-weight:800;color:#83f2d2}
    #screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-preview678],#screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-shiny-preview679]{display:block;margin:5px 8px 0!important;padding:6px 9px!important;border:1px solid #ffffff14;border-radius:7px!important;background:#1d283b!important;color:#c8d6eb!important;font-size:11px!important;line-height:1.45!important}
    #screen-pension [data-pcp-slot600="pension-eta"]>[data-family-summary528]{display:block;margin:8px 8px 0!important;padding:7px 9px!important;border:1px solid #4e9d7c66;border-radius:8px;background:#18352f!important;color:#a7f3d0!important;font-size:12.5px!important;line-height:1.45!important}
    #screen-pension [data-pcp-slot600="pension-eta"]>[data-pen-family528]{display:block;margin:8px 8px 0!important;padding:7px 0 0!important;border-top:1px solid #ffffff1c;color:#dbe7f5!important;line-height:1.45!important}
    #screen-pension [data-pcp-slot600="pension-eta"]>[data-pen-family528]>b{display:block;margin-bottom:5px;color:#9ec5ff;font-size:12px;letter-spacing:.03em}
    #screen-pension [data-pcp-slot600="pension-eta"] [data-family528]{margin:5px 0!important;padding:8px 10px!important;border-left:3px solid #54cbb4!important;border-radius:8px;background:#1c2b3f!important;color:#dbe7f5!important}
    #screen-pension [data-pcp-slot600="pension-eta"] [data-family528]>b{color:#fff1c7;font-size:13px}
    #screen-pension [data-pcp-slot600="pension-eta"] [data-recipient528]{margin:6px 0 0!important;padding:6px 0 0!important;border-top:1px solid #ffffff14;color:#c8d6e8;font-size:12px;line-height:1.55}
    #screen-pension [data-pcp-slot600="pension-eta"] [data-recipient528]>b{color:#fff;font-size:12.5px}
    @media(max-width:480px){
      #screen-pension [data-pcp-slot600="pension-eta"]{margin:7px 8px 9px!important}
      #screen-pension [data-pcp-slot600="pension-eta"]>div:first-child{padding:8px 9px 6px}
      #screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-actions678] button{flex:1 1 100%!important}
      #screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-actions678] button[data-pcp-pen-ditto678],#screen-pension [data-pcp-slot600="pension-eta"]>[data-pcp-pen-actions678] button[data-pcp-pen-fill678]{flex-basis:100%!important}
    }
    @media(max-width:480px){#pcp-pichu{font-size:12px;padding:6px 8px;gap:4px}#screen-pension #pcp-pichu{margin:8px 8px 0}
      #pcp-pichu .pp-icon{width:34px;height:34px}#pcp-pichu .pp-top{gap:9px}
      #pcp-pichu .pp-serial{font-size:12px;margin-left:7px}#pcp-pichu .pp-name{font-size:13px}#pcp-pichu .pp-headline,#pcp-pichu .pp-duration{font-size:15px}}
  `;
  document.head.appendChild(sheet);
}

function card(state){
  style();
  const text=fields(state);
  const slot=name=>`<span class="pp-${name}">${text[name]}</span>`;
  return `<div id="pcp-pichu" data-pcp="pichu"${text.warning?'':' data-no-warn'} data-eta="${state.warning?'':state.eta??''}" role="group" aria-label="刺刺耳皮丘倒计时">
    <div class="pp-top"><div class="pp-icon"><img src="https://pokecatch-online.app/assets/pokemon/17201.png" alt=""></div>
      <div><span class="pp-name">刺刺耳皮丘</span>${slot('serial')}${slot('headline')}</div></div>
    <div class="pp-time">${slot('duration')}${slot('eta')}</div>
    ${slot('warning')}<details><summary>皮丘说明</summary><div>${slot('base')}${slot('hint')}</div></details></div>`;
}

function planner(snap,key,breed,parentsView){
  const state=plan(snap,key,parentsView), banner=card(state);
  if(state.target==null)return banner;
  return banner.replace('</details></div>',`
    <p class="sub">孵蛋槽 ${state.used}/${state.slots} · 百变怪${state.ditto?'已寄放':'未寄放'} · 皮卡丘/雷丘 ${state.parents} 只</p>
    <p>累计序号从 1 开始，包含下一颗。任务奖励蛋入槽也会推进总序号。满槽时产蛋进度最多保留一颗，树果会改变时间。</p>
    <details><summary>为什么可能没出</summary><p>游戏每窝只选一只亲本。选中皮卡丘或雷丘才判定 1% 的刺刺耳形态。异色百变怪在辅助位只提高新蛋的闪光率。卡片按蛋的入槽序号核对仍在槽的蛋及保留蛋序的皮丘，孵化顺序不影响判定。联网时以实际孵化结算为准。预读有账号风险。</p></details></details></div>`);
}

function penRa(lv){return Math.floor(.8*Math.pow(Math.max(1,lv),2.4)+10)}
function penCandyXp(lv){return Math.round(penRa(lv)*3)}
function penFamRoot(id,D){id=+id;
  // Mega shares family XP only. Small HUD datasets may omit species.
  const sp=D.species?.sp?.[id];
  if(sp?.m&&sp.b)id=+sp.b;
  else if(id>=70000&&id<80000)id=Math.floor((id-70000)/10);
  const from=(D.evo&&D.evo.from)||{};const seen=new Set();
  while(true){if(seen.has(id))return id;seen.add(id);const arr=from[id]||from[String(id)];if(!arr||!arr.length)return id;const p=+arr[0].from;if(!p||p===id)return id;id=p}}
function pensionEstimates(SNAP,D,lines=[]){
  const mons=SNAP.mons||[],pens=mons.filter(m=>m.w==='pension'&&!m.penSupport&&!m.lent&&!m.borrowed);
  const units=m=>{
    if(!SNAP.pen734)return m.s?10:1;
    const types=D.species?.sp?.[m.i]?.t||[];
    let bonus=0;
    for(const [targets,boost] of SNAP.pen734.xp)if(!targets||types.some(t=>targets.includes(t.toLowerCase())))bonus+=boost;
    return (m.s?5:1)*(1+bonus);
  };
  if(!pens.length)return [];
  const calc=globalThis.PCC,rules=calc?.pensionRules528?.(SNAP,D);
  const R=D.xp?.rem_r0,cycle=300000,groups=new Map(),roots=new Map();
  const need=(lv,rk)=>{
    if(rules)return calc.candyXpTo({l:lv,r:rk,x:0},lv+1,{mult:rules.mult,cap:100});
    if(!R||lv>=100)return null;
    return Math.max(1,Math.round((R[Math.max(5,lv)]-(R[lv+1]||0))*Math.pow(D.xp.rank_xp||1.5,rk)));
  };
  function groupKey(m){
    if(!roots.has(m.i))roots.set(m.i,penFamRoot(m.i,D));
    return roots.get(m.i)+':'+(SNAP.linkSide?m.link89===true?'to':m.link89===false?'from':'?':'all');
  }
  for(const m of pens){
    if(+m.i===132&&!SNAP.pen734)continue;
    const key=groupKey(m);
    if(!groups.has(key))groups.set(key,{pens:[],members:[],units:0,approx:!rules});
    const group=groups.get(key);
    group.pens.push(m);group.units+=units(m);
  }
  if(groups.size)for(const mon of mons){
    if(!mon||mon.l>=100||!mon.i||mon.lent||mon.borrowed)continue;
    const group=groups.get(groupKey(mon));
    if(!group)continue;
    const cap=rules?.capFor(mon)??100;
    if(mon.l>=cap)continue;
    const line=lines[mon.r||0];
    group.members.push({mon,cap,line,ms:null,capMs:null,nextMs:null,nextXp:null,levelMs:null,feedMs:line!=null&&mon.l>=line?0:null});
  }
  for(const [key,group] of groups){
    if(key.endsWith('?')||SNAP.linkSide&&!rules){
      group.unknown='联结归属待核';continue;
    }
    if(!R&&!rules){group.unknown='缺少经验表';continue}
    // A source fires on its own 5-minute clock, even at max level. At a tie
    // the game processes sources in deposit order. Apply XP and remove capped
    // members before the next source. Only skip cycles with no level change.
    const events=group.pens.map(m=>({at:cycle-Math.min(cycle-1,Math.max(0,Math.floor(+m.penCandy||0))),units:units(m)}))
      .sort((a,b)=>a.at-b.at);
    group.nextMs=events[0].at;
    let active=group.members.map(row=>({row,l:row.mon.l,r:row.mon.r||0,x:Math.max(0,row.mon.x||0),cost:need(row.mon.l,row.mon.r||0)}));
    let clock=0;
    while(active.length){
      let skip=Infinity;
      for(const a of active){
        const candy=penCandyXp(a.l);
        a.total=0;
        for(const e of events)a.total+=Math.round(candy*e.units/active.length);
        if(!clock){
          a.row.nextXp=Math.round(candy*events[0].units/active.length);
          a.row.nextMs=events[0].at;
          a.row.perCycle=a.total;
        }
        if(a.total>0)skip=Math.min(skip,Math.max(0,Math.ceil((a.cost-a.x)/a.total)-1));
      }
      if(!Number.isSafeInteger(skip)){group.unknown='等待经验同步';break}
      if(skip){
        for(const a of active)a.x+=skip*a.total;
        clock+=skip*cycle;
      }
      let advanced=false;
      for(const e of events){
        const at=clock+e.at;
        for(const a of active){
          a.x+=Math.round(penCandyXp(a.l)*e.units/active.length);
          while(a.l<a.row.cap&&a.x>=a.cost){
            a.x-=a.cost;a.l++;advanced=true;
            a.row.levelMs??=at;
            if(a.l===a.row.line)a.row.feedMs=at;
            if(a.l===a.row.cap){a.row.capMs=at;if(a.l===100)a.row.ms=at;break}
            a.cost=need(a.l,a.r);
          }
        }
        active=active.filter(a=>a.l<a.row.cap);
        if(!active.length)break;
      }
      if(!advanced){group.unknown='等待经验同步';break}
      clock+=cycle;
    }
  }
  return pens.map(mon=>{
    const line=lines[mon.r||0],base={mon,line,feedMs:line!=null&&mon.l>=line?0:null};
    if(+mon.i===132&&!SNAP.pen734)return {...base,status:'无家族糖'};
    const family=groups.get(groupKey(mon)),state=family.members.find(m=>m.mon===mon);
    const cap=rules?.capFor(mon)??100;
    const note='同族寄养 '+family.pens.length+' 只 · 每 5 分钟 '+(+family.units.toFixed(3))+' 点家族糖 · 当前 '+family.members.length+' 只分摊';
    if(mon.l>=cap)return {...base,family,note,status:mon.l>=100?'已满级':'已达当前上限'};
    if(!state||family.unknown)return {...base,family,note,status:family.unknown||'暂无家族糖产出'};
    return {...base,...state,family,note:note+' · 当前约 '+state.perCycle.toLocaleString('zh-CN')+' 经验/5 分钟'};
  });
}
PCP.pensionEstimates=pensionEstimates;
// An unrelated level or a fresh save timestamp cannot change family XP.
// Cache only immutable species ancestry, never a trainer's members.
const pensionRoots528=new WeakMap();
PCP.pensionKey528=(snap,D,pens)=>{
  let byId=pensionRoots528.get(D);
  if(!byId){byId=new Map();pensionRoots528.set(D,byId)}
  const root=id=>{
    if(!byId.has(id))byId.set(id,penFamRoot(id,D));
    return byId.get(id);
  };
  const active=new Set(pens.filter(m=>!m.penSupport&&(snap.pen734||+m.i!==132)).map(m=>root(m.i)));
  const rows=[];
  for(const m of snap.mons||[]){
    const pen=m.w==='pension';
    if(!pen&&(m.l>=100||!active.has(root(m.i))))continue;
    rows.push([m.u,m.i,pen,m.l,m.r,m.x,m.s,m.link89,m.towerRegion,!!m.lent,!!m.borrowed,!!m.penSupport,
      pen?(snap.eggTick||0)-(m.penCandy||0):null]);
  }
  return JSON.stringify(rows);
};

// A native acceleration berry can finish one egg. A hold can fill every free
// slot, up to four berries per callback. Do not wait for the animation to finish.
const minutes710={'berry-oran':5,'berry-pecha':15,'berry-sitrus':30};
function fruitRisk710(s,key,kind){
  const minutes=minutes710[kind];
  if(!minutes||!s?.seed||eggServerOn(s)||s.eggEstimated165||s.eggWait165||s.lockOnly||
     !Number.isSafeInteger(s.eggLaid)||s.eggLaid<0)return null;
  const room=Math.min(4,s.incubators||1)-(s.eggs?.length||0);
  const limit=s.pen734?.twin?room*2:room;
  if(room<=0||s.belue>=limit)return null;
  const seq=getSequence166(s,key);
  if(!seq?.masks.length)return null;
  // Disjoint intervals for a normal parent (mask 14) and a shiny one (8).
  const candidates=seq.masks.slice(0,limit);
  if(!candidates.some((m,i)=>i>=(s.belue||0)&&(m===14||m===8)))return null;
  const pen=(s.mons||[]).filter(m=>m.w==='pension'),parents=pensionParents207(s,pen);
  if(!parents.ditto||!parents.colors.length||!parents.verified)return null;
  // A manual acceleration can finish an egg before Shaymin's next feed.
  // Protect the active charges only when evaluating that immediate click.
  const plain=futureEggs207(s,seq,limit,parents,false);
  let nests=0;
  for(let i=0;i<plain.length;i++)if(!plain[i].twin&&++nests>room){plain.length=i;break}
  const boosted=futureEggs207({...s,belue:limit},seq,plain.length,parents,false);
  const at=plain.findIndex((x,i)=>!x.boost&&x.result===false&&boosted[i].result===true);
  if(at<0)return null;
  const elapsed=s.eggTick?Math.max(0,Date.now()-s.eggTick):0;
  const juice=s.pen734?.juice?s.pen734.jv:0;
  const now=(at===0||plain[at]?.twin&&at===1)&&(!Number.isFinite(s.eggProgress)||s.eggProgress*eggMs+elapsed+minutes*60000*(1+juice)>=eggMs);
  const stock=+s.items?.['belue-berry']||0;
  const context=JSON.stringify([s.seed.since,s.seed.id,stock,s.incubators,parents.ids,pen.map(m=>[m.u,m.i,m.s,m.noEgg,m.penSupport,m.r])]);
  const stamp=JSON.stringify([context,s.eggLaid,s.belue,room,kind,s.items?.[kind],s.pen734?.juice,juice]);
  return {now,stamp,stock,context};
}
// Never pause the game, mutate the save or auto-choose a parent.
function guard305(read,key,dead,fresh){
  let cachedTag='',hit=false,noticed='',dialog=null,permit=null,drag=null,hold=null,guardTag='',berryWatch=null;
  function next(s){
    if(!s?.seed||!key||s.lockOnly||s.johtoEgg183===false||s.eggEstimated165||!Number.isSafeInteger(s.eggLaid)||s.eggLaid<0)return '';
    const tag=(s.seed.since||'')+':'+(s.seed.id||'')+':'+s.eggLaid;
    if(tag!==cachedTag){cachedTag=tag;hit=PCP.mkRoll(key,s.seed.since,s.seed.id)('egg',s.eggLaid,2)<.01}
    return hit?tag:'';
  }
  const off=()=>dead()||document.hidden||window.__pcpPaused?.()||window.__pcpAFK?.();
  const pen=s=>s.mons?.filter(m=>m.w==='pension')||[];
  const risky=(s,p)=>{
    const pair=pensionParents207(s,p);
    return !pair.verified||pair.ids.some(id=>id!==25&&id!==26);
  };
  const close=()=>{const d=dialog;dialog=null;berryWatch=null;d?.close();d?.remove()};
  const dropDetached=()=>{if(dialog&&(!dialog.isConnected||!dialog.open))close()};
  function warn(s,action,reason,yes,berry=null){
    close();
    const d=dialog=document.createElement('dialog');
    const current=()=>dialog===d&&d.isConnected&&d.open;
    d.dataset.pcp=berry?'berry710':'guard305';guardTag=berry?berry.stamp:next(s);d.setAttribute('aria-labelledby','pcp-guard305-title');
    d.style.cssText='position:fixed;inset:0;margin:auto;width:min(340px,91vw);max-height:88dvh;box-sizing:border-box;padding:16px;border:2px solid #ffc75c;border-radius:16px;background:#15243b;color:#fff;font:500 15px/1.5 system-ui;text-align:left;overflow:auto;box-shadow:0 10px 50px #0009';
    const make=(tag,text,css)=>{const el=document.createElement(tag);el.textContent=text;el.style.cssText=css;d.append(el);return el};
    make('div',berry?'✨ 先喂靛莓果？':'⚠ 下一颗有机会出刺刺耳皮丘','color:#ffd16f;font-weight:800;font-size:17px').id='pcp-guard305-title';
    make('div','第 '+(s.eggLaid+1)+' 颗 · '+reason,'margin:9px 0');
    if(berry)make('div',berry.stock?'先给百变怪喂 1 颗靛莓果，再加速产蛋。还剩 '+berry.stock+' 颗。':'背包里没有靛莓果。可以先取消，补到果子后再加速。','color:#bfe9fe');
    else make('div',(s.pen734?.mult>1?'保留辅助位的异色百变怪，产蛋亲本只留皮卡丘或雷丘。':'只留一只百变怪，搭配皮卡丘或雷丘。')+(s.eggWait165?'待发奖励蛋也可能占用蛋序。':''),'color:#bfe9fe');
    if(yes)make('b',berry?'确定不喂靛莓果，直接产蛋吗？':'确定要错过这次机会吗？','display:block;margin-top:10px');
    const button=(txt,cb,style)=>{
      const el=make('button',txt,'display:block;box-sizing:border-box;width:100%;min-height:46px;margin-top:10px;border-radius:10px;font:inherit;cursor:pointer;'+style);
      el.type='button';el.onclick=e=>{e.stopPropagation();if(!current())return;close();cb?.()};return el;
    };
    const cancel=button(berry?'取消加速':yes?'取消，保留机会':'知道了，去调整',null,'background:#90e8d4;color:#0a2834;border:0;font-weight:800');
    if(yes)button('仍要'+action,yes,'background:transparent;color:#ffd4c6;border:1px solid #ba8175');
    d.onkeydown=e=>{if(e.key==='Escape'&&current()){e.preventDefault();e.stopPropagation();close()}};
    d.oncancel=e=>{e.preventDefault();if(current())close()};document.body.append(d);d.showModal();cancel.focus({preventScroll:true});
  }
  function refresh(){
    if(off()){stopHold();close();return}
    if(hold&&!document.querySelector('#screen-pension.active'))stopHold();
    dropDetached();
    if(dialog?.dataset.pcp==='berry710'){
      if(!document.querySelector('#screen-pension.active')||!berryWatch?.())close();
      return;
    }
    const s=read(),tag=next(s);
    if(dialog&&guardTag!==tag)close();
    // A new roster can make an informational warning obsolete without
    // advancing the serial. Never dismiss an action confirmation here.
    if(!tag||!s.mons||dialog&&!dialog.hasAttribute('data-notice880')||!dialog&&tag===noticed)return;
    const pair=pensionParents207(s);
    if(!s.eggWait165){
      const mixed=spikyLayers880(pair);
      const picked=s.client641&&!eggServerOn(s)&&mixed.includes(null)&&
        eligible880(PCP.mkRoll(key,s.seed.since,s.seed.id),s.eggLaid,mixed);
      if(!pair.ditto||pair.verified&&pair.ids.every(pichuParent880)||picked){
        if(dialog){close();noticed=''}
        return;
      }
    }
    if(dialog)return;
    noticed=tag;
    warn(s,'',s.eggWait165?'有奖励蛋在等空位。':'当前搭配可能让其他亲本占用这颗蛋。');
    dialog.setAttribute('data-notice880','');
  }
  function risk(el,s){
    const p=pen(s);
    if(el.matches('.pen-egg.ready,.pen-nest.ready')){
      if((s.eggs?.length||0)<(s.incubators||1))return;
      if(s.eggWait165||risky(s,p)&&p.some(m=>+m.i===132&&(!s.pen734||m.penSupport)))return ['孵化','腾出空位后，其他蛋可能马上占用这次机会。'];
      return;
    }
    const swap=el.matches('.pen-res,.pen-guest[data-take],button[data-put]'),picked=document.querySelector('#pen-grid .pc-cell.picked[data-uid]');
    if(swap&&!picked||!swap&&el===picked)return;
    const uid=(swap?picked:el).dataset.uid,m=s.mons?.find(x=>String(x.u)===uid);
    if(!m)return ['寄放','还没有读到这只宝可梦的资料。',uid];
    const rest=swap?p.filter(x=>String(x.u)!==el.dataset.uid):p;
    const after=[...rest,m],why=layerBlock730(s,m,after);
    if(![132,25,26].includes(+m.i)&&(!why||why.endsWith('待核'))||
       (+m.i===132||swap&&!risky(s,p))&&risky(s,after))
      return [swap?'替换':'寄放','这次操作可能让其他亲本占用这颗蛋。',uid,m.i];
  }
  function stopHold(){
    if(hold)clearTimeout(hold.timer);
    hold=null;
  }
  function once(el){
    permit=el;try{el.click()}finally{permit=null}
  }
  function guardBerry(e,el){
    if(e.type==='pointerdown'&&e.button!==0)return;
    dropDetached();
    const kind=el.dataset.berry;
    const readEgg=job=>fresh?fresh(true,job):read();
    const s=readEgg(),first=fruitRisk710(s,key,kind);
    if(!first&&!hold&&!dialog)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(dialog||hold||!first)return;
    const panel=el.closest('#screen-pension.active');
    const button=()=>!off()&&panel.isConnected&&panel.classList.contains('active')&&
      panel.querySelector('#pen-berries button[data-berry="'+kind+'"]:not(:disabled)');
    const check=(snap,risk)=>{
      if(!risk?.now)return false;
      stopHold();
      const valid=()=>{
        const target=button(),latest=target&&fruitRisk710(readEgg(),key,kind);
        return latest?.now&&latest.stamp===risk.stamp?target:null;
      };
      warn(snap,'直接产蛋','按当前亲本推算，用靛莓果才会闪。现在加速就会错过。',()=>{
        const target=valid();
        if(target)once(target);
      },risk);
      // An intervening save can revoke a prompt even if the old counts return.
      // DOM-only updates don't require another read.
      let seen=read();
      berryWatch=()=>{
        const next=read();
        if(next===seen)return true;
        seen=next;
        return !!valid();
      };
      return true;
    };
    if(check(s,first))return;
    // Keep native taps and hold speed. Only take over when a hold can cross
    // an unprotected egg. Each repeat requires the previous native receipt.
    if(e.type!=='pointerdown'){if(!e.detail)once(el);return}
    const job=hold={id:e.pointerId,timer:0};
    let last=s,delay=380,batch=1,fast=0;
    const repeat=()=>{
      if(hold!==job)return;
      for(let i=0;i<batch&&hold===job;i++){
        const b=button(),v=readEgg(job);
        const delta=v?.eggLaid-last.eggLaid;
        const twin=delta===2&&last.pen734?.twin&&v.eggs?.at(-1)?.two?.k===last.eggLaid+1;
        if(!b||!v||v.items?.[kind]!==last.items?.[kind]-1||!(delta===0||delta===1||twin)||
           v.eggs?.length!==last.eggs?.length+(twin?1:delta)||v.belue!==Math.max(0,last.belue-delta)||dialog){stopHold();return}
        const risk=fruitRisk710(v,key,kind);
        // The original hold only takes over if a protected egg is in reach.
        // Losing that prediction or changing parents/owner invalidates the gesture.
        if(!risk||risk.context!==first.context){stopHold();return}
        if(check(v,risk))return;
        last=v;once(b);
      }
      delay=Math.max(50,delay*.75);
      if(delay===50&&++fast%8===0)batch=Math.min(4,batch+1);
      if(hold===job)job.timer=setTimeout(repeat,delay);
    };
    once(el);
    if(hold===job&&e.isTrusted)job.timer=setTimeout(repeat,delay);else stopHold();
  }
  function intercept(e){
    if(permit===e.target&&e.type==='click'){permit=null;return}
    const berry=e.target?.closest?.('#screen-pension.active #pen-berries button[data-berry]');
    if(berry&&!berry.disabled&&!off())return guardBerry(e,berry);
    const el=e.target?.closest?.('#pen-grid .pc-cell[data-uid],#pen-res .pen-res[data-uid],#pen-res .pen-guest[data-take],#pen-res button[data-put],#pen-eggs .pen-egg.ready[data-egg],#pen-eggs .pen-nest.ready[data-egg]');
    if(!el||!el.closest('#screen-pension.active')||off()||el.disabled||e.target.closest('.tip-host')||el.classList.contains('ug-out'))return;
    const s=fresh?.()||read(),tag=next(s);if(!tag)return;
    const r=risk(el,s);if(!r)return;
    if(e.type==='pointerdown'){
      if(!el.matches('.pc-cell'))return;
      // The game commits drag swaps outside its click handler. Keep touch scrolling and taps.
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,tag};e.stopImmediatePropagation();return;
    }
    e.preventDefault();e.stopImmediatePropagation();noticed=tag;
    const uid=el.dataset.uid||el.dataset.egg,stamp=JSON.stringify(r);
    warn(s,r[0],r[1],()=>{
      if(off()||!el.isConnected||!el.closest('#screen-pension.active')||uid!==(el.dataset.uid||el.dataset.egg))return;
      const now=fresh?.()||read();
      if(next(now)!==tag||JSON.stringify(risk(el,now))!==stamp)return;
      permit=el;try{el.click()}finally{permit=null}
    });
  }
  function up(e){
    if(hold?.id===e.pointerId)stopHold();
    const a=drag;drag=null;
    if(!a||a.id!==e.pointerId||off()||Math.hypot(a.x-e.clientX,a.y-e.clientY)<10)return;
    if(!document.elementFromPoint(e.clientX,e.clientY)?.closest('#pen-res'))return;
    const s=read();if(next(s)===a.tag)warn(s,'','已拦住拖放。如要继续，请点选寄放并确认。');
  }
  const handlers={click:intercept,pointerdown:intercept,pointerup:up,pointercancel:()=>{drag=null;stopHold()},blur:e=>{if(e.target===window)stopHold()},pagehide:()=>{drag=null;stopHold();close()}};
  for(const [type,fn] of Object.entries(handlers))window.addEventListener(type,fn,true);
  return ()=>{if(dead())for(const [type,fn] of Object.entries(handlers))window.removeEventListener(type,fn,true);refresh()};
}
function mount(getSnapshot,key,dead,fresh){
  const check305=guard305(getSnapshot,key,dead,fresh);
  let screen,panel,eggs,owner,eggSnap,stamp,grid,lastNativeSlots,marked566=false;
  const clearMarks=()=>{if(!marked566)return;marked566=false;for(const el of panel?.querySelectorAll('[data-pcp-egg-mark],[data-pcp-egg-shiny]')||[]){el.removeAttribute('data-pcp-egg-mark');el.removeAttribute('data-pcp-egg-shiny')}};
  function clearEggs(){eggs?.remove();eggs=null;stamp='';eggSnap=null;screen?.removeAttribute('data-pcp-eggs171')}
  function showEggs(snap,top,nativeSlots){
    const account=JSON.stringify([snap.seed?.id,snap.seed?.since,eggServerOn(snap)]);
    const sameOwner=owner===account;
    if(eggs?.isConnected&&eggs.parentElement===panel&&eggSnap===snap&&lastNativeSlots===nativeSlots)return;
    if(lastNativeSlots!==nativeSlots){stamp='';lastNativeSlots=nativeSlots}
    // Keep the next egg visible, defer the full prediction table while
    // the native PC is on this page. Re-rendering respects manual expansion.
    const wasOpen=sameOwner&&eggs?.isConnected?eggs.open:!screen?.querySelector('#pen-pc');
    const expanded=sameOwner&&eggs?.querySelector('[data-compare300]')?.open;
    const moreOpen=sameOwner&&eggs?.querySelector('[data-rare303]')?.open;
    const listOpen=sameOwner&&eggs?.querySelector('details[data-egg-sequence]')?.open;
    if(!eggs?.isConnected||eggs.parentElement!==panel){
      clearEggs();
      panel.querySelector('[data-pcp="eggs171"]')?.remove();
      eggs=document.createElement('details');
      eggs.dataset.pcp='eggs171';
      eggs.style.cssText='flex:none;grid-column:1/-1;min-width:0;max-width:100%;box-sizing:border-box;margin:4px 8px;padding:4px 8px;background:var(--panel,var(--card,#13233d));border:1px solid var(--line,#375576);border-radius:9px;color:var(--text,#e5f1ff);font:inherit;font-size:12px;line-height:1.4;overflow-wrap:anywhere;text-align:left';
      const summary=document.createElement('summary');summary.style.cssText='cursor:pointer;min-height:36px;box-sizing:border-box;padding:8px 0';
      const content=document.createElement('div');content.dataset.eggContent='';
      eggs.append(summary,content);
      eggs.addEventListener('click',e=>e.stopPropagation());
      eggs.addEventListener('toggle',e=>{if(e.target===eggs&&eggs.open){eggSnap=null;refresh()}});
      panel.append(eggs);eggs.open=!!wasOpen;
    }
    screen?.setAttribute('data-pcp-eggs171','');
    const label=eggAdvice300(snap,key).replace(/ · 下一颗 #\d+$/,'')
      .replace('下一颗待确认 · 请只寄放一只百变怪','下一颗待确认 · 需一只百变怪');
    const summary=eggs.firstElementChild;
    const counts=spikyStatus527(snap);
    if(summary.textContent!==label+counts){
      const badge=document.createElement('span');
      badge.dataset.short527='';badge.textContent=counts;
      summary.replaceChildren(label,badge);
    }
    owner=account;eggSnap=snap;
    if(!sameOwner){eggs.open=wasOpen;stamp='';eggs.lastElementChild.replaceChildren()}
    if(!eggs.open&&!wasOpen)return;
    const sig=JSON.stringify([account,counts,snap.eggLaid,snap.eggEstimated165,!!snap.eggWait165,snap.belue,snap.items?.['belue-berry'],snap.johtoEgg183,snap.incubators,moreOpen?Math.floor((snap.eggProgress||0)*240):0,!!snap.lockOnly,snap.pen734,nativeSlotMemo208?.snap===snap?nativeSlotMemo208.parents:pensionParents207(snap),
      moreOpen?PCP.dittoCompare880?.(snap):0,
      (snap.eggs||[]).map(e=>[e.uid,e.id,e.k,e.sp,e.bx,e.known,e.shiny,e.hatchAt,e.sd,e.two,e.hl])]);
    if(stamp===sig)return;
    const openNested578=new Set([...eggs.querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent?.trim()).filter(Boolean));
    const html=eggTable166(snap,key,true,nativeSlots,counts);
    eggs.lastElementChild.innerHTML=html||'等待训练家和蛋序同步';
    if(expanded){const d=eggs.querySelector('[data-compare300]');if(d)d.open=true}
    const list=eggs.querySelector('details[data-egg-sequence]');
    if(list){
      const source=sequence166,current=current446(snap,source), enabled=snap.johtoEgg183!==false;
      const fill=()=>{if(!list.querySelector('table'))list.insertAdjacentHTML('beforeend',eggGrid173(source,enabled,8,24,current))};
      list.querySelector('summary').addEventListener('click',fill,{once:true});
      list.addEventListener('toggle',()=>{if(list.open)fill()});
      if(listOpen){fill();list.open=true}
    }
    const more=eggs.querySelector('[data-rare303]');
    if(more){
      const fill=()=>{
        if(more.childElementCount!==1)return;
        const pair=nativeSlotMemo208?.snap===eggSnap?nativeSlotMemo208.parents:pensionParents207(eggSnap);
        more.insertAdjacentHTML('beforeend',card(plan(eggSnap,key,pair))+spiky183(eggSnap,key,pair));
      };
      more.ontoggle=()=>{if(more.open)fill()};
      if(moreOpen){fill();more.open=true}
    }
    if(openNested578.size){
      for(const d of eggs.querySelectorAll('details')){
        const t=d.querySelector('summary')?.textContent?.trim();
        if(t&&openNested578.has(t))d.open=true;
      }
    }
    stamp=sig;
  }
  const observer=new MutationObserver(records=>{
    // The game recreates the grid below a wrapper. Ignore unrelated countdown ticks.
    if(!grid?.isConnected||records.some(r=>r.target===screen||r.target===screen?.parentElement||r.target===panel||grid.contains(r.target)&&(!r.attributeName?.startsWith('data-pcp-')||!r.target.hasAttribute(r.attributeName))))refresh();
  });
  function bind(){
    observer.disconnect();
    screen=document.getElementById('screen-pension');
    panel=screen?.querySelector('.pen-panel');
    if(!screen){observer.observe(document.querySelector('main')||document.body,{childList:true});return}
    observer.observe(screen.parentElement,{childList:true});
    observer.observe(screen,{attributes:true,attributeFilter:['class'],childList:true});
    if(panel)observer.observe(panel,{childList:true});
    grid=panel?.querySelector('#pen-eggs');
    for(let parent=grid?.parentElement;parent&&parent!==panel;parent=parent.parentElement)observer.observe(parent,{childList:true});
    if(panel&&!grid)observer.observe(panel,{childList:true,subtree:true});
    if(grid)observer.observe(grid,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-egg','data-pcp-egg-mark','data-pcp-egg-shiny']});
  }
  function refresh(){
    check305();
    if(dead()||window.__pcpAFK?.()){clearMarks();clearEggs();observer.disconnect();screen=panel=null;return}
    if(document.hidden)return;
    if(!screen?.isConnected||!panel?.isConnected)bind();
    if(!panel||!screen.classList.contains('active')||window.__pcpPaused?.()){
      clearMarks();clearEggs();return;
    }
    const top=panel.querySelector('.pen-top');
    if(!top){clearMarks();clearEggs();return}
    const snap=getSnapshot();
    if(!snap){clearMarks();clearEggs();return}
    if(grid!==panel.querySelector('#pen-eggs'))bind();
    style();const nativeSlots=markNativeSlots208(panel,snap,key);if(nativeSlots)marked566=true;
    showEggs(snap,top,nativeSlots);
    const countdown=eggs.querySelector('#pcp-pichu');
    if(countdown)updateCountdown(countdown);
  }
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pcp-pause',refresh);window.addEventListener('pcp-afk',refresh);
  refresh();
  return refresh;
}

// 0.6.251 SOLO. Stored results have priority over projections.
let sequence166;
function marks303(seq){
  return seq.special303??=seq.masks.map((_,i)=>seq.roll('egg',seq.start+i,2)<.01);
}
function eggGrid173(seq,enabled,from,to,current){
  const key='table'+from+enabled;
  const status=current.slice(from,to).map(x=>(x.twin?'t':x.otherParent?'o':'')+(x.result===null?'?'+(x.why||''):x.result?'1':'0')).join('|');
  if(seq[key]?.status===status)return seq[key].html;
  const rows=seq.masks.slice(from,to).map((mask,j)=>{
    const i=from+j,rare=enabled&&!current[i].twin&&!current[i].otherParent&&marks303(seq)[i];
    const value=current[i].result;
    const forecast='<small style="display:block" data-current446="'+(value===null?'unknown':value?'shiny':'normal')+'">'+(current[i].twin?'同窝 · ':'')+(value===null?(current[i].why||'待核'):value?'预计闪':'预计普')+'</small>';
    const cells=[1,2,4,8].map(bit=>'<td'+(mask&bit?' style="background:#165145;color:#ffed9a;font-weight:bold"':'')+'>'+(mask&bit?'✨':'普')+'</td>').join('');
    return '<tr data-order303="'+(i+1)+'"'+(current[i].twin?' data-twin767="second"':current[i+1]?.twin?' data-twin767="first"':'')+(rare?' data-pichu303 style="outline:2px solid #f4c63f;outline-offset:-1px;border-radius:12px;background:#f4c63f22"':'')+'><td style="overflow-wrap:anywhere;white-space:normal">'+'#'+(seq.start+i+1)+forecast+(rare?'<b style="display:inline-block;border-radius:20px;background:#ffdb61;color:#443000;padding:1px 5px">皮丘</b>':'')+'</td>'+cells+'</tr>';
  }).join('');
  const html='<table data-rta="1" data-egg-grid767 style="color:inherit;table-layout:fixed;width:100%;font-size:13px;text-align:center;border-spacing:0 3px"><tr><th style="width:31%" aria-label="未产蛋的序号和预测">未产蛋</th><th>普通</th><th>普＋</th><th>闪亲</th><th>闪＋</th></tr>'+rows+'</table>';
  seq[key]={status,html};return html;
}
// Cache only serials and rolls. Re-apply actual berry charges and parents on each render.
let opportunities183;
const timelineMemo207=[];
function timeline183(s,key,layers,visibleOnly=false,compareMult=0){
  if(eggServerOn(s))return null;
  layers??=spikyLayers880(pensionParents207(s));
  const start=s.eggLaid,seed=s.seed;
  if(!key||!seed||!Number.isSafeInteger(start)||start<0||start>Number.MAX_SAFE_INTEGER-100000)return null;
  const mixed=layers.includes(null)?layers:null;
  const automatic=automaticBelue741(s,s.pen734?.twin&&getSequence166(s,key)?.roll,layers.length?undefined:{ids:[25]});
  const slot=layers.length?0:1;
  const memoKey=JSON.stringify([key,seed.since,seed.id,start,s.belue,automatic,s.eggProgress,layers,s.pen734?.mult,s.pen734?.twin,visibleOnly,compareMult]);
  if(timelineMemo207[slot]?.key===memoKey)return timelineMemo207[slot].result;
  const tag=JSON.stringify([key,seed.since,seed.id]);
  let c=opportunities183;
  if(!c||c.tag!==tag||start<c.start||start>c.end){
    c=opportunities183={tag,start,end:start,hits:[],roll:PCP.mkRoll(key,seed.since,seed.id)};
  }
  if(start>c.start){c.start=start;c.hits=c.hits.filter(x=>x.k>=start)}
  const forms=[],stars=[],fruit=[];
  let compared=null;
  const progress=Math.min(1,Math.max(0,Number(s.eggProgress)||0));
  // The UI lists the first three opportunities with or without a berry.
  // The full forecast also supplies three hits under the actual berry schedule.
  for(let i=0;(visibleOnly?fruit:stars).length<3||forms.length<3||compareMult&&!compared;i++){
    if(i===c.hits.length){
      while(c.end<start+100000){
        const k=c.end++;
        if(c.roll('egg',k,2)<.01){
          c.hits.push({k,v:c.roll('egg',k,0)});break;
        }
      }
    }
    const hit=c.hits[i];if(!hit||hit.k>=start+100000)break;
    const {k,v}=hit,count=k-start+1;
    const parent=!layers.length?true:layers.length===1?layers[0]:layers[Math.floor((hit.pick??=c.roll('egg',k,1))*layers.length)];
    if(parent===null||second734(c.roll,start,k,s.pen734?.twin,mixed))continue;
    const base=parent?1/16:1/512,rate=base*(s.pen734?.mult||1);
    // The helper only changes the colour threshold. Use the exact same
    // selected parent, form, twin schedule and optional berry in both cases.
    const autoFruit=autoCovers741(automatic,count),bx=count<=s.belue||autoFruit;
    if(compareMult&&!compared&&v<2*base*compareMult)compared={k,natural:v<base*compareMult,bx,autoFruit};
    const natural=v<rate,boost=v<2*rate;
    const row={k,count,parent,bx,natural,shiny:bx?boost:natural,boost,ms:Math.round((count-progress)*eggMs)};
    if(autoFruit)row.autoFruit=true;
    if(boost&&v>=(natural?base:2*base))row.needsHelper=true;
    if(forms.length<3)forms.push(row);
    if(row.shiny&&stars.length<3)stars.push(row);
    if(row.boost&&fruit.length<3)fruit.push(row);
  }
  const result={forms,stars,fruit,assumed:!layers.length};
  if(compareMult)result.compared=compared;
  timelineMemo207[slot]={key:memoKey,result};return result;
}
function dittoImpact880(t,mult){
  if(!mult)return '';
  const plain=mult===1?t.compared:t.fruit[0],aided=mult===1?t.fruit[0]:t.compared;
  const label=mult===1?'当前辅助':'加入异色百变怪辅助（×'+mult+'）';
  if(!aided)return '';
  const change=!plain?'无加成时未来 10 万颗内未找到，加成后最早是 #'+(aided.k+1):
    plain.k===aided.k?'最早仍是 #'+(aided.k+1):
    '最早从 #'+(plain.k+1)+' 提前到 #'+(aided.k+1)+'，少等 '+(plain.k-aided.k)+' 颗';
  const fruit=aided.natural?(plain&&!plain.natural&&aided.k===plain.k?'，加成后不用靛莓果也能闪':''):
    aided.autoFruit?'，等谢米喂靛莓果':aided.bx?'，已含靛莓果':'，这颗要用靛莓果';
  return '<div data-ditto880 style="color:#ffdf83">'+label+' · 按需喂果，闪光刺刺耳'+change+fruit+'。</div>';
}
function spiky183(s,key,pair){
  if(eggServerOn(s))return '';
  if(s.johtoEgg183===false)return '<div>刺刺耳皮丘 · 先开放城都，当前亲本产出皮卡丘。</div>';
  const layers=spikyLayers880(pair||pensionParents207(s)),mixed=layers.includes(null);
  const compare=layers.length&&PCP.dittoCompare880?.(s)||0;
  const t=timeline183(s,key,layers,true,compare);if(!t)return '';
  const blocked=(s.eggs||[]).length>=(s.incubators||1);
  const render=(x,i,label,kind)=>'<div'+(kind?' data-spiky457="'+kind+'"':'')+' style="margin:3px 0">第 '+(i+1)+' 只 · #'+(x.k+1)+' · 还差 '+x.count+' 颗 · '+label+
    (s.pen734?.twin||s.pen734?.autoFruit?'<br><small>双蛋或自动用果会改变时间</small>':'<br><small>产蛋 '+durationText(x.ms)+' · 可孵 '+durationText(x.ms+(s.pen734?.hatch||240)*60000)+'</small>')+'</div>';
  const form=(x,i)=>render(x,i,x.shiny?(x.autoFruit&&!x.natural?'✨ 等谢米喂果后可闪':x.bx?'✨ 闪光（已含果）':'✨ 闪光'):x.boost?'普通色，产前用靛莓果可闪':'普通色');
  // fruit 已按蛋序包含自然闪和果效闪，每颗只入列一次。
  const opportunity=(x,i)=>{
    const need=x.needsHelper?'保留异色百变怪辅助，':'';
    if(x.natural)return render(x,i,x.needsHelper?'✨ 辅助加成后闪，无需喂果':'✨ 自然闪','natural');
    if(x.autoFruit)return render(x,i,need+'等谢米喂靛莓果后可闪','auto');
    return x.shiny?render(x,i,'✨ '+need+'已生效的靛莓果加成才闪','active'):render(x,i,need+'产蛋前用靛莓果可闪','needed');
  };
  const x=s.pen734;
  const helper=x?.mult>1?'异色百变怪辅助 · 新蛋闪光率 ×'+x.mult:
    x?.lay?.shiny?'异色百变怪在产蛋位不加成，移到辅助位才生效':'';
  const alternate=mixed?timeline183(s,key,[],true):null;
  return '<div style="border-top:1px solid #486078;margin-top:7px;padding-top:6px;line-height:1.5;overflow-wrap:anywhere"><b style="color:#ffe28a">刺刺耳皮丘 · 后续 3 次形态机会</b>'+
    (helper?'<div data-spiky880 style="color:#97f1da">'+helper+'。形态概率仍为 1%。</div>':'')+
    dittoImpact880(t,compare)+
    '<div>'+(t.assumed?'条件推演 · 仅放闪光雷丘或闪光皮卡丘和一只百变怪':mixed?'按当前混养顺序，已排除其他亲本产的蛋':'按当前寄放顺序和亲本闪色')+' · 计入已生效靛莓果</div>'+
    (blocked?'<div>槽已满，腾位后重新计时。</div>':'')+
    (s.eggEstimated165||s.eggWait165?'<div>蛋序待核实，以下仅为假设。</div>':'')+
    t.forms.map(form).join('')+'<b style="color:#97f1da">✨ 接下来能闪的刺刺耳</b>'+
    t.fruit.map(opportunity).join('')+(t.fruit.length<3?'<div>未来 10 万颗内只找到 '+t.fruit.length+' 次。</div>':'')+
    (alternate?'<details data-alt880><summary>如果只留闪光皮卡丘或雷丘</summary>保留百变怪和当前辅助。'+alternate.forms.map(form).join('')+
      '<b>换亲本后能闪的刺刺耳</b>'+alternate.fruit.map(opportunity).join('')+'</details>':'')+'</div>';
}

// 0.6.354 canLay, including NO_EGG families and legendary forms. Phione
// and Manaphy are explicit exceptions. The egg overlay runs before species
// data loads. Check this small lookup against all species in pen730.official.
const penNoEgg207=new Set([
  137,233,474,556,707,17201,90025,90125,90225,
  144,145,146,150,151,243,244,245,249,250,251,377,378,379,380,381,382,383,384,385,386,
  480,481,482,483,484,485,486,487,488,491,492,493,494,638,639,640,641,642,643,644,645,646,647,648,649,
  716,717,718,719,720,721,38601,38602,38603,48701,49201,64101,64201,64501,64601,64602,64801,64901,
  64902,64903,64904,71501,71502,72001,73801,73811,73821,73831,73841,77191
]);
for(let id=49301;id<=49317;id++)penNoEgg207.add(id);
// Other known forms. Leave new, unverified IDs undetermined.
const penForms730=new Set([
  35101,35102,35103,41201,41202,41301,41302,42101,42201,42301,47901,47902,47903,47904,47905,
  52101,55001,55501,58501,58502,58503,58601,58602,58603,59201,59301,66801,66901,66902,66903,
  66904,67001,67002,67003,67004,67101,67102,67103,67104,67801,68101,70031,70061,70062,70091,
  70151,70181,70651,70801,70941,71001,71002,71003,71101,71102,71103,71151,71271,71301,71421,
  71811,72081,72121,72141,72291,72481,72541,72571,72601,72821,73021,73031,73061,73081,73101,
  73191,73231,73341,73541,73591,73621,73731,73761,74281,74451,74481,74601,74751,75311
]);
for(const [first,last] of [[20101,20127],[66601,66619],[67601,67609]])
  for(let id=first;id<=last;id++)penForms730.add(id);
const questEgg730={442:'spiritomb',479:'rotom-tv',47901:'rotom-heat',47902:'rotom-wash',
  47903:'rotom-frost',47904:'rotom-fan',47905:'rotom-mow'};
function layerBlock730(s,m,pen){
  const id=+m.i;
  if(m.noEgg||penNoEgg207.has(id))return '不能产蛋';
  if(!(Number.isInteger(id)&&id>0&&id<=721)&&!penForms730.has(id))return '待核';
  const gift=questEgg730[id];
  if(gift){
    if(!s.wildGifts)return '任务待核';
    if(!s.wildGifts[gift]||id>479&&!s.wildGifts['rotom-tv'])return '任务未完成';
  }
  // Audino waits for its own stone only in a mixed, post-league nursery.
  if((id===531||id===75311)&&pen.some(other=>other!==m&&+other.i!==132)){
    const stones=s.mega?.[m.s?'s':'g'];
    if(!stones?.audinite){
      if(!s.story||!PCP.kalosMegaOpen633)return '待核';
      if(PCP.kalosMegaOpen633(s))return stones?'照料中':'待核';
    }
  }
  return '';
}
function pensionParents207(s,pen=(s.mons||[]).filter(m=>m.w==='pension')){
  const ids=[],colors=[],blocked=[];
  const support=s.pen734?.aid.find(a=>a.id===132)||s.pen734?.lay;
  let ditto=support?1:0,pairShiny=!!support?.shiny&&support!==s.pen734?.lay,verified=true;
  if(s.pen734)pen=pen.filter(m=>!m.penSupport);
  for(const m of pen){
    // The first Ditto pairs even if it has noEgg. Later ones are normal candidates.
    if(!s.pen734&&+m.i===132&&++ditto===1){pairShiny=!!m.s;continue}
    const why=layerBlock730(s,m,pen);
    if(why){
      if(why.endsWith('待核'))verified=false;
      blocked.push([+m.i,why]);continue;
    }
    ids.push(+m.i);colors.push(!!m.s);
  }
  const questOnly=!ids.length&&blocked.some(([,reason])=>reason.startsWith('任务'));
  return {ditto,pairShiny,ids,colors,blocked,verified,questOnly};
}
// In 0.6.41 a laying Ditto leaves room for both Shaymin and a twin helper.
// Both eggs are laid at once. After this nest the 240-minute interval is
// long enough for two charges. No need to replay the entire feeding clock.
function twinNest836(s,roll,k,parent){
  return !!s.pen734?.twin&&roll('two',k,0)*100<s.pen734.twin&&
    !(s.johtoEgg183!==false&&[25,26].includes(parent)&&roll('egg',k,2)<.01);
}
function automaticBelue741(s,roll,parents){
  const x=s.pen734,from=x?.autoBelueFrom;
  if(!from||!x.lay&&!x.aid.some(m=>m.id===132))return null;
  const stock=Math.max(0,Math.floor(+s.items?.['belue-berry']||0));
  if(!stock)return null;
  let first=Math.max(from,(+s.belue||0)+1),gap=0;
  if(roll&&x.twin&&first<=2&&(from===2||x.oneFeed&&!s.belue&&stock>1)){
    const ids=(parents||pensionParents207(s)).ids;
    const id=ids[Math.floor(roll('egg',s.eggLaid,1)*ids.length)];
    if(twinNest836(s,roll,s.eggLaid,id)){
      if(from===2)first=3;
      else gap=2;
    }
  }
  return {first,last:first+stock-1+Number(!!gap),gap};
}
function autoCovers741(range,n){return !!range&&n>=range.first&&n<=range.last&&n!==range.gap}
function firstEggs749(s,windows,key){
  const roll=s.pen734?.twin&&s.pen734.autoBelueFrom&&getSequence166(s,key)?.roll;
  const auto=automaticBelue741(s,roll);
  const skip=auto?.gap||auto?.first-1;
  const later=skip&&(windows[1]<=skip||windows[3]<=skip)
    ?PCP.eggWindows({...s,eggLaid:s.eggLaid+skip}):null;
  return [0,2].map(k=>{
    const first=windows[k+1],covered=n=>n<=s.belue||autoCovers741(auto,n);
    const fruit=later&&first<=skip&&!covered(first)?later[k+1]&&later[k+1]+skip:first;
    return fruit&&(!windows[k]||fruit<windows[k])&&covered(fruit)?fruit:windows[k];
  });
}
function futureEggs207(s,seq,count=4,p=pensionParents207(s),useAuto=true){
  if(eggServerOn(s))return Array.from({length:Math.min(count,24)},(_,i)=>({n:i+1,result:null,why:'待核'}));
  const missing=!p.ditto&&!p.colors.length?'未放亲本':!p.ditto?'缺百变怪':p.questOnly?'任务蛋':
    !p.verified?'亲本未定':!p.colors.length?'缺亲本':'';
  const known=!missing&&!s.eggEstimated165&&!s.eggWait165&&!s.lockOnly;
  const automatic=known&&useAuto&&automaticBelue741(s,seq.roll,p);
  const mixed=known&&s.johtoEgg183!==false&&p.ids.some(pichuParent880)&&!p.ids.every(pichuParent880);
  let second=null;
  return seq.masks.slice(0,count).map((mask,i)=>{
    const autoFruit=autoCovers741(automatic,i+1);
    const boost=autoFruit||i<Math.max(0,+s.belue||0),normal=!!(mask&(boost?2:1)),shiny=!!(mask&(boost?8:4));
    let result=null,parentIndex;
    const twin=second!==null;
    if(known){
      // Colour only needs a pick for intermediate masks. Mixed families
      // also need it at possible special forms, even when colours agree.
      if(!s.pen734?.twin&&(mask===0||mask===15)&&!(mixed&&marks303(seq)[i]))result=normal;
      else{
        const picks=seq.picks730??=[];
        parentIndex=second??(p.colors.length===1?0:Math.floor((picks[i]??=seq.roll('egg',seq.start+i,1))*p.colors.length));
        result=p.colors[parentIndex]?shiny:normal;
        second=null;
        if(!twin&&twinNest836(s,seq.roll,seq.start+i,p.ids[parentIndex]))second=parentIndex;
      }
    }
    const why=result!==null?'':s.eggWait165?'奖励蛋排队':s.eggEstimated165||s.lockOnly?'等蛋序':missing||'亲本未定';
    const other=mixed&&parentIndex!=null&&!pichuParent880(p.ids[parentIndex]);
    return {n:i+1,result,why,boost,normal,shiny,parentIndex,...(other?{otherParent:true}:{}),...(twin?{twin:true}:{}),...(autoFruit?{autoFruit:true}:{})};
  });
}
function parentHint518(why){
  return ({'未放亲本':'请寄放一只百变怪和一只可生蛋的亲本','缺百变怪':'还缺一只百变怪',
    '缺亲本':'再寄放一只可生蛋的亲本','任务蛋':'任务蛋需先确认任务条件',
    '亲本未定':'产蛋资格待确认'})[why]||'';
}
function current446(s,seq){
  const memo=nativeSlotMemo208;
  return memo?.snap===s&&memo.seq===seq?memo.upcoming:futureEggs207(s,seq,24);
}
// Build one read-only view per paint, shared by the summary and the full
// forecast. Do not carry a parent or a berry decision to the next save.
function eggView767(s,key){
  if(eggServerOn(s)||s.lockOnly||s.eggWait165||s.eggEstimated165)return null;
  const seq=getSequence166(s,key);
  if(!seq?.masks.length)return null;
  const memo=nativeSlotMemo208;
  if(memo?.snap===s&&memo.seq===seq)return memo;
  const parents=pensionParents207(s);
  return {snap:s,seq,parents,upcoming:futureEggs207(s,seq,24,parents)};
}
function berryHelps767(x,mask,parents){
  return !x.boost&&x.result===false&&!!(mask&(parents.colors[x.parentIndex]?8:2));
}
function clutch767(view){
  if(!view||view.upcoming[0]?.result==null)return '';
  const {snap:s,seq,parents,upcoming:rows}=view;
  const two=!!rows[1]?.twin,count=two?2:1;
  const charges=Math.max(0,+s.belue||0),stock=s.items?Math.max(0,+s.items['belue-berry']||0):NaN;
  const full=(s.eggs?.length||0)>=(s.incubators||1);
  const units=[];
  let needed=0,hit=false;
  for(let i=0;i<count;i++){
    const x=rows[i],canBoost=berryHelps767(x,seq.masks[i],parents);
    if(canBoost)needed=i+1-charges;
    if(x.result)hit=true;
    const label=x.result?'✦ 预计闪光':canBoost?'喂果可闪':'预计普通';
    units.push('<div class="nest-egg767" data-color767="'+(x.result?'shiny':canBoost?'berry':'normal')+'"><span>#'+(seq.start+i+1)+
      (x.autoFruit?' · 谢米预计喂果':x.boost?' · 已用果':'')+'</span><b>'+label+'</b></div>');
  }
  const facts=[];
  if(full)facts.push('孵化位已满，先腾出一格');
  if(needed>0){
    const target=two&&needed+charges===2?'要覆盖第二颗，':'';
    facts.push(target+'产蛋前'+(charges?'再':'')+'喂 '+needed+' 颗靛莓果'+(Number.isFinite(stock)&&stock<needed?'（还缺 '+(needed-stock)+' 颗）':''));
  }else if(rows.slice(0,count).some(x=>x.autoFruit))facts.push('等谢米喂完再加速');
  else if(charges<count)facts.push(hit?'这窝不用再喂靛莓果':'这窝喂靛莓果也不会闪');
  else facts.push('这窝已覆盖靛莓果');
  const nextTwin=rows.find(x=>x.twin),firstStar=rows.find(x=>x.result===true);
  const later=[];
  if(s.pen734?.twin&&!two)later.push(nextTwin?'下次双蛋 #'+(seq.start+nextTwin.n-1)+'、#'+(seq.start+nextTwin.n):'前 24 颗内没看到同窝蛋');
  if(!hit&&!needed)later.push(firstStar?'照当前搭配，#'+(seq.start+firstStar.n)+' 预计闪光':'这 24 颗暂未见闪光');
  const fruit=Number.isFinite(stock)?'背包 '+stock+' 颗':'库存待同步';
  style();
  return '<section class="pcp-clutch767" aria-label="下一窝孵蛋预测" data-count767="'+count+'">'+
    '<div class="nest-title767"><strong>下一窝 · '+(two?'双蛋':'单蛋')+'</strong><span>靛莓果 · '+fruit+'</span></div>'+
    '<div class="nest-units767">'+units.join('')+'</div><div class="nest-note767">'+facts.join('。')+'</div>'+
    (later.length?'<div class="nest-foot767">'+later.map(t=>'<span>'+t+'</span>').join('')+'</div>':'')+'</section>';
}
function eggAdvice300(s,key,view){
  if(eggServerOn(s)){
    const ready=s.seed&&key&&Number.isSafeInteger(s.eggLaid)&&s.eggLaid>=0&&!s.eggEstimated165&&!s.lockOnly&&s.johtoEgg183!==false;
    return ready&&nextChance(s.seed,s.eggLaid,key)?.count===1
      ?'下一颗有机会出刺刺耳皮丘 · '+parentTip422+serverTip422
      :serverTip422;
  }
  const seq=getSequence166(s,key);
  const wait='下一颗待确认 · ';
  if(!seq?.masks.length||s.lockOnly)return wait+'等待存档同步';
  const rare=!s.eggEstimated165&&s.johtoEgg183!==false&&seq.roll('egg',seq.start,2)<.01;
  const warning='⚠ 下一颗有机会出刺刺耳皮丘 · 百变怪配皮卡丘或雷丘';
  if(s.eggWait165)return wait+(rare?warning+' · 当心奖励蛋占号':'奖励蛋入槽后再看，顺序会变');
  if(s.eggEstimated165)return wait+'蛋序还没确认';
  const candidate=view||nativeSlotMemo208;
  const memo=candidate?.snap===s&&candidate.seq===seq?candidate:null;
  const parents=memo?.parents||pensionParents207(s);
  const rows=memo?.upcoming||futureEggs207(s,seq,24,parents),next=rows[0];
  const label=(next.result===null?'下一颗待确认':next.result?'下一颗预计闪光 ✨':'下一颗预计普通')+(next.autoFruit?' · 含谢米自动喂果':'');
  const full=(s.eggs||[]).length>=(s.incubators||1);
  const hint=full&&next.result?' · 先腾出一个空位':'';
  if(next.result===null)return wait+(parentHint518(next.why)||'等待亲本同步')+(rare?' · '+warning:'');
  if(rare){
    if(next.otherParent||!parents.ids.some(pichuParent880))return label+hint+' · 当前会选中其他亲本，换成皮卡丘或雷丘才有刺刺耳机会';
    const feed=berryHelps767(next,seq.masks[0],parents)?' · 产蛋前用靛莓果可闪':'';
    return label+hint+' · ⚠ 下一颗有机会出刺刺耳皮丘'+feed;
  }
  if(rows[1]?.twin){
    const second=rows[1];
    const outcome=next.result&&second.result?'预计双闪':next.result?'第一颗预计闪光':second.result?'第二颗预计闪光':'两颗预计普通';
    const n=berryHelps767(second,seq.masks[1],parents)?2:berryHelps767(next,seq.masks[0],parents)?1:0;
    const fruit=n?' · 第'+(n===2?'二':'一')+'颗可闪，'+(s.belue?'再':'')+'喂 '+(n-(+s.belue||0))+' 颗靛莓果':'';
    return '下一窝双蛋 · '+outcome+fruit+(full?' · 先腾出一个空位':'');
  }
  if(next.result)return label+hint;
  if(!next.boost&&(seq.masks[0]&(parents.colors[next.parentIndex]?8:2)))return label+' · 用靛莓果后预计会闪';
  if(next.shiny&&!next.normal&&parents.colors.every(x=>!x))return label+' · 换闪光亲本有机会'+(next.boost?'，保留靛莓果':'');
  const hit=rows.find(x=>x.result===true);
  if(hit)return label+' · 第 '+hit.n+' 颗预计会闪';
  return label+(rows.some(x=>x.result===null)?' · 后面待确认':' · 24 颗内暂无闪光');
}
function eggCard207(txt,shiny,body='',attr=''){
  return '<div '+attr+' style="min-width:0;box-sizing:border-box;border:'+(shiny?'2px solid #e9bb42':'1px solid var(--line,#ffffff38)')+';border-radius:9px;padding:7px 3px;text-align:center;background:'+(shiny?'#e9bb4218':'var(--card,#ffffff0b)')+';line-height:1.35;overflow-wrap:anywhere"><div style="font-size:20px;line-height:1.1">🥚'+(shiny?' ✨':'')+'</div><b style="display:block;font-size:12px">'+txt+'</b>'+body+'</div>';
}
function futureGrid207(current){
  const rows=current.slice(0,4);
  if(!rows.length)return '';
  const hits=rows.filter(x=>x.result===true).map(x=>x.n);
  const unknown=rows.some(x=>x.result===null);
  return '<div style="margin:8px 0 3px;font-weight:700">接下来 '+rows.length+' 颗蛋</div><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">'+rows.map(x=>eggCard207('第 '+x.n+' 颗',x.result===true,'<small style="display:block;color:'+(x.result===true?'#e9bb42':'var(--muted,inherit)')+'">'+(x.result===true?'预计异色':x.result===false?'普通色':x.why||'待同步')+(x.twin?' · 同窝':'')+(x.boost?' · 果':'')+'</small>','data-egg-next="'+x.n+'" data-egg-result="'+(x.result===null?'unknown':x.result?'shiny':'normal')+'"')).join('')+'</div><small style="display:block;margin:5px 0">'+(hits.length?'预计第 '+hits.join('、')+' 颗异色':unknown?parentHint518(rows.find(x=>x.result===null)?.why)||'等待同步':'接下来 4 颗暂无异色')+(unknown&&hits.length?' · 其余待定':'')+'</small>';
}
function incubatorGrid207(s,seq,future){
  const eggs=s.eggs||[],count=Math.min(4,Math.max(1,s.incubators||1,eggs.length)),nests=future.filter(x=>!x.twin);
  return '<div style="margin:8px 0 3px;font-weight:700">孵蛋槽 '+eggs.length+'/'+count+'</div><div style="display:grid;grid-template-columns:repeat('+count+',minmax(0,1fr));gap:4px">'+Array.from({length:count},(_,i)=>{
    const e=eggs[i];
    if(e){
      const result=slotResult207(e,seq);
      return eggCard207('槽 '+(i+1),result===true,'<small>'+(result===true?'异色':result===false?'普通色':'待核')+'</small>','data-egg-slot="'+(i+1)+'"');
    }
    const x=nests[i-eggs.length];
    return eggCard207('空槽 '+(i+1),x?.result===true,'<small>'+(x?.result===true?'预计第 '+x.n+' 颗闪':x?.result===false?'预计普通':'待入槽')+'</small>','data-egg-slot="'+(i+1)+'"');
  }).join('')+'</div>';
}
function getSequence166(s,key){
  const seed=s.seed,start=s.eggLaid;
  if(!key||!seed||(seed.id==null&&seed.since==null))return null;
  const mult=s.pen734?.mult||1;
  const tag=JSON.stringify([seed.id,seed.since,key,start,mult]);
  if(sequence166?.tag!==tag){
    const prev=sequence166;
    const reuse=prev&&prev.mult===mult&&prev.key===key&&prev.id===seed.id&&prev.since===seed.since&&Number.isSafeInteger(prev.start)&&prev.start>=0;
    const roll=reuse?prev.roll:PCP.mkRoll(key,seed.since,seed.id),masks=[],first=[null,null,null,null];
    if(Number.isSafeInteger(start)&&start>=0&&start<=Number.MAX_SAFE_INTEGER-24){
      for(let k=start;k<start+24;k++){
        let mask=reuse?prev.masks[k-prev.start]:undefined;
        if(mask===undefined){
          const v=roll('egg',k,0);
          mask=v<mult/512?15:v<mult/256?14:v<mult/16?12:v<mult/8?8:0;
        }
        masks.push(mask);
        for(let j=0;j<4;j++)if((mask&(1<<j))&&first[j]==null)first[j]=k+1;
      }
    }
    sequence166={tag,roll,first,masks,start,key,mult,id:seed.id,since:seed.since};
  }
  return sequence166;
}
function slotResult207(e,seq){
  if(+e.id===490&&!e.known)return false;
  if(e.known||e.shiny)return !!e.shiny;
  if(!seq||!Number.isSafeInteger(e.k)||e.k<0)return null;
  return seq.roll('egg',e.k,0)<(e.sp?(+e.sp===2?1/16:.1):1/512)*(e.bx?2:1)*(e.sd||1);
}
let nativeSlotMemo208,eggOwner218;
const retained218=new Map();
function stableEgg218(e,seq,owner){
  if(eggOwner218!==owner){retained218.clear();eggOwner218=owner}
  if(!e)return null;
  const value=slotResult207(e,seq);
  if(!owner||e.uid==null)return value;
  const id=String(e.uid),prior=retained218.get(id);
  if(value===null&&prior&&prior.species===e.id&&prior.laid===e.laidAt&&(e.k==null||e.k===prior.k))return prior.value;
  if(value!==null){
    retained218.set(id,{species:e.id,laid:e.laidAt,k:e.k,value});
    if(retained218.size>8)retained218.delete(retained218.keys().next().value);
  }
  return value;
}
function markNativeSlots208(panel,s,key){
  const grid=panel?.querySelector('#pen-eggs');if(!grid)return false;
  const slots=Array.from(grid.children).filter(el=>el.matches('.pen-egg,.pen-nest:not(.lock)')),eggs=s.eggs||[];
  const actual=slots.filter(el=>el.hasAttribute('data-egg'));
  const ids=new Map();for(const e of eggs)if(e.uid!=null)ids.set(String(e.uid),e);
  // DOM can update before the next save. Never attach a forecast to a different egg.
  const synced=actual.length===eggs.length&&actual.every(el=>ids.has(el.dataset.egg));
  if(eggServerOn(s)){
    nativeSlotMemo208=null;
    if(eggOwner218){retained218.clear();eggOwner218=''}
    for(const el of slots){
      const e=el.hasAttribute('data-egg')?ids.get(el.dataset.egg):null;
      const known=e&&(e.known||e.shiny);
      const label=known?(e.shiny?'✨ 闪':'普'):e?'待孵化':'';
      if(label){if(el.dataset.pcpEggMark!==label)el.dataset.pcpEggMark=label}
      else if(el.hasAttribute('data-pcp-egg-mark'))el.removeAttribute('data-pcp-egg-mark');
      if(!!(known&&e.shiny)!==el.hasAttribute('data-pcp-egg-shiny'))el.toggleAttribute('data-pcp-egg-shiny',!!(known&&e.shiny));
    }
    return slots.length>0;
  }
  if(nativeSlotMemo208?.snap!==s||nativeSlotMemo208.key!==key||nativeSlotMemo208.seq?.start!==s.eggLaid){const seq=getSequence166(s,key),parents=pensionParents207(s);nativeSlotMemo208={snap:s,key,seq,parents,upcoming:seq?futureEggs207(s,seq,24,parents):[]}}
  const {seq}=nativeSlotMemo208;
  const owner=s.seed?.id!=null&&s.seed?.since!=null?JSON.stringify([s.seed.id,s.seed.since,key]):'';
  const upcoming=synced?nativeSlotMemo208.upcoming:[];
  let i=0;
  for(const el of slots){
    let label='',shiny=false;
    if(el.hasAttribute('data-egg')){
      const e=ids.get(el.dataset.egg),result=stableEgg218(e,seq,owner);
      label=result===null?'待同步':result?'✨ '+(e.known||e.shiny?'闪':'预计闪'):'普';shiny=result===true;
          if(e?.two&&slotResult207(sibling741(e),seq)===true){shiny=true;label=result?'双闪':'次蛋闪'}
    }else if(el.matches('.empty,.pen-nest.free,.pen-nest.next')&&!el.classList.contains('locked')&&!el.classList.contains('pen-egg-unavailable')){
      const x=upcoming[i++];label=x?.result===true?'✨ 第'+x.n+'颗闪':x?.result===false?'预计普':x?.why||'待同步';shiny=x?.result===true;
      if(upcoming[i]?.twin){const y=upcoming[i++];if(y.result){label=shiny?'双闪':'次蛋闪';shiny=true}}
    }
    if(label){if(el.dataset.pcpEggMark!==label)el.dataset.pcpEggMark=label}else if(el.hasAttribute('data-pcp-egg-mark'))el.removeAttribute('data-pcp-egg-mark');
    if(shiny!==el.hasAttribute('data-pcp-egg-shiny'))el.toggleAttribute('data-pcp-egg-shiny',shiny);
  }
  return slots.length>0;
}
const eggFormLabels558=Object.freeze({
  35101:'已定晴天形态',35102:'已定雨天形态',35103:'已定雪天形态',
  412:'已定草木蓑衣 · 进化分雌雄',41201:'已定砂土蓑衣 · 进化分雌雄',41202:'已定垃圾蓑衣 · 进化分雌雄',
  519:'进化至高傲雉鸡时优先补未持有雌雄形态',520:'进化至高傲雉鸡时优先补未持有雌雄形态',
  59201:'已定雌性形态',
  664:'进化时确认花纹，地区可能已锁定，优先补未持有',665:'进化时确认花纹，地区可能已锁定，优先补未持有',
  667:'进化至火炎狮时优先补未持有雌雄形态',
  669:'已定红花形态',66901:'已定黄花形态',66902:'已定橙花形态',66903:'已定蓝花形态',66904:'已定白花形态',
  676:'野生造型（美容更换）',677:'进化时自选雄/雌分支',
  710:'已定普通尺寸',71001:'已定小尺寸',71002:'已定大尺寸',71003:'已定特大尺寸'
});
function form446(e,seq){
  const id=+e?.id;
  if(id===351)return ' · 孵化时看天气';
  if(Object.hasOwn(eggFormLabels558,id))return ' · '+eggFormLabels558[id];
  if(id!==592)return '';
  if(!seq||e.uid==null||e.uid==='')return ' · 雌雄待核';
  return seq.roll('female','h'+e.uid,0)<.5?' · 预计雌性形态':' · 预计雄性形态';
}
// The four columns are nested thresholds on a single roll. Search past
// the visible 24 only for an entirely dry window. No new timer or action.
function eggWindow527(seq){
  if(seq.masks.length!==24||seq.masks.some(Boolean))return '';
  if(seq.extra527!==undefined)return seq.extra527;
  const start=seq.start;
  let fruit=0,natural=0;
  for(let i=24;i<536&&Number.isSafeInteger(start+i+1);i++){
    const v=seq.roll('egg',start+i,0);
    if(!fruit&&v<seq.mult/8)fruit=start+i+1;
    if(v<seq.mult/16){natural=start+i+1;break}
  }
  const options=[];
  if(fruit&&fruit!==natural)options.push('#'+fruit+' 闪亲＋靛莓果');
  if(natural)options.push('#'+natural+' 闪亲可自然闪');
  else options.push('后 512 颗未找到闪亲自然闪');
  return seq.extra527='<div data-window527 style="color:#ffe49d;margin:5px 0">#'+(start+1)+'～#'+(start+24)+
    ' 四档都不闪。<br>假设由闪光亲本产蛋，最近机会为 '+options.join(' · ')+
    '。果效须覆盖产蛋时的序号。</div>';
}
function eggTable166(s,key,native=false,nativeSlots=false,counts=spikyStatus527(s),view){
  style();
  const collection=collection527(counts);
  if(eggServerOn(s)){
    const slots=(s.eggs||[]).map((e,i)=>'<div>槽 '+(i+1)+(+e.id===17201?' · 刺刺耳皮丘':form446(e,null))+(e.two?' · 双蛋':'')+' · '+
      (e.shiny?'已记录 ✨ 异色':e.known?'已记录 普通色':'孵化时揭晓')+'</div>').join('');
    const state=plan(s,key);
    return collection+'<div>'+serverTip422+'</div>'+slots+card(state)+(state.target==null?'<small>'+parentTip422+'</small>':'');
  }
  const seed=s.seed,start=s.eggLaid;
  const seq=getSequence166(s,key);
  const slots=(s.eggs||[]).map((e,i)=>{
    const fixed=e.known||e.shiny,valid=Number.isSafeInteger(e.k)&&e.k>=0;
    const result=slotResult207(e,seq),second=e.two&&slotResult207(sibling741(e),seq);
    return '<div '+(native&&result===true?'style="border:2px solid #e9bb42;border-radius:8px;padding:5px;margin:3px 0"':'')+'>槽 '+(i+1)+(+e.id===17201?' · 刺刺耳皮丘':'')+form446(e,seq)+(e.two?' · 双蛋，第二颗'+(second==null?'待确认':second?'预计异色':'预计普通'):'')+(valid?' · 第 '+(e.k+1)+' 颗':'')+' · '+(result===null?'缺蛋序，待确认':(fixed?'已记录':'本地预计')+(result?' ✨ 异色':' 普通色'))+(+e.id===17201&&e.hatchAt>0&&e.hatchAt<8e15?' · '+beijing(e.hatchAt)+' 可孵（北京时间）':'')+'</div>';
  }).join('');
  const laid=slots?'<details><summary>已产蛋 · 在槽蛋序与记录</summary>'+slots+'</details>':'';
  if(!seq?.masks.length||s.eggEstimated165||s.eggWait165||s.lockOnly)
    return collection+laid+'<div>未产蛋 · '+(s.eggWait165?'奖励蛋入槽后再确认蛋序':'等待蛋序同步')+'</div>';
  const {masks,first}=seq;
  const frame=view?.snap===s&&view.seq===seq?view:eggView767(s,key);
  const current=frame?.upcoming||current446(s,seq);
  const head=native?'<div style="display:flex;flex-wrap:wrap;justify-content:space-between;color:#97f1da"><b>🥚 孵蛋预测</b><span>下一颗 #'+(start+1)+' · 靛莓果 ×'+(+s.belue||0)+'</span></div>':'<section class="card"><h3>异色蛋 · 本地推算</h3>';
  const auto=automaticBelue741(s,seq.roll,frame?.parents);
  const helper=auto?'<div data-auto741>谢米预计自动喂靛莓果 · 第 '+(auto.gap?'1、3':auto.first)+((auto.gap?3:auto.first)===auto.last?'':'～'+auto.last)+' 颗。按当前库存、及时腾位推算，手动加速可能赶在喂果前。</div>':'';
  const future=futureGrid207(current);
  const missing=current.every(x=>x.result===null)?parentHint518(current[0]?.why):'';
  const preview=native?'<div style="color:#bcd4ed;margin:4px 0">换亲本或用靛莓果，哪颗最早闪？</div><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px">'+first.map((n,i)=>{
    const next=n===start+1;
    return '<span style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;background:'+(next?'#155347':'#203553')+';border-radius:7px;padding:5px 6px">'+['普通亲本','普通亲本用果','闪光亲本','闪光亲本用果'][i]+' <b style="font-variant-numeric:tabular-nums;color:'+(n?'#ffe28a':'#a5b8ce')+'">'+(next?'下一颗':n?'第 '+(n-start)+' 颗':'24 颗内无')+'</b></span>';
  }).join('')+'</div>':'';
  const enabled=s.johtoEgg183!==false;
  const hits=enabled?marks303(seq).map((v,i)=>v&&!current[i]?.twin&&!current[i]?.otherParent):[];
  const later=hits.slice(8).indexOf(true);
  const rare=hits.includes(true)?'<div style="color:#ffdb61">黄圈为刺刺耳皮丘机会，需皮卡丘或雷丘产蛋</div>':'';
  const layers=frame?spikyLayers880(frame.parents):[];
  const next=enabled&&masks.length&&!hits.includes(true)?nextChance(seed,start,key,s.pen734?.twin,layers.includes(null)?layers:null):null;
  const sequence=masks.length?rare+eggGrid173(seq,enabled,0,8,current)+
    '<details data-egg-sequence data-fold="egg-list"><summary style="cursor:pointer;padding:9px 0;color:#8cdbff">第 9～24 颗'+(later<0?'':' · 第 '+(later+9)+' 颗有皮丘机会')+'</summary>'+
    (native?'':eggGrid173(seq,enabled,8,24,current))+'</details>':'';
  return head+(native?clutch767(frame):'')+helper+collection+eggWindow527(seq)+(native&&!nativeSlots?incubatorGrid207(s,seq,current):'')+
    laid+(missing?'<small>'+missing+'</small>':'')+
    sequence+
    '<details data-rare303 data-fold="egg-rare"><summary>'+(hits.includes(true)?'皮丘倒计时与闪光':next?.count?'刺刺耳皮丘 · 第 '+next.count+' 颗有机会':'皮丘形态与闪光')+'</summary>'+(native?'':planner(s,key,undefined,frame?.parents)+spiky183(s,key,frame?.parents))+'</details>'+
    '<details data-compare300 data-fold="egg-compare"><summary>对比亲本和用果</summary>＋表示用靛莓果，闪亲指闪光亲本。'+preview+future+'</details>'+
    '<details><summary>蛋序说明</summary>'+(s.pen734?'下列基础概率另乘当前辅助倍率 ×'+s.pen734.mult+'。双蛋分别判色，第二颗继承第一颗形态。':'')+'同一颗只判一次，四列用同一结果分别对照普通 1/512、普通用果 1/256、闪亲 1/16、闪亲用果 1/8。不能把四列相加。刺刺耳形态另判，联结期间按亲本来源侧核对，同侧同色重复转糖。奖励蛋也占序号。闪光预测仅单机/离线有效。天气形态以蛋槽记录为准，仓库满时可能已定。雌性形态需要蛋的唯一编号。彩粉蝶进化前就可能锁定地区，花纹还取决于个体和已收集的花纹。</details>'+(native?'':'</section>');
}
// The native nursery accepts box occupants only. Family membership, baby
// forms and species restrictions are precomputed in nursery.json.
function nursery422(s,table){
  const pen=[],choices=new Map(),inTeam=new Set((s?.team||[]).map(String));
  const known=table&&Array.isArray(s?.dexCaught)?new Set([...s.dexCaught,...s.dexLost||[]].map(Number)):null;
  if(known)for(const egg of s.eggs||[])known.add(+egg.id);
  // Collect the residents needed by the existing timer in this same pass.
  for(const m of s?.mons||[]){
    if(m.w==='pension'&&!m.penSupport)pen.push(m);
    if(!known)continue;
    const i=+m.i;
    known.add(i);
    const baby=table.pairs[i];
    if(!baby||m.w!=='box'||m.noEgg||m.protected||!m.u||inTeam.has(String(m.u)))continue;
    const alt=table.variants[baby];
    if(known.has(baby)&&!alt&&i!==25&&i!==26)continue;
    if(!choices.has(i)||m.s&&!choices.get(i).s)choices.set(i,m);
  }
  const rows=[];
  if(choices.size){
    for(const [i,b] of table.forms)if(known.has(i))known.add(b);
    for(const [i,m] of choices){
      const baby=table.pairs[i],extra=table.variants[baby]||[];
      const child=!known.has(baby)?baby:extra.find(n=>!known.has(n))
        ||((i===25||i===26)&&!known.has(17201)?17201:0);
      if(child)rows.push({i,s:+!!m.s,child,conditional:child!==baby});
    }
    rows.sort((a,b)=>a.conditional-b.conditional||a.child-b.child||b.s-a.s||a.i-b.i);
  }
  return {pen,rows};
}
// A resolved egg is evidence, never a new prediction.
function sibling741(e){return {...e,bx:false,...e.two,two:undefined,known:false,shiny:false}}
function eggSlots741(eggs){
  if(!eggs.some(e=>e.two))return eggs;
  return eggs.flatMap(e=>e.two?[e,sibling741(e)]:[e]);
}
function eggForecast520(s,key){
  if(!s||s.lockOnly||eggServerOn(s)||!s.eggs?.length)return [];
  const seq=getSequence166(s,key);
  if(!seq)return [];
  return eggSlots741(s.eggs).filter(e=>Number.isSafeInteger(e.k)&&e.k>=0&&Number.isInteger(e.id)&&e.id>0&&
    !e.known&&!e.shiny).map(e=>({k:e.k,id:e.id,laid:e.laidAt||0,boost:!!e.bx,
    parent:e.sp?(+e.sp===2?2:1):0,expect:slotResult207(e,seq)}));
}
PCP.pichu={eggView767,clutch767,firstEggs749,getSequence166,spikyStatus527,eggForecast520,eggSlots741,eggServerOn,nursery422,eggAdvice300,markNativeSlots208,futureEggs207,pensionParents207,timeline183,eggTable166,form446,owned,plan,planner,mount,updateCountdown};
})(PCP);
