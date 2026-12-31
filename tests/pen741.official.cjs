'use strict';
// Compare the local planner with real public client functions and synthetic trainers only.
const assert=require('node:assert/strict'),path=require('node:path');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const {client}=require('./client673.cjs');
global.self=global;
require('../chrome/core.js');require('../chrome/pichu.js');require('../chrome/outcomes.js');
const key=require('../chrome/data/wild.json').key,pred=PCP.pichu,minute=60000;
for(const build of process.argv.length>2?process.argv.slice(2):['0640','0640b']){
  const file=process.argv.length>2?build:path.join(process.env.PCP_DIST633||'dist','public-'+build+'-app.js');
  const info=client(file);
  assert.equal(info.id,'0640');
  const A=loadOfficialBundle(file).win,G=A.Game;A.UI={fmt:String};G.load();
  const S=G.S;
  A.STORY.REGIONS[1].open=true; // the synthetic trainer has unlocked Johto
  Object.assign(S,{adv:{gifts:{},badges:[],unlocked:80},mega:{g:{},s:{}},mons:[],team:[],
    travel:{to:['johto']},trainer:{since:1701000000000,id:'fixture741'}});
  const mon=(id,shiny=false,rank=0)=>({id,uid:'m'+id,level:80,xp:0,reg:'kanto',shiny,rank});
  const client641=info.version==='0.6.41';
  const snap=()=>PCP.slim(S,{client641,noMegaSupport:client641||info.version==='0.6.401'});
  const rolls=(s,n=24)=>pred.futureEggs207(s,pred.getSequence166(s,key),n);
  function setup({helper=492,rank=5,seed=8,stock=4,active=0,progress=190,feed=2,guest=true,ditto=true}={}){
    const guests=[{mon:mon(25,guest),candy:0}],helpers=[mon(132,ditto,5)];
    if(helper)helpers.push(mon(helper,false,rank));
    Object.assign(S.items,{'berry-oran':8,'berry-pecha':2,'berry-sitrus':2,'belue-berry':stock});
    return S.pension={pts:44000,mons:[...guests,...helpers.map(m=>({mon:m,candy:0,sup:1,...client641&&m.id===helper?{feed:feed*minute}:{}}))],supIn:1,
      bx:active,eggs:[],laid:seed,tick:G.time(),egg:progress*minute,prep:client641?{}:{feed:feed*minute}};
  }
  const expected=e=>G.fixedRoll('egg',e.k)<G.eggRate(e);
  let checked=0,twins=0,auto=0;
  function compare(p,minutes,label){
    p.tick=G.time()-minutes*minute;
    const s=snap(),rows=rolls(s);
    G.pensionTick();
    const eggs=p.eggs.flatMap(e=>e.two?[e,{...e,bx:false,...e.two,two:undefined}]:[e]);
    assert.ok(eggs.length,label+' did not produce an egg');
    const occupied=pred.eggForecast520(snap(),key);
    assert.equal(occupied.length,eggs.length,label+' occupied count');
    const frame=PCP.outcomes520.sample(snap(),{},key);
    assert.deepEqual(frame.eggs.map(e=>e.k),occupied.map(e=>e.k));
    for(const [i,e] of eggs.entries()){
      const row=rows[i],at=label+' k='+e.k;
      assert.equal(s.eggLaid+i,e.k,at);
      assert.equal(row.result,expected(e),at+' colour');
      assert.equal(row.boost,!!e.bx,at+' berry');
      assert.equal(occupied[i].k,e.k,at+' slot');
      assert.equal(occupied[i].expect,expected(e),at+' recorded helper');
      assert.equal(!!row.twin,i>0&&!!eggs[i-1].two,at+' twin');
      checked++;if(row.twin)twins++;if(row.autoFruit)auto++;
    }
    return {s,rows,eggs};
  }
  const first=compare(setup(),40,'automatic Belue');
  assert.equal(first.rows[0].result,true);assert.equal(first.rows[0].autoFruit,true);
  assert.match(pred.eggAdvice300(first.s,key),/谢米/);
  assert.match(pred.eggTable166(first.s,key),/谢米/);
  for(const helper of [492,49201])for(const rank of [0,1,2,3,4,5]){
    for(const [progress,feed,active,stock] of [[239,0,0,4],[238,3,0,4],[238,4,0,4],[190,2,0,0],[190,2,2,1],[180,2,0,6]]){
      compare(setup({helper,rank,progress,feed,active,stock}),850,'Shaymin '+[helper,rank,progress,feed,active,stock]);
    }
  }
  // Reuse one egg serial while changing only the helpers or inventory.
  const p=setup({stock:0}),noFruit=snap();
  assert.equal(rolls(noFruit)[0].result,false);
  S.items['belue-berry']=1;
  assert.equal(rolls(snap())[0].result,true);
  p.mons.pop();
  assert.equal(rolls(snap())[0].result,false);
  p.bx=1;
  assert.equal(rolls(snap())[0].result,true);
  for(const extra of [{eggServer:true},{lockOnly:true},{eggWait165:1},{eggEstimated165:true}])
    assert.ok(rolls({...first.s,...extra}).every(x=>x.result===null));
  assert.deepEqual(pred.eggForecast520({...snap(),eggServer:true},key),[]);
  for(const helper of [null,113,440,242,494,151,357,241])for(const ditto of [true,false])for(const guest of [true,false]){
    for(const seed of [0,8,17,31,44,81,103]){
      const p=setup({helper,ditto,guest,seed,active:seed%4,stock:0});
      const {s}=compare(p,850,'helper '+[helper,ditto,guest,seed]);
      assert.equal(s.pen734.mult,ditto?G.support('eggs'):1);
      assert.equal(s.pen734.hatch,G.support('hatch')||270);
    }
  }
  assert.ok(twins>0&&auto>0);
  // Automatic fruit prediction assumes no manual acceleration. A manual
  // berry at 236 minutes can beat the first scheduled feed at five minutes.
  const manual=setup({progress:236,feed:0});
  const pressed=G.usePensionBerry('berry-oran');
  assert.equal(pressed.eggs.length,1);
  assert.equal(!!manual.eggs[0].bx,false);
  assert.equal(pred.eggForecast520(snap(),key)[0].expect,expected(manual.eggs[0]));
  const charge=setup({progress:234,feed:0});
  assert.equal(rolls(snap())[0].boost,true);
  assert.equal(rolls(snap(),1)[0].result,true);
  assert.equal(pred.futureEggs207(snap(),pred.getSequence166(snap(),key),1,undefined,false)[0].result,false);
  G.usePensionBerry('berry-pecha');
  assert.equal(expected(charge.eggs[0]),false);

  // Use a target which would be the second member of a twin if a hatch
  // support were present at the previous birth.
  let k=1;
  while(k<10000&&!(G.fixedRoll('egg',k,2)<.01&&G.fixedRoll('egg',k-1,2)>=.01&&
      G.fixedRoll('two',k-1)<G.twinRate(5)/100))k++;
  assert.ok(k<10000);
  const live=setup({helper:null,seed:k,stock:0});
  S.mons=[mon(492,false,5),mon(242,false,5)];
  const sequence=()=>[live.laid,G.fixedRoll('egg',live.laid,2),G.fixedRoll('egg',live.laid,0)];
  const before=sequence();
  const elapsed=uid=>{live.mons.find(r=>r.mon.uid===uid).at=G.time()-21600001};
  for(let repeat=0;repeat<2;repeat++){
    assert.ok(G.toPension('m492',Infinity,true).mon);
    if(client641)assert.equal(G.supportLeft('m492'),0);
    else{
      assert.ok(G.supportLeft('m492')>21590000);
      assert.ok(G.fromPension('m492').error);
      assert.ok(G.swapPension('m242','m492').error);
    }
    assert.deepEqual(sequence(),before);
    elapsed('m492'); // synthesize only the support hold; no real save or clock
    if(!repeat)assert.ok(G.fromPension('m492').mon);
    else assert.ok(G.swapPension('m242','m492').mon);
    assert.deepEqual(sequence(),before);
    assert.ok(live.egg>=190*minute&&live.egg<191*minute);
  }
  assert.equal(pred.plan(snap(),key).target,k);
  live.egg=240*minute;live.tick=G.time()-10;G.pensionTick();
  const laid=JSON.stringify(live.eggs);
  assert.equal(live.eggs[0].id,17201);
  assert.equal(live.eggs[0].two,undefined);
  elapsed('m242');assert.ok(G.fromPension('m242').mon);
  assert.equal(JSON.stringify(live.eggs),laid);
  const paths=[];
  for(const helper of [492,242]){
    const branch=setup({helper,seed:k-1,stock:0,progress:240});
    S.items={};
    const plan=pred.plan(snap(),key);
    const {eggs}=compare(branch,241,'spiky serial '+helper);
    assert.equal(eggs[1].k,k);
    assert.equal(eggs[1].id,helper===492?17201:172);
    assert.equal(plan.target===k,helper===492);
    paths.push({helper,target:plan.target+1});
  }
  console.log('PASS PEN741',info.hash.slice(0,10),{checked,twins,auto,paths});
}
