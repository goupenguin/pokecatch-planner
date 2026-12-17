const assert=require('assert');
const fs=require('fs');
const vm=require('vm');
let now=1000, count=100, reads=0, updates=0, interval, logCallback;
const line={style:{},textContent:'',setAttribute(){},remove(){this.removed=true}};
const log={isConnected:true}, bar={dataset:{},appendChild(x){this.child=x}};
const doc={documentElement:{dataset:{pcpInst:'instance'},appendChild(){}},hidden:false,
  querySelector(q){return q==='[data-pcp=minbar]'?bar:q==='#screen-adventure.active #arena'?{}:null},
  getElementById(id){return id==='battle-log'?log:null},createElement(tag){return tag==='style'?{setAttribute(){},remove(){}}:line}};
class Observer{constructor(cb){logCallback=cb}observe(target,options){assert.strictEqual(target,log);assert.deepStrictEqual(JSON.parse(JSON.stringify(options)),{childList:true})}disconnect(){}}
const ctx={document:doc,window:{__pcpPerf:{lastMs:7,hudMs:3},__pcpFastSave(keys){reads++;assert.deepStrictEqual(Array.from(keys),['stats']);return {stats:{battles:count}}}},
  MutationObserver:Observer,performance:{now:()=>now},Date:{now:()=>now},Number,Math,
  setInterval(fn,ms){assert.strictEqual(ms,2000);interval=fn;return 1},clearInterval(){},
  console};
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'hud-perf.js'),'utf8'),ctx);
assert(bar.child===line);const originalInterval=interval;vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'hud-perf.js'),'utf8'),ctx);assert.strictEqual(interval,originalInterval,'duplicate injection must not add a timer');assert(line.textContent.includes('FPSN/A'));assert(line.textContent.includes('3/7ms'));
now=2000;logCallback();now=3000;logCallback();interval();assert(line.textContent.includes('1.0'));
now=12000;interval();assert.strictEqual(line.style.color,'#ffdc67');
now=16000;interval();assert.strictEqual(line.style.color,'#ff7777');
count=102;now=21000;interval();assert(line.textContent.includes('6.0'));
const before=reads;for(let i=0;i<5000;i++){now++;logCallback()}assert.strictEqual(reads,before,'battle log changes must not read saves');
doc.hidden=true;interval();doc.hidden=false;now+=2000;interval();assert(!line.textContent.includes('15.0'));
doc.documentElement.dataset.pcpInst='new';interval();assert(line.removed);
console.log('W7 HUD telemetry checks passed');
const line2={style:{},textContent:'',setAttribute(){},remove(){}};
const bar2={dataset:{},appendChild(x){this.child=x}};
const doc2={...doc,documentElement:{dataset:{pcpInst:'second'},appendChild(){}},hidden:false,
  querySelector(q){return q==='[data-pcp=minbar]'?bar2:q==='#screen-adventure.active #arena'?{}:null},
  createElement(tag){return tag==='style'?{setAttribute(){},remove(){}}:line2}};
let rafCb, longCb, tick2;
class LongObserver{constructor(cb){longCb=cb}observe(){}disconnect(){}}
const ctx2={...ctx,document:doc2,PerformanceObserver:LongObserver,
  requestAnimationFrame(cb){rafCb=cb;return 1},cancelAnimationFrame(){},
  setInterval(fn){tick2=fn;return 1}};
now=50000;vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'hud-perf.js'),'utf8'),ctx2);
for(let i=0;i<=60;i++){const fn=rafCb;fn(i*17+1)}
longCb({getEntries:()=>[{duration:125}]});tick2();
assert(line2.textContent.includes('FPS59'));assert(line2.textContent.includes('125ms'));
now+=31000;tick2();assert(!line2.textContent.includes('125ms'));
console.log('W7 FPS and long-task sampling checks passed');
const manifest=JSON.parse(fs.readFileSync(require('path').join(__dirname,'manifest.json'),'utf8'));
assert(manifest.content_scripts.some(c=>c.js.includes('hud-perf.js')));
const bg=fs.readFileSync(require('path').join(__dirname,'bg.js'),'utf8');
const reinject=vm.runInNewContext(bg.slice(bg.indexOf('function gameFiles200('),bg.indexOf('const pendingTabs200='))+';gameFiles200');
assert(reinject(manifest).includes('hud-perf.js'));
assert.deepStrictEqual(reinject(manifest),manifest.content_scripts[0].js);
console.log('W7 HUD load and reinjection checks passed');
