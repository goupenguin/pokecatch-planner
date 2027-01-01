'use strict';
// Isolated signed echo server and per-trainer transactions. No real storage or requests.
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=file=>require('node:fs').readFileSync(require('node:path').join(__dirname,'../chrome',file+'.js'),'utf8');
function part(src,start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i+1);
  assert(i>=0&&j>i,start);return src.slice(i,j);
}
const vault=source('vault'),drive=source('drive-auto');
const ownerCode=source('game-control');
const code=drive+
  part(vault,'const api=','let database;')+part(vault,'async function inspect(','const root=globalThis.document')+
  'globalThis.snapshot=snapshot;globalThis.busy=autoBusy;';
function lab(deployed=true){
  const db=new Map(),calls=[];
  const state={now:1800000000000,db,calls,inspections:0};
  const pair=n=>({url:'https://script.google.com/macros/s/'+String(n).repeat(32)+'/exec',secret:String(n).repeat(64)});
  function context(){
    const env={crypto:require('node:crypto').webcrypto,TextEncoder,Blob,AbortController,setTimeout,clearTimeout,
      Date:{now:()=>state.now},browser:{storage:{local:{get:async()=>({})}}},
      transaction:async(id,change,cfg)=>{
        const old=structuredClone(db.get(id));
        if(!change)return old;
        const taken=cfg&&[...db.values()].some(p=>p.id!==id&&p.autoDrive?.enabled&&
          (p.autoDrive.url===cfg.url||p.autoDrive.secret===cfg.secret));
        const next=change(old,taken);
        if(next)db.set(id,structuredClone(next));
        return next;
      },
      fetch:async(url,opts)=>{
        const b=JSON.parse(opts.body),s=JSON.parse(b.raw),n=s.trainer.id;
        calls.push([n,s.adv.node,b.at]);
        if(url!==pair(n).url)throw Error('wrong account');
        const mac=await env.PCDriveAuto.sign(pair(n).secret,['ack',b.id,b.at,b.digest,b.now]);
        if(state.delay){const d=state.delay;state.delay=null;d.started.resolve();await d.release.promise}
        return {ok:true,json:async()=>({ok:true,id:b.id,at:b.at,digest:b.digest,mac:state.bad?'0'.repeat(64):mac})};
      }};
    env.inspectCount=()=>state.inspections++;
    vm.runInNewContext(code.replace('async function inspect(raw,includeSource=false){','$&inspectCount();'),env);
    if(!state.busy)state.busy=env.busy;
    assert.equal(env.PCDriveAuto.canEnroll,false);
    if(deployed)env.PCDriveAuto.canEnroll=true;
    env.PCDriveAuto.enroll=async(_,save)=>{state.discovery=(state.discovery||0)+1;return pair(save.trainer.id)};
    return (n,node,manual=false,updatedAt=state.now)=>env.snapshot(JSON.stringify({
      trainer:{id:n,since:n+1,name:'mock'+n},adv:{node},mons:[{id:1}],updatedAt,...(state.payload?{data:state.payload}:{})}),manual);
  }
  return Object.assign(state,{context,save:context(),cfg:()=>[...db.values()][0].autoDrive});
}
test('a public build skips owner discovery and keeps a first snapshot local',async()=>{
  const l=lab(false);
  assert.equal((await l.save(1,1,true)).cloud,'disabled');
  assert.equal(l.discovery,undefined);
  assert.deepEqual(l.calls,[]);
  assert.equal(l.db.size,1);
});
test('48/49/50 signed receipt, half-hour, sleep, retry, dedup, isolation, stale and disabled',async()=>{
  const l=lab(),t=l.now;
  assert.equal((await l.save(1,1,true)).cloud,'confirmed');
  assert.equal((await l.save(2,1,true)).cloud,'confirmed');
  assert.equal(l.inspections,2,'one full inspection per exact input');
  l.now+=1799999;
  assert.equal((await l.save(1,2)).cloud,'pending');
  l.now++;
  l.bad=true;
  assert.equal((await l.save(1,3)).cloud,'error');
  assert.equal(l.cfg().receipt.gameAt,t);
  assert.equal(l.cfg().retryAt,l.now+60000);
  l.bad=false;l.now+=59999;
  assert.equal((await l.save(1,4)).cloud,'pending');
  l.now+=8*3600000;
  assert.equal((await l.save(1,5)).cloud,'confirmed');
  assert.equal((await l.save(1,5,true)).cloud,'confirmed');
  assert.equal((await l.save(1,1,true,t)).cloud,'older');
  assert.equal((await l.save(1,6,true)).cloud,'older');
  l.cfg().enabled=false;l.now++;
  assert.equal((await l.save(1,7,true)).cloud,'disabled');
  assert.deepEqual(l.calls,[[1,1,t],[2,1,t],[1,3,t+1800000],[1,5,l.now-1]]);
});
test('48/50 independent writers sharing storage must not roll back receipt on delayed ack',{timeout:3000},async()=>{
  const l=lab(),peer=l.context();
  await l.save(1,1,true);l.now++;
  const gate=l.delay={started:Promise.withResolvers(),release:Promise.withResolvers()};
  const old=l.save(1,2,true);
  await gate.started.promise;l.now++;
  try{assert.equal((await peer(1,3,true)).cloud,'confirmed')}finally{gate.release.resolve()}
  assert.equal((await old).cloud,'pending');
  assert.equal(l.cfg().receipt.gameAt,l.now,'late ack replaced newer local receipt');
});
function race(){
  const env={PCP:{}};vm.runInNewContext(ownerCode,env);
  const queue=[],r={now:100000,paused:false};
  const store={getItem(){const v=r.value,hook=r.hook;r.hook=null;hook?.();return v},
    setItem(k,v){r.value=v},removeItem(){r.value=null}};
  r.page=(id,locks)=>env.PCP.gameControl.createOwner({id,locks,hidden:()=>false,paused:()=>r.paused,dead:()=>false,
    busy:()=>false,notify:()=>{},store:()=>store,now:()=>r.now,defer:f=>queue.push(f)});
  r.settle=()=>queue.splice(0).forEach(f=>f());
  return r;
}
test('84 dual fallback, sleeping owner loses lease, shared pause',()=>{
  const r=race(),a=r.page('a'),b=r.page('b');
  r.hook=()=>b.tick();a.tick();r.settle();
  const first=a.tick(),second=b.tick();assert.notEqual(first,second);
  const [winner,other]=first?[a,b]:[b,a];
  r.now+=3600000;other.tick();r.settle();assert(other.tick()&&!winner.tick());
  r.paused=true;assert(!a.tick()&&!b.tick());
});
test('84 suspended fallback between read/write and Web Lock page must not both start',()=>{
  const r=race(),a=r.page('fallback'),b=r.page('extension',{request:(k,o,f)=>Promise.resolve(f({}))});
  const actions=[];
  // Another page runs while the first is suspended after reading an empty slot.
  r.hook=()=>{b.tick();if(b.tick())actions.push('extension')};
  a.tick();r.settle();if(a.tick())actions.push('fallback');
  if(!actions.includes('extension')&&b.tick())actions.push('extension');
  assert.equal(actions.length,1,actions.join(' + '));
});

