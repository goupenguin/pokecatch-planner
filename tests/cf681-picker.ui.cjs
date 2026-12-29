'use strict';
// Real offline EventTeam/VGrid, synthetic box and payout receipts. No battles.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject,scene,close,receipt}=require('./vx633-all-teamswitch-matrix.test.cjs');
async function run(browser,engine,w,h){
  const page=await open(browser,w,h);
  try{
    const {before,after}=await page.evaluate(()=>{
      const g=client633.Game,s=g.S,day=JSON.parse(localStorage.getItem('pokecatch.dayfile')).day;
      const mons=[64602,73831,382,642,641,250,73831,383,383].map((id,i)=>({
        id,uid:'cf'+i,level:100,xp:0,rank:i===1?0:i===8?1:i>=6?2:5,shiny:i===6||i===7
      }));
      const before=mons.slice(0,6).map(m=>m.uid),after=before.slice();after[1]='cf6';
      s.mons.push(...mons);s.eventTeams.candy=before;s.candy={day,runs:0};g.save();
      localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'steel'}}));
      window.battles681=0;
      document.addEventListener('click',e=>{if(e.target.closest?.('#evt-go,[data-cr-go]'))battles681++},true);
      return {before,after};
    });
    await inject(page);
    for(const reverse of [false,true]){
      const expected=reverse?before:after;
      const selected=await page.evaluate(async ({before,after,reverse})=>{
        const s=test633.snapshot(),day=PCP.ugDate(),type='steel',by=new Map(s.mons.map(m=>[String(m.u),m]));
        const row=(team,f)=>{
          const floors=Array(12).fill(f);
          return PCF.settle314(team,{floors,receipts:floors.map(n=>PCF.predictRewards(n))},12);
        };
        const base={type,before495:s.eventTeams.candy,eventSignature:PCP.eventSignature(s,'candy')};
        const r=PCF.final314(base,[row(before,reverse?85:83),row(after,82)],{missing:[]},by);
        r.stamp150=PCP.candyStamp150(s,r.team);
        const plans={'last|candy|steel':{key:'k'},k:{res:r,at:Date.now()}};
        await browser.storage.local.set({pcpEvtPlan:plans,pcpEvtDay:{candy:{day,type}}});
        return PCF.daily654(s,type,plans,null)?.team;
      },{before,after,reverse});
      assert.deepEqual(selected,expected);
      const c={key:'candy',type:'steel',attr:'cr-team',size:6,own:expected,loans:[],real:true};
      await scene(page,c);
      const result=await receipt(page,c);
      assert.deepEqual(result.slots,expected);assert.deepEqual(result.saved.candy,expected);
      assert.deepEqual(await page.evaluate(()=>{
        const s=client633.Game.S,m=s.mons.find(x=>x.uid===s.eventTeams.candy[1]);
        return [m.id,m.rank,m.shiny,battles681];
      }),[73831,reverse?0:2,!reverse,0]);
      if(!reverse)await page.screenshot({path:'dist/cf681-'+engine+'-'+w+'.png',animations:'disabled'});
      await close(page);
      await page.waitForFunction(t=>PCF.same654(test633.snapshot().eventTeams.candy,t),expected);
    }
    assert.deepEqual(page.errors,[]);
    console.log('PASS',engine,w,h,'same payout -> shiny R2, higher payout -> normal R0; exact six saved, no battle');
  }finally{await page.close()}
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const b=await play[engine].launch({headless:true});
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(b,engine,w,h)}
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
