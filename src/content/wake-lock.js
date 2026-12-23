/* Screen wake lock belongs to the game document, not the planner iframe.
   Event driven: no polling, and independent of panel and calculation pause state. */
(()=>{
  'use strict';
  // A newly injected copy disposes the previous copy, including a pending request.
  window.dispatchEvent(new Event('pcp-wake-replace'));
  let sentinel=null,pending=false,disposed=false,generation=0,retried=false;
  const status=document.createElement('div');
  status.setAttribute('data-pcp','wake-status');
  status.setAttribute('role','status');
  Object.assign(status.style,{position:'fixed',right:'10px',top:'calc(env(safe-area-inset-top, 0px) + 8px)',zIndex:'2147483647',padding:'3px 6px',borderRadius:'5px',background:'#372b16',color:'#fff',font:'12px sans-serif',pointerEvents:'none',display:'none'});
  (function(el){function go(){var h=document.documentElement||document.body;if(!h){document.addEventListener('DOMContentLoaded',go,{once:true});return;}try{h.appendChild(el);}catch(e){setTimeout(go,0);}}go();})(status);
  function show(message){status.textContent=message;status.style.display=message?'block':'none'}
  const supported=!!(navigator.wakeLock&&typeof navigator.wakeLock.request==='function');
  function release(lock){if(lock)try{Promise.resolve(lock.release()).catch(()=>{})}catch(_){}}
  async function acquire(){
    if(disposed||document.hidden||pending||sentinel||!supported)return;
    pending=true;const rev=generation;
    try{
      const lock=await navigator.wakeLock.request('screen');
      if(disposed||document.hidden||rev!==generation){release(lock);return}
      sentinel=lock;show('');
      lock.addEventListener('release',()=>{
        if(sentinel!==lock)return;
        sentinel=null;
        if(!disposed&&!document.hidden){show('屏幕常亮已中断');if(!retried){retried=true;acquire()}}
      },{once:true});
    }catch(_){if(!disposed&&!document.hidden&&rev===generation)show('屏幕常亮不可用（浏览器拒绝）')}
    finally{pending=false;if(!disposed&&!document.hidden&&rev!==generation)acquire()}
  }
  function visibility(){
    if(document.hidden){generation++;const lock=sentinel;sentinel=null;release(lock)}
    else {retried=false;acquire()}
  }
  function dispose(){disposed=true;generation++;const lock=sentinel;sentinel=null;release(lock);status.remove();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pcp-wake-replace',dispose)}
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pcp-wake-replace',dispose);
  if(!supported)show('屏幕常亮不可用（浏览器不支持）');else acquire();
})();
