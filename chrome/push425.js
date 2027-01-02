(function(PCP){
'use strict';
// The game's launch button adds the selected quantity to a FIFO. Only a
// later physics step debits it. Its wallet animates, the header does not.
const price=10, quantities=[1,5,10,50,100];
const cadenceMs582=Object.freeze({1:260,5:200,10:140,50:70,100:35});
function number(text){
  const s=(text||'').trim();
  if(!/^(?:\d+|\d{1,3}(?:[,.\u00a0\u202f ]\d{3})+)$/.test(s))return null;
  const n=Number(s.replace(/\D/g,''));
  return Number.isSafeInteger(n)?n:null;
}
function display425(el,key,value){
  if(el[key]!==value)el[key]=value;
}
function casinoStyle438(el){
  const style=document.createElement('style');
  style.textContent=`
#screen-casino[data-tab=shop] .sh-prize[data-has-cash438]{padding:7px 9px}
#screen-casino[data-tab=shop] .sh-top[data-has-cash438]{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:1px 8px}
#screen-casino[data-tab=shop] .sh-top[data-has-cash438] .sh-ic{grid-area:1/1/3}
#screen-casino[data-tab=shop] .sh-top[data-has-cash438] .sh-name h4{white-space:normal;overflow-wrap:anywhere;font-size:16px;line-height:1.18}
#screen-casino[data-tab=shop] .sh-top[data-has-cash438] button{grid-area:1/3;margin:0}
#screen-casino[data-tab=shop] [data-cash438]{grid-area:2/2/3/4;min-width:0;white-space:normal;overflow-wrap:anywhere;font:500 12px/1.35 system-ui}
@media(max-width:620px){
#screen-casino[data-tab=shop] .cs-shop{padding:10px}
#screen-casino[data-tab=shop] .sh-top[data-has-cash438] button{padding-inline:7px;gap:4px}

#screen-casino:is([data-tab=push],[data-tab=shop]) .cs-frame>.map-head{padding:6px 10px;gap:6px}
#screen-casino:is([data-tab=push],[data-tab=shop]) .map-head>img{width:22px;height:22px;margin:0}
#screen-casino:is([data-tab=push],[data-tab=shop]) #cs-name{font-size:clamp(14px,4.2vw,18px);line-height:1.25;min-width:0;overflow-wrap:anywhere}
#screen-casino:is([data-tab=push],[data-tab=shop]) #cs-sum{font-size:13px;line-height:20px;margin-inline-start:auto}
#screen-casino:is([data-tab=push],[data-tab=shop]) .cs-fbody{padding-top:6px}
#screen-casino:is([data-tab=push],[data-tab=shop]) .cs-tabs{margin-bottom:6px}
/* Reserve the top bar, frame and navigation. The game sizes its own board
   from the remaining row after the controls and wrapped forecast. */
#screen-casino[data-tab=push] #cs-root:not([hidden]):has(>[data-game425=push]:not([data-expanded425])){
  display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto minmax(330px,1fr);
  min-height:calc(100svh - var(--topbar-h) - var(--cs-frame) - var(--nav-h) + 12px - env(safe-area-inset-bottom,0px))
}
#screen-casino[data-tab=push] [data-game425=push]:not([data-expanded425])~.cs-stagebox{container-type:size}
#screen-casino[data-tab=push] [data-game425=push]:not([data-expanded425])~.cs-stagebox>.cs-scene{max-width:max(200px,calc((100cqh - 90px) / 1.2));margin-inline:auto}
#screen-casino[data-tab=push] .cs-uctl button{scroll-margin-block:84px}
[data-push425]{column-gap:4px!important}
[data-push425] button{padding-inline:3px!important;font-size:12px!important}
[data-push425] [data-pcp-cs-toggle]{width:40px;min-height:40px!important}
[data-game425=push] [data-sky426],[data-game425=push] [data-note425]{font-size:12px;line-height:18px;min-height:18px;white-space:nowrap;overflow-x:auto;scrollbar-width:none}
[data-game425=push] [data-sky426]{color:#ffe497!important;cursor:pointer}
}
[data-push425] [data-go425]{min-width:116px!important;line-height:1.15!important;font-weight:700!important}
[data-push425] [data-pcp-cs-toggle]{min-width:44px!important}
[data-push425] [data-line474] select{min-width:0}
[data-game425=push] [data-plan574]{grid-column:1/-1;width:100%;margin-top:2px;padding:5px 8px;border-radius:8px;background:#0f2036;border:1px solid #2b4c6f;color:#d6e9ff;font:500 12px/1.45 system-ui;font-variant-numeric:tabular-nums;display:flex;flex-direction:column;gap:2px}
[data-game425=push] [data-plan574] [data-plan-eta574]{color:#8df0cc;font-weight:600}
[data-game425=push] [data-plan574] [data-plan-ret574]{color:#cfe2f8}
[data-game425=push] [data-plan574][hidden]{display:none!important}
@media(min-width:621px){
 /* Reserve the dashboard's extra height. The game handles its own fitting
    and hit testing whenever the surrounding stage changes size. */
 #screen-casino[data-tab=push] [data-game425=push]~.cs-stagebox>.cs-scene{min-height:max(414px,calc(100svh - var(--topbar-h) - 210px - var(--cs-frame)))}
}
@media(min-width:621px) and (max-height:900px){
 [data-game425=push]{display:grid;grid-template-columns:minmax(300px,1.08fr) minmax(248px,1fr);align-items:center;gap:10px}
 [data-game425=push][data-expanded425]{display:block}
 [data-game425=push] [data-sky426]{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
}
[data-game425=push] [data-mega474]{display:grid;grid-template-columns:max-content minmax(26px,1fr) max-content;align-items:center;gap:6px;color:#d8dffd;font:600 12px/20px system-ui;font-variant-numeric:tabular-nums}
[data-steps497]{display:flex;gap:3px;min-width:0}
[data-steps497] [data-other497]{order:1}
[data-steps497][data-first=true] [data-other497]{order:-1}
[data-mega474] progress{min-width:0;flex:1;width:100%;height:8px;display:block;border:0;background:#0d1326;border-radius:7px;overflow:hidden;accent-color:#62dbbe}
[data-mega474] progress::-webkit-progress-bar{background:#0d1326}
[data-mega474] progress::-webkit-progress-value{background:#62dbbe;border-radius:7px}
[data-mega474] progress::-moz-progress-bar{background:#62dbbe;border-radius:7px}
[data-mega474] [data-ready=true]{color:#6ce8c2}
[data-mega474][hidden]{display:none!important}
[data-game425=push] [data-awards426]{overscroll-behavior:contain;padding:6px 4px;scrollbar-width:thin}
[data-game425=push] [data-note425]{font-variant-numeric:tabular-nums;min-width:0;flex:1;text-align:right}
[data-game425=push] [data-line474]{display:flex;width:100%;align-items:center;gap:7px;min-width:0}
[data-game425=push] [data-line474] select{flex:0 0 98px!important;width:clamp(90px,24vw,122px);color:#80efce!important;font:700 12px/1.25 system-ui!important;background:#102d37!important;border:1px solid #397975!important;border-radius:7px;min-height:29px!important;padding:2px 4px!important}
[data-game425=push] [data-line474] select:disabled{display:none}
[data-game425=push] [data-push425][data-has-line474]{
  container:push510 / inline-size;display:grid!important;width:100%;
  grid-template-columns:minmax(116px,1.4fr) auto minmax(86px,1fr) auto;align-items:center
}
[data-game425=push] [data-push425][data-has-line474]:not([data-running425]){
  grid-template-columns:minmax(116px,1fr) auto min(148px,calc(100% - 128px))
}
[data-receipt570] span{min-width:0;text-wrap:balance;word-break:keep-all;overflow-wrap:anywhere}
[data-receipt570] button{flex:none}
[data-push425] [data-go425]{grid-column:1/2}
[data-push425] [data-stop425]{grid-column:2/3;min-width:56px!important}
[data-push425] [data-line474]{grid-column:3/-1;display:flex;align-items:center;gap:6px;min-width:0}
[data-game425=push] [data-line474] :is(select,button){min-height:40px!important}
[data-push425] [data-note425]{grid-column:1/-1;width:100%;text-align:left!important;margin-top:2px}
@container push510 (max-width:279px){
  [data-game425=push] [data-push425][data-has-line474]{grid-template-columns:minmax(108px,1fr) auto auto}
  [data-push425] [data-go425]{grid-column:1/2}
  [data-push425] [data-stop425]{grid-column:2/4}
  [data-push425] [data-line474]{grid-column:1/-1}
}
[data-game425=push] [data-push425][data-running425] [data-note425]{text-align:left}
[data-game425=push] [data-mega474]{cursor:pointer}
[data-game425=push] [data-sky426]{padding-top:1px}
[data-game425=push] [data-awards426]>div:nth-child(2){color:#78e8c3}
[data-game425=push] [data-pcp-cs-toggle][aria-expanded=true]{background:#324975!important}
@media(max-width:360px){[data-game425=push] [data-mega474]{font-size:11px;gap:3px}}
`;
  el.append(style);
  return style;
}
// Only use prices on real exchange buttons. Locked catalog entries have
// no data-price. A board drop is never credited as spendable currency.
function pushCash438(balance,recorded,session){
  const count=Number.isSafeInteger;
  if(!count(balance)||balance<0)return null;
  const n=session?.balls,paid=session?.paid,won=session?.won??0;
  const current=balance===recorded&&count(n)&&n>0&&count(paid)&&paid===price*n&&count(won)&&won>=0;
  const net=current?won-paid:0;
  const fmt=x=>x.toLocaleString('zh-CN');
  const summary=current?'本场推币 '+fmt(n)+' 枚 · '+(net>0?'净赚 '+fmt(net)+' 代币':net<0?'净花 '+fmt(-net)+' 代币':'持平'):'';
  return {summary,quote(cost){
    if(!count(cost)||cost<1)return '';
    const gap=cost-balance;
    if(gap<=0)return '换后余 '+fmt(balance-cost)+' 币';
    const gross=net>0?gap*n:0,shots=net>0&&balance>=price&&count(gross)?Math.ceil(gross/net):0;
    return '还差 '+fmt(gap)+' 币'+(shots?' · 约投 '+fmt(shots)+' 枚':'');
  }};
}
PCP.pushCash438=pushCash438;
function pushShop438(screen){
  const shop=screen.querySelector('.cs-shop');
  if(!shop)return null;
  const style=casinoStyle438(shop),quotes=new Map();
  let stamp=[],cash=null;
  function clear(){
    for(const e of shop.querySelectorAll('[data-cash438],[data-net438]'))e.remove();
    for(const e of shop.querySelectorAll('[data-has-cash438]'))e.removeAttribute('data-has-cash438');
  }
  return {valid:()=>shop.isConnected&&screen.contains(shop),destroy(){clear();style.remove()},update(recorded,session){
    const balance=number(screen.querySelector('#cs-sum b')?.textContent);
    const key=[balance,recorded,session?.balls,session?.paid,session?.won];
    if(key.some((x,i)=>x!==stamp[i])){
      stamp=key;quotes.clear();
      cash=pushCash438(balance,recorded,session);
    }
    if(!cash)return clear();
    let title=shop.querySelector('[data-net438]');
    if(cash.summary){
      if(!title){
        title=document.createElement('div');title.dataset.pcp='exchange';title.dataset.net438='';
        title.style.cssText='margin:0 0 6px;color:var(--muted,#bed2e4);font:500 12px/1.5 system-ui;overflow-wrap:anywhere';
        shop.prepend(title);
      }
      if(title.textContent!==cash.summary)title.textContent=cash.summary;
    }else title?.remove();
    for(const cell of shop.querySelectorAll('.sh-prize')){
      const button=cell.querySelector('button[data-price]'),name=cell.querySelector('.sh-name');
      let hint=cell.querySelector('[data-cash438]');
      const cost=number(button?.dataset.price);
      if(!quotes.has(cost))quotes.set(cost,cash.quote(cost));
      const text=quotes.get(cost);
      if(!name||!text||cell.classList.contains('cs-locked')){hint?.remove();cell.removeAttribute('data-has-cash438');name?.parentElement?.removeAttribute('data-has-cash438');continue}
      if(!hint){
        hint=document.createElement('small');hint.dataset.pcp='exchange';hint.dataset.cash438='';
        name.parentElement.append(hint);
      }
      cell.toggleAttribute('data-has-cash438',true);
      if(name.parentElement!==cell)name.parentElement.toggleAttribute('data-has-cash438',true);
      if(hint.textContent!==text){
        hint.textContent=text;
        hint.style.color=cost>balance?'color-mix(in srgb,var(--text,#fff) 45%,#ffab23)':'color-mix(in srgb,var(--text,#fff) 45%,#19c18f)';
      }
    }
  }};
}
PCP.pushShop438=pushShop438;
// The game saves the board every few seconds, independently of charging.
// Keep confirmed coins ahead of stale saves, then hand off to a newer board.
// Native board coordinates are in tenths. Only compact visible items cross
// the worker boundary. The two green exits are [24,104) and [168,248).
// Each peg deflects a shot, so this steers pressure, not an exact path.
// Exact maximum of the fixed 8-row pressure estimate, not a prediction of
// the random landing. The reward after the pegs is a shifted triangular
// kernel with integer knots. Interpolation is exact even for fractional aims.
// Outside 103..169 the exit score is strictly lower than at the nearest
// boundary and the kernel only decreases. Reflected tails end at <=61 or
// >=211, outside every item's 42 px support. See lane475 for the full sweep.
const pegCounts474=[1,8,28,56,70,56,28,8,1];
let exits475,kernel475,scores475;
function lane474(items,n=items.length){
  if(!n)return null;
  if(!kernel475){
    exits475=new Float64Array(67);kernel475=new Float64Array(135);scores475=new Float64Array(67);
    for(let k=0;k<9;k++){
      const shift=14*(k-4),weight=pegCounts474[k];
      for(let d=0;d<68;d++)kernel475[67+d]+=weight*Math.max(0,42-Math.abs(d+shift))/42;
      for(let i=0;i<67;i++){
        const x=103+i+shift,edge=Math.max(0,Math.abs(x-136)-44);
        exits475[i]+=weight*((x<104||x>=168?1:0)-.014*edge*edge);
      }
    }
    // Mirror the same 68 values once, avoiding two absolute distances
    // for every lane of every item on each new board.
    for(let d=1;d<68;d++)kernel475[67-d]=kernel475[67+d];
  }
  let low=169,high=103,total=0;
  for(let j=0;j<n;j++){
    const it=items[j],aim=it.aim,weight=it.weight;
    if(!(aim>=103&&aim<=169&&weight>0&&Number.isFinite(weight)))return null;
    if(aim<low)low=aim;
    if(aim>high)high=aim;
    total+=weight;
  }
  // On the live board all item centres lie in [114,158]. At either
  // outer integer bound, every item is at most 44 units away. The first
  // two steps out lose >=31/21 per unit of weight. The exit score can
  // gain at most 56. With total weight >=40 even one step cannot win,
  // and >=24 excludes two. Retain the full search for other callers.
  let from=0,to=66;
  if(low>=114&&high<=158&&total>=24&&total<=1e9){
    const pad=total>=40?0:1;
    from=(low|0)-103-pad;to=Math.ceil(high)-103+pad;
  }
  if(from===to)return from+103;
  // Fast single-item path: evaluate directly without touching scores475.
  if(n===1){
    const lo=low|0,f=low-lo,a=total*(1-f),b=total*f,k=67-(lo-103);
    if(to===from+1){
      const x=exits475[from]+(a*kernel475[k+from]+b*kernel475[k+from-1]);
      const y=exits475[to]+(a*kernel475[k+to]+b*kernel475[k+to-1]);
      return 103+(y>x+1e-7||(x>y?x-y:y-x)<=1e-7&&from<33?to:from);
    }
    let target=136,best=-Infinity,bestDist=0;
    for(let i=from;i<=to;i++){
      const v=exits475[i]+(a*kernel475[k+i]+b*kernel475[k+i-1]);
      const diff=v-best;
      if(diff>1e-7){best=v;target=103+i;bestDist=i<33?33-i:i-33}
      else if(diff>=-1e-7){const dist=i<33?33-i:i-33;if(dist<bestDist){best=v;target=103+i;bestDist=dist}}
    }
    return target;
  }
  const scores=scores475;
  for(let j=0;j<n;j++){
    const it=items[j],aim=it.aim,weight=it.weight,lo=aim|0,f=aim-lo,a=weight*(1-f),b=weight*f;
    const prior=j?scores:exits475,k=67-(lo-103);
    for(let i=from;i<=to;i++)scores[i]=prior[i]+(a*kernel475[k+i]+b*kernel475[k+i-1]);
  }
  let target=136,best=-Infinity,bestDist=0;
  for(let i=from;i<=to;i++){
    const v=scores[i],diff=v-best;
    if(diff>1e-7){best=v;target=103+i;bestDist=i<33?33-i:i-33}
    else if(diff>=-1e-7){const dist=i<33?33-i:i-33;if(dist<bestDist){best=v;target=103+i;bestDist=dist}}
  }
  return target;
}
PCP.lane474=items=>lane474(items);
function isRare568(tag){
  if(tag.charCodeAt(0)!==105||tag.charCodeAt(1)!==116||tag.charCodeAt(2)!==58)return false;
  const c3=tag.charCodeAt(3);
  if(c3===114)return tag.startsWith('it:rare-candy');
  if(c3!==103||!tag.startsWith('it:gem:'))return false;
  const dot=tag.indexOf('.',7);
  if(dot<8||dot!==tag.length-2)return false;
  const tier=tag.charCodeAt(dot+1);
  return tier===50||tier===51;
}
function unique497(items,id){
  let n=0;
  for(let i=0;i<items.length;i++)if(items[i][2]===id&&++n>1)return false;
  return true;
}
// Scratch space contains only numeric scores. Never return a reference to
// it or retain a board, a prize or a trainer between calls.
const lanes497=[];
let ecoCache582=Object.create(null),ecoCount582=0;
let ecoFnRef582=null;
function fastEco582(tag){
  const fn=PCP.pushItemEconomy570;
  if(typeof fn!=='function')return null;
  if(fn!==ecoFnRef582){ecoFnRef582=fn;ecoCache582=Object.create(null);ecoCount582=0}
  let v=ecoCache582[tag];
  if(v===undefined){
    if(ecoCount582>=128){ecoCache582=Object.create(null);ecoCount582=0}
    v=fn(tag);
    ecoCache582[tag]=v;ecoCount582++;
  }
  return v;
}
// Paired 0.6.32 boards show a benefit from protecting drifting prizes at
// 400+ paid launches. Retain the short strategy at the end of a long run.
const protectAt510=400;
function boost510(left,limit){
  return limit>=protectAt510&&left>64&&left<=limit?(left-64>=100?1:(left-64)/100):0;
}
function pushAim474(push,previous,remaining=0,limit=0,mode='items'){
  const board=push?.board474;
  if(!board||!Array.isArray(board.items)||!Number.isFinite(board.t))return null;
  const items=board.items,len=items.length;
  if(!len)return null;
  const dt=previous?board.t-previous.t:0,boost=boost510(remaining,limit);
  const prior=previous&&dt>0&&dt<=5.5&&previous.unique?previous:null;
  const unified=mode==='value',centerOnly584=mode==='center'||mode==='alakazite'||mode==='alakazite3',useEco584=unified||centerOnly584;
  const ecoFn=useEco584&&typeof PCP.pushItemEconomy570==='function'?PCP.pushItemEconomy570:null,hasEco=!!ecoFn;
  if(ecoFn&&ecoFn!==ecoFnRef582){ecoFnRef582=ecoFn;ecoCache582=Object.create(null);ecoCount582=0}
  let n=0,lead=-1,best=-Infinity,priorOnce,maxEq570=0,hasMust570=false;
  let id,x,y,drift,green,left,leadEq=0,leadMust=false;
  for(let i=0;i<len;i++){
    const q=items[i],px=q[0],py=q[1],tag=q[2],z=q[3];
    if(!(px>=0&&px<=272&&py>=0&&py<=254&&z>=0&&z<=3)||typeof tag!=='string'||tag==='it:mega:alakazite')continue;
    const onLeft=px<136,open=px>=24&&px<104||px>=168&&px<248;
    // Once past the fences there is no useful lateral correction.
    if(py>=204&&!open)continue;
    let rare=false,value=0,eq570=0,must570=false;
    if(hasEco){
      let eco=ecoCache582[tag];
      if(eco===undefined){if(ecoCount582>=128){ecoCache582=Object.create(null);ecoCount582=0}eco=ecoFn(tag);ecoCache582[tag]=eco;ecoCount582++}
      eq570=eco.coinEq;must570=eco.mustKeep;
      if(eq570>maxEq570)maxEq570=eq570;
      if(must570)hasMust570=true;
      // VX585 fast skip: in center/alakazite modes only Tier 3-4 gems pull aim;
      // in value mode 25k₽ evo stones & Tier 0-2 gems (<80 eq) never pull aim off center.
      if(!must570&&(centerOnly584||eq570<80)){
        if(lead<0){lead=-2;id=tag;x=px;y=py;green=open;left=onLeft;leadEq=eq570;leadMust=false}
        continue;
      }
      rare=true;
      const axis=onLeft?64:208,dAxis=px>axis?px-axis:axis-px;
      const eqScore=must570?(eq570>=240?240:180):Math.min(180,eq570*2.6);
      const posProb582=open?(py>=151?1:0.86):(py<151?(px<45||px>227?0.58:0.78):0.64);
      value=eqScore*posProb582+py*.55+(open?42:0)-dAxis*.42-z*3;
    }else{
      const axis=onLeft?64:208,dAxis=px>axis?px-axis:axis-px;
      rare=isRare568(tag);
      value=(rare?95:0)+py*.55+(open?42:0)-dAxis*.42-z*3;
    }
    const axis=onLeft?64:208;
    let dx=0;
    if(prior&&prior.id===tag){
      const dpx=px-prior.x,dpy=py-prior.y;
      if((dpx>=0?dpx:-dpx)<=40&&(dpy>=0?dpy:-dpy)<=55&&(priorOnce??=unique497(items,tag)))dx=dpx;
    }
    let offset=(px-axis)*.36+dx*.65;
    if(offset>16)offset=16;else if(offset<-16)offset=-16;
    const raw=px+(py<204?offset:0);
    let row=lanes497[n];
    if(!row)row=lanes497[n]={aim:0,weight:0};
    let a=136+(raw-136)*.14;
    if(a<104)a=104;else if(a>168)a=168;
    row.aim=a;
    row.weight=value>-24?36+value:12;
    // Do not inflate lane pressure. Only the lead prize changes.
    const score=boost?value+boost*((py<151&&(px<87||px>185)?120:0)+(py>=204?-150:rare?120:0)):value;
    if(score>best){
      lead=n;best=score;id=tag;x=px;y=py;drift=dx;green=open;left=onLeft;leadEq=eq570;leadMust=must570;
    }
    n++;
  }
  if(lead===-1)return null;
  const dens=useEco584&&Array.isArray(board.dens582)?board.dens582:null;
  const congested582=dens?dens[3]>=12||dens[4]>=355:false;
  // VX584/VX585: Fast center lock — in 'center'/'alakazite'/'alakazite3' only Tier 3/4 gems leave X=136;
  // in 'value' mode 25k₽ evo stones, berries & Tier 0-2 gems lock to center (with +-5px density nudge)
  // for maximum coin return toward 2x Alakazite and zero wasted side-hole shots.
  if(lead===-2||(centerOnly584&&!hasMust570)||(unified&&!hasMust570&&maxEq570<80)){
    let cx=136;
    if(unified&&dens&&Math.abs(dens[0]-dens[2])>=18)cx=dens[0]>dens[2]?131:141;
    return {id,x,y,aim:136,drift:0,green,left,t:board.t,unique:false,weight:24,
      coinEq570:leadEq,mustKeep570:false,highVal582:false,congested582,urgent582:false,
      target:cx,unifiedCenter570:true};
  }
  const row=lanes497[lead];
  row.weight*=2;
  const aim=row.aim,weight=row.weight;
  const unique=len===1?true:prior&&prior.id===id&&priorOnce!=null?priorOnce:unique497(items,id);
  const edge=x<272-x?x:272-x,d=left?1:-1,outDrift=Math.min(Math.max(0,-drift*d),10);
  if(useEco584){
    // VX584 physics optimum (0.6.332 6-seed x 150-shot lab): NEVER fire at far edge (X=56..80 / 192..216
    // loses 49.7% to side holes!). Clamp all high-value rescues strictly inside safe inner corridor [112..160].
    let target,mid582=false;
    if(y>=145&&y<204&&Math.abs(x-136)<42){
      const inDrift=Math.min(Math.max(0,drift*d),10);
      const pushFrom=Math.round(x+d*(26+inDrift*1.2));
      target=Math.max(112,Math.min(160,pushFrom));
      mid582=true;
    }else if(leadMust){
      let tgt=lane474(lanes497,n);
      if(n<=3&&(tgt-136)*(-d)<0&&green&&y>=175)tgt=Math.round(aim);
      target=Math.max(112,Math.min(160,Math.round(tgt)));
    }else{
      let tgt=lane474(lanes497,n);
      if(n<=3&&(tgt-136)*(-d)<0&&green&&y>=175)tgt=Math.round(aim);
      if(dens&&Math.abs(dens[0]-dens[2])>=22)tgt+=(dens[0]>dens[2]?-4:4);
      target=Math.max(112,Math.min(160,Math.round(tgt)));
    }
    const res={id,x,y,aim,drift,green,left,t:board.t,unique,weight,
      coinEq570:leadEq,mustKeep570:leadMust,highVal582:hasMust570||maxEq570>=80,congested582,
      target,urgent582:mid582};
    if(mid582)res.mid582=true;
    return res;
  }
  const winner={id,x,y,aim,drift,green,left,t:board.t,unique,weight};
  if(y<151&&edge<87){
    const step=87-edge+outDrift*2;
    winner.target=Math.round(136-d*Math.min(80,56+step*.60));
    winner.edge491=true;
  }else if(y>=151&&y<204&&(edge<38||edge<45&&outDrift>=2)){
    winner.target=Math.round(136-d*Math.min(56,46+Math.max(0,40-edge)*.60+outDrift));
    winner.edge491=true;
  }else{
    winner.target=lane474(lanes497,n);
    if(n<=3&&(winner.target-136)*(-d)<0&&green&&y>=175)winner.target=Math.round(aim);
  }
  return winner;
}
PCP.pushAim474=pushAim474;
// VX582: Unified Smart Adaptive Speed + Aim Controller (merges 3.5-5x aimed bursts + 6-12x fast drain).
function pushSmartPlan582({mode='value',leftDrops=0,remainToMega=null,remainToSky=null,target=null,qtyFixed=false,congested=false}={}){
  // VX585: Zero-discount max-speed Alakazite modes (official 0.6.332 physics Pareto frontier):
  // - 'alakazite': symmetric x1 2-tap (X=115.4 & 156.6, 260ms apart) -> 1.26/s (2.0-2.3x), 41.33% return (0% loss!)
  // - 'alakazite3': symmetric x1 3-tap (X=94.7/136.0/177.3) -> 1.89/s (3.0-3.5x), 38.83% return (auto 2-tap if jammed)
  if(mode==='alakazite'||mode==='alakazite3'){
    const nearMega=remainToMega!=null&&remainToMega<=20;
    if(nearMega||leftDrops<=3){
      return {qty:1,burst:1,leadPx:0,cadenceMs:cadenceMs582[1],waitLand:true,
        tag:nearMega?'临近胡地石 · ×1 零过冲':'尾盘精控 · ×1'};
    }
    if(target?.mustKeep570){
      return {qty:1,burst:1,leadPx:0,cadenceMs:cadenceMs582[1],waitLand:false,tag:'橙/超宝石 · ×1 精准'};
    }
    const jammed=!!(congested||target?.congested582);
    const wantBurst=mode==='alakazite3'&&!jammed?3:2;
    const burst=Math.max(1,Math.min(wantBurst,leftDrops));
    const leadPx=burst===3?41.3:burst===2?20.6:0;
    const tag=burst===3?'胡地三连省币 · ×1 三连中线':
      mode==='alakazite3'&&jammed?'防叠降档 · ×1 双连中线':'胡地极限省币 · ×1 双连中线';
    return {qty:1,burst,leadPx,cadenceMs:cadenceMs582[1],waitLand:false,tag};
  }
  if(mode!=='value'){
    return {qty:1,burst:1,leadPx:0,cadenceMs:cadenceMs582[1],waitLand:true,tag:mode==='direct'?'直投 · ×1':'经典 · ×1'};
  }
  const nearMega=remainToMega!=null&&remainToMega<=65;
  const veryNearMega=remainToMega!=null&&remainToMega<=20;
  if(qtyFixed||leftDrops<10||nearMega){
    const waitLand=veryNearMega||leftDrops<=3;
    return {qty:1,burst:1,leadPx:0,cadenceMs:cadenceMs582[1],waitLand,
      tag:nearMega?'临近胡地石 · ×1 精控':leftDrops<10?'尾盘精控 · ×1':'并发精准 · ×1'};
  }
  const urgent=!!(target&&(target.urgent582||target.edge491||target.mid582));
  const mustKeep=!!target?.mustKeep570;
  const topVal=mustKeep||(target?.coinEq570>=80);
  const highVal=!!(target&&(mustKeep||target.highVal582));
  if(mustKeep||(topVal&&urgent)){
    return {qty:1,burst:1,leadPx:0,cadenceMs:cadenceMs582[1],waitLand:false,tag:'高价救险 · ×1 精准'};
  }
  const jammed=!!(congested||target?.congested582);
  const safeMega10=remainToMega==null||remainToMega>75;
  const safeSky10=remainToSky==null||remainToSky>10;
  if(!topVal&&!(highVal&&urgent)&&!jammed&&leftDrops>=30&&safeMega10&&safeSky10){
    return {qty:10,burst:1,leadPx:92,cadenceMs:cadenceMs582[10],waitLand:false,tag:'智能清币 · ×10 极速'};
  }
  return {qty:5,burst:1,leadPx:63,cadenceMs:cadenceMs582[5],waitLand:false,
    tag:jammed?'防叠降档 · ×5 稳推':'提速瞄准 · ×5'};
}
PCP.pushSmartPlan582=pushSmartPlan582;
function aimText475(point){
  if(point.unifiedCenter570)return '台上仅低价道具 · 中线回币更赚';
  const lane=point.target<104?'左路':point.target>=168?'右路':point.target<136?'中左':point.target>136?'中右':'中线';
  const valTag=point.mustKeep570?'（刚需高阶宝石）':point.coinEq570>=3?`（≈${point.coinEq570.toFixed(1)}币）`:'';
  if((point.target-136)*(point.left?-1:1)<0&&!point.mid582)return '两侧都有道具 · 合投'+lane+valTag;
  return (point.left?'左':'右')+'侧道具'+valTag+' · 投'+lane+(point.edge491?' · 侧边纠偏':point.mid582?' · 中口防漏':Math.abs(point.drift)>=1?' · 纠偏':'');
}
// The snapshot contains prize centres, never the loose coins. The lower
// dividers end any useful lateral correction, but the item is still on the
// board until the native game resolves it. This is not a loss receipt.
function risk552(items){
  let row=-1,note='';
  for(const q of items||[]){
    const x=q[0],y=q[1],tag=q[2];
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>272||y<151||y>254||y<=row||
       typeof tag!=='string'||!tag.startsWith('it:')||tag==='it:mega:alakazite'||!(q[3]>=0&&q[3]<=3))continue;
    const pos=x<24?'左端':x>=248?'右端':x>=104&&x<168?'中间':'';
    if(!pos)continue;
    row=y;note=y>=204?'道具在'+pos+'红口 · 不追':'道具靠近'+pos+'漏口';
  }
  return note;
}
function sameBoard475(a,b){
  if(a===b)return true;
  if(!a||!b||a.length!==b.length)return false;
  for(let i=0;i<a.length;i++)for(let j=0;j<4;j++)if(a[i][j]!==b[i][j])return false;
  return true;
}
function forecast426(container,memory){
  const line=document.createElement('div');
  line.style.cssText='display:flex;align-items:center;gap:6px;min-width:0;justify-content:space-between';
  const summary=document.createElement('div'),toggle=document.createElement('button'),details=document.createElement('div');
  summary.dataset.sky426='';summary.style.cssText='min-width:0;flex:1;color:#ffe497';
  toggle.type='button';toggle.dataset.pcpCsToggle='1';toggle.style.cssText='font:inherit;color:#cfe7ff;border:1px solid #829bb477;background:transparent;border-radius:7px;min-height:40px;min-width:42px;padding:4px 5px;flex:none';
  details.style.cssText='border-top:1px solid #829bb444;padding-top:4px;line-height:1.65;max-height:min(40vh,340px);overflow:auto';
  details.dataset.awards426='';
  const strategy=document.createElement('div');
  strategy.dataset.strategy440='';
  strategy.style.cssText='margin:6px 0 4px';
  strategy.hidden=true;
  strategy.innerHTML='<label style="display:flex;align-items:center;gap:8px;color:#cbdefb">投币策略<select data-aim440 aria-label="投币策略" style="flex:1;min-width:0;min-height:38px;padding:4px 8px;background:#14263e;color:#eafffc;border:1px solid #527896;border-radius:8px;font:600 13px system-ui"><option value="value">智能变速 · 锁中线保橙超(零偏边)</option><option value="alakazite">🏆 胡地极限省币 · 双连中线×1(0折扣41.3% · 2.3×)</option><option value="alakazite3">⚡ 胡地三连省币 · 三连中线×1(38.8%高回 · 3.3×)</option><option value="center">经典省币 · 单投正中×1(40.2%回币)</option><option value="items">道具优先 · 跟随盘面</option><option value="pulse">兼顾道具 · 中间三点</option><option value="direct">快速 · 落下就投</option></select></label><div style="margin-top:5px;font-weight:700;color:#ffdc84">奖励</div>';
  const aim=strategy.querySelector('select');
  const modeInfo=document.createElement('div');
  modeInfo.style.cssText='color:#b9cee5;line-height:1.45;padding:4px 0';
  strategy.firstElementChild.after(modeInfo);
  toggle.setAttribute('aria-label','投币策略和奖励');
  toggle.title='投币策略和奖励';
  const tracker=document.createElement('div');
  tracker.dataset.mega474='';tracker.hidden=true;
  // The shared counter advances only the next stone. The other segment is
  // pending or collected, never a second independently advancing gauge.
  tracker.setAttribute('role','button');tracker.tabIndex=0;
  tracker.innerHTML='<span>胡地 <span data-normal474>普通</span> · <span data-shiny474>异色</span></span>'+
    '<span data-steps497><progress max="3300" value="0" aria-label="下一颗胡地进化石"></progress>'+
    '<progress data-other497 max="1" value="0" aria-label="第二颗待解锁"></progress></span><span data-left474></span>';
  const steps=tracker.querySelector('[data-steps497]'),other=tracker.querySelector('[data-other497]');
  const meter=tracker.querySelector('progress'),normalTag=tracker.querySelector('[data-normal474]'),
    shinyTag=tracker.querySelector('[data-shiny474]'),leftTag=tracker.querySelector('[data-left474]');
  const risk=document.createElement('div');risk.dataset.risk552='';risk.hidden=true;
  risk.style.cssText='color:#ffb69e;font-size:12px;line-height:1.4';
  line.append(summary,toggle);container.replaceChildren(line,risk,tracker,strategy,details);
  let stamp='',rows=[],base=null,snap=null,session=null,open=false,played=0,mega=false;
  let reportKey,report,trackerKey='',owner474=null,lastBoard=null,target=null,boardAt=0,drawn='';
  let limit510=0,left510=0,prior510=null,warning='',expiry552=0,preview552=0,renderFrame552=0;
  const fresh552=()=>performance.now()-boardAt<=8500;
  function expire552(){
    expiry552=0;
    if(!container.isConnected||!container.contains(summary))return;
    if(fresh552())watch552();
    else render();
  }
  function watch552(){
    if(!expiry552&&(warning||open&&target)&&fresh552())
      expiry552=setTimeout(expire552,Math.ceil(8501-(performance.now()-boardAt)));
  }
  // A rapid burst can deliver dozens of paid coin events before the next
  // paint. Coalesce those indicator updates into one frame so the planner
  // never competes with the game's board animation for repeated DOM writes.
  function queueRender552(){
    if(renderFrame552)return;
    const raf=typeof requestAnimationFrame==='function'
      ?requestAnimationFrame
      :(fn=>setTimeout(fn,0));
    renderFrame552=raf(()=>{
      renderFrame552=0;
      if(container.isConnected)render();
    });
  }
  function cancelRender552(){
    if(!renderFrame552)return;
    if(typeof cancelAnimationFrame==='function')cancelAnimationFrame(renderFrame552);
    else clearTimeout(renderFrame552);
    renderFrame552=0;
  }
  function setLeft510(left,limit){
    const before=boost510(left510,limit510);
    limit510=limit;left510=left;
    // Only the lead ranking is sensitive to the budget. Re-evaluate it on
    // the existing board without ever refreshing its timestamp or motion.
    if(before!==boost510(left,limit)&&lastBoard&&target){
      target=pushAim474({board474:lastBoard},prior510,left,limit,aim.value);
    }
  }
  function remember475(){
    if(!memory||!owner474||!base)return;
    if(memory.size>=6&&!memory.has(owner474))memory.delete(memory.keys().next().value);
    memory.set(owner474,{base,played,mega,lastBoard,target,boardAt,prior510,boosted:boost510(left510,limit510)>0});
  }
  const set=(target,value)=>display425(target,'textContent',value);
  const pos=['左侧','中左','中右','右侧'];
  let closed510=null;
  function render(){
    const p=snap?.casino?.push;
    const missing=!p||!base;
    const alert=!missing&&!mega&&!p.hasMega&&warning&&fresh552()?warning:'';
    // The closed header only depends on the exit warning and remaining
    // budget, never the detailed table coordinates or wallet history.
    // Always reconcile the board and Mega receipts before this display check.
    if(missing||open)closed510=null;
    else{
      const c=closed510;
      if(c&&c.alert===alert&&c.left510===left510&&c.limit510===limit510&&c.preview552===preview552&&
         c.owner===owner474&&c.played===played&&c.saved===base.played&&
         c.gg===base.gg&&c.k===base.k&&c.mc===base.mc&&c.mega===mega&&
         c.ready===p.hasMega&&c.normal===p.alakaziteNormal&&c.shiny===p.alakaziteShiny&&
         c.done===p.alakaziteDone&&c.lock===snap.lockOnly&&c.travel===snap.travelTo&&
         c.unlocked===snap.story?.unlocked)return;
      closed510={alert,left510,limit510,preview552,owner:owner474,played,saved:base.played,gg:base.gg,k:base.k,mc:base.mc,mega,
        ready:p.hasMega,normal:p.alakaziteNormal,shiny:p.alakaziteShiny,done:p.alakaziteDone,
        lock:snap.lockOnly,travel:snap.travelTo,unlocked:snap.story?.unlocked};
    }
    display425(risk,'hidden',!alert);set(risk,alert);
    if(alert||open&&target)watch552();
    display425(toggle,'hidden',missing);
    display425(details,'hidden',missing||!open);
    display425(strategy,'hidden',missing||!open);
    display425(tracker,'hidden',missing);
    if(missing){set(summary,'等待读取推币记录');return}
    const ahead=Math.max(0,played-base.played),sum=base.gg+ahead,skip=Math.floor(sum/50);
    const k=base.k+skip,gg=sum%50,remaining=50-gg;
    // Only a non-sky launch advances the Mega counter.
    const mc=base.mc+ahead-skip,m=3300-mc;
    const ready=p.hasMega||mega;
    const normal=!!p.alakaziteNormal||!!p.alakaziteDone,shiny=!!p.alakaziteShiny||!!p.alakaziteDone;
    const done=normal&&shiny;
    const remain=Math.max(0,m+Math.floor((m+gg-1)/49));
    const progress=done||ready?3300:Math.max(0,Math.min(3300,mc));
    const status=done?'已集齐 2/2':ready?p.hasMega?'台上待领':mega==='seen'?'等待回台':'等待上台':'还差 '+remain.toLocaleString('zh-CN')+' 枚';
    const nextKey=[normal,shiny,progress,status].join('|');
    if(nextKey!==trackerKey){
      trackerKey=nextKey;
      for(const [tag,got,name] of [[normalTag,normal,'普通'],[shinyTag,shiny,'异色']]){
        set(tag,name+(got?'✓':'○'));display425(tag.dataset,'ready',String(got));
      }
      const first=normal||shiny;
      if(steps.dataset.first!==String(first)){
        steps.dataset.first=String(first);
        display425(other,'value',Number(first));
        other.setAttribute('aria-label',first?'第一颗已收':'第二颗待解锁');
        meter.setAttribute('aria-label',first?'第二颗胡地进化石':'第一颗胡地进化石');
      }
      display425(meter,'value',progress);set(leftTag,status);
      const note='胡地进化石 · 已收 '+(+normal + +shiny)+'/2 · '+(ready||done?status:'有效投币 '+progress+'/3300，'+status);
      tracker.title=note;tracker.setAttribute('aria-label',note+'，查看策略和奖励');meter.setAttribute('aria-valuetext',note);
    }
    const key=JSON.stringify([owner474,!!snap.lockOnly,snap.travelTo,snap.story?.unlocked,k]);
    if(key!==stamp){
      rows=PCP.prizePreview221({...snap,casino:{push:{k}}},'push');
      stamp=key;
    }
    const name=rows[0]?.name;
    const available=limit510?left510:preview552;
    const gap=(limit510||available)&&remaining>available?' · '+(limit510?'本轮':'预算')+'差 '+(remaining-available)+' 枚':'';
    set(summary,ready?(p.hasMega?'胡地进化石在台上 · 请手动瞄准':'胡地进化石'+status+' · 已暂停'):
      '再投 '+remaining+' 枚 · '+(name?pos[k%4]+'落下'+name:'普通空投')+gap);
    if(gap)display425(summary.style,'whiteSpace','normal');
    else if(summary.style.whiteSpace)summary.style.removeProperty('white-space');
    if(toggle.getAttribute('aria-expanded')!==String(open)){
      toggle.setAttribute('aria-expanded',String(open));
      tracker.setAttribute('aria-expanded',String(open));
      container.closest?.('[data-game425=push]')?.toggleAttribute('data-expanded425',open);
    }
    set(toggle,open?'收起':'策略');
    if(!open)return;
    const point=fresh552()?target:null;
    const aimInfo=aim.value==='value'?point?aimText475(point):'智能变速（4~8×提速 · 零极边浪投）：进化石/低档宝石锁正中线，仅橙/超宝石与高价道具在安全内廊[112..160]微偏，近胡地石自动降回 ×1':
      aim.value==='alakazite'?point?aimText475(point):'0折扣极限省币（×1 每扫双连 X=115/157，1.26 枚/秒 = 2.3× 提速，稳态回币 41.3% 不降反升）：仅橙/超宝石单点抢救，近胡地石 ≤20 投串行零过冲':
      aim.value==='alakazite3'?point?aimText475(point):'高速省币（×1 每扫三连 X=95/136/177，1.89 枚/秒 = 3.3× 提速，稳态回币 38.8%）：后排叠层自动降双连，仅橙/超宝石与近胡地石降单投':
      aim.value==='center'?point?aimText475(point):'经典省币（×1 单投正中线 X=136，回币约 40.2%）：仅橙/超宝石在安全内廊[112..160]抢救，进化石与低档宝石绝不偏边':
      aim.value==='items'?point?aimText475(point):'暂无可用位置，先投中间三点':
      aim.value==='pulse'?'在中间三个位置轮换投币':'上一枚落下就投，不等待瞄准';
    set(modeInfo,aim.value==='value'?aimInfo+'。投币前再核对位置，避免投偏。橙/超级宝石必留。':(aim.value==='alakazite'||aim.value==='alakazite3'||aim.value==='center')?aimInfo+'。投币前再核对位置，防止手机卡顿时投偏。目标是用最少的币刷齐 2 颗胡地石。':aim.value==='items'?aimInfo+(limit510>=protectAt510?
      left510>64?'。长局优先救偏移和稀有道具，可能多耗币。':'。收尾优先推近处道具。':
      '。道具优先，满 '+protectAt510+' 投加强侧边纠偏，可能多耗币。'):aimInfo);
    // Exact inputs to the read-only item report. Recheck the live counters
    // and the Mega warning above even on an unchanged or lagging board.
    const key426=JSON.stringify([key,p.table,session?.at,session?.items,session?.paid,session?.won]);
    if(reportKey!==key426){
      report=PCP.pushReport426(p,session);
      reportKey=key426;
    }
    const signature=key426+'|'+trackerKey+'|'+remaining;
    if(drawn===signature)return;
    drawn=signature;
    const net=report.net;
    const known=session&&Number.isSafeInteger(session.paid)&&session.paid>0&&session.paid%price===0&&
      Number.isSafeInteger(session.won)&&session.won>=0;
    const efficiency=known?' · 回币 '+(100*report.cash/report.paid).toFixed(1)+'%'+
      (session.items?' · 每百投实收 '+(100*price*report.pieces/report.paid).toFixed(1)+' 件':''):'';
    let itemMoney570=0;
    if(session?.items&&typeof PCP.pushItemEconomy570==='function'){
      for(const [ik,cnt] of Object.entries(session.items)){
        const n=Number.isSafeInteger(cnt)&&cnt>0?cnt:0;
        if(n)itemMoney570+=PCP.pushItemEconomy570(ik,snap).sellMoney*n;
      }
    }
    const itemEqCoins570=PCP.COIN_MONEY_EV570?itemMoney570/PCP.COIN_MONEY_EV570:0;
    const unifiedNet570=known?net+itemEqCoins570:0;
    const ecoLine570=known&&itemMoney570>0?' · 道具折现 +'+itemMoney570.toLocaleString('zh-CN')+'₽（≈+'+itemEqCoins570.toFixed(1)+'币）· 综合'+(unifiedNet570>=0?'净赚 +':'净花 ')+Math.abs(unifiedNet570).toFixed(1)+' 币':'';
    const facts=['台上　'+(report.board||'暂无道具'),
      session?.items?'本场实收 '+report.pieces+' 件　'+(report.received||'暂无道具'):'本场实收待同步',
      known?'本场　花 '+report.paid+'，收回 '+report.cash+'，'+(net>0?'净赚 '+net:net<0?'净花 '+(-net):'持平')+' 代币'+efficiency+ecoLine570:'本场暂无已核对的投币记录',
      ready?'推入绿色奖槽才能拿到胡地进化石':p.alakaziteDone?'胡地进化石已集齐':
        '胡地进化石　还需 '+remain.toLocaleString('zh-CN')+' 枚（含普通空投）'];
    if(!done)facts[3]+=' · '+progress+'/3300'+(ready?' · 掉失会回台':normal?' · 下一颗异色':shiny?' · 下一颗普通':' · 首颗异色 10%');
    facts.push('左、右绿槽才入账。中间、两端和侧洞无回收，金币雨落台不算收入。');
    if(rows.length)facts.push('普通空投 · 推到绿槽才算拿到',...rows.map((r,i)=>'再投 '+(remaining+50*i)+' 枚　'+pos[(k+i)%4]+' · '+r.name));
    const nodes=details.children;
    while(nodes.length<facts.length)details.append(document.createElement('div'));
    while(nodes.length>facts.length)details.lastElementChild.remove();
    facts.forEach((s,i)=>{
      const row=nodes[i];
      if(row.textContent===s)return;
      if(i<6){row.style.cssText=i===5?'color:#badbff;margin-top:4px':'';set(row,s);return}
      row.style.cssText='display:grid;grid-template-columns:auto 1fr;gap:6px;align-items:center';
      const pair=s.split('　');
      if(!row.children.length)row.append(document.createElement('span'),document.createElement('span'));
      set(row.firstElementChild,pair[0]+'　');set(row.lastElementChild,pair[1]);
    });
  }
  toggle.onclick=e=>{e.stopPropagation();open=!open;render()};
  summary.onclick=tracker.onclick=()=>toggle.click();
  tracker.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!e.repeat)toggle.click()}
  };
  return {
    toggle,aim,render,
    preview552(n){if(preview552!==n){preview552=n;render()}},
    destroy552(){clearTimeout(expiry552);expiry552=0;cancelRender552()},
    budget510(limit=0){
      preview552=0;
      setLeft510(limit,limit);
      remember475();
      render();
    },
    target474(){return fresh552()?target:null},
    boardMeta582(){
      if(!lastBoard)return null;
      const d=Array.isArray(lastBoard.dens582)?lastBoard.dens582:null;
      const congested=d?d[3]>=12||d[4]>=355:false;
      const ahead=base?Math.max(0,played-base.played):0;
      const sum=base?base.gg+ahead:0,skip=Math.floor(sum/50),gg=sum%50,remainToSky=base?50-gg:null;
      const p=snap?.casino?.push;
      let remainToMega=null;
      if(p&&base&&!p.alakaziteDone&&!(p.alakaziteNormal&&p.alakaziteShiny)&&!p.hasMega&&!mega){
        const mc=base.mc+ahead-skip,m=Math.max(0,3300-mc);
        remainToMega=Math.max(0,m+Math.floor((m+gg-1)/49));
      }
      return {t:lastBoard.t,boardAt,congested,remainToMega,remainToSky};
    },
    reaim570(){if(lastBoard){target=pushAim474({board474:lastBoard},prior510,left510,limit510,aim.value);remember475()}},
    settings(){if(!open)toggle.click()},
    update(s,ledger){
      const owner=JSON.stringify([s?.seed?.id,s?.seed?.since,s?.linkSide]);
      if(owner!==owner474){
        owner474=owner;limit510=left510=preview552=0;prior510=null;warning='';
        const m=memory?.get(owner);
        base=m?.base||null;played=m?.played||0;mega=m?.mega||false;
        lastBoard=m?.lastBoard||null;target=m?.target||null;boardAt=m?.boardAt||0;prior510=m?.prior510||null;
        warning=risk552(lastBoard?.items);
        if(m?.boosted&&target&&lastBoard)target=pushAim474({board474:lastBoard},prior510,0,0,aim.value);
        snap=null;
      }
      const p=s?.casino?.push,board=p?.board474;
      // A save can arrive after its successor. Never renew an old target
      // or undo an inventory receipt with an older physics tick.
      if(p&&base&&(p.played<base.played||board&&lastBoard&&board.t<lastBoard.t)){
        if(!snap)target=null;
        render();return;
      }
      snap=s;session=ledger;
      if(!board){target=null;warning=''}
      else if(board!==lastBoard){
        const changed=!lastBoard||!sameBoard475(board.items,lastBoard.items);
        if(changed||!warning&&board.t!==lastBoard?.t&&!target)warning=risk552(board.items);
        // A duplicate tick says nothing about motion. On the first new
        // stationary tick, recompute once without the previous correction.
        if(changed||target?.drift&&board.t>lastBoard.t||!target&&board.t!==lastBoard?.t){
          prior510=target;
          target=pushAim474(p,prior510,left510,limit510,aim.value);
        }else if(target&&target.t!==board.t){prior510=null;target={...target,t:board.t}}
        if(!lastBoard||board.t>lastBoard.t)boardAt=performance.now();
        lastBoard=board;
      }
      if(p){
        const n=base?p.played-base.played:0;
        const gained=base&&((p.alakaziteNormal&&!base.normal)||(p.alakaziteShiny&&!base.shiny));
        // Native mc resets before the two flights are packed. During a
        // failed drop the stone disappears for another 1.4 s before return.
        // A fresh inventory flag or resumed effective counter is evidence
        // that this hold ended. Mere absence from the board is not.
        if(p.hasMega)mega='seen';
        else if(p.alakaziteDone||gained||mega&&base&&base.mc===0&&n>0&&p.mc>0)mega=false;
        else if(!mega&&n>0&&base.mc+n-Math.floor((base.gg+n)/50)>=3300)mega='flight';
        if(!base||p.played>played||p.played===played&&(
          p.k===base.k+Math.floor((base.gg+n)/50)&&p.gg===(base.gg+n)%50)){
          base={played:p.played||0,mc:p.mc||0,k:p.k||0,gg:p.gg||0,normal:!!p.alakaziteNormal,shiny:!!p.alakaziteShiny};
          played=base.played;
        }
        remember475();
      }
      render();
    },
    coin(count,left,recycle568){
      const updated=limit510&&Number.isSafeInteger(left)&&left>=0&&(recycle568?left!==left510:left<left510);
      if(updated)setLeft510(left,recycle568?Math.max(limit510,left):limit510);
      if(!base||Number.isSafeInteger(count)&&count<=played){
        if(updated){remember475();queueRender552()}
        return;
      }
      played++;
      const n=played-base.played;
      if(!mega&&!snap?.casino?.push?.alakaziteDone&&base.mc+n-Math.floor((base.gg+n)/50)>=3300)mega='flight';
      remember475();
      queueRender552();
    },
    blocked:()=>!!mega||!!snap?.casino?.push?.hasMega
  };
}
PCP.pushForecast426=forecast426;
// Read just the indicator on the game's own canvas. Never synthesize a
// pointer event there: touching it is itself a paid action.
function cue427(bytes,gl){
  let lo=-1,hi=-1;
  const len=bytes.length,altR=gl?90:255,altG=gl?26:255,altB=gl?32:255;
  for(let i=0;i<len;i+=4){
    const r=bytes[i];
    if(r!==255&&r!==altR)continue;
    if(bytes[i+3]!==255)continue;
    const g=bytes[i+1],b=bytes[i+2];
    if(!(r===255&&g===90&&b===90)&&!(r===altR&&g===altG&&b===altB))continue;
    const x=i>>>2;
    if(lo<0)lo=x;
    else if(hi+1!==x)return null;
    hi=x;
  }
  // Display-P3 / WebGL antialiasing fallback (tight +-5 RGB) only when exact 3D scan finds nothing.
  if(lo<0&&gl){
    for(let i=0;i<len;i+=4){
      if(bytes[i+3]<250)continue;
      const r=bytes[i],g=bytes[i+1],b=bytes[i+2];
      const match=(r>=250&&g>=85&&g<=95&&b>=85&&b<=95)||(r>=85&&r<=95&&g>=21&&g<=31&&b>=27&&b<=37);
      if(!match)continue;
      const x=i>>>2;
      if(lo<0)lo=x;
      else if(hi+1!==x)return null;
      hi=x;
    }
  }
  if(lo<0||(gl?hi-lo<2||hi-lo>5:hi-lo!==2))return null;
  const x=gl?136+((lo+hi+1)/2-190)/1.134:((lo+hi)/2-28)*272/248;
  return x>=7&&x<=265?x:null;
}
function aimClock427(machine){
  const host=machine.querySelector('.cs-ubox');
  const source=host?.querySelector('canvas.cs-u3d')||host?.querySelector('canvas');
  const gl=source?.classList.contains('cs-u3d');
  const w=gl?380:304;
  if(!source||source.width!==w||source.height!==(gl?423:338)||typeof requestAnimationFrame!=='function')return null;
  // One row on two frames to calibrate. The game advances by at most
  // 33 ms per rendered frame and reverses every 1.6 s at native ×1.
  const row=document.createElement('canvas');row.width=w;row.height=1;
  const ctx=row.getContext('2d',{willReadFrequently:true});
  if(!ctx)return null;
  const speed=254/1600;
  let frame=0,prev=null,elapsed=0,anchor=null,first=null,tries=0,skip=false,expiry=0,dir=1;
  function cancel(){if(frame)cancelAnimationFrame(frame);frame=0;skip=true}
  function read(){
    ctx.drawImage(source,0,gl?12:4,w,1,0,0,w,1);
    return cue427(ctx.getImageData(0,0,w,1).data,gl);
  }
  function readResilient582(){
    const rows=gl?[12,11,13]:[4,3,5];
    for(let i=0;i<rows.length;i++){
      ctx.drawImage(source,0,rows[i],w,1,0,0,w,1);
      const x=cue427(ctx.getImageData(0,0,w,1).data,gl);
      if(x!=null)return x;
    }
    return null;
  }
  function tick(t){
    frame=0;
    if(skip||!source.isConnected||document.hidden){skip=true;return}
    if(prev!==null)elapsed+=Math.min(33,Math.max(0,t-prev));
    prev=t;
    if(anchor!==null&&elapsed>=expiry){anchor=null;first=null;tries=0}
    if(anchor===null&&(!first||elapsed-first.t>=65)){
      let x;
      try{x=read()}catch(_){skip=true;return}
      if(++tries>=6){skip=true;return}
      if(x!=null){
        if(first&&Math.abs(x-first.x)>=5&&Math.abs(Math.abs(x-first.x)-(elapsed-first.t)*speed)<=1.5){
          dir=Math.sign(x-first.x);
          anchor=elapsed-dir*(x-136)/speed;
          expiry=elapsed+16000;
        }else first={x,t:elapsed};
      }
    }
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  return {cancel,failed:()=>skip,ready:()=>anchor!==null,delay(target=136){
    if(skip)return 0;
    if(anchor===null)return 85;
    // Each pass reverses. The offset therefore changes sign at each
    // crossing. Use the same clock for all three lanes and only sample
    // the canvas again on expiry.
    const dt=elapsed-anchor,pass=Math.floor((dt+800)/1600);
    const offset=(target-136)*(pass%2?-dir:dir)/speed;
    const phase=dt-pass*1600-offset;
    if(phase>=-24&&phase<=24)return 0;
    return Math.max(16,Math.ceil((phase<0?0:1600-2*offset)-phase-16));
  },leadDelay582(target=136,leadPx=0){
    if(skip)return 0;
    if(anchor===null)return 85;
    // Compensate ~1 frame (~2.5px) launch latency + half-burst leadPx along current sweep direction.
    const dt=elapsed-anchor,pass=Math.floor((dt+800)/1600);
    const curDir=pass%2?-dir:dir,shift=leadPx+2.5;
    const aimA=Math.max(14,Math.min(258,target-curDir*shift));
    const offsetA=(aimA-136)*curDir/speed;
    const phase=dt-pass*1600-offsetA;
    if(phase>=-24&&phase<=24)return 0;
    if(phase<0)return Math.max(16,Math.ceil(-phase-16));
    const nextDir=-curDir;
    const aimB=Math.max(14,Math.min(258,target-nextDir*shift));
    const offsetB=(aimB-136)*nextDir/speed;
    return Math.max(16,Math.ceil(1600+offsetB-offsetA-phase-16));
  },verify582(target=136,tol=22){
    if(skip||anchor===null)return {ok:false,unready:true};
    let live=null;
    try{live=readResilient582()}catch(_){return {ok:true,unreadable:true}}
    if(live==null)return {ok:true,unreadable:true};
    if(Math.abs(live-target)<=tol)return {ok:true,x:live};
    // Drifted (e.g. mobile lag frames exceeded 33ms cap): drop stale anchor immediately!
    anchor=null;first=null;tries=0;
    return {ok:false,x:live,drifted:true};
  },verifyLead582(target=136,leadPx=0,tol=24){
    if(skip||anchor===null)return {ok:false,unready:true};
    const dt=elapsed-anchor,pass=Math.floor((dt+800)/1600);
    const curDir=pass%2?-dir:dir,shift=leadPx+2.5;
    const expected=Math.max(14,Math.min(258,target-curDir*shift));
    let live=null;
    try{live=readResilient582()}catch(_){return {ok:true,unreadable:true}}
    if(live==null)return {ok:true,unreadable:true};
    if(Math.abs(live-expected)<=tol)return {ok:true,x:live,expected};
    anchor=null;first=null;tries=0;
    return {ok:false,x:live,expected,drifted:true};
  }};
}
PCP.cue427=cue427;
PCP.aimClock427=aimClock427;
// The native queue charges when a flight starts. The game lands the
// coin on the first render frame at least 760 ms later. This deadline
// survives pause, stop, a fresh budget and remounts of the same page.
const flightMs436=760;
let landAt436=0,aimChoice440=null;
function pushBudget502(owner,coins){
  const spend=Number.isSafeInteger(coins)&&coins>0?coins:0;
  return {pct:100,count:quota502(coins,100),recycle:true,keep:0,spend};
}
function quota502(coins,pct=100){
  return Number.isSafeInteger(coins)&&coins>0?Math.floor(coins*pct/(100*price)):0;
}
PCP.pushBudget502=pushBudget502;
function fmtEta574(sec){
  const s=Math.max(0,Math.round(sec||0));
  if(s<60)return Math.max(1,s)+' 秒';
  const m=Math.round(s/60);
  if(m<60)return m+' 分钟';
  const h=Math.floor(m/60),rm=m%60;
  return rm?h+' 小时 '+rm+' 分':h+' 小时';
}
// Empirical baseline from 192 official 0.6.332 physics boards (60,480 shots):
// returnRate ~0.362, green-pocket collection ~0.71 items / 100 shots,
// official csPushSkyPick: 55% gem (12% tier 2/3), 30% evo stone (25k₽), 15% evo item (125k₽) => 26,250₽/sky.
function pushDrainPlan574(coins,snap,session,mode='value',runState=null){
  const bal=Number.isSafeInteger(coins)&&coins>=0?coins:0;
  const directDrops=Math.floor(bal/price);
  if(directDrops<1)return {coins:bal,directDrops:0,remainShots:0,estReturnCoins:0,etaSec:0,etaText:'0 秒',returnRate:0.362,secPerShot:1.85,skyDrops:0,estItems:0,estHighGems:0,estSellMoney:0,estSellCoinEq:0,mega:null};
  const priorW=40,priorR=mode==='alakazite'?0.413:mode==='alakazite3'?0.388:mode==='center'?0.402:mode==='direct'?0.274:0.362;
  let obsDrops=0,obsWon=0;
  if(runState&&runState.done>=5){obsDrops+=runState.done;obsWon+=Math.max(0,runState.income||0)}
  else if(session&&Number.isSafeInteger(session.paid)&&session.paid>=price*5&&Number.isSafeInteger(session.won)&&session.won>=0){
    obsDrops+=Math.floor(session.paid/price);obsWon+=session.won;
  }
  const rawRate=(priorW*price*priorR+obsWon)/((priorW+obsDrops)*price);
  const returnRate=Math.max(0.15,Math.min(0.65,rawRate));
  // VX585: 'alakazite' x1 2-tap ~0.80s/shot (41.3% 0-loss), 'alakazite3' x1 3-tap ~0.53s/shot (38.8%),
  // 'value' smart ~0.38s/shot, 'direct' ~0.88s/shot, 'center' x1 1-tap ~1.60s/shot, 'items' ~1.85s/shot.
  const baseSec=mode==='value'?0.38:mode==='alakazite3'?0.53:mode==='alakazite'?0.80:mode==='direct'?0.88:mode==='center'?1.60:1.85;
  let secPerShot=baseSec;
  if(runState&&runState.done>=12&&runState.startedAt>0){
    const elapsedSec=Math.max(1,(performance.now()-runState.startedAt)/1000);
    const liveSec=Math.max(0.06,Math.min(4.5,elapsedSec/runState.done));
    const w=Math.min(0.75,runState.done/48);
    secPerShot=baseSec*(1-w)+liveSec*w;
  }
  const remainShots=Math.max(directDrops,Math.round(bal/(price*(1-returnRate))));
  const estReturnCoins=Math.max(0,remainShots*price-bal);
  const etaSec=Math.round(remainShots*secPerShot);
  const p=snap?.casino?.push;
  const gg=Math.max(0,Math.floor(+(p?.gg||0)))%50;
  const skyDrops=Math.floor((gg+remainShots)/50);
  const estItems=Math.round(remainShots*0.0071*10)/10;
  // 0.71 items/100 shots = ~35.5% green-pocket capture of 1/50 sky cadence; scale expected sky rewards by green capture rate (~0.355).
  const capFrac=0.355;
  const estHighGems=Math.round(skyDrops*capFrac*0.55*0.12*10)/10;
  const estSellMoney=Math.round(skyDrops*capFrac*26250);
  const ev=PCP.COIN_MONEY_EV570||1081.96;
  const estSellCoinEq=Math.round(estSellMoney/ev);
  let mega=null;
  if(p){
    const done=!!p.alakaziteDone||(!!p.alakaziteNormal&&!!p.alakaziteShiny);
    const ready=!!p.hasMega;
    if(!done&&!ready){
      const mc=Math.max(0,Math.floor(+(p.mc||0)));
      const m=Math.max(0,3300-mc);
      const remainToMega=Math.max(0,m+Math.floor((m+gg-1)/49));
      const needStones=(p.alakaziteNormal?0:1)+(p.alakaziteShiny?0:1);
      const secondDrops=needStones>1?Math.ceil(3300*50/49):0;
      const remainBoth=remainToMega+secondDrops;
      const estNetCoinsBoth=Math.round(remainBoth*price*(1-returnRate));
      const willTrigger=remainToMega>0&&remainShots>=remainToMega;
      mega={remainToMega,willTrigger,etaText:willTrigger?fmtEta574(remainToMega*secPerShot):'',leftAfter:Math.max(0,remainToMega-remainShots),needStones,remainBoth,estNetCoinsBoth};
    }
  }
  return {coins:bal,directDrops,remainShots,estReturnCoins,etaSec,etaText:fmtEta574(etaSec),returnRate,secPerShot,skyDrops,estItems,estHighGems,estSellMoney,estSellCoinEq,mega};
}
PCP.pushDrainPlan574=pushDrainPlan574;
function fmtMoney574(v){
  if(v>=1e6)return (v/1e6).toFixed(1).replace(/\.0$/,'')+'M₽';
  if(v>=1e4)return (v/1e4).toFixed(1).replace(/\.0$/,'')+'万₽';
  return v.toLocaleString('zh-CN')+'₽';
}
function flight436(){landAt436=performance.now()+flightMs436}
function mount({screen,box,owner,guard,snapshot,refresh,forecast}){
  const sum=screen.querySelector('#cs-sum'),machine=screen.querySelector('.cs-push');
  if(!sum||!machine)return null;
  const get=q=>machine.querySelector(q);
  const total=()=>number(sum.querySelector('b')?.textContent);
  const credit=()=>Math.floor((amount||0)/price);
  if(forecast?.aim){
    if(aimChoice440?.owner!==owner)aimChoice440=null;
    forecast.aim.value=aimChoice440?.mode||'value';
  }
  const native=()=>{
    const button=get('.cs-uauto');
    return button?.getAttribute('aria-pressed')==='false'&&!button.classList.contains('on');
  };
  const el=document.createElement('div');
  el.dataset.push425='';el.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;min-width:0;font-variant-numeric:tabular-nums';
  el.innerHTML='<input data-count425 type="hidden">'+
    '<button type="button" class="btn gold" data-go425>一键投完所有</button><button type="button" class="btn red" data-stop425>停止</button>'+
    '<div data-note425 role="status" style="width:100%;line-height:1.45;color:#b6defb"></div>'+
    '<div data-plan574 hidden><div data-plan-eta574></div><div data-plan-ret574></div></div>';
  for(const b of el.querySelectorAll('button'))b.style.cssText='flex:1;white-space:nowrap;min-width:0;min-height:40px;padding:4px 8px;font:600 13px system-ui';
  box.prepend(el);
  const q=k=>el.querySelector('[data-'+k+'425]'),input=q('count'),go=q('go'),stop=q('stop'),note=q('note');
  const planBox=el.querySelector('[data-plan574]'),planEta=el.querySelector('[data-plan-eta574]'),planRet=el.querySelector('[data-plan-ret574]');
  // Keep the native controls in reach above the mobile navigation bar.
  // The game fits its own canvas on resize. Never scale the touch surface.
  if(forecast?.toggle&&!forecast.aim)note.before(forecast.toggle);
  if(forecast?.aim){
    const mode=document.createElement('div');mode.dataset.line474='';
    const select=forecast.aim,label=select.closest('label');
    for(const opt of select.options){
      opt.textContent=opt.value==='pulse'?'中间三点':opt.textContent.split(' · ')[0];
    }
    note.before(mode);mode.append(select);label?.remove();
    if(forecast.toggle)mode.append(forecast.toggle);
    el.dataset.hasLine474='';
  }
  casinoStyle438(el);
  let run=null,settled=null,timer=null,frame436=0,aimFrame574=0,message='',amount=total(),quit=false,own=false,blocked=false;
  let lastSnap574=null,lastSession574=null,lastPlanSig582='';
  // A new budget can begin before the game's next periodic save. Keep a
  // confirmed baseline on this table only, independent of the result label.
  let ledger=null;
  function baseline(){
    if(ledger?.coins===amount&&!ledger.pending)return ledger;
    const c=snapshot(),p=c?.push;
    if(!p||c.coins!==amount||![p.played,p.paid,p.won].every(n=>Number.isSafeInteger(n)&&n>=0))return null;
    // A bonus from another activity can mask a debit. A provisional
    // credit is never part of the next budget's starting win counter.
    if(ledger&&(p.played<ledger.played||p.paid<ledger.paid||p.won<ledger.won))return null;
    return ledger={coins:amount,played:p.played,paid:p.paid,won:p.won};
  }
  const leftDrops568=()=>amount===null?0:Math.max(0,Math.floor(amount/price));
  const done568=r=>r.recycle?leftDrops568()<1:r.done===r.limit;
  input.value=String(quota502(amount,100));
  function valid(){
    return !quit&&screen.isConnected&&screen.classList.contains('active')&&screen.dataset.tab==='push'&&
      el.isConnected&&el.parentNode===box&&screen.contains(box)&&sum===screen.querySelector('#cs-sum')&&machine===screen.querySelector('.cs-push');
  }
  function renderPlan574(){
    const cap=credit();
    if(!planBox||amount===null||cap<1){lastPlanSig582='';display425(planBox,'hidden',true);return}
    const mode=forecast?.aim?.value||'value';
    const fakeSnap=lastSnap574||{casino:snapshot?.()};
    const pPush=fakeSnap?.casino?.push;
    const sig582=amount+'|'+mode+'|'+(run?run.done+':'+run.income+':'+(run.smartTag582||''):'0')+'|'+(lastSession574?.paid||0)+':'+(lastSession574?.won||0)+'|'+(pPush?.mc||0)+':'+(pPush?.gg||0)+':'+(pPush?.hasMega?1:0)+':'+(pPush?.alakaziteDone?1:0);
    if(sig582===lastPlanSig582&&!planBox.hidden)return;
    lastPlanSig582=sig582;
    const p=pushDrainPlan574(amount,fakeSnap,lastSession574,mode,run);
    display425(planBox,'hidden',false);
    const fmt=x=>x.toLocaleString('zh-CN');
    const modeTag=run?.smartTag582?' · '+run.smartTag582:'';
    const etaLine=run?
      '⏱ 剩 '+fmt(amount)+' 币 → 约 '+fmt(p.remainShots)+' 投 · 预计还需 '+p.etaText+'（回币 '+Math.round(p.returnRate*100)+'%'+modeTag+'）':
      '⏱ 投完 '+fmt(amount)+' 币约 '+fmt(p.remainShots)+' 投 · 预计 '+p.etaText+' · 约回 '+fmt(p.estReturnCoins)+' 币';
    const retParts=['🎁 预计 '+fmt(p.skyDrops)+' 次空投，约 '+p.estItems+' 件'];
    if(p.estSellMoney>0)retParts.push('折现约 '+fmtMoney574(p.estSellMoney)+'（≈'+fmt(p.estSellCoinEq)+'币）');
    if(p.estHighGems>=0.1)retParts.push('紫/橙宝石约 '+p.estHighGems+' 颗');
    if(p.mega){
      retParts.push(p.mega.willTrigger?
        '💎 约第 '+fmt(p.mega.remainToMega)+' 投触发胡地石（'+p.mega.etaText+'后自动暂停）':
        '💎 投完后距胡地石还差约 '+fmt(p.mega.leftAfter)+' 枚');
    }
    const retLine=retParts.join(' · ');
    display425(planEta,'textContent',etaLine);
    display425(planRet,'textContent',retLine);
  }
  function view(){
    const cap=credit(),r=run,manualReady=!r&&!blocked&&native();
    if(!r){
      display425(input,'value',String(cap));
      forecast?.preview552?.(cap);
    }
    display425(input,'disabled',!!r);
    display425(input,'max',String(r?r.limit:cap));
    if(forecast?.aim)display425(forecast.aim,'disabled',!!r);
    display425(stop.style,'display',r?'':'none');
    el.toggleAttribute('data-running425',!!r);
    const waitingDone=r&&(r.recycle?(done568(r)&&!r.drainUntil568):r.done===r.limit);
    const label=!r?'一键投完所有':r.halt?'待结算':waitingDone?'等待中':r.pause?'继续':'暂停';
    if(go.textContent!==label)go.textContent=label;
    display425(go,'title',!r&&cap?'一键投光全部 '+amount+' 代币（含推回币，直到 <10 币）':label);
    display425(go,'disabled',r?!!(r.halt||waitingDone||r.pause&&r.wait):!manualReady||!!forecast?.blocked?.()||!cap);
    const txt=blocked?'扣款未确认，请重新进入推币机':r?line(r,r.halt||(r.pause?'已暂停':r.phase||'')):
      message||(!manualReady?'请先关掉原生自动':amount===null?'正在读余额':!cap?'余额不足 10 代币':'回币会继续投，胡地进化石上台时自动暂停');
    if(note.textContent!==txt)note.textContent=txt;
    display425(note,'hidden',!!(message&&settled?.summary?.isConnected&&txt===message&&message.startsWith(settled.text)));
    renderPlan574();
  }
  function confirmed570(r){
    return !r.wait&&r.receipt474===r.done&&r.income===r.confirmedIncome;
  }
  function summary570(r){
    const span=el.querySelector('[data-receipt570] span');
    if(!span)return;
    const spent=r.done*price,back=r.income,net=back-spent;
    let result='回币待核对';
    if(confirmed570(r)){
      const netTxt=net>0?'净赚 +'+net+' 币':net<0?'净花 '+(-net)+' 币':'持平';
      result='回 '+back+'（回币率 '+Math.round(back*100/spent)+'%）· '+netTxt;
    }
    const title=settled?.run===r?settled.text:'本局小结';
    display425(span,'textContent','🧾 '+title+' · 投 '+r.done+' 枚 · 扣 '+spent+' · '+result+r.elapsed570);
  }
  function line(r,prefix){
    const coins=r.recycle?('已投 '+r.done+' 枚（剩 '+Math.max(0,amount||0)+' 币）'):('已投 '+r.done+'/'+r.limit+' 枚');
    const net=r.income-r.done*price,confirmed=confirmed570(r);
    return [prefix,coins,r.wait?'等扣款':'已扣 '+r.done*price,r.income?(confirmed?'收回 ':'待核收回 ')+r.income:'',
      !r.wait&&confirmed&&r.done&&prefix?(net<0?'净花 '+(-net):net>0?'净赚 '+net:'持平'):''].filter(Boolean).join(' · ');
  }
  function dropAim(){
    if(frame436){cancelAnimationFrame(frame436);frame436=0}
    if(aimFrame574){cancelAnimationFrame(aimFrame574);aimFrame574=0}
    run?.clock?.cancel();
    if(run){run.clock=null;run.aimSince=null;run.aimPrevMs574=0}
  }
  function finish(text){
    dropAim();clearTimeout(timer);timer=null;
    if(run){
      if(!quit&&!confirmed570(run))reconcile474();
      forecast?.budget510?.();
      message=line(run,text);
      settled=run.done>0&&!run.wait&&(!run.halt||run.halt==='已停止')&&
        ['投完了','已停止'].includes(text)?{run,text}:null;
      if(run.done>0&&!quit){
        run.elapsed570=run.startedAt?(' · 用时 '+fmtEta574((performance.now()-run.startedAt)/1000)):'';
        let pill=el.querySelector('[data-receipt570]');
        if(!pill){
          pill=document.createElement('div');pill.dataset.receipt570='1';pill.setAttribute('role','status');
          pill.style.cssText='grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:4px;padding:4px 8px;border-radius:8px;background:#132a3c;border:1px solid #356785;color:#c9ebff;font:600 12px/1.35 system-ui;font-variant-numeric:tabular-nums';
          el.append(pill);
        }
        pill.textContent='';
        const span=document.createElement('span');
        const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','关闭小结');
        x.style.cssText='min-width:24px!important;min-height:24px!important;padding:0 6px!important;border-radius:6px;background:transparent;color:#9fc0db;border:1px solid #345670;cursor:pointer';
        if(settled)settled.summary=pill;
        x.onclick=()=>{pill.remove();if(settled?.summary===pill)settled.summary=null;note.hidden=false};
        pill.append(span,x);summary570(run);
      }
    }
    run=null;
    if(!quit)view();
  }
  function stopNow(why){
    if(why!=='已停止')ledger=null;
    if(!run)return;
    if(why!=='已停止')run.base=null;
    // A stop never sends another input. The one native click already sent
    // may debit later. Keep its receipt open and prevent a second start.
    if(run.wait){dropAim();run.halt=why;view();return}
    finish(why);
  }
  function schedule(ms){
    clearTimeout(timer);
    timer=setTimeout(step,ms);
  }
  function debit(r,stepCount=1){
    if(!r.wait||r!==run)return;
    const k=Math.max(1,Math.min(stepCount,r.inFlight582||1));
    r.done+=k;
    r.inFlight582=Math.max(0,(r.inFlight582||1)-k);
    r.sync=0;r.aimSince=null;r.drainUntil568=0;
    const b=r.base;
    ledger=b?{coins:amount,played:b.played+r.done,paid:b.paid+price*r.done,won:b.won+(r.confirmedIncome||0),pending:r.income!==(r.confirmedIncome||0)}:null;
    forecast?.coin(ledger?.played,r.recycle?leftDrops568(r):r.limit-r.done,r.recycle);
    clearTimeout(timer);
    if(r.inFlight582>0){
      r.until=performance.now()+11000+r.inFlight582*260;
      if(!r.halt)r.phase=(r.smartTag582||'连投中')+' · 余 '+r.inFlight582;
      schedule(1100);
      view();
      return;
    }
    r.wait=false;
    // The save can arrive before the native balance changes. The earlier
    // receipt check intentionally waits for both to show the same debit.
    if(!confirmed570(r))reconcile474();
    if(r.halt)return finish(r.halt);
    if(!r.recycle&&r.done===r.limit)r.pause=false;
    if(r.waitLand582!==false){
      flight436();
      r.phase='等硬币落下';
      if(!r.pause)schedule(flightMs436);
    }else{
      const gap=Math.max(24,(cadenceMs582[r.batchQty582]||200)-35);
      r.nextFireAt582=performance.now()+gap;
      r.phase=r.smartTag582||'智能续推';
      if(!r.pause)schedule(gap);
    }
    view();
  }
  function change(next){
    if(next===amount)return;
    const before=amount;amount=next;
    if(next===null||before===null){stopNow('余额读不到');return}
    const delta=next-before,r=run;
    if(delta>0&&!r?.wait&&ledger)ledger={...ledger,coins:next,pending:true};
    if(!r){
      display425(input,'value',String(credit()));
      if(delta===-price){flight436();forecast?.coin()}
      if(delta<0){ledger=null;settled=null}
      if(settled&&delta>0){
        settled.run.income+=delta;
        message=line(settled.run,settled.text);
        summary570(settled.run);
      }
      return;
    }
    if(delta>0){
      if(r.base)r.income+=delta;
      if(r.recycle){
        forecast?.coin(ledger?.played,leftDrops568(r),true);
        if(r.drainUntil568&&!r.pause&&!r.halt&&!r.wait&&leftDrops568(r)>=1){
          r.drainUntil568=0;r.phase='';schedule(80);
        }
      }
      return;
    }
    if(r.wait&&delta<0&&delta%price===0&&-delta/price<=(r.inFlight582||1)){debit(r,-delta/price);return}
    if(delta===-price)flight436();
    stopNow('还有别的扣款');
  }
  function updates(records){
    const old=amount;
    // Ba() replaces #cs-sum's children. Consume intermediate balances in
    // order, including two writes in a single frame (debit then prize).
    for(const row of records)for(const node of row.addedNodes){
      const b=node.matches?.('b')?node:node.querySelector?.('b');
      if(b)change(number(b.textContent));
    }
    change(total());
    if(run&&!native())stopNow('原生自动已接管');
    if(old!==amount||records.some(m=>m.type==='attributes'))view();
  }
  const observer=new MutationObserver(updates);
  observer.observe(sum,{subtree:true,childList:true,characterData:true});
  const loop=get('.cs-uauto');
  if(loop)observer.observe(loop,{attributes:true,attributeFilter:['class','aria-pressed']});
  // Wallet changes also include non-pusher rewards. Reconcile against the
  // native pusher totals before treating a net return as confirmed.
  function reconcile474(){
    const r=run||settled?.run,b=r?.base;
    if(!b||!r.done||r.wait)return;
    const c=snapshot(),p=c?.push;
    if(!p||p.played!==b.played+r.done||p.paid!==b.paid+r.done*price||
      !Number.isSafeInteger(p.won)||p.won<b.won+(r.confirmedIncome||0)||c.coins!==amount)return;
    if(confirmed570(r)&&r.confirmedIncome===p.won-b.won)return;
    // Other rewards may raise the wallet beyond the pusher's return. A
    // return greater than the credited balance is never a verified payout.
    if(b.coins+p.won-b.won-price*r.done>amount||!valid()||guard(owner)==='请核对训练家')return;
    r.receipt474=r.done;r.confirmedIncome=r.income=p.won-b.won;
    ledger={coins:amount,played:p.played,paid:p.paid,won:p.won};
    if(!run&&settled){message=line(r,settled.text);summary570(r)}
  }
  function receipt(){
    const r=run;
    if(!r?.wait||!r.base)return;
    const c=snapshot(),p=c?.push,b=r.base;
    // A simultaneous prize can mask one or more debits in a batch. Use paired
    // native totals only when the initial and final ledgers reconcile to the header.
    if(!p||!Number.isSafeInteger(p.won)||p.won<b.won+(r.confirmedIncome||0)||c.coins!==amount)return;
    const delta=p.played-(b.played+r.done);
    const cap=Math.max(1,r.inFlight582||1);
    if(delta<1||delta>cap)return;
    if(p.paid!==b.paid+price*(r.done+delta)||b.coins+p.won-b.won-price*(r.done+delta)!==amount)return;
    r.income=r.confirmedIncome=p.won-b.won;r.receipt474=r.done+delta;debit(r,delta);
  }
  function reasons(){
    if(!valid())return '已离开推币机';
    if(!native())return '原生自动已接管';
    const why=guard(owner);
    if(why&&why!=='同步中')return why;
    return forecast?.blocked()?'请手动瞄准胡地进化石':why;
  }
  function checkReceipt475(){
    const why=reasons();
    if(why&&why!=='同步中'){
      // A stone can appear before the same launch's wallet update.
      // Stop immediately, yet keep its verified account and totals to
      // settle that one click. All other guards invalidate the baseline.
      if(!run?.wait||!['请手动瞄准胡地进化石','胡地进化石在台上，请手动瞄准'].includes(why))return stopNow(why);
      dropAim();run.halt=why;
    }
    receipt();
  }
  function armLaunch582(r,wantQty=1){
    const qty=get('.cs-uqty'),launch=get('.cs-ulaunch');
    const count=()=>number(qty?.textContent.trim().replace(/^×/,''));
    const cost=()=>number(launch?.querySelector('.cs-ucost')?.textContent);
    const usable=b=>b?.isConnected&&!b.disabled&&b.getAttribute('aria-disabled')!=='true';
    const selected=count();
    if(!usable(launch)||!usable(qty)||!quantities.includes(selected)||cost()!==price*selected)return finish('请核对发射单价');
    if(r.armed&&r.armed!==selected)return stopNow('发射倍率已变化，请核对');
    let targetQty=quantities.includes(wantQty)?wantQty:1;
    if(targetQty>1&&r.qtyFixed582)targetQty=1;
    if(amount===null||amount<price*targetQty)targetQty=1;
    if(count()!==targetQty){
      for(let i=0;i<quantities.length&&count()!==targetQty;i++){
        const before=count();
        own=true;try{qty.click()}finally{own=false}
        if(run!==r||r.pause)return null;
        const after=count();
        if(after===before&&before===1){
          // Mock or fixed-x1 DOM without qty toggle handler: stay safely in x1.
          r.qtyFixed582=true;targetQty=1;break;
        }
        if(after!==quantities[(quantities.indexOf(before)+1)%quantities.length])return finish('切换到 ×'+targetQty+' 失败');
      }
    }
    const intact=()=>count()===targetQty&&cost()===price*targetQty&&usable(launch)&&usable(qty)&&launch===get('.cs-ulaunch')&&qty===get('.cs-uqty');
    if(!intact())return finish('请核对发射倍率与单价');
    if(total()!==amount||amount===null||amount<price*targetQty)return finish('请核对代币余额');
    r.armed=targetQty;
    return {launch,qty:targetQty,intact};
  }
  function singleLaunch(r){
    const res=armLaunch582(r,1);
    return res?res.launch:null;
  }
  function step(){
    const r=run;if(!r)return;
    if(r.wait){
      checkReceipt475();
      if(run!==r||!r.wait)return;
      const left=r.until-performance.now();
      if(left<=0){blocked=true;r.wait=false;finish('扣款未确认，请重新进入推币机');return}
      // Only a masked or missing debit reaches here. Check the periodic
      // save a few times without resending the click or extending timeout.
      schedule(Math.min(3200,left));
      if(valid()&&r.base)refresh();
      return;
    }
    if(r.pause||r.halt)return;
    const why=reasons();
    if(why&&why!=='同步中')return stopNow(why);
    if(landAt436){
      const left=Math.ceil(landAt436-performance.now());
      if(left>0)return schedule(left);
      // A busy UI can miss a frame. A wall-clock timeout on its own
      // would allow another debit before the game processed the landing.
      if(typeof requestAnimationFrame!=='function')return finish('画面暂停，已停止');
      frame436=requestAnimationFrame(t=>{
        frame436=0;
        if(run!==r||r.pause||r.halt)return;
        if(t>=landAt436)landAt436=0;
        schedule(0);
      });
      return;
    }
    if(done568(r)){
      if(r.recycle){
        const nowDrain=performance.now();
        if(!r.drainUntil568){
          r.drainUntil568=nowDrain+3200;r.phase='等回币落袋';view();
          if(!confirmed570(r)&&r.base)refresh();
          return schedule(350);
        }
        const leftDrain=r.drainUntil568-nowDrain;
        if(leftDrain>0){
          if(r.phase!=='等回币落袋'){r.phase='等回币落袋';view()}
          return schedule(Math.min(350,leftDrain));
        }
      }
      return finish('投完了');
    }
    if(r.drainUntil568)r.drainUntil568=0;
    const now=performance.now();
    if(why==='同步中'){
      if(!r.sync)r.sync=now;
      if(now-r.sync<5400){r.phase='正在同步';view();schedule(320);refresh();return}
    }
    if(why)return finish(why);
    if(!r.base){
      r.base=baseline();
      if(!r.base){
        r.sync||=now;
        if(now-r.sync>=5400)return finish('投币记录还没更新，请稍后重试');
        r.phase='核对投币记录';view();schedule(800);refresh();return;
      }
    }
    r.sync=0;
    if(r.nextFireAt582){
      const waitGap=Math.ceil(r.nextFireAt582-now);
      if(waitGap>0)return schedule(waitGap);
      r.nextFireAt582=0;
    }
    const item=(r.items||r.center584||r.fastAla585)?forecast?.target474?.():null;
    const meta=forecast?.boardMeta582?.()||null;
    const mode585=r.fastAla585|| (r.unified570?'value':r.items?'items':r.direct?'direct':r.pulse?'pulse':'center');
    const smart=pushSmartPlan582({
      mode:mode585,
      leftDrops:leftDrops568(),
      remainToMega:meta?.remainToMega??null,
      remainToSky:meta?.remainToSky??null,
      target:item,
      qtyFixed:r.qtyFixed582,
      congested:meta?.congested||false
    });
    const armed=armLaunch582(r,smart.qty);
    if(!armed)return;
    const launch=armed.launch,batchQty=armed.qty;
    const burstClicks585=batchQty===1&&smart.burst>1?Math.min(smart.burst,Math.max(1,leftDrops568())):1;
    const effectiveLead=(batchQty===smart.qty&&burstClicks585===(smart.burst||1))?smart.leadPx:(burstClicks585===2?20.6:0);
    const useLead585=r.unified570||!!r.fastAla585;
    r.smartTag582=batchQty===smart.qty?smart.tag:'并发精准 · ×1';
    r.waitLand582=smart.waitLand;
    if(!r.direct){
      if(r.aimFallback574>0){
        r.aimFallback574--;
        const fbTxt=batchQty>1?r.smartTag582+'（直投续推）':'直投续推中';
        if(r.phase!==fbTxt){r.phase=fbTxt;view()}
      }else{
        if(!r.clock){
          try{r.clock=aimClock427(machine)}catch(_){}
        }
        if(!r.clock||r.clock.failed()){
          // Never abort a full drain over unreadable WebGL/canvas clock:
          // smoothly continue in direct cadence and re-probe periodically.
          dropAim();r.aimFallback574=19;r.aimMisses574=0;
          const fbTxt=batchQty>1?r.smartTag582+'（直投续推）':'直投续推中';
          if(r.phase!==fbTxt){r.phase=fbTxt;view()}
        }else{
          // Only look at a new board on a guarded launch. No canvas scans for
          // objects, no background physics loop, no pre-reading the next drop.
          const rawLane=item?.target??(r.pulse||r.items?119+17*(r.done%3):136);
          const lane=(r.unified570||r.center584||r.fastAla585)?Math.max(108,Math.min(164,rawLane)):rawLane;
          const ready578=typeof r.clock.ready==='function'?r.clock.ready():true;
          const aimKey582=lane+':'+effectiveLead;
          if(r.aimPrevLane574!==aimKey582||!ready578){r.aimPrevLane574=aimKey582;r.aimPrevMs574=0}
          const ms=(useLead585&&typeof r.clock.leadDelay582==='function'?r.clock.leadDelay582(lane,effectiveLead):r.clock.delay(lane))||0;
          // 1-frame crossing trigger: if we were approaching (<=90ms) and jumped past 0,
          // release immediately instead of waiting another full 1.6s sweep!
          const crossed=ready578&&r.aimPrevLane574===aimKey582&&r.aimPrevMs574>0&&r.aimPrevMs574<=90&&ms>900;
          if(ms>0&&!crossed){
            r.aimSince??=now;
            r.aimPrevMs574=ready578?ms:0;
            if(now-r.aimSince<4200){
              const baseNote=item?aimText475(item):
                r.pulse||r.items?'等投币口对准':'等投币口居中';
              const noteTxt=useLead585?r.smartTag582+' · '+baseNote:baseNote;
              if(r.phase!==noteTxt){r.phase=noteTxt;view()}
              // Use requestAnimationFrame for final approach (<=180ms) to eliminate
              // mobile setTimeout jitter that caused repeated +-24ms overshoots.
              if(ms<=180&&typeof requestAnimationFrame==='function'){
                if(!aimFrame574){
                  aimFrame574=requestAnimationFrame(()=>{
                    aimFrame574=0;
                    if(run===r&&!r.pause&&!r.halt&&!r.wait)step();
                  });
                }
                return;
              }
              return schedule(Math.max(16,ms-120));
            }
            // Single-drop aim timeout: release THIS drop cleanly instead of aborting!
            r.aimSince=null;r.aimPrevMs574=0;
            r.aimMisses574=(r.aimMisses574||0)+1;
            if(r.aimMisses574>=3){dropAim();r.aimFallback574=14;r.aimMisses574=0}
          }else{
            // Optional pusher-phase micro-alignment for urgent x1 precision drops:
            // avoid peak extension pile-up (face near PMAX at phase 0.42..0.58) by up to 140ms.
            if(r.unified570&&batchQty===1&&meta&&Number.isFinite(meta.t)&&meta.boardAt>0&&!r.phaseHeld582){
              const estT=meta.t+(now-meta.boardAt)/1000;
              const ph=(estT%2.4)/2.4;
              if(ph>=0.42&&ph<=0.56&&(!r.aimSince||now-r.aimSince<1600)){
                r.phaseHeld582=true;
                return schedule(120);
              }
            }
            r.phaseHeld582=false;
            // VX585 live pre-fire anti-drift guard: block far-edge misfires on single & x1 multi-tap!
            if((r.unified570||r.center584||r.fastAla585)&&batchQty===1&&ready578){
              const v582=effectiveLead>0&&typeof r.clock.verifyLead582==='function'
                ?r.clock.verifyLead582(lane,effectiveLead,24)
                :(typeof r.clock.verify582==='function'?r.clock.verify582(lane,22):{ok:true});
              if(!v582.ok&&v582.drifted&&(r.aimRetries582||0)<4){
                r.aimRetries582=(r.aimRetries582||0)+1;
                r.aimSince=null;r.aimPrevMs574=0;
                if(r.phase!=='防偏边重校准中'){r.phase='防偏边重校准中';view()}
                return schedule(85);
              }
            }
            r.aimRetries582=0;
            r.aimSince=null;r.aimPrevMs574=0;r.aimMisses574=0;
          }
        }
      }
    }
    if(r!==run||r.pause||r.halt)return;
    if(!valid()||!native())return finish('已让出操作');
    // A native click can synchronously pause, replace this table or stop us.
    // Only wait for launches that were actually sent to the native queue.
    r.inFlight582=batchQty;r.batchQty582=batchQty;
    r.wait=true;r.until=performance.now()+11000+batchQty*260;r.phase='';view();schedule(1100);
    own=true;
    try{
      launch.click();
      for(let k=1;k<burstClicks585&&run===r&&r.wait&&!r.pause&&!r.halt;k++){
        const reason=reasons();
        if(reason)return stopNow(reason);
        if(!armed.intact())return stopNow('请核对发射倍率与单价');
        if(total()!==amount)return stopNow('请核对代币余额');
        r.inFlight582++;r.until+=260;
        launch.click();
      }
    }finally{own=false}
  }
  function start(){
    if(!valid()||blocked)return;
    const limit=credit();
    if(!limit||go.disabled||total()!==amount)return;
    const why=reasons();
    if(why&&why!=='同步中'){message=why;view();return}
    message='';settled=null;
    el.querySelector('[data-receipt570]')?.remove();
    run={limit,recycle:true,keepCoins:0,startCoins:amount,startedAt:performance.now(),drainUntil568:0,aimFallback574:0,aimMisses574:0,aimPrevMs574:0,
      inFlight582:0,batchQty582:1,nextFireAt582:0,qtyFixed582:false,smartTag582:'',waitLand582:true,phaseHeld582:false,
      items:forecast?.aim?.value==='items'||forecast?.aim?.value==='value',unified570:forecast?.aim?.value==='value',center584:forecast?.aim?.value==='center',fastAla585:(forecast?.aim?.value==='alakazite'||forecast?.aim?.value==='alakazite3')?forecast.aim.value:'',direct:forecast?.aim?.value==='direct',pulse:forecast?.aim?.value==='pulse',aimRetries582:0,
      done:0,income:0,wait:false,phase:'正在核对',base:baseline()};
    forecast?.budget510?.(limit);
    // Select one immediately on a guarded start. Keyboard and native
    // controls can fire during the initial wait. This sends no launch.
    if(!why&&!singleLaunch(run))return;
    // Existing native batches must drain independently. Detect their
    // next debit before adding anything, even when the native loop is off.
    view();schedule(455);
  }
  if(forecast?.aim)forecast.aim.onchange=()=>{
    if(!run){
      aimChoice440={owner,mode:forecast.aim.value};
      if(forecast.reaim570)forecast.reaim570();
      forecast.render?.();
      message='';view();
    }
  };
  input.oninput=()=>{settled=null;message='';view()};
  go.onclick=()=>{
    if(!run)return start();
    if(run.halt||(!run.recycle&&run.done===run.limit))return;
    if(run.pause){if(run.wait)return;run.pause=false;run.phase='';schedule(300)}
    else{run.pause=true;dropAim();if(!run.wait)clearTimeout(timer)}
    view();
  };
  stop.onclick=()=>stopNow('已停止');
  const manual=e=>{
    if(own||box.contains(e.target))return;
    const direct=e.target?.closest?.('.cs-ulaunch,.cs-uqty,.cs-uauto,.cs-ubox canvas');
    if(direct)settled=null;
    if(direct||e.isTrusted&&e.target?.closest?.('button,input,select,a,[data-screen],[data-cs-tab]'))stopNow('已手动接管');
  };
  const leave=e=>{if(e?.type!=='blur'||e.target===window)stopNow('已停止')};
  const visibility=()=>{if(document.hidden)leave()};
  const key=e=>{
    if(e.key==='Escape')return leave();
    if(!run||!valid()||e.repeat||e.ctrlKey||e.metaKey||e.altKey||!['Space','Enter'].includes(e.code))return;
    // The game launches on keydown even with focus on the page itself.
    const target=e.target;
    if(target?.closest?.('input,textarea,select,[contenteditable],#modal-root.open')||box.contains(target))return;
    if(target?.closest?.('button')&&!target.closest('.cs-scene'))return;
    settled=null;stopNow('已手动接管');
  };
  const ownerChange=()=>{if(run&&reasons())leave()};
  const events=[[window,'blur',leave],[window,'offline',leave],[window,'pagehide',leave],[window,'pcp-pause',leave],
    [window,'pcp-interrupt200',leave],[window,'pcp-owner',ownerChange],
    [document,'visibilitychange',visibility],[document,'pointerdown',manual],[document,'click',manual],[document,'keydown',key]];
  for(const [target,name,fn] of events)target.addEventListener(name,fn,true);
  view();
  return {valid,owner,enter440(mode,budget){
    // Only a fresh activation of a visible lobby button can reach here.
    // A redraw or return to the page never resumes a paid action.
    if(!valid()||run)return;
    if(mode==='strategy'){forecast?.settings?.();return}
    if(mode!=='auto'||!Number.isSafeInteger(budget)||budget<1||budget!==credit())return;
    view();start();
  },update(snap574,session574){
    if(snap574)lastSnap574=snap574;
    if(session574)lastSession574=session574;
    if(run)checkReceipt475();
    reconcile474();
    view();
  },destroy(){
    quit=true;finish('');forecast?.destroy552?.();observer.disconnect();
    for(const [target,name,fn] of events)target.removeEventListener(name,fn,true);
    el.remove();
  }};
}
PCP.push425=mount;
})(PCP);
