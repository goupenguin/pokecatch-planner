'use strict';
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const root=require('node:path').resolve(__dirname,'..');
function load(source){
  const self={};
  new Function('self',source)(self);
  self.PCB.set(structuredClone(require('../chrome/data/bloc.json')));
  self.PCB.setMoves(require('../chrome/data/moves.json'));
  return self.PCB;
}
const old=load(execFileSync('git',['show','72ca2c5:chrome/bloc.js'],{cwd:root,encoding:'utf8'}));
const current=load(fs.readFileSync(root+'/chrome/bloc.js','utf8'));
const bosses=Object.keys(require('../chrome/data/bloc.json').bosses);
const pairs=[[643,64602],[644,64601],[643,64601],[644,64602],[70031,3],[73841,384],
  [70031,73841],[479,47901],[49301,49304],[25,25],[70031,25],[646,64602]];
const teams=[],bonus=()=>.1;
let valid=0;
for(let n=0;n<2400;n++){
  const t=Array.from({length:10},(_,j)=>({i:30+(n*17+j*31)%350,u:n*10+j,l:80+n%21,r:j%5,s:j%2}));
  if(n%2){
    const [a,b]=pairs[(n>>1)%pairs.length],p=(n>>2)%10,q=(p+1+(n>>3)%9)%10;
    t[p].i=a;t[q].i=b;
    if(n%4===3)t.reverse();
    if(n%17===0)t[9].u=String(t[0].u);
  }
  const day={day:'2026-01-'+String(1+n%28).padStart(2,'0'),boss:bosses[Math.floor(n/2)%bosses.length],
    taste:['atk','def','spa','spd','spe','all'][Math.floor(n/7)%6],attempt:1+(n>>1)%2};
  assert.equal(current.legal(t),old.legal(t));
  const expected=old.plan(t,day,bonus);
  assert.deepEqual(current.plan(t,day,bonus),expected);
  if(expected)valid++;
  teams.push(t);
}
assert(valid>=1000&&valid<2200);
for(const boss of bosses){
  const pool=teams[0].concat(teams[3].slice(0,6));
  const opts={today:'2026-01-04',cand:14,attempt:2};
  const expected=old.best(boss,'spe',pool,bonus,opts);
  assert.equal(expected.team.length,10);
  assert.deepEqual(current.best(boss,'spe',pool,bonus,opts),expected);
}
function bench(B){
  let count=0;
  const start=performance.now();
  for(let i=0;i<10;i++)for(const team of teams)count+=B.legal(team);
  return [performance.now()-start,count];
}
const times=[[],[]];
for(let i=0;i<12;i++){
  const a=i%2,first=bench([old,current][a]),second=bench([old,current][1-a]);
  assert.equal(first[1],second[1]);
  if(i>=2){times[a].push(first[0]);times[1-a].push(second[0])}
}
const median=times.map(t=>{t.sort((a,b)=>a-b);return (t[4]+t[5])/2});
console.log({teams:teams.length,valid,searches:bosses.length,median,ratio:median[1]/median[0]});
