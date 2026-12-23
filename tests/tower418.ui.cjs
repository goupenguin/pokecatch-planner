'use strict';
// Browser extension workers can return data read through Firefox Xray wrappers.
// A frozen result exercises the same read-only boundary in both browsers.
const assert=require('node:assert/strict');
const width=+(process.argv[2]||820),height=width===390?844:width===820?1180:800;
require('./page407.cjs')(async(page,errors)=>{
  await page.evaluate(()=>{
    const monitor=window.monitor418={calls:0,closed:0};
    const root=document.createElement('div'),anchor=document.createElement('div');
    document.body.prepend(root);root.append(anchor);
    const snap=PCP.slim(mock),week=PCT.weekKey();
    snap.tower={bestWeek:week,bestFloor:100,paid:{[week]:100}};
    const u=snap.mons[0].u;
    const res=Object.freeze({kind:'tower',checked:1,total:1,record:100,paid:100,
      base:{values:[101,102],mean:101.5,pay:{bp:4}},
      next:{f:110,n:2,before:0,extra:{bp:5}},
      rows:[{u,hits:1,mean:108,gain:6.5,need:3,lack:0,delta:{bp:2},score:2}],
      rotation:{roster:[u],eligible:1,entered:[[u,1]]}});
    const controller=PCInvestView.controller(()=>({
      postMessage(m){
        if(m.kind!=='tower'||!m.invest)throw Error('unexpected worker');
        monitor.calls++;
        this.onmessage({data:{t:'progress',completed:1}});
        this.onmessage({data:{t:'progress',completed:2,combined:true}});
        setTimeout(()=>this.onmessage({data:{t:'done',res}}),120);
      },
      terminate(){monitor.closed++}
    }),location.origin+'/',id=>'#'+id);
    window.mount418=()=>controller.mount(root,'tower',snap,null,null,null,anchor);
    mount418();
    window.switch418=()=>{snap.mons[0].r++;mount418()};
    window.end418=controller.stop;
  });
  const tag='[data-pcp=training-fold][data-kind304=tower]';
  const panel=page.locator(tag),head=panel.locator(':scope>summary');
  const tap=async target=>target[width<1200?'tap':'click']({timeout:3000});
  const read=()=>page.evaluate(()=>monitor418);
  assert.equal(await panel.count(),1);
  assert.equal((await read()).calls,0);
  await tap(head);
  await page.evaluate(()=>{for(let i=0;i<5;i++)mount418()});
  await page.waitForFunction(tag=>document.querySelector(tag+' > summary')?.textContent.includes('101.5 → 108'),tag,{timeout:3000});
  assert.match(await panel.innerText(),/冲击 110 层/);
  assert.deepEqual(await read(),{calls:1,closed:1});
  await tap(head);await page.waitForTimeout(80);await tap(head);await page.waitForTimeout(140);
  assert.equal((await read()).calls,1);
  await page.evaluate(()=>switch418());
  await page.waitForFunction(()=>monitor418.calls===2);
  await page.evaluate(()=>end418());
  await page.waitForTimeout(260);
  assert.equal(await panel.count(),0);
  assert.deepEqual(await read(),{calls:2,closed:2});
  assert.deepEqual(errors,[]);
  console.log('PASS tower418 frozen worker, native cache and close',width);
},{width,height,mini:width<1200}).catch(e=>{console.error(e);process.exitCode=1});
