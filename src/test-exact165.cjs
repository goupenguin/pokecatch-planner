'use strict';
process.env.TZ='Asia/Shanghai';
const assert=require('node:assert/strict');
global.self=global;
for (const n of ['core','calc','farm150'])require('./'+n+'.js');
const F=PCFarm150;
let count=0,tried=0,checks=0,improved=0;
function verify(list,measured,period,sec){
 const X=measured?1:Math.max(...list.map(r=>r.ready))||1,Y=measured?1:Math.max(...list.map(r=>r.coins))||1;
 const xy=list.map(r=>[r.ready/X,measured?r.finish:r.coins/Y]);
 let best=0;
 for(let i=0;i<xy.length;i++){
   let [x,y]=xy[i];best=Math.max(best,Math.min(x,y));
   for(let j=0;j<i;j++){
     const [u,v]=xy[j];
     for(let m=1;m<period;m++){
       const a=m*60-sec,b=(period-m)*60-sec;
       if(a<=0||b<=0)continue;
       const score=Math.min(a*x+b*u,a*y+b*v)/(60*period);
       if(score>best)best=score;
       tried++;
     }
   }
 }
 const p=F.whole165(list,measured,period,sec);
 assert(Math.abs(p.score-best)<1e-11,JSON.stringify([best,p.score,period,sec]));
 assert(Number.isInteger(p.minutes)&&p.minutes>=1&&p.minutes<=period);
 const loss=p.minutes===period?0:sec/60;
 const [x,y]=xy[list.indexOf(p.a)],[u,v]=xy[list.indexOf(p.b)];
 assert(Math.abs(best-Math.min(x*(p.minutes-loss)+u*(period-p.minutes-loss),y*(p.minutes-loss)+v*(period-p.minutes-loss))/period)<1e-11);
 if(sec===0){
   const c=F.mix(list,measured),t=Math.round(c.t*period)/period,[l,k]=xy[list.indexOf(c.a)],[w,z]=xy[list.indexOf(c.b)];
   if(best>Math.min(t*l+(1-t)*w,t*k+(1-t)*z)+1e-11)improved++;
 }
 count++;checks+=p.checks;
 return p;
}
for(let d=0;d<18;d++)for(const h of [12,22]){
 const now=new Date(2026,11,16+d,h).getTime(),day=PCP.ugDate(now),rows=F.candidates163(day,h);
 const mons=[25,1,2,3,4,5,...new Set(rows.map(x=>x.id))].map((i,j)=>({i,u:j+1,w:'box',s:true,l:j>=6?100:50,r:5}));
 const snap={mons,team:[1,2,3,4,5,6],story:{unlocked:101}};
 for(const receipt of [{},{spent:1000,big:10,rare:4},{spent:1000,big:10,rare:10,level:80},{spent:1000,big:9,rare:2,sale:20000,back:200}]){
  const {list}=F.rank(receipt,rows);
  for(const period of [15,30,60,120])for(const sec of [0,8,90]){
   const p=verify(list,!!receipt.rare,period,sec);
   const c=F.config162({...receipt,switchSec:sec},'smart'),q=F.smart163(c,snap,now,period);
   assert.equal(q.minutes,p.minutes);assert.equal(q.a.id,p.a.id);assert.equal(q.b.id,p.b.id);
   assert.equal(q.a.ch,p.a.ch);assert.equal(q.b.ch,p.b.ch);
   const end=now+period*60000,r=F.route162(c,snap,now,now,end);
   assert.equal(r.ci,p.a.ch);assert.equal(r.until,now+60000*p.minutes);
   if(r.until<end){const b=F.route162(c,snap,r.until,now,end);assert.equal(b.ci,p.b.ch);assert.equal(b.until,end)}
   if(d===0&&h===22&&receipt.rare===4&&period===60&&sec===0){
    assert.equal(p.minutes,44);assert.equal(p.a.name,'焰白酋雷姆');
    const reduced=verify(list.filter(x=>x.ch!==101||x.name==='帕路奇亚'),true,60,0);
    assert.equal(reduced.minutes,46);
   }
  }
 }
}
let seed=181;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%5000)/1000;
for(let t=0;t<200;t++)verify(Array.from({length:14},()=>({ready:rnd(),finish:rnd(),coins:rnd(),trials:10})),!!(t%2),15+t%46,rnd()*15);
assert.equal(verify([{ready:1,finish:1},{ready:1,finish:1}],true,60,0).minutes,60);
assert(improved>0&&checks<tried*.01);
console.log('PASS full integer oracle',{count,tried,checks,improved});
