'use strict';
// Compare the same daily tile calls. Snapshots have all six badges so that
// both revisions agree on the displayed result in the performance cases.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.argv[2]||'dist/base488';
function load(dir){
  const c={console};c.self=c;c.globalThis=c;
  const src=fs.readFileSync(path.join(dir,'chrome/core.js'),'utf8');
  if(process.argv.includes('--vm'))vm.runInNewContext(src,c);
  else new Function('self','window','globalThis',src)(c,c,c);
  return c.PCP;
}
const pair=[load(root),load('.')],now=Date.parse('2026-12-25T12:00Z'),day=pair[0].ugDate(now);
const regs=['kanto','johto','hoenn','sinnoh','unova','kalos'];
const batch=Array.from({length:40},(_,i)=>({
  story:{badges:['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos']},
  candy:{runs:2,played:day},bloc:{runs:2,played:day},under:{day,extra:0,sent:8,slots:[]},
  raidDaily:{day,draw:{reg:regs[i%6],day,regs},done:i%2?regs:[]}
}));
for(const s of batch)assert.equal(...pair.map(P=>JSON.stringify(P.dailyTiles(s,now))));
function time(P,n){
  const start=performance.now();let count=0;
  for(let i=0;i<n;i++)count+=P.dailyTiles(batch[i%batch.length],now).length;
  return [count,performance.now()-start];
}
const times=[[],[]];
for(let i=0;i<11;i++){
  let count;
  for(const j of i%2?[0,1]:[1,0]){
    const [value,ms]=time(pair[j],20000);
    if(count!=null)assert.equal(value,count);count=value;
    if(i>=2)times[j].push(ms);
  }
}
const [a,b]=times.map(rows=>rows.sort((a,b)=>a-b)[4]);
console.log('dailyTiles 20000, 40 saves, 9 runs, median',a.toFixed(2),b.toFixed(2),(100*b/a).toFixed(1)+'%');
