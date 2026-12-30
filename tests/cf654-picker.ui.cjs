'use strict';
// The public game's own EventTeam handles every pointer transaction and save.
// The test supplies only the synthetic box and settled recommendation.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject,scene,close,receipt}=require('./vx633-all-teamswitch-matrix.test.cjs');
const eg=require('../chrome/data/endgame565.json');
async function run(browser,engine,w,h){
  const page=await open(browser,w,h);
  try{
    const {before,target}=await page.evaluate(eg=>{
      const g=client633.Game,s=g.S,day=JSON.parse(localStorage.getItem('pokecatch.dayfile')).day;
      const mons=[...eg.candy.rock,[383,1],[483,0]].map(([id,shiny],i)=>{
        const [plus,h]=eg.tastes[id]||['spa','atk'];
        return {uid:'rock'+i,id,shiny:!!shiny,level:100,rank:5,xp:0,taste:{h,up:{[plus]:25},n:25,sw:{}}};
      });
      const before=[6,3,2,1,4,7].map(i=>mons[i].uid),target=mons.slice(0,6).map(m=>m.uid);
      s.mons.push(...mons);s.eventTeams.candy=before;s.candy={day,runs:0};g.save();
      localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'rock'}}));
      window.moves654=[];window.battles654=0;
      document.addEventListener('pointerdown',e=>{
        const tile=e.target.closest?.('#evt-team .slot,#evt-pc .pc-cell');
        if(tile)moves654.push(tile.dataset.uid);
      },true);
      document.addEventListener('click',e=>{if(e.target.closest?.('#evt-go,[data-cr-go]'))battles654++},true);
      return {before,target};
    },eg);
    await inject(page);
    const publish=async (current,other,win,order)=>page.evaluate(async ({current,other,win,order})=>{
      const s=test633.snapshot(),day=PCP.ugDate(),type='rock';
      const row=(team,f)=>{
        const floors=Array(12).fill(f);
        return PCF.settle314(team,{floors,receipts:floors.map(f=>PCF.predictRewards(f))},12);
      };
      const r=PCF.final314({type,before495:current,eventSignature:PCP.eventSignature(s,'candy')},
        [row(current,90),row(other,win)],{team:order});
      r.stamp150=PCP.candyStamp150(s,r.team);
      const plans={'last|candy|rock':{key:'k'},k:{res:r,at:Date.now()}};
      await browser.storage.local.set({pcpEvtPlan:plans,pcpEvtDay:{candy:{day,type}}});
      const winner=PCF.daily654(s,type,plans,null);
      if(!winner)throw Error(JSON.stringify({daily:PCP.eventDaily(s,'candy'),stamp:!!r.stamp150,dayType:s.program8?.candy,held:PCP.raidGuard106(s).held,lock:s.lockOnly,rows:s.mons.filter(m=>m.u.startsWith('rock')).map(m=>[m.u,m.i,m.s,m.w])}));
      return winner.team;
    },{current,other,win,order});
    async function pick(expected){
      const c={key:'candy',type:'rock',attr:'cr-team',size:6,own:expected,loans:[],real:true};
      await scene(page,c);
      const r=await receipt(page,c);
      assert.deepEqual(r.saved.candy,expected);assert.deepEqual(r.slots,expected);
      assert.equal(await page.evaluate(()=>battles654),0);
      await close(page);
      await page.waitForFunction(t=>PCF.same654(test633.snapshot().eventTeams.candy,t),expected);
    }
    assert.deepEqual(await publish(before,target,90,target),target,'tie prefers exact graduated six');
    await pick(target);
    // Two replacements leave the middle three reversed. Either end can
    // move first. Verify the four gestures and the game's exact save above.
    const checkMoves=(moves,added)=>{
      assert.deepEqual(moves.slice(0,2),added);
      assert.equal(moves.length,4);
      assert.equal(new Set(moves).size,4);
      assert(moves.slice(2).every(u=>['rock1','rock2','rock3'].includes(u)));
    };
    const first=await page.evaluate(()=>moves654.splice(0));
    checkMoves(first,['rock0','rock5']);
    assert.deepEqual(await publish(target,before,95,target),before,'higher yield wins');
    await pick(before);
    const second=await page.evaluate(()=>moves654.splice(0));
    checkMoves(second,['rock6','rock7']);
    assert.deepEqual(page.errors,[]);
    console.log('PASS',engine,w,h,'graduated and alternative ordered saves, no battle, moves',first.length,second.length);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of ['chromium','firefox']){
    const browser=await play[engine].launch({headless:true});
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(browser,engine,w,h)}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
