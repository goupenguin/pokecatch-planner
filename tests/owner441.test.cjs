'use strict';
// Interleave two fallback reads before either write becomes visible. Test the
// first attempted action, not only the marker remaining at the end.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('chrome/game.js','utf8');
let parses=0;
const scope={JSON:{stringify:JSON.stringify,parse:x=>{parses++;return JSON.parse(x)}}};
vm.runInNewContext(game.slice(game.indexOf('function actionOwner('),game.indexOf('const tabOwner=')),scope);
let now=10000,value=null,interleave,checks=[],grants=[],hidden=false;
const store={
  getItem(){const saved=value;if(interleave){const first=interleave;interleave=null;first()}return saved},
  setItem(k,v){value=v},
  removeItem(){value=null}
};
const owner=(id,locks)=>scope.actionOwner({id,locks,hidden:()=>hidden,paused:()=>false,dead:()=>false,busy:()=>false,
  notify:yes=>{if(yes)grants.push(id)},store:()=>store,now:()=>now,defer:fn=>checks.push(fn)});
function settle(){for(const fn of checks.splice(0))fn()}
const a=owner('a'),b=owner('b');
interleave=()=>b.tick();
a.tick();settle();
assert.equal(grants.length,1,'two fallback windows initially allowed');
const [current,idle]=grants[0]==='a'?[a,b]:[b,a];
assert(current.tick());assert(!idle.tick());
value=null;
assert(!current.tick(),'lost lease must interrupt the original action before taking again');
idle.tick();settle();assert(idle.tick());assert(!current.tick());
idle.leave();current.tick();current.leave();settle();assert.equal(value,null);
current.enter();hidden=true;settle();assert.equal(value,null);assert(!current.tick());
hidden=false;current.tick();settle();assert(current.tick());
now+=8000;assert(current.tick());assert.equal(JSON.parse(value).end,now+12500);
const first=parses;
for(let i=0;i<1000;i++)assert(current.tick());
assert.equal(parses,first,'the same lease should not be decoded each tick');
// Deep idle lets the short lease expire. The old action must stop, but the
// tab can compete for a new lease without waiting for another watch period.
for(const elapsed of [15000,40000,900000]){
  now+=elapsed;
  assert(!current.tick(),'never reuse the expired grant');
  assert(current.blocked);
  settle();settle();
  assert(!current.blocked,'a single idle tab should regain control on this wake');
  assert.equal(JSON.parse(value).end,now+12500);
}
now+=40000;
assert(!current.tick());
idle.enter();settle();settle();
assert(idle.tick(),'an intervening peer keeps the lease');
assert(!current.tick());
idle.leave();current.tick();settle();assert(current.tick());
now+=40000;
assert(!current.tick());
hidden=true;settle();settle();
assert.equal(value,null,'a hidden tab must abandon recovery');
hidden=false;current.tick();settle();assert(current.tick());
// Forced close may skip pagehide. A live peer must respect the remaining
// lease and then recover without help from the vanished window.
const expires=JSON.parse(value).end;
now=expires-1;idle.enter();assert(!idle.tick());settle();assert(!idle.tick());
now=expires;assert(!idle.tick());settle();assert(idle.tick());
assert(!current.tick(),'an expired driver cannot reclaim from the new owner');
current.leave();assert(idle.tick());idle.leave();value='{';
const broken=owner('invalid');
assert(!broken.tick());assert(broken.failed);
console.log('PASS fallback interleave, revoked lease, late callback, hidden, refresh, inaccessible lease');

// A Web Lock stays pending until the holder releases it. The replacement
// must wait for that release and for the separate storage confirmation.
(async()=>{
  value=null;
  let locked=false,requests=0;
  const locks={async request(key,options,grant){
    assert.equal(key,'pcp.actions.1');
    assert.equal(options.ifAvailable,true);
    requests++;
    await Promise.resolve();
    if(locked)return grant(null);
    locked=true;
    try{return await grant({name:key})}finally{locked=false}
  }};
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  const web=owner('web',locks),peer=owner('script');
  assert(!web.tick());await flush();
  assert(web.blocked);settle();assert(web.tick());
  const start=grants.length;
  for(const gap of [15000,25000,35000,40000,15*60000]){
    now+=gap;
    const count=requests;
    for(let i=0;i<10;i++)assert(!web.tick());
    await flush();
    assert.equal(requests,count+1,'duplicate wake must not multiply requests');
    assert(web.blocked);assert(!peer.tick());
    settle();assert(web.tick());assert(!peer.tick());
  }
  assert.equal(grants.length,start+5);
  now+=40000;assert(!web.tick());
  peer.enter();await flush();settle();
  assert(peer.tick());assert(web.blocked);
  assert.equal(JSON.parse(value).id,'script');
  peer.leave();web.enter();await flush();settle();
  assert(web.tick());
  now+=15000;assert(!web.tick());web.leave();
  await flush();settle();assert.equal(value,null);
  assert.equal(locked,false);
  console.log('PASS Web Lock expiry, delayed confirmation, repeated wake, intervening peer and page exit');
})().catch(error=>{console.error(error);process.exitCode=1});
