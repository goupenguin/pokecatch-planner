'use strict';
// Clock-only sandbox. No network, storage writes, player data or browser profile.
const assert=require('node:assert/strict'),path=require('node:path');
const file=process.env.PCP_PUBLIC_APP||path.join(process.env.PCP_DIST633||'dist','public-0641-app.js');
const build=require('./client673.cjs').client(file);
const a=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
const {Game:G,Adventure:B,STORY:S,Mega:M,MegaChapters:Ch,WEATHER:W}=a;
global.self=global;
require('../chrome/core.js');require('../chrome/reminders.js');
const data=Object.fromEntries(['route','mega','wx','live','wild'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const H=3600000,roam={megaThrough:100};
const snap={client640:true,client641:true,roam,story:{chapter:31,unlocked:100},mega:{g:{},s:{}}};
let now;G.now=a.Clock.now=()=>now;
G.reset();B.ensure();G.S.adv.unlocked=100;G.S.mega={g:{},s:{}};
G.regionDone=M.open=()=>true;
const places=new Map();
for(const [k,routes] of Object.entries(data.route.r))for(const r of routes){
  for(const n of r.nodes||[])places.set(r.ci+'|'+n.nm,k);
}
const nodes=[];
for(const [ch,c] of S.CHAPTERS.entries()){
  G.S.adv.chapter=ch;
  for(const step of c.steps||[]){
    const stone=places.get(ch+'|'+step.name);
    if(step.kind!=='route'||!step.wild&&!stone)continue;
    const node={...step,ch};
    if(!a.DAYTIME.indoorNode(node))nodes.push({node,stone});
  }
}
const phase=()=>a.DAYTIME.phase().key==='night'?'night':'day';
const kinds=['rain','storm','sun',null],found=new Set();
const rainRule=M.DROPS.find(d=>d.gem==='swampertite');
assert.deepEqual([...rainRule.fam],[258,259,260]);
assert.equal(rainRule.rate,.01);assert.equal(rainRule.when,'rain');
assert.deepEqual([...rainRule.at],['hoenn:Route 104']);
now=Date.parse('2027-01-02T00:00:00+08:00');
for(const sky of kinds)for(const region of ['hoenn','kanto']){
  const cond=B.condsNow({name:'Route 104',bg:'prairie',weather:sky});
  const drop=M.dropsHere([258,259,260],'Route 104',region,cond).find(x=>x.key==='swampertite');
  assert.equal(drop?.chance,sky==='rain'&&region==='hoenn'?.01:undefined);
}
let wild=0,stone=0,raid=0,win=0;
for(const from of ['2027-01-02','2027-06-29','2027-03-26','2027-10-29']){
  const start=Date.parse(from+'T00:00:00+08:00');
  const cal=PCP.stoneCalendar(data,snap,start);
  assert.equal(cal.end,start+168*H);
  for(let i=0;i<168;i++){
    now=start+i*H;
    assert.equal(W.slot(),now/H);
    assert.equal(PCP.wildPhaseAt(now)==='night'?'night':'day',phase());
    for(const {node,stone:key} of nodes){
      const {ch,name}=node;
      G.S.adv.chapter=ch;
      const actual=W.current(node)||null;
      assert.equal(PCP.wildSky(ch,name,false,now,roam,data.wx),actual,from+' '+ch+' '+name+' '+i);
      wild++;
      if(!key)continue;
      assert.equal(PCP.stoneSky(ch,name,now,roam,data.wx),actual||'clear',from+' '+ch+' '+name+' stone '+i);
      stone++;
      if(!['swampertite','blastoisinite','medichamite','cameruptite'].includes(key))continue;
      const rule=[...M.DROPS,...M.SPOTS].find(x=>x.gem===key);
      const cond=B.condsNow(node),isOpen=cond.has(rule.when);
      const matching=cal.byKey.get(key).some(w=>w.ci===ch&&w.s<=now&&now<w.e);
      assert.equal(matching,isOpen,[from,i,ch,name,key,actual].join(' '));
      if(key==='swampertite'||key==='blastoisinite'){
        const route=data.route.r[key].find(r=>r.ci===ch&&r.nodes.some(n=>n.nm===name));
        const chance=M.dropsHere(rule.fam,name,S.regionOf(ch).key,cond).find(x=>x.key===key);
        assert.equal(!!chance,isOpen);
        assert.equal(PCP.stoneRouteChance(route,now,roam,data.wx)>0,isOpen);
        if(key==='swampertite')found.add(String(ch)+'|'+(actual||'clear'));
      }
      win++;
    }
    for(const r of Ch.RAIDS){
      const expected=Ch.active(r.key);
      const listed=cal.byKey.get(r.key).some(w=>w.raid&&w.s<=now&&now<w.e);
      assert.equal(PCP.raidHour445(r.key,now,snap),expected,from+' '+i+' '+r.key);
      assert.equal(listed,expected,from+' '+i+' '+r.key+' timetable');
      raid++;
    }
  }
  console.log('PASS',from,'168h',cal.slots.length,'intervals',wild,stone,win,raid);
}
for(const ci of [31,36])for(const w of ['rain','storm','clear'])assert(found.has(ci+'|'+w));
console.log('PASS',build.version,Intl.DateTimeFormat().resolvedOptions().timeZone,{wild,stone,win,raid});
