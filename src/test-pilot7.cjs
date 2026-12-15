// Offline controller checks, with the page and timer replaced by test doubles.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
global.self=global;require('./core');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const src=game.slice(game.indexOf('// Explicitly started per-tab sessions'),game.indexOf('async function travelToChapter'));
const mons=[1,4,7,25,151,147,150].map((id,i)=>({uid:'u'+i,id,level:i===0||i===1?100:5,rank:1}));
const s=PCP.slim({trainer:{id:'a',since:1},wildN:1,adv:{chapter:1,unlocked:30},team:mons.slice(0,6).map(x=>x.uid),mons});
const owner=PCP.ugOwner(s),start={owner,hours:8,action:'start',rotate:true,cap:1000};
let time=1700000000000,saved,changes=0;
const ctx={PCP,saveSnapshot:s,Date:{now:()=>time},onWin(){},sessionStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},
 fr:null,tabOwner:{tick:()=>true},wildFresh:()=>true,dead:()=>false,paused:false,pureAFK:false,navigator:{onLine:true},
 document:{hidden:false,querySelector:()=>null},wildLock:null,huntBusy:false,hunt:null,wildNav:false,wildData:{},AUTO:{},
 PCC:{storyRoster:x=>({pool:x.mons}),teamLegal:()=>true,BOSSRULE:{}},pilotTeam7:async team=>{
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
 console.log('pilot ok',maps.length);
})().catch(e=>{console.error(e);process.exitCode=1});
