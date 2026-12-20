'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const code=fs.readFileSync(__dirname+'/bg.js','utf8');
const queue=code.slice(code.indexOf('let BG_COMPUTE_TAIL='),code.indexOf('let CALCD='));
(async()=>{
 let receive,kills=0;
 const ctx={setTimeout,clearTimeout,BG_READY:Promise.resolve(),BG_REV:0,BG_PAUSED:false,BG_WORKERS:new Set(),
   B:{runtime:{onMessage:{addListener:f=>receive=f}}},killBgWorkers(){assert.fail('unrelated worker stopped')}};
 vm.runInNewContext(queue+';this.count=()=>simRequests.size',ctx);
 const add=(tab,ticket,run)=>ctx.queueBackgroundCompute(run,{tab:{id:tab}},Date.now()+1000,ticket);
 const cancel=(tab,ticket216)=>receive({pcp:'stop-tower216',ticket216},{tab:{id:tab}});
 const active=add(1,'first',r=>new Promise(()=>{r.cancelWorker=()=>kills++}));
 const skipped=add(1,'second',()=>assert.fail('cancelled queue item executed'));
 const other=add(2,'first',()=>42),same=add(1,null,()=>88);
 await new Promise(r=>setImmediate(r));
 cancel(2,'second');cancel(1,null);cancel(1,'unknown');assert.equal(kills,0);
 cancel(1,'second');cancel(1,'first');cancel(1,'first');
 assert.equal((await active).err,'cancelled');assert.equal((await skipped).err,'cancelled');
 assert.equal(await other,42);assert.equal(await same,88);assert.equal(kills,1);assert.equal(ctx.count(),0);
 console.log('Scoped tower cancellation leaves other calculations and tabs untouched');
})();
