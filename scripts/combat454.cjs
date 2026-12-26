// Synthetic fixtures against the shipped engine. Inject state only in this test VM.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.resolve(process.argv[2]||'chrome');
const env={console,probe:{}};
env.self=env;vm.createContext(env);
for(const file of ['combat-core569','core','calc']){
  let code=fs.readFileSync(path.join(dir,file+'.js'),'utf8');
  if(file==='calc')code=code.replace('function engBossWin(',`G.test454={engStatusMoves,engBossWin,bossModeCfg};
  function engBossWin(`).replace('while(bHp>0&&aliveN>0){',`G.probe.masks=[allies[0].aImm,bImm];
  while(bHp>0&&aliveN>0){`).replace('if(bHp>0&&aliveN>0){',`if(G.probe.stall){
    calm=8;aHp.fill(0);aHp[0]=allies[0].maxHp;aliveN=1;bHp=bMaxHp*G.probe.stall;
  }
  if(bHp>0&&aliveN>0){`).replace('if(listed!==aliveN){listed=0;',`G.probe.rage||=bRage;if(listed!==aliveN){listed=0;`);
  vm.runInContext(code,env,{filename:file+'.js'});
}
const d=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves'].map(k=>[k,require(path.join(dir,'data',k+'.json'))]));
const {PCC:C,probe,test454:T}=env;C.setData(d);C.setTiers(null);
const sh={bonus:()=>0,night:false},squad=k=>Array.from({length:k},(_,i)=>({u:String(i),i:25,l:100,r:0,s:false}));
let failures=0;
function test(name,fn){try{fn();console.log('OK',name)}catch(e){console.error(name,e.message);failures++}}
for(const k of [2,3,4,5,6])test('initial '+k,()=>{
  probe.stall=0;probe.rage=0;
  T.engBossWin(145,squad(k),sh,1,{trialSeed:k});
  assert.equal(probe.rage,6/k);
  assert.deepEqual(Array.from(probe.masks,x=>x&32),[32,32]);
});
for(const [j,ratio,win] of [[1,.6,0],[2,.5,0],[3,.4,1]])test('stall '+ratio,()=>{
  probe.stall=ratio;assert.equal(T.engBossWin(145,squad(2),sh,1,{trialSeed:100+j}).win,win)
});
test('status',()=>{
  const par=ty=>T.engStatusMoves(25,100,ty)?.some(x=>x.code===5)||false;
  assert(par(['normal']));assert(!par(['electric']));assert(!par(['flying','electric']));
});
test('daily HP only',()=>{
  const team=squad(2);team[0].r=5;team[1].r=5;team[1].s=true;
  const cfg=(id,t)=>T.bossModeCfg(id,C.bossIdx(id),t,null,sh);
  const a=cfg(16,squad(2)),b=cfg(16,team);
  assert.equal(b.pwr,a.pwr);assert.equal(b.hpP,a.hpP*((1+1.15**5)/2));
  assert.equal(cfg(16,[{...team[0],u:'f:1'},team[1]]).hpP,a.hpP);
  assert.equal(cfg(493,team).hpP,3.9*C.auraOf(team));assert.equal(cfg(493,team).pwr,.8*C.auraOf(team)*C.auraOf(team));
});
process.exitCode=+!!failures;
