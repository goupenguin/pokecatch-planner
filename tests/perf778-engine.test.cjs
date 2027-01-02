'use strict';
// Compare the same public data and synthetic inputs in isolated engine instances.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
function engine(base){
  const g={},rows=[],counts={battles:0,sorts:0,tables:0};
  const read=file=>base&&process.env.PCP_COMPARE778?
    execFileSync('git',['show',process.env.PCP_COMPARE778+':chrome/'+file],{
      cwd:root,encoding:'utf8',maxBuffer:16<<20,windowsHide:true
    }):fs.readFileSync(path.join(root,'chrome',file),'utf8');
  for(const file of ['combat-core569.js','core.js','calc.js']){
    let src=read(file);
    if(file==='calc.js'){
      // Force eager finishing tables for the reference ranking test even
      // when the comparison commit already supports lazy tables.
      if(base&&(!process.env.PCP_COMPARE778||src.includes('ni,rTy,rankOnly=false){'))){
        src=src.replace('ni,rTy,rankOnly=false){','ni,rTy,rankOnly=false){rankOnly=false;');
        assert(src.includes('{rankOnly=false;'));
      }
      function after(mark,code){
        assert.equal(src.split(mark).length,2,mark);
        src=src.replace(mark,mark+code);
      }
      after('G.PCC=C;','G.probe={compileLite,bossModeCfg};');
      after('const sortedLethal=raw.slice().sort((a,b)=>(b.acc-a.acc)||(b.pow-a.pow));','counts.tables++;');
      after('function bossBuildQueue571(allies,K,bSpe,bSt,aHp,aSt,qAct,qSpe){','counts.sorts++;');
      // Include skipped actions, status counters, order, phase and cursor.
      after('const act=qArr[qi];',`
        if(rows.enabled)rows.push([run,turn,act,cursor,phase,bHp,bSt,bSlp,bLost,bBit,bCap,bCnf,bLockCd,bRage,bPity,bSR,
          ...aHp.subarray(0,K),...aSt.subarray(0,K),...aCnf.subarray(0,K),...aSlp.subarray(0,K),
          ...aBit.subarray(0,K),...aPity.subarray(0,K),...aSR.subarray(0,K)]);`);
      after('ran++;totalTurns+=turn;',`
        counts.battles++;
        if(rows.enabled)rows.push([run,turn,'end',cursor,bHp,won,steps,...aHp.subarray(0,K)]);`);
    }
    Function('globalThis','window','self','rows','counts',src)(g,g,g,rows,counts);
  }
  const data=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ')
    .map(k=>[k,JSON.parse(fs.readFileSync(path.join(root,'chrome/data',k+'.json'),'utf8'))]));
  g.PCC.setData(data);
  return {C:g.PCC,rows,counts,data,probe:g.probe};
}
const old=engine(true),now=engine(false);
const regular=[248,473,461,464,471,131],tie=[382,383,250,483,487,643];
const edge=[132,91,233,491,129,214],control=[110,169,197,229,317,609];
function setup(e,bid,ids,tier,modern=true,live=null){
  const mons=ids.map((i,j)=>({u:'p'+j,i,l:i===129?1:100,r:i===129?0:5,w:'box',s:1,
    b:i===214?['megahorn','close-combat']:[]}));
  const snap={client640:modern,client641:modern,mons,team:mons.map(m=>m.u),dexCaught:[493],dexShiny:[],
    elite:{493:{t:4,ed:4}},world736:{types:['fire','water','grass'],live,hpx:[2,3,1.45,1.65],second:true,n:4,caught:true},
    seed:{id:'fixture778',since:1}};
  e.C.setTiers(snap);
  if(tier!==null)assert(e.C.setBattleMode(bid,Math.min(5,tier),tier===6));
  const sh=e.C.shinyCtx(snap);
  return (n,opt,team=mons,floor)=>e.C.bossWin(bid,team,sh,n,opt,floor);
}
const cases=[
  [6,[9,134,130,186,184,272],null], // Daily raid.
  [150,tie,0],[250,edge,3],[144,control,5,false], // Legendary, elite and legacy.
  [71501,regular,6,false],[71502,control,6],[73841,edge,6], // Shiny Mega.
  [493,control,5],[493,regular,6,true,['water','grass','fire']], // Hidden/revealed.
  [71501,[149,473,248,461,131,94],6],[145,[91],1],[146,[131,135,25],3],[150,[248,473,461,464],5]
];
let actions=0,phases=0,para=0,losses=0,wins=0;
for(const [i,args] of cases.entries()){
  const label=args[0]+'/'+i;
  const run=e=>{
    e.rows.length=0;e.rows.enabled=true;
    const fight=setup(e,...args);
    return fight(48,{trialSeed:(i+1)*-123456789,lossSteps667:true,daily472:args[2]===null});
  };
  const a=run(old),b=run(now);
  assert.equal(a.samples,48,label);
  assert.deepEqual(b,a,label+' result');
  assert.equal(now.rows.length,old.rows.length,label+' actions');
  for(const [j,row] of old.rows.entries()){
    assert.deepEqual(now.rows[j],row,label+' #'+j);
    if(row[2]==='end'){if(row[5])wins++;else losses++}
    else{actions++;if(row[4])phases++;if(row[6]===5)para++}
  }
}
assert(wins&&losses&&phases&&para);
assert.equal(wins+losses,48*cases.length);
assert.equal(now.counts.sorts,old.counts.sorts);
console.log('PASS actions',actions,'wins/losses',wins,losses,'phase actions',phases,'paralysis',para,
  'sorts',old.counts.sorts,'→',now.counts.sorts);
