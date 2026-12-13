const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
const app=read('app.js');
const D={species:require('./data/species.json'),boss:require('./data/boss.json')};
const ctx={D,TYPEZ:{},window:{},self:{}};
vm.runInNewContext(read('calc.js'),ctx);
ctx.C=ctx.window.PCC||ctx.self.PCC;
ctx.SH={bonus:m=>m.s?0.2:0};
vm.runInNewContext(app.slice(app.indexOf('const TYPE_ORDER='),app.indexOf('function gemGuide(')),ctx);
const ordinary={i:445,r:1,l:50,w:'box',s:false};
const mega={i:74451,r:5,l:100,w:'box',s:false};
function suggestions(...mons){
  ctx.SNAP={mons};
  return ctx.typeData().find(g=>g.t==='dragon');
}
assert.equal(suggestions(ordinary).picks[0].m,ordinary);
const both=suggestions(ordinary,mega);
assert.equal(both.own.length,2);
assert.equal(both.picks.length,0);
assert.equal(both.nowBest.m,mega);
assert.equal(suggestions({...ordinary,s:true},mega).picks[0].m.i,445);
assert.equal(suggestions(ordinary,{...mega,w:'pension'}).picks[0].m,ordinary);
assert.equal(suggestions(mega).picks.length,0);
assert(ctx.coveredBase(445,null,'ground'));
assert(!ctx.coveredBase(445,null,'fire'));
console.log('PASS: Garchomp, Mega, shiny, absence, coverage and snapshot changes');

let timers=0,mini=false;
const listeners={},bar={dataset:{compact:'1'},classList:{contains:()=>mini},appendChild(){}};
const doc={documentElement:{dataset:{pcpInst:'ui'},appendChild(){}},hidden:false,
  querySelector:()=>bar,createElement:()=>({style:{},setAttribute(){}}),getElementById:()=>null,
  addEventListener:(k,fn)=>listeners[k]=fn};
const win={addEventListener:doc.addEventListener};
vm.runInNewContext(read('hud-perf.js'),{window:win,document:doc,setInterval:()=>++timers,clearInterval:()=>--timers});
assert.equal(timers,0);
const update=listeners['pcp-hud-view'];
bar.dataset.compact='0';update();assert.equal(timers,1);
mini=true;update();assert.equal(timers,0);
doc.hidden=true;mini=false;update();assert.equal(timers,0);
doc.hidden=false;listeners.visibilitychange();assert.equal(timers,1);
bar.dataset.compact='1';update();assert.equal(timers,0);
console.log('PASS: telemetry stops for folded tools, minimization and hidden pages');
