'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const out=await page.evaluate(async()=>{
   const host=document.createElement('div'),anchor=document.createElement('button');
   host.className='cr-body';host.append(anchor);document.body.append(host);
   let calls=0;
   const controller=PCInvestView.controller(()=>{calls++;throw Error('no work expected')},'',String);
   const snap={seed:{id:45,since:123},mons:[{u:1,i:1,l:100,w:'box'}],story:{unlocked:101},program8:{day:PCP.ugDate(),candy:'rock'}};
   const plan={'last|candy|rock':{key:'current'},current:{res:{kind:'candy',type:'rock',avg:108,eventSignature:PCP.eventSignature(snap,'candy')}}};
   const mount=info=>controller.mount(host,'candy',snap,info,plan,null,anchor);
   mount({});
   const node=host.querySelector('details');
   const original=node.querySelector('summary').textContent;
   mount({candy:{day:PCP.ugDate(),type:'fire'}});
   const changed=node.querySelector('summary').textContent;
   const tip=anchor.dataset.pcpNativeTip;
   const queued=new Promise(resolve=>node.addEventListener('toggle',()=>setTimeout(resolve,0),{once:true}));
   node.open=true;
   controller.stop();
   await queued;
   return [original,changed,tip||'',calls,host.querySelectorAll('details').length];
 });
 console.log(out);assert.deepEqual(errors,[]);
 assert.match(out[0],/108/);assert.doesNotMatch(out[1],/108/);assert.deepEqual(out.slice(2),['',0,0]);
 console.log('PASS folded host rejects changed event and detached pending toggle');
}).catch(e=>{console.error(e);process.exitCode=1});
