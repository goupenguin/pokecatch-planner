'use strict';
// Local extension storage and mock relay, never reads a saved game.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=['sync-targets','sync'].map(name=>fs.readFileSync('chrome/'+name+'.js','utf8')).join('\n');
const event=name=>({addListener(fn){events[name]=fn}}),events={};
const cfg={relay:'a'.repeat(24),on:true},store={pcpSync:cfg,pcpSnap:{mons:[{u:1,i:101,l:46,s:0}],seed:{since:1,id:2}}};
const original=structuredClone(store.pcpSnap),calls=[],writes=[];
let fail=false,block=null;
const browser={
  storage:{onChanged:event('changed'),local:{
    get:async k=>structuredClone(Object.fromEntries([].concat(k).map(key=>[key,store[key]]))),
    set:async patch=>{Object.assign(store,structuredClone(patch))}
  }},
  tabs:{query:async()=>[{}]},alarms:{create(){},clear(){},onAlarm:event('alarm')},runtime:{getManifest:()=>({host_permissions:['https://fixture.test/pcp-sync/v1/*']}),onMessage:event('message')}
};
const fetch=async(url,options)=>{
  calls.push(options.method);
  if(block)await block;
  if(options.method==='POST')writes.push(JSON.parse(options.body));
  return {ok:!fail,status:fail?503:200,json:async()=>fail?{err:'temporary private details'}:{ok:true}};
};
const context={browser,self:{},navigator:{onLine:true},setTimeout:()=>null,clearTimeout(){},fetch,AbortController};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
async function receipt(){
  let count=0,out;
  const waiting=events.message({pcp:'syncnow',receipt664:true},{},v=>{out=v;count++});
  await settle();
  assert.equal(waiting,true);
  assert.equal(count,1);
  assert.deepEqual(Object.keys(out),['sync664']);
  return out.sync664;
}
async function main(){
  vm.runInNewContext(source,context);await settle();
  const run=()=>context.self.PCP_SYNC.run(true);
  await run();assert.equal(writes.length,1);
  fail=true;await run();
  const failed=structuredClone(store.pcpSyncState);
  assert.equal(failed.fail,1);
  fail=false;await run();
  assert.equal(store.pcpSyncState.last,'nochange');
  assert(!store.pcpSyncState.err&&!store.pcpSyncState.errAt,'healthy unchanged sync must clear stale failures');
  assert(!JSON.stringify(failed).includes('private details'));
  assert.equal(await receipt(),'unchanged');
  store.pcpSnap.mons[0].l++;
  assert.equal(await receipt(),'done');
  assert.equal(writes[1].kind,'diff');
  fail=true;
  assert.equal(await receipt(),'failed');
  assert(!JSON.stringify(store.pcpSyncState).includes('private details'));
  fail=false;
  context.navigator.onLine=false;
  assert.equal(await receipt(),'offline');
  context.navigator.onLine=true;
  store.pcpSync={...cfg,on:false};
  assert.equal(await receipt(),'off');
  store.pcpSync=cfg;
  store.pcpSnap=null;assert.equal(await receipt(),'empty');
  store.pcpSnap=original;
  const get=browser.storage.local.get;
  browser.storage.local.get=async()=>{throw Error('unavailable')};
  assert.equal(await receipt(),'local');
  browser.storage.local.get=get;
  let release;
  block=new Promise(resolve=>release=resolve);
  const before=calls.length,task=run();await settle();
  assert.equal(await receipt(),'busy');
  assert.equal(calls.length,before+1);
  events.changed({pcpPaused:{newValue:true}},'local');
  release();await task;block=null;
  assert.equal(await receipt(),'paused');
  assert.equal(writes.length,2);
  assert.equal(events.message({pcp:'other'},{},()=>assert.fail()),undefined);
  store.pcpSnap={...original,mons:[null]};events.changed({pcpPaused:{newValue:false}},'local');await settle();
  assert.equal(await receipt(),'empty');
  store.pcpSnap={...original,readAt:99};
  block=new Promise(resolve=>release=resolve);
  let oldReceipt;
  events.message({pcp:'syncnow',receipt664:true},{},r=>oldReceipt=r.sync664);
  await settle();
  const replacement={...cfg,relay:'z'.repeat(24),pairedAt:33};
  store.pcpSync=replacement;store.pcpSyncState={};
  events.changed({pcpSync:{oldValue:cfg,newValue:replacement}},'local');
  release();block=null;
  await settle();await settle();
  assert.equal(oldReceipt,'cancelled','A different pairing must invalidate the old request');
  assert.equal(writes.length,3);
  assert.equal(writes.at(-1).kind,'full');
  assert.equal(store.pcpSyncState.last,'full');
  const nested=context.self.PCP_SYNC.pick({cur:{a:{b:{c:{d:{e:{f:{g:{token:'private',exp:1}}}}}}}}});
  assert(!JSON.stringify(nested).includes('private'));
  assert.equal(nested.cur.a.b.c.d.e.f.g.exp,1);
  console.log('PASS cleared previous failure on unchanged success, manual receipts, disabled, busy, offline, no save, quota, pause and cancel, no raw relay error');
}
main().catch(e=>{console.error(e);process.exitCode=1});
