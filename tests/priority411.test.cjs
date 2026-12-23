'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const file=fs.readFileSync('chrome/game.js','utf8');
const fn=(a,b)=>{let i=file.indexOf(a),j=file.indexOf(b,i);assert(i>=0&&j>i);return file.slice(i,j)};
let active='',ticks=0;
const context={conflict103:()=>false,tabOwner:{tick:()=>true},navigator:{onLine:true},
 document:{querySelector:s=>active&&s.split(',').map(x=>x.trim()).includes(active)?{}:null},
 paused:false,dead:()=>false,rawSleep:async()=>{ticks++;if(ticks===1)active='#evt-pick.open';if(ticks>2)throw Error('navigation kept the lease')}};
vm.runInNewContext(fn('const AUTO={who:','let tickClockAFK=')+fn('async function wlWaitDom','// 安全清理')+';this.ctrl=control20;',context);
const c=context.ctrl;
(async()=>{
 for(active of ['#screen-raid.active','#evt-pick.open','#screen-casino.active','html.sleeping','.sleep-fx']){
  assert.equal(c.take('hunt',8500),false,active);
  const team=c.take('set-team',60000);assert(team);assert(c.valid(team));assert(c.free('set-team',team));
  const wild=c.take('wild',12000);assert(wild);assert(c.free('wild',wild));
 }
 active='';
 const nav=c.take('hunt',8500);assert(nav&&c.valid(nav));
 await context.wlWaitDom(()=>null,2200);
 assert.equal(ticks,1);assert.equal(c.valid(nav),false);assert(c.free('hunt',nav));
 const team=c.take('set-team',60000);assert(team);assert.equal(c.take('hunt',100),false);
 assert.equal(c.free('hunt',nav),false);assert(c.valid(team));assert(c.free('set-team',team));
 active='';assert(c.take('hunt',100));
 console.log('PASS hunt yields while editing, no stale release, wild still protected');
})().catch(e=>{console.error(e);process.exitCode=1});
