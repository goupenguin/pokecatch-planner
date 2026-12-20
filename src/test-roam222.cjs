'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
global.self=global;require('./core.js');
const game=fs.readFileSync(__dirname+'/game.js','utf8'),now=1000000,owner=PCP.ugOwner({seed:{id:3,since:9}}),uids=['1','2','3','4','5','6'];
const state=()=>({trainer:{id:3,since:9},team:uids,adv:{chapter:83,unlocked:101,node:0,nodes:[{type:'wild'}]},roam:{at:{380:{ch:31,until:now+900000}},caught:[]},items:{'rowap-berry':2},buffs:{}});
const s=state();
for(const [id,reg] of Object.entries({243:'johto',244:'johto',245:'johto',380:'hoenn',381:'hoenn',481:'sinnoh',641:'unova',642:'unova'}))assert.equal(PCP.roamTarget222({roam:{at:{},caught:[]}},+id,now).reg,reg);
assert.equal(PCP.roamTarget222(s,377,now),null);
assert.equal(PCP.roamTarget222(s,380,now).ch,31);
assert.equal(PCP.roamStep222(s,380,now,true).type,'berry');
assert.equal(PCP.roamStep222(s,380,now,false).type,'travel');
s.buffs.roam={key:'rowap-berry',until:now+3600000};
assert.equal(PCP.roamStep222(s,380,now,true).type,'travel');
s.adv.chapter=31;
assert.equal(PCP.roamStep222(s,380,now,true).type,'restart');
s.adv.nodes.push({type:'wild',roamer:380});
assert.equal(PCP.roamStep222(s,380,now,true).type,'stay');
s.adv.node=2;assert.equal(PCP.roamStep222(s,380,now,true).type,'restart');
s.adv.battle={kind:'wild',roam:380};assert.equal(PCP.roamStep222(s,380,now,true).type,'wait');
s.adv.battle={kind:'wild',enemies:[{shiny:true}]};assert.equal(PCP.roamStep222(s,380,now,true).type,'wait');
delete s.adv.battle;s.roam.at[380].ch=38;assert.equal(PCP.roamStep222(s,380,now,true).ch,38);
s.roam.at[380].until=now;assert.equal(PCP.roamStep222(s,380,now,true).type,'wait');
s.roam.caught=[380];assert.equal(PCP.roamStep222(s,380,now,true).type,'done');
assert.equal(PCP.roamTarget222({dexCaught:[380]},380,now),null);
assert.equal(PCP.roamTarget222({dex:{380:{caught:0}}},380,now).reg,'hoenn');
assert.equal(PCP.roamTarget222({dex:{380:{caught:1}}},380,now),null);
// Extract the actual command dispatcher, not a reimplementation. The old
// packet from the screenshot must route to main-party editing instead of zone.
const start=game.indexOf('  async function runSetTeam'),end=game.indexOf('  async function openEventPicker',start);
const route=state(),snap={seed:{id:3,since:9},roam:route.roam};
let main=0,zone=0,follow=0;
const ctx={PCP,PCC:{bossZone:id=>id},saveSnapshot:snap,readFullSaveForTeam:()=>route,
 roamRead222:()=>route,roamOwner222:()=>owner,roamStop222:()=>{},roamStart222:()=>{follow++;return true},
 wildDomGuard207:()=>false,document:{querySelector:()=>({click(){}})},window:{},fr:null,collapse(){},
 routeFree106:()=>true,doSetTeam:async(a,b,c,d,e)=>{assert(e.roamGuard222());main++;return {ok:true}},
 doSetEventTeam:async()=>{zone++;return {ok:true}},setTeamBusy:false,busy:false,autoTake:()=>1,autoFree(){},dead:()=>false,paused:false,
 control20:{valid:()=>true},mapActions:{wait:async()=>true}};
ctx.mapActions.roam224={...ctx,closePanel(){}};
const run=vm.runInNewContext(game.slice(start,end)+';runSetTeam',ctx);
(async()=>{
 const base={from:'boss',owner219:owner,bid:380,teamTarget:'event',teamKey:'zone:380',cat:'传说首领',size:6};
 assert((await run(uids,[],[],()=>{},base)).ok);assert.equal(main,1);assert.equal(zone,0);
 assert((await run(uids,[],[],()=>{},{...base,teamTarget:'roam',teamKey:'roam:380',cat:'游走传说',follow222:true})).ok);assert.equal(follow,1);assert.equal(main,2);
 const story={from:'story',tid:'roam380',owner219:owner,label:'拉帝亚斯'};
 assert((await run(uids,[],[],()=>{},story)).ok);assert.equal(main,3);assert.equal(follow,1);
 assert((await run(uids,[],[],()=>{},{...story,follow222:true})).ok);assert.equal(main,4);assert.equal(follow,2);
 assert((await run(uids,[],[],()=>{},{...story,follow222:'false'})).ok);assert.equal(main,5);assert.equal(follow,2);

 assert(!(await run(uids,[],[],()=>{},{...base,owner219:'wrong'})).ok);
 assert(!(await run(uids.slice(1),[],[],()=>{},base)).ok);
 route.roam.caught=[380];delete route.roam.at[380];
 assert((await run(uids,[],[],()=>{},base)).ok);assert.equal(zone,1);
 assert(!(await run(uids,[],[],()=>{},{...base,teamTarget:'roam',teamKey:'roam:380',cat:'游走传说'})).ok);
 console.log('PASS 8 roamer modes, captured fixed zone, exact six-team route, move/expiry, berry expiry, wild-shiny guard, one native restart');
})().catch(e=>{console.error(e);process.exitCode=1});

