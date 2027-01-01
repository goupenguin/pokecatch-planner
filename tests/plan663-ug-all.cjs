'use strict';
// Exercise every multiset of 10 draws from 12 maps. Order changes the display,
// never the objective. Check an independent optimality certificate: a team
// price must cover every profitable exchange, and unused teams must cost zero.
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
require('../chrome/endgame-view565.js');
const eg=require('../chrome/data/endgame565.json'),V=PCEndgameView565;
function check(plan,route,size){
  const {order,t}=plan,a=V.ugAssign663(plan,route,size);
  let used=0,sum=0;
  const row=route.map(k=>t[k]);
  for(let i=0;i<10;i++){
    const j=a[i];
    if(j==null||order.indexOf(j)>=size||order.indexOf(j)<0||used&(1<<j))throw Error('invalid assignment '+route);
    used|=1<<j;sum+=row[i][j];
  }
  // For each assigned trio j and alternative k, score(j)-price(j)
  // must be >= score(k)-price(k). Positive cycles or a priced unused trio
  // disprove optimality. Start every price at zero.
  const price=new Int32Array(12);
  for(let n=0;n<=size;n++){
    let changed=false;
    for(let i=0;i<10;i++){
      const r=row[i],j=a[i],offset=price[j]-r[j];
      for(let c=0;c<size;c++){
        const k=order[c],need=r[k]+offset;
        if(price[k]>=need)continue;
        if(!(used&(1<<k)))throw Error('better unused trio '+route);
        price[k]=need;changed=true;
      }
    }
    if(!changed)return sum;
  }
  throw Error('profitable exchange cycle '+route);
}
for(const tier of [eg,eg.allMega]){
  const byKey=new Map(tier.cores.map(([i,s])=>[i+':'+s,{status:'done'}]));
  const plan=V.ugPool663({eg:tier,byKey}),route=[];
  let count=0,worst=Infinity,best=0;
  function visit(start){
    if(route.length===10){
      const lo=check(plan,route,10),mid=check(plan,route,11),hi=check(plan,route,12);
      if(lo>mid||mid>hi)throw Error('larger pool regressed '+route);
      worst=Math.min(worst,lo/hi);best=Math.max(best,lo/hi);count++;
      return;
    }
    for(let k=start;k<12;k++){route.push(plan.keys[k]);visit(k);route.pop()}
  }
  const start=performance.now();visit(0);assert.equal(count,352716);
  console.log('PASS',tier===eg?'open':'allMega',count,'multisets × 3 pools, score ratio range',worst,best,'ms',Math.round(performance.now()-start));
}
