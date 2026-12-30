'use strict';
// Drop a real pointerdown in the isolated client. An unanswered gesture is
// ambiguous. Only explicit resume may try it again, from the last saved row.
const assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject,scene,receipt,close}=require('./vx633-all-teamswitch-matrix.test.cjs');
async function prepare(browser){
 const p=await open(browser,390,844);
 await inject(p);
 await p.evaluate(()=>{
  window.log687={ops:[],writes:[],skip:2};
  const g=client633.Game,save=g.save;
  g.save=function(...args){
   const r=save.apply(this,args),s=saved633();
   if(log687.ops.length)log687.writes.push(log687.party?s.team:s.eventTeams[log687.key]);
   return r;
  };
  document.addEventListener('pointerdown',e=>{
   const cell=e.target.closest?.('#evt-team .slot,#evt-pc .pc-cell,#team-slots .slot,#pc-grid .pc-cell');
   if(e.isTrusted||!cell)return;
   log687.ops.push(cell.dataset.uid);
   if(log687.ops.length===log687.skip)e.stopImmediatePropagation();
  },true);
 });
 return p;
}
async function factory(browser,key,n,tap){
 const p=await prepare(browser);
 try{
  const own=Array.from({length:n},(_,i)=>'m'+(20+i));
  const before=tap?own.slice(0,-2):own.with(1,'m31').with(3,'m32');
  const c={key,attr:key==='candy'?'cr-team':'bb-team',size:n,own,loans:[]};
  await p.evaluate(({key,before})=>{
   log687.key=key;
   const g=client633.Game;
   g.S.eventTeams[key]=before;g.save();test633.refresh();
  },{key,before});
  await p.waitForFunction(({key,before})=>test633.snapshot()?.eventTeams?.[key]?.join()===before.join(),{key,before});
  await scene(p,c);
  await p.waitForFunction(()=>{const s=test633.status();return s.done&&!s.running&&s.message});
  const stopped=await p.evaluate(()=>({...log687,s:test633.status(),row:saved633().eventTeams[log687.key]}));
  console.log(browser.browserType().name(),key,tap?'tap':'drag','before resume',stopped.ops,stopped.s.message);
  assert.equal(stopped.ops.length,2,'a missing receipt must not repeat a gesture');
  assert.match(stopped.s.message,/暂停/);
  assert.equal(stopped.writes.length,1);
  assert.deepEqual(stopped.row,stopped.writes[0]);
  const b=p.locator('[data-pcp-resume="factory"]').first();
  await b.waitFor();
  await p.waitForTimeout(360);
  assert.equal(await p.evaluate(()=>log687.ops.length),2);
  await b.tap();
  await p.waitForFunction(()=>log687.ops.length>=3);
  await receipt(p,c);
  const final=await p.evaluate(()=>log687);
  assert.deepEqual(final.ops,[stopped.ops[0],stopped.ops[1],stopped.ops[1]]);
  assert.deepEqual(final.writes,[stopped.row,own]);
  assert.deepEqual(p.errors,[]);
  await close(p);
 }finally{await p.close()}
}
async function party(browser){
 const p=await prepare(browser);
 try{
  const r=await p.evaluate(async()=>{
   const a=client633,g=a.Game;
   log687.party=true;
   a.Screens.team.init?.();a.App.show('team');a.App.refresh=()=>a.Screens.team.render();
   const target=g.S.team.with(2,'m8').with(4,'m9'),ids=target.map(u=>g.S.mons.find(m=>m.uid===u).id);
   const first=await test633.party(target,ids),begin=log687.ops.slice(),row=saved633().team;
   const second=await test633.party(target,ids);
   return {...log687,target,first,second,begin,row,saved:saved633().team};
  });
  console.log(browser.browserType().name(),'party before resume',r.begin,r.first.msg);
  assert(!r.first.ok&&r.second.ok);
  assert.equal(r.begin.length,2);
  assert.deepEqual(r.ops,[...r.begin,r.begin[1]]);
  assert.deepEqual(r.saved,r.target);
  assert.deepEqual(r.writes,[r.row,r.target]);
  assert.deepEqual(p.errors,[]);
 }finally{await p.close()}
}
(async()=>{
 for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const browser=await pw[engine].launch({headless:true});
  try{
   await factory(browser,'candy',6,false);
   await factory(browser,'bloc',10,true);
   await party(browser);
   console.log('PASS',engine,'lost gesture stops, resume only the remaining slot');
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
