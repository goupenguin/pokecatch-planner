'use strict';
// The extension and the userscript share one state machine. Only the extension
// owns browser tabs. Each command is bound to the document that started it.
async function runAway677(host){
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
  function stop(message){
    if(stopped||closing)return;
    stopped=true;
    host.send({pcp:'inspect310',op:'stop',token}).catch(()=>{});
    if(view.closed)return;
    title.textContent='筛选已停止';clock.textContent='—';cancel.hidden=true;
    info.textContent=message+' 游戏页已保留。';link.textContent='回到游戏';link.hidden=false;
  }
  function countdown(end,balls){
    stopped=true;clearTimeout(timer);
    const seconds=Math.max(0,Math.ceil((end-Date.now())/1000));
    clock.textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
    title.textContent=doc.title=seconds?'离线倒计时':'可以回游戏了';
    info.textContent=(balls?'预计第 '+balls+' 球抓到，':'')+'北京时间 '+time(end)+' 后返回。'+(balls?'请联网返回，避免结算时长不足。':'这里只计时。');
    link.hidden=false;cancel.hidden=true;
    if(seconds&&!doc.hidden)timer=setTimeout(()=>countdown(end,balls),1000);
  }
  function startClock(end,balls){
    doc.addEventListener('visibilitychange',()=>countdown(end,balls));
    countdown(end,balls);
  }
  cancel.onclick=()=>stop('已取消。');
  link.onclick=async e=>{
    e.preventDefault();
    if(view.navigator.onLine===false){
      info.textContent='游戏需要联网校时，请连接网络后再返回。';return;
    }
    try{await host.back()}catch{info.textContent='未能切换，请从原游戏入口返回。'}
  };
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
      const start=Date.now();
      title.textContent='正在核对离线起点';
      clock.textContent=turn+' / 30';
      info.textContent='请保持计时页打开。找到后会离开游戏，预测可能失准。';
      await sleep(700);await guard(false);
      const sample=await command('sample');
      if(sample.elapsed!=null){
        ensure(sample.elapsed>0&&sample.elapsed<=limit*60000&&Number.isSafeInteger(sample.balls)&&sample.balls>0&&(!first||sample.balls===1),'预测与目标不符。');
        // The game can restamp the save on unload for the first 30 seconds.
        // A cold restart after that interval uses the saved tick, not the live battle clock.
        const due=start+Math.max(45000,sample.elapsed+5000);
        title.textContent='预计第 '+sample.balls+' 球抓到';
        while(Date.now()-start<34000){
          ensure(!doc.hidden);
          clock.textContent=Math.ceil((34000-Date.now()+start)/1000)+' 秒';
          info.textContent='等待游戏保存稳定，随后自动离线。预计北京时间 '+time(due)+' 后可返回。';
          await sleep(1000);
        }
        await guard(false);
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
async function extensionAway677(){
  const tabs=(globalThis.browser||globalThis.chrome).tabs;
  const [id,minutes,token,mode]=location.hash.slice(1).split(',');
  const game=Number(id),origin='https://pokecatch-online.app/',here=await tabs.getCurrent();
  const list=()=>tabs.query({url:origin+'*'});
  await runAway677({
    view:window,extension:true,limit:Number(minutes),first:mode==='1',token,
    restore(){
      const done=sessionStorage.getItem('end677');
      if(done)return JSON.parse(done);
      if(sessionStorage.getItem('started'))throw Error('计时页已刷新，请重新启动筛选。');
      sessionStorage.setItem('started','1');
    },
    send:m=>tabs.sendMessage(game,m),
    async guard(active){
      const [games,current]=await Promise.all([list(),tabs.get(here.id)]);
      const tab=games[0];
      if(games.length!==1||tab.id!==game||tab.pinned||tab.windowId!==current.windowId||tab.active!==active||
        current.active===active||tab.status!=='complete'||tab.discarded||tab.pendingUrl)throw Error('游戏页或活动标签已变化。');
    },
    activate:active=>tabs.update(active?game:here.id,{active:true}),
    async finish(end,balls){
      await tabs.remove(game);
      try{sessionStorage.setItem('end677',JSON.stringify({end,balls}))}catch{}
    },
    async back(){
      const games=await list();
      if(games.length)await tabs.update(games[0].id,{active:true});
      else location.replace(origin);
    }
  });
}
if(/^(moz|chrome)-extension:$/.test(location.protocol)&&document.currentScript?.src?.endsWith('/away310.js'))extensionAway677().catch(()=>{
  document.querySelector('#info').textContent='无法读取标签状态，未继续切页。';
  document.querySelector('button').hidden=true;document.querySelector('a').hidden=false;
});
