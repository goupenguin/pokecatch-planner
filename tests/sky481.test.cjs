'use strict';
// Synthetic states only. Test the shipped source.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const game=fs.readFileSync('chrome/game.js','utf8');
new vm.Script(game);
const part=(a,b)=>{const x=game.indexOf(a),y=game.indexOf(b,x+1);assert(x>=0&&y>x,a);return game.slice(x,y)};
global.self=global;
require('../chrome/core.js');require('../chrome/calc.js');require('../chrome/reminders.js');
const data=require('../chrome/data/live.json'),rule=data.raids.find(r=>r.when),key=rule.key;
const hour=3600000;
let off=Date.parse('2026-12-22T13:00:00+08:00');
while(!(PCP.raidHour445(key,off-1000)&&!PCP.raidHour445(key,off)))off+=24*hour;
const start=off-1000;
const adv={zone:{mch:key},battle:{megaRaid:key,enemies:[{id:rule.mega}]}};
const windowFor=new Function(part('  function bossWindow445(','  function legLines(')+'return bossWindow445')();
assert(PCP.raidHour445(key,start)&&!PCP.raidHour445(key,off));
assert.equal(windowFor({adv,lastTick:start},rule,start).end,off);
for(const lastTick of [undefined,0,-1,NaN,'1',1.2]){
 const missing=windowFor({adv,lastTick},rule,start);
 assert(missing.pending&&missing.stale&&!missing.end);
 assert.deepEqual(windowFor({adv,lastTick},rule,off),{stale:true});
}
assert(windowFor({adv,lastTick:start},null,start).pending);
assert(windowFor({adv,lastTick:start-hour},rule,start).stale);
assert(windowFor({adv,lastTick:start},{...rule,key:'wrong'},start).stale);
assert(windowFor({adv,lastTick:start},{...rule,mega:1},start).stale);
function hud(){
 let S={adv,lastTick:start,mega:{},trainer:{}},LIVE=data,loads=0;
 const node=()=>({style:{},dataset:{},firstChild:{},lastChild:{setAttribute(){},removeAttribute(){}},insertBefore(){},remove(){this.removed=true}});
 const line={prepend(){},querySelector(){}},document={querySelector:()=>line,createElement:node};
 const win={};
 const fx=new Function('document','window','parsedSave','getRules','loadDataOnce','Date',
 "let away306,tickBoss441,boss201,mini201,hadZone201,FSIG,paused=false;const checkReceipt677=()=>{};const syncInFlight578=()=>false,qs588=selector=>document.querySelector(selector),snapshot20=()=>true,navigator={onLine:true},encounter201=()=>null,legName=()=> 'test',pctL=()=> '10%',clockText441=()=> 'timer';"+
 part('  function bossWindow445(','  function legLines(')+part('  function drop306(','  function preview312(')+part('  let rules441=','  for(const event of [\'pcp-save-ready\'').replace('rules=LIVE||','rules=getRules()||')+
 'return ()=>{bossLive201();return [boss201?.firstChild.textContent,timer441?.textContent]}')(document,win,()=>S,()=>LIVE,()=>{loads++;return new Promise(()=>{})},{now:()=>start});
 const good=fx();assert.match(good[0],/异色率/);assert.equal(good[1],'timer');
 win.__pcpFarm=[{chapter445:true},{other:true}];
 S={...S,lastTick:undefined};
 const pending=fx();assert.match(pending[0],/待同步/);assert(!pending[0].includes('%')&&!pending[1]);
 assert.deepEqual(win.__pcpFarm,[{other:true}]);
 LIVE=null;S={...S,lastTick:start};assert.match(fx()[0],/待同步/);assert.equal(loads,1);
}
async function replay(){
 const job={summary:{},duration:{value:'5'},el:{remove(){this.removed=true}}},workers=[],doc={hidden:false};
 const create=async()=>{const w={terminate(){this.dead=true},postMessage(m){this.input=m}};workers.push(w);return w};
 const fx=new Function('createPCPWorker','document','away306',
 "let saveRaw,saveSequence=0,saveApplied=0,search310,run685,live690;const rawSave=()=>saveRaw,LEG={},legCnt=()=>({v:0}),replayInput685=(raw,options)=>({raw,...options});"+
 "let tickBoss441,timer441,draw445,end441,label441,boss201,mini201;"+
 part('  function drop306(','  // The official save may be wire-packed.')+part('  function clearBoss201(','  function bossLive201(')+
 'return {preview312,clearBoss201,advance(s){saveRaw=JSON.stringify(s);saveApplied=++saveSequence},reset(){search310=null},search(){search310={until:Date.now()+60000}}}')(create,doc,job);
 const update=async(lastTick,battles=1,id=1,foe='150')=>{
  const s={lastTick,stats:{battles},trainer:{id,since:1}};fx.advance(s);fx.preview312(job,s,{key:'test',foe});await Promise.resolve();
 };
 const reply=(w,start,target=150)=>w.onmessage({data:{target,start,elapsed:500}});
 const text=()=>job.summary.textContent;
 await update(undefined);assert.equal(workers.length,0);assert.match(text(),/待同步/);
 await update(start);assert.equal(workers[0].input.window310,10);
 await update(off);assert.equal(workers.length,2);assert(workers[0].dead);
 reply(workers[0],start);assert.equal(text(),'预测中…');
 reply(workers[1],off);assert.match(text(),/13:00.*1秒抓到/);
 await update(off);assert.match(text(),/抓到/);
 for(let k=1;k<=500;k++)await update(off+k);
 assert.equal(workers.length,2);assert(!text().includes('抓到'));
 await update(off,2);const old=workers.at(-1);
 await update(off+1,2);assert(old.dead);reply(old,off);assert(!text().includes('抓到'));
 await update(off,3);const first=workers.at(-1);
 await update(off,3,2);assert(first.dead);
 await update(off,3,1);reply(first,off);assert.equal(text(),'预测中…');
 const current=workers.at(-1);await update(off,3,1,'151');assert(current.dead);
 reply(current,off);assert.equal(text(),'预测中…');reply(workers.at(-1),off,151);assert.match(text(),/抓到/);
 await update(undefined,3);assert.match(text(),/待同步/);
 await update(off,3,1,'151');const retry=workers.at(-1);
 retry.onmessage({data:{target:151,start:off,elapsed:-1}});assert.match(text(),/等待下一场/);
 await update(off,4);const late=workers.at(-1);
 fx.advance({lastTick:off+1});reply(late,off);assert(!text().includes('抓到'));
 await update(off,5);const interrupted=workers.at(-1);
 fx.search();job.summary.textContent='筛选中';reply(interrupted,off);
 await update(off,6);assert.equal(workers.at(-1),interrupted);assert.equal(text(),'筛选中');
 fx.reset();await update(off,6);const w=workers.at(-1);doc.hidden=true;fx.clearBoss201();
 assert(w.dead&&job.el.removed);const before=text();reply(w,off);assert.equal(text(),before);
 console.log('PASS #59 weather, pending HUD, rollover, 500 updates without restart, identity/target, late packets, search, cleanup');
}
(async()=>{
 hud();await replay();
})().catch(e=>{console.error(e);process.exitCode=1});
