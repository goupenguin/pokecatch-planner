(function(PCP){
'use strict';
// The game's launch button adds the selected quantity to a FIFO. Only a
// later physics step debits it. Its wallet animates, the header does not.
const price=10, quantities=[1,5,10,50,100];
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
#screen-casino[data-tab=push] .cs-stagebox{max-width:max(220px,calc(83svh - 405px));margin-inline:auto}
#screen-casino[data-tab=push] .cs-uctl button{scroll-margin-block:84px}
[data-push425]{column-gap:4px!important}
[data-push425] button{padding-inline:3px!important;font-size:12px!important}
[data-push425] [data-pcp-cs-toggle]{width:40px;min-height:40px!important}
[data-game425=push] [data-sky426],[data-game425=push] [data-note425]{font-size:12px;line-height:18px;min-height:18px;white-space:nowrap;overflow-x:auto;scrollbar-width:none}
[data-game425=push] [data-sky426]{color:#ffe497!important;cursor:pointer}
}
[data-budget474]{display:grid;grid-template-columns:auto repeat(4,minmax(34px,1fr)) auto;gap:2px;flex:3 1 auto;min-width:196px}
[data-budget474]::before{content:"库存";align-self:center;color:#cbdefb;font:600 12px system-ui}
[data-budget474][hidden]{display:none}
[data-budget474] button{background:#151d36;color:#dce6fd;border:1px solid #485575;border-radius:8px;min-width:34px!important;cursor:pointer}
[data-budget474] button[aria-pressed=true]{background:#174b47;border-color:#55e1ba;color:#beffef;box-shadow:inset 0 0 0 1px #55e1ba40}
[data-budget474] button[data-recycle568]{padding-inline:5px!important}
[data-budget474] button[data-recycle568][aria-pressed=true]{background:#4d3512;border-color:#ffca57;color:#fff2c6;box-shadow:inset 0 0 0 1px #ffca5788}
[data-budget474] button:disabled{opacity:.42;cursor:default}
[data-push425] [data-go425]{min-width:86px!important;line-height:1.15!important}
[data-push425] [data-pcp-cs-toggle]{min-width:38px!important}
[data-push425] [data-line474] select{min-width:0}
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
  grid-template-columns:minmax(86px,1fr) minmax(86px,1fr) auto
}
[data-push425] [data-budget474]{grid-column:1/3}
[data-push425] [data-line474]{grid-column:1/-1}
[data-game425=push] [data-line474] :is(select,button){min-height:40px!important}
[data-push425] [data-budget474][hidden]~[data-go425]{grid-column:1/3}
[data-push425] [data-stop425]{min-width:60px!important}
@container push510 (max-width:290px){
  [data-push425] [data-budget474]:not([hidden]){grid-column:1/-1}
  [data-budget474]:not([hidden])~[data-go425]{grid-area:2/2}
  [data-game425=push] [data-budget474]:not([hidden])~[data-line474]{display:contents}
  [data-budget474]:not([hidden])~[data-line474] select{grid-area:2/1;width:100%!important}
  [data-budget474]:not([hidden])~[data-line474] button{grid-area:2/3}
  [data-game425=push] [data-budget474]:not([hidden])~[data-line474] [data-note425]{grid-area:3/1/4/-1;text-align:center}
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
      cell.setAttribute('data-has-cash438','');
      name.parentElement.setAttribute('data-has-cash438','');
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
    const {aim,weight}=items[j];
    if(!(aim>=103&&aim<=169&&weight>0&&Number.isFinite(weight)))return null;
    low=Math.min(low,aim);high=Math.max(high,aim);total+=weight;
  }
  // On the live board all item centres lie in [114,158]. At either
  // outer integer bound, every item is at most 44 units away. The first
  // two steps out lose >=31/21 per unit of weight. The exit score can
  // gain at most 56. With total weight >=40 even one step cannot win,
  // and >=24 excludes two. Retain the full search for other callers.
  let from=0,to=66;
  if(low>=114&&high<=158&&total>=24&&total<=1e9){
    const pad=total>=40?0:1;
    from=Math.floor(low)-103-pad;to=Math.ceil(high)-103+pad;
  }
  if(from===to)return from+103;
  // With one prize of sufficient weight only the two adjacent integers
  // survive the same bound. Preserve the centre tie-break and sum order.
  if(n===1&&to===from+1){
    const f=low-Math.floor(low),a=total*(1-f),b=total*f;
    const x=exits475[from]+(a*kernel475[67]+b*kernel475[68]);
    const y=exits475[to]+(a*kernel475[68]+b*kernel475[67]);
    return 103+(y>x+1e-7||Math.abs(x-y)<=1e-7&&from<33?to:from);
  }
  const scores=scores475;
  for(let j=0;j<n;j++){
    const {aim,weight}=items[j],lo=Math.floor(aim),d=lo-103,f=aim-lo,a=weight*(1-f),b=weight*f;
    const prior=j?scores:exits475,k=67-d;
    for(let i=from;i<=to;i++)scores[i]=prior[i]+(a*kernel475[k+i]+b*kernel475[k+i-1]);
  }
  let target=136,best=-Infinity;
  for(let i=from;i<=to;i++){
    const x=103+i,v=scores[i];
    if(v>best+1e-7||Math.abs(v-best)<=1e-7&&Math.abs(x-136)<Math.abs(target-136)){
      best=v;target=x;
    }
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
// Paired 0.6.32 boards show a benefit from protecting drifting prizes at
// 400+ paid launches. Retain the short strategy at the end of a long run.
const protectAt510=400;
function boost510(left,limit){
  return limit>=protectAt510&&left>64&&left<=limit?Math.min(1,(left-64)/100):0;
}
function pushAim474(push,previous,remaining=0,limit=0,mode='items'){
  const board=push?.board474;
  if(!board||!Array.isArray(board.items)||!Number.isFinite(board.t))return null;
  const items=board.items,dt=board.t-previous?.t,boost=boost510(remaining,limit);
  const prior=dt>0&&dt<=5.5&&previous.unique?previous:null;
  const unified=mode==='value';
  let n=0,lead=-1,best=-Infinity,priorOnce,maxEq570=0,hasMust570=false;
  let id,x,y,drift,green,left,leadEq=0,leadMust=false;
  for(let i=0;i<items.length;i++){
    const q=items[i],px=q[0],py=q[1],tag=q[2],z=q[3];
    if(!(px>=0&&px<=272&&py>=0&&py<=254&&z>=0&&z<=3)||typeof tag!=='string'||tag==='it:mega:alakazite')continue;
    const onLeft=px<136,axis=onLeft?64:208;
    const open=px>=24&&px<104||px>=168&&px<248;
    // Once past the fences there is no useful lateral correction.
    if(py>=204&&!open)continue;
    let rare=false,value=0,eq570=0,must570=false;
    if(unified&&typeof PCP.pushItemEconomy570==='function'){
      const eco=PCP.pushItemEconomy570(tag);
      eq570=eco.coinEq;must570=eco.mustKeep;rare=must570||eq570>=15;
      if(eq570>maxEq570)maxEq570=eq570;
      if(must570)hasMust570=true;
      // Unified monetary value: convert sell price to equivalent coins + positional probability.
      const eqScore=must570?(eq570>=240?240:180):Math.min(180,eq570*2.6);
      value=eqScore+py*.55+(open?42:0)-Math.abs(px-axis)*.42-z*3;
    }else{
      rare=isRare568(tag);
      value=(rare?95:0)+py*.55+(open?42:0)-Math.abs(px-axis)*.42-z*3;
    }
    let dx=0;
    if(prior&&prior.id===tag&&Math.abs(px-prior.x)<=40&&Math.abs(py-prior.y)<=55&&
       (priorOnce??=unique497(items,tag)))dx=px-prior.x;
    const offset=Math.max(-16,Math.min(16,(px-axis)*.36+dx*.65));
    const raw=px+(py<204?offset:0);
    const row=lanes497[n]??={aim:0,weight:0};
    row.aim=Math.max(104,Math.min(168,136+(raw-136)*.14));
    row.weight=Math.max(12,36+value);
    // Do not inflate lane pressure. Only the lead prize changes.
    const score=boost?value+boost*((py<151&&(px<87||px>185)?120:0)+(py>=204?-150:rare?120:0)):value;
    if(score>best){
      lead=n;best=score;id=tag;x=px;y=py;drift=dx;green=open;left=onLeft;leadEq=eq570;leadMust=must570;
    }
    n++;
  }
  if(lead<0)return null;
  const row=lanes497[lead];
  row.weight*=2;
  const {aim,weight}=row;
  const unique=prior?.id===id&&priorOnce!=null?priorOnce:unique497(items,id);
  const winner={id,x,y,aim,drift,green,left,t:board.t,unique,weight,...(unified?{coinEq570:leadEq,mustKeep570:leadMust}:{})};
  // In unified monetary mode, if only low-value junk (< 3 eq coins) is on the board,
  // prioritize center coin return instead of chasing sub-3-coin berries.
  if(unified&&!hasMust570&&maxEq570<3){
    winner.target=136;
    winner.unifiedCenter570=true;
    return winner;
  }
  // On the upper deck the outside stream reduces losses to the side holes.
  // On the lower deck, steer prizes near the outer red mouths [0,24)/(248,272]
  // through the diagonal bumper funnel (80..90 / 182..192) before y>=204.
  const edge=Math.min(x,272-x),d=left?1:-1,outDrift=Math.min(Math.max(0,-drift*d),10);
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
function aimText475(point){
  if(point.unifiedCenter570)return '台上仅低价道具 · 中线回币更赚';
  const lane=point.target<104?'左路':point.target>=168?'右路':point.target<136?'中左':point.target>136?'中右':'中线';
  const valTag=point.mustKeep570?'（刚需高阶宝石）':point.coinEq570>=3?`（≈${point.coinEq570.toFixed(1)}币）`:'';
  if((point.target-136)*(point.left?-1:1)<0)return '两侧都有道具 · 合投'+lane+valTag;
  return (point.left?'左':'右')+'侧道具'+valTag+' · 投'+lane+(point.edge491?' · 侧边纠偏':Math.abs(point.drift)>=1?' · 纠偏':'');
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
  strategy.innerHTML='<label style="display:flex;align-items:center;gap:8px;color:#cbdefb">投币策略<select data-aim440 aria-label="投币策略" style="flex:1;min-width:0;min-height:38px;padding:4px 8px;background:#14263e;color:#eafffc;border:1px solid #527896;border-radius:8px;font:600 13px system-ui"><option value="value">综合最优 · 回币+道具折钱</option><option value="items">道具优先 · 跟随盘面</option><option value="center">回币优先 · 瞄准中线</option><option value="pulse">兼顾道具 · 中间三点</option><option value="direct">快速 · 落下就投</option></select></label><div style="margin-top:5px;font-weight:700;color:#ffdc84">奖励</div>';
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
  let limit510=0,left510=0,prior510=null,warning='',expiry552=0,preview552=0;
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
    const aimInfo=aim.value==='value'?point?aimText475(point):'按卖价折币统一决策（1 币 ≈ 1,082₽），高价道具/橙&超级宝石优先救，低价果子走中线回币':
      aim.value==='items'?point?aimText475(point):'暂无可用位置，先投中间三点':
      aim.value==='pulse'?'在中间三个位置轮换投币':aim.value==='direct'?'上一枚落下就投，不等待瞄准':'瞄准中线，优先回收代币';
    set(modeInfo,aim.value==='value'?aimInfo+'。橙/超级宝石必留，其余按官方卖价统一折币。':aim.value==='items'?aimInfo+(limit510>=protectAt510?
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
        if(n)itemMoney570+=PCP.pushItemEconomy570(ik).sellMoney*n;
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
    destroy552(){clearTimeout(expiry552);expiry552=0},
    budget510(limit=0){
      preview552=0;
      setLeft510(limit,limit);
      remember475();
      render();
    },
    target474(){return fresh552()?target:null},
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
        if(updated){remember475();render()}
        return;
      }
      played++;
      const n=played-base.played;
      if(!mega&&!snap?.casino?.push?.alakaziteDone&&base.mc+n-Math.floor((base.gg+n)/50)>=3300)mega='flight';
      remember475();
      render();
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
  return {cancel,failed:()=>skip,delay(target=136){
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
  }};
}
PCP.cue427=cue427;
PCP.aimClock427=aimClock427;
// The native queue charges when a flight starts. The game lands the
// coin on the first render frame at least 760 ms later. This deadline
// survives pause, stop, a fresh budget and remounts of the same page.
const flightMs436=760;
let landAt436=0,aimChoice440=null,budgetChoice502=null;
function pushBudget502(owner,coins){
  const cur=owner&&budgetChoice502?.owner===owner?budgetChoice502:null;
  const pct=cur?cur.pct:10,recycle=!!cur?.recycle;
  const spend=Number.isSafeInteger(coins)&&coins>0?(pct===100?coins:Math.floor(coins*pct/100)):0;
  const keep=Number.isSafeInteger(coins)&&coins>0?Math.max(0,coins-spend):0;
  return {pct,count:quota502(coins,pct),recycle,keep,spend};
}
function quota502(coins,pct){
  return Number.isSafeInteger(coins)&&coins>0?Math.floor(coins*pct/(100*price)):0;
}
PCP.pushBudget502=pushBudget502;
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
  el.dataset.push425='';el.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;min-width:0;font-variant-numeric:tabular-nums';
  el.innerHTML='<input data-count425 type="hidden">'+
    '<div data-budget474 role="group" aria-label="按当前代币余额选择预算">'+
    [10,25,50,100].map(p=>'<button type="button" data-pct474="'+p+'"'+(p===100?' data-all425':'')+'>'+ (p===100?'全部':p+'%')+'</button>').join('')+
    '<button type="button" data-recycle568 aria-pressed="false" title="把推币掉回来的币也算进预算：选百分比按净花上限保底停，选全部投光到余额不足 10 币为止">算回币</button>'+
    '</div><button type="button" class="btn gold" data-go425>一键自动推币</button><button type="button" class="btn red" data-stop425>停止</button>'+
    '<div data-note425 role="status" style="width:100%;line-height:1.45;color:#b6defb"></div>';
  for(const b of el.querySelectorAll('button'))b.style.cssText='flex:1;white-space:nowrap;min-width:0;min-height:40px;padding:4px 5px;font:600 13px system-ui';
  box.prepend(el);
  const q=k=>el.querySelector('[data-'+k+'425]'),input=q('count'),go=q('go'),stop=q('stop'),note=q('note');
  // Keep the native controls in reach above the mobile navigation bar.
  // The game fits its own canvas on resize. Never scale the touch surface.
  if(forecast?.toggle&&!forecast.aim)note.before(forecast.toggle);
  if(forecast?.aim){
    const mode=document.createElement('div');mode.dataset.line474='';
    const select=forecast.aim,label=select.closest('label');
    for(const opt of select.options){
      opt.textContent=opt.value==='pulse'?'中间三点':opt.textContent.split(' · ')[0];
    }
    note.before(mode);mode.append(select,note);label?.remove();
    if(forecast.toggle)mode.append(forecast.toggle);
    el.dataset.hasLine474='';
  }
  casinoStyle438(el);
  let run=null,settled=null,timer=null,frame436=0,message='',amount=total(),quit=false,own=false,blocked=false;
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
  const budgets=el.querySelector('[data-budget474]'),choices=[...budgets.querySelectorAll('[data-pct474]')],recycleBtn=budgets.querySelector('[data-recycle568]');
  const quota=p=>quota502(amount,p);
  const netSpend568=p=>Number.isSafeInteger(amount)&&amount>0?(p===100?amount:Math.floor(amount*p/100)):0;
  const keepFloor568=p=>Number.isSafeInteger(amount)&&amount>0?Math.max(0,amount-netSpend568(p)):0;
  const leftDrops568=r=>amount===null?0:Math.max(0,Math.floor((amount-(r.keepCoins||0))/price));
  const done568=r=>r.recycle?leftDrops568(r)<1:r.done===r.limit;
  if(budgetChoice502?.owner!==owner)budgetChoice502=null;
  const init568=pushBudget502(owner,amount);
  let selected=init568.pct,recycle568=init568.recycle,shownCap=-1,shownRecycle=null;
  input.value=String(quota(selected));
  budgets.onclick=e=>{
    const rec=e.target.closest('[data-recycle568]');
    if(rec){
      if(rec.disabled||run||!valid()||amount!==total())return;
      settled=null;message='';recycle568=!recycle568;
      if(!selected)selected=100;
      budgetChoice502={owner,pct:selected,recycle:recycle568};
      input.value=String(quota(selected));shownCap=-1;shownRecycle=null;view();return;
    }
    const b=e.target.closest('[data-pct474]');
    if(!b||b.disabled||run||!valid()||amount!==total())return;
    settled=null;message='';selected=+b.dataset.pct474;
    budgetChoice502={owner,pct:selected,recycle:recycle568};
    input.value=String(quota(selected));shownCap=-1;view();
  };
  function valid(){
    return !quit&&screen.isConnected&&screen.classList.contains('active')&&screen.dataset.tab==='push'&&
      el.isConnected&&el.parentNode===box&&screen.contains(box)&&sum===screen.querySelector('#cs-sum')&&machine===screen.querySelector('.cs-push');
  }
  function view(){
    const cap=credit(),n=number(input.value),r=run,manualReady=!r&&!blocked&&native();
    const recMode=!!(recycle568&&selected);
    const spend568=recMode?netSpend568(selected):0,keep568=recMode?keepFloor568(selected):0;
    const recReady=recMode&&spend568>=price&&amount!==null&&amount-keep568>=price;
    if(!r)forecast?.preview552?.(recMode?(recReady?Math.floor((amount-keep568)/price):0):(n>0&&n<=cap?n:0));
    display425(input,'disabled',!!r);
    display425(input,'max',String(r?r.limit:cap));
    if(forecast?.aim)display425(forecast.aim,'disabled',!!r);
    display425(budgets,'hidden',!!r);
    display425(stop.style,'display',r?'':'none');
    el.toggleAttribute('data-running425',!!r);
    if(!r&&(shownCap!==amount||shownRecycle!==recycle568)){
      shownCap=amount;shownRecycle=recycle568;
      for(const b of choices){
        const pct=+b.dataset.pct474,count=quota(pct);
        display425(b,'disabled',count<1);
        const state=String(pct===selected&&count===n&&count>0);
        if(b.getAttribute('aria-pressed')!==state)b.setAttribute('aria-pressed',state);
        const label=recycle568?(pct===100?'全部 · 回币续投到余额不足 10 代币':'净花上限 '+pct+'%（保底留 '+keepFloor568(pct)+' 代币 · 含回币）'):(pct+'% · '+count+' 枚 · '+count*price+' 代币');
        if(b.title!==label){b.title=label;b.setAttribute('aria-label',label)}
      }
      if(recycleBtn){
        display425(recycleBtn,'disabled',cap<1);
        const rState=String(!!recycle568);
        if(recycleBtn.getAttribute('aria-pressed')!==rState)recycleBtn.setAttribute('aria-pressed',rState);
      }
    }
    const waitingDone=r&&(r.recycle?(done568(r)&&!r.drainUntil568):r.done===r.limit);
    const label=!r?'一键自动推币':r.halt?'待结算':waitingDone?'等待中':r.pause?'继续':'暂停';
    if(go.textContent!==label)go.textContent=label;
    display425(go,'title',!r&&recReady?(selected===100?'回币续投 · 投光全部 '+amount+' 代币（含推回币）':'回币续投 · 净花上限 '+spend568+' 代币（保底留 '+keep568+'）'):!r&&n?'本轮最多 '+n+' 枚 · '+n*price+' 代币':label);
    display425(go,'disabled',r?!!(r.halt||waitingDone||r.pause&&r.wait):!manualReady||!!forecast?.blocked?.()||(recMode?!recReady:(!n||n>cap)));
    const idlePlanTxt=recMode?(recReady?(selected===100?'回币续投 · 投光全部 '+amount.toLocaleString('zh-CN')+' 代币（含回币，直到 <10 币）':'回币续投 · 净花上限 '+spend568.toLocaleString('zh-CN')+' 代币（保底留 '+keep568.toLocaleString('zh-CN')+' · 含回币）'):'余额不足 10 代币'):(n.toLocaleString('zh-CN')+' 枚 · '+(n*price).toLocaleString('zh-CN')+' 代币');
    const txt=blocked?'扣款未确认，请重新进入推币机':r?line(r,r.halt||(r.pause?'已暂停':r.phase||'')):
      (settled&&selected&&(recReady||n)?(recMode?'下轮 '+idlePlanTxt:'下轮 '+n.toLocaleString('zh-CN')+' 枚')+' · '+message:message)||(!manualReady?'请先关掉原生自动':amount===null?'正在读余额':!cap?'每枚要 10 代币':!recMode&&!n?'请选择预算':!recMode&&n>cap?'最多投 '+cap+' 枚':idlePlanTxt);
    if(note.textContent!==txt)note.textContent=txt;
  }
  function line(r,prefix){
    const coins=r.recycle?('已投 '+r.done+' 枚'+(r.keepCoins?'（保底留 '+r.keepCoins+'）':'（投光）')):('已投 '+r.done+'/'+r.limit+' 枚');
    const net=r.income-r.done*price,confirmed=r.receipt474===r.done&&r.income===r.confirmedIncome;
    return [prefix,coins,r.wait?'等扣款':'已扣 '+r.done*price,r.income?(confirmed?'收回 ':'待核收回 ')+r.income:'',
      !r.wait&&confirmed&&r.done&&prefix?(net<0?'净花 '+(-net):net>0?'净赚 '+net:'持平'):''].filter(Boolean).join(' · ');
  }
  function dropAim(){
    if(frame436){cancelAnimationFrame(frame436);frame436=0}
    run?.clock?.cancel();
    if(run){run.clock=null;run.aimSince=null}
  }
  function finish(text){
    dropAim();clearTimeout(timer);timer=null;
    if(run){
      forecast?.budget510?.();
      message=line(run,text);
      settled=run.done>0&&!run.wait&&(!run.halt||run.halt==='已停止')&&
        ['投完了','已停止'].includes(text)?{run,text}:null;
      if(run.done>0&&!quit){
        const spent=run.done*price,back=run.income||0,net=back-spent;
        const rate=spent>0?Math.round(back*100/spent):0;
        let pill=el.querySelector('[data-receipt570]');
        if(!pill){
          pill=document.createElement('div');pill.dataset.receipt570='1';
          pill.style.cssText='grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:4px;padding:4px 8px;border-radius:8px;background:#132a3c;border:1px solid #356785;color:#c9ebff;font:600 12px/1.35 system-ui;font-variant-numeric:tabular-nums';
          el.append(pill);
        }
        const netTxt=net>0?'净赚 +'+net+' 币':net<0?'净花 '+(-net)+' 币':'持平';
        pill.textContent='';
        const span=document.createElement('span');
        span.textContent='🧾 本局小结：投 '+run.done+' 枚 · 扣 '+spent+' · 回 '+back+'（回币率 '+rate+'%）· '+netTxt;
        const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','关闭小结');
        x.style.cssText='min-width:24px!important;min-height:24px!important;padding:0 6px!important;border-radius:6px;background:transparent;color:#9fc0db;border:1px solid #345670;cursor:pointer';
        x.onclick=()=>pill.remove();
        pill.append(span,x);
      }
    }
    run=null;shownCap=-1;
    if(selected)input.value=String(quota(selected));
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
  function debit(r){
    if(!r.wait||r!==run)return;
    flight436();
    r.wait=false;r.done++;r.phase='等硬币落下';r.sync=0;r.aimSince=null;r.drainUntil568=0;
    const b=r.base;
    ledger=b?{coins:amount,played:b.played+r.done,paid:b.paid+price*r.done,won:b.won+(r.confirmedIncome||0),pending:r.income!==(r.confirmedIncome||0)}:null;
    forecast?.coin(ledger?.played,r.recycle?leftDrops568(r):r.limit-r.done,r.recycle);
    clearTimeout(timer);
    if(r.halt)return finish(r.halt);
    if(!r.recycle&&r.done===r.limit)r.pause=false;
    if(!r.pause)schedule(flightMs436);
    view();
  }
  function change(next){
    if(next===amount)return;
    const before=amount;amount=next;
    if(next===null||before===null){stopNow('余额读不到');return}
    const delta=next-before,r=run;
    if(delta>0&&!r?.wait&&ledger)ledger={...ledger,coins:next,pending:true};
    if(!r){
      if(selected)input.value=String(quota(selected));
      if(delta===-price){flight436();forecast?.coin()}
      if(delta<0){ledger=null;settled=null}
      if(settled&&delta>0){
        settled.run.income+=delta;
        message=line(settled.run,settled.text);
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
    if(delta===-price&&r.wait){debit(r);return}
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
      !Number.isSafeInteger(p.won)||p.won<b.won||c.coins!==amount)return;
    r.receipt474=r.done;r.confirmedIncome=r.income=p.won-b.won;
    ledger={coins:amount,played:p.played,paid:p.paid,won:p.won};
    if(!run&&settled)message=line(r,settled.text);
  }
  function receipt(){
    const r=run;
    if(!r?.wait||!r.base)return;
    const c=snapshot(),p=c?.push,b=r.base;
    // A simultaneous prize can mask a debit. Use paired native totals
    // only when the initial and final ledgers also reconcile to the header.
    if(!p||!Number.isSafeInteger(p.won)||p.played!==b.played+r.done+1||p.paid!==b.paid+price*(r.done+1)||
       p.won<b.won||c.coins!==amount||b.coins+p.won-b.won-price*(r.done+1)!==amount)return;
    r.income=r.confirmedIncome=p.won-b.won;r.receipt474=r.done+1;debit(r);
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
  function singleLaunch(r){
    const qty=get('.cs-uqty'),launch=get('.cs-ulaunch');
    const count=()=>number(qty?.textContent.trim().replace(/^×/,''));
    const cost=()=>number(launch?.querySelector('.cs-ucost')?.textContent);
    const usable=b=>b?.isConnected&&!b.disabled&&b.getAttribute('aria-disabled')!=='true';
    if(!usable(launch)||!usable(qty)||!quantities.includes(count())||cost()!==price*count())return finish('请核对发射单价');
    if(!r.armed){
      for(let i=0;i<quantities.length-1&&count()!==1;i++){
        const before=count();
        own=true;try{qty.click()}finally{own=false}
        if(run!==r||r.pause||count()!==quantities[(quantities.indexOf(before)+1)%quantities.length])return finish('切换到 ×1 失败');
      }
      r.armed=true;
    }
    if(count()!==1||cost()!==price||!usable(launch)||!usable(qty)||launch!==get('.cs-ulaunch')||qty!==get('.cs-uqty'))return finish('只支持 ×1 每枚 10 代币');
    if(total()!==amount||amount===null||amount<price)return finish('请核对代币余额');
    return launch;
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
          r.drainUntil568=nowDrain+2200;r.phase='等回币落袋';view();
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
    const why=reasons(),now=performance.now();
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
    const launch=singleLaunch(r);
    if(!launch)return;
    if(!r.direct){
      if(!r.clock){
        try{r.clock=aimClock427(machine)}catch(_){}
        if(!r.clock&&r.items)return finish('读不到投币口，可改选快速');
        if(!r.clock)r.direct=true;
      }
      // Only look at a new board on a guarded launch. No canvas scans for
      // objects, no background physics loop, no pre-reading the next drop.
      const item=r.items?forecast?.target474?.():null;
      const lane=item?.target??(r.pulse||r.items?119+17*(r.done%3):136);
      const ms=r.clock?.delay(lane)||0;
      if(r.items&&r.clock?.failed())return finish('读不到投币口，可改选快速');
      if(ms>0){
        r.aimSince??=now;
        if(now-r.aimSince<6200){
          const note=item?aimText475(item):
            r.pulse||r.items?'等投币口对准':'等投币口居中';
          if(r.phase!==note){r.phase=note;view()}
          return schedule(ms);
        }
        if(r.items)return finish('投币口未对准，已停止');
        dropAim();r.direct=true;
      }
    }
    if(r!==run||r.pause||r.halt)return;
    if(!valid()||!native())return finish('已让出操作');
    r.wait=true;r.until=performance.now()+11000;r.phase='';view();schedule(1100);
    own=true;try{launch.click()}finally{own=false}
  }
  function start(){
    if(!valid()||blocked)return;
    const recMode=!!(recycle568&&selected);
    const keepCoins=recMode?keepFloor568(selected):0;
    const limit=recMode?Math.max(0,Math.floor((amount-keepCoins)/price)):number(input.value);
    if(!limit||limit>credit()||go.disabled||total()!==amount)return;
    const why=reasons();
    if(why&&why!=='同步中'){message=why;view();return}
    message='';settled=null;
    el.querySelector('[data-receipt570]')?.remove();
    run={limit,recycle:recMode,keepCoins,startCoins:amount,drainUntil568:0,items:forecast?.aim?.value==='items'||forecast?.aim?.value==='value',unified570:forecast?.aim?.value==='value',direct:forecast?.aim?.value==='direct',pulse:forecast?.aim?.value==='pulse',done:0,income:0,wait:false,phase:'正在核对',base:baseline()};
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
  input.oninput=()=>{settled=null;message='';selected=0;shownCap=-1;view()};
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
  const events=[[window,'blur',leave],[window,'offline',leave],[window,'pagehide',leave],[window,'pcp-pause',leave],
    [document,'visibilitychange',visibility],[document,'pointerdown',manual],[document,'click',manual],[document,'keydown',key]];
  for(const [target,name,fn] of events)target.addEventListener(name,fn,true);
  view();
  return {valid,owner,enter440(mode,budget){
    // Only a fresh activation of a visible lobby button can reach here.
    // A redraw or return to the page never resumes a paid action.
    if(!valid()||run)return;
    if(mode==='strategy'){forecast?.settings?.();return}
    if(mode!=='auto'||!Number.isSafeInteger(budget)||budget<1||budget>credit())return;
    if(!selected||budget!==quota(selected)||budget!==number(input.value))return;
    view();start();
  },update(){
    reconcile474();
    if(run)checkReceipt475();
    view();
  },destroy(){
    quit=true;finish('');forecast?.destroy552?.();observer.disconnect();
    for(const [target,name,fn] of events)target.removeEventListener(name,fn,true);
    el.remove();
  }};
}
PCP.push425=mount;
})(PCP);