test('48 one writer: queued manual save must not report confirmation for different bytes',{timeout:3000},async()=>{
  const l=lab();
  await l.save(1,1,true);l.now++;
  const gate=l.delay={started:Promise.withResolvers(),release:Promise.withResolvers()};
  const first=l.save(1,2,true);
  await gate.started.promise;
  const current=()=>[...l.busy.values()][0];
  async function queued(prev){
    for(let i=0;i<1000;i++){
      if(current()!==prev)return;
      await new Promise(resolve=>setImmediate(resolve));
    }
    assert.fail('request did not queue');
  }
  const a=current();l.now++;
  const manual=l.save(1,3,true);
  let latest;
  try{
    await queued(a);const b=current();l.now++;
    latest=l.save(1,4);await queued(b);
  }finally{gate.release.resolve()}
  const [,result,queuedResult]=await Promise.all([first,manual,latest]);
  const sent=l.calls.map(c=>c[1]);
  assert(result.cloud!=='confirmed'||sent.includes(3),'manual 3 reported confirmed, sent '+sent);
  assert.equal(result.cloud,'pending');
  assert.equal(queuedResult.cloud,'pending');
  assert.deepEqual(sent,[1,2]);
  assert.equal((await l.save(1,4,true)).cloud,'confirmed');
  assert.deepEqual(l.calls.map(c=>c[1]),[1,2,4]);
});

test('50 a superseded failure must not undo a newer confirmation',async()=>{
  const l=lab(),peer=l.context();
  await l.save(1,1,true);l.now++;
  const gate=l.delay={started:Promise.withResolvers(),release:Promise.withResolvers()};
  const old=l.save(1,2,true);await gate.started.promise;l.now++;
  try{assert.equal((await peer(1,3,true)).cloud,'confirmed')}finally{l.bad=true;gate.release.resolve()}
  assert.equal((await old).cloud,'pending');
  assert.equal(l.cfg().receipt.gameAt,l.now);
  assert.equal(l.cfg().fail,0);assert.equal(l.cfg().retryAt,0);
});
test('84 Web Lock grant stays pending until storage recheck, paused or closed cannot acquire',()=>{
  for(const cause of ['pause','close','replace','clock','none']){
    const r=race(),web=r.page('web',{request:(k,o,f)=>Promise.resolve(f({}))});
    assert(!web.tick());assert(!web.tick());
    if(cause==='pause')r.paused=true;
    if(cause==='close')web.leave();
    if(cause==='replace')r.value=JSON.stringify({id:'other',end:r.now+10000});
    if(cause==='clock')r.now-=999999;
    r.settle();assert.equal(web.tick(),cause==='none',cause);
    if(cause==='replace')assert.equal(JSON.parse(r.value).id,'other');
    web.leave();
  }
});

test('84 Firefox grant followed by permission failure rechecks storage, busy never bypassed',async()=>{
  for(const kind of ['reject','throw','busy']){
    const r=race();
    const web=r.page('web',{request(k,o,f){
      if(kind==='throw')throw Error('disabled');
      if(kind==='busy')return Promise.resolve(f(null));
      f({});return Promise.reject(Error('Permission denied to access property then'));
    }});
    const other=r.page('other');
    assert(!web.tick());await new Promise(resolve=>setImmediate(resolve));
    assert(!web.tick());r.settle();
    if(kind==='busy'){assert(!web.tick());assert.equal(r.value,undefined)}
    else {assert(web.tick());assert(!other.tick());web.leave();other.tick();r.settle();assert(other.tick())}
  }
});
