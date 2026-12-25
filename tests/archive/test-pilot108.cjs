// Deterministic clock, no live save, browser login, wall-clock waits, or network.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const game=fs.readFileSync(process.argv[2]||__dirname+'/game.js','utf8');
function part(start,end){
  const a=game.indexOf(start),b=game.indexOf(end,a+start.length);
  assert(a>=0&&b>a,start);return game.slice(a,b);
}
const source=part('function wildDomGuard207','// Shared by foreground actions')+part('function routeSession108(){','mapActions={idleTick:')+
  part('function pilotLive7(){','function pilotStop7(')+
  part('async function wlClickMapChapter(','async function selectChapter108(')+
  'this.flow=window.__pcpFlow108;this.current=()=>pending105;';
const start=Date.parse('2026-12-15T22:00:00+08:00');
function tab(store=new Map(),time=start){
  const events={},moves=[],s={seed:{id:7},story:{chapter:44,unlocked:101},rst:{ch:44},adv:{chapter:44,node:8}};
  const ctx={PCFarm150:{home164:()=>({ci:101,reason:"测试普通空闲",until:ctx.now+60000,day:1,h:12})},s,now:time,events,store,moves,sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
    Date:class extends Date{static now(){return ctx.now}},window:{},onWin:(name,f)=>events[name]=f,
    navigator:{onLine:true},document:{hidden:false,querySelector:q=>q==='#screen-adventure.active'},
    PCP:{ugDate:()=>1,wildPhaseAt:()=>"day",ugOwner:x=>x?.seed?.id},saveSnapshot:s,saveObject:s,saveApplied:1,saveSequence:1,saveBusy:false,rawSave:()=>'{"s":1}',saveRaw:'{"s":1}',wildLockRec:null,roamJob222:null,tabOwner:{tick:()=>!ctx.other},
    queueReady:true,paused:false,pureAFK:false,dead:()=>false,conflict103:()=>!!ctx.conflict,wildFresh:()=>!ctx.stale,
    pilotLast7:1,pilotUntil7:0,pilotBusy7:false,pilot7:{on:true,objective:'auto',owner:7,end:start+8*3600000},
    travelling:false,wildLock:null,hunt:null,huntBusy:false,wildNav:false,wlLastTickSig:'init',wlHandoffSig:'init',
    offerSave:()=>{},AUTO:{who:'travel',until:time+15000},resumes:[],
    wildLockTick:()=>{if(ctx.wildLock?.expired){ctx.wildLock=null;ctx.home105('本期已结束')}},
    selectChapter108:async(to,reg,kind,valid,park,zone,team,request)=>{
      if(ctx.before)ctx.before();
      if(!valid('final'))return {ok:false,aborted:true};
      request.sent();moves.push(to);return {ok:true}
    },
    travelToChapter:async(to,valid)=>{if(!valid())return false;moves.push(to);return true}
  };
  ctx.window.__pcpResetTicket108=()=>ctx.job;
  ctx.window.__pcpStopReset=()=>{ctx.job=null;ctx.cancel105()};
  ctx.window.__pcpAutoResetState=()=>({on:!!ctx.job});
  ctx.window.__pcpResume105=(resume,detail)=>{ctx.resumes.push(resume);ctx.cancel105();ctx.job={resume,owner:7,detail};ctx.flow.keep(ctx.job);return true};
  vm.runInNewContext(source,ctx);
  ctx.jump=ms=>{ctx.now+=ms;ctx.flow.pulse();ctx.idleTick105()};
  ctx.switch=to=>{ctx.AUTO.until=ctx.now+15000;return ctx.wlClickMapChapter(to,'kanto','switch',()=>true)};
  return ctx;
}
const job=()=>({owner:7,resume:'houndoominite',detail:{kind:'drop',base:[['houndoominite',0,0]]}});
async function replay(){
  let t=tab();t.job=job();t.flow.keep(t.job);
  // 8h simulation, advancing by one second. Hold the stone task across sleep,
  // reconnect, reload with an expired slot and a conflicting save dialog.
  const totals={restore:0,hours:0};
  for(let sec=0;sec<=8*3600;sec++){
    t.now=start+sec*1000;
    if(sec===1200){t.document.hidden=true;t.events.visibilitychange();t.events.pagehide()}
    if(sec===2100){t.document.hidden=false;t.stale=true;t.events.visibilitychange()}
    if(sec===2105)t.stale=false;
    if(sec===6200){t.navigator.onLine=false;t.events.offline()}
    if(sec===7600){t.navigator.onLine=true;t.events.online();t.conflict=true}
    if(sec===7650)t.conflict=false;
    if(sec===9000){
      totals.restore+=t.resumes.length;t=tab(t.store,t.now);t.queueReady=false;
      t.wildLock={expired:true};t.wildLockRec={status:'near'};
    }
    if(sec===9005)t.queueReady=true;
    if(sec===17000){t.other=true;t.document.hidden=true;t.events.visibilitychange()}
    if(sec===17300){t.document.hidden=false;t.events.visibilitychange()}
    if(sec===17305)t.other=false;
    if(sec===20999){t.home105('预约闪光优先',t.job.resume,t.job.detail);t.job=null;t.wildLock={};t.wildLockRec={status:'near'}}
    if(sec===21100){t.wildLock=null;t.home105('闪光已捕获')}
    if(sec%3600===0)t.pilot7.nextMap=t.now+90000;
    t.flow.pulse();t.idleTick105();
    if(sec%3600===0&&t.pilot7.nextMap===0)totals.hours++;
    assert(!t.pilotReady7(),'pilot raced a stone task at second '+sec);
    assert(!t.moves.length,'unexpected cave travel at second '+sec);
  }
  totals.restore+=t.resumes.length;
  assert.equal(totals.restore,5);assert.equal(totals.hours,8);
  assert(!t.pilotLive7());
  t.job=null;t.flow.keep(null);t.home105('刷石完成');t.jump(5000);t.jump(5000);assert.deepEqual(t.moves,[101]);
  console.log('PASS 28,801 one-second ticks across midnight, 5 restores, no conflicting dispatch, one idle return');
}
async function receipts(){
  let t=tab();t.AUTO.reason108='手动刷石';assert((await t.switch(53)).ok);
  assert.equal(t.flow.history(7)[0].outcome,'等待存档确认');
  t=tab(t.store,t.now+1000);
  assert(!(await t.switch(53)).ok);assert.deepEqual(t.moves,[]);
  t.s.story.chapter=t.s.adv.chapter=53;t.jump(1000);
  assert.equal(t.flow.history(7)[0].outcome,'已确认');assert.equal(t.flow.history(7)[0].reason,'手动刷石');
  assert.equal(t.flow.history(22).length,0);
  t.before=()=>{t.events.offline();t.events.online()};assert(!(await t.switch(54)).ok);
  assert.equal(t.flow.history(7)[0].outcome,'已取消');
  t.before=null;assert((await t.switch(55)).ok);t.jump(9100);
  assert.equal(t.flow.history(7)[0].outcome,'未确认');
  for(let i=0;i<50;i++){await t.switch(40+i);t.jump(9000)}
  assert.equal(t.flow.history(7).length,16);assert.equal(JSON.parse(t.store.get('pcp-route-108')).history.length,32);
  for(const why of ['pause','owner','expiry','manual']){
    const x=tab();x.job=job();x.flow.suspend();
    if(why==='pause')x.events['pcp-pause']({detail:true});
    if(why==='owner')x.s.seed.id=43;
    if(why==='expiry')x.now+=8*3600000+5;
    if(why==='manual')x.events.pointerdown({isTrusted:true,target:{closest:()=>true}});
    x.jump(6000);x.jump(6000);assert.deepEqual(x.resumes,[],why);assert.deepEqual(x.moves,[],why);
  }
  console.log('PASS duplicate suppression across reload, receipt states and limits, account isolation, ticket expiry and explicit cancellation');
}
(async()=>{await replay();await receipts()})().catch(e=>{console.error(e);process.exitCode=1});
