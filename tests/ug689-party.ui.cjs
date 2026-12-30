'use strict';
// Exercise the native virtual PC, its delayed query, and the actual saved party.
// Local public-client fixture and synthetic trainers only.
const assert=require('node:assert/strict'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),root=process.cwd(),sp=require('../chrome/data/species.json').sp;
const tools=dir=>{
  const entry=require.resolve('./vx633-all-teamswitch-matrix.test.cjs');
  delete require.cache[entry];
  try{process.chdir(dir);return require(entry)}finally{process.chdir(root)}
};
async function sample(h,browser,kind,label,round){
  const p=await h.open(browser,390,844);
  try{
    p.setDefaultTimeout(30000);
    await p.evaluate(ids=>{
      const a=client633,G=a.Game;
      void a.Adventure.state;
      const mons=G.S.mons,own=new Set(mons.map(m=>m.id+'_'+Number(!!m.shiny)));
      for(const shiny of [false,true])for(const id of ids){
        if(mons.length>=1544||!G.DEX[id]||own.has(id+'_'+Number(shiny)))continue;
        mons.push({uid:'extra'+mons.length,id,rank:mons.length%6,level:80+mons.length%21,xp:0,shiny});
      }
      if(mons.length!==1544)throw Error('fixture too small');
      G.save();
    },Object.keys(sp).map(Number));
    await h.inject(p);
    const run=p.evaluate(async kind=>{
      const a=client633,G=a.Game;
      a.Screens.team.init?.();
      a.App.show('team');a.App.refresh=()=>a.Screens.team.render();
      const q=s=>document.querySelector(s);
      const queries=[],steps=[],moves=[],g=G.S.mons,orig=G.S.team.slice();
      const search=q('#pc-search');
      if(kind==='shiny'){
        search.value='357';
        search.dispatchEvent(new Event('input',{bubbles:true}));
        await new Promise(r=>setTimeout(r,210));
      }
      const initialQuery=search.value;
      const picked=kind==='near'?g.slice(26,32):[357,407,468,526,625,689].map(id=>g.find(m=>m.id===id&&!m.shiny));
      if(kind==='one')picked.splice(1,5,...orig.slice(1).map(u=>g.find(m=>m.uid===u)));
      if(kind==='mixed')for(let i=1;i<6;i+=2)picked[i]=g[23+i];
      if(kind==='shiny')picked.splice(1,1,g.find(m=>m.id===357&&m.shiny));
      if(kind==='form')picked.splice(1,1,g.find(m=>m.id===70091));
      const wanted=picked.map(m=>m.uid),ids=picked.map(m=>m.id);
      const start=performance.now(),now=()=>Math.round(performance.now()-start);
      let triggered=false;
      document.addEventListener('input',e=>{
        if(e.target!==search)return;
        queries.push([now(),search.value]);
        if(kind==='takeover'&&!triggered){
          triggered=window.pending689=true;
          e.stopImmediatePropagation();
        }
        if(search.value==='407'&&!triggered){
          if(kind==='withdraw'){
            const first=q('#pc-grid .pc-cell[data-uid="'+wanted[0]+'"]');
            if(first){first.remove();triggered=true}
          }
          if(['account','wild','boss'].includes(kind)){
            if(kind==='account')G.S.trainer.id++;
            else G.S.adv.battle={kind,enemies:[{id:179,shiny:true}]};
            G.save();
            triggered=true;
          }
          if(kind==='changed'){
            q('#team-slots > .slot').dataset.uid='interrupted';
            triggered=true;
          }
        }
      },true);
      if(kind==='redraw')document.addEventListener('input',e=>{
        if(e.target===search&&search.value==='407'&&!triggered){
          const first=q('#pc-grid .pc-cell[data-uid="'+wanted[0]+'"]');
          a.Screens.team.render();
          triggered=!!first&&!first.isConnected;
        }
      });
      document.addEventListener('pointerdown',e=>{const t=e.target.closest('.slot,.pc-cell');if(t)moves.push([now(),t.dataset.uid])},true);
      document.addEventListener('scroll',e=>{steps.push([now(),e.target.id])},true);
      const result=await test633.party(wanted,ids);
      return {result,ms:now(),queries,moves,scroll:steps.length,ids,wanted,saved:saved633().team,
        original:orig,triggered,initialQuery,restored:search.value,
        slots:[...document.querySelectorAll('#team-slots > .slot')].map(s=>s.dataset.uid)};
    },kind);
    if(kind==='takeover'){
      await p.waitForFunction(()=>window.pending689===true);
      await p.keyboard.press('Shift');
    }
    const m=await run;
    assert.deepEqual(p.errors,[]);
    if(['changed','takeover','withdraw','account','wild'].includes(kind)){
      if(kind==='account')assert.match(m.result.msg,/切换/);
      if(kind==='wild')assert.match(m.result.msg,/野生异色/);
      assert(m.triggered&&!m.result.ok,JSON.stringify(m));
      assert.equal(m.moves.length,0);
      assert.deepEqual(m.saved,m.original);
    }else{
      assert(m.result.ok,JSON.stringify(m));
      assert.deepEqual(m.slots,m.wanted);
      assert.deepEqual(m.saved,m.wanted);
      assert.equal(m.restored,m.initialQuery);
      assert.deepEqual(m.moves.map(row=>row[1]),m.wanted.filter(uid=>!m.original.includes(uid)));
      if(kind==='redraw'||kind==='boss')assert(m.triggered,'expected the native event to run');
      if(kind==='deep'&&label==='candidate'){
        assert.equal(m.queries.length,7,'six numeric queries and restore');
        assert(m.queries[1][0]<=m.moves[0][0],'the next query must precede the current drop');
      }
    }
    console.log('PASS',label,browser.browserType().name(),kind,round,m.ms,'ms',m.queries.length,'inputs',m.moves.length,'moves');
  }finally{await p.close()}
}
(async()=>{
 const runs=[['candidate',tools(root)]];
 if(process.env.PCP_BASE689)runs.unshift(['reference',tools(path.resolve(process.env.PCP_BASE689))]);
 for(const name of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
  const b=await play[name].launch({headless:true});
  try{for(let i=1;i<=Number(process.env.PCP_ROUNDS689||1);i++)
    for(const kind of (process.env.PCP_CASE689||'deep,one,mixed,near,shiny,form,redraw,withdraw,changed,takeover,account,wild,boss').split(','))
      for(const [label,h] of i%2?runs:runs.slice().reverse()){
        if(label==='reference'&&['redraw','withdraw','changed','account','wild','boss'].includes(kind))continue;
        await sample(h,b,kind,label,i);
      }
  }finally{await b.close()}
 }
})().catch(e=>{console.error(e.stack);process.exitCode=1});
