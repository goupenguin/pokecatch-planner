/* Session-only observations. No save reads, independent timers or game actions. */
(()=>{
  'use strict';
  const el588=window.pcpDomCache588?.el588||(id=>document.getElementById(id));
  const qs588=window.pcpDomCache588?.qs588||(sel=>document.querySelector(sel));
  const bar=qs588('[data-pcp=minbar]');
  if(!bar||!window.__pcpHealthInput220||bar.querySelector('[data-pcp=health220]'))return;
  const root=document.documentElement,id=root.dataset.pcpInst,minute=60000;
  const style=document.createElement('style');
  style.dataset.pcp='health-style';
  style.textContent='[data-pcp=minbar].mini [data-pcp=health220],[data-pcp=minbar].mini [data-pcp=perfline]{display:none!important}[data-pcp=minbar]:not(.mini) [data-pcp=health220]{order:-7;flex:1 0 100%;width:100%;min-height:30px;padding:4px 7px;background:#122934;border:1px solid #356172;border-radius:8px;color:#a2e7db;font:600 12px/1.5 system-ui;text-align:left;white-space:normal;overflow-wrap:anywhere;cursor:pointer}[data-pcp=minbar][data-hideperf] [data-pcp=perfline]{display:none!important}';
  root.append(style);
  const button=document.createElement('button');
  button.type='button';button.dataset.pcp='health220';button.setAttribute('aria-live','polite');
  bar.append(button);
  // VX581: Merged hud-perf.js [data-pcp=perfline] telemetry directly into hud-health.js (single style, single teardown, shared longtask hub).
  const perfRow=document.createElement('div');
  perfRow.setAttribute('data-pcp','perfline');
  perfRow.title='\u6b65\u2248\u4e3a\u6218\u6597\u6587\u5b57\u53d8\u5316\u95f4\u9694\uff0c\u5e76\u975e\u7cbe\u786e\u56de\u5408\uff1b\u573a\u6b21\u662f\u5b58\u6863\u8ba1\u6570\uff0c\u53ef\u80fd\u5ef6\u8fdf\u3002\u63d2\u4ef6\u6570\u503c\u662f\u6700\u8fd1\u60ac\u6d6e\u6761\u5237\u65b0/\u5b9a\u65f6\u4efb\u52a1\u6beb\u79d2\uff0c\u4e0d\u5305\u542b\u5168\u90e8\u8ba1\u7b97\u3002';
  Object.assign(perfRow.style,{flex:'1 0 100%',width:'100%',font:'600 10px/1.35 sans-serif',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',color:'#d4e4f8',pointerEvents:'none'});
  bar.append(perfRow);
  const labels=['电量','运行时长','健康状态','效率','限时提醒','性能行'];
  let hidden=[];
  try{const saved=JSON.parse(localStorage.getItem('pcpHud220'));if(Array.isArray(saved))hidden=saved.filter(k=>labels.includes(k))}catch{}
  function perf(){
    bar.toggleAttribute('data-hideperf',hidden.includes('性能行'));
  }
  perf();
  let session,bat,last=0,panel,details,interrupted=false;
  function energy(b,now){
    if(!b||!Number.isFinite(b.level)||b.level<0||b.level>1||typeof b.charging!=='boolean'){
      // Browsers without BatteryManager still track combat pace and stalls.
      interrupted=false;
      if(session.power)session.power.unknown=true;
      return [];
    }
    const v=Math.round(b.level*100),charging=b.charging;
    if(!session.power)session.power={charging,v,used:0,samples:[]};
    const p=session.power;
    // Only attribute transitions observed within a continuous foreground interval.
    if(interrupted||p.unknown){
      p.unknown=false;p.samples=[];p.unplug=undefined;p.v=v;
      interrupted=false;
    }else if(p.charging!==charging){
      p.samples=[];p.unplug=charging?undefined:now;p.v=v;
    }else if(!charging){
      // Count each percentage point once, even if the gauge bounces.
      p.used+=Math.max(0,p.v-v);
      p.v=Math.min(p.v,v);
    }
    p.charging=charging;
    const alert=!charging&&now-p.unplug<2*minute?' · 充电已断开':'';
    const out=[(v<10?'🔴':v<20?'🟠':'🔋')+v+'%'+(charging?v===100?' 已充满':' ⚡充电':' 放电')+alert,'本次观测掉电 '+p.used+' 个百分点'];
    if(!charging){
      const a=p.samples;
      if(!a.length||now-a.at(-1).t>=minute)a.push({t:now,v:p.v});
      while(a.length>1&&a[1].t<=now-60*minute)a.shift();
      const dt=(now-a[0].t)/minute,drop=a[0].v-p.v;
      if(dt>=10&&drop>=2){
        const rate=drop*60/dt;
        out.push('近'+Math.round(dt)+'分钟 · '+rate.toFixed(1)+'%/时 · 估余 '+(v/rate).toFixed(1)+' 小时');
      }else out.push('连续放电满10分钟且下降至少2个百分点后估算');
    }
    return out;
  }
  function pace(s,t){
    const a=session.points,n=s.count;
    if(!Number.isFinite(n))return {};
    if(!a.length||t-a.at(-1).t>=15000)a.push({t,n});
    while(a.length>1&&a[1].t<=t-60*minute)a.shift();
    const rate=x=>(n-x.n)*minute/(t-x.t);
    const recent=a.find(x=>x.t>=t-minute-15000);
    if(!recent||t-recent.t<45000)return {};
    const current=rate(recent),average=rate(a[0]),mins=Math.round((t-a[0].t)/minute);
    const delta=mins>=5&&average>0?Math.round((current/average-1)*100):null;
    return {text:current.toFixed(1)+'场/分'+(mins>=2?' · 近'+mins+'分 '+average.toFixed(1):'')+
      (delta==null?'':' · '+(delta>0?'+':'')+delta+'%'),slow:delta<=-30};
  }
  function status(s,t,speed){
    const key=[s.count,s.chapter,s.node,s.active,s.battle,s.blocked,window.__pcpLastLog220].join('|');
    if(session.key!==key){session.key=key;session.progress=t}
    if(s.blocked)return s.blocked;
    if(t-session.lag<30000)return '🟠 页面更新延迟';
    if(!s.battle)return s.active?'等待战斗':'未在战斗';
    const gap=t-session.progress;
    if(gap>=5*minute)return '🔴 5分钟无进展，请检查';
    if(gap>=2*minute)return '🟠 疑似卡住';
    if(speed.slow)return '🟡 效率下降';
    return '🟢 战斗中';
  }
  const duration=ms=>[Math.floor(ms/3600000),Math.floor(ms/minute)%60,Math.floor(ms/1000)%60].map(v=>String(v).padStart(2,'0')).join(':');
  function changed(){paint(Date.now(),true)}
  function paint(t=Date.now(),force=false){
    if(!alive581()){teardown581();return}
    if(document.hidden){interrupted=true;return}
    const quietPaint583=!panel&&(bar.classList.contains('mini')||window.__pcpDeepIdle583?.()||window.__pcpAFK?.()||window.__pcpEconomy110?.());
    const minGap583=quietPaint583?30000:5000;
    if(!force&&t>=last&&t-last<minGap583)return;
    const s=window.__pcpHealthInput220(t,!!panel);
    const owner=s.owner+'|'+(s.start||'');
    if(!session||owner!==session.owner||t<last||s.count<session.count)
      session={owner,start:t,points:[]};
    if(interrupted||t-last>90000){
      session.points=[];session.key=null;session.lag=undefined;session.next=0;interrupted=true;
    }else if(last&&t-last>Math.max(20000,minGap583+15000)&&!force)session.lag=t;
    last=t;session.count=s.count;window.__pcpCount220=s.count;
    if(bat!==s.battery){
      unbind();bat=s.battery;interrupted=true;
      for(const e of ['chargingchange','levelchange'])bat?.addEventListener?.(e,changed);
    }
    const power=energy(bat,t),speed=pace(s,t),state=status(s,t,speed);
    if(bar.classList.contains('mini')&&!panel)return;
    if(force||!session.next||t>=session.next){
      session.events=s.deadlines().filter(x=>x.at>t);
      session.next=Math.min(t+minute,session.events[0]?.at||Infinity);
    }
    const events=session.events.filter(x=>x.at>t);
    for(const [at,title] of [[s.plan,'换班复查'],[s.end,'挂机结束']])if(at>t)events.push({at,title});
    events.sort((a,b)=>a.at-b.at);
    const left=x=>x.title+' · '+Math.ceil((x.at-t)/minute)+'分钟';
    const next=events.find(x=>['mega','daily','weekly','trade'].includes(x.kind))||events[0];
    const time=(s.start?'挂机 ':'本页 ')+duration(Math.max(0,t-(s.start||session.start)));
    const parts=[power[0],time,state,speed.text,next&&next.at-t<=60*minute?left(next):''];
    const txt=parts.filter((v,i)=>v&&!hidden.includes(labels[i])).concat('睡前检查 ›').join(' · ');
    if(button.textContent!==txt)button.textContent=txt;
    if(panel){
      const exp570=window.PCP_DIAG570?.explainReason?.(s.blocked||state);
      const info=[state,exp570&&exp570.tone!=='ok'?'说明：'+exp570.hint:'',time,...power,speed.text,'主力已匹配 '+(s.team??'未知')+' 只',
        '自动重置 '+(s.reset?'已开启':'未开启'),'野生锁闪任务 '+(s.lock?'已设置':'未设置'),
        '精灵球外观不影响捕捉概率','近期提醒',...events.slice(0,6).map(left)];
      if(next&&!events.slice(0,6).includes(next))info.push(left(next));
      const text=info.filter(Boolean).join('\n');
      if(details.textContent!==text)details.textContent=text;
    }
  }
  function unbind(){
    for(const e of ['chargingchange','levelchange'])bat?.removeEventListener?.(e,changed);
  }
  button.onpointerdown=e=>e.stopPropagation();
  button.onclick=e=>{
    e.stopPropagation();
    if(panel||!alive581())return;
    panel=document.createElement('dialog');
    panel.dataset.pcp='health-dialog';
    panel.style.cssText='background:#10232e;color:#e4f7ff;border:1px solid #56859a;border-radius:16px;width:min(330px,85vw);max-height:75vh;overflow:auto;font:14px/1.7 system-ui;color-scheme:dark';
    const close=document.createElement('button');
    close.textContent='关闭';close.style.cssText='float:right;min-height:34px;padding:4px 14px';
    close.onclick=()=>panel.close();
    details=document.createElement('div');details.style.cssText='white-space:pre-line;margin:12px 0';
    panel.append(close,'睡前检查',details,'HUD 显示项目',document.createElement('br'));
    for(const label of labels){
      const el=document.createElement('label'),box=document.createElement('input');
      el.style.cssText='display:inline-block;padding:7px 8px';
      box.type='checkbox';box.checked=!hidden.includes(label);
      box.onchange=()=>{
        hidden=hidden.filter(k=>k!==label);
        if(!box.checked)hidden.push(label);
        try{localStorage.setItem('pcpHud220',JSON.stringify(hidden))}catch{}
        perf();window.dispatchEvent(new Event('pcp-hud-view'));changed();
      };
      el.append(box,label);panel.append(el);
    }
    if(window.PCP_DIAG570){
      const tools=document.createElement('div');
      tools.style.cssText='margin-top:10px;padding-top:8px;border-top:1px solid #2b4c5e;display:flex;flex-wrap:wrap;gap:6px;align-items:center';
      const samp=window.__pcpSampler570;
      const sBtn=document.createElement('button');sBtn.type='button';sBtn.style.cssText='min-height:34px;padding:4px 10px;border-radius:8px;background:#173545;color:#9ef2d2;border:1px solid #3c7585;cursor:pointer;font:600 12px system-ui';
      const syncS=()=>{const st=samp?.status();sBtn.textContent=st?.active?'⏹ 停止采样（'+st.elapsedSec+'s）':'🩺 5分钟实机采样'};
      syncS();
      sBtn.onclick=()=>{if(samp?.status().active)samp.stop();else samp?.start();syncS()};
      const cBtn=document.createElement('button');cBtn.type='button';cBtn.textContent='📋 复制脱敏诊断码';
      cBtn.style.cssText='min-height:34px;padding:4px 10px;border-radius:8px;background:#1b2c44;color:#d6e8ff;border:1px solid #3c587a;cursor:pointer;font:600 12px system-ui';
      let manual;
      cBtn.onclick=async()=>{
        const code=window.PCP_DIAG570.buildAnonDiagCode({reason:details?.textContent?.split('\n')[0]||''});
        manual?.remove();
        try{await navigator.clipboard.writeText(code);cBtn.textContent='✓ 已复制诊断码'}catch(_){
          if(!alive581()||!cBtn.isConnected)return;
          manual=document.createElement('textarea');
          manual.readOnly=true;manual.value=code;manual.rows=4;
          manual.setAttribute('aria-label','可复制的诊断码');
          manual.style.cssText='flex-basis:100%;min-width:0;box-sizing:border-box;font:14px/1.4 system-ui;user-select:text;-webkit-user-select:text';
          tools.append(manual);manual.focus();manual.select();
          cBtn.textContent='请长按下方文字复制';
        }
        if(!alive581()||!cBtn.isConnected)return;
        if(copyTimer588)clearTimeout(copyTimer588);
        copyTimer588=setTimeout(()=>{copyTimer588=0;cBtn.textContent='📋 复制脱敏诊断码'},2200);
      };
      tools.append(sBtn,cBtn);panel.append(tools);
    }
    panel.onclose=()=>{panel.remove();panel=null;details=null};
    document.body.append(panel);changed();panel.showModal();
  };
  window.__pcpHealth220=paint;
  let disposed588=false,copyTimer588=0,release588;
  const alive581=()=>!disposed588&&id===root.dataset.pcpInst&&bar.isConnected;
  let pLog=null,pObs=null,pLastLog=0,pStepMs=0,pHasSteps=false;
  let pLastCount=null,pLastCountAt=0,pBpm=null,pLastStatsAt=-Infinity;
  let pFps=null,pLastFpsAt=-Infinity,pLongMs=null,pLongAt=0,pPo=null,pUnsubLt=null,pRaf=0,pTimer=0,pHasLtObs=false;
  const fpsSupported=typeof requestAnimationFrame==='function'&&typeof cancelAnimationFrame==='function';
  const hasTimers=typeof setInterval==='function'&&typeof clearInterval==='function';
  function pStop(){
    if(pTimer&&hasTimers)clearInterval(pTimer);pTimer=0;
    if(pObs)pObs.disconnect();pObs=null;pLog=null;
    if(pUnsubLt){try{pUnsubLt()}catch(_){}pUnsubLt=null}
    if(pPo){try{pPo.disconnect()}catch(_){}pPo=null}
    pHasLtObs=false;
    if(pRaf&&fpsSupported)cancelAnimationFrame(pRaf);pRaf=0;
  }
  function pStartObs(){
    const onDur=dur=>{
      if(!alive581()){pStop();return}
      if(dur>=50){
        pLongMs=Math.round(dur);pLongAt=Date.now();
        if(dur>450&&window.__pcpPerfTrip)window.__pcpPerfTrip('long-task',dur);
      }
    };
    const pcpHub=typeof globalThis!=='undefined'?globalThis.PCP:null;
    if(typeof pcpHub?.onLongTask581==='function'){
      pUnsubLt=pcpHub.onLongTask581(onDur);
      pHasLtObs=typeof pcpHub.hasLongTaskObs581==='function'?pcpHub.hasLongTaskObs581():true;
      return;
    }
    try{
      if(typeof PerformanceObserver==='function'){
        pPo=new PerformanceObserver(list=>{
          if(!alive581()){pPo.disconnect();return}
          for(const e of list.getEntries())onDur(e.duration);
        });
        pPo.observe({entryTypes:['longtask']});pHasLtObs=true;
      }
    }catch(_){pPo=null;pHasLtObs=false}
  }
  function pBindLog(){
    if(typeof MutationObserver!=='function'||typeof document.getElementById!=='function')return;
    const el=el588('battle-log');
    if(el===pLog)return;
    if(pObs)pObs.disconnect();pLog=el;pLastLog=0;pStepMs=0;pHasSteps=false;
    if(!el)return;
    pObs=new MutationObserver(()=>{
      if(!alive581()){pObs.disconnect();return}
      if(document.hidden)return;
      const now=typeof performance!=='undefined'?performance.now():Date.now();
      if(pLastLog){const d=now-pLastLog;if(d>=200&&d<=60000){pStepMs=pStepMs?pStepMs*.7+d*.3:d;pHasSteps=true}}
      pLastLog=now;window.__pcpLastLog220=now;
    });
    pObs.observe(el,{childList:true});
  }
  function pSampleFps(now){
    if(!fpsSupported||pRaf||now-pLastFpsAt<30000)return;
    pLastFpsAt=now;let start=0,frames=0;
    const frame=t=>{
      if(!alive581()||document.hidden){pRaf=0;return}
      if(!start)start=t;frames++;
      if(t-start<500){pRaf=requestAnimationFrame(frame);return}
      pFps=Math.round((frames-1)*1000/(t-start));pRaf=0;
    };
    pRaf=requestAnimationFrame(frame);
  }
  function pSampleBattles(now){
    if(now-pLastStatsAt<20000)return;
    pLastStatsAt=now;
    if(window.__pcpIsOpen&&!window.__pcpIsOpen())return;
    try{
      const count=session?.count??window.__pcpCount220;
      if(!Number.isFinite(count))return;
      if(pLastCount!==null&&count>=pLastCount&&now>pLastCountAt)pBpm=(count-pLastCount)*60000/(now-pLastCountAt);
      pLastCount=count;pLastCountAt=now;
    }catch(_){}
  }
  function pUpdate(){
    if(!alive581()){teardown581();return}
    if(document.hidden||perfRow.offsetParent===null){
      if(pObs){pObs.disconnect();pObs=null;pLog=null}
      pFps=null;pLastLog=0;pLastCount=null;pLastCountAt=0;return;
    }
    pBindLog();const now=Date.now();pSampleFps(now);pSampleBattles(now);
    const active=!!(pLog&&pLog.isConnected&&qs588('#screen-adventure.active #arena'));
    const pNow=typeof performance!=='undefined'?performance.now():now;
    const elapsed=pLastLog?pNow-pLastLog:0;
    const gap=active&&pHasSteps&&elapsed<60000?Math.max(pStepMs,elapsed):null;
    const gapText=gap==null?'\u2014':(gap/1000).toFixed(1)+'\u79d2';
    const battleText=pBpm==null?'\u2014':pBpm.toFixed(1);
    const p=window.__pcpPerf;const plugin=p&&Number.isFinite(p.lastMs)?Math.round(p.lastMs):null;const hud=p&&Number.isFinite(p.hudMs)?Math.round(p.hudMs):null;
    const task=pHasLtObs?(pLongMs!=null&&now-pLongAt<30000?pLongMs+'ms':'\u65e0'):'\u4e0d\u652f\u6301';
    const text=`\u6b65\u2248${gapText} \u573a/\u5206${battleText} FPS${!fpsSupported?'N/A':pFps==null?'?':pFps} \u957f${task} \u5237/\u4efb\u52a1${hud==null?'?':hud}/${plugin==null?'?':plugin}ms`;
    if(perfRow.textContent!==text)perfRow.textContent=text;
    const color=gap!=null&&gap>12000?'#ff7777':gap!=null&&gap>8000?'#ffdc67':'#d4e4f8';
    if(perfRow.style.color!==color)perfRow.style.color=color;
  }
  function pStart(){
    if(!hasTimers||pTimer||!alive581()||document.hidden||bar.dataset.hideperf!==undefined||bar.dataset.compact==='1'||bar.classList?.contains('mini')||(bar.hasAttribute?bar.hasAttribute('data-disabled408'):bar.getAttribute?.('data-disabled408')!==null)||(root.hasAttribute?root.hasAttribute('data-pcp-lite'):root.getAttribute?.('data-pcp-lite')!==null)||window.__pcpAFK?.()||window.__pcpEconomy110?.()||window.__pcpDeepIdle583?.()||window.__pcpPaused?.())return;
    pStartObs();pTimer=setInterval(pUpdate,2000);pUpdate();
  }
  const pRecheck=()=>{
    if(!alive581()){teardown581();return}
    pStop();pLastLog=pLastCountAt=0;pLastCount=null;pFps=pBpm=pLongMs=null;pHasSteps=false;
    pLastStatsAt=pLastFpsAt=-Infinity;
    pStart();
  };
  const onVis581=()=>{changed();pRecheck()};
  const onPause581=e=>{changed();if(e&&e.detail)pStop();else pStart()};
  const onAfk581=e=>{perfRow.hidden=!!(e&&e.detail);if(e&&e.detail)pStop();else pStart()};
  const hudEvents=['online','offline','pageshow','pcp-probe441'];
  const perfEvents=['pcp-mode8','pcp-economy110','pcp-hud-view','pcp-deep-idle583'];
  function teardown581(){
    if(disposed588)return;
    disposed588=true;release588?.();
    if(copyTimer588)clearTimeout(copyTimer588);
    button.onclick=button.onpointerdown=null;
    if(panel)panel.onclose=null;
    unbind();pStop();panel?.remove();button.remove();perfRow.remove();style.remove();
    panel=details=null;
    document.removeEventListener('visibilitychange',onVis581);
    window.removeEventListener('pcp-pause',onPause581);
    window.removeEventListener('pcp-afk',onAfk581);
    for(const e of hudEvents)window.removeEventListener(e,changed);
    for(const e of perfEvents)window.removeEventListener(e,pRecheck);
    if(window.__pcpHealth220===paint)delete window.__pcpHealth220;
  }
  document.addEventListener('visibilitychange',onVis581);
  window.addEventListener('pcp-pause',onPause581);
  window.addEventListener('pcp-afk',onAfk581);
  for(const e of hudEvents)window.addEventListener(e,changed);
  for(const e of perfEvents)window.addEventListener(e,pRecheck);
  release588=window.pcpGameLifecycle588?.cleanup588(teardown581);
  perfRow.hidden=!!window.__pcpAFK?.();
  changed();
  if(!window.__pcpPaused||!window.__pcpPaused())pStart();
})();
