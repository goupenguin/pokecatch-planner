// The content script owns the game lifecycle. This module owns only rendering,
// slow-frame diagnostics and animations it paused itself.
(()=>{'use strict';
// Restrict HUD visibility to the few elements that can cover it. A :has()
// on html lets a native wallet text replacement invalidate the whole game.
// Visibility must still follow dialogs while the planner is paused.
globalThis.PCP.hudVisibility540=function({line,dead,onVis}){
  const root=document.documentElement;
  const ids=['modal-root','evt-pick','tabs','screen-raid','screen-tower','screen-underground','screen-pension','screen-adventure','badge-stats','screen-casino'];
  let bound=[],active=[],csScene=null;
  const flag=(el,key,on)=>{if(el&&el.hasAttribute(key)!==!!on)el.toggleAttribute(key,!!on)};
  const parents=new window.MutationObserver(bind),classes=new window.MutationObserver(sync);
  const syncMk=()=>{if(csScene)flag(csScene,'data-pcp-mk557',csScene.querySelector(':scope>.mk-spot'))};
  const csObs=new window.MutationObserver(syncMk);
  const inside=new window.MutationObserver(records=>{
    // Counters replace text nodes on each save. Decorative cave pool canvases
    // are detached directly without re-scanning all ten HUD containers.
    let poolAdded=false;
    for(const r of records){
      if(r.type==='attributes'){paint();return}
      for(const node of r.addedNodes)if(node.nodeType===1){
        if(node.tagName==='CANVAS'&&node.classList.contains('ug-pool')){poolAdded=true;continue}
        paint();return;
      }
      for(const node of r.removedNodes)if(node.nodeType===1){
        if(node.tagName==='CANVAS'&&node.classList.contains('ug-pool'))continue;
        paint();return;
      }
    }
    if(poolAdded)quietCaves(active[2]);
  });
  const rail=new window.MutationObserver(size);
  // In the native underground page the scene (not the canvas) is observed.
  // CSS hiding the canvas leaves the water/particle renderer running at the
  // display refresh rate. Only the decorative pool is disposable. The game
  // retires detached pools and supplies a new layer on its next screen tick.
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  function quietCaves(ug){
    if(!ug||!root.hasAttribute('data-pcp-lite')||root.classList.contains('no-weather')||reduced?.matches)return;
    for(const canvas of ug.querySelectorAll('#ug-root .ug-bay[data-bay]>.ug-scene[data-ug-follow]>.ug-water+canvas.ug-pool')){
      if(!canvas.id&&canvas.classList.length===1&&!canvas.hasAttribute('tabindex')&&!canvas.childNodes.length)canvas.remove();
    }
  }
  function done(){
    if(!dead())return false;
    for(const o of [parents,classes,inside,rail,csObs])o.disconnect();
    return true;
  }
  function size(){
    if(done())return;
    flag(root,'data-pcp-rail540',line.matches('[data-event416].mini')&&line.parentElement===root);
  }
  function paint(){
    if(done())return;
    const [modal,picker,tabs]=bound,[raid,tower,ug,pension]=active;
    const adv=bound[7],bstats=bound[8],casino=bound[9],app=bound[11];
    flag(app,'data-pcp-adv557',adv?.classList.contains('active'));
    if(document.body){
      const bs=!bstats||bstats.hidden?'':bstats.classList.contains('folded')?'fold':'open';
      if(bs){if(document.body.getAttribute('data-pcp-bs557')!==bs)document.body.setAttribute('data-pcp-bs557',bs)}
      else if(document.body.hasAttribute('data-pcp-bs557'))document.body.removeAttribute('data-pcp-bs557');
    }
    const nextScene=casino?.classList.contains('active')?casino.querySelector('.cs-scene'):null;
    if(nextScene!==csScene){
      csObs.disconnect();csScene=nextScene;
      if(csScene)csObs.observe(csScene,{childList:true});
    }
    syncMk();
    quietCaves(ug);
    const picking=picker?.classList.contains('open');
    flag(root,'data-pcp-pick540',picking);
    flag(line,'data-nav540',tabs?.classList.contains('side-nav')&&tabs.querySelector('[data-pcp=nav408] [aria-expanded=true]'));
    flag(line,'data-pichu540',pension?.querySelector('#pcp-pichu'));
    flag(line,'data-hide540',picking||modal?.classList.contains('open')||
      raid?.querySelector('#raid-root>.rh-pn:is([data-pn=candy],[data-pn=bloc]),#raid-root [data-pcp=prep304][open]'));
    flag(line,'data-fold540',tower?.querySelector(':is([data-pcp=tower-advice] details,[data-pcp=training-fold])[open]')||
      ug?.querySelector('[data-pcp-ug-toggle][aria-expanded=true]'));
    flag(line,'data-batch540',ug?.querySelector('[data-batch8]'));
  }
  function sync(){
    if(done())return;
    const pages=bound.slice(3,7).map(el=>el?.classList.contains('active')?el:null);
    if(pages.some((el,i)=>active[i]!==el)){
      inside.disconnect();active=pages;
      const watch=(el,attributeFilter)=>{
        if(el)inside.observe(el,{attributes:true,attributeFilter,childList:true,subtree:true});
      };
      watch(bound[2],['aria-expanded']);
      watch(pages[0],['open','data-pn','class','data-pcp']);
      watch(pages[1],['open','data-pcp']);
      watch(pages[2],['aria-expanded','data-batch8','data-pcp-ug-toggle']);
      watch(pages[3],['id']);
    }
    paint();
  }
  function bind(){
    if(done())return;
    const refs=ids.map(id=>document.getElementById(id));
    refs.push(document.body,document.getElementById('app'),document.querySelector('#app>main'));
    if(refs.every((el,i)=>bound[i]===el))return;
    bound=refs;active=[];
    parents.disconnect();classes.disconnect();
    classes.observe(root,{attributes:true,attributeFilter:['data-pcp-lite']});
    const containers=new Set([root]);
    for(let i=0;i<refs.length;i++){
      const el=refs[i];
      if(!el)continue;
      if(i<ids.length)classes.observe(el,{attributes:true,attributeFilter:ids[i]==='badge-stats'?['class','hidden']:['class']});
      else containers.add(el);
      for(let p=el.parentElement;p&&!containers.has(p);p=p.parentElement)containers.add(p);
    }
    for(const el of containers)parents.observe(el,{childList:true});
    sync();
  }
  rail.observe(line,{attributes:true,attributeFilter:['class','data-event416']});
  bind();size();
  onVis(()=>{if(!done()&&!document.hidden){bind();sync();size()}},{onDead:true});
};
// In the mobile game sheet, #raid-root hides every non-panel child if a
// panel exists. A non-panel is a sibling of such a panel iff the panel
// comes before or after it. Both clauses keep the original specificity.
// This avoids Blink treating *any* :has() change as a subtree invalidation.
function raidPanel543(){
  const left='#raid-root > .rh-pn ~ :not(.rh-pn)',right='#raid-root > :not(.rh-pn):has(~ .rh-pn)';
  const pairs=[
    ['#raid-root:has(> .rh-pn) > :not(.rh-pn), #raid-root > .rh-pn > .pg-scrim',
      left+', '+right+', #raid-root > .rh-pn > .pg-scrim',r=>r.style.length===1&&r.style.display==='none'],
    ['#app:has(#screen-adventure.active) > .topbar',
      '#app[data-pcp-adv557] > .topbar',r=>r.style.length===1&&r.style.marginBottom==='0px'],
    ['#app:has(#screen-adventure.active) > .side',
      '#app[data-pcp-adv557] > .side',r=>r.style.length>=1&&r.style.length<=2],
    ['#app:has(#screen-adventure.active) > main',
      '#app[data-pcp-adv557] > main',r=>r.style.length===1&&r.style.paddingTop==='0px'],
    ['body:has(#badge-stats:not(.folded):not([hidden]))',
      'body[data-pcp-bs557="open"]',r=>r.style.length===1&&!!r.style.paddingLeft],
    ['body:has(#badge-stats.folded:not([hidden]))',
      'body[data-pcp-bs557="fold"]',r=>r.style.length===1&&r.style.paddingLeft==='38px'],
    ['.cs-scene:has(.mk-spot) .cs-stage',
      '.cs-scene[data-pcp-mk557] .cs-stage',r=>r.style.length===1&&r.style.marginTop==='70px'],
    ['.side-chap.adv-trigger:has(+ #tabs > [data-screen="adventure"].active)',
      '#app[data-pcp-adv557] .side-chap.adv-trigger',r=>r.style.length>=2],
    ['.side-chap.adv-trigger:has(+ #tabs > [data-screen="adventure"].active):hover',
      '#app[data-pcp-adv557] .side-chap.adv-trigger:hover',r=>r.style.length===1]
  ];
  const byBefore=new Map(pairs.map(p=>[p[0],p]));
  const memo=new WeakMap(),changed=new Map();
  function find(sheet){
    const rules=sheet.cssRules;
    if(!rules?.length)return;
    const out=[];
    const scan=list=>{
      for(let i=0;i<list.length;i++){
        const rule=list[i];
        if(rule.type===1){
          const spec=byBefore.get(rule.selectorText);
          if(spec&&spec[2](rule))out.push([rule,spec]);
        }else if(rule.type===4&&rule.cssRules?.length){
          scan(rule.cssRules);
        }
      }
    };
    scan(rules);
    return out;
  }
  return active=>{
    if(!active){
      for(const [r,[before,after]] of changed)try{
        if(r.selectorText===after)r.selectorText=before;
      }catch(_){}
      changed.clear();
      return;
    }
    if(!globalThis.CSS?.supports?.('selector('+right+')')||!document.styleSheets)return;
    for(const sheet of document.styleSheets){
      try{
        let list=memo.get(sheet);
        if(list===undefined){
          if(sheet.href&&new URL(sheet.href).origin!==location.origin)continue;
          list=find(sheet);
          if(list!==undefined)memo.set(sheet,list);
        }
        if(!list?.length)continue;
        for(const [r,[before,after,ok]] of list){
          if(!r||!ok(r)||r.selectorText!==before)continue;
          r.selectorText=after;
          if(r.selectorText===after)changed.set(r,[before,after]);
          else if(r.selectorText!==before)r.selectorText=before;
        }
      }catch(_){/* A protected stylesheet stays untouched. */}
    }
  };
}
globalThis.PCP.renderMode519=function({dead,onVis,syncWatch,state}){
  const panelStyle=raidPanel543();
  let mode='auto',until=0,timeout=0,po=null,prev=0,sweepTimer=0;
  const history=[],root=document.documentElement,pausedAnims=new WeakSet();
  const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||navigator.maxTouchPoints>1;
  const limited=()=>mode==='lite'||mode==='safe'||mode==='auto'&&(mobile||until>Date.now());
  try{const saved=localStorage.getItem('pcp-render74');if(['lite','full','safe'].includes(saved))mode=saved}catch{}
  const style=document.createElement('style');
  style.id='pcp-render74';document.getElementById(style.id)?.remove();
  style.textContent=`
    html[data-pcp-lite] .screen{contain:style}
    html[data-pcp-lite] .screen:not(.active),
    html[data-pcp-lite] #screen-casino:not([data-tab=shop]) .cs-shop,
    html[data-pcp-lite] #screen-casino:not([data-tab=pachi]) .cs-pachi,
    html[data-pcp-lite] #screen-casino:not([data-tab=push]) .cs-push,
    html[data-pcp-lite] #screen-casino:not([data-tab=slots]) .cs-slots,
    html[data-pcp-lite] #ug-root .ug:not([data-tab=geo]) .ug-pg-geo,
    html[data-pcp-lite] #ug-root .ug:not([data-tab=shop]) .ug-pg-shop,
    html[data-pcp-lite] #ug-root .ug:not([data-tab=exp]) .ug-pg-exp{content-visibility:hidden}
    html[data-pcp-lite] body::before,
    html[data-pcp-lite] .screen:not(.active){animation:none!important;transition:none!important}
    html[data-pcp-lite] :is(.season-fx,canvas.weather-fx,canvas.shiny-glint,canvas.cs-rays,canvas.cs-fx,canvas.cs-bulbs,.ev-fx,.ot-bn-fx,.ng-fx){display:none!important;visibility:hidden!important}
    html[data-pcp-lite] .cs-mrow .cs-wallet{contain:layout style paint}
    html[data-pcp-lite] :is(.cs-lcd.pop b,.cs-wallet.pop b,.cs-pgauge.pop b){animation:none!important}
    html[data-pcp-lite] .ug-scene,html[data-pcp-lite] #screen-casino .cs-machine{contain:layout style}
    html[data-pcp-lite] #team-rail .sprbox img{animation:none!important}
    html[data-pcp-lite] .cs-wallet b{font-variant-numeric:tabular-nums}
    html[data-pcp-lite] :is(.modal-root,.evt-pick-back,.arena-hud,.arena .adv-controls,.sb-pill,.fx-skip,#screen-adventure .newsbar,.weather-strike,.weather-fx,[data-pcp=minbar]){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
    html[data-pcp-lite] :is(#screen-trade,#screen-team,#screen-pension,#evt-pick,#screen-raid,#screen-adventure,#screen-casino,#screen-underground,#screen-map,#screen-dex,#screen-market,#screen-friends,#screen-tower,#modal-root) :is(.sprbox img,.tglow,.shiny-ico,.shiny-glint,.pc-cell img,.art,.sprite,.tuft,.cb-aura,.ev-card,.ev-mon img,.ev-pin,.ev-pin-mon img,.pen-walker img,.pen-walker .shadow,.pen-egg .egg-ic>img,.wrap>img,.tl-node.spot,.lk-sky,.oc-trophy,.oc-tr-mon img,.oc-pn img,.wb-arc,.wb-arc .glo,.wb-mon img,.wb-tr img,.wb-big,.wb-mini img,.bb-boss,.ug-lava,.ug-scene .wrap,.ug-fire i,.ug-flame,.ug-vgeo img,.gd-mons img,.cs-logo span,.cs-lamp,.tb-online .dot,.statbars .bar>i.rk,.new,.pc-evo){
      animation:none!important;transition:none!important;filter:none!important;box-shadow:none!important}
    html[data-pcp-lite] :is(.st-sleep .wrap,.st-confusion .wrap,.ev-fx,.ev-card,.statbars .bar>i.rk,.cs-cell.win,.ng-gift,.tw-node.current,.tw-boss.current,.ug-water,.ug-vgeo-art,.mkt-pill.m3):is(::before,::after){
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
    panelStyle(active&&!state.paused);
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
  if(document.readyState!=='complete')window.addEventListener('load',()=>{
    if(!dead())panelStyle(limited()&&!state.paused);
  },{once:true});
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
