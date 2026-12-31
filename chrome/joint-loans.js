// Joint choice among fully scored, verified underground rows. No DOM or game actions.
(function(P){
'use strict';
const eps=1e-9;
const cmp=(a,b)=>Math.abs(a-b)<=eps?0:a-b;
const better=(a,b)=>(a.priorityCount||0)-(b.priorityCount||0)||cmp(a.gain,b.gain)||cmp(a.floors,b.floors)||cmp(a.loot,b.loot)||
  b.borrow-a.borrow||b.changed-a.changed||(a.known===b.known&&a.known?cmp(b.seconds,a.seconds):0);
// The same (bay, departure) list occurs in up to six permutations.
// Its quota, priority and ordering are valid only for this single solve.
function loanBatch535(used,opts){
  const priority=opts?.priorityGroups?.length?new Set(opts.priorityGroups):null;
  const origins=new Map(),counts=new Map(),lists=new Map(),cards=new Map();
  // Keep physical IDs for UI transfers but share each owned Arceus
  // color's daily allowance across every order, bay and candidate.
  const aliases=opts?.faces736?.length?new Map():null;
  if(aliases){
    const colors=[Symbol(),Symbol()];
    for(const face of opts.faces736)if(!face.borrowed&&!face.lent)aliases.set(String(face.u),colors[+!!face.s]);
  }
  // A card may appear in many rows and turns. Resolve its identity here once.
  const card=key=>{
    if(aliases)key=aliases.get(key)??key;
    let slot=cards.get(key);
    if(!slot)cards.set(key,slot={held:false});
    return slot;
  };
  if(opts?.bases689)opts.bases689.forEach((team,i)=>team.forEach(uid=>origins.set(String(uid),i)));
  function prepare(pool){
    if(!Array.isArray(pool)||pool.length>(origins.size?21:17))return null;
    if(lists.has(pool))return lists.get(pool);
    const rows=[];
    let integral=true;
    for(const r of pool){
      const team=r?.team;
      if(!Array.isArray(team)||team.length!==3||team[0]==null||team[1]==null||team[2]==null)return null;
      const a=String(team[0]),b=String(team[1]),c=String(team[2]),group=r.group;
      if(!a||!b||!c||a===b||a===c||b===c||!Number.isFinite(r.gain)||
         !Number.isFinite(r.floors)||!Number.isFinite(r.loot))return null;
      if(aliases&&Number(aliases.has(a))+Number(aliases.has(b))+Number(aliases.has(c))>1)continue;
      const loans=+a.startsWith('f:')+b.startsWith('f:')+c.startsWith('f:');
      if(loans!==Number(!!group)||group&&typeof group!=='string')return null;
      if(r.cmp?.transfer689){
        if(!origins.size||!group)continue;
        if(priority?.has(group)&&!r.cmp.preferEligible689)continue;
      }
      let quota=null;
      if(group){
        quota=counts.get(group);
        if(!quota){
          const n=used?.[group]??0;
          if(!Number.isInteger(n)||n<0)return null;
          counts.set(group,quota={n});
        }
        if(quota.n>=3)continue;
      }
      const known=Number.isFinite(r.seconds)&&r.seconds>0;
      if(!Number.isInteger(r.gain)||Math.abs(r.gain)>=Number.MAX_SAFE_INTEGER/4)integral=false;
      rows.push({r,a:card(a),b:card(b),c:card(c),quota,priorityCount:+!!(group&&priority?.has(group)),gain:r.gain,floors:r.floors,loot:r.loot,borrow:+!!group,
        changed:+!r.retained,seconds:known?r.seconds:0,known});
    }
    if(!rows.length)return null;
    rows.sort((a,b)=>better(b,a));
    const entry={rows,integral};
    lists.set(pool,entry);
    return entry;
  }
  return {priority,origins,prepare};
}
// With integral gains only the top gain can tie the upper bound. Keep a
// separate, looser bound if any of the four lists has a fractional gain.
function limit535(entry,integral,p){
  const key=(integral?'tight':'loose')+p;
  if(entry[key]!==undefined)return entry[key];
  const rows=entry.rows;
  let gain=-Infinity;
  for(const x of rows)if(x.priorityCount===p&&x.gain>gain)gain=x.gain;
  if(gain===-Infinity)return entry[key]=null;
  const limit={priorityCount:p,gain,floors:-Infinity,loot:-Infinity,borrow:1,changed:1,seconds:Infinity};
  for(const x of rows){
    if(x.priorityCount!==p||integral&&x.gain!==gain)continue;
    limit.floors=Math.max(limit.floors,x.floors);
    limit.loot=Math.max(limit.loot,x.loot);
    limit.borrow=Math.min(limit.borrow,x.borrow);
    limit.changed=Math.min(limit.changed,x.changed);
    limit.seconds=Math.min(limit.seconds,x.seconds);
  }
  return entry[key]=limit;
}
function jointLoans535(pools,used={},opts=null){
  const mixed=solve535(pools,loanBatch535(used,opts),opts);
  return globalOwnedGate535(pools,used,opts,mixed);
}
// Keep the player's own route as a first-class candidate.  The old batch
// solver compared every loan with the trio already shown in that bay.  That
// is safe for a single bay, but it can still spend several friend cards when
// a different all-owned formation wins across the whole batch.  Solve the
// owned-only choices with the same quota/conflict rules, then allow a mixed
// result only when it beats that baseline on the batch objective.
function globalOwnedGate535(pools,used,opts,mixed){
  if(!mixed||opts?.priorityGroups?.length||!Array.isArray(pools)||
     !pools.some(list=>list?.some(row=>row?.group)))return mixed;
  const ownedPools=pools.map(list=>Array.isArray(list)?list.filter(row=>!row?.group):[]);
  if(ownedPools.some(list=>!list.length))return mixed;
  const ownOpts=opts?{...opts,priorityGroups:[]}:{};
  const owned=solve535(ownedPools,loanBatch535(used,ownOpts),ownOpts);
  if(!owned)return mixed;
  const chosen=better(mixed,owned)>0?mixed:owned;
  const metric=x=>x&&({gain:x.gain,floors:x.floors,loot:x.loot,borrow:x.borrow});
  chosen.globalGate535=chosen===mixed?'mixed':'owned';
  chosen.ownedBaseline535=metric(owned);
  chosen.mixedCandidate535=metric(mixed);
  return chosen;
}
function solve535(pools,batch,opts,incumbent=null){
  if(!Array.isArray(pools)||!pools.length||pools.length>4)return null;
  const {priority,origins,prepare}=batch;
  const entries=Array.from(pools,prepare);
  if(entries.includes(null))return null;
  const integral=entries.every(x=>x.integral);
  const upper=entries.map(x=>limit535(x,integral,x.rows[0].priorityCount));
  // A priority lender with one use left cannot improve four bays. When the
  // cap binds, consider every placement of the remaining priority picks.
  // At most 16 patterns; this never prunes on which exact cards they use.
  let cap=0,placements=null;
  if(priority){
    const groups=new Set();
    for(const {rows} of entries)for(const x of rows){
      if(!x.priorityCount)break;
      groups.add(x.quota);
    }
    for(const group of groups)cap+=3-group.n;
    if(cap<upper.reduce((n,x)=>n+x.priorityCount,0)){
      placements=[];
      const n=entries.length;
      placements[n]=[[[]]];
      for(let i=n-1;i>=0;i--){
        const table=placements[i]=Array.from({length:n-i+1},()=>[]);
        for(let p=0;p<=upper[i].priorityCount;p++){
          const bound=limit535(entries[i],integral,p);
          if(!bound)continue;
          placements[i+1].forEach((paths,k)=>{
            for(const path of paths)table[p+k].push([bound,...path]);
          });
        }
      }
    }
  }
  const choices=entries.map(x=>x.rows),picks=[];
  // A new owned choice may use a member freed by a different proposal. Only
  // accept an order in which the original proposal is vacated first. Nothing
  // already assigned by the game is unlocked for this search.
  const order689=()=>{
    // Verify a pair against the owned teams at the same departure and
    // plate balance. A different departure alone cannot justify a loan.
    for(let i=0;i<picks.length;i++){
      const loan=picks[i].cmp;
      if(!loan?.transfer689)continue;
      let net=loan.after.value-loan.planned.value,floors=loan.after.floor-loan.planned.floor;
      let loot=loan.after.loot.value-loan.planned.loot.value,used=false;
      for(const p of picks){
        const own=p.owned689;
        if(!own||!p.team.some(u=>origins.get(String(u))===i))continue;
        used=true;
        net+=own.after.value-own.planned.value;
        floors+=own.after.floor-own.planned.floor;
        loot+=own.after.loot.value-own.planned.loot.value;
      }
      if(!used||(cmp(net,0)||cmp(floors,0)||cmp(loot,0))<=0)return null;
    }
    const todo=picks.map((_,i)=>i),order=[];
    if(opts.open689>=0&&opts.open689<todo.length)todo.unshift(...todo.splice(opts.open689,1));
    while(todo.length){
      const next=todo.findIndex(i=>picks[i].team.every(u=>{
        const from=origins.get(String(u));return from==null||from===i||!todo.includes(from);
      }));
      if(next<0)return null;
      order.push(...todo.splice(next,1));
    }
    return order;
  };
  const zero={...(priority?{priorityCount:0}:{}),gain:0,floors:0,loot:0,borrow:0,changed:0,seconds:0,known:true};
  let best=incumbent;
  // Sum in search order, including for fractional money and near ties.
  function beats(i,total,bounds){
    let g=total.gain;
    for(let j=i;j<bounds.length;j++)g+=bounds[j].gain;
    if(cmp(g,best.gain))return g>best.gain;
    let f=total.floors,l=total.loot,b=total.borrow,c=total.changed,s=total.seconds;
    for(let j=i;j<bounds.length;j++){
      const x=bounds[j];f+=x.floors;l+=x.loot;b+=x.borrow;c+=x.changed;s+=x.seconds;
    }
    return (cmp(f,best.floors)||cmp(l,best.loot)||best.borrow-b||best.changed-c||
      (total.known&&best.known?cmp(best.seconds,s):0))>0;
  }
  function canImprove(i,total){
    if(priority){
      let possible=total.priorityCount;
      for(let j=i;j<upper.length;j++)possible+=upper[j].priorityCount;
      possible=Math.min(possible,cap);
      if(possible!==best.priorityCount)return possible>best.priorityCount;
      if(placements){
        for(const path of placements[i][possible-total.priorityCount])if(beats(0,total,path))return true;
        return false;
      }
    }
    return beats(i,total,upper);
  }
  function search(i,total){
    if(best&&!canImprove(i,total))return;
    if(i===choices.length){
      if(!best||better(total,best)>0){
        const order=origins.size?order689():null;
        if(!origins.size||order)best={...total,picks:picks.slice(),...(order?{order689:order}:{})};
      }
      return;
    }
    for(const x of choices[i]){
      const {a,b,c,quota}=x;
      if(a.held||b.held||c.held||quota&&quota.n>=3)continue;
      const prev=best;
      a.held=b.held=c.held=true;
      if(quota)quota.n++;
      picks.push(x.r);
      search(i+1,{...(priority?{priorityCount:total.priorityCount+x.priorityCount}:{}),gain:total.gain+x.gain,floors:total.floors+x.floors,loot:total.loot+x.loot,
        borrow:total.borrow+x.borrow,changed:total.changed+x.changed,seconds:total.seconds+x.seconds,
        known:total.known&&x.known});
      picks.pop();
      if(quota)quota.n--;
      a.held=b.held=c.held=false;
      if(prev!==best&&!canImprove(i,total))return;
    }
  }
  // Rule out a whole departure only if even its optimistic bound cannot
  // beat the incumbent. Otherwise preserve the standalone tie-breaking order.
  if(best&&!canImprove(0,zero))return null;
  best=null;
  search(0,zero);
  return best;
}
function loanOptions535(row,result,local,current,note,batch=false){
  const same=(a,b)=>a.length===b.length&&a.every((u,i)=>String(u)===String(b[i]));
  const choices=[],hasGuest=current.some(u=>String(u).startsWith('f:'));
  const base=result?.borrow440?.planned||result?.compared514?.planned;
  const matches=x=>!base||x===base||x?.value===base.value&&x?.floor===base.floor&&
    x?.loot?.value===base.loot?.value&&x?.seconds===base.seconds&&
    x?.fixed252?.seq===base.fixed252?.seq&&x?.fixed252?.night===base.fixed252?.night;
  if(Array.isArray(row?.team)&&row.team.length===3)
    choices.push({team:row.team,group:'',gain:0,floors:0,loot:0,retained:same(row.team,current),
      seconds:base?.seconds||row.seconds,planned689:base,note});
  for(const own of result?.owned689||[]){
    const {team,planned,after}=own;
    if(!Array.isArray(team)||team.length!==3||team.some(k=>String(k).startsWith('lend440-')||String(k).startsWith('f:'))||
       !planned?.loot||!matches(planned)||!after?.loot||after.value<planned.value)throw Error('自有队比较不完整，请重新配队');
    choices.push({team,owned689:own,group:'',gain:after.value-planned.value,floors:after.floor-planned.floor,
      loot:after.loot.value-planned.loot.value,seconds:after.seconds,retained:same(team,current),
      note:'自有队重新搭配 · 预计通过 '+after.floor.toFixed(1)+' 层'});
  }
  // A batch-only alternative can lose against a single bay's best reserve.
  // Its reference is still the original proposal, verified below.
  const transfers=batch&&!hasGuest&&result?.transfers689;
  if(result?.borrow440?.better||result?.compared514?.planned&&(result.alternatives535?.length||transfers?.length)){
    const ordinary=result.alternatives535||(result.borrow440?[result.borrow440]:[]);
    const rows=transfers?.length?ordinary.concat(transfers):ordinary;
    for(let i=0;i<rows.length;i++){
      const cmp=rows[i],guest=local.get(cmp.offer),transfer=i>=ordinary.length;
      if(transfer!==!!cmp.transfer689||transfer&&(cmp.retained||cmp.selected||cmp.priorityFriend633||
        !base||!(cmp.after?.value<=base.value+eps)))throw Error('跨队借宠比较不完整，保留原队');
      if(!guest?.borrowed||guest.bonus!==cmp.bonus||transfer===!!cmp.better||!Array.isArray(cmp.team)||cmp.team.length!==3||
        !Number.isInteger(cmp.slot)||cmp.slot<0||cmp.slot>2||cmp.team[cmp.slot]!==cmp.offer||
        !cmp.planned?.loot||!matches(cmp.planned)||!cmp.after?.loot)throw Error('好友比较结果不完整，保留原队');
      const team=cmp.team.map((u,i)=>i===cmp.slot?guest.u:u);
      if(hasGuest&&cmp.retained&&!same(current,team))throw Error('原队借宠变化，保留原队');
      choices.push({team,cmp,group:P.inputHash(guest.u.split(':')[1]),retained:!!cmp.retained,
        gain:cmp.after.value-cmp.planned.value,floors:cmp.after.floor-cmp.planned.floor,
        loot:cmp.after.loot.value-cmp.planned.loot.value,seconds:cmp.after.seconds});
    }
  }
  if(!choices.length)throw Error('原队借宠无法核实，已保留');
  return choices;
}
// Each result normally measures a change against the owned trio on that
// departure. When comparing different departures all options must use the
// same original baseline, including an unchanged trio in a different slot.
function loanTurns689(row,result,local,current,note,snap,offset,count){
  const all=result?.departures689;
  if(!all)return {choices:loanOptions535(row,result,local,current,note,count>=2&&count<=4)};
  const seq=snap?.under?.seq;
  if(!Array.isArray(all)||all.length!==count||count<2||count>4||!snap.localUnder689||snap.eggServer||
     snap.under.seqKnown252===false||!Number.isSafeInteger(seq)||seq<0||!Number.isSafeInteger(seq+count-1))
    throw Error('本批派遣序号变化，请重新配队');
  const base=all[offset]?.borrow440?.planned||all[offset]?.compared514?.planned;
  const valid=(x,t)=>x?.fixed252?.seq===seq+t&&x.fixed252.night===!!snap.bossNight&&
    [x.value,x.floor,x.loot?.value,x.seconds].every(Number.isFinite);
  if(!valid(base,offset))throw Error('原队出发序号不符，请重新配队');
  const supply=snap.under.plateOpen&&snap.under.plateRemaining252;
  const linked=Number.isSafeInteger(supply)&&supply>0;
  if(linked?result.supply689!==supply:result.supply689!=null)throw Error('可用石板已变化，请重新配队');
  const options=(r,t,left)=>{
    const choices=loanOptions535(row,r,local,current,note,true);
    for(const pick of choices){
      const x=metric689(pick);
      if(!valid(x,t))throw Error('出发顺序比较不完整，请重新配队');
      if(linked){
        const loot=x.fixed252.loot,n=loot?.plateRolls;
        if(!loot?.plateOpen||loot.seq!==seq+t||!Number.isSafeInteger(n)||n<0||n>left||x.loot.plate!==n)
          throw Error('石板预读已变化，请重新配队');
      }
      pick.gain=x.value-base.value;
      pick.floors=x.floor-base.floor;
      pick.loot=x.loot.value-base.loot.value;
    }
    return choices;
  };
  const turns689=all.map((r,t)=>options(r,t,supply));
  if(!linked)return {choices:turns689[offset],turns689};
  const plates689=all.map((r,t)=>{
    if(!t)return [];
    const v=r.plates689;
    if(!Array.isArray(v)||v.length>supply||turns689[t].some(x=>metric689(x).loot.plate>v.length))
      throw Error('石板预读不完整，请重新配队');
    return Array.from(v,(entry,left)=>options(entry,t,left));
  });
  return {choices:turns689[offset],turns689,plates689,supply689:supply};
}
function metric689(pick){return pick.cmp?.after||pick.owned689?.after||pick.planned689}
// A different prefix may leave a different number of available plates.
// Split only where that balance can affect a later card's value. Reuse
// the same quota, team conflict and legal formation solver in every branch.
function platePaths689(probes){
  const n=probes.length,supply=probes[0].supply689;
  if(!Number.isSafeInteger(supply)||supply<1||probes.some(p=>p.supply689!==supply||p.plates689?.length!==n))
    throw Error('各队可用石板不一致，请重新配队');
  const at=(i,t,left)=>probes[i].plates689[t][left]||probes[i].turns689[t];
  let original=supply;
  const refs=probes.map((p,i)=>{
    const x=at(i,i,original)[0].planned689;
    original-=x.loot.plate;
    return x;
  });
  const cache=new Map();
  function prepare(i,t,left){
    const list=at(i,t,left);
    if(cache.has(list))return cache.get(list);
    const base=refs[i],groups=new Map(),all=[];
    for(const pick of list){
      const x=metric689(pick);
      const r={...pick,gain:x.value-base.value,floors:x.floor-base.floor,loot:x.loot.value-base.loot.value};
      all.push(r);
      const cost=x.loot.plate;
      if(!groups.has(cost))groups.set(cost,[]);
      groups.get(cost).push(r);
    }
    const result={all,groups};cache.set(list,result);return result;
  }
  function visit(order,pools,solve){
    const bound=[0,0,0,0,0];
    for(let t=n-1;t>0;t--)bound[t]=bound[t+1]+probes[order[t]].plates689[t].length;
    function descend(t,left){
      const i=order[t],{all,groups}=prepare(i,t,left);
      if(t===n-1){
        pools[i]=all;solve();return;
      }
      if(!left||groups.size===1){
        pools[i]=all;descend(t+1,left-metric689(all[0]).loot.plate);return;
      }
      // All later queries can use the full balance if even the largest
      // claims in the remaining positions cannot run out.
      const enough=[];
      for(const [spent,rows] of groups){
        if(left-spent>=bound[t+1]){enough.push(...rows);continue}
        pools[i]=rows;descend(t+1,left-spent);
      }
      if(enough.length){
        pools[i]=enough.length===all.length?all:enough;
        descend(t+1,bound[t+1]);
      }
    }
    descend(0,supply);
  }
  // Annotate only the winning copies. A cached proposal can still be used
  // in a different order or with a different remaining lending quota.
  function finish(best){
    let left=supply;
    for(const i of best.dispatch689){
      const pick=best.picks[i],x=metric689(pick);
      const next={...x,fixed252:{...x.fixed252,platesLeft689:left}};
      best.picks[i]=pick.cmp?{...pick,cmp:{...pick.cmp,after:next}}:
        pick.owned689?{...pick,owned689:{...pick.owned689,after:next}}:{...pick,planned689:next};
      left-=x.loot.plate;
    }
    return best;
  }
  return {visit,finish};
}
// Visit the original order first so ties never shuffle a batch. A formation
// order (order689) only decides which picker must free a card first.
function jointDepartures689(probes,used,opts){
  if(!Array.isArray(probes)||!probes.length||probes.length>4)return null;
  const n=probes.length;
  if(!probes.some(p=>p.turns689))return jointLoans535(probes.map(p=>p.choices),used,opts);
  if(probes.some(p=>p.turns689?.length!==n||p.turns689.some(pool=>!pool?.length)))return null;
  let best=null,checked=0;
  const dispatch=[],pools=new Array(n),batch=loanBatch535(used,opts);
  const plates=probes.some(p=>p.supply689!=null)?platePaths689(probes):null;
  function solve(){
    const candidate=solve535(pools,batch,opts,best);
    let gated=candidate;
    if(candidate&&!opts?.priorityGroups?.length&&pools.some(list=>list?.some(row=>row?.group))){
      const ownedPools=pools.map(list=>Array.isArray(list)?list.filter(row=>!row?.group):[]);
      if(ownedPools.every(list=>list.length)){
        const ownOpts=opts?{...opts,priorityGroups:[]}:{};
        const owned=solve535(ownedPools,loanBatch535(used,ownOpts),ownOpts);
        if(owned){
          gated=better(candidate,owned)>0?candidate:owned;
          const metric=x=>x&&({gain:x.gain,floors:x.floors,loot:x.loot,borrow:x.borrow});
          gated.globalGate535=gated===candidate?'mixed':'owned';
          gated.ownedBaseline535=metric(owned);
          gated.mixedCandidate535=metric(candidate);
        }
      }
    }
    if(gated&&(!best||better(gated,best)>0))best={...gated,dispatch689:dispatch.slice()};
  }
  function place(mask){
    if(dispatch.length===n){
      checked++;
      if(plates)plates.visit(dispatch,pools,solve);else solve();
      return;
    }
    for(let i=0;i<n;i++)if(!(mask&(1<<i))){
      pools[i]=probes[i].turns689[dispatch.length];
      dispatch.push(i);place(mask|(1<<i));dispatch.pop();
    }
  }
  place(0);
  return best&&{...(plates?plates.finish(best):best),checked689:checked};
}
// Compare all other game inputs while accounting for only our acknowledged
// changes in these bays. An unreadable slot, outside edit or quota change stops.
function loanContext535(s,job,view){
  for(const r of job.rows){
    const key='under:'+r.bay,expect=r.applied535?r.team:job.original535[key],now=s.eventTeams?.[key]||[];
    const ok=r.applied535?(expect&&expect.length===now.length&&now.every((u,i)=>String(u)===String(expect[i]))):
      (expect&&(P.syncedEventSlots560?P.syncedEventSlots560(now,expect)||P.syncedEventSlots560(expect,now):
        expect.length===now.length&&now.every((u,i)=>String(u)===String(expect[i]))));
    if(!ok)throw Error((r.bay+1)+' 号位编队已变化，请重新配队');
    delete view.eventTeams[key];
  }
  const fl=s.ugLend440;
  return {snap:view,used:fl?.used||{},counts:fl?.counts||{}};
}
// An occupied card is never a candidate. In another open underground bay it
// can corroborate a saved guest omitted by its own list. A cooldown, any
// ambiguous label or a missing sprite is not proof of continued availability.
function heldCards535(pk){
  const cards=new Map();
  for(const el of pk.querySelectorAll('#evt-lend:not([hidden]) .evt-lend-grid .pc-cell.evt-lock[data-uid]')){
    const label=el.querySelector('.lvl.evt-cd')?.textContent.trim(),bay=label?.match(/^[^\d:]*([1-4])[^\d:]*$/)?.[1];
    const title=el.title||'',level=title.match(/(?:\b(?:Lv|Nv)\.?|等级|等級)\s*(\d+)\b/i)?.[1];
    const img=el.querySelector('.sprbox img[data-id]'),src=img?.getAttribute('src')||'';
    const head=el.closest('.evt-lend-grid')?.previousElementSibling;
    const tier=head?.matches('.evt-lend-lv')?head.querySelector('.fg-hb span')?.textContent.trim():'';
    if(!bay||!level||!title.endsWith(label)||!img||!src||!(/^[0-4]$/.test(tier))||
       !/^(?:队伍|隊伍|team|équipe|éq\.?)\s*[1-4]$/i.test(label)||el.hidden||el.closest('[hidden],[inert]'))continue;
    const uid=el.dataset.uid;
    cards.set(uid,cards.has(uid)?null:{bay:+bay-1,i:+img.dataset.id,l:+level,s:+/\/shiny\//.test(src),
      r:['','I','II','III','IV','V'].indexOf(el.querySelector('.rk-n')?.textContent.trim()||''),bonus:[0,3,6,10,15][+tier]});
  }
  return cards;
}
function heldMatch535(cards,bay,m){
  const row=cards?.get(m.u);
  return !!row&&row.bay===bay&&row.i===m.i&&row.l===m.l&&row.r===m.r&&row.s===+m.s&&row.bonus===m.bonus;
}
Object.assign(P,{jointLoans535,globalOwnedGate535,loanOptions535,loanTurns689,jointDepartures689,loanContext535,heldCards535,heldMatch535});
})(PCP);
