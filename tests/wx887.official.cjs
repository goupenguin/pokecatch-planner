'use strict';
// Clock-only sandbox. No network, storage writes, player data or browser profile.
const assert=require('node:assert/strict'),path=require('node:path');
const file=process.env.PCP_PUBLIC_APP||path.join(process.env.PCP_DIST633||'dist','public-0641-app.js');
const build=require('./client673.cjs').client(file);
const a=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
const {Game:G,Adventure:B,STORY:S,Mega:M,MegaChapters:Ch,WEATHER:W}=a;
global.self=global;
require('../chrome/core.js');require('../chrome/reminders.js');
const data=Object.fromEntries(['route','mega','live','wild'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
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
// VX590/VX600 freeze Home at this instant. The old schedule missed the
// one-hour Blastoise window on Route 1. Verify both edges in the game.
const homeStart=Date.parse('2026-12-26T14:00:00+08:00');
const firstRoute=nodes.find(x=>x.node.ch===0&&x.node.name==='Route 1').node;
G.S.adv.chapter=0;
const homeCalendar=PCP.stoneCalendar(data,snap,homeStart-H);
for(const offset of [-1,0,1,H-1,H,H+1]){
  now=homeStart+offset;
  const canDrop=M.dropsHere([7,8,9],firstRoute.name,'kanto',B.condsNow(firstRoute))
    .some(x=>x.key==='blastoisinite');
  assert.equal(canDrop,offset>=0&&offset<H,'native Route 1 at '+offset);
  assert.equal(homeCalendar.byKey.get('blastoisinite').some(r=>r.ci===0&&r.s<=now&&now<r.e),canDrop);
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
  assert.equal(drop?.chance,sky==='rain'&&region==='hoenn' ? .01 : undefined);
}
let wild=0,stone=0,raid=0,win=0;
for(const from of ['2027-01-02','2027-06-29','2027-03-26','2027-10-29']){
  const start=Date.parse(from+'T00:00:00+08:00');
  const cal=PCP.stoneCalendar(data,snap,start);
  assert.equal(cal.end,start+168*H);
  const step=new Date(start).getTimezoneOffset()%60 ? 0.25 : 1;
  for(let i=0;i<168;i+=step){
    now=start+i*H;
    assert.equal(W.slot(),Math.floor(now/H));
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
      assert.equal(PCP.nextMegaHour(r.key,now,snap)===Math.floor(now/H)*H,expected,from+' '+i+' '+r.key+' next slot');
      assert.equal(listed,expected,from+' '+i+' '+r.key+' timetable');
      raid++;
    }
  }
  console.log('PASS',from,'168h',cal.slots.length,'intervals',wild,stone,win,raid);
}
for(const ci of [31,36])for(const w of ['rain','storm','clear'])assert(found.has(ci+'|'+w));
console.log('PASS',build.version,Intl.DateTimeFormat().resolvedOptions().timeZone,{wild,stone,win,raid});

// Test the actual client with live and previous buff windows. A one-hour
// extension can occupy the hour before a natural raid, which must then skip.
const base=Date.parse('2027-01-02T00:00Z');
let checked=0,corrected=0;
const active0=new Map();
for(let i=-1;i<168;i++){
  now=base+i*H;
  for(const r of Ch.RAIDS)active0.set(r.key+'|'+i,Ch.active(r.key));
}
for(let i=0;i<168;i+=8){
  const at=base+(i-1)*H+1000,until=at+8*H;
  for(const side of ['main','to']){
    G.S.link={side};
    const buff={at,until,was:[at-6*H,at-1],side:'from'};
    G.S.buffs={roam:buff};
    const boosted={...snap,buffs:G.S.buffs,linkSide:side};
    const cal=PCP.stoneCalendar(data,boosted,base+i*H);
    for(let j=i;j<i+8;j++){
      now=base+j*H;
      for(const r of Ch.RAIDS){
        const key=r.key,want=Ch.active(key);
        if(!want&&active0.get(key+'|'+j))corrected++;
        assert.equal(PCP.raidHour445(key,now,boosted),want,'berry '+side+' '+j+' '+key);
        assert.equal(cal.byKey.get(key).some(w=>w.raid&&w.s<=now&&now<w.e),want,'calendar berry '+side+' '+j+' '+key);
        checked++;
      }
    }
  }
}
assert(corrected>0);
console.log('PASS',checked,'raid checks with berry and recipient link',corrected,'overlaps');
