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
  Object.assign(status.style,{position:'fixed',right:'10px',top:'calc(env(safe-area-inset-top, 0px) + 8px)',zIndex:'2147483647',padding:'3px 6px',borderRadius:'5px',background:'#372b16',color:'#fff',font:'12px sans-serif',pointerEvents:'none',display:'none'});
  root.appendChild(status);
  function show(message){status.textContent=message;status.style.display=message?'block':'none'}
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
    disposed=true;generation++;unbindGesture();dropLock();status.remove();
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