// Execute the production tracker in isolation, with native UI/save receipts.
async function trackTest(){
 let live=state(),clock=now,visits=[],eats=0,scheduled=0,stops=0,mutate=false,lock=false,ack=true;
 const bag={after(){}},ui={click(){eats++;if(ack){live.items['rowap-berry']--;live.buffs.roam={key:'rowap-berry',until:clock+3600000};live.roam.at[380].until+=900000}}};
 const env={PCP,roamJob222:null,roamTimer222:0,roamBusy222:false,roamRaw222:null,roamParsed222:null,Date:{now:()=>clock},rawSave:()=>JSON.stringify(live),
  clearTimeout(){},window:{setTimeout(){scheduled++;return scheduled},__pcpWildHandoff:()=>({yield:lock})},
  document:{hidden:false,querySelector(q){if(q.includes('roam222'))return null;if(q.includes('#bag-panel')&&!q.includes('data-k'))return null;if(q.includes('data-k'))return ui;if(q.includes('#screen-adventure.active'))return bag;return null}},
  navigator:{onLine:true},dead:()=>false,paused:false,pureAFK:false,conflict103:()=>false,travelling:false,routeFree106:()=>true,
  wildDomGuard207:()=>false,saveSnapshot:{},tabOwner:{tick:()=>true},autoTake:()=>({}),autoFree(){},control20:{valid:()=>true},
  wlClickMapChapter:async(ch,reg,kind,valid)=>{if(mutate){live.roam.at[380].ch=39;mutate=false}if(!valid())return {ok:false,aborted:true};visits.push([ch,reg,kind]);live.adv.chapter=ch;live.adv.node=0;live.adv.nodes=[{type:'wild',roamer:380}];return {ok:true}},
  wlWaitDom:async f=>f(),offerSave(){},fr:null,onWin(){}};
 const a=game.indexOf('function roamOwner222'),b=game.indexOf('// Manual chapter raid.',a);
 vm.runInNewContext(game.slice(a,b),env);
 const start=()=>env.roamStart222({bid:380,owner219:owner,berry222:true,title:'拉帝亚斯'},uids);
 assert(start());await env.roamTick222();assert.equal(eats,1);
 await env.roamTick222();assert.equal(eats,1);assert.deepEqual(visits,[[31,'hoenn','switch']]);
 await env.roamTick222();assert.equal(visits.length,1);
 live.roam.at[380].ch=38;mutate=true;await env.roamTick222();assert.equal(visits.length,1);
 lock=true;await env.roamTick222();assert.equal(visits.length,1);lock=false;
 await env.roamTick222();assert.deepEqual(visits.at(-1),[39,'hoenn','switch']);
 live.adv.nodes=[{type:'wild'}];await env.roamTick222();assert.deepEqual(visits.at(-1),[39,'hoenn','restart']);
 const count=visits.length;
 live.adv.battle={roam:380};await env.roamTick222();assert.equal(visits.length,count);
 live.adv.battle=null;live.adv.node=1;live.adv.pending={};await env.roamTick222();assert.equal(visits.length,count);
 live.adv.pending=null;clock+=9*3600000;live.roam.at[380].until=clock+60000;live.items={};
 const send=env.wlClickMapChapter;
 env.wlClickMapChapter=async()=>{visits.push('delayed');return {ok:true}};
 await env.roamTick222();assert(env.roamJob222);assert.equal(visits.at(-1),'delayed');
 clock+=5000;await env.roamTick222();assert.equal(visits.length,count+1);
 live.roam.at[380].ch=32;env.wlClickMapChapter=send;await env.roamTick222();
 assert.deepEqual(visits.at(-1),[32,'hoenn','switch']);
 live.roam.caught=[380];await env.roamTick222();assert.equal(env.roamJob222,null);
 clock=now;live=state();ack=false;assert(start());await env.roamTick222();assert.equal(eats,2);
 await env.roamTick222();assert.equal(eats,2);clock+=13000;await env.roamTick222();assert.equal(env.roamJob222,null);assert.equal(eats,2);
 live=state();clock=now;assert(start());live.trainer.id=99;await env.roamTick222();assert.equal(env.roamJob222,null);
 console.log('PASS native tracker: acknowledgement, no duplicate berry, stale map abort, shiny lease, same-map restart, capture and account stop');
}
trackTest().catch(e=>{console.error(e);process.exitCode=1});
