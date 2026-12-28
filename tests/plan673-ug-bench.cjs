'use strict';
// node tests/plan673-ug-bench.cjs <previous unpacked extension> [candidate]
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
function load(dir){
 const root={};
 new Function('self','window','globalThis',fs.readFileSync(path.resolve(dir,'core.js'),'utf8'))(root,root,root);
 return root.PCP;
}
const before=load(process.argv[2]),after=load(process.argv[3]||path.resolve(__dirname,'../chrome'));
const day='2026-12-29';
function sample(j,n){
 const mons=Array.from({length:n},(_,k)=>({u:(j+k)%3?k+1:String(k+1),i:k%718+1,
   x:k*j,l:50+k%51,r:k%6,s:k%2,w:k%41?'box':'pension'}));
 const next=['dark','crystal',j%4?'flooded':'dark','galleries'];
 const under={day:j%11?day:'2026-12-28',extra:3,sent:j%11,slots:[],next,used:{3:1,90:1},regionBlocked:[7,8]};
 if(j%2)under.slots.push({bay:j%4,theme:next[j%4],mons:[22,23,24],end:1798500000000});
 if(j%5===0)mons.push({...mons[20],u:'21',w:'candy'});
 return {seed:{id:100+j,since:j+1},story:{chapter:90,unlocked:91,badges:[]},items:{},under,mons,
   eventTeams:j%3===0?{}:{'under:0':[13,14,15],'under:1':[15,16,17],'under:2':[18,19,'20']},
   candy:{run:{mons:[4]}},zoneTeam218:['5'],ugStart:[0,1,25,50,75,100,150][j%7]};
}
function result(P,s){
 const r=P.ugRoster(s,day);
 return {digest:r.stamp(),xp:r.fixedStamp646(),order:[...r.byUid],runs:r.runs,current:r.current,guard:r.guard,
  rows:s.under.next.map((theme,k)=>[r.bayOf(theme),r.canPick(theme,k),r.bayStamp560(k),
   r.pool(theme),r.available(k),s.mons.map(m=>r.reason(m.u,k)),r.valid([14,15,16],k),
   P.ugSelection(s,r,k,theme,1,null)])};
}
for(let j=1;j<=132;j++){
 const s=sample(j,64+j%60);
 assert.deepEqual(result(after,s),result(before,s),'different roster, case '+j);
}
console.log('PASS 132 old vs new rosters, including digests, order, eligibility, pools and requests');
const base=sample(6,1544);
const selected={...base,eventTeams:{'under:0':[110,111,112],'under:1':[220,221,222]}};
const work={
 collapsed:[100,base,r=>r.runs+(r.canPick('dark',0)?1:0)],
 exhausted:[100,{...base,under:{...base.under,sent:10}},r=>r.available(0).length],
 reserved:[100,selected,r=>r.byUid.size+Number(r.valid([220,221,222],1))],
 pools:[20,selected,r=>r.available(1).length+r.available(2).length],
 stamps:[10,selected,r=>r.stamp().length+r.fixedStamp646().length]
};
const med=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
for(const [key,[n,s,probe]] of Object.entries(work)){
 const run=P=>{
   let sum=0;
   const t=performance.now();
   for(let k=0;k<n;k++)sum+=probe(P.ugRoster(s,day));
   return [performance.now()-t,sum];
 };
 const a=[],b=[];
 for(let k=0;k<21;k++){
   const [x,y]=k%2?[run(before),run(after)]:[run(after),run(before)].reverse();
   assert.equal(x[1],y[1]);
   if(k>=4){a.push(x[0]);b.push(y[0])}
 }
 console.log(key,n,med(a).toFixed(3),med(b).toFixed(3),(med(b)/med(a)).toFixed(3));
}
