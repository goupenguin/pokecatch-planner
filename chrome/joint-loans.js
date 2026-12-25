// Joint choice among fully scored, verified underground rows. No DOM or game actions.
(function(P){
'use strict';
const eps=1e-9;
const cmp=(a,b)=>Math.abs(a-b)<=eps?0:a-b;
const better=(a,b)=>cmp(a.gain,b.gain)||cmp(a.floors,b.floors)||cmp(a.loot,b.loot)||
  b.borrow-a.borrow||b.changed-a.changed||(a.known===b.known&&a.known?cmp(b.seconds,a.seconds):0);
function jointLoans535(pools,used={}){
  if(!Array.isArray(pools)||!pools.length||pools.length>4)return null;
  const choices=[],max=[0,0,0,0,0],held=new Set(),counts=new Map(),picks=[];
  const zero={gain:0,floors:0,loot:0,borrow:0,changed:0,seconds:0,known:true};
  let best=null;
  for(const pool of pools){
    if(!Array.isArray(pool)||pool.length>17)return null;
    const rows=[];
    for(const r of pool){
      if(!Array.isArray(r?.team))return null;
      const keys=r.team.map(String),group=r.group;
      if(keys?.length!==3||new Set(keys).size!==3||r.team.some(x=>x==null||String(x)==='')||
         ![r.gain,r.floors,r.loot].every(Number.isFinite))return null;
      const loans=keys.filter(k=>k.startsWith('f:'));
      if(loans.length!==Number(!!group)||group&&typeof group!=='string')return null;
      if(group){
        const n=used?.[group]??0;
        if(!Number.isInteger(n)||n<0)return null;
        if(n>=3)continue;
        counts.set(group,n);
      }
      const known=Number.isFinite(r.seconds)&&r.seconds>0;
      rows.push({r,keys,group,gain:r.gain,floors:r.floors,loot:r.loot,borrow:+!!group,
        changed:+!r.retained,seconds:known?r.seconds:0,known});
    }
    if(!rows.length)return null;
    choices.push(rows.sort((a,b)=>better(b,a)));
  }
  for(let i=choices.length-1;i>=0;i--)max[i]=max[i+1]+Math.max(...choices[i].map(x=>x.gain));
  function search(i,total){
    if(best&&total.gain+max[i]<best.gain-eps)return;
    if(i===choices.length){
      if(!best||better(total,best)>0)best={...total,picks:picks.slice()};
      return;
    }
    for(const x of choices[i]){
      const {keys,group}=x;
      if(keys.some(k=>held.has(k))||group&&counts.get(group)>=3)continue;
      keys.forEach(k=>held.add(k));
      if(group)counts.set(group,counts.get(group)+1);
      picks.push(x.r);
      search(i+1,{gain:total.gain+x.gain,floors:total.floors+x.floors,loot:total.loot+x.loot,
        borrow:total.borrow+x.borrow,changed:total.changed+x.changed,seconds:total.seconds+x.seconds,
        known:total.known&&x.known});
      picks.pop();
      if(group)counts.set(group,counts.get(group)-1);
      keys.forEach(k=>held.delete(k));
    }
  }
  search(0,zero);
  return best;
}
P.jointLoans535=jointLoans535;
})(PCP);
