'use strict';
// Real native EventTeam UI and saves, isolated synthetic trainers. Only the
// proposed roster is scripted, so a pointer count measures the edit itself.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject,scene,close,receipt}=require('./vx633-all-teamswitch-matrix.test.cjs');
const team=(n,start=20)=>Array.from({length:n},(_,i)=>'m'+(start+i));
const rotate=a=>a.slice(1).concat(a[0]);
async function run(browser,engine,w,h){
  const page=await open(browser,w,h);
  try{
    await inject(page,src=>src.replace('    fillOpenPicker(pk,f.k,team,valid,',
      '    window.fills682++;fillOpenPicker(pk,f.k,team,valid,'));
    await page.evaluate(()=>{
      window.battles682=0;
      document.addEventListener('pointerdown',e=>{
        const tile=e.target.closest?.('#evt-team .slot,#evt-pc .pc-cell');
        if(tile)moves682.push(tile.dataset.uid);
      },true);
      document.addEventListener('click',e=>{
        if(e.target.closest?.('#evt-go,[data-cr-go],[data-bb-go]'))battles682++;
      },true);
    });
    const results=[];
    for(const [key,attr,size] of [['candy','cr-team',6],['bloc','bb-team',10]]){
      const a=team(size),x='m30',y='m31';
      for(const [name,before,own,limit] of [
        ['rotate',a,rotate(a),1],
        ['short',a.slice(1),a,2],
        ['mixed',a,rotate(a).with(1,x).with(2,y),3],
        ['keep',a,a,0],
        ['swap-one',a,a.with(2,x),1]
      ]){
        const c={key,attr,size,own,loans:[]};
        await page.evaluate(({key,before})=>{
          const g=client633.Game;
          g.S.eventTeams[key]=before;g.save();test633.refresh();
          window.moves682=[];window.fills682=0;
        },{key,before});
        await page.waitForFunction(({key,before})=>test633.snapshot()?.eventTeams?.[key]?.join()===before.join(),{key,before});
        await scene(page,c);
        const r=await receipt(page,c);
        assert.deepEqual(r.saved[key],own);assert.deepEqual(r.slots,own);
        // Repaint and decode the save again. A second result is not a new request.
        await page.evaluate(async()=>{
          test633.refresh();
          document.querySelector('#evt-team').append(document.createComment('repaint'));
          await browser.storage.local.set({pcpEvtPlan:{}});
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        });
        const {moves,fills,battles,saved,slots}=await page.evaluate(key=>({
          moves:moves682,fills:fills682,battles:battles682,saved:saved633().eventTeams[key],
          slots:[...document.querySelectorAll('#evt-team > .slot')].map(e=>e.dataset.uid)
        }),key);
        assert.equal(battles,0);assert.equal(fills,1);assert.deepEqual(saved,own);assert.deepEqual(slots,own);
        results.push({key,name,moves:moves.length,limit});
        if(name==='rotate'&&moves.length===1)assert.equal(moves[0],before[0]);
        await close(page);
      }
    }
    console.log(engine,w,h,results.map(x=>x.key+'/'+x.name+'='+x.moves).join(' '));
    assert.deepEqual(page.errors,[]);
    assert.deepEqual(results.filter(r=>r.moves!==r.limit),[]);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,engine,w,h)}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
