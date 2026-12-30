'use strict';
// Test the same public purity contract as the picker. All timed cases finish
// every gesture, including the last receipt. No rendering or network timing.
const path=require('node:path'),assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
const species=require('../chrome/data/species.json');
function load(dir){
  require(path.resolve(dir,'chrome/calc.js'));
  require(path.resolve(dir,'chrome/team-switch630.js'));
  PCC.setData({species});
  return {C:PCC,plan:PCTeamSwitch630.planEventOps};
}
const sample=process.argv.includes('--sample');
const baseline=!sample&&process.env.PCP_BASE689&&load(process.env.PCP_BASE689);
const current=load(sample&&process.env.PCP_SAMPLE689||path.resolve(__dirname,'..'));
const {C}=current,all=Object.keys(species.sp).map(Number);
const exclusion=(a,b)=>C.megaPair(a,b)||C.RULES.APART.some(([id,others])=>
  a===id&&others.includes(b)||b===id&&others.includes(a));
for(const a of all)for(const b of all)assert.equal(C.apart(a,b),exclusion(a,b));
const rules=[...Object.values(C.BOSSRULE),{maxLeg:0,maxMega:0},{maxLeg:3,maxMega:2,legNoShiny:true},{}];
const tricky=[386,38601,38602,47901,479,646,64601,64602,643,644,6,70061,70062,3,70031,150,71501,71502,25,25];
let rng=689;
const rand=n=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)>>>8)%n;
for(let i=0;i<75000;i++){
  const t=Array.from({length:rand(11)},(_,j)=>{
    const id=rand(3)?all[rand(all.length)]:tricky[rand(tricky.length)],u=rand(6)?j:String(rand(8));
    const m={i:id,s:rand(2),u:rand(10)?u:undefined};
    return rand(3)?m:{m};
  });
  const rule=rules[rand(rules.length)],seen=[];
  const expected=t.every(x=>{
    const m=x.m||x;
    if(!C.canAdd(seen,m,rule))return false;
    seen.push(m);return true;
  });
  assert.equal(C.teamLegal(t,rule),expected);
  if(baseline)assert.equal(baseline.C.teamLegal(t,rule),expected);
}
console.log('PASS',all.length**2,'ordered species pairs, 75000 teams and game rules');
const pool=Array.from({length:1544},(_,i)=>({u:'m'+i,i:i<160?i+1:all[i%all.length],s:+(i>=910)}));
const members=new Map(pool.map(m=>[m.u,m]));
const six=n=>Array.from({length:n},(_,i)=>'m'+(30+i)),old=n=>Array.from({length:n},(_,i)=>'m'+(10+i));
for(let i=0;i<10;i++){
  members.set('f:L:'+i,{i:50+i,u:'f:L:'+i,s:0,borrowed:true});
  members.set('copy'+i,{i:31+i,u:'copy'+i,s:0});
}
const rows=[];
function add(key,size,goal,start,opts={}){
  rows.push({key,goal,start:start.concat(Array(size-start.length).fill('')),opts});
}
for(const [name,n,kind] of [['festival',2],['under',3,'ug'],['boss',6,'elite'],['mega',6,'mega'],['legend',6,'legend'],['league',6,'league'],['world',6],['factory',6],['bloc',10],['party',6]]){
  const opts={rule:kind||'plain',swap:name==='party',factory:name==='factory'||name==='bloc'};
  add(name,n,six(n),[],opts);
  add(name,n,six(n),old(n),opts);
  add(name,n,six(n),six(n).toReversed(),opts);
  add(name,n,six(n),six(n).with(1,old(n)[0]),opts);
  add(name,n,six(n),six(n),opts);
  if(opts.factory){
    add(name,n,six(n),six(n).map((_,i)=>'copy'+i),opts);
    add(name,n,six(n),['copy2',six(n)[1],'copy0',...six(n).slice(4)],opts);
  }
  if(kind)add(name,n,six(n).with(n-1,'f:L:0'),['f:L:1',...six(n).slice(1)],opts);
}
const raid=[...six(2),'f:L:0','f:L:1','f:L:2','f:L:3'];
for(const start of [[],six(1),[...old(2),'f:L:7','f:L:5','f:L:6','f:L:4'],[...six(2),'f:L:3','f:L:2','f:L:1','f:L:0'],raid])
  add('daily',6,raid,start,{daily:true});
