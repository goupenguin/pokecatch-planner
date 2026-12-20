// Offline controller checks, with the page and timer replaced by test doubles.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
global.self=global;require('./core');require('./calc');require('./farm150');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const src=game.slice(game.indexOf('// Explicitly started per-tab sessions'),game.indexOf('async function travelToChapter'));
const mons=[1,4,7,25,151,147,150].map((id,i)=>({uid:'u'+i,id,level:i===0||i===1?100:5,rank:1}));
const s=PCP.slim({trainer:{id:'a',since:1},wildN:1,adv:{chapter:1,unlocked:30},team:mons.slice(0,6).map(x=>x.uid),mons});
const owner=PCP.ugOwner(s),start={owner,hours:8,action:'start',rotate:true,cap:1000};
let time=1700000000000,saved,changes=0;
const ctx={readQueue87:()=>[],pending105:null,conflict103:()=>false,window:{addEventListener(){}},stoneBusy106:()=>false,mapActions:{},PCP,saveSnapshot:s,Date:{now:()=>time},onWin(){},sessionStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},
 fr:null,tabOwner:{tick:()=>true},wildFresh:()=>true,dead:()=>false,paused:false,pureAFK:false,navigator:{onLine:true},
 document:{addEventListener(){},getElementById:()=>null,hidden:false,querySelector:()=>null},wildLock:null,huntBusy:false,hunt:null,wildNav:false,wildData:{},AUTO:{},
 PCC,PCFarm150,loadDataOnce:async k=>require('./data/'+k+'.json'),pilotTeam7:async team=>{
   changes++;assert.equal(team[0].u,'u0');assert.equal(team[1].u,'u6');return {ok:true};
 }};
vm.createContext(ctx);
vm.runInContext(src+';this.get=()=>pilot7;',ctx);
(async()=>{
 ctx.pilotCommand7({...start,owner:'x'});assert(!ctx.get());
 ctx.pilotCommand7(start);assert.equal(ctx.get().cap,99);
 ctx.pilotHuman7({isTrusted:true});await ctx.pilotTick7();assert.equal(changes,0);
 time+=91000;ctx.document.hidden=true;await ctx.pilotTick7();assert.equal(changes,0);
 ctx.document.hidden=false;time+=5000;await ctx.pilotTick7();assert.equal(changes,1);
 time+=5000;ctx.saveSnapshot={...s,seed:{since:7,id:'b'}};await ctx.pilotTick7();assert(!ctx.get().on);
 ctx.saveSnapshot=s;ctx.pilotCommand7({...start,cap:0});assert.equal(ctx.get().cap,0);
 time+=28801000;await ctx.pilotTick7();assert(!ctx.get().on);
 const night={...start,back:true,flash:true,lines:[96,89,83,77,71,65],cap:3};
 ctx.pilotCommand7(night);
 const current=ctx.get();
 assert.equal(current.end-current.start,28800000);
 assert(current.rotate&&current.flash&&current.back&&!current.mega&&current.cap===3);
 assert.deepEqual(current.lines,night.lines);
 current.used=2;ctx.pilotCommand7(night);assert.equal(ctx.get().used,2);
 ctx.pilotSave7();
 const resumed={...ctx};vm.createContext(resumed);vm.runInContext(src+';this.get=()=>pilot7;',resumed);
 assert(!resumed.get().on&&resumed.get().interrupted);
 resumed.pilotCommand7({action:'resume',owner:'other'});assert(!resumed.get().on);
 resumed.pilotCommand7({action:'resume',owner});
 assert(resumed.get().on&&resumed.get().used===2&&resumed.get().end===current.end);
 resumed.pilotCommand7({action:'stop',owner});resumed.pilotCommand7({action:'resume',owner});
 assert(!resumed.get().on);
 ctx.pilotCommand7({action:'stop',owner});assert(!ctx.get().on);
 ctx.pilotCommand7({...night,lines:[1]});assert(!ctx.get().on);
 ctx.navigator.onLine=false;ctx.pilotCommand7(night);assert(!ctx.get().on);
 const h=PCP.audit7(s,null,time);
 h.events.push({kind:'story',ch:30,t:time});
 assert.equal(PCP.audit7({...s,story:{unlocked:31}},h,time+300001).events[0].closed,'cleared');
 assert.equal(PCP.audit7({...s,seed:{since:7,id:'b'}},h,time).events.length,0);
 const maps=PCP.routes7(s,require('./data/wild.json'),require('./data/live.json'),require('./data/wx.json'),time);
 assert(maps.length&&maps.every((m,i)=>m.ci<=30&&m.per100>0&&(!i||m.per100<=maps[i-1].per100)));
 const days=[1,2].map(ci=>({ci,wild:30,ms:600000,xp:ci*200,gold:ci*100}));
 const cycle={tasks:['mega','dex','xp','resources'],home:1,minutes:15,start:time,end:time+86400000};
 const choose=(n,stones=[],atlas=[])=>PCP.next83(cycle,s,days,stones,atlas,time+n*900000);
 assert.equal(choose(0,[{ci:31,per100:2},{ci:3,per100:1}]).ci,3);
 assert.equal(choose(0,[],[{ci:4,expected:2}]).task,'dex');
 assert.equal(choose(1).task,'xp');assert.equal(choose(2).ci,2);
 assert.equal(choose(3).task,'resources');assert.equal(choose(4,[{ci:7,per100:1}]).ci,7);
 const visits=[];
 Object.assign(ctx,{wildData:require('./data/wild.json'),loadDataOnce:async k=>require('./data/'+k+'.json'),
   travelToChapter:async(ci,allowed)=>{assert(allowed());visits.push(ci)},
   parsedSave:()=>({adv:{chapter:visits.at(-1)}}),navigator:{onLine:true}});
 ctx.pilotCommand7({...start,objective:'auto',tasks:['xp','dex'],minutes:15,cap:0,rotate:false,farm:3});
 await ctx.pilotTick7();assert.deepEqual(visits,[3]);
 const running=ctx.get();ctx.pilotSave7();
 const reload={...ctx};vm.createContext(reload);vm.runInContext(src+';this.get=()=>pilot7;',reload);
 assert(reload.get().on&&reload.get().end===running.end&&reload.get().cap===0);
 time+=901000;reload.wildLock={};reload.wildLockRec={status:'free',wait:1};
 reload.saveSnapshot={...s,wildPace:{at:time,ms:4000}};
 await reload.pilotTick7();assert.equal(visits.length,1);
 time+=5100;reload.wildLockRec.wait=300;
 await reload.pilotTick7();assert.equal(reload.get().plan.task,'dex');
 reload.pilotCommand7({action:'stop',owner});assert(!reload.get().on);
 console.log('pilot ok',maps.length);
})().catch(e=>{console.error(e);process.exitCode=1});
