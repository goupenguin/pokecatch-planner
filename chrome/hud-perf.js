/* Lightweight HUD telemetry. Battle-log changes are an observable proxy, not exact game turns. */
(()=>{
  'use strict';
  const instance=document.documentElement.dataset.pcpInst;
  if(!instance)return;
  const alive=()=>document.documentElement.dataset.pcpInst===instance;
  const bar=document.querySelector('[data-pcp=minbar]');
  if(!bar||bar.dataset.pcpPerfInst===instance)return;
  bar.dataset.pcpPerfInst=instance;
  const row=document.createElement('div');
  row.setAttribute('data-pcp','perfline');
  row.title='\u6b65\u2248\u4e3a\u6218\u6597\u6587\u5b57\u53d8\u5316\u95f4\u9694\uff0c\u5e76\u975e\u7cbe\u786e\u56de\u5408\uff1b\u573a\u6b21\u662f\u5b58\u6863\u8ba1\u6570\uff0c\u53ef\u80fd\u5ef6\u8fdf\u3002\u63d2\u4ef6\u6570\u503c\u662f\u6700\u8fd1\u60ac\u6d6e\u6761\u5237\u65b0/\u5b9a\u65f6\u4efb\u52a1\u6beb\u79d2\uff0c\u4e0d\u5305\u542b\u5168\u90e8\u8ba1\u7b97\u3002';
  Object.assign(row.style,{flex:'1 0 100%',width:'100%',font:'600 10px/1.35 sans-serif',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',color:'#d4e4f8',pointerEvents:'none'});
  bar.appendChild(row);
  const style=document.createElement('style');style.setAttribute('data-pcp','perfstyle');style.textContent='[data-pcp=minbar].mini [data-pcp=perfline]{display:none!important}';document.documentElement.appendChild(style);
  let log=null,obs=null,lastLog=0,stepMs=0,hasSteps=false;
  let lastCount=null,lastCountAt=0,bpm=null,lastStatsAt=-Infinity;
  let fps=null,lastFpsAt=-Infinity,longMs=null,longAt=0,po=null,raf=0,timer=0;
  const fpsSupported=typeof requestAnimationFrame==='function'&&typeof cancelAnimationFrame==='function';
  const disconnect=()=>{window.removeEventListener?.('pcp-mode8',recheck);window.removeEventListener?.('pcp-economy110',recheck);window.removeEventListener?.('pcp-hud-view',recheck);document.removeEventListener?.('visibilitychange',recheck);if(obs)obs.disconnect();if(po)po.disconnect();if(raf)cancelAnimationFrame(raf);clearInterval(timer);row.remove();style.remove()};
  function startObserver(){try{po=new PerformanceObserver(list=>{if(!alive()){po.disconnect();return}for(const e of list.getEntries()){if(e.duration>=50){longMs=Math.round(e.duration);longAt=Date.now();if(e.duration>450&&window.__pcpPerfTrip)window.__pcpPerfTrip('long-task',e.duration)}}});po.observe({entryTypes:['longtask']})}catch(_){po=null}}
  function bindLog(){
    const el=document.getElementById('battle-log');
    if(el===log)return;
    if(obs)obs.disconnect();log=el;lastLog=0;stepMs=0;hasSteps=false;
    if(!el)return;
    obs=new MutationObserver(()=>{
      if(!alive()){obs.disconnect();return}
      if(document.hidden)return;
      const now=performance.now();
      if(lastLog){const d=now-lastLog;if(d>=200&&d<=60000){stepMs=stepMs?stepMs*.7+d*.3:d;hasSteps=true}}
      lastLog=now;window.__pcpLastLog220=now;
    });
    obs.observe(el,{childList:true});
  }
  function sampleFps(now){
    if(!fpsSupported||raf||now-lastFpsAt<30000)return;
    lastFpsAt=now;let start=0,frames=0;
    const frame=t=>{
      if(!alive()||document.hidden){raf=0;return}
      if(!start)start=t;frames++;
      if(t-start<500){raf=requestAnimationFrame(frame);return}
      fps=Math.round((frames-1)*1000/(t-start));raf=0;
    };
    raf=requestAnimationFrame(frame);
  }
  function sampleBattles(now){
    if(now-lastStatsAt<20000)return;
    lastStatsAt=now;
    if(window.__pcpIsOpen&&!window.__pcpIsOpen())return;
    try{
      const s=window.__pcpHealth220?null:window.__pcpFastSave&&window.__pcpFastSave(['stats']);
      const count=window.__pcpHealth220?window.__pcpCount220:s&&s.stats&&Number(s.stats.battles);
      if(!Number.isFinite(count))return;
      if(lastCount!==null&&count>=lastCount&&now>lastCountAt)bpm=(count-lastCount)*60000/(now-lastCountAt);
      lastCount=count;lastCountAt=now;
    }catch(_){}
  }
  function update(){
    if(!alive()){disconnect();return}
    if(document.hidden||row.offsetParent===null){
      // P-17: 性能行看不见或页面隐藏时彻底断掉 #battle-log MutationObserver，零战斗日志空回调
      if(obs){obs.disconnect();obs=null;log=null}
      fps=null;lastLog=0;lastCount=null;lastCountAt=0;return;
    }
    bindLog();const now=Date.now();sampleFps(now);sampleBattles(now);
    const active=!!(log&&log.isConnected&&document.querySelector('#screen-adventure.active #arena'));
    const elapsed=lastLog?performance.now()-lastLog:0;
    const gap=active&&hasSteps&&elapsed<60000?Math.max(stepMs,elapsed):null;
    const gapText=gap==null?'—':(gap/1000).toFixed(1)+'秒';
    const battleText=bpm==null?'—':bpm.toFixed(1);
    const p=window.__pcpPerf;const plugin=p&&Number.isFinite(p.lastMs)?Math.round(p.lastMs):null;const hud=p&&Number.isFinite(p.hudMs)?Math.round(p.hudMs):null;
    const task=po?(longMs!=null&&now-longAt<30000?longMs+'ms':'无'):'不支持';
    const text=`\u6b65\u2248${gapText} \u573a/\u5206${battleText} FPS${!fpsSupported?'N/A':fps==null?'?':fps} \u957f${task} \u5237/\u4efb\u52a1${hud==null?'?':hud}/${plugin==null?'?':plugin}ms`;
    if(row.textContent!==text)row.textContent=text;
    const color=gap!=null&&gap>12000?'#ff7777':gap!=null&&gap>8000?'#ffdc67':'#d4e4f8';
    if(row.style.color!==color)row.style.color=color;
  }
  function stop(){if(timer)clearInterval(timer);timer=0;if(obs)obs.disconnect();obs=null;log=null;if(po)po.disconnect();po=null;if(raf)cancelAnimationFrame(raf);raf=0}
  function start(){if(timer||!alive()||document.hidden||bar.dataset.hideperf!==undefined||bar.dataset.compact==='1'||bar.classList?.contains('mini')||bar.hasAttribute?.('data-disabled408')||document.documentElement.hasAttribute('data-pcp-lite')||window.__pcpAFK?.()||window.__pcpEconomy110?.()||window.__pcpPaused?.())return;startObserver();timer=setInterval(update,2000);update()}
  if(window.addEventListener)window.addEventListener('pcp-pause',e=>{if(e.detail)stop();else start()});
  if(window.addEventListener)window.addEventListener('pcp-afk',e=>{row.hidden=e.detail;if(e.detail)stop();else start()});
  const recheck=()=>{
    if(!alive()){disconnect();return}
    stop();lastLog=lastCountAt=0;lastCount=null;fps=bpm=longMs=null;hasSteps=false;
    lastStatsAt=lastFpsAt=-Infinity;
    start();
  };
  window.addEventListener?.('pcp-mode8',recheck);
  window.addEventListener?.('pcp-economy110',recheck);
  window.addEventListener?.('pcp-hud-view',recheck);
  document.addEventListener?.('visibilitychange',recheck);
  row.hidden=!!window.__pcpAFK?.();
  if(!window.__pcpPaused||!window.__pcpPaused())start();
})();


