const dir445=require('node:path').resolve(__dirname,'../../chrome');
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');global.self=global;require(dir445+'/core.js');
const W=require(dir445+'/data/wild.json'),g=fs.readFileSync(dir445+'/game.js','utf8'),app=fs.readFileSync(dir445+'/app.js','utf8');
const nameOf=i=>({297:'铁掌力士',170:'灯笼鱼'})[i];
const A={id:297,ci:88,nm:'Route 11',part:2,reg:'kalos',at:100},B={id:170,ci:18,nm:'Routes 40-41',part:3,reg:'johto',at:100};
const snap={seed:{id:1,since:2},wildN:50,story:{unlocked:101},rst:{ch:88,node:0,nodes:[],battle:false},mons:[]};
const add=(q,x,t)=>PCP.wildLockQueueAdd(q,x,W,snap,{now:t}).queue;
const reconcile=(q,s,t,allowUnlock=true)=>PCP.wildLockQueueReconcile(q,s,W,null,{nameOf,now:t,allowUnlock});
const old=add(null,A,1000),next=add(old,B,1100);
const got=(i)=>({...snap,wildN:101,mons:[{i,wk:100,s:1}]});
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1));
const ctx={stGet:async()=>({}),window:{},PCP,wildLockQueue:next,wildLock:next.items[0],wildLockNotice:null,wildData:W,saveSnapshot:got(170),wildLockRec:null,wildPace:null,wildNm:nameOf,hunt:null,wlWriteSig:'',localStorage:{setItem(){},removeItem(){}},syncWatch(){},huntTick(){},wildLockTick(){},syncWildLockToPanel(){},stopWildFastTimer(){},dead:()=>false};
vm.createContext(ctx);
vm.runInContext(slice(g,'window.__pcpWildLockHud=','window.__pcpWildLockNoticeHud='),ctx);
const listen=vm.runInContext('((c,a)=>{'+slice(g,"if(a!=='local'||dead())return;if(!c.pcpWildLockQueue","function wildFresh()").split('\n})')[0]+'\n})',ctx);
const send=q=>listen({pcpWildLockQueue:{newValue:q}},'local');
assert.equal(next.items.length,1);
assert.equal(next.items[0].id,170);
assert.match(reconcile(next,got(170),1200).notice.msg,/已捕获 灯笼鱼/);
assert.doesNotMatch(reconcile(next,got(297),1200).notice.msg,/已捕获/);
const completed=reconcile(next,got(170),1200).queue;
for(const offset of [-1,0,1,5000]){
 const stale=reconcile(old,{...snap,wildN:101,rst:{ch:88,nodeName:A.nm,battle:true,battleKind:'wild',battleWk:100,battleShiny:true,battleEnemyId:297}},1100+offset).queue;
 send(stale);assert.equal(ctx.wildLock.id,170);
 assert.equal(PCP.wildLockQueueMerge(next,stale,W,snap).items[0].id,170);
 assert.equal(PCP.wildLockQueueMerge(stale,next,W,snap).items[0].id,170);
 assert.equal(PCP.wildLockQueueMerge(completed,{...next,updatedAt:999999},W,snap).items.length,0);
}
const remove=PCP.wildLockQueueRemove(next,100,W,snap,{now:1100}).queue;
assert.equal(PCP.wildLockQueueMerge(next,remove,W,snap).items.length,0);
const third=add(next,A,1100);
assert.equal(PCP.wildLockQueueMerge({...next,updatedAt:9000},third,W,snap).items[0].id,297);
const queue=add(next,{...A,at:900},1150);
const noop=()=>{};
function replay(mode){
 let time=5000,save={trainer:{since:2,id:1},wildN:101,adv:{chapter:18,unlocked:101,nodes:[]},mons:[{id:170,wk:100,shiny:true}]},home=0;
 const timers=[],receipts=[],env={PCP,
  pending105:null,home105(reason,_,detail){env.pending105={detail};home++},window:{setTimeout:fn=>timers.push(fn)},saveBusy:false,offerSave:noop,document:{hidden:false,querySelector:q=>q.startsWith("#screen-adventure")},wildLock:queue.items[0],wildLockQueue:queue,wildLockRec:null,wildNav:false,wildData:W,wildSpecies:null,MEGA:null,wlStats:{},wildFresh:()=>false,saveApplied:1,saveSnapshot:got(170),wildNm:nameOf,Date:class extends Date{static now(){return time}},dead:()=>false,paused:false,tabOwner:{tick:()=>true},conflict103:()=>false,WL_MARGIN:6,wlLastTickSig:'',wlHandoffSig:'',huntBusy:false,syncWildLockToPanel:noop,stopWildFastTimer:noop,syncWildFastTimer:noop,huntTick:noop,rawSave:()=>JSON.stringify(save),mapActions:{home:()=>home++},saveSnipeResults:(s,r)=>receipts.push(r),persistWildLockQueue:(q,o)=>{env.wildLockQueue=q;env.wildLock=q.items[0];env.wildLockRec=o.rec}};
 vm.runInNewContext(slice(g,'let captureTrip441=','function captureHuman441(')+slice(g,'let review306=','function targets212('),env);
 // A receipt can return only a trip that actually started on this page.
 env.saveSnapshot.story.chapter=18;
 if(mode!=='no-trip')vm.runInNewContext('captureTrip441=captureStart441({...saveSnapshot,story:{...saveSnapshot.story,chapter:83}},18)',env);
 env.wildLockTick();assert.equal(env.wildLockRec.status,'sync31');assert.equal(home,0);
 if(mode==='switch')save.trainer.id++;
 if(mode==='battle')save.adv.battle={kind:'wild',wk:100,enemies:[{shiny:true,id:170}]};
 if(mode==='rewind')save.wildN=100;
 if(mode==='hidden')env.document.hidden=true;
 if(mode==='cancel')env.wildLock=null;
 if(mode==='miss')save.mons=[];
 if(mode==='wrong')save.mons[0].id=297;
 time+=1000;timers.shift()();
 if(['switch','battle','rewind','hidden','cancel'].includes(mode)){assert.equal(home,0);assert.equal(receipts.length,0);return}
 assert.equal(home,mode==='no-trip'?0:1);assert.equal(env.wildLock.at,900);
 assert.equal(receipts.length,1);
 assert.equal(/已捕获 灯笼鱼/.test(receipts[0].notice.msg),mode==='caught'||mode==='no-trip');
}
for(const m of ['caught','no-trip','miss','wrong','switch','battle','rewind','hidden','cancel'])replay(m);
console.log('PASS W31 replacement, late writes, cancellation, direct settlement, next period and guards');
