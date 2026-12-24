'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('chrome/game.js','utf8');
const a=src.indexOf('  let press416=null;'),b=src.indexOf("  document.addEventListener('pointerdown',takeOverPicker",a);
assert(a>0&&b>a);
const events={},timers=new Map(),picker={classList:{contains:()=>true},contains:()=>true};
let frames=0,seq=0;
const win={setTimeout(fn,ms){assert.equal(ms,500);timers.set(++seq,fn);return seq},clearTimeout(id){timers.delete(id)}};
const ctrl=Function('onWin','window','PKEL','kick',
 'let opening={picker:PKEL},chip=null;'+src.slice(a,b)+';return {down:takeOverPicker,get:()=>[opening.cancelled,!!press416],clear:clearPress416};')(
 (k,f)=>events[k]=f,win,picker,()=>frames++);
const event=(type,extra={})=>({type,pointerType:'touch',pointerId:8,isPrimary:true,isTrusted:true,...extra});
const down=()=>ctrl.down(event('pointerdown'));
down();assert.deepEqual(ctrl.get(),[true,true]);
events.pointerup(event('pointerup',{pointerId:9}));assert.equal(timers.size,0);
events.pointerup(event('pointerup'));assert.equal(timers.size,1);assert.equal(frames,0);
events.click(event('click',{isTrusted:false}));assert.equal(frames,0);
events.click(event('click',{pointerId:0}));assert.equal(frames,1);assert.equal(timers.size,0);
down();events.pointerup(event('pointerup'));const [late]=timers.values();
down();late();assert(ctrl.get()[1]);assert.equal(timers.size,0);
events.pointercancel(event('pointercancel'));assert(!ctrl.get()[1]);
down();events.pointerup(event('pointerup'));[...timers.values()][0]();assert(!ctrl.get()[1]);
down();events.blur(event('blur'));assert(!ctrl.get()[1]);
down();events.pointerup(event('pointerup',{pointerType:'mouse'}));assert(!ctrl.get()[1]);
down();events.pointerup(event('pointerup'));ctrl.clear();assert.equal(timers.size,0);
console.log('PASS immediate cancel, deferred touch click, no click, replacement, blur, mouse, cleanup');
