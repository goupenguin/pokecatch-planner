'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=require('node:path').resolve(__dirname,'..'),read=f=>fs.readFileSync(root+'/'+f,'utf8');
const next=()=>new Promise(r=>setImmediate(r)),code='q'.repeat(26),token='github_pat_'+'z'.repeat(26);
const repo='some-user/some-repo',game='https://pokecatch-online.app/',base='https://sync.test/'+'pcp-sync/v1/';
async function start({target,config,fail,privateRepo=true,permitted=true,receipt=true,stuck=false,paused=false,hold}={}){
  const db={pcpPaused:paused,pcpSync:config,pcpSnap:{seed:{id:1,since:5},mons:[{u:1,i:25,l:36}],trainer:{name:'never'}}};
  const handlers={},events=k=>({addListener:fn=>handlers[k]=fn}),calls=[],alarms=new Set(),reads=[],timers=new Set();
  const manifest=JSON.parse(read('chrome/manifest.json'));
  if(target)manifest.host_permissions.push(target+'*');
  const ctx={self:{},URL,TextEncoder,btoa,atob,AbortController,setTimeout:(fn,ms)=>{const t={fn,ms};timers.add(t);return t},clearTimeout:t=>timers.delete(t),navigator:{onLine:true},
    browser:{storage:{local:{get:async k=>{reads.push(...[].concat(k));return structuredClone(Object.fromEntries([].concat(k).map(x=>[x,db[x]])))},
       set:async v=>{const c=Object.fromEntries(Object.entries(v).map(([k,w])=>[k,{oldValue:db[k],newValue:w}]));Object.assign(db,v);handlers.change(c,'local')}},
       onChanged:events('change')},permissions:{contains:async()=>permitted},tabs:{query:async()=>[{}]},alarms:{onAlarm:events('alarm'),create:k=>alarms.add(k),clear:k=>alarms.delete(k)},
      runtime:{id:'fixture',getManifest:()=>manifest,getURL:f=>'extension://local/'+f,onMessage:events('message')}},
    fetch:async (url,o)=>{
      calls.push({url,method:o.method,redirect:o.redirect,body:o.body});
      assert.equal(o.redirect,'error');assert.equal(o.credentials,'omit');
      if(hold)await hold;
      if(stuck)return new Promise((_,reject)=>o.signal.addEventListener('abort',()=>reject(Error('cancelled'))));
      if(fail)return {ok:fail==='html',status:403,json:async()=>{throw Error('not json')}};
      if(url.endsWith('/'+repo))return {ok:true,json:async()=>({private:privateRepo,full_name:repo,id:27})};
      if(url.endsWith('ack.json'))return {ok:false,status:404};
      if(!receipt&&o.method!=='GET')return {ok:true,json:async()=>({})};
      return {ok:true,json:async()=>({player:'alias',ok:true,content:{sha:'test'},commit:{sha:'ref'}})};
    }};
  const policy=root+'/chrome/sync-targets.js';
  if(fs.existsSync(policy))vm.runInNewContext(read('chrome/sync-targets.js'),ctx);
  vm.runInNewContext(read('chrome/sync.js'),ctx);await next();
  async function send(m,from='game'){
    let reply;const sender={id:'fixture',url:from==='game'?game:from==='panel'?'extension://local/planner.html?tk=123':'https://other.test/'};
    handlers.message(m,sender,r=>reply=r);await next();await next();return reply;
  }
  return {db,alarms,calls,reads,send,pick:ctx.self.PCP_SYNC.pick,run:ctx.self.PCP_SYNC.run,handlers,timers};
}
test('public build: no relay, old token or placeholder can schedule, probe, or read a snapshot',async()=>{
  for(const config of [{relay:code},{name:'alias',token},{name:'alias',token,repo:'example/private-backup',repoId:27}]){
    const b=await start({config});b.handlers.alarm({name:'pcp-sync'});await next();
    assert.equal(await b.run(true),'off');assert.equal(b.calls.length,0);assert.equal(b.alarms.size,0);assert(!b.reads.includes('pcpSnap'));
    assert.equal((await b.send({pcp:'pairSync884',code}))?.status,'unavailable');assert.equal(b.db.pcpSync,config);
  }
});
test('relay requires a configured HTTPS origin and a valid authenticated response before saving',async()=>{
  for(const options of [{},{target:base.replace('.test','.invalid')},{target:base,fail:true},{target:base,fail:'html'}]){
    const b=await start(options);const reply=await b.send({pcp:'pairSync884',code});
    assert.notEqual(reply?.status,'paired');assert.equal(b.db.pcpSync,undefined);assert.equal(b.alarms.size,0);
  }
  const b=await start({target:base});
  await b.send({pcp:'pairSync884',code},'other');assert.equal(b.calls.length,0);
  assert.equal((await b.send({pcp:'pairSync884',code})).status,'paired');
  assert.equal(b.db.pcpSync.name,'alias');assert(b.alarms.has('pcp-sync'));
  assert(b.calls.every(x=>x.url.startsWith(base)));assert(b.calls.some(x=>x.method==='POST'));
});
test('only an explicitly verified private GitHub repository can be used, including at upload time',async()=>{
  const check={pcp:'checkRepo884',repo,token};
  const b=await start();assert.equal((await b.send(check,'panel'))?.repoId,27);assert(!b.db.pcpSync);
  const config={on:true,repo,token,repoId:27,name:'alias'};
  for(const c of [await start({privateRepo:false,config}),await start({config:{...config,repoId:99}})]){
    await c.run(true);assert(!c.calls.some(x=>x.method==='PUT'));assert(!c.db.pcpSyncState?.okAt);
  }
  const ok=await start({config});assert.equal(await ok.run(true),'done');
  assert(ok.calls.some(x=>x.url.includes('/'+repo+'/contents/players/alias/inbox/')&&x.method==='PUT'));
  assert(!JSON.stringify(ok.db.pcpSyncState).includes(token));
});
test('no upload with revoked access, no successful status for an empty write receipt, and bounded automatic retries',async()=>{
  const config={on:true,repo,token,repoId:27,name:'alias'};
  const revoked=await start({config,permitted:false});
  assert.equal(await revoked.run(true),'failed');assert.equal(revoked.calls.length,0);
  assert.equal(revoked.db.pcpSyncState.blocked,true);
  for(const options of [{config},{config:{relay:code,name:'alias'},target:base}]){
    const c=await start({...options,receipt:false});
    for(let i=0;i<5;i++){
      assert.equal(await c.run(false),'failed');assert(!c.db.pcpSyncState.okAt);
      c.db.pcpSyncState.retryAt=0;
    }
    const before=c.calls.length;
    await c.run(false);assert.equal(c.calls.length,before);
    await c.run(true);assert(c.calls.length>before);
  }
});
test('a stalled connection times out, releases the upload slot and cannot verify pairing',async()=>{
  const c=await start({stuck:true,config:{relay:code,name:'alias'},target:base});
  const expire=async()=>{await next();[...c.timers].find(t=>t.ms===15000).fn()};
  for(let i=0;i<2;i++){const waiting=c.run(true);await expire();assert.equal(await waiting,'failed')}
  const checking=c.send({pcp:'checkRepo884',repo,token},'panel');await expire();
  assert.equal((await checking).status,'failed');
  assert.equal((await c.send({pcp:'checkRepo884',repo,token},'other')).status,'unavailable');
  assert.equal(c.db.pcpSync.relay,code);
});
test('public builds reject a fixed target, placeholders and private deployments',()=>{
  const {checkRepo}=require('../scripts/privacy-guard.cjs'),path=require('node:path');
  const work=path.join(root,'dist');fs.mkdirSync(work,{recursive:true});
  const tmp=fs.mkdtempSync(path.join(work,'guard884-'));
  try{
    fs.mkdirSync(path.join(tmp,'chrome'));
    for(const [file,src] of [['sync.js',"const REPO='example/private-backup';"],
      ['sync.js',"const RELAY='https://relay.invalid/pcp-sync/v1/';"],['manifest.json',JSON.stringify({host_permissions:[base+'*']})]]){
      const name=path.join(tmp,'chrome',file);
      fs.writeFileSync(name,src);
      assert(checkRepo(tmp).some(r=>r.rule.startsWith('hardcoded_private_')));
      fs.unlinkSync(name);
    }
    assert.deepEqual(checkRepo(tmp),[]);
  }finally{fs.rmdirSync(path.join(tmp,'chrome'));fs.rmdirSync(tmp)}
});

