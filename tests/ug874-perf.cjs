'use strict';
// Same synthetic parties, host, rules and application entry points. Run each
// revision in a clean process so neither can borrow the other's warm caches.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const cwd=require('node:path').resolve(__dirname,'..');
if(process.argv[2]!=='--child'){
  const base=process.argv[2]||'77e6fd2d';
  for(const rev of [base,'working']){
    const runs=[];
    for(let i=0;i<3;i++)runs.push(JSON.parse(cp.execFileSync(process.execPath,[__filename,'--child',rev],{cwd,windowsHide:true,encoding:'utf8',timeout:240000})));
    const mid=k=>[...runs].sort((a,b)=>a[k]-b[k])[1][k];
    console.log(rev,JSON.stringify(Object.fromEntries(Object.keys(runs[0]).map(k=>[k,mid(k)]))));
  }
  return;
}
const rev=process.argv[3];
function read(file){
  if(rev==='working')return fs.readFileSync('chrome/'+file,'utf8');
  return cp.execFileSync('git',['show',rev+':chrome/'+file],{cwd,encoding:'utf8',maxBuffer:8<<20,windowsHide:true});
}
global.self=global;
for(const name of ['combat-core569','core','calc','compute','bloc','cf','graduation403','endgame-view565','planner-store569'])
  new Function(read(name+'.js'))();
const {PCP:P,PCC:C,PCJ:J,PCEndgameView565:V}=global;
const D=Object.fromEntries('species ug boss xp taste evo bloc moves live obtainable whole403 endgame565 rewards guides story'.split(' ').map(k=>[k,JSON.parse(read('data/'+k+'.json'))]));
D.ugUlt=JSON.parse(read('data/ug-ult.json'));
J.setData(D);
const day=P.ugDate(),client={client640:true,client641:true};
C.setTiers(client);
const ids=Object.keys(D.species.sp).map(Number);
const member=(i,j)=>({u:'unit'+j,i,s:!!(j%2),l:100,r:5,w:'box',taste:{h:'spa',up:{atk:25}}});
const mons=ids.flatMap((i,j)=>[member(i,2*j),member(i,2*j+1)]);
const snap={...client,seed:{id:1,since:2},mons,dexShiny:ids,items:{},story:{unlocked:101,badges:[]},under:{day,extra:3,sent:0,used:{},slots:[],next:['flooded','ancient','dark','crystal'],regionBlocked:[]}};
const out={count:mons.length};
function timed(k,fn){
  const start=performance.now(),cpu=process.cpuUsage();
  const value=fn(),used=process.cpuUsage(cpu);
  out[k]=+(performance.now()-start).toFixed(3);out[k+'Cpu']=+((used.user+used.system)/1000).toFixed(3);
  return value;
}
function show(s){
  P.trainingSnapshot874?.(s);
  const sum=V.summarize(s,D,C),plan=V.ugPool663(sum);
  assert.equal(plan.order.length,12);
  assert(J.undergroundTargets(s.mons,C.shinyCtx(s),s).size>0);
  assert(PCPStore569.project(s,D,{ugRuns:10}).global);
}
timed('viewsCold',()=>show(snap));
timed('viewsWarm50',()=>{for(let j=0;j<50;j++)show(snap)});
timed('idle10',()=>{for(let j=0;j<10;j++)show({...snap,readAt:j,money:j,battles:j})});
timed('changed10',()=>{for(let j=0;j<10;j++)show({...snap,mons:mons.with(j,{...mons[j],r:2})})});
const job={k:'ugult',mode:'obtainable',ids:D.guides._theo};
// Report actual independent simulation batches including fast screening.
function record(k){
  out[k+'Calls']=C.ugStats.calls;out[k+'Sim']=C.ugStats.simulations;out[k+'Hits']=C.ugStats.hits;
  C.resetUgStats();
}
C.resetUgStats();
function compare(s){
  P.trainingSnapshot874?.(s);
  const q=J.run(job,s,'test');
  assert.equal(q.allocation.length,10);
  assert.equal(Object.keys(q.current).length,12);
  return JSON.stringify(q);
}
// The panel schedules map jobs before opening the training details.
const roster=P.ugRoster(snap),frame={snapshot:snap};
assert.equal(roster.runs,10);
timed('live12',()=>{for(const b of C.ugBiomes()){
  const r=J.run({k:'ug',b},snap,'test',frame);
  assert.equal(r.team.length,3);
}});
record('live');
const before=timed('compareCold',()=>compare(snap));
record('cold');
timed('compareWarm',()=>assert.equal(compare(snap),before));
record('warm');
timed('compareIdle',()=>assert.equal(compare({...snap,mons:mons.map(m=>({...m,x:2})),money:111,readAt:222}),before));
record('idle');
const ch=mons.findIndex(m=>m.i===64501&&m.s);
timed('compareChanged',()=>compare({...snap,mons:mons.with(ch,{...mons[ch],l:5,r:0})}));
record('changed');
console.log(JSON.stringify(out));
