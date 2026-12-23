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
function mount({screen,box,owner,guard,snapshot,refresh}){
  const sum=screen.querySelector('#cs-sum'),machine=screen.querySelector('.cs-push');
  if(!sum||!machine)return null;
  const get=q=>machine.querySelector(q);
  const total=()=>number(sum.querySelector('b')?.textContent);
  const credit=()=>Math.floor((amount||0)/price);
  const native=()=>get('.cs-uauto')?.getAttribute('aria-pressed')==='false'&&!get('.cs-uauto').classList.contains('on');
  const el=document.createElement('div');
  el.dataset.push425='';el.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;min-width:0;padding:0 6px 2px 0;font-variant-numeric:tabular-nums';
  el.innerHTML='<label style="display:flex;gap:4px;align-items:center">投<input aria-label="本轮投几枚" data-count425 type="number" min="1" step="1" inputmode="numeric" style="width:72px;min-width:0;max-width:21vw;min-height:38px;padding:4px;border-radius:7px;border:1px solid #8ea3c6;background:#141b32;color:#fff;text-align:center;font:600 16px system-ui">枚</label><button type="button" class="btn ghost" data-all425>全部</button><button type="button" class="btn gold" data-go425>逐枚投</button><button type="button" class="btn red" data-stop425>停止</button><div data-note425 style="width:100%;line-height:1.45;color:#b6defb"></div>';
  for(const b of el.querySelectorAll('button'))b.style.cssText='flex:1;white-space:nowrap;min-width:0;min-height:40px;padding:5px 6px;font:600 13px system-ui';
  box.prepend(el);
  const q=k=>el.querySelector('[data-'+k+'425]'),input=q('count'),go=q('go'),stop=q('stop'),all=q('all'),note=q('note');
  let run=null,settled=null,timer=null,message='',amount=total(),quit=false,own=false,blocked=false;
  input.value=String(Math.max(1,Math.min(credit(),10)));
  function valid(){
    return !quit&&screen.isConnected&&screen.classList.contains('active')&&screen.dataset.tab==='push'&&
      el.isConnected&&el.parentNode===box&&screen.contains(box)&&sum===screen.querySelector('#cs-sum')&&machine===screen.querySelector('.cs-push');
  }
  function view(){
    const cap=credit(),n=number(input.value),r=run;
    input.disabled=!!r;input.max=String(r?r.limit:cap);
    all.style.display=r?'none':'';all.disabled=!cap;
    stop.style.display=r?'':'none';
    const label=!r?'逐枚投':r.halt?'待结算':r.pause?'继续':'暂停';
    if(go.textContent!==label)go.textContent=label;
    go.disabled=r?!!(r.halt||r.pause&&r.wait):!!(blocked||!n||n>cap||!native());
    const txt=blocked?'扣款未确认，请重新进入推币机':r?line(r,r.halt|| (r.pause?'已暂停':r.phase||'')):
      message||(!native()?'请先关掉原生自动':amount===null?'正在读余额':!cap?'每枚要 10 代币':!n||n>cap?'最多投 '+cap+' 枚':'花 '+(n*price).toLocaleString('zh-CN')+' 代币 · 每次 1 枚');
    if(note.textContent!==txt)note.textContent=txt;
  }
  function line(r,prefix){
    const coins='已投 '+r.done+'/'+r.limit+' 枚';
    return [prefix,coins,r.wait?'等扣款':'已扣 '+r.done*price,r.income?'收回 '+r.income:''].filter(Boolean).join(' · ');
  }
  function finish(text){
    clearTimeout(timer);timer=null;
    if(run){
      message=line(run,text);
      settled=run.done>0&&!run.wait&&(!run.halt||run.halt==='已停止')&&
        ['投完了','已停止'].includes(text)?{run,text}:null;
    }
    run=null;if(!quit)view();
  }
  function stopNow(why){
    if(!run)return;
    // A stop never sends another input. The one native click already sent
    // may debit later. Keep its receipt open and prevent a second start.
    if(run.wait){run.halt=why;view();return}
    finish(why);
  }
  function schedule(ms){
    clearTimeout(timer);
    timer=setTimeout(step,ms);
  }
  function debit(r){
    if(!r.wait||r!==run)return;
    r.wait=false;r.done++;r.phase='';r.sync=0;
    clearTimeout(timer);
    if(r.halt||r.done===r.limit)return finish(r.halt||'投完了');
    if(!r.pause)schedule(290);
    view();
  }
  function change(next){
    if(next===amount)return;
    const before=amount;amount=next;
    if(next===null||before===null){stopNow('余额读不到');return}
    const delta=next-before,r=run;
    if(!r){
      if(delta<0)settled=null;
      if(settled&&delta>0){
        settled.run.income+=delta;
        message=line(settled.run,settled.text);
      }
      return;
    }
    if(delta>0){r.income+=delta;return}
    if(delta===-price&&r.wait){debit(r);return}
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
  function receipt(){
    const r=run;
    if(!r?.wait||!r.base)return;
    const c=snapshot(),p=c?.push,b=r.base;
    // A simultaneous prize can mask a debit. Use paired native totals
    // only when the initial and final ledgers also reconcile to the header.
    if(!p||p.played!==b.played+r.done+1||p.paid!==b.paid+price*(r.done+1)||
       p.won<b.won||c.coins!==amount||r.start+p.won-b.won-price*(r.done+1)!==amount)return;
    r.income=p.won-b.won;debit(r);
  }
  function reasons(){
    if(!valid())return '已离开推币机';
    if(!native())return '原生自动已接管';
    return guard(owner);
  }
  function step(){
    const r=run;if(!r)return;
    if(r.wait){
      receipt();
      if(run===r&&r.wait){blocked=true;r.wait=false;finish('扣款未确认，请重新进入推币机')}
      return;
    }
    if(r.pause||r.halt)return;
    const why=reasons(),now=performance.now();
    if(why==='同步中'){
      if(!r.sync)r.sync=now;
      if(now-r.sync<5400){r.phase='正在同步';view();schedule(320);refresh();return}
    }
    if(why)return finish(why);
    r.sync=0;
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
    if(r!==run||r.pause||r.halt)return;
    if(!valid()||!native())return finish('已让出操作');
    r.wait=true;r.phase='';view();schedule(11000);
    own=true;try{launch.click()}finally{own=false}
  }
  function start(){
    if(!valid()||blocked)return;
    const limit=number(input.value);
    if(!limit||limit>credit()||go.disabled||total()!==amount)return;
    const why=reasons();
    if(why&&why!=='同步中'){message=why;view();return}
    const c=snapshot(),p=c?.push;
    message='';settled=null;
    run={limit,done:0,income:0,start:amount,wait:false,phase:'正在核对',base:c?.coins===amount&&p&&[p.played,p.paid,p.won].every(Number.isSafeInteger)?{...p}:null};
    // Existing native batches must drain independently. Detect their
    // next debit before adding anything, even when the native loop is off.
    view();schedule(455);
  }
  input.oninput=()=>{settled=null;message='';view()};
  all.onclick=()=>{if(!run){settled=null;input.value=String(credit());message='';view()}};
  go.onclick=()=>{
    if(!run)return start();
    if(run.halt)return;
    if(run.pause){if(run.wait)return;run.pause=false;run.phase='';schedule(300)}
    else{run.pause=true;if(!run.wait)clearTimeout(timer)}
    view();
  };
  stop.onclick=()=>stopNow('已停止');
  const manual=e=>{
    if(own||el.contains(e.target))return;
    const direct=e.target?.closest?.('.cs-ulaunch,.cs-uqty,.cs-uauto,.cs-ubox canvas');
    if(direct)settled=null;
    if(direct||e.isTrusted&&e.target?.closest?.('button,input,select,a,[data-screen],[data-cs-tab]'))stopNow('已手动接管');
  };
  const leave=e=>{if(e?.type!=='blur'||e.target===window)stopNow('已停止')};
  const visibility=()=>{if(document.hidden)leave()};
  const key=e=>{if(e.key==='Escape')leave();else if(e.key===' '||e.key==='Enter')manual(e)};
  const events=[[window,'blur',leave],[window,'offline',leave],[window,'pagehide',leave],[window,'pcp-pause',leave],
    [document,'visibilitychange',visibility],[document,'pointerdown',manual],[document,'click',manual],[document,'keydown',key]];
  for(const [target,name,fn] of events)target.addEventListener(name,fn,true);
  view();
  return {valid,owner,update(){
    if(run){
      const why=reasons();if(why&&why!=='同步中')stopNow(why);
      else receipt();
    }
    view();
  },destroy(){
    quit=true;finish('');observer.disconnect();
    for(const [target,name,fn] of events)target.removeEventListener(name,fn,true);
    el.remove();
  }};
}
PCP.push425=mount;
})(PCP);
