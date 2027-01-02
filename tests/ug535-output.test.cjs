'use strict';
// Despite a legacy favorite and an already selected loan, yield always comes first.
const assert=require('node:assert/strict');
global.self=global.window=global;
for(const f of ['core','joint-loans','combat-core569','engine-data570','calc','compute'])require('../chrome/'+f);
PCJ.setData(Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves','story'].map(k=>[k,require('../chrome/data/'+k+'.json')])));
const mons=[1,4,7].map((i,j)=>({i,u:'abc'[j],l:90,r:5,w:'box',b:[],s:0}));
const base=mons.map(m=>m.u),offer={u:'lend440-test',i:248,l:100,r:5,s:0,bonus:0,borrowed:true,group:'fav'};
const snap={seed:{id:'synthetic',since:1},mons,dexShiny:[],story:{unlocked:101,badges:['Forêt']},ugGoal:'depth',eventTeams:{},
  under:{day:PCP.ugDate(),used:{},sent:0,slots:[],next:['dark'],extra:0,regionBlocked:[],best:150,seq:4,seqKnown252:true}};
let depth=0;
PCC.ugDepth=PCC.ugDepthFast=(b,t,sh,start,n,seed,samples,meta)=>{
  const f=t.some(m=>m.borrowed)?depth:100;
  for(let i=0;i<n;i++)samples.push(f);
  if(meta)meta.seconds=1000;
  return f;
};
const errors=[];
function check(ok,msg){if(!ok)errors.push(msg)}
for(const mode of ['prefer','only'])for(depth of [90,100,110]){
  for(const selected of [false,true]){
    const current=selected?['a','b',offer.u]:[];
    const r=PCJ.run({k:'ugPicker',bay:0,b:'dark',start:1,locked:[],lend440:{auto472:true,joint535:true,base,slot:-1,
      priorityFriends:{mode,groups:['fav']},current,offers:[{...offer,selected}],rebalance689:[]}},snap,'ug535');
    const local=new Map([[offer.u,{...offer,u:'f:fav:test'}]]);
    const choices=PCP.loanOptions535({team:base},r,local,current,null,true);
    const best=PCP.jointLoans535([choices],{},{bases689:[base],priorityGroups:[PCP.inputHash('fav')]});
    const key=mode+' '+depth+' selected='+selected;
    check(!!r.borrow440?.better===(depth>100),key+' solo');
    check(best?.borrow===+(depth>100)&&best.gain===Math.max(0,depth-100),key+' batch');
    check(best?.picks?.length===1,key+' exactly one team');
  }
}
const own={team:base,group:'',gain:10,floors:2,loot:3};
const loan={team:['a','b','f:g:m'],group:'g',gain:10,floors:20,loot:90,retained:true};
for(const priorityGroups of [[],['g']]){
 const solve=gain=>PCP.jointLoans535([[own,{...loan,gain}]],{},{priorityGroups});
 for(const x of [9,10,11])check(solve(x).borrow===+(x>10),'target '+x+' prefs '+priorityGroups.length);
}
assert.deepEqual(errors,[]);

// Only the first wave is replaced. A loan can change order and free an
// owned member for another bay. The later route and dispatch source stay intact.
const head=[{bay:0,b:'dark',team:['a','b','c']},{bay:1,b:'crystal',team:['d','e','g']}]
  .map((r,i)=>({...r,number:i+1,start:25,wave:0,floor:80,seconds:60,value:80}));
const tail={...head[0],number:3,wave:1,team:['h','j','k']};
const route=[...head,tail],original=structuredClone(route);
const changed=[{...head[1],team:['d','e','a'],floor:113,value:113},
  {...head[0],team:['f:g:m','b','c'],floor:90,value:90}];
const view=PCP.ugDisplay535(route,changed);
assert.deepEqual(view.map(r=>[r.bay,r.number,r.team]),[[1,1,changed[0].team],[0,2,changed[1].team],[0,3,tail.team]]);
assert.deepEqual(view.slice(0,2).map(r=>r.cleared),[89,66]);
assert.equal(view[2],tail);
assert.deepEqual(route,original);
assert.equal(PCP.ugDisplay535(route,[{...changed[0],start:1}]),route);
assert.equal(PCP.ugDisplay535(route,[changed[0],changed[0]]),route);
assert.equal(PCP.ugDisplay535(route,null),route);
assert.equal(PCP.ugDisplay535(route,[changed[0]])[0],head[0]);
const noon=Date.parse('2026-12-31T12:00:00+08:00');
assert.equal(PCP.ugReset479({route:view},{...snap.under,day:PCP.ugDate(noon),extra:1},noon).scheduled,283);
console.log('PASS UG535 manual settings, saved loans, target win/tie/loss, single and joint');

const switched=changed.map(p=>({...p,baseStart:p.start,start:50}));
const reordered=PCP.ugDisplay535(route,switched);
assert.deepEqual(reordered.slice(0,2).map(r=>[r.bay,r.start,r.cleared]),switched.map(r=>[r.bay,50,r.floor-49]));
assert.equal(PCP.ugDisplay535(route,switched.map(p=>({...p,baseStart:1}))),route);
assert.equal(PCP.ugDisplay535(route,switched.map(p=>({...p,start:7}))),route);
assert.deepEqual(route,original,'source route must remain intact');
const src={bay:0,b:'volcanic',start:1};
const candidate={...src,baseStart:1,start:150};
const snap888={under:{best:150},ugStart:0};
assert(PCP.ugPickMatches(src,candidate,snap888));
for(const bad of [{start:151},{start:0},{start:NaN},{baseStart:150},{bay:1},{b:'dark'},{fixed252:{start:25}}])
  assert(!PCP.ugPickMatches(src,{...candidate,...bad},snap888),JSON.stringify(bad));
assert(!PCP.ugPickMatches(src,candidate,{...snap888,ugStart:1}));
assert(!PCP.ugPickMatches(src,candidate,{ugStart:0,under:{best:149}}));
assert(!PCP.ugPickMatches(src,candidate,{under:{best:150}}));
assert(PCP.ugPickMatches(src,candidate,{ugStart:0,under:{best:5,top:150}}));
