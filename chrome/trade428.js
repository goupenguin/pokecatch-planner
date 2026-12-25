// Quotes before posting. The game draws a delay and creates the order ID
// only on submission. Existing orders always use npcTime409 instead.
(function(P){
'use strict';
// 0.6.313. These apply only to quotes. A posted order retains its own tf/tp.
const speed=[.6,1,1.6,2.5],tick=[0,20,8,3],first=[0,.06,.13,.8],floor=[0,.009,.009,.12],target=[0,180,90,30];
function grade(d){return d>60?0:d<=5?3:d<=20?2:1}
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
function chance(d,shiny,weather){
  const level=grade(d);
  if(!level)return {p:0,avg:null};
  if(!shiny){
    const lo=.8*d,hi=Math.min(1.2*d,60);
    return {p:Math.min(1,(hi-lo)/(.4*d)),avg:(lo+hi)/2,lo,hi};
  }
  // Integrate the uniform ±20% first delay. Split the interval at every
  // hour, target and last check. The next interval uses the current mood,
  // even if a different one starts before that check completes.
  const {minute,speeds}=weather,end=175,goal=target[level],base=3*d/speeds[0];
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
  return {p:level===3?1:Math.max(0,Math.min(1,p)),avg:p?moment/p:null,by:level===3?30:null};
}
function label(level,shiny,ds,weather,compact){
  if(level===0)return compact?'不会成交':(shiny?'3 小时内':'1 小时内')+'不会成交';
  const quote=text=>text+'\n发布后可查 NPC 预计接单时间';
  if(!ds.length){
    if(shiny&&level===3)return compact?'30 分内成交':quote('30 分钟内能成');
    if(shiny)return compact?'暂无法估算':quote('暂无法估算成交概率和等待时间');
    const range=['','16–60','4–24','1–6'][level];
    return compact?'约 '+range+' 分':quote('若成交，预计等 '+range+' 分钟');
  }
  const rows=ds.map(d=>chance(d,shiny,weather));
  const low=Math.min(...rows.map(x=>x.p)),high=Math.max(...rows.map(x=>x.p));
  if(high<=0)return compact?'不会成交':'到期前不会成交';
  const pct=p=>p<=0?'0':p>=.999999999?'100':p<.005?'<1':p>=.995?'>99':String(Math.round(p*100));
  const percent=pct(low)===pct(high)?pct(low):pct(low)+'–'+pct(high);
  const times=rows.filter(x=>x.avg!==null).map(x=>Math.max(1,Math.round(x.avg)));
  const min=Math.min(...times),max=Math.max(...times);
  const time=(min===max?min:min+'–'+max)+' 分';
  if(compact)return percent+'% · 均'+time.replace(' ','');
  if(shiny&&level===3)return quote('30 分钟内能成 · 平均等 '+time+'钟');
  if(!shiny&&low>.99999999){
    const a=Math.max(1,Math.round(Math.min(...rows.map(x=>x.lo)))),b=Math.ceil(Math.max(...rows.map(x=>x.hi)));
    return quote('能成 · 预计等 '+a+(a===b?'':'–'+b)+' 分钟');
  }
  const howLong=min===max&&min>=60?Math.floor(min/60)+' 小时'+(min%60?' '+min%60+' 分':''):time+'钟';
  return quote((shiny?'3 小时内':'1 小时内')+'约 '+percent+'% 能成 · 成交时平均等 '+howLong);
}
P.tradeMath428={chance,climate,delay,grade,label};
// The picked monster is not tagged with a UID in the native dialog.
// Keep every matching specimen and show a range when IVs differ.
function tradeDialog428({Observer,idOf,shiny,load,snapshot,request,active}){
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
    watch.disconnect();clear();root=modal=grid=null;
  }
  function tradeLevel(node){
    const t=node?.querySelector('.ot-lv,.ot-cell-l')?.textContent||'';
    return +(t.match(/\d{1,3}(?!.*\d)/)?.[0]||0);
  }
  function compose(node,ctx){
    const {data,m,weather,caps,stock,short,intro}=ctx;
    const demand=node.querySelector('.ot-dem');
    if(!demand)return;
    const band=[0,1,2,3].find(i=>demand.classList.contains('d'+i));
    if(band===undefined)return;
    const offer=node.querySelector('.ot-box.give')||intro?.querySelector('.ot-box.give');
    const target=node.querySelector('.ot-box.get')||intro?.querySelector('.ot-box.get');
    if(!offer||!target)return;
    const give=idOf(offer),want=idOf(target),isShiny=shiny(offer),level=tradeLevel(offer.closest('.ot-cell')||offer);
    const base=id=>data.sp[id]?.b||id;
    const price=id=>m.special?.[id]||m.score[base(id)];
    const tier=Math.min(2,data.market72.tiers[base(give)]),available=caps.left[tier];
    const result=new Set();
    if(give&&want&&band>0){
      for(const [l,bright,iv] of stock.get(give)||[]){
        if(isShiny!==bright||level&&level!==l)continue;
        const d=delay(price(give),price(want),iv);
        if(d!==null&&grade(d)===band)result.add(d);
      }
    }
    const exhausted=isShiny&&available===0;
    const text=exhausted?(short?'名额已满':'今天这一档的异色名额已满'):
      target.classList.contains('any')&&band>0?(short?'目标随机':'目标随机，发布后可查 NPC 预计接单时间'):
      label(band,isShiny,[...result],weather,short);
    const host=short?node:demand.closest('.ot-facts');
    if(!host)return;
    let tag=host.querySelector(own);
    if(!tag){
      tag=document.createElement('span');tag.dataset.pcp='quote428';
      tag.style.cssText='display:block;pointer-events:none;max-width:100%;overflow-wrap:anywhere;white-space:pre-line;line-height:1.35;font:600 '+(short?'11px':'13px')+'/1.35 system-ui;font-variant-numeric:tabular-nums';
      if(!short)tag.style.gridColumn='1 / -1';
      host.append(tag);marked.add(tag);
    }
    tag.style.color=exhausted||band===0||text.includes('不会成交')?'var(--caution,#ffc66c)':'var(--trade,#64d7ff)';
    if(tag.textContent!==text)tag.textContent=text;
    if(short)tag.title=text.includes('%')?'预估成交概率 · 只算成交单的平均等待时间':text;
  }
  function draw(){
    if(!modal?.isConnected||!active()||!prices||!cache)return;
    const s=snapshot();
    if(!s||s.linkSide||P.ugOwner(s)!==cache.owner)return;
    const [data,m]=prices,now=Date.now(),weather=climate(now),caps=P.tradeState107(s,data,now);
    const ctx={data,m,weather,caps,stock:cache.stock,short:!!grid,intro:modal.querySelector('.ot-pick-give')};
    if(!grid)compose(modal,ctx);
    else for(const node of seen)if(node.isConnected)compose(node,ctx);
    if(!timer)timer=setTimeout(()=>{timer=null;draw()},60100-now%60000);
  }
  function refresh(){
    if(!root||!active())return hide();
    const dialog=root.querySelector('.ot-dlg');
    const list=dialog?.querySelector('.ot-grid');
    if(!root.classList.contains('open')||!dialog||!dialog.querySelector('.ot-dem')||
        (list?!dialog.querySelector('.ot-pick-give'):!dialog.querySelector('.ot-dlg-top .ot-facts .ot-dem'))){
      if(modal){clear();modal=grid=null}
      return;
    }
    if(dialog!==modal||grid!==list||grid&&(!cache||cache.head!==list.firstElementChild)){
      clear();modal=dialog;grid=list;
    }
    const s=snapshot();
    if(!s||s.linkSide||!s.seed){
      if(cache)clear();
      return;
    }
    const owner=P.ugOwner(s);
    if(!owner)return;
    if(cache&&cache.owner!==owner)clear();
    if(cache?.populated){draw();return}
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
      watch.observe(root,{attributes:true,attributeFilter:['class']});
      watch.observe(root,{childList:true,subtree:true});
    }
    refresh();
  }
  return {bind,hide,refresh};
}
P.tradeDialog428=tradeDialog428;
})(PCP);
