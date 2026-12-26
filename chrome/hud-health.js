/* Session-only observations. No save reads, independent timers or game actions. */
(()=>{
  'use strict';
  const bar=document.querySelector('[data-pcp=minbar]');
  if(!bar||!window.__pcpHealthInput220||bar.querySelector('[data-pcp=health220]'))return;
  const root=document.documentElement,id=root.dataset.pcpInst,minute=60000;
  const style=document.createElement('style');
  style.textContent='[data-pcp=minbar].mini [data-pcp=health220]{display:none!important}[data-pcp=minbar]:not(.mini) [data-pcp=health220]{order:-7;flex:1 0 100%;width:100%;min-height:30px;padding:4px 7px;background:#122934;border:1px solid #356172;border-radius:8px;color:#a2e7db;font:600 12px/1.5 system-ui;text-align:left;white-space:normal;overflow-wrap:anywhere;cursor:pointer}[data-pcp=minbar][data-hideperf] [data-pcp=perfline]{display:none!important}';
  root.append(style);
  const button=document.createElement('button');
  button.type='button';button.dataset.pcp='health220';button.setAttribute('aria-live','polite');
  bar.append(button);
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
    if(id!==root.dataset.pcpInst||!bar.isConnected){unbind();panel?.remove();button.remove();style.remove();
      document.removeEventListener('visibilitychange',changed);
      for(const e of hudEvents)window.removeEventListener(e,changed);
      if(window.__pcpHealth220===paint)delete window.__pcpHealth220;
      return}
    if(document.hidden){interrupted=true;return}
    if(!force&&t>=last&&t-last<5000)return;
    const s=window.__pcpHealthInput220(t,!!panel);
    const owner=s.owner+'|'+(s.start||'');
    if(!session||owner!==session.owner||t<last||s.count<session.count)
      session={owner,start:t,points:[]};
    if(interrupted||t-last>90000){
      session.points=[];session.key=null;session.lag=undefined;session.next=0;interrupted=true;
    }else if(last&&t-last>20000&&!force)session.lag=t;
    last=t;session.count=s.count;window.__pcpCount220=s.count;
    if(bat!==s.battery){
      unbind();bat=s.battery;interrupted=true;
      for(const e of ['chargingchange','levelchange'])bat?.addEventListener?.(e,changed);
    }
    const power=energy(bat,t),speed=pace(s,t),state=status(s,t,speed);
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
    if(panel)return;
    panel=document.createElement('dialog');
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
      cBtn.onclick=async()=>{
        const code=window.PCP_DIAG570.buildAnonDiagCode({reason:details?.textContent?.split('\n')[0]||''});
        try{await navigator.clipboard.writeText(code);cBtn.textContent='✓ 已复制诊断码'}catch(_){cBtn.textContent='已生成（控制台查看）';console.info(code)}
        setTimeout(()=>{cBtn.textContent='📋 复制脱敏诊断码'},2200);
      };
      tools.append(sBtn,cBtn);panel.append(tools);
    }
    panel.onclose=()=>{panel.remove();panel=null;details=null};
    document.body.append(panel);changed();panel.showModal();
  };
  window.__pcpHealth220=paint;
  document.addEventListener('visibilitychange',changed);
  const hudEvents=['online','offline','pcp-pause','pageshow','pcp-probe441'];
  for(const e of hudEvents)window.addEventListener(e,changed);
  changed();
})();