function measure(engine,cases,reps,validate=false){
  const {C,plan}=engine;
  let calls=0,checked=0,gestures=0,signature=0;
  const t=performance.now(),cpu=process.cpuUsage();
  for(let rep=0;rep<reps;rep++)for(const {key,goal,start,opts} of cases){
    let row=start;
    const rule=C.BOSSRULE[opts.rule||'plain'];
    const legalTeam=t=>{checked++;return C.teamLegal(t,rule)};
    const tapKey=opts.factory?m=>C.teamKey(m.i,m.s,rule):null;
    const params={path:true,swap:opts.swap,daily:opts.daily,legalTeam,tapKey};
    for(let n=0;n<32;n++){
      calls++;
      const ops=plan(row,goal,members,rule,params);
      if(!ops.length)break;
      for(const op of ops){
        gestures++;
        if(validate){
          const next=row.filter(Boolean),from=next.indexOf(op.uid);
          if(op.type==='move'){
            assert(from>=0);
            if(opts.swap)[next[from],next[op.to]]=[next[op.to],next[from]];
            else next.splice(op.to,0,next.splice(from,1)[0]);
          }else if(op.type==='remove')next.splice(from,1);
          else if(op.type==='add')next.splice(op.to,0,op.uid);
          else next[op.to]=op.uid;
          assert.deepEqual(next,op.expected.filter(Boolean));
          assert(C.teamLegal(next.map(u=>members.get(u)),rule));
          assert(start.filter(u=>goal.includes(u)).every(u=>next.includes(u)));
        }
        row=op.expected;
      }
      if(row.every((u,i)=>u===(goal[i]||'')))break;
    }
    signature+=row.length;
    if(validate)assert.deepEqual(row,goal,key);
  }
  const used=process.cpuUsage(cpu);
  return {calls,checked,gestures,ms:performance.now()-t,cpu:(used.user+used.system)/1000,signature};
}
// Keep each engine in its own process for timing. A shared call site can
// otherwise optimize for the first implementation even on identical input.
const jobs=[['combined',rows,100]];
if(process.argv.includes('--perf'))for(const key of new Set(rows.map(r=>r.key)))
  jobs.push([key,rows.filter(r=>r.key===key),key==='daily'?24:key==='bloc'?120:600]);
if(sample){
  const scale=Number(process.env.PCP_SCALE689||1);
  assert(Number.isSafeInteger(scale)&&scale>0);
  measure(current,rows,1,true);
  const values={};
  for(const [name,list,reps] of jobs){
    measure(current,list,Math.max(2,Math.floor(reps*scale/5)));
    values[name]=measure(current,list,reps*scale);
  }
  console.log(JSON.stringify(values));
  return;
}
// The same proposal can be used to verify a visible editor and saved receipt.
// Reordering a full main party must not mutate either of those inputs.
const got=measure(current,rows,1,true);
for(const n of [3,6,10]){
  const rule=C.BOSSRULE.plain,legalTeam=team=>C.teamLegal(team,rule);
  const opts={path:true,legalTeam};
  const good=six(n),before=old(n);
  const trial=measure(current,[{goal:good,start:before,opts:{rule:'plain'}}],1,true);
  assert.equal(trial.checked,1);
  assert.equal(trial.gestures,n);
  assert.throws(()=>current.plan(before,good.with(1,'copy0'),members,rule,opts));
  assert.throws(()=>current.plan(before,good.with(0,'f:L:0').with(1,'f:L:1'),members,rule,opts));
  const mixed=before.with(1,'copy0');
  const conflict=current.plan(mixed,good,members,rule,opts);
  assert(conflict.length);
  for(const op of conflict)assert(legalTeam(op.expected.filter(Boolean).map(u=>members.get(u))));
}
measure(current,rows.map(r=>({...r,start:Object.freeze(r.start.slice()),goal:Object.freeze(r.goal.slice())})),1,true);
if(baseline){
  const old=measure(baseline,rows,1,true);
  assert.equal(old.gestures,got.gestures);
  console.log('one pass',JSON.stringify({old,got}));
  const med=xs=>{
    const sorted=xs.toSorted((a,b)=>a-b),mid=sorted.length>>1;
    return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
  };
  const isolated=process.argv.includes('--isolated'),runs=[[],[]];
  if(isolated){
    const {execFileSync}=require('node:child_process');
    const args=[__filename,'--sample',...(process.argv.includes('--perf')?['--perf']:[])];
    for(const i of [0,1,1,0,0,1,1,0,0,1,1,0]){
      const text=execFileSync(process.execPath,args,{windowsHide:true,encoding:'utf8',
        env:{...process.env,PCP_SAMPLE689:i?'':process.env.PCP_BASE689}});
      runs[i].push(JSON.parse(text.trim().split('\n').at(-1)));
    }
  }
  function report(name,list,reps){
    const engines=[baseline,current],results=runs.map(series=>series.map(r=>r[name]));
    if(isolated){
      reps*=Number(process.env.PCP_SCALE689||1);
      for(const r of results.flat()){
        assert.equal(r.gestures,results[0][0].gestures);
        assert.equal(r.signature,results[0][0].signature);
      }
    }else{
      for(const e of engines)measure(e,list,Math.max(2,Math.floor(reps/5)));
      for(const i of [0,1,1,0,0,1,1,0,0,1])results[i].push(measure(engines[i],list,reps));
    }
    const pair=k=>results.map(xs=>+med(xs.map(r=>r[k])).toFixed(2)),time=pair('ms');
    console.log(name,JSON.stringify({reps,calls:pair('calls'),legal:pair('checked'),ms:time,cpu:pair('cpu'),ratio:+(time[1]/time[0]).toFixed(3)}));
  }
  for(const job of jobs)report(...job);
}
console.log('PASS',rows.length,'edits, legal teams, exact saved order and retained members',got.gestures,'gestures');