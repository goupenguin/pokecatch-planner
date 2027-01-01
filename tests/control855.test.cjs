'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {test}=require('node:test');
const scope={PCP:{},console};
vm.runInNewContext(fs.readFileSync(require.resolve('../chrome/game-control.js'),'utf8'),scope);
const {createOwner,createClock}=scope.PCP.gameControl;
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('each browser loads a single shared driver before the game adapter',()=>{
  for(const manifest of [require('../chrome/manifest.json'),require('../manifests/firefox-classic.json')]){
    const js=manifest.content_scripts[0].js;
    assert.equal(js.filter(f=>f==='game-control.js').length,1);
    assert(js.indexOf('core.js')<js.indexOf('game-control.js'));
    assert(js.indexOf('game-control.js')<js.indexOf('game.js'));
  }
});

function page(request){
  const q=[],events=[];
  const state={now:100000,raw:null,hidden:false,paused:false,dead:false,writes:0,requests:0};
  const store={
    getItem:()=>state.raw,
    setItem(k,v){state.raw=v;state.writes++},
    removeItem(){state.raw=null}
  };
  const locks={async request(key,options,fn){
    assert.equal(key,'pcp.actions.1');assert(options.ifAvailable);
    state.requests++;
    return request?request(fn,state):fn({});
  }};
  const owner=createOwner({id:'self',locks,store:()=>store,now:()=>state.now,hidden:()=>state.hidden,
    paused:()=>state.paused,dead:()=>state.dead,busy:()=>false,defer:f=>q.push(f),notify:n=>events.push(n)});
  return {owner,state,events,settle(){q.splice(0).forEach(f=>f())}};
}

test('return during lock release needs one new grant and a separate storage confirmation',async()=>{
  for(const reason of ['return','hidden','paused','dead','left','new owner']){
    const {owner,state,events,settle}=page();
    assert(!owner.tick());settle();assert(owner.tick());
    owner.leave();owner.enter();
    if(reason==='new owner')state.raw=JSON.stringify({id:'peer',end:state.now+12000});
    else if(reason==='left')owner.leave();
    else if(reason!=='return')state[reason]=true;
    await flush();
    assert.deepEqual(events,[true,false],reason);
    settle();
    assert.deepEqual(events,reason==='return'?[true,false,true]:[true,false],reason);
    assert.equal(state.writes,reason==='return'?2:1,reason);
    if(reason==='new owner')assert.equal(JSON.parse(state.raw).id,'peer');
    owner.leave();await flush();
  }
});

test('a peer closes before the pending busy response arrives, repeated notifications coalesce',async()=>{
  for(const reason of ['free','new owner','paused','left','busy']){
    let reply;
    const {owner,state,events,settle}=page((grant,s)=>{
      if(s.requests>1)return grant(reason==='busy'?null:{});
      s.raw=JSON.stringify({id:'peer',end:s.now+8000});
      return new Promise(done=>{reply=()=>done(grant(null))});
    });
    assert(!owner.tick());state.raw=null;
    for(let n=0;n<20;n++)owner.changed();
    if(reason==='new owner')state.raw=JSON.stringify({id:'other',end:state.now+7000});
    if(reason==='paused')state.paused=true;
    if(reason==='left')owner.leave();
    reply();await flush();
    assert.deepEqual(events,[]);
    settle();await flush();
    assert.equal(state.requests,reason==='free'||reason==='busy'?2:1,reason);
    assert.equal(state.writes,reason==='free'?1:0,reason);
    assert.deepEqual(events,reason==='free'?[true]:[],reason);
    owner.leave();
  }
});

test('live peers avoid lock requests, a changed or expired record wakes the waiting tab',async()=>{
  for(const wake of ['expiry','release']){
    const {owner,state,events,settle}=page();
    for(let n=0;n<30;n++){
      state.raw=JSON.stringify({id:'peer',end:state.now+12500});
      owner.changed();await flush();settle();
      state.now+=6000;
    }
    assert.equal(state.requests,0);
    assert.equal(state.writes,0);
    if(wake==='expiry'){state.now+=6500;owner.tick()}
    else {state.raw=null;owner.changed()}
    await flush();assert.deepEqual(events,[]);settle();
    assert.equal(state.requests,1);assert.deepEqual(events,[true]);
    owner.leave();
  }
});

test('one native wake, lock before reset, stale jobs deferred, watches still observe',()=>{
  let stamp=0,now=0;
  const timers=new Set(),trace=[];
  const clock=createClock({
    setTimeout(fn,ms){const h={fn,at:now+ms};timers.add(h);return h},
    clearTimeout(h){timers.delete(h)}
  },()=>now,()=>stamp);
  function advance(){
    assert.equal(timers.size,1);
    const [h]=timers;timers.delete(h);now=h.at;h.fn();
  }
  const w=clock.start('watch',100,()=>trace.push('watch'));
  const stale=clock.start('reset',100,()=>trace.push('stale'));
  const r=clock.start('reset',100,()=>trace.push('reset'));
  clock.stop(stale);
  const l=clock.start('lock',100,()=>{stamp++;trace.push('lock')});
  advance();assert.equal(now,100);assert.deepEqual(trace,['lock','watch']);
  advance();assert.equal(now,150);assert.deepEqual(trace,['lock','watch','reset']);
  for(const h of [w,l,r])clock.stop(h);
  assert.equal(timers.size,0);
  for(const [key,ms] of [['unknown',1],['lock',0],['reset',NaN],['watch',Infinity]])
    assert.throws(()=>clock.start(key,ms,()=>{}),/deadline/);
  const later=clock.start('watch',20,()=>trace.push('cancelled'));
  const earlier=clock.start('lock',20,()=>{clock.stop(later);clock.stop(earlier)});
  advance();assert.equal(trace.length,3);assert.equal(timers.size,0);
});
