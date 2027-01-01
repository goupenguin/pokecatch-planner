// Provide one driver per origin and one native timer per page. All page
// events, action validation and error reporting stay in the game adapter.
(function(P){
'use strict';
function createOwner(env){
  if(typeof env.defer!=='function')throw new TypeError('a deferred lease check is required');
  const key='pcp.actions.1';
  let held=false,pending=false,release=null,away=false,next=0,failed=false,claim=null,storageOnly=false;
  let retryAfterRelease=false;
  const eligible=()=>!away&&!env.hidden()&&!env.paused()&&!env.dead();
  function drop(){
    if(!held&&!claim)return;
    const notify=held;
    claim=null;held=false;release?.();release=null;
    try{if(read()?.id===env.id)env.store().removeItem(key)}catch(err){env.onError?.(err)}
    if(notify)env.notify(false);
  }
  let rawLease,lease;
  function read(){
    const raw=env.store().getItem(key);
    if(raw!==rawLease){lease=JSON.parse(raw||'null');rawLease=raw}
    return lease;
  }
  // Both paths use the same short lease. An isolated extension context can
  // have Web Locks while the userscript in another window only has storage.
  const current=(last,now)=>!!last?.id&&Number.isFinite(last.end)&&last.end>now&&last.end<=now+15000;
  function expire(last,now){
    // Idle watches can be farther apart than the lease. Invalidate all old
    // actions first. Compete once through the normal protocol, never renew
    // a missing, corrupted or replaced grant on behalf of an old action.
    drop();
    if(!eligible()||last?.id!==env.id||!Number.isFinite(last.end)||last.end>now)return;
    if(pending)retryAfterRelease=true;
    else env.defer(tick);
  }
  function reserve(now){
    const last=read(),fresh=current(last,now);
    // Losing a lease invalidates the running action even if no peer is left.
    if(held&&!fresh){expire(last,now);return false}
    if(fresh&&last.id!==env.id)return false;
    if(!fresh||last.end-now<6500){
      if(read()!==last||!eligible())return false;
      env.store().setItem(key,JSON.stringify({id:env.id,end:now+12500}));
      if(read()?.id!==env.id)return false;
    }
    return true;
  }
  function confirm(){
    // An extension with Web Locks may race a script with storage alone.
    // Neither gets to act on its first write, even when lock grant is synchronous.
    const ticket=claim={};
    env.defer(()=>{
      if(claim!==ticket)return;
      try{
        const last=read(),now=env.now();
        if(!eligible()||last?.id!==env.id)return drop();
        if(!current(last,now))return expire(last,now);
        claim=null;held=true;env.notify(true);
      }catch(_){failed=true;drop()}
    });
    return false;
  }
  // Firefox can reject a content-script Promise after granting the lock.
  // Re-enter the storage protocol from scratch. A busy lock never falls back.
  function lockRejected(){storageOnly=true;retryAfterRelease=false;drop();next=0;return tick()}
  function tick(){
    if(!eligible()){if(!env.busy()||env.dead())drop();return false}
    if(claim)return false;
    const now=env.now();
    if(env.locks&&!storageOnly&&!held){
      if(pending||now<next)return false;
      next=now+1500;
      // Skip a browser lock round-trip while a peer's lease is live. This
      // check can only decline work. A grant still checks storage again.
      try{
        const last=read();
        if(current(last,now)&&last.id!==env.id)return false;
      }catch(_){failed=true;return false}
      pending=true;
      try{
        env.locks.request(key,{ifAvailable:true},lock=>{
          if(!lock||!eligible())return;
          try{if(!reserve(env.now()))return}catch(_){failed=true;return}
          retryAfterRelease=false;
          return new Promise(done=>{release=done;confirm()});
        }).catch(lockRejected).finally(()=>{
          pending=false;
          if(held)next=0;
          if(retryAfterRelease){retryAfterRelease=false;tick()}
        });
      }catch(_){pending=false;return lockRejected()}
      return held;
    }
    try{
      if(!reserve(now)){if(held)drop();return false}
      return held||confirm();
    }catch(_){failed=true;drop();return false}
  }
  function other(){
    try{const last=read();return current(last,env.now())&&last.id!==env.id}
    catch(_){return true} // No speculative work until storage is readable.
  }
  function changed(){
    next=0;
    // A page can return, or a peer can release, before the browser has
    // finished the preceding request. Remember one wake, never a click.
    if(pending&&!held&&!claim&&eligible()&&!storageOnly){retryAfterRelease=true;return}
    tick();
  }
  return {key,tick,other,changed,
    leave(){away=true;retryAfterRelease=false;drop()},
    enter(){away=false;changed()},
    get blocked(){return !held&&eligible()},get failed(){return failed}};
}

// One native wake-up for the three automation deadlines. A callback may
// cancel/replace another one, change accounts or take the action lease.
function createClock(host,now,version){
  const order=['lock','reset','watch'],jobs=new Map();
  let timer=null,armed=Infinity,running=false;
  function arm(){
    if(running)return;
    let at=Infinity;
    for(const j of jobs.values())at=Math.min(at,j.next);
    if(at===armed)return;
    if(timer!==null)host.clearTimeout(timer);
    armed=at;timer=at===Infinity?null:host.setTimeout(wake,Math.max(0,at-now()));
  }
  function wake(){
    armed=Infinity;timer=null;running=true;
    try{
      const stamp=version(),time=now();
      for(const key of order){
        const j=jobs.get(key);
        if(!j||j.next>time)continue;
        // The watch still observes saves and backups. Its action phase
        // independently checks snapshot and ownership before dispatch.
        if(key!=='watch'&&stamp!==version()){j.next=time+Math.min(50,j.ms);continue}
        j.next=time+j.ms;
        try{j.run()}catch(err){console.warn('planner clock',key,err)}
      }
    }finally{running=false;arm()}
  }
  return {
    start(key,ms,run){
      if(!order.includes(key)||!Number.isFinite(ms)||ms<=0||typeof run!=='function')
        throw new TypeError('invalid automation deadline');
      const handle={key,ms,run,next:now()+ms};jobs.set(key,handle);arm();return handle;
    },
    stop(handle){if(handle&&jobs.get(handle.key)===handle){jobs.delete(handle.key);arm()}}
  };
}

P.gameControl=Object.freeze({createOwner,createClock});
})(PCP);
