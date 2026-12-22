const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync(__dirname+'/game.js','utf8');
const code=source.slice(source.indexOf('const PERF='),source.indexOf('const onWin='));
let seq=0,active=new Map(),listeners={},records=[],values={},now=0;
class FakeDate extends Date { static now(){ return now; } }
class MO{constructor(cb){this.cb=cb;this.active=false}observe(){this.active=true}disconnect(){this.active=false}}
const root={classList:{toggle(name,enabled){assert.equal(name,'pcp-night');this.night=enabled}},dataset:{pcpInst:'x'}};
const context={document:{documentElement:root,hidden:false},Date:FakeDate,Math,Number,Map,Set,performance:{now:()=>0},localStorage:{getItem:k=>values[k]||null,setItem:(k,v)=>values[k]=v},globalThis:null,CustomEvent:class{constructor(type,x){this.type=type;this.detail=x.detail}},MutationObserver:MO};
const W=context.window={MutationObserver:MO,setInterval:(fn)=>{let id=++seq;active.set(id,fn);return id},clearInterval:id=>active.delete(id),setTimeout:(fn)=>{let id=++seq;active.set(id,fn);return id},clearTimeout:id=>active.delete(id),requestAnimationFrame:(fn)=>{let id=++seq;active.set(id,fn);return id},cancelAnimationFrame:id=>active.delete(id),dispatchEvent:e=>records.push(e),__pcpCloseForPause:()=>{}};
context.globalThis=context;context.chrome={runtime:{id:'valid'},storage:{local:{set:x=>Object.assign(values,x)}}};context.dead=()=>false;
const test=`${code}
let runs=0;const id=setInterval(()=>runs++,100);const observer=new MutationObserver(()=>runs++);observer.observe({},{});
if(activeSize()!==0||observer.mo.active)throw Error('closed must have no scheduled jobs or observers');
setPanelActive(true);if(activeSize()!==1||!observer.mo.active)throw Error('open must start work');
fire();if(runs!==1)throw Error('open timer did not run');
setTimeout(()=>runs++,100);requestAnimationFrame(()=>runs++);setPaused(true);
if(activeSize()!==0||observer.mo.active||!window.__pcpPaused())throw Error('pause did not cancel work');
if(stored()!==true)throw Error('pause not persisted');
setPaused(false);if(activeSize()!==1||!observer.mo.active)throw Error('resume failed');
fire();if(runs!==2)throw Error('resume timer did not run');
setPanelActive(false);if(activeSize()!==0||observer.mo.active)throw Error('closing did not stop work');
let refreshes=0;const hud=hudInterval(()=>refreshes++,100);fire();
if(refreshes!==1||runs!==2||observer.mo.active)throw Error('only HUD should run while closed');
clearInterval(hud);if(activeSize())throw Error('HUD scheduler leaked');
`;
context.activeSize=()=>active.size;context.fire=()=>{now+=1000;[...active.values()].forEach(f=>f())};context.stored=()=>values.pcpPaused;
vm.runInNewContext(test,context);assert(records.some(x=>x.type==='pcp-pause'&&x.detail===true));
// Update/resume are the only permitted clicks and are exercised by test-night-058.
const updateStart=code.indexOf('function checkGameUpdate('),timersStart=code.indexOf('const timers=');
assert(updateStart>=0&&timersStart>updateStart);
assert.deepEqual(code.slice(updateStart,timersStart).match(/\w+\.click\(\)/g),['button.click()','go.click()']);
assert(!(code.slice(0,updateStart)+code.slice(timersStart)).includes('.click()'),'scheduler must not click game controls');
console.log('PASS: closed/open/pause/resume cancels timers, animation frames and observers; pause persists; no scheduler clicks');
