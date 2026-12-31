'use strict';
// 0.6.40 public bundle only. No game account or network.
const assert=require('node:assert/strict'),path=require('node:path');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const file=path.join(process.env.PCP_DIST633||'dist','public-0640-app.js');
assert.equal(require('./client673.cjs').client(file).id,'0640');
global.self=global;
for(const f of ['core','pichu','calc','pension-view'])require('../chrome/'+f);
const D=Object.fromEntries(['species','evo','live','xp'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const A=loadOfficialBundle(file).win,G=A.Game;A.UI={fmt:String};G.load();
let now=1700000000000;
A.Clock={now:()=>now,sure:true};
const reg=['kanto','johto','hoenn','sinnoh','unova','kalos'];
for(const r of A.STORY.REGIONS)if(r.key)r.open=reg.includes(r.key);
const mon=(id,uid,level=72,rank=3,shiny=false,reg='kanto')=>({id,uid,level,rank,reg,shiny,xp:0});
const sample=fn=>{
 const s=G.freshState();
 s.trainer={id:633,since:777};s.travel={to:reg.slice()};
 G.sandbox(s,()=>{A.Adventure.ensure();s.adv.unlocked=101;s.adv.badges=reg.map(r=>'Maître '+r[0].toUpperCase()+r.slice(1));
 Object.assign(s.pension,{tick:now,pts:44000,lvSeen:8,supIn:1,laid:0,egg:0});fn(s)});
};
const link=side=>({from:'kanto',to:'kalos',side,stash:{team:[],money:0,items:{}}});
sample(s=>{
 s.link=link('to');
 assert.equal(G.regionDone('kalos'),true);
 for(const r of ['kanto','kalos'])for(const shiny of [false,true]){
   const m=mon(17201,r+shiny,5,0,shiny,r);
   assert.equal(G.isDup(m,r),false);
   assert(!G.receive(m,{home:r,byLevel:false}).dup);
   assert.equal(G.isDup(m,r),true);
   assert(G.receive({...m,uid:'dup'+m.uid},{home:r,byLevel:false}).dup);
 }
 assert.equal(s.mons.length,4);
 assert.match(PCP.pichu.spikyStatus527(PCP.slim(s)),/本侧.*普通 1.*闪光 1.*另侧.*普通 1.*闪光 1/);
 assert.equal(G.reconnect().merged.length,1);
 assert.equal(s.mons.length,3);assert.equal(s.mons.filter(m=>m.shiny).length,2);
 assert.match(PCP.pichu.spikyStatus527(PCP.slim(s)),/普通 1.*闪光 2/);
 console.log('PASS duplicate rejection and reconnect, 1 normal and 2 shiny');
});
for(const mode of ['four','clocks','tie','link','cap','type','xp','copy','ditto','support','spiky'])sample(s=>{
 const aid={type:[322],xp:[531],copy:[531,151],support:[132]}[mode]||[];
 const pens=mode==='four'?[74451,72821,73731,70062]:mode==='ditto'||mode==='support'?[132]:mode==='spiky'?[17201]:[70062,6];
 const kids=mode==='four'?[443,281,373,4]:mode==='ditto'||mode==='support'?[132]:mode==='spiky'?[172,25,26,17201]:[4,5,6];
 const p=s.pension;
 p.mons=pens.map((id,i)=>({mon:mon(id,'p'+i,100,5,!i||mode==='four'),candy:mode==='tie'?90000:90000+30000*i}));
 p.mons.push(...aid.map((id,i)=>({mon:mon(id,'a'+i,75,5),candy:0,sup:1})));
 s.mons=kids.map((id,i)=>mon(id,'k'+i,72+i));
 if(mode==='cap'){s.adv.unlocked=0;s.adv.badges=[];s.mons.forEach(x=>{x.level=19;x.rank=0})}
 if(mode==='link'){s.link=link('from');s.mons[2].reg='kalos'}
 if(!['four','cap','ditto','support','spiky'].includes(mode)){
  const h=s.mons[0];h.level=99;h.xp=G.xpForNext(99,h)-1;
 }
 assert(G.pensionUnlocked());assert.equal(G.pensionCandyGoal(p.mons[0].mon),300000);
 const snap=PCP.slim(s),rows=PCP.pensionEstimates(snap,D,[null,null,70,80,90,96]);
 assert.equal(rows.length,pens.length,'helpers must not donate');
 const members=[...new Set(rows.flatMap(r=>r.family.members))];
 const actual=G.collection('kanto').filter(m=>m.level<100&&pens.some(id=>G.candyFamily(id)===G.candyFamily(m.id)));
 assert.deepEqual(members.map(m=>m.mon.u).sort(),Array.from(actual,m=>m.uid).sort(),mode+' recipients');
 const done=new Set(),first=new Set();
 let at=0,turns=0;
 for(;turns<5000&&done.size<members.length;turns++){
   const dt=Math.min(...p.mons.filter(m=>!m.sup).map(x=>300000-x.candy));now+=dt;at+=dt;
   const events=G.pensionTick().filter(e=>e.type==='candy');assert(events.length);
   for(const event of events)for(const fed of event.fed){
     const row=members.find(m=>m.mon.u===fed.uid);assert(row,mode+' missing recipient');
     if(!first.has(fed.uid)){assert.equal(row.nextXp,fed.amount,mode+' XP');assert.equal(row.nextMs,at);first.add(fed.uid)}
     if(fed.levels>0&&fed.level-fed.levels===row.mon.l)assert.equal(row.levelMs,at,mode+' level');
     if(fed.levels>0&&fed.level-fed.levels<row.line&&fed.level>=row.line)assert.equal(row.feedMs,at,mode+' feed');
     if(fed.level===row.cap){assert.equal(row.capMs,at,mode+' cap');done.add(fed.uid)}
   }
 }
 assert.equal(done.size,members.length,mode);
 console.log('PASS',mode,turns,'events',members.length,'recipients');
});

// For the same serial, move Shaymin's first feeding before or after the
// next birth. Check both parent colours and preloaded charges.
sample(s=>{
 let checks=0,missed=0;
 const p=s.pension;
 for(const helper of [null,492,49201])for(const active of [0,1,4])
 for(const progress of [190,235,239])for(const stock of [0,1,4,20]){
   const dt=240-progress;
   for(const i of [0,5,17,61,119,252]){
     s.items={'belue-berry':stock};
     Object.assign(p,{laid:i,egg:progress*60000,bx:active,eggs:[],tick:now,prep:{feed:0},
       mons:[{mon:mon(25,'guest',82,1,true),candy:0},{mon:mon(132,'ditto',80,5,true),sup:1,candy:0}]});
     if(helper)p.mons.push({mon:mon(helper,'helper',80,5),sup:1,candy:0});
     const snap=PCP.slim(s),raw=PCP.eggWindows(snap),actual=PCP.pichu.firstEggs749(snap,raw);
     const expected=[null,null];
     for(let j=1;j<=8192&&expected.includes(null);j++){
       const enabled=!!helper&&j>Math.max(active,dt<=5?1:0)&&j<=Math.max(active,dt<=5?1:0)+stock;
       for(const c of [0,1]){
         const egg={k:i+j-1,id:172,reg:'kanto',sd:G.support('eggs'),sp:c?2:0,bx:j<=active||enabled};
         if(expected[c]===null&&G.fixedRoll('egg',egg.k)<G.eggRate(egg))expected[c]=j;
       }
     }
     if(raw[3]===1&&actual[1]!==1&&progress>=235&&active===0&&helper&&stock)missed++;
     assert.deepEqual(actual,expected,'advice '+[helper,active,progress,stock,i]);
     checks++;
   }
 }
 assert(missed>0);
 console.log('PASS first shiny for both colours',checks,'including',missed,'early births');
});
