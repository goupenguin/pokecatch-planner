'use strict';
// Keep the two-/three-card checks equivalent to the single-add rule.
// If a baseline is supplied, compare every intermediate operation as well.
const assert=require('node:assert/strict'),path=require('node:path');
global.self=global;
require('../chrome/core.js');
const species=require('../chrome/data/species.json');
function load(dir){
  for(const name of ['calc','team-switch630'])require(path.resolve(dir,'chrome',name+'.js'));
  PCC.setData({species});
  return {C:PCC,plan:PCTeamSwitch630.planEventOps};
}
const reference=process.env.PCP_BASE689&&load(process.env.PCP_BASE689);
const api=load(path.resolve(__dirname,'..')),C=api.C;
const ruleList=[{},C.BOSSRULE.plain,{elite:true},C.BOSSRULE.ug,C.BOSSRULE.mega,{maxMega:2},{maxMega:0},{legNoShiny:true}];
const tricky=[1,3,6,25,150,386,38601,479,47901,493,642,646,64601,64602,643,644,70031,70061,70062,71501,71502];
const kinds=tricky.flatMap((i,k)=>[0,1].map(s=>({i,s,u:'c'+k+'-'+s})));
const check=(team,rule)=>{
  const seen=[];
  const expected=team.every(v=>{
    const m=v.m||v;
    if(!C.canAdd(seen,m,rule))return false;
    seen.push(m);
    return true;
  });
  assert.equal(C.teamLegal(team,rule),expected);
  if(reference)assert.equal(reference.C.teamLegal(team,rule),expected);
};
let teams=0;
for(const rule of ruleList)for(const a of kinds)for(const b of kinds){
  const t=[a,{m:b}];check(t,rule);teams++;
  for(const c of kinds){check([...t,c],rule);teams++}
}
for(const u of [1,'1',null,'null',undefined,'undefined','']){
  for(const v of [1,'1',null,'null',undefined,'undefined','']){
    check([{i:1,u},{i:4,u:v}],{});
    check([{i:1,u:0},{i:4,u},{i:7,u:v}],{});
    teams+=2;
  }
}
console.log('PASS pairs and trios',teams);
const members=new Map();
for(let i=0;i<32;i++){
  members.set('a'+i,{u:'a'+i,i:i+1,s:0});
  members.set('b'+i,{u:'b'+i,i:i+51,s:1});
  members.set('f:l:'+i,{u:'f:l:'+i,i:i+91,s:1,borrowed:true});
}
let edits=0,gestures=0;
function run({plan,C},start,target,kind,full,loanFirst){
  const rule=kind==='elite'?C.BOSSRULE.mega:C.BOSSRULE.plain;
  const opts={path:full,loanFirst,swap:kind==='party',legalTeam:t=>C.teamLegal(t,rule),
    tapKey:kind==='factory'?m=>C.teamKey(m.i,m.s,rule):null};
  return plan(start,target,members,rule,opts);
}
for(const n of [2,3,6,10]){
  const active=Array.from({length:n},(_,k)=>'a'+k),next=active.map((_,k)=>'b'+k);
  for(const kind of ['plain','elite','factory','party'])for(let prefix=0;prefix<=n;prefix++){
    const start=Object.freeze(active.map((u,i)=>i<prefix?u:''));
    for(const loan of [-1,0,n-1])for(const loanFirst of [false,true]){
      for(const raw of [next,active,active.toReversed(),active.with(prefix%n,next[0])]){
        const target=Object.freeze(loan<0?raw.slice():raw.with(loan,'f:l:'+loan));
        const row=start.filter(Boolean);
        let current=start;
        // The native picker requests a new batch after a short path, e.g.
        // a preflight removal before a fresh replacement. Check each receipt.
        for(let step=0;step<=3*n;step++){
          const ops=run(api,current,target,kind,true,loanFirst);
          if(reference)assert.deepEqual(ops,run(reference,current,target,kind,true,loanFirst));
          const first=run(api,current,target,kind,false,loanFirst);
          if(reference)assert.deepEqual(first,run(reference,current,target,kind,false,loanFirst));
          if(!ops.length)break;
          for(const op of ops){
            const from=row.indexOf(op.uid);
            if(op.type==='move'){
              assert(from>=0);
              if(kind==='party')[row[from],row[op.to]]=[row[op.to],row[from]];
              else row.splice(op.to,0,row.splice(from,1)[0]);
            }else if(op.type==='remove')row.splice(from,1);
            else if(op.type==='add')row.splice(op.to,0,op.uid);
            else row[op.to]=op.uid;
            assert.deepEqual(row,op.expected.filter(Boolean));
            assert(C.teamLegal(row.map(u=>members.get(u)),C.BOSSRULE.plain));
            assert(row.filter(u=>u.startsWith('f:')).length<=1);
            gestures++;
          }
          current=Object.freeze(ops.at(-1).expected);
          if(current.every((u,i)=>u===target[i]))break;
        }
        assert.deepEqual(row,target);
        edits++;
      }
    }
  }
}
console.log('PASS compact, partial, complete, loan first, first gesture and full path',edits,gestures);
