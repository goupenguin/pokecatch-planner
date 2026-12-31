'use strict';
// A slow tab lookup must not fan out into multiple activations or closes.
// Release on failure too, so a later deliberate click can try again.
function bindReturn693(view,link,go){
  let pending=false;
  link.onclick=async e=>{
    e.preventDefault();
    if(pending||link.hidden||view.closed||view.document.hidden)return;
    pending=true;
    try{await go()}finally{pending=false}
  };
}
// The extension and the userscript share one state machine. Only the extension
// owns browser tabs. Each command is bound to the document that started it.
async function runAway677(host){
  if(host.live690)return runVisible690(host);
  const {view,limit,first,token}=host,doc=view.document;
  const title=doc.querySelector('h1'),clock=doc.querySelector('strong'),info=doc.querySelector('#info'),
    cancel=doc.querySelector('button'),link=doc.querySelector('a'),caption=doc.querySelector('small');
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const time=t=>new Date(t).toLocaleTimeString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai'});
  let stopped=false,turn=0,timer,closing=false;
  function ensure(condition,message='页面状态已变化'){
    if(stopped||view.closed||!condition)throw Error(message);
  }
  async function command(op){
    ensure(true);
    const d=await host.send({pcp:'inspect310',op,token,turn});
    ensure(d?.ok,d?.error||'未收到游戏页回执');
    return d;
  }
  async function guard(active){
    ensure(true);
    await host.guard(active);
    ensure(doc.hidden===active||active&&host.extension,'已切换页面，未继续操作');
  }
  const onOffline=()=>stop('网络已断开。');
  view.addEventListener?.('offline',onOffline,{once:true});
  function stop(message){
    if(stopped||closing)return;
    stopped=true;
    view.removeEventListener?.('offline',onOffline);
    host.send({pcp:'inspect310',op:'stop',token}).catch(()=>{});
    if(view.closed)return;
    title.textContent='筛选已停止';clock.textContent='—';cancel.hidden=true;
    info.textContent=message+' 本次未关闭游戏页。';link.textContent='回到游戏';link.hidden=false;
  }
  function countdown(end){
    clearTimeout(timer);
    const seconds=Math.max(0,Math.ceil((end-Date.now())/1000));
    clock.textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
    const label=seconds?'离线倒计时':'可以回游戏了';
    if(title.textContent!==label)title.textContent=doc.title=label;
    if(seconds&&!doc.hidden)timer=setTimeout(()=>countdown(end),1000);
  }
  function startClock(end,balls){
    stopped=true;
    view.removeEventListener?.('offline',onOffline);
    // Set the instructions once. The next tick must not erase a failed
    // return, an offline warning or a choice between open game tabs.
    info.textContent=(balls?'预计第 '+balls+' 球抓到，':'')+'北京时间 '+time(end)+' 后返回。'+(balls?'请联网返回，避免结算时长不足。':'这里只计时。');
    link.hidden=false;cancel.hidden=true;
    doc.addEventListener('visibilitychange',()=>countdown(end));
    countdown(end);
  }
  cancel.onclick=()=>stop('已取消。');
  link.onkeydown=e=>{if(e.key==='Enter'&&e.repeat)e.preventDefault()};
  bindReturn693(view,link,async()=>{
    if(view.navigator.onLine===false){
      info.textContent='游戏需要联网校时，请连接网络后再返回。';return;
    }
    try{
      if(await host.back()===false)info.textContent='有多个游戏页，请手动选择要返回的标签页。';
    }catch{info.textContent='未能切换，请从原游戏入口返回。'}
  });
  try{
    if(host.timer){startClock(Date.now()+limit*60000,0);return}
    const prior=host.restore?.();
    if(prior){startClock(prior.end,prior.balls);return}
    ensure([5,10].includes(limit)&&(!first||limit===10)&&/^[a-f0-9-]{36}$/.test(token),'筛选参数不完整');
    const goal=first?'10 分钟内的第一球':limit+' 分钟内捕获';
    caption.textContent='普通传说　/　'+goal;
    const until=Date.now()+595000;
    for(turn=1;turn<=30;turn++){
      ensure(Date.now()<until,'已到筛选时限。');
      ensure(view.navigator?.onLine!==false,'网络已断开。');
      const start=Date.now();
      title.textContent='正在核对离线起点';
      clock.textContent=turn+' / 30';
      info.textContent='请保持计时页打开。找到后会离开游戏，预测可能失准。';
      await sleep(700);await guard(false);
      ensure(view.navigator?.onLine!==false,'网络已断开。');
      const sample=await command('sample');
      if(sample.elapsed!=null){
        ensure(sample.elapsed>0&&sample.elapsed<=limit*60000&&Number.isSafeInteger(sample.balls)&&sample.balls>0&&(!first||sample.balls===1),'预测与目标不符。');
        // The game can restamp the save on unload for the first 30 seconds.
        // A cold restart after that interval uses the saved tick, not the live battle clock.
        const due=start+Math.max(45000,sample.elapsed+5000);
        title.textContent='预计第 '+sample.balls+' 球抓到';
        while(Date.now()-start<34000){
          ensure(!doc.hidden&&view.navigator?.onLine!==false,'网络已断开或已离开计时页。');
          clock.textContent=Math.ceil((34000-Date.now()+start)/1000)+' 秒';
          info.textContent='等待游戏保存稳定，随后自动离线。预计北京时间 '+time(due)+' 后可返回。';
          await sleep(1000);
        }
        await guard(false);
        ensure(view.navigator?.onLine!==false,'网络已断开。');
        ensure(Date.now()<due,'已超过预计返回时刻。');
        await command('confirm');
        await guard(false);
        ensure(Date.now()<due,'已超过预计返回时刻。');
        closing=true;cancel.disabled=true;
        try{await host.finish(due,sample.balls)}catch(e){closing=false;throw e}
        if(!view.closed)startClock(due,sample.balls);
        return;
      }
      if(turn===30)break;
      info.textContent=sample.stale?'没有新的保存时间，重新切页。':'这次没找到，正在换下一个起点。';
      await sleep(1500);await guard(false);
      await host.activate(true);
      // The client stamps the save when hidden. A new sample is accepted
      // only after its saved clock advances, even if the tab wakes slowly.
      await sleep(1500);await guard(true);await command('resume');
      ensure(true);await host.activate(false);
    }
    stop('30 次内没找到合适的起点。');
  }catch(e){stop(e.message||'筛选中断。')}
}
// One game document and one timer. Only the timer may close itself. A real
// visibility change lets the native client save, check its cloud and settle.
async function runVisible690(host){
  const {view,token}=host,doc=view.document;
  const title=doc.querySelector('h1'),clock=doc.querySelector('strong'),info=doc.querySelector('#info'),
    stop=doc.querySelector('button'),back=doc.querySelector('a'),caption=doc.querySelector('small');
  const pause=doc.createElement('button'),history=doc.createElement('div');
  pause.type='button';pause.textContent='暂停自动切页';
  pause.style.cssText='background:#83e5cf;color:#102230;margin:0 0 10px';
  history.style.cssText='color:#b6cce4;font-size:13px;white-space:pre-line;margin:0 0 16px;font-variant-numeric:tabular-nums';
  const fruit=doc.createElement('div');fruit.style.cssText='font:13px/1.5 system-ui;color:#86ebde;margin-bottom:10px';
  stop.before(fruit,history,pause);stop.textContent='停止捕获';back.textContent='回到原游戏页';
  let turn=0,done=false,held=false,changing=false,wake;
  const recent=[],start=Date.now(),budget=660000+Math.max(10,host.limit)*60000;
  back.removeAttribute('href');back.tabIndex=0;back.setAttribute('role','button');
  back.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)back.click()}};
  const sleep=ms=>new Promise(resolve=>{
    const timer=view.setTimeout(()=>{wake=null;resolve()},ms);
    wake=()=>{view.clearTimeout(timer);wake=null;resolve()};
  });
  function ensure(ok,text='标签页或任务已改变'){
    if(done||view.closed||!ok)throw Error(text);
  }
  let pausedThisTurn=false;
  const call=async (op,queuedAt,activatedAt,skipped)=>{
    ensure(true);
    const d=await host.send({pcp:'visible690',op,token,turn,queuedAt,activatedAt,skipped,held:pausedThisTurn});
    ensure(d?.ok,d?.error||'未收到原游戏页的回执');
    return d;
  };
  const guard=async active=>{
    ensure(true);
    await host.guard(active);
    ensure(doc.hidden===active||active&&host.extension,'已离开本次计时页');
  };
  const finish=msg=>{
    if(done)return;
    done=true;wake?.();
    host.send({pcp:'visible690',op:'stop',token,turn}).catch(()=>{});
    if(view.closed)return;
    title.textContent='不刷新捕获已停止';clock.textContent='—';info.textContent=msg+' 本次未关闭游戏页。';
    pause.hidden=stop.hidden=true;back.hidden=false;
  };
  bindReturn693(view,back,async()=>{
    if(!done)return;
    try{
      await host.guard(false);
      if(view.closed||doc.hidden)return;
      await host.activate(true);
      await host.closeTimer();
    }catch{info.textContent='请手动切回原游戏页。'}
  });
  stop.onclick=()=>finish('已停止。');
  pause.onclick=()=>{
    if(done||changing)return;
    pausedThisTurn=true;
    held=!held;pause.textContent=held?'继续自动切页':'暂停自动切页';
    if(held)title.textContent='已暂停 · 时间照常计算';
    wake?.();
  };
  view.addEventListener('pagehide',()=>finish('计时页已关闭。'),{once:true});
  doc.addEventListener('visibilitychange',()=>{
    if(!changing&&doc.hidden)finish('已切出计时页。');
  });
  view.addEventListener('offline',()=>finish('网络已断开。'),{once:true});
  try{
    ensure(/^[a-f0-9-]{36}$/.test(token)&&([5,10].includes(host.limit)||host.limit===30&&!host.first),'参数不完整。');
    if(host.extension)ensure(!host.restore(),'请从游戏页重新启动。');
    caption.textContent='不刷新捕获 · 原游戏页保留';
    while(turn<31){
      turn++;
      // Wait for the actual hide and its synchronous save, not a synthetic event.
      const hiddenAt=Date.now();
      pausedThisTurn=held;
      title.textContent='正在核对本轮战斗';clock.textContent='…';
      info.textContent='请保留两个标签页，保持联网。';
      await sleep(170);
      await guard(false);
      const d=await call('sample');
      const hit=d.elapsed!=null;
      ensure(!hit||d.elapsed>0&&d.elapsed<=host.limit*60000&&Number.isSafeInteger(d.balls)&&d.balls>0&&(!host.first||d.balls===1),'预测与所选目标不符。');
      caption.textContent=d.name+' · '+d.mode+' · 不刷新';
      info.textContent=d.detail+' 请保留两个标签页。';
      if(d.row){recent.unshift(d.row);recent.length=Math.min(3,recent.length);history.textContent=recent.join('\n')}
      ensure(d.delay==null||!hit&&Number.isSafeInteger(d.delay)&&d.delay>=1300&&d.delay<=1970,'预选时间无效');
      const aim=d.delay?d.at+d.delay:0;
      const prep=aim&&Number.isSafeInteger(d.prep)?Math.min(55,Math.max(0,d.prep)):0;
      const due=Math.max(hiddenAt+1300,aim?aim-prep:d.at+(hit?d.elapsed+1600:1280));
      let nextCheck=Date.now()+30000;
      for(;;){
        ensure(view.navigator?.onLine!==false,'网络已断开。');
        const seconds=Math.max(0,Math.ceil((due-Date.now())/1000));
        if(d.berry){
          const b=d.berry,t=Math.max(0,Math.ceil((b.end-Date.now())/1000));
          fruit.textContent=!b.name?b.text:t?b.name+'还剩 '+Math.floor(t/60)+' 分 '+t%60+' 秒'+(hit&&d.at+d.elapsed>=b.end?' · 预计投中时已到期':''):'捕获树果已到期，后续按原倍率算';
        }
        if(!held)title.textContent=hit?'预计第 '+d.balls+(d.otherBalls?' 或 '+d.otherBalls:'')+' 球抓到':d.title;
        clock.textContent=held&&!seconds?'等待继续':[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
        if(!held&&seconds===0)break;
        ensure(Date.now()-start<budget,'等待超时。');
        if(Date.now()>=nextCheck){
          await guard(false);await call('probe');nextCheck=Date.now()+30000;
        }
        await sleep(Math.max(1,Math.min(1000,seconds?due-Date.now():1000)));
      }
      const queuedAt=Date.now();
      await guard(false);
      if(held){while(held&&!done&&Date.now()-start<budget)await sleep(500);ensure(!held);await guard(false)}
      ensure(Date.now()-start<budget,'等待超时。');
      changing=true;pause.disabled=true;
      title.textContent=hit?'返回核对入包':'等待游戏结算';
      await call('arm',queuedAt);
      // Do the expensive checks before the selected slot. Always check
      // actual tab ownership again at hand-off, even after a late wake.
      const readyAt=Date.now(),remaining=aim-readyAt;
      if(remaining>2&&remaining<=60)await sleep(remaining-2);
      const skipped=Date.now()-readyAt;
      await guard(false);
      ensure(!doc.hidden&&Date.now()-start<budget);
      const activatedAt=Date.now();
      await host.activate(true);
      const result=await call('settle',undefined,activatedAt,skipped);
      if(result.miss&&recent.length){recent[0]+=' · 实际未中';history.textContent=recent.join('\n')}
      await guard(true);
      if(result.done){done=true;await host.closeTimer();return}
      await call('next');
      await guard(true);
      await host.activate(false);
      changing=false;pause.disabled=false;
    }
    finish('已到筛选上限。');
  }catch(e){finish(e.message||'筛选中断。')}
}
async function extensionAway677(){
  const api=globalThis.browser||globalThis.chrome,tabs=api.tabs;
  const [id,minutes,token,mode,keep]=location.hash.slice(1).split(',');
  const game=Number(id),origin='https://pokecatch-online.app/',here=await tabs.getCurrent();
  // Firefox for Android gives the two tabs separate window IDs. Bind both
  // original windows once, only for a warm return on that platform.
  const android=keep==='keep'&&location.protocol==='moz-extension:'&&
    (await api.runtime.getPlatformInfo?.())?.os==='android';
  const source=android?await tabs.get(game):null;
  const list=()=>tabs.query({url:origin+'*'});
  await runAway677({
    view:window,extension:true,limit:Number(minutes),first:mode==='1',token,live690:keep==='keep',
    closeTimer:async()=>{if(here.id!==game&&!(await tabs.get(here.id)).active)await tabs.remove(here.id)},
    restore(){
      const done=sessionStorage.getItem('end677');
      if(done)return JSON.parse(done);
      if(sessionStorage.getItem('started'))throw Error('计时页已刷新，请重新启动筛选。');
      sessionStorage.setItem('started','1');
    },
    send:m=>tabs.sendMessage(game,m),
    async guard(active){
      const [games,current]=await Promise.all([list(),tabs.get(here.id)]);
      if(!games.length)throw Error('找不到原游戏页。');
      if(games.length!==1)throw Error('同时打开了多个游戏页，无法确定要切回哪一页。');
      const tab=games[0];
      const pair=android?source?.id===game&&Number.isInteger(source.windowId)&&source.windowId===tab.windowId&&
        Number.isInteger(here.windowId)&&here.windowId===current.windowId&&current.id===here.id&&
        tab.incognito===current.incognito:tab.windowId===current.windowId;
      if(tab.id!==game||!pair)throw Error('原游戏页或所在窗口已变化。');
      if(tab.pinned)throw Error('原游戏页已固定。');
      if(tab.discarded)throw Error('浏览器已释放原游戏页。');
      if(tab.pendingUrl||tab.status!=='complete')throw Error('原游戏页正在加载或跳转。');
      if(tab.active!==active||current.active!==!active)
        throw Error(active?'未能确认已切回原游戏页。':'当前标签已离开计时页。');
    },
    activate:active=>tabs.update(active?game:here.id,{active:true}),
    async finish(end,balls){
      await tabs.remove(game);
      try{sessionStorage.setItem('end677',JSON.stringify({end,balls}))}catch{}
    },
    async back(){
      const games=await list();
      if(window.closed||document.hidden)return;
      if(games.length>1)return false;
      if(games.length)await tabs.update(games[0].id,{active:true});
      else location.replace(origin);
    }
  });
}
if(/^(moz|chrome)-extension:$/.test(location.protocol)&&document.currentScript?.src?.endsWith('/away310.js'))extensionAway677().catch(()=>{
  document.querySelector('#info').textContent='无法读取标签状态，未继续切页。';
  document.querySelector('button').hidden=true;document.querySelector('a').hidden=false;
});
