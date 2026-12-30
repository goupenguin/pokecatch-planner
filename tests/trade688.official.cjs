'use strict';
// Run only on the authenticated-by-hash offline fixture, never on a player's page.
const assert=require('node:assert/strict'),setup=require('./heat515.ui.cjs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {selected}=require('./client673.cjs');
assert(selected,'Set PCP_CLIENT and PCP_DIST633 to a local public bundle');
(async()=>{
  const b=await pw.chromium.launch({headless:true});
  try{
    await setup(b,390,async page=>{
      const results=await page.evaluate(async()=>{
        const a=real440,g=a.Game,s=g.S;
        const [wild,evo]=await Promise.all(['wild','evo'].map(x=>fetch('/data/'+x+'.json').then(r=>r.json())));
        const ids=a.POKEDEX.filter(x=>!x.unique&&!x.legendary&&!x.mythical&&!x.mega).map(x=>+x.id);
        const cases=[[1,19,20,25,26,52,64,65,67,75,93,132,201,666,708,710],ids,
          ids.flatMap(id=>[id,id]),ids.filter(i=>i%3!==0),
          [19,20,25,26,52,64,64,67,67,75,75,93,93,132,708,710,710,71001,71001,71102,71103]];
        const bad=[];let n=0,offered=0;
        for(const all of [false,true]){
          for(const x of a.STORY.REGIONS)if(x.dex)x.open=all||x.key==='kanto';
          s.travel.to=a.STORY.REGIONS.filter(x=>x.open).map(x=>x.key);
          for(const [k,box] of cases.entries())for(const bright of [false,true]){
            s.keepDup=k===3?{19:1,63:1,133:1}:{};s.pension={mons:[]};
            s.mons=box.map((id,i)=>({id,uid:i+1,shiny:bright,reg:'kanto',level:50}));
            s.worldOuts=k===3?[{mon:{id:19,uid:9999,shiny:bright,reg:'kanto'}}]:[];
            const snap=PCP.slim(s);
            for(const give of [null,s.mons.find(m=>m.id===20)]){
              if(give===undefined)continue;
              const check=PCP.tradeRoom688(snap,{wild,evo},bright,give?.id);
              for(const id of give?[19,20,25,26,64,65,132,71001]:ids){
                const native=g.tradePreview(id,bright,give?.reg,give?.uid,give?.level);
                if(!native)throw Error('missing preview '+id);
                if(give)offered++;else n++;
                if(check(id)===native.dup&&bad.length<8)bad.push({id,k,all,bright,give:give?.id,received:native.id,dup:native.dup});
              }
            }
          }
        }
        return {bad,n,offered,ids:ids.length};
      });
      assert.deepEqual(results.bad,[]);
      assert(results.ids>=700&&results.offered>=80);
      assert.equal(results.n,results.ids*20);
      console.log('PASS original tradePreview',selected.version,results);
    });
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
