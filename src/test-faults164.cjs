'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.self=global;require('./core.js');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const part=(start,end)=>game.slice(game.indexOf(start),game.indexOf(end,game.indexOf(start)));
const code=part('  const same8=','  function show8()')+part('  async function batch8(action)','  function mount8(');
async function attempt(fault){
  const day=PCP.ugDate(),u={day,sent:8,extra:3,best:150,used:{},slots:[],next:['flooded','ancient','dark','galleries']};
  const raw={trainer:{id:11,since:101},under:u,adv:{unlocked:101,chapter:101},mons:[1,2,3,4,5,6].map(uid=>({id:uid,uid,level:100})),eventTeams:{'under:0':[1,2,3],'under:1':[4,5,6]}};
  const snap=PCP.slim(raw),owner=PCP.ugOwner(snap);
  const rows=[0,1].map(bay=>({bay,b:u.next[bay],start:150,ids:raw.eventTeams['under:'+bay].slice(),team:raw.eventTeams['under:'+bay].slice()}));
  const job={owner,day,rows,done:0,sent:8,goal:PCP.ugGoal(snap),prepared:true};
  let clock=0,deliver=0,clicks=[],released=0,shiny=false;
  const save=(bay)=>{
    const r=rows[bay];
    u.slots.push({bay,from:fault==='floor'?1:150,theme:r.b,start:Date.now(),end:Date.now()+600000,mons:r.team.map(uid=>({uid,id:uid,level:100}))});
    u.sent++;if(fault==='dupe')u.sent++;
    if(fault==='taken')u.used[5]=1;
    if(fault==='owner')raw.trainer.id++;
    if(fault==='newday')u.day='tomorrow';
    if(fault==='shiny')shiny=true;
    if(fault==='offline')ctx.navigator.onLine=false;
    if(fault==='stop')ctx.stopped8=true;
    if(fault==='hidden')ctx.document.hidden=true;
    if(fault==='conflict')ctx.collision=true;
    if(fault==='changed')raw.eventTeams['under:1'].reverse();
  };
  const bays=rows.map(({bay,b})=>{
    const btn={isConnected:true,click(){clicks.push(bay);if(!bay&&fault==='late')deliver=clock+14900;else if(fault!=='timeout')save(bay)}};
    return {querySelector:q=>q.includes('data-ug-go')?btn:q.includes('ug-from')?{value:'150'}:{textContent:b}};
  });
  const ctx={onWin(){},control20:{wait:ms=>new Promise(r=>ctx.setTimeout(()=>r(true),ms))},mapActions:{confirmLease20:x=>x===true},PCP,ticket8:job,ugPinned8:job,busy8:false,stopped8:false,paused:false,pureAFK:false,offer8:null,dead:()=>false,ugActive:()=>true,
    navigator:{onLine:true},tabOwner:{tick:()=>true},saveSnapshot:snap,ugPreference:undefined,names:Object.fromEntries(u.next.map(x=>[x,x])),
    program8(){},undergroundSnap106:s=>s,rawSave:()=>JSON.stringify(raw),conflict103:()=>ctx.collision,conflictMsg103:'collision',
    window:{__pcpWildLockOn:()=>shiny,__pcpWildHandoff:()=>({yield:shiny})},document:{hidden:false,querySelector(q){
      const m=q.match(/data-bay="(\d+)"/);return m&&!u.slots.some(x=>x.bay===+m[1])?bays[+m[1]]:null;
    }},Date:{now:()=>clock},setTimeout(fn,ms){clock+=ms;if(deliver&&clock>=deliver){deliver=0;save(0)}fn()},
    show8(){},autoTake:()=>true,autoFree(){released++},offerSave(){},refreshBays(){},note8:'',localDayPlan:null,ugRouteSig:''};
  if(fault==='pre')u.used[5]=1;
  vm.runInNewContext(code,ctx);
  await Promise.all([ctx.batch8('send'),ctx.batch8('send')]);
  assert.deepEqual(clicks,fault==='pre'?[]:['ok','late'].includes(fault)?[0,1]:[0],fault+' '+ctx.note8);
  assert(!ctx.busy8&&released===1);assert.equal(ctx.ticket8,null);
  if(fault==='timeout')assert.match(ctx.note8,/未自动重试/);
}
(async()=>{
 const cases=['ok','pre','late','timeout','floor','dupe','taken','owner','newday','shiny','offline','stop','hidden','conflict','changed'];
 for(const f of cases)await attempt(f);
 console.log('PASS underground simultaneous confirms, delayed receipt, no retry, occupied, interruption',cases.length);
})().catch(e=>{console.error(e);process.exitCode=1});
