/* Screen wake lock belongs to the game document, not the planner iframe.
   Event driven: no polling, and independent of panel and calculation pause state. */
(()=>{
  'use strict';
  const root=document.documentElement;
  if(document.getElementById?.('pcp-service517'))return;
  const inst=root?.dataset?.pcpInst||'';
  const rt=(globalThis.browser||globalThis.chrome)?.runtime;
  const hasRt=!!(rt&&rt.id);
  function probe(type){
    try{
      const ev=new Event(type,{cancelable:true});
      return window.dispatchEvent(ev)===false||!!ev.defaultPrevented;
    }catch(_){return false}
  }
  if(inst&&probe('pcp-probe441')&&probe('pcp-wake-probe'))return;
  // A newly injected copy disposes the previous copy, including a pending request.
  window.dispatchEvent(new Event('pcp-wake-replace'));
  if(document.querySelectorAll)for(const old of document.querySelectorAll('[data-pcp=wake-status]'))old.remove?.();
  else document.querySelector?.('[data-pcp=wake-status]')?.remove?.();
  const RETRY_HOLD_MS=5000,GESTURE_OPTS={capture:true,passive:true};
  const clock=()=>typeof performance!=='undefined'&&typeof performance.now==='function'?performance.now():Date.now();
  let sentinel=null,pending=false,disposed=false,generation=0,retried=false;
  let acquiredAt=0,denied=false,focusRetried=false,gestureRetried=false,gestureBound=false,away=false;
  const status=document.createElement('div');
  status.setAttribute('data-pcp','wake-status');
  status.setAttribute('role','status');
  // The public client inserts #app into body once its CSS is ready. When
  // that happens after document_idle, move the same notice beside Save.
  let waiting=null,inline=false,lastMessage='';
  Object.assign(status.style,{borderRadius:'5px',background:'#372b16',color:'#ffe8ac',
    pointerEvents:'none',display:'none',textAlign:'center',whiteSpace:'pre-line'});
  function stopWaiting(){waiting?.disconnect();waiting=null}
  function attach(){
    const actions=document.querySelector?.('#topbar > .tb-acts');
    if(typeof actions?.before!=='function')return false;
    stopWaiting();
    inline=true;
    Object.assign(status.style,{position:'',right:'',top:'',zIndex:'',flex:'none',
      padding:'2px 3px',font:'12px/1.25 system-ui,sans-serif'});
    actions.before(status);
    return true;
  }
  if(!attach()){
    Object.assign(status.style,{position:'fixed',right:'10px',top:'calc(env(safe-area-inset-top, 0px) + 8px)',
      zIndex:'2147483647',padding:'3px 6px',font:'12px sans-serif'});
    root.appendChild(status);
  }
  function show(message){
    lastMessage=message;
    if(!message)stopWaiting();
    else if(!inline&&!waiting&&!attach()&&document.body&&typeof MutationObserver==='function'){
      waiting=new MutationObserver(()=>{if(!disposed&&attach())show(lastMessage)});
      waiting.observe(document.body,{childList:true});
    }
    const text=inline?message.replace('屏幕常亮不可用（','常亮未开启\n').replace('）',''):message;
    if(status.textContent!==text)status.textContent=text;
    const display=message?'block':'none';
    if(status.style.display!==display)status.style.display=display;
  }
  const supported=!!(navigator.wakeLock&&typeof navigator.wakeLock.request==='function');
  function stale(){
    if(disposed)return true;
    if(hasRt){try{if(!rt.id)return true}catch(_){return true}}
    return !!(inst&&root?.dataset?.pcpInst!==inst);
  }
  function release(lock){if(lock)try{Promise.resolve(lock.release()).catch(()=>{})}catch(_){}}
  function dropLock(){const lock=sentinel;sentinel=null;release(lock)}
  function unbindGesture(){
    if(!gestureBound)return;
    gestureBound=false;
    window.removeEventListener('pointerdown',onGesture,true);
    window.removeEventListener('keydown',onGesture,true);
  }
  function bindGesture(){
    if(gestureBound||gestureRetried||disposed||document.hidden||away||!supported)return;
    gestureBound=true;
    window.addEventListener('pointerdown',onGesture,GESTURE_OPTS);
    window.addEventListener('keydown',onGesture,GESTURE_OPTS);
  }
  function resetCycle(){retried=false;denied=false;focusRetried=false;gestureRetried=false;unbindGesture()}
  async function acquire(){
    if(stale()){dispose();return}
    if(disposed||document.hidden||away||pending||sentinel||!supported)return;
    pending=true;const rev=generation;
    try{
      const lock=await navigator.wakeLock.request('screen');
      if(stale()){release(lock);dispose();return}
      if(disposed||document.hidden||away||rev!==generation){release(lock);return}
      sentinel=lock;acquiredAt=clock();denied=false;unbindGesture();show('');
      lock.addEventListener('release',()=>{
        if(sentinel!==lock)return;
        sentinel=null;
        if(stale()){dispose();return}
        if(clock()-acquiredAt>=RETRY_HOLD_MS){retried=false;focusRetried=false;gestureRetried=false}
        if(!disposed&&!document.hidden&&!away){
          show('屏幕常亮已中断');
          if(!retried){retried=true;acquire()}
          else bindGesture();
        }
      },{once:true});
    }catch(_){
      if(stale()){dispose();return}
      if(!disposed&&!document.hidden&&!away&&rev===generation){denied=true;show('屏幕常亮不可用（浏览器拒绝）');bindGesture()}
    }
    finally{
      pending=false;
      if(stale())dispose();
      else if(!disposed&&!document.hidden&&!away&&rev!==generation)acquire();
    }
  }
  function recover(){
    if(stale()){dispose();return}
    if(disposed||document.hidden||away||pending||sentinel||!supported)return;
    if((denied||retried)&&!focusRetried){focusRetried=true;acquire()}
  }
  function onGesture(e){
    if(e&&e.isTrusted===false)return;
    if(stale()){dispose();return}
    unbindGesture();
    if(disposed||document.hidden||away||pending||sentinel||!supported||gestureRetried)return;
    gestureRetried=true;acquire();
  }
  function visibility(){
    if(stale()){dispose();return}
    if(document.hidden){generation++;unbindGesture();dropLock()}
    else if(!away){resetCycle();acquire()}
  }
  function onPageHide(){if(stale()){dispose();return}away=true;generation++;unbindGesture();dropLock()}
  function onPageShow(){if(stale()){dispose();return}if(away){away=false;if(!document.hidden){resetCycle();acquire()}}else recover()}
  function onProbe(e){if(stale()){dispose();return}if(!disposed&&status.isConnected&&inst&&root?.dataset?.pcpInst===inst)e.preventDefault?.()}
  function dispose(){
    if(disposed)return;
    disposed=true;generation++;stopWaiting();unbindGesture();dropLock();status.remove();
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('pagehide',onPageHide);
    window.removeEventListener('pageshow',onPageShow);
    window.removeEventListener('focus',recover);
    window.removeEventListener('pcp-wake-probe',onProbe);
    window.removeEventListener('pcp-wake-replace',dispose);
  }
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',onPageHide);
  window.addEventListener('pageshow',onPageShow);
  window.addEventListener('focus',recover);
  window.addEventListener('pcp-wake-probe',onProbe);
  window.addEventListener('pcp-wake-replace',dispose);
  if(!supported)show('屏幕常亮不可用（浏览器不支持）');else acquire();
})();
