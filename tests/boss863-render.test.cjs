'use strict';
// Regression check for the BOSS progress paint coalescer. No browser needed.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('chrome/app.js','utf8');
const start=source.indexOf('let bossProgressRenderTimer588=');
const end=source.indexOf('function render(){',start);
assert(start>=0&&end>start,'BOSS render coalescer is present');
const code=source.slice(start,end);
let nextId=0,frames=new Map(),renders=0;
const ctx=vm.createContext({
  TAB:'bosses',document:{hidden:false},render:()=>{renders++},setTimeout:fn=>{const id=++nextId;frames.set(id,fn);return id},
  clearTimeout:id=>frames.delete(id),requestAnimationFrame:fn=>{const id=++nextId;frames.set(id,fn);return id},
  cancelAnimationFrame:id=>frames.delete(id)
});
vm.runInContext(code,ctx);
ctx.renderAfterBossProgress588();ctx.renderAfterBossProgress588();
assert.equal(frames.size,1,'same-frame BOSS updates share one paint');
const [id,frame]=frames.entries().next().value;frames.delete(id);frame();
assert.equal(renders,1,'coalesced BOSS updates paint once');
ctx.TAB='wild';ctx.renderAfterBossProgress588();
assert.equal(renders,2,'non-BOSS tabs keep immediate paints');
ctx.TAB='raids';
ctx.renderAfterBossProgress588();
ctx.cancelBossProgressRender588();
assert.equal(frames.size,0,'direct navigation cancels a stale raid paint');
ctx.renderAfterBossProgress588();
ctx.document.hidden=true;
for(const paint of frames.values())paint();
frames.clear();
assert.equal(renders,2,'a hidden panel does not repaint');
ctx.document.hidden=false;
ctx.requestAnimationFrame=undefined;
ctx.renderAfterBossProgress588();ctx.renderAfterBossProgress588();
assert.equal(frames.size,1,'timer fallback also shares a paint');
ctx.cancelBossProgressRender588();
assert.equal(frames.size,0,'timer fallback can be cancelled');
console.log('PASS BOSS progress paints coalesce and cancel on navigation or hidden pages');
