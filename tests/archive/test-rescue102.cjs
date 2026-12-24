const dir445=require('node:path').resolve(__dirname,'../../chrome');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;require(dir445+'/core');
const W=require(dir445+'/data/wild.json'),sp=require(dir445+'/data/species.json'),evo=require(dir445+'/data/evo.json'),cap=require(dir445+'/data/capture.json');
const now=new Date(2026,11,15,12).getTime(),seed={since:1700000000000,id:1302},R=PCP.mkRoll(W.key,seed.since,seed.id);
const s={seed,story:{unlocked:101},rst:{node:0,ch:0,nodes:[]},wildGifts:{},buffs:{},dexShiny:[],dexCaught:[],mons:[],wildN:100};
const family=PCP.wildFamily102(W,sp,evo);
for(const a of [[133,470],[135,700],[3,70031],[1,70031],[479,47901],[236,106],[20126,20127]])assert.equal(family(a[0]),family(a[1]),a.join('/'));
assert.notEqual(family(133),family(16));
function atFor(test){for(let n=100;n<2000000;n++)if(test(n))return n;throw Error('missing roll')}
const at=atFor(n=>PCP.huntCatch(R,133,n,1,255)&&R('wildsp',n,0)<.5);
const row=(id,w=100)=>({nm:'route'+id,wild:2,pools:[[[id,w,2,2],[16,100-w,2,2]]],cb:{}});
const small=(...rr)=>({...W,shinyRate:1,myth:{},ch:rr.map((r,i)=>({i:i+1,label:'L'+i,reg:'kanto',routes:[r]}))});
const tiny=small(row(133,60),row(19,90),row(23,80));
const test=(input={},world=tiny,q={},t=now,wx=()=>null,head={id:258,at},rates={133:[255],19:[255],23:[255],16:[255]})=>PCP.huntRescue(q,{...s,wildN:at,...input},world,sp,{seed:seed.since+':'+seed.id,...head},t,wx,rates,evo);
assert.equal(test().id,133);
assert.equal(test({dexShiny:[470]}).id,23);
assert.equal(test({mons:[{i:470,s:1}]}).id,23);
assert.equal(test({dexShiny:[470,24]}).id,19);
assert.equal(test({dexShiny:[470,24,20]}).id,133);
assert.equal(test({dexShiny:[470,24,20]}).freshFamily,false);
assert.equal(test({dexShiny:[133,19,23]}),null);
assert.equal(test({story:{unlocked:1},dexShiny:[133]}),null);
assert.equal(test({rst:{battleShiny:true}}),null);
assert.equal(test({wildN:at+1}),null);
assert.equal(test({huntCapture:false}),null);
assert.equal(test({},tiny,PCP.setAutoPref({},s,{off:true})),null);
assert.equal(test({},tiny,{},now,()=>null,{at,id:258,seed:'other'}),null);
assert.equal(test({},small({...row(133),night:true})),null);
assert.equal(test({},small({...row(133),night:true}),{},now+10*3600000).id,133);
const weatherRoute={...row(133),pools:[[[133,100,2,2]],[[23,100,2,2]]],cb:{[PCP.wildPhaseAt(now)+'|rain']:1}};
assert.equal(test({},small(weatherRoute),{},now,()=> 'rain').id,23);
assert.equal(test({},{...tiny,shinyRate:0}),null);
assert.equal(test({},tiny,{},now,()=>null,{at,id:258},{133:[1],23:[1],19:[1]}),null);
assert.equal(test({wildN:at+1,rst:{ch:0,battleKind:'wild',battleWk:at,battle:true}}).id,133);
const danger=PCP.rescueReason102;
const valid={id:133,at,reg:'kanto'};
assert.equal(danger(valid,s,tiny,sp,{state:'missed'},now,()=>false,cap),'入口来不及');
assert.equal(danger(valid,s,tiny,sp,{state:'switch'},now,()=>true,cap),'天气、昼夜或遇怪池变化');
assert.equal(danger(valid,s,tiny,sp,{state:'continue'},now,()=>false,{133:[255]}),'');
assert.equal(danger(valid,s,tiny,sp,{state:'wait'},now,()=>true,cap),'');
const ch=W.ch.find(c=>c.i===37),slot=atFor(n=>R('wild',n,0)<W.shinyRate&&PCP.huntCatch(R,133,n,1,130));
const h={seed:seed.since+':'+seed.id,at:slot,ci:37,reg:ch.reg,nm:ch.routes[3].nm,part:4,id:258},live={...s,wildN:slot-9};
const guide=PCP.wildLockGuide(h,live,ch,now);
assert.equal(guide.state,'missed');assert.equal(guide.min,11);assert.equal(guide.eff,10);
const pick=PCP.huntRescue({},live,W,sp,h,now,(c,r)=>PCP.wildSky(c.i,r.nm,r.indoor,now),cap,evo);
assert.equal(pick?.at,slot);assert(pick.freshFamily);
const follow={...h,at:atFor(n=>n>slot+100&&R("wild",n,0)<W.shinyRate),id:349},q=PCP.wildLockQueueNormalize({items:[h,follow]},W,live);
const result=PCP.wildLockQueueAdd(q,{...pick,rescue102:true},W,live,{now});
assert(result.replaced&&result.active.rescue102);assert.equal(result.queue.items.length,2);assert.equal(result.queue.items[1].at,follow.at);
console.log('11 needed, 10 left',slot,sp.sp[pick.formId||pick.id].n,pick.label);
// Replay the live control loop against a fresh local snapshot. Navigation is a spy.
const game=fs.readFileSync(dir445+'/game.js','utf8');
const slice=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)));
function run(queue,snapshot,hidden=false,conflict=false){
 const nav=[],notices=[],later=[],noop=()=>{};
 const env={PCP,mapActions:{home:()=>{}},conflict103:()=>conflict,Date:class extends Date{static now(){return now}},paused:false,dead:()=>false,
   tabOwner:{tick:()=>true},document:{hidden,createElement:()=>({remove:noop})},clearTimeout:noop,window:{setTimeout:f=>later.push(f)},wlStats:{ticks:0,reconciles:0},
   saveApplied:1,saveSnapshot:snapshot,wildLockQueue:queue,wildLock:queue.items[0],wildData:W,wildSpecies:sp,huntEvo:evo,huntRates:cap,
   MEGA:null,wildLockRec:null,wildNav:false,huntBusy:false,wildFresh:()=>true,WL_MARGIN:6,
   wildLast:0,wlLastTickSig:'',wlHandoffSig:'',wildNm:i=>sp.sp[i]?.n,wlFindCh:i=>W.ch.find(c=>c.i===i),
   wildTakeover:(l,c,k)=>nav.push([l.at,l.id,k]),noteLockTrail:noop,syncWildFastTimer:noop,stopWildFastTimer:noop,
   syncWildLockToPanel:noop,saveSnipeResults:noop,huntTick:noop,wildLockDrift:()=>null,
   persistWildLockQueue:(q,o)=>{env.wildLockQueue=q;env.wildLock=q.items[0];env.wildLockRec=o.rec;notices.push(o.notice)}};
 vm.runInNewContext(slice('let lastRescue102','function huntTick()')+slice('let captureTrip441=','function captureHuman441(')+slice('let review306=','function targets212(')+';wildLockTick()',env);
 while(later.length){assert(later.length<5);later.shift()()}
 // The current selector can prefer a later entry. Never travel before
 // that window. Advance the simulated encounter counter to its upper edge.
 if(!hidden&&!conflict&&notices.some(n=>n?.kind==='rescue')&&env.wildLockRec?.guide?.state==='wait'){
   assert.equal(nav.length,0);
   const wait=env.wildLockRec.guide.wait;
   assert(wait>0);
   env.saveSnapshot={...snapshot,wildN:snapshot.wildN+wait};
   env.saveApplied++;
   env.wildLockTick();
 }
 return {nav,notices,queue:env.wildLockQueue};
}
// Default mode must not replace an explicit reservation with another species.
const manual=run(q,live);
assert.equal(manual.nav.length,0);
assert.equal(manual.notices[0].kind,'expired');
const auto=queue=>PCP.setAutoPref(queue,live,{autoPriority441:true});
const r=run(auto(q),live);
assert.equal(r.notices[0].kind,'rescue');assert.equal(r.queue.items[1].at,follow.at);
assert.equal(r.nav.length,1);assert.equal(r.nav[0][0],slot);
assert.equal(run(auto(q),{...live,rst:{...live.rst,battleShiny:true}}).nav.length,0);
assert.equal(run(PCP.setAutoPref(q,live,{off:true}),live).queue.items[0].at,follow.at);
const overdue=PCP.wildLockQueueNormalize({items:[{...h,at:slot-101},h,follow]},W,live);
assert.equal(run(auto(overdue),live).nav[0][0],slot);
console.log('PASS',r.notices[0].msg);
assert.equal(run(auto(q),live,true).queue.items[0].at,slot);
const mixed=small({...row(16),pools:[[[16,100,42,42]]]});
const stage=test({dexShiny:[16]},mixed,{},now,()=>null,{at,id:258},{16:[255],17:[255],18:[255]});
assert.equal(stage.formId,17);assert.equal(stage.freshFamily,false);
assert(Math.abs(stage.newChance-.30)<1e-8);
const caught={...s,wildN:at+1,mons:[{s:1,i:18,wk:at}]};
const settled=PCP.wildLockQueueReconcile({items:[{...stage,rescue102:true}]},caught,mixed,sp,{now});
assert.equal(settled.settled[0].rec.outcome,'caught');
assert.equal(settled.settled[0].item.formId,18);
assert.equal(test({dexShiny:[16,17,18]},mixed),null);
const locked=test({},tiny,PCP.setAutoPref({},s,{skip:[133]}));
assert.equal(locked.id,23);
console.log('PASS stage, hidden page and skip checks');
assert.deepEqual(run(q,live,false,true).nav,[]);
