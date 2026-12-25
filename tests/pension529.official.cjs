'use strict';
// Unmodified game functions in a local sandbox. All dates and rosters synthetic.
const assert=require('node:assert/strict');
const {APP,g,e4:o,setNow}=require('./public0632.cjs')();
global.self=global;for(const f of ['core','pichu','calc'])require('../chrome/'+f);
const D=Object.fromEntries(['evo','species','xp','live'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const key=require('../chrome/data/wild.json').key;
const now=1700000000000;
const regions=['kanto','johto','hoenn','sinnoh','unova','kalos'];
function sample(cb){
 for(const r of APP.STORY.REGIONS)if(r.key)r.open=regions.includes(r.key);
 const s=g.freshState();
 s.trainer={id:3,since:456};s.travel={to:regions.slice()};
 g.sandbox(s,()=>{setNow(now);APP.Adventure.ensure();s.adv.unlocked=101;cb(s)});
}
const m=(id,uid,level=72,rank=3,shiny=false,reg='kanto')=>({id,uid,level,rank,reg,shiny,xp:0});
const link=side=>({from:'kanto',to:'kalos',side,stash:{money:0,items:{},team:[]}});
sample(s=>{
 s.link=link('to');
 assert.equal(o.nt(17201),true);
 assert.equal(APP.FORMS.hatchForm(17201),17201);assert(!APP.FORMS.regionOf(17201));
 for(const reg of ['kanto','kalos'])for(const shiny of [false,true]){
   const h=m(17201,'p'+reg+shiny,5,0,shiny,reg);
   assert.equal(o.At(h,reg),false);
   assert(!o.yr(h,{home:reg,byLevel:false}).dup);assert.equal(o.At(h,reg),true);
   assert(o.yr({...h,uid:'duplicate'+h.uid},{home:reg,byLevel:false}).dup);
   assert.equal(o.As(reg,shiny).filter(x=>x.id===h.id).length,1);
   s.pension.laid=829;
   const parent=m(25,'p',100,5,shiny,reg);
   assert.equal(o.si([{mon:parent}]).reg,reg);
 }
 assert.equal(s.mons.length,4);
 assert.match(PCP.pichu.spikyStatus527(PCP.slim(s)),/本侧.*普通 1.*闪光 1.*另侧.*普通 1.*闪光 1/);
 const merged=o.bs();
 assert.equal(merged.merged.length,1);assert.equal(s.mons.length,3);
 assert.equal(s.mons.filter(x=>x.shiny).length,2);
 assert.match(PCP.pichu.spikyStatus527(PCP.slim(s)),/普通 1.*闪光 2/);
 console.log('PASS original At As yr and link merge: 1 normal and 2 shiny');
});
sample(s=>{
 const parent=m(25,'p',100,5,true,'johto');
 let found=0;
 for(let id=1;id<=512&&found<3;id++){
   s.trainer={id,since:456};s.pension.laid=829;
   let fruit=0,natural=0;
   for(let j=0;j<536;j++){
     s.pension.bx=1;
     const egg=o.si([{mon:parent}]);
     assert.equal(egg.k,829+j);
     if(o.ra(egg))fruit||=830+j;
     if(fruit&&fruit<=853)break;
     const plain={...egg};delete plain.bx;
     if(o.ra(plain)){natural=830+j;break}
   }
   if(!fruit||fruit<=853||!natural)continue;
   const report=PCP.pichu.eggTable166({seed:s.trainer,eggLaid:829,johtoEgg183:true,mons:[],eggs:[],belue:0},key,true);
   assert.match(report,/四档都不闪/);
   assert(report.includes('#'+fruit+' 闪亲'));assert(report.includes('#'+natural+' 闪亲可自然闪'));
   found++;
 }
 assert.equal(found,3);
 console.log('PASS original #830-853 dry sequences and next natural or boosted egg x3');
});
for(const mode of ['four','clocks','tied','link','cap'])sample(s=>{
 const pens=mode==='four'?[74451,72821,73731,70062]:[70062,6];
 const kids=mode==='four'?[443,281,373,4]:[4,5,6];
 s.pension.tick=now;
 s.pension.mons=pens.map((id,i)=>({mon:m(id,'p'+i,100,5,!i||mode==='four'),candy:mode==='tied'?90000:90000+30000*i}));
 s.mons=kids.map((id,i)=>m(id,'k'+i,72+i,3));
 if(mode==='cap'){s.adv.unlocked=0;s.adv.badges=[];s.mons.forEach(x=>{x.level=19;x.rank=0})}
 if(mode==='link'){s.link=link('from');s.mons[2].reg='kalos'}
 if(mode!=='four'&&mode!=='cap'){const h=s.mons[0];h.level=99;h.xp=o.levelCost(99,h)-1}
 assert(o.j());assert.equal(o.wo528(s.pension.mons[0].mon),300000);
 const snap=PCP.slim(s),rows=PCP.pensionEstimates(snap,D,[null,null,70,80,90,96]);
 const members=[...new Set(rows.flatMap(x=>x.family.members))];
 assert.equal(members.length,mode==='link'?2:kids.length);
 const seen=new Set(),first=new Set();
 let at=0,turns=0;
 for(;turns<5000&&seen.size<members.length;turns++){
   at+=Math.min(...s.pension.mons.map(x=>300000-x.candy));
   setNow(now+at);const events=o.mi().filter(x=>x.type==='candy');assert(events.length);
   for(const event of events)for(const fed of event.fed){
     const row=members.find(x=>x.mon.u===fed.uid);assert(row,'unaccounted recipient');
     if(!first.has(fed.uid)){assert.equal(row.nextXp,fed.amount,mode+' XP');assert.equal(row.nextMs,at);first.add(fed.uid)}
     if(fed.levels>0&&fed.level-fed.levels===row.mon.l)assert.equal(row.levelMs,at,mode+' level');
     if(fed.levels>0&&fed.level-fed.levels<row.line&&fed.level>=row.line)assert.equal(row.feedMs,at,mode+' feed');
     if(fed.level===row.cap){assert.equal(row.capMs,at,mode+' cap');seen.add(fed.uid)}
   }
 }
 assert.equal(seen.size,members.length,mode);
 assert(members.every(row=>o.ta(s.mons.find(h=>h.uid===row.mon.u))),mode+' official cap');
 console.log('PASS pension ticks '+mode,turns,'events',members.length,'recipients');
});
