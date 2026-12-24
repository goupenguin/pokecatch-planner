'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('chrome/game.js','utf8');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
let next=0,fire=0,clock=0,reads=0,watches=0;
const timers=new Map(),document={hidden:false,addEventListener(name,cb){assert.equal(name,'visibilitychange');this.changed=cb}};
const window={setInterval(fn,ms){assert.equal(ms,1000);timers.set(++next,fn);return next},clearInterval(id){timers.delete(id)},clearTimeout(){}};
const ctx={window,document,Date:{now:()=>clock},performance:{now:()=>0},PERF:{until:0},paused:false,pureAFK:false,panelActive:false,dead:()=>false,
  watchPeriod:1000,syncWatch(){watches++},offerSave(){reads++},visibleTask:()=>fire++};
const scheduler=part('const timers=new Map(), observers=', 'function setPaused(');
const change=part("document.addEventListener('visibilitychange',()=>{\n  syncWatch();","\nsyncWatch();");
vm.runInNewContext(scheduler+'\n'+change+`
timers.set(1,{key:1,hud:true,repeat:true,next:1000,period:1000,args:[],fn:visibleTask});
startScheduler();`,ctx);
function advance(n){for(let i=0;i<n;i++){clock+=1000;for(const fn of timers.values())fn()}}
advance(1);assert.equal(fire,1);
document.hidden=true;document.changed();assert.equal(timers.size,0);
advance(300);assert.equal(fire,1);assert.equal(reads,0);
document.hidden=false;document.changed();assert.equal(reads,1);assert.equal(timers.size,1);
advance(1);assert.equal(fire,2);
document.changed();assert.equal(timers.size,1);
for(const mode of ['paused','pureAFK']){
 document.hidden=true;document.changed();ctx[mode]=true;document.hidden=false;document.changed();
 assert.equal(timers.size,0);ctx[mode]=false;
}
assert.equal(watches,7);
console.log('PASS no scheduler wakes while hidden, visible read, one timer, pause and pure AFK');
