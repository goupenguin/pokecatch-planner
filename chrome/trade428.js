// Quotes before posting. The game draws a delay and creates the order ID
// only on submission. Existing orders always use npcTime409 instead.
(function(P){
'use strict';
// 0.6.332. These apply only to quotes before posting. A posted order retains its own tf/tp/tt.
const speed=[.6,1,1.6,2.5],tick=[0,20,8,12],slow=[0,3,3,12],min0=[0,3,3,12],first=[0,.06,.13,.8],floor=[0,.009,.009,.12],target=[0,180,90,120];
const SHINY_BANDS=[.45,.8,2.5],SHINY_WAIT=1.5;
const shinyLast563=now=>P.shinyLast563(now);
const shinyScore563=(baseId,now)=>P.shinyScore563(baseId,now);
function bestWindow577(ds,shiny,now,band){
  if(!shiny||!ds.length||(band!==1&&band!==2))return null;
  const curW=climate(now),curRows=ds.map(d=>chance(d,true,curW,band));
  const curP=curRows.reduce((s,x)=>s+x.p,0)/curRows.length;
  const curAvg=curRows.filter(x=>x.avg!==null).reduce((s,x)=>s+x.avg,0)/Math.max(1,curRows.filter(x=>x.avg!==null).length);
  const startH=Math.floor(now/3600000),names=['冷清','平稳','活跃','火爆'];
  let best=null;
  for(let k=1;k<=6;k++){
    const h=startH+k,lv=P.marketClimate221(h);
    if(lv<2)continue;
    const w={minute:0,speeds:Array.from({length:4},(_,i)=>speed[P.marketClimate221(h+i)])};
    const rows=ds.map(d=>chance(d,true,w,band));
    const p=rows.reduce((s,x)=>s+x.p,0)/rows.length;
    const valid=rows.filter(x=>x.avg!==null);
    const avg=valid.length?valid.reduce((s,x)=>s+x.avg,0)/valid.length:null;
    if(p>=curP+.04||(avg!=null&&curAvg-avg>=10&&p>=curP-.01)){
      if(!best||p>best.p+.005||(Math.abs(p-best.p)<=.005&&(avg??999)<(best.avg??999))){
        const hh=String((h+8)%24).padStart(2,'0');
        const tomorrow=Math.floor(((h*3600000)+28800000)/86400000)>Math.floor((now+28800000)/86400000);
        best={hour:h,level:lv,mood:names[lv],time:(tomorrow?'明天 ':'')+hh+':00',p,avg:avg!=null?Math.max(1,Math.round(avg)):null};
      }
    }
  }
  return best;
}
function grade(d){return d>60?0:d<=5?3:d<=20?2:1}
function shinyQuote563(giveScore,wantScore,iv){
  if(!(giveScore>0&&wantScore>0&&iv>=0&&iv<=1)||!Number.isFinite(iv))return null;
  const ratio=giveScore/wantScore*(.9+.2*iv);
  const band=SHINY_BANDS.filter(v=>ratio>=v).length;
  return band?{band,ratio,d:Math.max(1,8*Math.pow(SHINY_WAIT/1.2/ratio,2.5))}:{band:0,ratio,d:null};
}
function delay(give,want,iv){
  // The game sets the requested monster to the same level. Its level
  // multiplier therefore cancels; the offered specimen's IVs still matter.
  if(!(give>0&&want>0&&iv>=0&&iv<=1)||!Number.isFinite(iv))return null;
  return Math.max(1,8*(want/(give*(.9+.2*iv)))**2.5);
}
function climate(now){
  const start=Math.floor(now/3600000);
  return {minute:(now/60000)%60,speeds:Array.from({length:4},(_,i)=>speed[P.marketClimate221(start+i)])};
}
function chance(d,shiny,weather,bandOverride){
  const level=bandOverride??grade(d);
  if(!level||!(d>0))return {p:0,avg:null};
  if(!shiny){
    const lo=.8*d,hi=Math.min(1.2*d,60);
    return {p:Math.min(1,(hi-lo)/(.4*d)),avg:(lo+hi)/2,lo,hi};
  }
  // Integrate the uniform ±20% first delay. Split the interval at every
  // hour, target and last check. The next interval uses the current mood,
  // even if a different one starts before that check completes.
  const {minute,speeds}=weather,end=175,goal=target[level],base=Math.max(min0[level],slow[level]*d)/speeds[0];
  let p=0,moment=0;
  function add(t,mass){p+=mass;moment+=t*mass}
  function visit(lo,hi,mass,i){
    if(level===3&&lo>=goal){add(goal,mass);return}
    if(lo>=end||mass<=0||!(hi>lo))return;
    const h=Math.floor((minute+lo+1e-10)/60);
    const edge=Math.min(hi,end,60*(h+1)-minute,lo<goal?goal:Infinity);
    if(edge<=lo)return;
    const part=mass*(edge-lo)/(hi-lo);
    const hit=Math.max(floor[level],first[level]*.82**i)*(lo>=goal?.25:1);
    add((lo+edge)/2,part*hit);
    const dt=tick[level]/speeds[h];
    visit(lo+dt,edge+dt,part*(1-hit),i+1);
    if(edge<hi)visit(edge,hi,mass-part,i);
  }
  visit(.8*base,1.2*base,1,0);
  return {p:level===3?1:Math.max(0,Math.min(1,p)),avg:p?moment/p:null,by:level===3?120:null};
}
function label(level,shiny,ds,weather,compact,commitment='2 小时内必成'){
  if(level===0)return compact?'不会成交':(shiny?'3 小时内':'1 小时内')+'不会成交';
  if(!ds.length){
    if(shiny&&level===3)return compact?'100% · ≤2h':commitment;
    if(shiny)return compact?'暂无法估算':'暂无法估算成交率';
    const range=['','16–60','4–24','1–6'][level];
    return compact?'约 '+range+' 分':'若成交约等 '+range+' 分钟';
  }
  const rows=ds.map(d=>chance(d,shiny,weather,level));
  const low=Math.min(...rows.map(x=>x.p)),high=Math.max(...rows.map(x=>x.p));
  if(high<=0)return compact?'不会成交':'到期前不会成交';
  const pct=p=>p<=0?'0':p>=.999999999?'100':p<.005?'<1':p>=.995?'>99':String(Math.round(p*100));
  const percent=pct(low)===pct(high)?pct(low):pct(low)+'–'+pct(high);
  const times=rows.filter(x=>x.avg!==null).map(x=>Math.max(1,Math.round(x.avg)));
  const min=Math.min(...times),max=Math.max(...times);
  const time=(min===max?min:min+'–'+max)+' 分';
  if(compact)return percent+'% · 均'+time.replace(' ','');
  const howLong=min===max&&min>=60?Math.floor(min/60)+' 小时'+(min%60?' '+min%60+' 分':''):time+'钟';
  if(shiny&&level===3)return commitment+' · 平均等 '+howLong;
  if(!shiny&&low>.99999999){
    const a=Math.max(1,Math.round(Math.min(...rows.map(x=>x.lo)))),b=Math.ceil(Math.max(...rows.map(x=>x.hi)));
    return '能成 · 预计等 '+a+(a===b?'':'–'+b)+' 分钟';
  }
  return (shiny?'3 小时内':'1 小时内')+'约 '+percent+'% 能成 · 平均等 '+howLong;
}
P.tradeMath428={chance,climate,delay,grade,label,shinyScore563,shinyQuote563,shinyLast563,bestWindow577};
// Only the "receive" step, in either direction of the creation flow. Keep the
// native buttons, callbacks, search and filters intact. CSS order is reversible.
function wantPriority688({idOf,shiny,snapshot,active,loadRoom,syncing}){
  let state=null,tables=null,loading=null;
  const key=owner=>'pcp-want688-'+owner;
  function restore(v){
    for(const cell of v.cells)if(cell.node.hasAttribute('data-pcp-want'))cell.node.removeAttribute('data-pcp-want');
    for(const {node,b,count} of v.groups){
      node.removeAttribute('data-pcp-empty');
      if(b&&b.textContent!==count)b.textContent=count;
    }
    v.list.removeAttribute('data-pcp-missing');
    v.list.removeAttribute('data-pcp-plus');
    v.rest?.remove();
  }
  function clear(){
    if(!state)return;
    if(state.list.isConnected)restore(state);
    state.bar.remove();state=null;
  }
  function mount(head,list,owner){
    const bar=document.createElement('div');
    bar.dataset.pcp='want688';bar.setAttribute('role','group');bar.setAttribute('aria-label','交换目标优先排序');
    const v=state={bar,list,owner,cells:[],groups:[],mask:1};
    try{
      const pref=localStorage.getItem(key(owner));
      if(/^[0-3]$/.test(pref))v.mask=+pref;
    }catch{}
    const caption=document.createElement('span');caption.textContent='优先';bar.append(caption);
    for(const [bit,label,tip] of [[1,'图鉴未解锁','未解锁的排在最前面'],[2,'可 +1','按当前箱子，换回来能多留一只的排在前面']]){
      const button=document.createElement('button');
      button.type='button';button.textContent=label;button.title=tip;button.setAttribute('role','switch');
      button.setAttribute('aria-checked',String(!!(v.mask&bit)));
      button.onclick=e=>{
        e.stopPropagation();
        if(v!==state||!active()||P.ugOwner(snapshot())!==owner)return;
        if(button.textContent!==label){button.textContent=label;button.title=tip}
        v.mask^=bit;
        button.setAttribute('aria-checked',String(!!(v.mask&bit)));
        try{localStorage.setItem(key(owner),String(v.mask))}catch{}
        render();list.scrollTop=0;
      };
      bar.append(button);
    }
    head.insertBefore(bar,head.querySelector('.dc-sum'));
  }
  function readCells(v,dialog){
    const {list}=v,intro=dialog.querySelector('.ot-pick-give .ot-box.give');
    const kind=dialog.querySelector('.ot-kind[data-shiny]');
    v.give=intro?idOf(intro):0;
    v.bright=intro?shiny(intro):kind?kind.getAttribute('aria-pressed')==='true':
      !!list.querySelector('.ot-any-cell,.ot-box.get .shiny-ico')||
      !!document.querySelector('#trade-root [data-ot-tab="1"].on');
    v.first=list.firstElementChild;v.last=list.lastElementChild;
    v.cells=[];v.groups=[];v.rest=null;
    let group=null;
    for(const node of list.children){
      if(node.classList.contains('ot-dem-sep')){
        const b=node.querySelector('b');
        group={node,b,count:b?.textContent};v.groups.push(group);
      }else if(node.classList.contains('ot-cell')){
        const box=node.querySelector('.ot-box.get:not(.any)');
        // The native badge is color-specific and includes registered alternate forms.
        const id=box&&!node.disabled&&!node.classList.contains('ot-wait')?idOf(box):null;
        v.cells.push({node,group,id,registered:!!box?.querySelector('.ot-owned')});
      }
    }
    v.painted=false;
  }
  function render(){
    const v=state,s=snapshot();
    if(!v)return;
    if(!v.bar.isConnected||!active()||!s||s.linkSide||P.ugOwner(s)!==v.owner)return clear();
    if(v.color!==v.bright||v.out!==v.give||v.save!==s){
      const cfg=s.capture505;
      // Only the roster prefix of the worker signature affects family capacity.
      // Money, battles, timestamps and the rest of the page do not change it.
      const roster=s._calcSig?.split('|',1)[0]||s.mons;
      const rules=JSON.stringify([cfg?.keep,cfg?.trades,cfg?.open??s.travelTo,cfg?.to]);
      if(v.roster!==roster||v.rules!==rules||v.color!==v.bright||v.out!==v.give)v.room=null;
      if(v.color!==v.bright||!s._calcSig||v.save?._calcSig!==s._calcSig){v.dex=null;v.painted=false}
      if(!v.room&&(v.mask&2))v.painted=false;
      v.roster=roster;v.rules=rules;v.color=v.bright;v.out=v.give;v.save=s;
    }
    if(v.painted&&v.drawn===v.mask)return;
    if((v.mask&1)&&!v.dex){
      // Match the native trade filter: normal uses the Pokédex (even if lost),
      // shiny uses shinyGot, including the base entry of registered forms.
      v.dex=v.bright?new Set(s.dexShiny):new Set([...(s.dexCaught||[]),...(s.dexLost||[])]);
    }
    if((v.mask&2)&&!v.room&&tables&&v.give!==null){
      const check=P.tradeRoom688(s,tables,v.bright,v.give);
      if(check){
        const memo=new Map();
        v.room=id=>{if(!memo.has(id))memo.set(id,check(id));return memo.get(id)};
      }
    }
    const second=v.bar.lastElementChild;
    second.disabled=!!(s.capture505?.to||s.towerInput?.to||v.give===null||tables&&(v.mask&2)&&!v.room);
    if(second.disabled){
      second.title='当前无法确认箱子余位';second.setAttribute('aria-checked','false');
    }else if(second.title==='当前无法确认箱子余位'){
      second.title='按当前箱子，换回来能多留一只的排在前面';
      second.setAttribute('aria-checked',String(!!(v.mask&2)));
    }
    if(!tables&&!loading&&(v.mask&2)){
      loading=loadRoom().then(data=>{
        tables=data;
        if(state){state.painted=false;render()}
      }).catch(()=>{
        if(state?.mask&2){
          const b=state.bar.lastElementChild;
          b.textContent='重试 +1';b.title='本地资料未载入，点此重试';
          b.setAttribute('aria-checked','false');state.mask&=1;
        }
      }).finally(()=>{loading=null});
    }
    const {list,mask}=v;
    let missing=0,plus=0;
    for(const g of v.groups)g.left=0;
    for(const {node,group,id,registered} of v.cells){
      let rank='';
      if(id&&(mask&1)&&!registered&&!v.dex.has(id)){rank='missing';missing++}
      else if(id&&(mask&2)&&v.room?.(id)){rank='plus';plus++}
      else if(group)group.left++;
      if(rank){
        if(node.dataset.pcpWant!==rank)node.dataset.pcpWant=rank;
      }else if(node.hasAttribute('data-pcp-want'))node.removeAttribute('data-pcp-want');
    }
    for(const {node,b,left} of v.groups){
      node.toggleAttribute('data-pcp-empty',!left);
      if(b&&b.textContent!==String(left))b.textContent=String(left);
    }
    if(missing)list.dataset.pcpMissing='图鉴未解锁 · '+missing;else list.removeAttribute('data-pcp-missing');
    if(plus)list.dataset.pcpPlus='可 +1 · '+plus;else list.removeAttribute('data-pcp-plus');
    // Demand sections already label the lower part of the give-first picker.
    // The want-first picker has no separators of its own.
    const rest=v.cells.length-missing-plus;
    if(rest&&(missing||plus)&&!v.groups.length){
      if(!v.rest){
        v.rest=document.createElement('div');v.rest.dataset.pcp='wantRest688';
        list.append(v.rest);v.last=v.rest;
      }
      v.rest.textContent='其他 · '+rest;
    }else if(v.rest){
      v.rest.remove();v.rest=null;v.last=list.lastElementChild;
    }
    v.painted=true;v.drawn=mask;
  }
  function update(dialog,list){
    if(!list||!dialog.matches('.ot-pickdlg:not(.ot-wishdlg)'))return clear();
    if(state?.list===list&&state.first===list.firstElementChild&&state.last===list.lastElementChild&&
       state.bar.isConnected&&state.save===snapshot())return;
    const head=dialog.querySelector('.dc-head');
    if(!head||!dialog.querySelector('.ot-pick-search')||dialog.querySelector('.ot-pick-give .ot-box.get')||
       !list.querySelector('.ot-cell .ot-box.get')&&state?.list!==list)return clear();
    const s=snapshot(),owner=P.ugOwner(s);
    if(!s&&syncing?.()&&state?.list===list)return;
    if(!owner||s.linkSide||s.lockOnly||!Array.isArray(s.mons))return clear();
    if(state?.list!==list||state.owner!==owner||!head.contains(state.bar)){
      clear();mount(head,list,owner);
    }
    if(state.first!==list.firstElementChild||state.last!==list.lastElementChild)readCells(state,dialog);
    render();
  }
  return {update,clear};
}
// The picked monster is not tagged with a UID in the native dialog.
// Keep every matching specimen and show a range when IVs differ.
function tradeDialog428({Observer,idOf,shiny,load,snapshot,request,active,syncing,loadRoom}){
  const priority=loadRoom&&wantPriority688({idOf,shiny,snapshot,active,loadRoom,syncing});
  const own='[data-pcp="quote428"]';
  let root=null,modal=null,grid=null,timer=null,task=0,pending=0,cache=null,prices=null,view=null;
  const seen=new Set(),marked=new Set();
  function clear(){
    clearTimeout(timer);timer=null;task++;pending=0;cache=null;
    view?.disconnect();view=null;
    seen.clear();
    for(const tag of marked)tag.remove();
    marked.clear();
  }
  function hide(){
    watch.disconnect();priority?.clear();clear();root=modal=grid=null;
  }
  function tradeLevel(node){
    const t=node?.querySelector('.ot-lv,.ot-cell-l')?.textContent||'';
    return +(t.match(/\d{1,3}(?!.*\d)/)?.[0]||0);
  }
  function compose(node,ctx){
    const {data,m,weather,caps,ledger,stock,short,intro,now}=ctx;
    const demand=node.querySelector('.ot-dem');
    if(!demand)return;
    const band=[0,1,2,3].find(i=>demand.classList.contains('d'+i));
    const offer=node.querySelector('.ot-box.give')||intro?.querySelector('.ot-box.give');
    const target=node.querySelector('.ot-box.get')||intro?.querySelector('.ot-box.get');
    if(!offer||!target)return;
    const give=idOf(offer),want=idOf(target),isShiny=shiny(offer),level=tradeLevel(offer.closest('.ot-cell')||offer);
    const base=id=>data.sp[id]?.b||id;
    const price=id=>m.special?.[id]||m.score[base(id)];
    const sPrice=id=>m?.shinyScore?.[base(id)]??shinyScore563(base(id),now);
    const tier=Math.min(2,P.marketTier736(base(give),data.market72.tiers,ctx.client640)),available=caps.left[tier];
    const concurrentFull=caps.concurrentLeft===0;
    const result=new Set();
    const offline=globalThis.navigator?.onLine===false;
    if(!offline&&give&&want&&band>0){
      for(const [l,bright,iv] of stock.get(give)||[]){
        if(isShiny!==bright||level&&level!==l)continue;
        if(isShiny){
          const q=shinyQuote563(sPrice(give),sPrice(want),iv);
          if(q&&q.band===band&&q.d!==null)result.add(q.d);
        }else{
          const d=delay(price(give),price(want),iv);
          if(d!==null&&grade(d)===band)result.add(d);
        }
      }
    }
    const exhausted=isShiny&&available===0;
    const demandInfo=isShiny?P.tradeDemand107?.(band,now,now):null;
    const commitment=demandInfo?.known&&[30,120].includes(demandInfo.commitMin)?
      demandInfo.commitMin+' 分钟高需求承诺':'';
    const unknown=offline||band===undefined||isShiny&&band===3&&!commitment;
    const text=exhausted?(short?'名额已满':'本档今日异色名额已满'):
      concurrentFull?(short?'已满 3 单':(isShiny?'同时在途异色单已满 3 笔':'已有 3 笔挂单，等空出名额再挂')):
      unknown?'未知需求':
      target.classList.contains('any')&&band>0?(short?'目标随机':'目标随机 · 发布后显示接单时间'):
      commitment&&short?'100% · ≤'+demandInfo.commitMin+'分':
      commitment&&demandInfo.commitMin!==120?commitment:
      label(band,isShiny,[...result],weather,short,commitment);
    const host=short?node:demand.closest('.ot-facts');
    if(!host)return;
    let tag=host.querySelector(own);
    if(!tag){
      tag=document.createElement('span');tag.dataset.pcp='quote428';
      tag.style.cssText='display:block;pointer-events:none;max-width:100%;overflow-wrap:anywhere;white-space:pre-line;line-height:1.35;font:600 '+(short?'11px':'13px')+'/1.35 system-ui;font-variant-numeric:tabular-nums';
      if(!short)tag.style.gridColumn='1 / -1';
      host.append(tag);marked.add(tag);
    }
    tag.style.color=exhausted||concurrentFull||band===0||text.includes('不会成交')?'var(--caution,#ffc66c)':'var(--trade,#64d7ff)';
    if(tag.textContent!==text)tag.textContent=text;
    if(short)tag.title=text.includes('%')?'预计成交率 · 成交的话，平均要等多久':text;
    if(!short){
      let tipText='';
      if(!unknown&&!exhausted&&!concurrentFull&&isShiny&&!target.classList.contains('any')&&(band===1||band===2)){
        const bw=bestWindow577([...result],true,now,band);
        tipText=bw?'稍等 '+bw.time+' '+bw.mood+'挂：约 '+Math.round(bw.p*100)+'% 能成'+(bw.avg?' · 均'+bw.avg+'分':''):'挂单后再看实际接单时间';
      }
      if(isShiny){
        const held=ledger&&caps.pending[tier],used=ledger?.used[tier];
        const quota=Number.isInteger(held)&&Number.isInteger(used)&&globalThis.PCTradeView590.quotaKnown(ctx.trade)?
          '本档暂占 '+held+' · 已扣 '+used:'挂单暂占 · 成交才扣';
        tipText+=(tipText?' · ':'')+quota+' · '+(ledger?.expired[tier]?'到期退费待核对':'自然到期退费');
      }
      // This is also a pre-listing preview. Only quote existing matching orders,
      // never the cost of the proposed exchange or another offer in this tier.
      const posted=isShiny?ctx.trade?.offers:ctx.trade?.normalOffers;
      posted?.forEach((o,i)=>{
        if(!o||o.id!==give||o.want!=null&&o.want!==want||o.expires>0&&o.expires<=now)return;
        if(isShiny&&ledger&&ledger.offers[i]?.status!=='active')return;
        tipText+=(tipText?' · ':'')+'已有挂单 · '+P.tradeCancelNote611(o);
      });
      let tip=host.querySelector('[data-pcp="quote428-tip"]');
      if(tipText){
        if(!tip){
          tip=document.createElement('span');tip.dataset.pcp='quote428-tip';
          tip.style.cssText='display:block;pointer-events:none;grid-column:1 / -1;max-width:100%;overflow-wrap:anywhere;font:500 11px/1.35 system-ui;color:var(--text-2,#aac1d0)';
          host.append(tip);marked.add(tip);
        }
        if(tip.textContent!==tipText)tip.textContent=tipText;
      }else if(tip){tip.remove();marked.delete(tip)}
    }
  }
  function draw(){
    if(!modal?.isConnected||!active()||!prices||!cache)return;
    const s=snapshot();
    if(!s||s.linkSide||P.ugOwner(s)!==cache.owner)return;
    const [data,m]=prices,now=Date.now(),weather=climate(now),caps=P.tradeState107(s,data,now);
    const ledger=grid?null:globalThis.PCTradeView590?.ledger(s,data,now);
    const ctx={data,m:s.client640?{...m,score:P.marketScores736(m.score)}:m,client640:s.client640,
      weather,caps,ledger,trade:s.trade107,stock:cache.stock,short:!!grid,intro:modal.querySelector('.ot-pick-give'),now};
    if(!grid)compose(modal,ctx);
    else for(const node of seen)if(node.isConnected)compose(node,ctx);
    cache.drawn=s;cache.minute=Math.floor(now/60000);cache.offline=globalThis.navigator?.onLine===false;
    if(!timer)timer=setTimeout(()=>{timer=null;draw()},60100-now%60000);
  }
  function refresh(){
    if(!root||!active())return hide();
    const dialog=root.querySelector('.ot-dlg');
    const list=dialog?.querySelector('.ot-grid');
    if(root.classList.contains('open'))priority?.update(dialog,list);
    else priority?.clear();
    if(!root.classList.contains('open')||!dialog||!dialog.querySelector('.ot-dem')||
        (list?!dialog.querySelector('.ot-pick-give'):!dialog.querySelector('.ot-dlg-top .ot-facts .ot-dem'))){
      if(modal){clear();modal=grid=null}
      return;
    }
    if(dialog!==modal||grid!==list||grid&&(!cache||cache.head!==list.firstElementChild)){
      clear();modal=dialog;grid=list;
    }
    const s=snapshot();
    if(!s&&syncing?.())return;
    if(!s||s.linkSide||!s.seed){
      if(cache)clear();
      return;
    }
    const owner=P.ugOwner(s);
    if(!owner)return;
    if(cache&&cache.owner!==owner)clear();
    if(cache?.populated){
      if(!grid||cache.drawn!==s||cache.minute!==Math.floor(Date.now()/60000)||
         cache.offline!==(globalThis.navigator?.onLine===false))draw();
      return;
    }
    if(pending)return;
    if(!cache){
      cache={owner,stock:new Map(),head:grid?.firstElementChild};
      if(grid){
        if(typeof IntersectionObserver!=='undefined'){
          const v=new IntersectionObserver(entries=>{
            if(view!==v||!active())return;
            for(const e of entries)if(e.isIntersecting)seen.add(e.target);else seen.delete(e.target);
            draw();
          },{root:grid,rootMargin:'100px'});
          view=v;
        }
        for(const cell of grid.querySelectorAll('.ot-cell:not(.ot-wait)')){
          if(view)view.observe(cell);else seen.add(cell);
        }
      }
    }
    const serial=pending=++task;
    const ids=[...new Set([...dialog.querySelectorAll('.ot-box.give')].map(idOf).filter(Boolean))];
    Promise.all([prices||load(),request(ids)]).then(([tables,items])=>{
      if(pending!==serial||!active()||!modal?.isConnected)return;
      pending=0;
      if(!tables)return;
      prices=tables;
      if(!cache||!snapshot()||P.ugOwner(snapshot())!==cache.owner)return;
      if(items){for(const [id,lv,bright,iv] of items){
        if(!cache.stock.has(id))cache.stock.set(id,[]);
        cache.stock.get(id).push([lv,bright,iv]);
      }}
      cache.populated=!!items;draw();
    }).catch(()=>{if(serial===pending)pending=0});
  }
  const watch=new Observer(records=>{
    for(const r of records){
      if(r.target.closest?.(own))continue;
      if(r.target===root||r.target===grid||r.target?.classList?.contains('ot-grid')){
        refresh();break;
      }
    }
  });
  function bind(isActive){
    const current=isActive&&document.getElementById('modal-root');
    if(!current)return hide();
    if(current!==root||!watch.active){
      hide();root=current;
      watch.observe(root,{childList:true,subtree:true});
    }
    refresh();
  }
  return {bind,hide,refresh};
}
P.tradeDialog428=tradeDialog428;
})(PCP);