test('SAFE889 masks loan IDs in keys and values and omits labels in full and incremental uploads',async()=>{
  const b=await start({target:base,config:{relay:code,name:'alias',on:true}});
  const guest='f:guest-id:7',other='f:guest-id:8',privateNote='example@private.test';
  const snap=b.db.pcpSnap;
  Object.assign(snap,{
    team:[1,guest,other],teamSets:{on:0,list:[[1,guest,'custom team',93,'loan~1']],name:privateNote,note:'custom team'},
    under:{slots:[{bay:0,mons:[guest],loan520:{u:guest,i:25,l:72}}],used:{[guest]:1,[other]:1}},
    cur:{token:'secret',url:'https://example.invalid/a',memo:privateNote},
  });
  b.db.pcpPerfLog=[{at:12,reason:'planner-task',ms:70,module:'panel',privateNote,other:'custom team'}];
  snap.mons.push({u:'loan~1',i:5,l:10});
  const a=b.pick(snap),u=a.team[1];
  assert.notEqual(u,'loan~1');assert.deepEqual([...a.teamSets.list[0]],[1,u,null,null,'loan~1']);
  assert.equal(a.team[0],1);assert(u&&u!==guest&&u!==a.team[2]);
  assert.equal(a.under.slots[0].loan520.u,u);
  assert.equal(a.under.slots[0].mons[0],u);
  assert.equal(a.under.used[u],1);assert.equal(a.under.used[a.team[2]],1);
  assert.equal(a.teamSets.list[0][1],u);assert.equal(a.teamSets.on,0);
  assert.deepEqual(b.pick(snap),a);assert.equal(snap.team[1],guest);
  // An old base may contain a deleted guest UID in mons. Never transmit
  // the old raw identifier as a "delete" in a delta during upgrade.
  b.db.pcpSyncState={name:'relay',base:{...snap,mons:[...snap.mons,{u:guest}]},baseHash:'previous',fullAt:Date.now()};
  assert.equal(await b.run(true),'done');
  const bodies=()=>b.calls.filter(c=>c.method==='POST').map(c=>JSON.parse(c.body));
  assert.equal(bodies()[0].kind,'full');
  snap.mons[0].l++;assert.equal(await b.run(true),'done');
  assert.equal(bodies()[1].kind,'diff');
  for(const value of [a,bodies(),b.db.pcpSyncState.base]){
    assert.doesNotMatch(JSON.stringify(value),/guest-id|example@private|example\.invalid|custom team|secret/);
  }
});
test('SAFE889 pause prevents link and repository requests and rejects delayed pairing after resume',async()=>{
  const b=await start({target:base,paused:true});
  assert.equal((await b.send({pcp:'pairSync884',code})).status,'paused');
  assert.equal((await b.send({pcp:'checkRepo884',repo,token},'panel')).status,'paused');
  assert.equal(b.calls.length,0);assert.equal(b.db.pcpSync,undefined);
  let release;
  const delayed=await start({target:base,hold:new Promise(r=>{release=r})});
  let result;
  delayed.handlers.message({pcp:'pairSync884',code},{id:'fixture',url:game},reply=>result=reply);
  await next();assert.equal(delayed.calls.length,1);
  for(const newValue of [true,false])delayed.handlers.change({pcpPaused:{newValue}},'local');
  release();await next();await next();
  assert(result&&result.status!=='paired');assert.equal(delayed.db.pcpSync,undefined);
  assert.equal(delayed.alarms.size,0);assert.equal(delayed.timers.size,0);
});
