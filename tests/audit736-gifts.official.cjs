'use strict';
// Offline synthetic saves only. The VM's storage is inert. Exercise the public
// client entry points, including inventory consumption and the shared counter.
const assert=require('node:assert/strict'),path=require('node:path');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
global.self=global;
require('../chrome/core.js');
const wild=require('../chrome/data/wild.json'),rewards=require('../chrome/data/rewards.json');
const file=process.argv[2]||path.join(process.env.PCP_DIST633||'dist','public-0640-app.js');
const version=require('./client673.cjs').client(file).id;
assert(['0640','06354'].includes(version));
const modern=version==='0640';
const {win:a}=loadOfficialBundle(file),g=a.Game,ad=a.Adventure;
a.UI={fmt:String};
g.load();
let made=[],calls=[];
const make=g.makeMon,roll=g.fixedRoll;
g.makeMon=(id,lv,op)=>{const m=make(id,lv,op);made.push({id,option:op?.shiny,actual:!!m.shiny});return m};
g.fixedRoll=(...args)=>{calls.push(args);return roll(...args)};
const result={town:0,gifts:0,fossils:0,blocked:0};
function setup(chapter=0,counter=901,complete=false){
  const s=g.reset();
  s.trainer={id:1,since:2};
  ad.ensure();
  s.adv.chapter=s.adv.unlocked=chapter;
  s.fossilN=counter;
  s.mons=[g.makeMon(12,5)];s.team=[s.mons[0].uid];
  if(complete)for(const id of rewards.by[a.STORY.regionOf(chapter).key].ids)s.dex[id]={caught:1,n:1};
  made=[];calls=[];
  return s;
}
function check(domain,key,id,rate){
  const mon=made.find(m=>m.id===id);
  assert(mon,'the official entry point must actually create a Pokémon');
  assert.deepEqual(calls.filter(c=>['npc','fossil','gift'].includes(c[0])),modern?[[domain,key]]:[]);
  const predicted=PCP.mkRoll(wild.key,2,1)(domain,key);
  assert.equal(predicted,roll(domain,key));
  assert.equal(mon.option,modern?predicted<rate:undefined);
  if(modern)assert.equal(mon.actual,predicted<rate);
}
for(const [town,pairs] of Object.entries(a.STORY.TOWN_TRADES))for(const [give,get] of pairs){
  const s=setup(),offer={town,give,get};
  s.mons.push(make(give,30,{shiny:false}));s.npcOffers=[offer];
  const rate=g.shinyRate();
  const res=ad.npcTrade(offer);
  assert(res?.got,town+' '+give+'>'+get);
  check('npc',give+'>'+get,get,rate);
  assert.equal(s.fossilN,901);
  assert.equal(ad.npcTrade(offer),null);
  result.town++;
}
for(const [chapter,c] of a.STORY.CHAPTERS.entries())for(const step of c.steps){
  if(step.kind==='gift'&&step.gift.choices){
    for(const id of step.gift.choices){
      const s=setup(chapter),gift={...step.gift,level:15};
      s.adv.pending={type:'gift',gift};
      const rate=g.shinyRate();
      assert(ad.chooseGift(id));
      check('gift',gift.key,id,rate);
      assert.equal(s.fossilN,901);
      result.gifts++;
    }
  }else if(step.kind==='trade')for(const [item,id] of step.offers){
    const gift={key:'trade:'+step.name,trade:{[id]:item},choices:[id],level:15};
    const empty=setup(chapter);empty.adv.pending={type:'gift',gift};
    assert.equal(ad.chooseGift(id),null);assert.equal(empty.fossilN,901);
    assert(!made.length);result.blocked++;
    for(const [index,complete] of [[633,false],[634,false],[634,true],[901,false]]){
      const s=setup(chapter,index,complete),reg=a.STORY.regionOf(chapter).key;
      s.adv.pending={type:'gift',gift};s.items={[item]:1};
      const predict=()=>PCP.rewards174(PCP.slim(s,{client640:modern}),{fossil:s.fossilN,trips:[[0,[[id,reg]]]]},rewards);
      const first=predict().active[0].first[0][1],rate=g.shinyRate();
      assert.equal(rate,complete?1/1024:1/2048);
      assert(ad.chooseGift(id));
      check('fossil',index,id,rate);
      assert.equal(s.items[item],0);
      assert.equal(s.fossilN,index+Number(modern));
      if(modern)assert.equal(made.find(m=>m.id===id).actual,first);
      const next=predict().active[0].first[0][1];
      assert.equal(next,roll('fossil',s.fossilN)<g.shinyRate(reg));
      result.fossils++;
    }
  }
}
assert.deepEqual(result,{town:17,gifts:41,fossils:36,blocked:9});
console.log('PASS',version,JSON.stringify(result));
