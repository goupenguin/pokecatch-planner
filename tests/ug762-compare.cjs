'use strict';
// Optional paired benchmark. Run from a full checkout with the release ref.
// Each arm has its own process and cache. No wall-time assertion.
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const run=(bin,args)=>execFileSync(bin,args,{encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024});
if(process.argv[2]!=='--arm'){
  const get=ref=>JSON.parse(run(process.execPath,[__filename,'--arm',ref]));
  const a=get(process.argv[2]||'34f8010e'),b=get('current');
  assert.deepEqual(a.map(x=>x.key),b.map(x=>x.key));
  const median=v=>{const x=v.slice().sort((l,r)=>l-r);return +((x[(v.length-1)>>1]+x[v.length>>1])/2).toFixed(3)};
  for(const kind of ['known','online','large']){
    const rows=a.map((x,i)=>[x,b[i]]).filter(([x])=>x.kind===kind);
    const pairs=rows.map(([x,y])=>y.value-x.value);
    const report={n:rows.length,improved:pairs.filter(x=>x>1e-7).length,lower:pairs.filter(x=>x< -1e-7).length};
    for(const metric of ['ms','warm','simulations'])report[metric]=[0,1].map(i=>median(rows.map(p=>p[i][metric])));
    console.log(kind,report);
    if(kind!=='online')assert.equal(report.lower,0);
    else for(const g of ['mega','legend','depth']){
      const subset=rows.filter(([x])=>x.goal===g);
      console.log(g,subset.length,'holdout sum',...[0,1].map(i=>subset.reduce((v,p)=>v+p[i].value,0).toFixed(5)));
    }
  }
  return;
}
const {make,solve,setup,ids}=require('./ug762-cases.cjs'),data=setup(),ref=process.argv[3];
if(ref!=='current'){
  assert(/^[a-f0-9]{7,40}$/.test(ref));
  for(const f of ['core','calc','compute'])require('node:vm').runInThisContext(run('git',['show',ref+':chrome/'+f+'.js']),{filename:f+'.js'});
  PCJ.setData({...data});
}
const themes=Object.keys(data.ug.biomes),out=[];
function measure(s,key,kind){
  PCC.resetUgStats();
  const t=performance.now(),r=solve(s,key),ms=performance.now()-t,simulations=PCC.ugStats.simulations;
  assert(!r.over&&!r.budgetLimited);
  const t2=performance.now(),copy=solve(s,key),warm=performance.now()-t2;
  assert.equal(copy.search.scheduled,r.search.scheduled);assert.deepEqual(copy.plan,r.plan);
  let value=r.search.scheduled;
  if(kind==='online'){
    assert.equal(r.plan.length,2);
    PCC.setTiers(s);
    const sh={...PCC.shinyCtx(s),ugLimit:721};
    value=0;
    for(const row of r.plan){
      const members=row.team.map(u=>s.mons.find(m=>m.u===u)),samples=[];
      PCC.ugDepth(row.b,members,sh,row.start,600,13331,samples,{});
      assert.equal(samples.length,600);
      value+=samples.reduce((v,f)=>v+PCP.ugPayout161(s.ugGoal,PCC.ugLootEV(f,row.start,s.under),f),0)/samples.length;
    }
  }
  out.push({key,kind,goal:s.ugGoal,ms,warm,simulations,value});
}
const large=make(['ossuary','meteor','flooded','ancient'],123,'mega');
large.mons=Array.from({length:1544},(_,j)=>({u:'u'+j,i:1+(j*317)%721,s:+(j%3===0),
  l:j<90?100:45+j%55,r:j<60?5:j%5,w:j>=100&&j<106?'team':'box',x:0,
  taste:j<90?{n:3,h:'spe',up:{atk:20},sw:{}}:null}));
large.dexShiny=large.mons.filter(m=>m.s).map(m=>m.i);
Object.assign(large.under,{sent:0,plateOpen:true,plateRemaining252:7});
for(let i=0;i<4;i++)measure({...large,ugStart:i===3?0:150,under:{...large.under,seq:123+i}},'large'+i,'large');
const pools=[ids,[483,64602,716,250,644,73081,73761,289],[382,383,384,249,485,373,308,73081]];
for(const p of [0,1,2])for(const goal of ['mega','legend','depth'])for(const off of [5,7])for(let i=0;i<12;i++){
  const s=make([themes[i],themes[(i+off)%12]],(off===5?20:92)+p*24+2*i,goal,'standard',true,pools[p]);
  if(p===2)s.mons.forEach((m,j)=>Object.assign(m,{l:85+(j*7)%16,r:3+j%3,s:j%2}));
  measure(s,[p,goal,off,i].join('/'),'known');
}
PCJ.setData({...data});
for(const p of [0,1,2])for(let i=0;i<12;i++)for(const g of ['legend','mega','depth']){
  const s=make([themes[i],themes[(i+5)%12]],20+p*24+2*i,g,'standard',false,pools[p]);
  if(p===2)s.mons.forEach((m,j)=>Object.assign(m,{l:85+(j*7)%16,r:3+j%3,s:j%2}));
  measure(s,['online',p,g,i].join('/'),'online');
}
process.stdout.write(JSON.stringify(out));
