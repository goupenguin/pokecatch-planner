// The content script owns the game lifecycle. This module owns only rendering,
// slow-frame diagnostics and animations it paused itself.
(()=>{'use strict';
globalThis.PCP.renderMode519=function({dead,onVis,syncWatch,state}){
  let mode='auto',until=0,timeout=0,po=null,prev=0,sweepTimer=0;
  const history=[],root=document.documentElement,pausedAnims=new WeakSet();
  const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||navigator.maxTouchPoints>1;
  const limited=()=>mode==='lite'||mode==='safe'||mode==='auto'&&(mobile||until>Date.now());
  try{const saved=localStorage.getItem('pcp-render74');if(['lite','full','safe'].includes(saved))mode=saved}catch{}
  const style=document.createElement('style');
  style.id='pcp-render74';document.getElementById(style.id)?.remove();
  style.textContent=`
    html[data-pcp-lite] body::before,
    html[data-pcp-lite] .screen:not(.active),
    html[data-pcp-lite] .screen:not(.active) *{animation:none!important;transition:none!important}
    html[data-pcp-lite] :is(.season-fx,canvas.weather-fx,.ev-fx,.ot-bn-fx,.ng-fx){display:none!important;visibility:hidden!important}
    html[data-pcp-lite] *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
    html[data-pcp-lite] :is(#screen-trade,#screen-team,#screen-pension,#evt-pick,#screen-raid,#screen-adventure,#screen-casino,#screen-underground,#screen-map,#screen-dex,#screen-market,#screen-friends,#screen-tower,#modal-root) :is(.sprbox img,.tglow,.shiny-ico,.shiny-glint,.pc-cell img,.art,.sprite,.tuft,.cb-aura,.ev-card,.ev-mon img,.ev-pin,.ev-pin-mon img,.pen-walker img,.pen-walker .shadow,.pen-egg .egg-ic>img,.wrap>img,.tl-node.spot,.lk-sky,.oc-trophy,.oc-tr-mon img,.oc-pn img,.wb-arc,.wb-arc .glo,.wb-mon img,.wb-tr img,.wb-big,.wb-mini img,.bb-boss,.ug-lava,.ug-scene .wrap,.ug-fire i,.ug-flame,.ug-vgeo img,.gd-mons img,.cs-logo span,.cs-lamp,.tb-online .dot,.statbars .bar>i.rk,.new,.pc-evo){
      animation:none!important;transition:none!important;filter:none!important;box-shadow:none!important}
    html[data-pcp-lite] :is(#screen-trade,#screen-team,#screen-pension,#evt-pick,#screen-raid,#screen-adventure,#screen-casino,#screen-underground,#screen-map,#screen-dex,#screen-market,#screen-friends,#screen-tower) :is(*::before,*::after){
      animation:none!important}
    html[data-pcp-lite] :is(#pc-grid,#evt-pc) .pc-cell{content-visibility:auto;contain-intrinsic-block-size:auto 96px}
    html[data-pcp-lite] [data-pcp=minbar]{backdrop-filter:none!important;box-shadow:none!important}
    html[data-pcp-quiet] [data-pcp=minbar]{backdrop-filter:none!important}
    html[data-pcp-quiet] [data-pcp=minbar] .pcp-priority::before{animation:none!important}
    html[data-pcp-quiet] :is(#pc-grid,#evt-pc) .pc-cell{content-visibility:auto;contain-intrinsic-block-size:auto 96px}
    html[data-pcp-lite] [data-pcp=clock]::before{content:"⚡ ";color:#72edca}
  `;
  (document.head||root).append(style);
  // Web Animations have no animationstart event. Recheck on screen/user
  // changes, with a slow backstop on saves. Avoid a layout flush per save.
  let checkedAt=-Infinity;
  function syncAnimations(active){
    checkedAt=performance.now();
    if(typeof document.getAnimations!=='function')return;
    try{
      for(const anim of document.getAnimations()){
        const inf=anim.effect?.getTiming?.().iterations===Infinity;
        if(!inf)continue;
        if(active){
          if(anim.playState==='running'){anim.pause();pausedAnims.add(anim)}
        }else if(pausedAnims.has(anim)){
          pausedAnims.delete(anim);
          if(anim.playState==='paused')anim.play();
        }
      }
    }catch(_){}
  }
  function sweep(fromSave=false){
    if(fromSave&&(sweepTimer||document.hidden||performance.now()-checkedAt<15000))return;
    if(dead()||!root.hasAttribute('data-pcp-lite')||state.paused)return;
    window.clearTimeout(sweepTimer);
    sweepTimer=window.setTimeout(()=>{sweepTimer=0;if(!dead()&&root.hasAttribute('data-pcp-lite')&&!state.paused)syncAnimations(true)},40);
  }
  function apply(){
    window.clearTimeout(timeout);
    if(dead())return;
    root.toggleAttribute('data-pcp-safe',mode==='safe'&&!state.paused);
    root.toggleAttribute('data-pcp-quiet',limited()&&!state.paused);
    const active=limited();
    root.toggleAttribute('data-pcp-lite',active&&!state.paused);
    syncAnimations(active&&!state.paused);
    if(active&&!state.paused)sweep();
    if(active&&mode==='auto'&&!mobile&&until>Date.now())timeout=window.setTimeout(apply,Math.max(100,until-Date.now()+50));
    syncWatch();
  }
  function record(ms){
    if(dead()||document.hidden||state.paused||state.pureAFK||ms<100)return;
    const now=Date.now(),screen=document.querySelector('[id^="screen-"].active')?.id||'';
    history.push({at:now,ms:Math.round(ms),screen});if(history.length>24)history.shift();
    if(mode==='auto'&&!mobile&&(ms>=350||history.filter(x=>x.at>=now-10000).length>=3)){
      until=now+90000;apply();
    }
  }
  try{
    if(window.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
      po=new window.PerformanceObserver(batch=>{
        if(dead()){po.disconnect();return}
        for(const e of batch.getEntries())record(e.duration);
      });po.observe({entryTypes:['longtask']});
    }
  }catch{po=null}
  document.addEventListener('animationstart',e=>{
    if(dead()||state.paused||!root.hasAttribute('data-pcp-lite'))return;
    try{
      for(const anim of e.target.getAnimations?.()||[]){
        if(anim.playState==='running'&&anim.effect?.getTiming?.().iterations===Infinity){
          anim.pause();pausedAnims.add(anim);
        }
      }
    }catch(_){}
  },true);
  document.addEventListener('click',()=>{if(!dead()&&!state.paused&&root.hasAttribute('data-pcp-lite'))sweep()},true);
  const reset=()=>{prev=0;apply()};
  onVis(reset,{pre:true});
  window.addEventListener('pcp-pause',reset);
  apply();
  return {
    limited,
    sweep,
    noPrecompute:()=>mode==='safe',
    tick(){
      if(po)return;
      const now=performance.now();
      if(prev&&now-prev<6000)record(now-prev-1000);
      prev=now;
    },
    change(value){
      if(!['auto','lite','full','safe'].includes(value))return;
      mode=value;until=0;apply();window.dispatchEvent(new Event('pcp-mode8'));
      try{localStorage.setItem('pcp-render74',mode)}catch{}
    },
    info(){
      const rows=history.filter(x=>Date.now()-x.at<60000);
      const slow=rows.reduce((a,b)=>b.ms>a.ms?b:a,{ms:0,screen:''});
      return {mode,limited:limited(),lite:root.hasAttribute('data-pcp-lite'),count:rows.length,peak:slow.ms,screen:slow.screen,
        timing:po?'长任务':'定时延迟',online:navigator.onLine!==false,paused:state.paused,waiting:state.waiting,synced:state.synced};
    }
  };
};
})();
