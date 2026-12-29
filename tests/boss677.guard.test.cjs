'use strict';
// Exercise the actual guards and controller with a deterministic timer and
// no browser access. Browser tests cover trusted input and real tab clocks.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('chrome/game.js','utf8'),timer=fs.readFileSync('chrome/away310.js','utf8');
function section(begin,end){
  const i=source.indexOf(begin),j=source.indexOf(end,i+1);
  assert(i>=0&&j>i,begin);return source.slice(i,j);
}
const url='https://pokecatch-online.app/bundle/app.a1d85fb417.js';
const game={trainer:{id:1,since:2},team:['a'],lastTick:100,mons:[{uid:'a',id:248}],
  adv:{zone:{id:150}},pension:{tick:1,egg:0,mons:[{mon:{id:25},candy:10}]}};
function guards(){
  const c={document:{scripts:[{src:url+'?r=refresh'}],querySelector:()=>false},
    navigator:{onLine:true},dead:()=>false,paused:false,saving110:()=>false,conflict103:()=>false,
    PCP:{megaIds417:[999],wildShinyEnemy:a=>a.wildShiny},rawSave:()=>JSON.stringify(c.game),
    game,performance:{getEntriesByName:()=>[]}};
  vm.runInNewContext(section('  const bundle677=', '  // A prediction alone'),c);
  const good=c.snapshot310();
  assert.equal(good.target,150);
  c.game={...game,adv:{...game.adv,battle:{kind:'static',zone:150,enemies:[{id:150}]}}};
  assert.equal(c.snapshot310().target,150);
  c.game={...game,adv:{...game.adv,speed:4}};
  assert.notEqual(c.snapshot310().key,good.key);
  c.game={...game,link:{side:1}};
  assert.notEqual(c.snapshot310().key,good.key);
  let failures=0;
  for(const bad of [
    x=>x.trainer.id=null,x=>x.lastTick=0,x=>x.team=[],x=>x.adv.zone=null,x=>x.adv.zone.id=493,
    x=>x.adv.zone.id=999,x=>x.adv.zone.foe=-3,x=>x.adv.battle={kind:'static',zone:151},
    x=>x.adv.battle={kind:'static',zone:150,enemies:[{shiny:true}]},
    x=>x.adv.battle={kind:'static',zone:150,enemies:[{id:151}]},
    x=>x.adv.battle={kind:'static',zone:150,enemies:[{id:150},{id:151}]},
    ...['elite','chroma','mch','mcap','riddle','wb','roam','mega'].map(k=>x=>x.adv.zone[k]=1),
    ...['pending','event','tower','league','paused','wildShiny'].map(k=>x=>x.adv[k]=true),
    ...['raid','megaRaid','roam'].map(k=>x=>x.adv.battle={kind:'static',zone:150,[k]:true})
  ]){
    c.game=structuredClone(game);bad(c.game);assert.throws(()=>c.snapshot310(),/普通传说|首领编号/,JSON.stringify(c.game));failures++;
  }
  c.game=game;
  for(const k of ['dead','saving110','conflict103']){
    c[k]=()=>true;assert.throws(()=>c.snapshot310(),/暂停|弹窗/);c[k]=()=>false;
  }
  c.navigator.onLine=false;assert.throws(()=>c.snapshot310(),/联网/);c.navigator.onLine=true;
  c.document.scripts.push({src:url.replace('a1d85fb417','unknown')});
  assert.throws(()=>c.snapshot310(),/版本/);c.document.scripts=[];
  c.performance.getEntriesByName=()=>[{initiatorType:'link'}];
  assert.throws(()=>c.snapshot310(),/版本/);
  const updated=structuredClone(game);updated.updatedAt=8;updated.pension.tick=7;updated.pension.egg=4;updated.pension.mons[0].candy++;
  assert(c.sameAway677(good.raw,JSON.stringify(updated)));
  for(const change of [s=>s.lastTick++,s=>s.money=1,s=>s.mons[0].id++,s=>s.adv.battle={},
    s=>s.trainer.id++,s=>s.pension.eggs=[{}],s=>s.pension.mons[0].mon.id++,s=>s.buffs={capture:{until:500}}]){
    const y=structuredClone(updated);change(y);assert(!c.sameAway677(good.raw,JSON.stringify(y)));
  }
  return failures;
}
async function exercise(test={}){
  let now=1000000,count=0,closed=0,stopped=0,confirmed=false,returns=0;
  const nodes=Object.fromEntries(['h1','strong','#info','button','a','small'].map(k=>[k,{}]));
  const doc={hidden:false,querySelector:k=>nodes[k],addEventListener(){}};
  const c={Date:class extends Date{static now(){return now}},setTimeout(fn,ms){
    if(closed||test.timer||test.restore)return;
    now+=ms;
    if(test.cancel&&now>1002000&&!stopped)nodes.button.onclick();
    if(test.sleep&&now>1002000)now+=800000;
    fn();
  },clearTimeout(){}};
  vm.runInNewContext(timer.slice(0,timer.indexOf('async function extensionAway677')),c);
  const view={document:doc,navigator:{onLine:true}};
  await c.runAway677({view,timer:test.timer,token:'0'.repeat(36),limit:test.limit||5,first:test.first,
    restore:()=>test.restore&&{end:now+7000,balls:1},
    async guard(active){
      assert.equal(doc.hidden,active);
      if(test.switch&&confirmed)throw Error('标签已变化');
    },
    async send(m){
      if(m.op==='stop')stopped++;
      if(m.op==='sample'){
        count++;
        return count<=(test.misses||0)?{ok:true,elapsed:null}:{ok:true,elapsed:test.ms??40000,balls:test.balls??1};
      }
      if(m.op==='confirm'){
        if(test.reject)return {error:'存档变化'};
        confirmed=true;
      }
      return {ok:true};
    },
    activate:active=>{doc.hidden=active},
    finish(){assert(confirmed);if(test.failClose)throw Error('关页失败');closed++},
    back(){returns++}
  });
  assert.equal(closed,Number(!!test.success),JSON.stringify(test));
  if(test.timer||test.restore){
    assert.equal(count,0);view.navigator.onLine=false;await nodes.a.onclick({preventDefault(){}});assert.equal(returns,0);
    view.navigator.onLine=true;await nodes.a.onclick({preventDefault(){}});assert.equal(returns,1);
  }else if(test.success)assert.equal(count,1+(test.misses||0));
  else{assert.equal(stopped,1);assert.match(nodes.h1.textContent,/已停止/)}
  if(test.misses===30)assert.equal(count,30);
}
(async()=>{
  const blocked=guards(),cases=[
    {timer:true},{restore:true},{cancel:true},{switch:true},{reject:true},{failClose:true},{sleep:true},
    {limit:3},{limit:5,first:true},{limit:10,first:true,balls:2},{ms:0},{ms:300001},{ms:600001,limit:10},
    {ms:300000,success:true},{ms:600000,limit:10,success:true},{first:true,limit:10,success:true},
    {misses:29,success:true},{misses:30}
  ];
  for(const t of cases)await exercise(t);
  console.log('PASS',blocked,'blocked save cases, clock, ownership, build, harmless timers,',cases.length,'timer/close scenarios');
})().catch(e=>{console.error(e);process.exitCode=1});
