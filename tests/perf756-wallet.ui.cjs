'use strict';
// Real offline client, synthetic accounts. Count both index calls and cache misses.
const assert=require('node:assert/strict');
const setup=require('./heat515.ui.cjs'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
process.env.BOX515||='1544';

async function prepare(page){
  await page.evaluate(()=>{
    const a=real440,g=a.Game,s=g.S;
    // The native detail handler looks up the string from data-uid.
    for(const [i,m] of s.mons.entries()){
      m.uid='m'+(i+1)+'a2b3c4d5';m.caughtAt=i+1;m.taste=null;m.xp=0;
    }
    s.team=s.mons.slice(0,6).map(m=>m.uid);
    g.save();a.Screens.team.render();
    const create=PCC.scoreIndex;
    window.calls756=[];
    PCC.scoreIndex=(...args)=>{
      const score=create(...args);
      return (...a)=>{
        const result=score(...a);
        calls756.push({uids:a[0].map(m=>m.u),computed:result.computed});
        return result;
      };
    };
    window.visible756=()=>[...document.querySelectorAll('#pc-grid .pc-cell[data-uid]')].filter(el=>{
      const r=el.getBoundingClientRect();
      return r.width>0&&r.bottom>0&&r.top<innerHeight;
    });
    // Use a new, uninstrumented production index for just the current viewport.
    window.check756=()=>{
      const cells=visible756(),snap=PCP.slim(g.S),uids=new Set(cells.map(el=>el.dataset.uid));
      const members=snap.mons.filter(m=>uids.has(m.u));
      const {scores}=create(PCGIANT_GLOBAL)(members,PCC.shinyCtx(snap));
      const wrong=cells.filter(el=>{
        const v=scores.get(el.dataset.uid);
        return !v||el.dataset.pcpNativeScore!=='潜'+v.base.toFixed(0)+' 培'+v.training.toFixed(0);
      });
      return {count:cells.length,wrong:wrong.length,shiny:members.filter(m=>m.s).map(m=>m.u),calls:calls756.splice(0)};
    };
  });
}

async function check(page){
  const engine=page.context().browser().browserType().name(),width=page.viewportSize().width;
  async function read(kind){
    await page.waitForFunction(()=>{
      const a=visible756();
      return a.length>0&&a.every(el=>el.dataset.pcpNativeScore)&&!document.querySelector('#pc-grid.vg-flat');
    });
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    const {count,wrong,calls,shiny}=await page.evaluate(()=>check756());
    const work={calls:calls.length,sent:calls.flatMap(x=>x.uids).length,computed:calls.reduce((n,x)=>n+x.computed,0)};
    console.log(engine,width,kind,count,JSON.stringify(work));
    assert.equal(wrong,0,kind+' vs fresh scores');
    assert.ok(calls.every(c=>c.uids.length<=48),'visible batch cap');
    return {count,work,shiny,uids:calls.flatMap(x=>x.uids)};
  }
  await page.locator('[data-qtab679=train]').waitFor();
  await page.locator('#pc-grid').evaluate(el=>scrollBy(0,el.getBoundingClientRect().top-350));
  await read('initial');
  const uid=await page.evaluate(()=>visible756()[2].dataset.uid);
  const cell=page.locator('#pc-grid .pc-cell[data-uid="'+uid+'"]');
  await cell.click();
  await page.locator('#modal-root.open .mon-modal .dc-x').click();
  await page.locator('#modal-root.open').waitFor({state:'detached'});
  const start=await read('detail');
  const save=async(kind,n=1)=>{
    const replaced=await page.evaluate(async({kind,n,uid})=>{
      const a=real440,g=a.Game,s=g.S,m=g.getMon(uid);
      const shown=new Set(visible756().map(el=>el.dataset.uid));
      const away=s.mons.find(x=>!s.team.includes(x.uid)&&!shown.has(x.uid));
      const current=()=>document.querySelector('#pc-grid .pc-cell[data-uid="'+uid+'"]');
      let changed=0;
      for(let i=0;i<n;i++){
        const before=current();
        s.money+=10;s.stats.battles=(s.stats.battles||0)+1;
        if(kind==='xp'){m.xp++;away.xp++}
        if(kind==='offscreen')away.level=18;
        if(kind==='level')m.level=30;
        if(kind==='rank')m.rank=5;
        if(kind==='taste')m.taste={h:'atk',up:{spe:22,def:14},sw:{},n:5};
        if(kind==='kanto'||kind==='johto'){
          const first=kind==='kanto'?1:152;
          s.dex=Object.fromEntries(Array.from({length:40},(_,j)=>[first+j,{caught:1,shiny:1,n:1}]));
        }
        if(kind==='table'){
          const data=await (await fetch(browser.runtime.getURL('data/bloc.json'))).json();
          PCC.setData({bloc:data});
        }
        if(kind==='swap'){
          const i=s.mons.indexOf(m),j=s.mons.indexOf(away);
          [s.mons[i],s.mons[j]]=[s.mons[j],s.mons[i]];
          m.level=60;
        }
        if(kind==='id'){s.trainer.id++;m.level=90}
        if(kind==='since'){s.trainer.since++;m.rank=0}
        g.save();a.Screens.team.render();
        if(n>1){
          await new Promise(done=>setTimeout(done,90));
          if(current()!==before)changed++;
        }
      }
      return changed;
    },{kind,n,uid});
    await page.waitForFunction(()=>{
      const r=window.__pcpFastSave?.(['stats','trainer']),s=real440.Game.S;
      return r?.stats?.battles===s.stats.battles&&r.trainer?.id===s.trainer.id&&r.trainer.since===s.trainer.since;
    },null,{timeout:15000});
    const result=await read(kind);
    assert.equal(result.count,start.count,'stable viewport');
    if(kind==='xp')assert.ok(replaced>0,'exercise native XP cell replacement');
    return result;
  };
  for(const kind of ['wallet','xp','offscreen','level','rank','taste','kanto','johto','table','swap','id','since','xp']){
    const {work,uids,count,shiny}=await save(kind,kind==='wallet'||kind==='xp'?5:1);
    if(['wallet','xp','offscreen'].includes(kind))assert.equal(work.calls,0,kind+' repeated visible scores');
    else if(kind==='kanto'||kind==='johto'){
      assert.ok(shiny.length>0&&shiny.length<count);
      assert.deepEqual(uids.sort(),shiny.sort(),kind+' only changed regional bonuses');
    }else if(['id','since','table','swap'].includes(kind)){
      assert.equal(new Set(uids).size,count,kind+' must validate all visible scores');
      if(kind==='id'||kind==='since'||kind==='table')assert.equal(work.computed,count,kind+' stale index');
    }
    else{assert.deepEqual(uids,[uid],kind+' should only score the changed member');assert.equal(work.computed,1)}
  }
  console.log('PASS PERF756',engine,width,process.env.BOX515);
}
(async()=>{
  for(const name of process.argv[2]?[process.argv[2]]:['chromium','firefox']){
    const browser=await pw[name].launch({headless:true});
    try{await setup(browser,Number(process.argv[3]||390),check,prepare)}finally{await browser.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
