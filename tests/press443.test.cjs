'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('chrome/game.js','utf8');
const a=src.indexOf('  let press416=null;'),b=src.indexOf("  onGlobal588(document,'pointerdown',takeOverPicker",a);
assert(a>0&&b>a);
const events={},timers=new Map();
let ugTheme=false,frames=0,seq=0;
const picker={classList:{contains:()=>true},contains:()=>true,querySelector:sel=>ugTheme&&sel.includes('.ug-theme')?{}:null};
const rawTimer588=(fn,ms)=>{assert.equal(ms,500);timers.set(++seq,fn);return seq};
const cancelRaw588=id=>{timers.delete(id)};
const ctrl=Function('onWin','rawTimer588','cancelRaw588','PKEL','kick',
 'let opening={picker:PKEL,running:false},chip=null,visit447="active";'+src.slice(a,b)+
 ';return {down:takeOverPicker,get:()=>[opening.cancelled,!!press416,visit447],reset:(running=false)=>{opening={picker:PKEL,running};visit447="active"},clear:clearPress416};')(
 (k,f)=>events[k]=f,rawTimer588,cancelRaw588,picker,()=>frames++);
const control={closest:sel=>sel.includes('.pc-cell')?{}:null};
const blank={closest:()=>null};
const event=(type,extra={})=>({type,pointerType:'touch',pointerId:8,isPrimary:true,isTrusted:true,target:control,...extra});
const down=(extra)=>ctrl.down(event('pointerdown',extra));
// Empty-space touch before drag starts keeps press416 without cancelling pending evaluation (617).
down({target:blank});assert.deepEqual(ctrl.get(),[undefined,true,null]);
events.pointercancel(event('pointercancel'));assert(!ctrl.get()[1]);
// Empty-space touch while dragging617 cancels immediately.
ctrl.reset(true);down({target:blank});assert.deepEqual(ctrl.get(),[true,true,null]);
events.pointercancel(event('pointercancel'));assert(!ctrl.get()[1]);
// Touching an interactive control cancels immediately even before drag starts.
frames=0;ctrl.reset(false);down();assert.deepEqual(ctrl.get(),[true,true,null]);
events.pointerup(event('pointerup',{pointerId:9}));assert.equal(timers.size,0);
events.pointerup(event('pointerup'));assert.equal(timers.size,1);assert.equal(frames,0);
events.click(event('click',{isTrusted:false}));assert.equal(frames,0);
events.click(event('click',{pointerId:0}));assert.equal(frames,1);assert.equal(timers.size,0);
down();events.pointerup(event('pointerup'));const [late]=timers.values();
down();late();assert(ctrl.get()[1]);assert.equal(timers.size,0);
events.pointercancel(event('pointercancel'));assert(!ctrl.get()[1]);
down();events.pointerup(event('pointerup'));[...timers.values()][0]();assert(!ctrl.get()[1]);
down();events.blur(event('blur'));assert(!ctrl.get()[1]);
down();events.pointerup(event('pointerup',{pointerType:'mouse'}));assert(!ctrl.get()[1]);assert.equal(timers.size,0);
// Underground picker defers mouse release too so native buttons stay stationary until click.
ugTheme=true;
down();events.pointerup(event('pointerup',{pointerType:'mouse'}));assert(ctrl.get()[1]);assert.equal(timers.size,1);
events.click(event('click',{pointerId:0}));assert(!ctrl.get()[1]);assert.equal(timers.size,0);
ugTheme=false;
down();events.pointerup(event('pointerup'));ctrl.clear();assert.equal(timers.size,0);
console.log('PASS immediate cancel, blank-space guard, dragging cancel, deferred touch/ug mouse click, no click, replacement, blur, mouse, cleanup');
