'use strict';
// The native game consumes one random draw per tied comparison. Reproduce
// Firefox's small-array comparison order, including which side of the tie
// is compared first. Otherwise a double battle can shift all future rolls.
globalThis.PCPOrder408=function order408(q,roll){
  for(let i=1;i<q.length;i++){
    const current=q[i];let j=i;
    while(j>0){
      const prior=q[j-1];
      if(!(prior.spe===current.spe?roll()>.5:prior.spe<current.spe))break;
      q[j--]=prior;
    }
    q[j]=current;
  }
};
