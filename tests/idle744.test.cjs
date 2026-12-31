'use strict';
// Replay the real iframe notification throttle and scheduler using one clock.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
require('../chrome/idle416.js');
const src=fs.readFileSync('chrome/glue.js','utf8').replaceAll('\r\n','\n');
const begin=src.indexOf('let lastInput='),end=src.indexOf('\n}\n// srcdoc',begin);
assert(begin>0&&end>begin);
const {create,AFTER}=PCPIdle416;
const timers=new Map(),actions=[],events={},signals=[];
let time=0,seq=0;
const now=()=>time,clear=k=>timers.delete(k);
const schedule=(fn,ms)=>{timers.set(++seq,{fn,at:time+ms});return seq};
const q=create({schedule,clear,now,allow:()=>true,snapshot:()=>({cycle:'same'}),
 jobs:[{kind:'test',prepare:()=>({key:'run'}),run(item,signal){
   actions.push(['start',time]);
   return new Promise(resolve=>signal.addEventListener('abort',()=>{actions.push(['stop',time]);resolve(false)},{once:true}));
 }}]});
function advance(ms){
 const stop=time+ms;
 for(let i=0;i<20;i++){
   const first=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
   if(!first||first[1].at>stop){time=stop;return}
   const [k,{at,fn}]=first;time=at;timers.delete(k);fn();
 }
 assert.fail('unexpected polling');
}
const frame={document:{hidden:false},performance:{now},setTimeout:schedule,clearTimeout:clear,
 host:'offline',PCP_TK:'fixture',addEventListener:(type,fn)=>events[type]=fn,
 parent:{postMessage:m=>{
   assert.deepEqual(Object.keys(m).sort(),['age','pcp','tk']);
   assert.equal(m.pcp,'panel-input707');
   signals.push([time,m.age]);q.input(m.age);
 }}};
frame.window=frame;
vm.runInNewContext(src.slice(begin,end),frame);
const trusted={isTrusted:true};
advance(AFTER-1);assert.deepEqual(actions,[]);advance(1);
events.pointerdown(trusted);
assert.deepEqual(actions,[['start',600000],['stop',600000]]);
// Continuous movement must not cause hundreds of queued callbacks. The
// last event lands 780 ms after the first, then the screen goes quiet.
for(let i=0;i<780;i++){advance(1);events.pointermove(trusted)}
assert.equal(signals.length,1);assert.equal(timers.size,2);
advance(220);assert.deepEqual(signals.at(-1),[601000,220]);
assert.equal(timers.size,1);
advance(AFTER-221);assert.equal(actions.length,2);
advance(1);assert.deepEqual(actions.at(-1),['start',1200780]);
events.keydown(trusted);
advance(200);events.wheel(trusted);
advance(500);q.input();const last=time;
advance(300);assert.equal(timers.size,1);
advance(AFTER-301);assert.equal(q.state().running,'');
advance(1);assert.deepEqual(actions.at(-1),['start',last+AFTER]);
const count=signals.length;
events.touchmove({isTrusted:false});frame.document.hidden=true;events.keydown(trusted);
assert.equal(signals.length,count);assert.equal(q.state().running,'test');
q.stop();assert.equal(timers.size,0);
console.log('PASS IDLE744 599999/600000, immediate stop, 780 moves → 2 messages, newer game input wins, no polling');
