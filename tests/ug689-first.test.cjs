'use strict';
// Compare every returned field of the real route, with the same shortlist,
// game clock, rule set, slot order and seed. No timings as assertions.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global.window=global;
for(const f of ['combat-core569','core','compute'])require('../chrome/'+f);
const read=name=>fs.readFileSync(name,'utf8');
const data=Object.fromEntries('species ug rewards story xp live taste evo bloc moves'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const now=Date.parse('2026-12-29T08:00:00+08:00');
Date.now=()=>now;
function fixture(k,modern){
  const mons=Array.from({length:1544},(_,j)=>({u:'u'+j,i:1+(j*317+k*11)%721,s:+(j%3===0),
    l:j<90?100:45+j%55,r:j<60?5:j%5,w:j>=100&&j<106?'team':'box',x:0,
    taste:j<90?{n:3,h:'spe',up:{atk:20},sw:{}}:null}));
  return {client640:modern,seed:{id:'synthetic'+k,since:1770000000000},lastTick:now,
    dexCaught:Array.from({length:721},(_,i)=>i+1),dexShiny:mons.filter(m=>m.s).map(m=>m.i),
    mons,team:mons.slice(100,106).map(m=>m.u),story:{unlocked:101,chapter:100,badges:['Maître Hoenn','Maître Kalos']},
    travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],eventTeams:{},items:{},
    under:{rules640:modern,day:PCP.ugDate(),sent:0,seq:123,extra:3,used:{},best:392,
      regionBlocked:[],slots:[],plates:10,gems:{},plateOpen:true,plateRemaining252:7,seqKnown252:true,
      next:['ossuary','meteor','flooded','ancient']},ugGoal:'mega',ugSearch:'standard',ugStart:150,localUnder689:true};
}
function run(code,snap,id){
  const metrics=global.first689={xp:0,threshold:0,rank:0,fights:0,costs:0};
  const hook=(at,add)=>{
    assert.equal(code.split(at).length,2,at);
    code=code.replace(at,()=>at+add);
  };
  hook('C.ugEarn123=(id,level,active)=>{','first689.xp++;');
  hook('const candyCost=(level,rank,rules)=>','void(++first689.threshold)||');
  hook('const ap=src===1?a.atk*.75:a.atk,as=src===2?a.spa*.75:a.spa;','first689.rank++;');
  hook('const fight=(fid,fLv,sf,index)=>{','first689.fights++;');
  hook('const ratio=foeHits*df*invAhp;','first689.costs++;');
  vm.runInThisContext(code,{filename:'calc.js'});
  PCJ.setData(structuredClone(data));
  const start=performance.now(),result=PCJ.run({k:'ugday',routeOnly:true,fixed252:true},structuredClone(snap),id);
  const ms=Math.round(performance.now()-start);
  assert.equal(result.route.length,10);
  assert(!result.over&&!result.budgetLimited&&result.fixedPlan252);
  assert(metrics.fights>0);
  console.log(id,ms,'ms',JSON.stringify(metrics));
  return {metrics,result};
}
const code=read(require.resolve('../chrome/calc.js'));
const ref=process.argv.includes('--compare')?require('node:child_process').execFileSync(
  'git',['show','74ec2332:chrome/calc.js'],{encoding:'utf8',windowsHide:true,maxBuffer:8<<20}):null;
function grids(source){
  vm.runInThisContext(source.replace('G.PCC=C;','C.gridForTest=grid;G.PCC=C;'),{filename:'calc.js'});
  const d=structuredClone(data);
  PCC.setData(d);
  PCC.setTiers({client640:true});
  const seen=new Set(),bytes=[];
  for(const id of [132,150,184,389,493,647,721]){
    for(const [cave,{wild,guards}] of Object.entries(d.ug.biomes)){
      const n=wild.length+guards.length;
      // Request alternating bands, then all rows. A guard and an ordinary
      // foe of the same species must remain distinct, including after a hit.
      for(const mask of [3<<4,3,3<<8,-1]){
        const g=PCC.gridForTest(cave,id,mask);
        for(let i=0;i<d.ug.Q.length;i++)if(mask&(1<<i)){
          const row=g.bands?Float32Array.from(g.index,k=>g.bands[i][k]):g.subarray(i*n,(i+1)*n);
          assert.equal(row.length,n);assert(row.every(Number.isFinite));
          bytes.push(Buffer.from(row.buffer,row.byteOffset,row.byteLength));
          if(g.bands)seen.add(g.bands[i]);
        }
      }
    }
  }
  if(seen.size)assert.equal(seen.size,7*d.ug.Q.length);
  return require('node:crypto').createHash('sha256').update(Buffer.concat(bytes)).digest('hex');
}
const gridHash=grids(code);
if(ref)assert.equal(gridHash,grids(ref));
console.log('PASS UG689-X partial and full grids',gridHash);
for(const [k,modern] of [[0,true],[1,true],[2,false]]){
  const s=fixture(k,modern),old=ref&&run(ref,s,'control'+k),current=run(code,s,'current'+k);
  if(old){
    assert.deepEqual(current.result,old.result);
    assert.equal(current.metrics.fights,old.metrics.fights);
    assert(current.metrics.xp<old.metrics.xp/10);
    assert(current.metrics.threshold<old.metrics.threshold/10);
    if(modern){
      assert(current.metrics.rank<old.metrics.rank);
      assert(current.metrics.costs<old.metrics.costs);
    }
  }
  assert(current.metrics.xp>0&&current.metrics.threshold>0);
}
console.log('PASS UG689-X fixed day, complete departures, experience and conditional moves');
