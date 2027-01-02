// One transaction per trusted action. This module has no access to the DOM,
// the game, storage or timers. The adapter supplies snapshots and clicks.
(function(P){
'use strict';
function sameTrio(a,b){
  return Array.isArray(a)&&Array.isArray(b)&&a.length===3&&b.length===3&&
    a.every((u,i)=>u!=null&&b[i]!=null&&String(u)===String(b[i]));
}
const stats=m=>JSON.stringify([m.i,m.l,m.r,!!m.s,m.taste,m.b]);
const xp=m=>m&&!m.borrowed&&!m.lent&&m.l<100?(m.x||0):null;
function checkMembers(row,roster){
  for(const [i,u] of row.team.entries()){
    const guest=row.guest?.u===u,rowMember=guest?row.guest:roster.byUid.get(String(u));
    const change=!guest&&roster.reason(u,row.bay)||
      (!rowMember||rowMember.i!==row.ids[i])&&'成员已更换'||
      !guest&&row.stats514&&row.stats514[i]!==stats(rowMember)&&'等级、阶位或能力已变化'||
      row.xp689?.[i]!=null&&row.xp689[i]!==xp(rowMember)&&'经验已变化';
    if(change){
      const label=row.labels?.[i];
      throw Error((row.bay+1)+' 号位第 '+(i+1)+' 只'+(label?'（'+label+'）':'')+change+'，请重新配队');
    }
  }
  if(!row.guest&&!roster.valid(row.team,row.bay))throw Error((row.bay+1)+' 号位的组合已不可用，请重新配队');
}
function receipt(job,r,state){
  const u=state?.under;
  if(!u||P.ugOwner({seed:state.trainer})!==job.owner||u.day!==job.day||
     +u.sent!==job.sent+job.done+1||!Array.isArray(u.slots))return false;
  const slot=u.slots.find(x=>x&&+x.bay===r.bay);
  if(!slot||!Array.isArray(slot.mons)||!sameTrio(slot.mons.map(m=>m?.uid),r.team)||
     +(slot.from||1)!==r.start)return false;
  // Live dispatch rows carry all three form IDs. A counter may be written
  // before the cave or forms arrive. Wait for a complete, matching receipt.
  if(r.ids&&r.b){
    if(!slot.theme||slot.mons.some(m=>m?.id==null))return false;
    if(slot.theme!==r.b)throw Error((r.bay+1)+' 号洞穴回执不符，已停止后续派遣，未自动重试');
    if(!sameTrio(slot.mons.map(m=>m.id),r.ids))
      throw Error((r.bay+1)+' 号成员顺序或形态回执不符，已停止后续派遣，未自动重试');
  }
  if(r.guest){
    const m=slot.mons.find(m=>m.uid===r.guest.u);
    if(!m?.lent||m.id!==r.guest.i||'f:'+m.lent.from+':'+m.lent.u!==m.uid||
       !Number.isFinite(+r.guest.bonus)||!Number.isFinite(+(slot.fb??0))||
       Math.abs((slot.fb??0)-r.guest.bonus/100)>1e-8)
      throw Error((r.bay+1)+' 号已出发，好友加成与预计不同，已停止后续派遣');
  }
  return true;
}
function createBatch(){
  let job=null,phase='idle',pending=null,late=null;
  const owns=candidate=>!!candidate&&candidate===job&&phase!=='cancelled';
  const requirePhase=(candidate,expected)=>{
    if(!owns(candidate)||phase!==expected)throw Error('本次地下操作已停止');
  };
  function clear(){
    job=null;pending=null;phase='idle';
  }
  return {
    get job(){return job},
    get busy(){return phase!=='idle'&&phase!=='ready'},
    get finishing(){return phase==='finishing'},
    get waiting(){return !!pending},
    get late(){return !!late},
    owns,
    begin(offer,quick=false){
      if(phase!=='idle'||!offer?.rows?.length||quick&&!offer.quick)return null;
      // A proposal is reusable. A quick launch, partially filled trios and
      // progress belong only to the accepted action, never to the proposal.
      const rows=offer.rows.map(r=>({...r,team:r.team.slice()}));
      job={...offer,rows,done:0,prepared:false,runNow224:quick};
      phase='preparing';
      late=null;
      return job;
    },
    ready(candidate){
      requirePhase(candidate,'preparing');
      job.prepared=true;
      phase=job.runNow224?'dispatching':'ready';
    },
    send(candidate){
      requirePhase(candidate,'ready');
      phase='dispatching';
    },
    launch(candidate,row){
      requirePhase(candidate,'dispatching');
      if(!row||row!==job.rows[job.done])throw Error('派出顺序已变化，请重新配队');
      pending=row;
      phase='waiting';
    },
    acknowledge(candidate,state){
      // Cancellation stops further clicks, including retries. A native click
      // already issued can still have a valid receipt in the next save.
      if(candidate!==job||!pending||!receipt(job,pending,state))return false;
      job.done++;pending=null;
      if(phase!=='cancelled')phase='dispatching';
      return true;
    },
    finish(candidate){
      requirePhase(candidate,'dispatching');
      if(job.done!==job.rows.length)throw Error('派遣回执尚未齐全');
      // The party editor has a separate lease, but no new batch may start
      // until it has returned control to the player.
      phase='finishing';
    },
    cancel(){
      if(!job||phase==='cancelled')return;
      if(phase==='ready'){clear();return}
      phase='cancelled';
      job.stopLoan?.();
    },
    end(candidate){
      if(candidate!==job)return;
      // Only the submitted row is needed to reconcile a delayed native save.
      if(pending)late={owner:job.owner,day:job.day,sent:job.sent,done:job.done,
        row:{bay:pending.bay,b:pending.b,ids:pending.ids?.slice(),team:pending.team.slice(),start:pending.start,guest:pending.guest}};
      clear();
    },
    reconcile(state,read){
      if(!late||job||!state?.under)return null;
      if(P.ugOwner(read?state:{seed:state.trainer})!==late.owner||state.under.day!==late.day||
         +state.under.sent>late.sent+late.done+1){late=null;return null}
      if(+state.under.sent!==late.sent+late.done+1)return null;
      // Paint has a slim snapshot. Only read the full slot after its counter
      // advances, and confirm owner, day and slot again in that live save.
      const full=read?read():state;
      if(!full?.under||+full.under.sent<late.sent+late.done+1)return null;
      const old=late;late=null;
      return receipt(old,old.row,full)?old.done+1:null;
    }
  };
}
// Preview and apply use the same quota, reservation and original-card rules.
// Physical lender IDs stay in this local map, never in a worker request.
function inspect(s,rows,r,cards,current,sp,day,anon){
  const fl=s.ugLend440;
  if(fl&&fl.day!==day)throw Error('好友记录换日，等待游戏同步');
  const reserved=new Set(),pending=new Map();
  for(const other of rows)if(other!==r){
    for(const u of other.team)reserved.add(String(u));
    if(other.guest){
      const from=other.guest.u.split(':')[1];
      pending.set(from,(pending.get(from)||0)+1);
    }
  }
  const all=P.lendOffers472(s,'under:'+r.bay,fl,cards,current,sp,day);
  const byKey=new Map(cards.map(c=>[anon(c.uid),c.uid])),local=new Map();
  const offers=all.filter(m=>{
    const u=byKey.get(m.u),from=u?.split(':')[1];
    if(!from||reserved.has(u)||(pending.get(from)||0)+(fl?.counts?.[P.inputHash(from)]||0)>=3)return false;
    local.set(m.u,{...m,u});
    return true;
  });
  const guest=current.find(u=>String(u).startsWith('f:'));
  if(guest&&current.some(u=>String(u).startsWith('f:')&&!local.has(anon(u))))
    throw Error((r.bay+1)+' 号原队借宠无法核实，已保留');
  return {offers,local,reserved,pending,hasGuest:!!guest};
}
function fixedSupport(snap,rows,r){
  const seq=snap?.under?.seq,offset=rows.indexOf(r);
  if(!snap?.localUnder689||snap.eggServer||snap.under?.seqKnown252===false||!Number.isSafeInteger(seq)||seq<0||
     offset<0||offset>=4||!Number.isSafeInteger(seq+offset))return {};
  return {fixed252:true,offset252:offset,...(rows.length>1&&rows.length<=4&&Number.isSafeInteger(seq+rows.length-1)?{turns689:rows.length}:{})};
}
function picker(snap,rows,r,current,info,original,locks,anon){
  const blocked=new Set(locks),reserve=[...info.reserved];
  const locked=[...new Set([...reserve,...blocked])].map(anon).sort();
  return {k:'ugPicker',bay:r.bay,b:r.b,start:r.start,locked,...fixedSupport(snap,rows,r),
    lend440:{auto472:true,joint535:true,current:current.map(anon),base:r.team.slice(),slot:-1,
      rebalance689:reserve.filter(u=>!blocked.has(u)&&!original.has(u)).sort(),offers:info.offers}};
}
function actors(infos,results){
  const ids=new Set();
  for(const {r,tag} of infos){
    for(const u of r.team)ids.add(String(u));
    if(!tag)continue;
    const list=results.get(tag)?.res?.actors82;
    if(!Array.isArray(list))return null; // legacy or partial reply: retain strict XP comparison
    for(const u of list){
      if(!(typeof u==='string'&&u.length||Number.isSafeInteger(u)))return null;
      ids.add(String(u));
    }
  }
  return [...ids];
}
P.ugBatch=Object.freeze({createBatch,receipt,sameTrio,checkMembers,stats,xp,inspect,fixedSupport,picker,actors});
})(PCP);
