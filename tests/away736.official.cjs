'use strict';
// The pinned, local 0.6.40 client is the oracle. All counters and inventories
// below belong to synthetic in-memory profiles.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
process.env.PCP_CLIENT??='0640';
const {official,worker,verify}=require('./boss677.official.cjs');
const {A,make,cold,build}=official(),predict=worker();
assert.equal(build.id,'0640');
const {Game:G,Adventure:B,MegaRaid:M,WorldBoss:W}=A;
const src=fs.readFileSync('chrome/game.js','utf8');
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+1);
  assert(i>=0&&j>i,a);return src.slice(i,j);
}
const ui={PCP,PCC,document:{scripts:[]},performance:{getEntriesByName:()=>[]}};
vm.runInNewContext(part('  function legBuff(','  const pctL=')+
  part('  function berry690(','  function target308(')+
  part('  function legProfile658(','  function legEstimate658(')+
  part('  const bundle677=', '  function snapshot310(')+
  part('  function legKey(','  // Count only observed transitions.')+
  part('  function encounter201(','  function legNote(')+
  'this.builds=[bundle677,bundle736,bundle736b,bundle749];',ui);
const [old,modern,hotfix,current]=ui.builds;
for(const [files,id,known] of [
  [[old],'94ea9c5723',true],[[modern],'4e68b45bee',true],
  [[current],'facbf5cb7b',true],[[current],undefined,true],[[current,hotfix],undefined,false],
  [[current],'4e68b45bee',false],[[hotfix],'facbf5cb7b',false],
  [[hotfix],'4e68b45bee',true],[[hotfix+'?v=1',hotfix],undefined,true],
  [[modern],'94ea9c5723',false],[[old,modern],undefined,false],
  [[hotfix],'94ea9c5723',false],[[hotfix,old],undefined,false],[[hotfix,modern],'4e68b45bee',false],
  [[hotfix,hotfix.replace('279cf4dacc','deadbeef00')],'4e68b45bee',false],
  [[modern.replace('89f6c77a6f','deadbeef00')],undefined,false],[[],undefined,false]
]){
  ui.document.scripts=files.map(src=>({src}));ui.BUILD=id;
  assert.equal(ui.known677(),known);
  if(!known)assert.throws(()=>ui.replayRules736(150,150,false),/游戏版本/);
  else assert.equal(!!ui.replayRules736(150,150,false).client640,files[0]!==old);
  ui.document.scripts=[];
  ui.performance.getEntriesByType=()=>files.map(name=>({name,initiatorType:'script'}));
  assert.equal(ui.known677(),known);
}
const fixed=A.CONFIG.ELITE.CHROMA.CATCH;
assert.equal(fixed,.01);assert.equal(A.CONFIG.WORLDBOSS.CATCH,fixed);
const mega=A.LegendZones.MEGA_ZONES[0].id;
let scenarios=0,throws=0;
for(const [mode,id,shiny] of [['legend',150,false],['fixed',493,false],['fixed',150,true],['mega',mega,false],['mega',mega,true]]){
  for(const tries of [0,249,250,251,837,838,1238,1239]){
    for(const mult of [1,1.25,1.5]){
      const s=make({id:150,tries,variant:tries%3}),serial=tries%27;
      G.sandbox(s,()=>{
        s.bossN=serial;s.elite={[mega]:{cx:{tries:shiny?tries:1},mc:{tries:shiny?1:tries}}};
        if(mult>1)s.buffs.capture={key:mult===1.25?'razz-berry':'golden-razz-berry',until:Date.now()+1e7};
        const mon=G.makeMon(id,100,{shiny}),view={...s,client640:true};
        const forecast=PCP.bossForecast736(view,{mode,tries,mult});
        const profile=ui.legProfile658(view,id,id,tries,shiny?5:0,shiny?2:0,shiny,mode==='mega'&&!shiny);
        assert.equal(profile.buff.mult,mode==='legend'?mult:1);
        assert.equal(profile.p,forecast.rate);
        assert.match(ui.legHint736(view,profile,tries),/其他首领投球也占序号/);
        const next=mode==='mega'?()=>M.odds(id,shiny):mode==='legend'?()=>B.catchProb({mon}):()=>fixed;
        assert.equal(forecast.rate,next());
        const dice=Array.from({length:4},(_,k)=>G.fixedRoll('bosscatch',serial+1,k));
        assert.equal(forecast.first===1,dice.every(v=>v<Math.pow(next(),.25)));
        for(let n=1;n<=forecast.first;n++){
          const result=B.tryCapture(mon,true,mode==='legend'?null:{prob:next()});
          assert.equal(result.success,n===forecast.first);
          assert.equal(s.bossN,serial+n);
          if(n===1)assert.equal(result.shakes,forecast.shakes);
          if(mode==='mega')s.elite[mega][shiny?'cx':'mc'].tries++;
          if(mode==='legend')s.legTries[id]++;
          throws++;
        }
        assert(forecast.first>0);scenarios++;
      });
    }
  }
}
const seed=make({id:150,tries:249}),view={...seed,client640:true};
const forecast=options=>PCP.bossForecast736(view,{tries:249,...options});
const normal=forecast({}),berry=forecast({mult:1.5});
assert(berry.first<normal.first);
assert.equal(berry.base,normal.first);
const now=Date.now(),rate=60,latest=now+berry.first*60000;
const profile=until=>({...view,bossN:0,buffs:{capture:{key:'golden-razz-berry',until}},bag166:{'golden-razz-berry':1}});
for(const [delta,n] of [[-1,normal.first],[0,normal.first],[1,berry.first]]){
  const active=profile(latest+delta);
  assert.equal(ui.hitTime736(active,rate,false,now).n,n);
  assert.equal(ui.estimate307({balls:3,rate},0,active,now).minutes,n);
  assert.equal(ui.window308(active,rate,berry.first,now).keep,delta===1);
}
assert.match(ui.window308(profile(0),rate,berry.first,now).note,/手动使用 1 颗金色蔓莓果/);
assert.match(ui.window308(profile(0),rate,normal.first,now).note,/无需吃果/);
assert.equal(ui.hitTime736(profile(latest+1),rate,true,now).n,PCP.bossForecast736(view,{mode:'fixed'}).first);
assert.equal(ui.hitTime736({...profile(latest+1),client640:false},rate,false,now),null);
assert.equal(forecast({limit:1}).first,0);
assert.equal(PCP.bossForecast736(seed),null);
assert.equal(PCP.bossForecast736({...view,bossN:-1}),null);
assert.equal(PCP.bossForecast736({...view,bossN:normal.first-1},{tries:249+normal.first-1}).first,1);
assert.throws(()=>ui.checkFirst736(seed,{id:150}),/刷新不会重抽/);
assert.doesNotThrow(()=>ui.checkFirst736({...seed,bossN:normal.first-1,legTries:{150:249+normal.first-1}},{id:150}));
G.sandbox(seed,()=>{
  seed.wb={tryEd:2};seed.legTries[493]=17;
  assert.equal(W.tries({n:2}),17);assert.equal(W.tries({n:3}),0);
  const keys=[493,49301,49309].map(id=>ui.encounter201({adv:{zone:{id:493},battle:{zone:493,enemies:[{id}]}}}).key);
  assert.equal(new Set(keys).size,1);
  const mon=G.makeMon(150,100,{shiny:false});
  seed.bossN=4;mon.wk=70;B.tryCapture(mon,true);
  assert.equal(seed.bossN,4,'wild counters take precedence');
});
let events=0,cases=0;
for(const id of [145,150,379,716,483,484])for(const chroma of [false,true])for(const variant of [0,1]){
  const s=make({id,chroma,variant});
  G.sandbox(s,()=>{
    for(const [i,h] of [493,49301,49304,49306,49312,49317].entries()){
      const m={...G.makeMon(h,100,{shiny:true}),rank:5,uid:i?'form'+i:s.mons[0].uid};
      if(i===0)s.mons[0]=m;else s.mons.push(m);
    }
    G.healTeam();
  });
  const raw=JSON.stringify(s),ref=cold(raw,300000,true),sim=predict(raw,5,false,true,true);
  verify(ref,sim,id+' '+chroma+' '+variant);events+=ref.events.length;cases++;
}
async function projections(){
  require('../chrome/reminders.js');
  require('../chrome/save-worker.js');
  const trail=make({id:150,tries:250,step:1});
  assert.equal(trail.adv.battle.kind,'wild');
  trail.bossN=52;
  trail.link={side:'to'};
  trail.buffs.capture={side:'from',key:'golden-razz-berry',until:now+1e7};
  const world={...trail,adv:{...trail.adv,zone:{id:493},battle:{kind:'static',zone:493,enemies:[{id:49309}]}},
    eventTeams:{wb:['m0','m1']},wb:{fight:{n:3},tryEd:3},legTries:{493:21}};
  for(const lockOnly of [false,true]){
    let m,sequence=0;
    const run=global.__pcpCreateSaveProcessor({PCP,PCC,postMessage:r=>{m=r}});
    const load=async s=>{
      await run({data:{type:'save',id:++sequence,raw:JSON.stringify(s),client640:true,lockOnly,active:false}});
      assert.equal(m.type,'result',m.message);
      assert.equal(m.save.client640,true);assert.equal(m.save.bossN,s.bossN);
      return m.save;
    };
    const active=await load(trail);
    assert.equal(active.legTries[150],250,'route wild must not replace the boss');
    assert.equal(ui.legBuff(active,now).mult,1,'inherited berry is not active here');
    const first=await load(world);
    assert.equal(first.legTries[493],21);
    assert.deepEqual(first.eventTeams.wb,['m0','m1']);
    const next=await load({...world,bossN:53,wb:{...world.wb,tryEd:2}});
    assert.equal(next.legTries[493],0,'new edition resets the displayed counter');
    assert.equal(first.legTries[493],21,'the old snapshot is immutable');
  }
}
projections().then(()=>console.log('PASS AWAY736',scenarios,'native profiles',throws,'native throws',cases,'Arceus cases',events,'events, both save modes'))
  .catch(e=>{console.error(e);process.exitCode=1});
