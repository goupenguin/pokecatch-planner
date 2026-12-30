'use strict';
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
async function test(browser,engine,w,h){
  const p=await open(browser,w,h);
  try{
    await inject(p);
    const edits=await p.evaluate(async()=>{
      const a=client633,g=a.Game,original=g.S.team.slice();
      a.Screens.team.init?.();a.App.show('team');a.App.refresh=()=>a.Screens.team.render();
      const pressed=[],results=[];
      document.addEventListener('pointerdown',e=>{
        const cell=e.target.closest?.('#team-slots .slot,#pc-grid .pc-cell');
        if(cell)pressed.push(cell.dataset.uid);
      },true);
      async function change(wanted){
        const ids=wanted.map(u=>g.S.mons.find(m=>m.uid===u).id);
        const kept=g.S.team.filter(u=>wanted.includes(u)),save=g.save,snapshots=[];
        g.save=function(...args){snapshots.push(g.S.team.slice());return save.apply(this,args)};
        const r=await test633.party(wanted,ids);g.save=save;
        if(!snapshots.every(row=>kept.every(u=>row.includes(u))))throw Error('removed a retained member');
        const saved=saved633().team,slots=[...document.querySelectorAll('#team-slots > .slot')].map(s=>s.dataset.uid).filter(Boolean);
        if(!r.ok||saved.join()!==wanted.join()||slots.join()!==wanted.join())throw Error(JSON.stringify({wanted,saved,slots,r}));
        results.push(pressed.splice(0).length);
      }
      const exchanged=original.slice();
      [exchanged[0],exchanged[5]]=[exchanged[5],exchanged[0]];
      await change(exchanged);
      await change(original);
      await change(original.slice(1).concat(original[0]));
      await change(original);
      await change(original);
      await change(original.slice(0,3));
      await change(original.slice(1,3).concat(original[0]));
      await change(original);
      await change(original.slice(1).concat('m7'));
      await change(['m2','m3','m1','m5','m7','m8']);
      return results;
    });
    console.log(engine,w,h,'native story edits',edits.join('/'));
    assert.deepEqual(edits,[1,1,5,5,0,3,2,5,2,3]);
    assert.deepEqual(p.errors,[]);
  }finally{await p.close()}
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await test(browser,engine,w,h)}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
