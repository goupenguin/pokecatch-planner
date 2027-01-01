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
 const node=()=>({style:{},dataset:{},firstChild:{nextElementSibling:{}},lastChild:{setAttribute(){},removeAttribute(){}},insertBefore(){},remove(){this.removed=true}});
 const line={prepend(){},querySelector(){}},document={querySelector:()=>line,createElement:node};
 const win={};
 const fx=new Function('document','window','parsedSave','getRules','loadDataOnce','Date',
 "let tickBoss441,boss201,mini201,hadZone201,FSIG,paused=false,pace845;const MEM={},MEMSUB=[],conflict103=()=>false,tabOwner={};const checkReceipt677=()=>{};const syncInFlight578=()=>false,qs588=selector=>document.querySelector(selector),snapshot20=()=>true,navigator={onLine:true},encounter201=()=>null,legName=()=> 'test',pctL=()=> '10%',clockText441=()=> 'timer';"+
 part('  function bossWindow445(','  function legLines(')+part('  let rules441=','  for(const event of [\'pcp-save-ready\'').replace('rules=LIVE||','rules=getRules()||')+
 'return ()=>{bossLive201();return [boss201?.firstChild.nextElementSibling.textContent,timer441?.textContent]}')(document,win,()=>S,()=>LIVE,()=>{loads++;return new Promise(()=>{})},{now:()=>start});
 const good=fx();assert.match(good[0],/异色率/);assert.equal(good[1],'timer');
 win.__pcpFarm=[{chapter445:true},{other:true}];
 S={...S,lastTick:undefined};
 const pending=fx();assert.match(pending[0],/待同步/);assert(!pending[0].includes('%')&&!pending[1]);
 assert.deepEqual(win.__pcpFarm,[{other:true}]);
 LIVE=null;S={...S,lastTick:start};assert.match(fx()[0],/待同步/);assert.equal(loads,1);
}
// The separate offline replay was retired in HUD782. Its last assertions
// remain in the history at 20fce28f. This test exercises current HUD state.
hud();
console.log('PASS weather window, missing timestamp, HUD expiry and recovery');
