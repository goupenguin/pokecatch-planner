// The content script owns the game lifecycle. This module owns only rendering,
// slow-frame diagnostics and animations it paused itself.
(()=>{'use strict';
// VX590: route a swallowed error into diag569's zero-PII telemetry (best-effort).
function swallowRender(tag,err){try{globalThis.PCPD?.swallow?.(tag,err)}catch{return}}
// VX581: Single shared PerformanceObserver('longtask') hub so diag569 / hud-health / render-mode never stack 3 observers.
const longTaskSubs581=new Set();
let longTaskActive581=false;
if(globalThis.PCP){
  globalThis.PCP.onLongTask581=fn=>{
    if(typeof fn!=='function')return ()=>{};
    longTaskSubs581.add(fn);
    return ()=>longTaskSubs581.delete(fn);
  };
  globalThis.PCP.hasLongTaskObs581=()=>longTaskActive581;
}
// Restrict HUD visibility to the few elements that can cover it. A :has()
// on html lets a native wallet text replacement invalidate the whole game.
// Visibility must still follow dialogs while the planner is paused.
globalThis.PCP.hudVisibility540=function({line,dead,onVis}){
  const root=document.documentElement;
  const ids=['modal-root','evt-pick','tabs','screen-raid','screen-tower','screen-underground','screen-pension','screen-adventure','badge-stats','screen-casino'];
  let bound=[],active=[],csScene=null,advSide=null;
  const flag=(el,key,on)=>{if(el&&el.hasAttribute(key)!==!!on)el.toggleAttribute(key,!!on)};
  const parents=new window.MutationObserver(bind),classes=new window.MutationObserver(sync);
  const syncMk=()=>{if(csScene)flag(csScene,'data-pcp-mk557',csScene.querySelector(':scope>.mk-spot'))};
  const syncAdvSide=()=>{
    if(!advSide)return;
    let hasOther=false;
    for(const ch of advSide.children){
      if(ch.id==='chapter-btn')continue;
      if(ch.childNodes.length>0||(ch.textContent&&ch.textContent.trim())){hasOther=true;break}
    }
    flag(advSide,'data-pcp-advside-empty579',!hasOther);
  };
  const csObs=new window.MutationObserver(syncMk);
  const advSideObs=new window.MutationObserver(syncAdvSide);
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
    if(!ug||!root.hasAttribute('data-pcp-lite')||(root.classList.contains('no-weather')&&!root.hasAttribute('data-pcp-nw579'))||reduced?.matches)return;
    for(const canvas of ug.querySelectorAll('#ug-root .ug-bay[data-bay]>.ug-scene[data-ug-follow]>.ug-water+canvas.ug-pool')){
      if(!canvas.id&&canvas.classList.length===1&&!canvas.hasAttribute('tabindex')&&!canvas.childNodes.length)canvas.remove();
    }
  }
  function done(){
    if(!dead())return false;
    for(const o of [parents,classes,inside,rail,csObs,advSideObs])o.disconnect();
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
    const nextAdvSide=adv?.querySelector(':scope>.adv-side')||null;
    if(nextAdvSide!==advSide){
      advSideObs.disconnect();advSide=nextAdvSide;
      if(advSide)advSideObs.observe(advSide,{childList:true});
    }
    syncAdvSide();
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
      '#app[data-pcp-adv557] .side-chap.adv-trigger:hover',r=>r.style.length===1],
    ['#screen-adventure > .adv-side:not(:has(> :not(#chapter-btn, :empty)))',
      '#screen-adventure > .adv-side[data-pcp-advside-empty579]',r=>r.style.length===1&&r.style.display==='none']
  ];
  const normSel=s=>String(s||'').replace(/\s*([>+~,])\s*/g,' $1 ').replace(/\s+/g,' ').trim();
  const byBefore=new Map(pairs.map(p=>[normSel(p[0]),p]));
  const memo=new WeakMap(),changed=new Map();
  function find(sheet){
    const rules=sheet.cssRules;
    if(!rules?.length)return;
    const out=[];
    const scan=list=>{
      for(let i=0;i<list.length;i++){
        const rule=list[i];
        if(rule.type===1){
          const spec=byBefore.get(normSel(rule.selectorText));
          if(spec&&spec[2](rule))out.push([rule,spec]);
        }else if(rule.type===4&&rule.cssRules?.length){
          scan(rule.cssRules);
        }
      }
    };
    scan(rules);
    return out;
  }
  const applyPanel=active=>{
    if(!active){
      for(const [r,[before,after]] of changed)try{
        if(r.selectorText===after)r.selectorText=before;
      }catch(_){swallowRender('render.style.restore',_)}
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
          if(!r||!ok(r)||normSel(r.selectorText)!==normSel(before))continue;
          const orig=r.selectorText;
          r.selectorText=after;
          if(r.selectorText===after)changed.set(r,[orig,after]);
          else if(r.selectorText!==orig)r.selectorText=orig;
        }
      }catch(_){swallowRender('render.style.protected',_)/* A protected stylesheet stays untouched. */}
    }
  };
  applyPanel.count=()=>changed.size;
  return applyPanel;
}
// Default acceleration is confined to this page. Only an explicit request
// can change game decorations. Restore only values we still own.
const NATIVE_PERF_KEY579='pokecatch-perf',NATIVE_PERF_BAK579='pcp-perf-backup579';
const DECOR_KEYS579=['weather','glint','bg','glass','banner'];
function syncNativePerf579(enable){
  const unchanged={synced:false,changed:false};
  try{
    if(typeof localStorage==='undefined')return unchanged;
    const read=s=>{const obj=JSON.parse(s);if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('invalid display settings');return obj};
    const backup=localStorage.getItem(NATIVE_PERF_BAK579);
    const saved=backup&&backup!=='__ABSENT__'?read(backup):null;
    const opted=saved?.pcpDecor===2&&typeof saved.applied==='string'&&(saved.before===null||typeof saved.before==='string');
    if(enable==='load'&&opted)return {synced:true,changed:false};
    if(enable!==true&&backup===null)return unchanged;
    if(enable===true&&backup!==null)return {synced:opted,changed:false};
    const raw=localStorage.getItem(NATIVE_PERF_KEY579);
    const before=enable===true?raw:opted?saved.before:backup==='__ABSENT__'?null:backup;
    const original=before===null?{atk:true,capture:true,evo:true,intro:true,reward:true,
      weather:true,glint:true,alive:true,banner:true,bg:false,glass:false,sleep:0}:read(before);
    const applied={...original};
    for(const k of DECOR_KEYS579)applied[k]=false;
    const encoded=JSON.stringify(applied);
    if(enable===true){
      if(DECOR_KEYS579.every(k=>original[k]===false))return {...unchanged,alreadyOff:true};
      localStorage.setItem(NATIVE_PERF_BAK579,JSON.stringify({pcpDecor:2,before,applied:encoded}));
      try{localStorage.setItem(NATIVE_PERF_KEY579,encoded)}
      catch(e){localStorage.removeItem(NATIVE_PERF_BAK579);throw e}
      return {synced:true,changed:true};
    }
    if(opted&&encoded!==saved.applied)return unchanged;
    let next=raw;
    if(raw===encoded)next=before;
    else if(raw!==null){
      const current=read(raw);
      let changed=false;
      for(const k of DECOR_KEYS579){
        if(current[k]!==false||original[k]===false)continue;
        if(before===null||!(k in original))delete current[k];else current[k]=original[k];
        changed=true;
      }
      if(changed)next=JSON.stringify(current);
    }
    if(next!==raw){
      if(next===null)localStorage.removeItem(NATIVE_PERF_KEY579);
      else localStorage.setItem(NATIVE_PERF_KEY579,next);
    }
    localStorage.removeItem(NATIVE_PERF_BAK579);
    return {synced:false,changed:next!==raw,restored:true};
  }catch(e){swallowRender('render.decor',e);return {...unchanged,error:true}}
}
globalThis.PCP.syncNativePerf579=syncNativePerf579;
globalThis.PCP.renderMode519=function({dead,onVis,syncWatch,state}){
  const panelStyle=raidPanel543();
  let feeding646=null,applyDeferred679=false;
  let mode='auto',boost=true,until=0,timeout=0,po=null,prev=0,sweepTimer=0,imgTimer=0,imgAt=-Infinity,lazyCount=0;
  const initial=syncNativePerf579('load');
  let nativePerfSynced=initial.synced,nativePerfRestartHint=false,nativePerfNote=initial.changed?'旧版调整过的装饰已恢复。刷新游戏后生效。':'';
  let disposed=false,feedTimer=0;
  const ownerDead=dead;dead=()=>disposed||ownerDead();
  const listeners=[];
  function bind(target,event,fn,options){
    target.addEventListener(event,fn,options);
    listeners.push(()=>target.removeEventListener?.(event,fn,options));
  }
  function changeNative(on){
    if(disposed||on&&(dead()||state.paused||!boost||mode==='full'))return;
    const result=syncNativePerf579(on);
    if(!result.error)nativePerfSynced=result.synced;
    nativePerfRestartHint=on&&result.synced&&result.changed;
    nativePerfNote=result.error?'游戏画面设置读写失败，未完成调整。':result.alreadyOff?'游戏已关闭这些装饰。':
      result.restored&&result.changed?'装饰设置已恢复，刷新游戏后生效。':'';
  }
  const history=[],root=document.documentElement,pausedAnims=new WeakSet(),seenImgs=new WeakSet();
  const addedRootCls=new Set(),addedBodyCls=new Set();
  const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||navigator.maxTouchPoints>1;
  const limited=()=>mode==='lite'||mode==='safe'||mode==='auto'&&(mobile||until>Date.now()||!!state.deepIdle);
  try{const saved=localStorage.getItem('pcp-render74');if(['lite','full','safe'].includes(saved))mode=saved}catch(err){swallowRender('render.mode.read',err)}
  try{const sb=localStorage.getItem('pcp-game-boost579');if(sb==='0')boost=false;else if(sb==='1')boost=true}catch(err){swallowRender('render.boost.read',err)}
  const style=document.createElement('style');
  style.id='pcp-render74';document.getElementById(style.id)?.remove();
  style.textContent=`
    html[data-pcp-boost579] #battle-log,
    html[data-pcp-boost579] #death-counter{contain:layout style paint}
    html[data-pcp-boost579] :is(#screen-adventure .arena-hud,#screen-adventure .adv-controls,#screen-adventure .newsbar,#team-rail,.statbars){contain:layout style}
    html[data-pcp-boost579] [data-pcp=minbar]{contain:layout style}
    /* Current VGrid measures one card to place every four-row block.
       Only legacy flat grids can safely skip individual cards. */
    html[data-pcp-boost579] #dex-regions .dex-grid>.dex-cell{content-visibility:auto;contain-intrinsic-block-size:auto 84px;contain:layout style paint}
    html[data-pcp-boost579] .bag-grid .bag-cell{content-visibility:auto;contain-intrinsic-block-size:auto 48px;contain:layout style paint}
    html[data-pcp-boost579] .map-body .mp-row{content-visibility:auto;contain-intrinsic-block-size:auto 64px;contain:layout style}
    html[data-pcp-boost579] :is(.ev-card,.ev-lb-row){content-visibility:auto;contain-intrinsic-block-size:auto 72px;contain:layout style}
    html[data-pcp-boost579] .fr-list .fr-row{content-visibility:auto;contain-intrinsic-block-size:auto 60px;contain:layout style}
    html[data-pcp-boost579] :is(.ot-link-row,.ot-dr-list>*){content-visibility:auto;contain-intrinsic-block-size:auto 56px;contain:layout style}
    html[data-pcp-boost579] #shop-grid :is(.shop-item,.sh-card){content-visibility:auto;contain-intrinsic-block-size:auto 76px;contain:layout style}
    html[data-pcp-boost579] body:not(.mon-sorting) :is(#pc-grid,#evt-pc,#pen-grid) .pc-cell:not(.dragging):not(.lifted){content-visibility:auto;contain-intrinsic-block-size:auto 96px}
    /* VGrid positions four rows per block with its own spacer. Skip whole
       buffer blocks during a relayout. Never substitute an intrinsic height
       for scored rows when the native search animation ends, or clip a tip. */
    @supports (overflow-clip-margin:36px) and (contain-intrinsic-block-size:auto 384px){
      html[data-pcp-boost579] body:not(.mon-sorting) #screen-team[data-pcp-grid697] #pc-grid:not(.vg-flat)>.vg-block:not(:has(>[data-pcp-native-score],.tip-host:is(:hover,:focus-within,.open))){
        content-visibility:auto;contain-intrinsic-block-size:auto 384px;overflow-clip-margin:36px}
    }
    html[data-pcp-boost579].no-bg body::before{animation:none!important;will-change:auto!important}
    html[data-pcp-boost579].no-glass :is(.modal-root,.evt-pick-back,.arena-hud,.arena .adv-controls,.sb-pill,.fx-skip,#screen-adventure .newsbar,.weather-strike,.weather-fx,[data-pcp=minbar]){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
    html[data-pcp-boost579].no-weather :is(.season-fx,.season-fx i,canvas.weather-fx){display:none!important;visibility:hidden!important;animation:none!important}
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
    html[data-pcp-lite] .screen:not(.active),
    html[data-pcp-lite] .mp-row.gym-bg .row-scene,
    html[data-pcp-lite] .vg-block{animation:none!important;transition:none!important;will-change:auto!important}
    html[data-pcp-lite] :is(.season-fx,.season-fx i,canvas.weather-fx,canvas.shiny-glint,canvas.cs-rays,canvas.cs-fx,canvas.cs-bulbs,.ev-fx,.ot-bn-fx,.ng-fx){display:none!important;visibility:hidden!important;animation:none!important}
    html[data-pcp-lite] .cs-mrow .cs-wallet{contain:layout style paint}
    html[data-pcp-lite] :is(.cs-lcd.pop b,.cs-wallet.pop b,.cs-pgauge.pop b){animation:none!important}
    html[data-pcp-lite] .ug-scene,html[data-pcp-lite] #screen-casino .cs-machine{contain:layout style}
    html[data-pcp-lite] #team-rail .sprbox img{animation:none!important}
    html[data-pcp-lite] .cs-wallet b{font-variant-numeric:tabular-nums}
    html[data-pcp-lite] :is(.modal-root,.evt-pick-back,.arena-hud,.arena .adv-controls,.sb-pill,.fx-skip,#screen-adventure .newsbar,.weather-strike,.weather-fx,[data-pcp=minbar]){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
    html[data-pcp-lite] :is(#screen-trade,#screen-team,#screen-pension,#evt-pick,#screen-raid,#screen-adventure,#screen-casino,#screen-underground,#screen-map,#screen-dex,#screen-pokedex,#screen-market,#screen-friends,#screen-tower,#screen-shop,#modal-root) :is(.sprbox img,.tglow,.shiny-ico,.shiny-glint,.pc-cell img,.dex-cell img,.bag-cell img,.fr-row img,.art,.sprite,.tuft,.cb-aura,.ev-card,.ev-mon img,.ev-pin,.ev-pin-mon img,.pen-walker img,.pen-walker .shadow,.pen-egg .egg-ic>img,.wrap>img,.tl-node.spot,.lk-sky,.oc-trophy,.oc-tr-mon img,.oc-pn img,.wb-arc,.wb-arc .glo,.wb-mon img,.wb-tr img,.wb-big,.wb-mini img,.bb-boss,.ug-lava,.ug-scene .wrap,.ug-fire i,.ug-flame,.ug-vgeo img,.gd-mons img,.cs-logo span,.cs-lamp,.tb-online .dot,.statbars .bar>i.rk,.new,.pc-evo,.mp-ev,.ch-av .pbadge,.badge-big img,.badge-big .pbadge,.rpips,.lz-st-mini img,.lgp-mem img,.adv-trigger .ac-beast img,.tabs button.active img){
      animation:none!important;transition:none!important;filter:none!important;box-shadow:none!important}
    html[data-pcp-lite] :is(.st-sleep .wrap,.st-confusion .wrap,.ev-fx,.ev-card,.statbars .bar>i.rk,.cs-cell.win,.ng-gift,.tw-node.current,.tw-boss.current,.ug-water,.ug-vgeo-art,.mkt-pill.m3):is(::before,::after){
      animation:none!important}
    html[data-pcp-lite] body:not(.mon-sorting) :is(#pc-grid,#evt-pc) .pc-cell:not(.dragging):not(.lifted){content-visibility:auto;contain-intrinsic-block-size:auto 96px}
    html[data-pcp-lite] [data-pcp=minbar]{backdrop-filter:none!important;box-shadow:none!important}
    html[data-pcp-quiet] [data-pcp=minbar]{backdrop-filter:none!important}
    html[data-pcp-quiet] [data-pcp=minbar] .pcp-priority::before{animation:none!important}
    html[data-pcp-quiet] body:not(.mon-sorting) :is(#pc-grid,#evt-pc) .pc-cell:not(.dragging):not(.lifted){content-visibility:auto;contain-intrinsic-block-size:auto 96px}
    html[data-pcp-lite] [data-pcp=clock]::before{content:"⚡ ";color:#72edca}
  `;
  (document.head||root).append(style);
  // Apply/restore native game visual降载 classes without overriding player-set classes.
  function syncNativeClasses(active){
    const rCls=['no-bg','no-glass','no-weather'],bCls=['still-banners'];
    if(active){
      for(const c of rCls){
        if(!root.classList.contains(c)){root.classList.add(c);addedRootCls.add(c)}
      }
      if(addedRootCls.has('no-weather'))root.setAttribute('data-pcp-nw579','1');
      if(document.body){
        for(const c of bCls){
          if(!document.body.classList.contains(c)){document.body.classList.add(c);addedBodyCls.add(c)}
        }
      }
    }else{
      for(const c of addedRootCls)root.classList.remove(c);
      addedRootCls.clear();
      root.removeAttribute('data-pcp-nw579');
      if(document.body){
        for(const c of addedBodyCls)document.body.classList.remove(c);
      }
      addedBodyCls.clear();
    }
  }
  // Event-driven async image decoding & lazy loading for large non-battle grids.
  const IMG_LIST_SEL='#dex-regions img,#pc-grid img,#evt-pc img,#pen-grid img,#shop-grid img,#screen-map img,#screen-friends img,#screen-trade img,#screen-market img,#bag-panel img';
  function enhanceImages(force=false){
    if(dead()||state.paused||!boost)return 0;
    const now=performance.now();
    if(!force&&now-imgAt<2000)return 0;
    imgAt=now;
    let updated=0;
    try{
      const imgs=document.querySelectorAll(IMG_LIST_SEL);
      const limit=Math.min(imgs.length,450);
      for(let i=0;i<limit;i++){
        const img=imgs[i];
        if(seenImgs.has(img))continue;
        seenImgs.add(img);
        if(!img.getAttribute('decoding')){img.decoding='async';updated++}
        if(!img.getAttribute('loading')&&!img.complete){img.loading='lazy'}
      }
      lazyCount+=updated;
    }catch(_){swallowRender('render.images',_)}
    return updated;
  }
  function scheduleImages(){
    if(feeding646||imgTimer||dead()||state.paused||!boost||document.hidden)return;
    imgTimer=window.setTimeout(()=>{imgTimer=0;enhanceImages(false)},120);
  }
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
    }catch(_){swallowRender('render.animations',_)}
  }
  function sweep(fromSave=false){
    if(feeding646)return;
    if(fromSave&&(sweepTimer||document.hidden||performance.now()-checkedAt<15000))return;
    if(dead()||!root.hasAttribute('data-pcp-lite')||state.paused)return;
    window.clearTimeout(sweepTimer);
    sweepTimer=window.setTimeout(()=>{sweepTimer=0;if(!dead()&&root.hasAttribute('data-pcp-lite')&&!state.paused)syncAnimations(true)},40);
  }
  function apply(){
    window.clearTimeout(timeout);
    if(dead())return;
    if(feeding646&&!feeding646.aborted){applyDeferred679=true;return}
    applyDeferred679=false;
    const boostActive=boost&&!state.paused;
    root.toggleAttribute('data-pcp-boost579',boostActive);
    root.toggleAttribute('data-pcp-safe',mode==='safe'&&!state.paused);
    root.toggleAttribute('data-pcp-quiet',limited()&&!state.paused);
    const active=limited();
    const liteOn=active&&!state.paused;
    root.toggleAttribute('data-pcp-lite',liteOn);
    panelStyle((liteOn||boostActive));
    syncNativeClasses(boostActive&&mode!=='full');
    if(nativePerfSynced&&(!boostActive||mode==='full'))changeNative(false);
    syncAnimations(liteOn);
    if(liteOn)sweep();
    if(boostActive)scheduleImages();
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
        if(dead()){po.disconnect();longTaskActive581=false;return}
        for(const e of batch.getEntries()){
          record(e.duration);
          if(longTaskSubs581.size)for(const fn of longTaskSubs581)try{fn(e.duration,e)}catch(_){swallowRender('render.longtask.sub',_)}
        }
      });po.observe({entryTypes:['longtask']});longTaskActive581=true;
    }
  }catch{po=null;longTaskActive581=false}
  bind(document,'animationstart',e=>{
    if(feeding646||dead()||state.paused||!root.hasAttribute('data-pcp-lite'))return;
    try{
      for(const anim of e.target.getAnimations?.()||[]){
        if(anim.playState==='running'&&anim.effect?.getTiming?.().iterations===Infinity){
          anim.pause();pausedAnims.add(anim);
        }
      }
    }catch(_){swallowRender('render.animstart',_)}
  },true);
  function afterInteraction646(){
    if(feeding646||dead()||state.paused)return;
    if(root.hasAttribute('data-pcp-lite'))sweep();
    if(boost)scheduleImages();
  }
  // Every native candy click used to reset the animation timer. Recheck
  // the finished card once, including on cancellation or a missing receipt.
  function beginFeed646(signal){
    if(!signal||signal.aborted||feeding646===signal)return;
    feeding646=signal;
    window.clearTimeout(sweepTimer);sweepTimer=0;
    window.clearTimeout(imgTimer);imgTimer=0;
    signal.addEventListener('abort',()=>{
      if(feeding646!==signal)return;
      feeding646=null;
      if(applyDeferred679){
        applyDeferred679=false;
        feedTimer=window.setTimeout(()=>{feedTimer=0;if(!dead()&&!feeding646)apply()},0);
      }else afterInteraction646();
    },{once:true});
  }
  bind(document,'click',afterInteraction646,true);
  const reset=()=>{prev=0;feeding646=null;applyDeferred679=false;apply()};
  onVis(reset,{pre:true});
  if(document.readyState!=='complete')bind(window,'load',()=>{
    if(!dead()){panelStyle((limited()||boost)&&!state.paused);if(boost&&!state.paused)enhanceImages(true)}
  },{once:true});
  bind(window,'pcp-pause',reset);
  bind(window,'pcp-deep-idle583',apply);
  apply();
  return {
    changeNative,
    dispose(){
      if(disposed)return;
      if(nativePerfSynced)changeNative(false);
      disposed=true;feeding646=null;
      for(const remove of listeners.splice(0))remove();
      for(const timer of [timeout,imgTimer,sweepTimer,feedTimer])window.clearTimeout(timer);
      if(po){po.disconnect();po=null;longTaskActive581=false}
      for(const key of ['boost579','safe','quiet','lite'])root.removeAttribute('data-pcp-'+key);
      syncNativeClasses(false);syncAnimations(false);panelStyle(false);style.remove?.();
    },
    beginFeed646,
    limited,
    sweep,
    enhanceImages,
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
      try{localStorage.setItem('pcp-render74',mode)}catch(err){swallowRender('render.mode.store',err)}
    },
    changeBoost(value){
      boost=!!value;
      try{localStorage.setItem('pcp-game-boost579',boost?'1':'0')}catch(err){swallowRender('render.boost.store',err)}
      apply();window.dispatchEvent(new Event('pcp-mode8'));
    },
    info(){
      const rows=history.filter(x=>Date.now()-x.at<60000);
      const slow=rows.reduce((a,b)=>b.ms>a.ms?b:a,{ms:0,screen:''});
      return {mode,boost,limited:limited(),lite:root.hasAttribute('data-pcp-lite'),
        nativePerfSynced,nativePerfRestartHint,nativePerfNote,scopedRules:panelStyle.count(),lazyImgs:lazyCount,
        count:rows.length,peak:slow.ms,screen:slow.screen,
        timing:po?'长任务':'定时延迟',online:navigator.onLine!==false,paused:state.paused,waiting:state.waiting,synced:state.synced};
    }
  };
};
})();
