'use strict';
// Compare native save receipts on the same public client. No player data or network.
const assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {fixture,old}=require('./pen712-confirm.ui.cjs');
async function run(browser,engine){
  const p=await fixture(browser);
  try{
    const results=await p.evaluate(()=>{
      const a=client633,G=a.Game,S=G.S,list=S.mons;
      S.mons=Array.from({length:1544},(_,i)=>({...list[i%list.length],uid:'m'+i}));
      start712(100);
      const plain=[],packed=[];
      for(let i=0;i<24;i++){
        if(!G.usePensionBerry('berry-oran'))throw Error('native berry '+i);
        G.save();
        const save=saved633();
        plain.push(JSON.stringify(save));
        packed.push(JSON.stringify(a.SaveWire.pack(save)));
      }
      const project=s=>JSON.stringify([s.seed,s.items,s.eggLaid,s.eggTick,s.eggProgress,s.eggEstimated165,
        s.eggWait165,s.belue,s.eggs,s.incubators,s.mons.filter(m=>m.w==='pension')]);
      const full=raw=>project(PCP.slim(JSON.parse(raw),{}));
      const result=[];
      for(const group of [plain,packed]){
        const sample=JSON.parse(group[0]),wire=sample.fmt===2&&sample.mz;
        if((wire?wire.m:sample.mons).length!==1544||!!wire!==(group===packed))throw Error('save format');
        const values=group.map(full),timings=[];
        let fullCount=0,characters=0;
        const parse=JSON.parse;
        for(let run=0;run<9;run++){
          const session={},readings=[];
          if(run===0)JSON.parse=function(raw,...rest){
            if(typeof raw==='string'){characters+=raw.length;if(raw.length>=group[0].length*.8)fullCount++}
            return parse(raw,...rest);
          };
          try{
            const start=performance.now();
            for(const raw of group){window.inject712=raw;readings.push(fresh712(true,session))}
            timings.push(performance.now()-start);
          }finally{JSON.parse=parse}
          for(let j=0;j<group.length;j++){
            if(project(readings[j])!==values[j]||readings[j].items['berry-oran']!==99-j)throw Error('incorrect receipt '+j);
          }
        }
        const change=edit=>{const s=JSON.parse(group[0]);edit(s);return JSON.stringify(s)};
        const key=wire?'mz':'mons',prior=group[0],session={};
        const edges=[
          prior,prior,
          change(s=>s.trainer.id++),change(s=>s.trainer.since++),change(s=>s.items['belue-berry']=0),
          change(s=>s.pension.bx=2),change(s=>s.pension.mons[1].mon.shiny=false),
          change(s=>s.pension.wait=[{id:25}]),change(s=>s.pension.laid++),
          change(s=>s.pension.mons.reverse()),change(s=>s.items['berry-oran']=15),
          JSON.stringify({fake:{[key]:sample[key],trainer:{id:90},items:{'berry-oran':25}},...sample}),
          prior.slice(0,-1)+',"items":{"berry-oran":33},"pension":{"laid":22}}',
          change(s=>s.extra='@pcp-switch-box'),change(s=>s.extra='}],"trainer":{"id":100}'),
          change(s=>{if(wire)s.mz.m[1543][3]++;else s.mons[1543].xp++}),
          change(s=>s.pension.eggs=[{id:172,k:3,bx:1}]),
          change(s=>delete s.trainer),group[23],group[3]
        ];
        const mismatches=[];
        for(const [i,raw] of edges.entries()){
          window.inject712=raw;
          const got=JSON.parse(project(fresh712(true,session))),expected=JSON.parse(full(raw));
          for(let k=0;k<got.length;k++)if(JSON.stringify(got[k])!==JSON.stringify(expected[k]))mismatches.push([i,k]);
        }
        window.inject712=prior.slice(0,-1);
        if(fresh712(true,session)!==null)throw Error('invalid JSON must stop');
        window.inject712=prior;
        if(project(fresh712(true,session))!==values[0])throw Error('read recovery');
        const complete=fresh712(false);
        if(complete.mons.filter(m=>m.w!=='pension').length!==1544)throw Error('full read');
        result.push({format:wire?'SaveWire':'plain',receipts:group.length,fullCount,characters,
          median:+timings.sort((a,b)=>a-b)[4].toFixed(2),changes:edges.length,mismatches});
      }
      delete window.inject712;
      if(readErrors712.join(',')!=='pension.read,pension.read')throw Error('unexpected read error');
      return result;
    });
    assert.deepEqual(p.errors,[]);
    for(const result of results){
      console.log(old?'BASELINE':'CHECK',engine,JSON.stringify(result));
      assert.equal(result.fullCount,old?24:1);
      assert.deepEqual(result.mismatches,old?[[12,3]]:[]);
    }
  }finally{await p.close()}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[engine].launch({headless:true});
    try{await run(b,engine)}finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
