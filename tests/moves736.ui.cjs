'use strict';
// Exercise the real box UI with synthetic snapshots, locally intercepted assets
// and no browser profile. Both the source and the label cache must change.
const {prepare699}=require('./slim699.ui.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
async function run(browser,width,height){
  const {page,load,errors}=await prepare699(browser,width,height);
  try{
    await load();
    await page.evaluate(()=>{
      window.use736=modern=>{
        const mons=[716,500,184,308,445,493].map((id,i)=>({uid:i+1,id,level:100,rank:5,shiny:false,ban:[]}));
        const snap=PCP.slim({mons,team:[1,2,3,4,5,6],trainer:{since:1,id:736},
          adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mega:{},elite:{},wildN:100},{client640:modern});
        window.current736=snap;PCP_APP.setSnap(snap,'manual');
      };
      use736(true);
    });
    const tap=locator=>locator[width<1000?'tap':'click']();
    await tap(page.locator('#tabs [data-t=lv]').first());
    await tap(page.locator('#tabs [data-t=box]').first());
    const grid=page.locator('#boxg'),query=page.locator('#q');
    for(const modern of [true,false,true]){
      await page.evaluate(use=>use736(use),modern);
      await page.waitForFunction(use=>!!document.querySelector('#boxg')?._snap&&
        !!document.querySelector('#boxg')._snap.client640===use,modern);
      for(const [term,level,isNew] of [['大地掌控',65,true],['高温重压',57,true],['水炮',65,false]]){
        await query.fill(term);
        const card=grid.locator('.bcard').filter({hasText:'Lv.'+level+' '+term});
        assert.equal(await card.count(),Number(modern===isNew),[width,term,modern,(await grid.innerText()).slice(-150)].join('/'));
        if(modern===isNew){
          const dims=await card.evaluate(el=>{
            const r=el.getBoundingClientRect();return [el.scrollWidth-el.clientWidth,r.left,r.right-innerWidth,r.height];
          });
          assert.ok(dims[0]<=1&&dims[1]>=-1&&dims[2]<=1&&dims[3]>30,JSON.stringify(dims));
          if(process.env.SHOTS715&&modern&&term==='大地掌控'){
            await card.scrollIntoViewIfNeeded();
            await page.screenshot({path:path.join(process.env.SHOTS715,engine+'-'+width+'-search736.png')});
          }
        }
      }
      await query.fill('');
    }
    assert.deepEqual(await page.evaluate(()=>[saveWrites,localStorage.getItem('gachamon-save-v1')]),[0,null]);
    assert.deepEqual(errors,[]);
    console.log('PASS MOVES736 UI',engine,width,height,'new → old → new');
  }finally{await page.close()}
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const size of [[390,844],[820,1180],[1280,800]])await run(browser,...size)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
