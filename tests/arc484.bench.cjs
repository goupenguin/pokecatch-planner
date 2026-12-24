'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const base=process.argv[2]||'dist/base484';
function solver(root){
  const p={console,performance,setTimeout,clearTimeout,localStorage:{getItem:()=>null,setItem:()=>{}},rate217:()=>300,hourly217:()=>0};
  p.window=p.self=p;vm.createContext(p);
  vm.runInContext(fs.readFileSync(path.join(root,'chrome/core.js'),'utf8'),p);
  const game=fs.readFileSync(path.join(root,'chrome/game.js'),'utf8');
  function part(a,b){const i=game.indexOf(a),j=game.indexOf(b,i);assert(i>=0&&j>i);return game.slice(i,j)}
  vm.runInContext(part('  function batches222(','  function pending224(')+part('  const budgetMemo424=','  function wait217('),p);
  return p;
}
const both=[solver(base),solver('.')],table=[3902,3410,3400,3400,3400,3400],m=[1,5,10,50,100,250];
const make=(i,b)=>({seed:{id:'s484-'+i,since:1000+17*i},money:b+50000,casino:{sq:{'1x3':i,'5x3':i*3},coins:i%5,free:0,bonus:0,slotN:{spins:i*4,spent:i*40000,won:0},ledger:{paid:1000,cash:86000,sales:64000,candy:30}}});
const iter=20;
const out=[];
for(const budget of [100000,1000000,5000000,20000000,50000000])for(const mode of ['quick','value','full']){
  let count=0,changed=0,scoreLoss=0,scoreGain=0;
  const totals=both.map(()=>({turns:0,spent:0,won:0,ms:0,score:0}));
  for(let i=0;i<iter;i++){
    const s=make(i,budget),rs=both.map(x=>x.select217(s,budget,mode,false,false));count++;
    if(!rs[0]||!rs[1]){assert(!rs[0]&&!rs[1]);continue}
    const scores=both.map((x,j)=>{
      const p=rs[j];let turns=0,spent=0,won=0,ms=0;
      for(const r of p.picks){
        const at=s.casino.sq[r.mult+'x3']||0;
        spent+=r.steps*r.mult*2500;turns+=r.steps;ms+=r.steps*table[m.indexOf(r.mult)];
        for(let k=0;k<r.steps;k++)won+=x.PCP.slotWin164(s,r.mult,at+k)
      }
      assert.equal(spent,p.cost);assert.equal(won,p.out);assert(spent<=budget);
      const score=won*1000/(8000+ms),t=totals[j];
      t.spent+=spent;t.won+=won;t.turns+=turns;t.ms+=ms;t.score+=score;
      return score;
    });
    if(rs[0].out!==rs[1].out||rs[0].cost!==rs[1].cost)changed++;
    if(mode!=='quick'){assert.equal(rs[0].cost,rs[1].cost);assert.equal(rs[0].out,rs[1].out)}
    if(scores[1]+1e-9<scores[0])scoreLoss++;
    if(scores[1]>scores[0]+1e-9)scoreGain++;
  }
  out.push({budget,mode,count,changed,scoreLoss,scoreGain,totals});
}
function bench(kind,x,trial){
  const now=performance.now();let sum=0,n=kind==='repeat'?5000:kind==='cold'?30:450;
  for(let i=0;i<n;i++){
    const amount=5000000+(kind==='vary'?2500*(i%75):0),s=make(kind==='cold'?i+65+trial*40:1,amount);
    for(const mode of ['quick','full','value'])sum+=x.select217(s,amount,mode,false,false)?.out||0;
  }
  return [+(performance.now()-now).toFixed(4),sum];
}
const perf={};
for(const kind of ['cold','vary','repeat']){
  const samples=[[],[]];for(let r=0;r<9;r++)for(const k of [r%2,1-r%2]){
    const [ms]=bench(kind,both[k],r);if(r>1)samples[k].push(ms);
  }
  perf[kind]=samples.map(x=>x.sort((a,b)=>a-b)[3]);
}
console.log(JSON.stringify({perf,out}));