function replay(e,seed){
  e.rows.enabled=false;
  const fight=setup(e,73841,regular,6),start=e.counts.battles;
  const opt=seed==null?{}:{trialSeed:seed};
  const a=fight(240,opt),b=fight(600,opt),ran=e.counts.battles-start;
  assert.equal(a.samples,240);assert.equal(b.samples,600);
  const perm=regular.map((i,j)=>({u:'p'+j,i,l:100,r:5,w:'box',s:1,b:[]})).reverse();
  const c=fight(600,opt,perm);
  assert.equal(c.win,b.win);
  if(seed!=null){
    assert(b.damage.some(x=>x>0));assert.deepEqual(c.damage,b.damage.slice().reverse());
  }
  return {ran,results:[a,b,c,fight(800,opt,undefined,.999),fight(800,opt),fight(160,opt)]};
}
for(const seed of [null,7353323,9713291]){
  const a=replay(old,seed),b=replay(now,seed);
  assert.deepEqual(b.results,a.results);
  // The second pass must consume the entire 240-sample prefix, including
  // custom streams with per-slot damage. A shared hit cannot change results.
  assert.equal(b.ran,600);
  assert.ok(b.ran<=a.ran);
  console.log('PASS 240 → 600, permutation, cut, receipts',seed,'executed',a.ran,'→',b.ran);
}

// Exercise shortlisting and the attack-only caller, including partial
// learnsets, bans, Transform and the dynamic moves of the modern client.
// Keep references through the upgrade from ranking to simulation.
function rankings(e,bid,tier,modern){
  const {C,data,counts,probe}=e;
  const ids=Object.keys(data.species.sp).map(Number).filter(i=>data.bloc.sp[i]);
  const mons=ids.map((i,j)=>{
    const move=data.moves.mv[data.moves.learn[i]?.[1]];
    return {i,u:'r'+j,l:[1,45,95,100][j%4],r:j%6,s:j%2,w:'box',b:j%3===0&&move?[move[0]]:[]};
  });
  const snap={client640:modern,client641:modern,mons,dexCaught:[],dexShiny:[],elite:{},seed:{id:'roster778',since:1}};
  C.setTiers(snap);
  if(tier!==null)assert(C.setBattleMode(bid,Math.min(5,tier),tier===6));
  const sh=C.shinyCtx(snap),bi=C.bossIdx(bid),start=counts.tables;
  const cfg=probe.bossModeCfg(bid,bi,mons.slice(0,6),tier===null?{daily472:true}:null,sh);
  const specs=mons.map(m=>[probe.compileLite(m,sh,cfg),probe.compileLite(m,sh,cfg,true)]);
  const units=C.unitsOf(mons,bi,sh,bid);
  const best=C.bossTeam(bid,mons,sh,6,[],tier===null?C.BOSSRULE.plain:C.BOSSRULE.elite);
  const tables=counts.tables-start;
  const team=best.team.map(x=>x.m);
  assert.equal(team.length,6);
  const replay=C.bossWin(bid,team,sh,96,{trialSeed:7353323,daily472:tier===null});
  assert.equal(replay.samples,96);
  return {specs,units,best,replay,tables};
}
for(const args of [[6,null,false],[150,4,true],[73831,6,true]]){
  const a=rankings(old,...args),b=rankings(now,...args);
  for(const k of ['specs','units','best','replay'])assert.deepEqual(b[k],a[k],args[0]+' '+k);
  assert(a.specs.length>800);
  assert(b.tables<a.tables);
  console.log('PASS ranking',args[0],a.specs.length,'members, lethal tables',a.tables,'→',b.tables);
}
