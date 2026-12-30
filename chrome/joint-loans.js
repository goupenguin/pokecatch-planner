// Joint choice among fully scored, verified underground rows. No DOM or game actions.
(function(P){
'use strict';
const eps=1e-9;
const cmp=(a,b)=>Math.abs(a-b)<=eps?0:a-b;
const better=(a,b)=>(a.priorityCount||0)-(b.priorityCount||0)||cmp(a.gain,b.gain)||cmp(a.floors,b.floors)||cmp(a.loot,b.loot)||
  b.borrow-a.borrow||b.changed-a.changed||(a.known===b.known&&a.known?cmp(b.seconds,a.seconds):0);
function jointLoans535(pools,used={},opts=null){
  const priority=opts?.priorityGroups?.length?new Set(opts.priorityGroups):null;
  const remaining=[0,0,0,0,0];
  if(!Array.isArray(pools)||!pools.length||pools.length>4)return null;
  const choices=[],max=[0,0,0,0,0],held=new Set(),counts=new Map(),picks=[];
  // A new owned choice may use a member freed by a different proposal. Only
  // accept an order in which the original proposal is vacated first. Nothing
  // already assigned by the game is unlocked for this search.
  const origins=new Map();
  if(opts?.bases689)opts.bases689.forEach((team,i)=>team.forEach(uid=>origins.set(String(uid),i)));
  const order689=()=>{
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
  let best=null;
  for(const pool of pools){
    if(!Array.isArray(pool)||pool.length>(origins.size?21:17))return null;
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
      rows.push({r,keys,group,...(priority?{priorityCount:Number(!!group&&priority.has(group))}:{}),gain:r.gain,floors:r.floors,loot:r.loot,borrow:+!!group,
        changed:+!r.retained,seconds:known?r.seconds:0,known});
    }
    if(!rows.length)return null;
    choices.push(rows.sort((a,b)=>better(b,a)));
  }
  for(let i=choices.length-1;i>=0;i--){
    max[i]=max[i+1]+Math.max(...choices[i].map(x=>x.gain));
    if(priority)remaining[i]=remaining[i+1]+Number(choices[i].some(x=>x.priorityCount));
  }
  function search(i,total){
    if(best){
      const delta=priority?total.priorityCount+remaining[i]-best.priorityCount:0;
      if(delta<0||delta===0&&total.gain+max[i]<best.gain-eps)return;
    }
    if(i===choices.length){
      if(!best||better(total,best)>0){
        const order=origins.size?order689():null;
        if(!origins.size||order)best={...total,picks:picks.slice(),...(order?{order689:order}:{})};
      }
      return;
    }
    for(const x of choices[i]){
      const {keys,group}=x;
      if(keys.some(k=>held.has(k))||group&&counts.get(group)>=3)continue;
      keys.forEach(k=>held.add(k));
      if(group)counts.set(group,counts.get(group)+1);
      picks.push(x.r);
      search(i+1,{...(priority?{priorityCount:total.priorityCount+x.priorityCount}:{}),gain:total.gain+x.gain,floors:total.floors+x.floors,loot:total.loot+x.loot,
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
function loanOptions535(row,result,local,current,note){
  const same=(a,b)=>a.length===b.length&&a.every((u,i)=>String(u)===String(b[i]));
  const choices=[],hasGuest=current.some(u=>String(u).startsWith('f:'));
  const base=result?.borrow440?.planned||result?.compared514?.planned;
  if(Array.isArray(row?.team)&&row.team.length===3)
    choices.push({team:row.team,group:'',gain:0,floors:0,loot:0,retained:same(row.team,current),
      seconds:base?.seconds||row.seconds,planned689:base,note});
  for(const own of result?.owned689||[]){
    const {team,planned,after}=own;
    if(!Array.isArray(team)||team.length!==3||team.some(k=>String(k).startsWith('lend440-')||String(k).startsWith('f:'))||
       !planned?.loot||!after?.loot||after.value<planned.value)throw Error('自有队比较不完整，请重新配队');
    choices.push({team,owned689:own,group:'',gain:after.value-planned.value,floors:after.floor-planned.floor,
      loot:after.loot.value-planned.loot.value,seconds:after.seconds,retained:same(team,current),
      note:'自有队重新搭配 · 预计通过 '+after.floor.toFixed(1)+' 层'});
  }
  if(result?.borrow440?.better){
    for(const cmp of result.alternatives535||[result.borrow440]){
      const guest=local.get(cmp.offer);
      if(!guest?.borrowed||guest.bonus!==cmp.bonus||!cmp.better||cmp.team[cmp.slot]!==cmp.offer||
        !cmp.planned?.loot||!cmp.after?.loot)throw Error('好友比较结果不完整，保留原队');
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
Object.assign(P,{jointLoans535,loanOptions535,loanContext535,heldCards535,heldMatch535});
})(PCP);
