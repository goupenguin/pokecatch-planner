// A single training card shared by the native event sheet and the planner.
(function(G){
'use strict';
// VX590: route a swallowed error into diag569's zero-PII telemetry (best-effort).
function swallow403(tag,err){try{globalThis.PCPD?.swallow?.(tag,err)}catch{return}}
const fmt=n=>Number.isFinite(n)?(+n.toFixed(2)).toString():'—',signed=n=>(n>0?'+':'')+fmt(n);
const tastes={atk:'红·辣 / 物攻',spa:'蓝·涩 / 特攻',def:'黄·酸 / 防御',spd:'绿·苦 / 特防',spe:'粉·甜 / 速度',all:'五色'};
const tasteShort564={atk:'红·辣',spa:'蓝·涩',def:'黄·酸',spd:'绿·苦',spe:'粉·甜'};
const tasteItem564={atk:'taste-spicy',spa:'taste-dry',def:'taste-sour',spd:'taste-bitter',spe:'taste-sweet'};
function deficit564(x){
  if(!x?.now)return '';
  if(x.now.pickType735)return '请先选属性，再核对升阶宝石';
  const l=+x.now.l||0,r=+x.now.r||0,plus=x.plus,pName=tasteShort564[plus]||'口味';
  if(x.rewash&&x.otherTaste){
    const oName=tasteShort564[x.otherTaste.k]||x.otherTaste.k;
    return '已有'+oName+(x.otherTaste.full?'满':fmt(x.otherTaste.v))+' · 改'+pName+'会洗原口味（不建议）';
  }
  const curTaste=+x.level||0,needTaste=!!plus&&curTaste<25-1e-6;
  const rainbow=+(x.input?.['mystery-candy']||0),fill=+(x.input?.[tasteItem564[plus]]||0);
  const parts=[];
  if(r<5)parts.push('升5阶');
  if(l<100||r<5)parts.push('经验糖');
  if(needTaste){
    const block=pName+(fill>0?'×'+fill:'方块');
    if(rainbow>0)parts.push('彩虹×'+rainbow+'+'+block);
    else if(x.h&&x.h!==x.minus)parts.push('彩虹+'+block);
    else parts.push(block);
  }
  if(!parts.length)return '';
  const cur=l>=100&&r>=5?'已满级满阶':l+'级'+r+'阶';
  const verb=parts.length===1&&(parts[0]!=='升5阶')?'缺吃':'缺';
  return cur+' · '+verb+parts.join('+');
}
function rewashNote564(x){
  if(!x?.rewash||!x.otherTaste)return '';
  const oName=tasteShort564[x.otherTaste.k]||x.otherTaste.k,pName=tasteShort564[x.plus]||'目标口味';
  return '已有 '+oName+(x.otherTaste.full?' 25（已喂满）':' '+fmt(x.otherTaste.v))+'，改 '+pName+' 会清空原口味并消耗彩虹方块，不建议为单场重洗。';
}
const items={'taste-spicy':'红·辣','taste-dry':'蓝·涩','taste-sour':'黄·酸','taste-bitter':'绿·苦','taste-sweet':'粉·甜','mystery-candy':'彩虹','exp-candy-big':'特大糖','exp-candy-xl':'XL 糖','rare-candy':'神奇糖'};
const soft='color:#b5c6da;font-size:12px;line-height:1.42',strong='font-weight:750;color:#96efd6',warn='color:#ffda93';
const space='box-sizing:border-box;max-width:100%;min-width:0;overflow-wrap:anywhere;white-space:normal;';
function add(el,text='',css='',tag='div'){
  const node=document.createElement(tag);node.style.cssText=css;node.textContent=text;el.append(node);return node;
}
function button(el,text,onClick,trusted=false){
  const b=add(el,text,space+'font:inherit;line-height:1.35;font-weight:650;border:1px solid var(--border-2,#568b98);border-radius:10px;padding:6px 10px;background:#163f4f;color:#cff9f4;cursor:pointer;min-height:40px','button');
  b.type='button';b.onclick=e=>{e.stopPropagation();if(!trusted||e.isTrusted)onClick(b)};return b;
}
function hash(text){
  let a=2166136261,b=5381;
  for(let i=0;i<text.length;i++){a=Math.imul(a^text.charCodeAt(i),16777619);b=Math.imul(b,33)^text.charCodeAt(i)}
  return (a>>>0).toString(36)+'-'+(b>>>0).toString(36);
}
function reserved689(mons,links){
  const reserved=[];
  for(const m of mons){
    if(links&&m.link89)links.push(m.u);
    if(m.td||m.protected||m.pickType735)reserved.push(m.pickType735?[m.u,m.td,!!m.protected,true]:[m.u,m.td,!!m.protected]);
  }
  return reserved;
}
function signature(job,selected,reserved){
  const {snap:s,kind:k,day,arg,taste,used,left,held}=job;
  return hash(JSON.stringify([k==='bloc'?'team906':'g565',!!job.includeFuture,G.PCP.eventSignature(s,k,selected,day),k,day,arg,taste,used,left,held,selected===undefined?s.eventTeams?.[k]:selected,
    k==='candy'?s.candy?.last?.at:[s.bloc?.last?.at,s.bloc?.last?.team],s.story?.badges,s.story?.unlocked,s.under?.slots?.map(x=>x.mons),reserved??reserved689(s.mons)]));
}
// The published ranking compares completed builds. Inventory must never decide the result.
function best406(rows,candy=false){
  return rows.find(x=>x.can!==false&&!x.modeled&&!x.rewash&&(candy?x.improves:x.after&&x.paid));
}
function rounds406(before,after,used=0){
  if(!before?.runs?.length||before.runs.length!==after?.runs?.length)return '';
  return before.runs.map((v,i)=>'第 '+(used+i+1)+' 场 '+v.step+' → '+after.runs[i].step+' 档').join(' · ');
}
function blocTotal406(r,taste){
  return payout({[taste]:r.reward*r.n,'mystery-candy':r.rainbow*r.n});
}
function blocHeadline406(x,taste){
  const a=x.after,b=x.baseline;
  return '平均 '+fmt(b.score)+' → '+fmt(a.score)+' 档'+(a.gate>a.cap?'':' · 过 '+a.gate+' 档 '+b.hits+'/'+b.n+' → '+a.hits+'/'+a.n)+' · 共计 '+blocTotal406(a,taste);
}
const payout=delta=>Object.entries(delta||{}).filter(([,v])=>Math.abs(v)>.0001).map(([k,v])=>(items[k]||k)+' '+signed(v)).join('、')||'奖励不变';
const labelKey=k=>{const [i,s]=k.split(':');return {i:+i,s:+s}};
function changes406(before,after,keys,nm,legal){
  if(!before?.length||!after?.length)return '';
  const uid=m=>String(m.u),key=m=>m.i+':'+Number(!!m.s);
  const lost=before.filter(a=>!after.some(b=>uid(a)===uid(b)));
  const add=after.filter(a=>!before.some(b=>uid(a)===uid(b)));
  const stay=after.filter(x=>keys.includes(key(x))&&!add.includes(x));
  const moves=stay.map(x=>{
    const from=before.findIndex(a=>uid(a)===uid(x)),to=after.indexOf(x);
    return (keys.length===1?'':nm(x)+' ')+(from===to?'原位提升':'第 '+(from+1)+' → '+(to+1)+' 位');
  });
  if(add.length===1&&lost.length===1){
    moves.push((keys.length===1&&keys.includes(key(add[0]))?'':nm(add[0])+' ')+'换下 '+nm(lost[0]));
  }else{
    if(add.length)moves.push('换上 '+add.map(nm).join('、'));
    if(lost.length)moves.push('换下 '+lost.map(nm).join('、'));
  }
  if(legal)for(const a of add)for(const b of lost)if(!legal([a,b]))moves.push(nm(a)+' 和 '+nm(b)+' 不能同队');
  return moves.join(' · ');
}
function conflict406(keys,capacity,legal,nm){
  if(keys.length>capacity)return '最多上场 '+capacity+' 只，已选 '+keys.length+' 只';
  const members=keys.map(k=>({...labelKey(k),u:k}));
  if(legal)for(let i=1;i<members.length;i++)for(let j=0;j<i;j++){
    if(!legal([members[j],members[i]]))return nm(members[j])+' 和 '+nm(members[i])+' 不能同队';
  }
  return '';
}
function stock406(x,snap,C,nm){
  if(!x.input||!snap)return [];
  const lines=[],describe=(label,need,have)=>label+'要 '+need+(have==null?'，还没读到库存':'，有 '+have+(need>have?'，缺 '+(need-have):'，够了'));
  const stock=snap.items;
  for(const [k,n] of Object.entries(x.input)){
    if(!n||k==='gems'||k.startsWith('unknown'))continue;
    lines.push(describe(items[k]||k,n,stock?Math.max(0,Number(stock[k])||0):null));
  }
  if(x.input.gems&&C?.gemKeys){
    const bag={...snap.under?.gems};
    const users=x.gemUsers||[];
    const plan=users.length>1&&C.rankPlan726?.(users,snap.under?.gems,undefined,snap);
    for(const [i,m] of users.entries()){
      if(m.pickType735){lines.push('阿尔宙斯请先选属性');continue}
      const row=plan?.rows?.[i];
      const k=row?.keys||C.gemKeys(m.i,undefined,snap),tier=['普通','少见','稀有','传说','至尊'][C.gemTier(m.i,snap)];
      const need=15-m.r*(m.r+1)/2;
      if(!need)continue;
      const available=row?.have??(tier&&k?.length&&snap.under?.gems?k.reduce((sum,key)=>sum+(Number.isSafeInteger(+bag[key])&&bag[key]>0?+bag[key]:0),0):null);
      const types=k.map(t=>type406[t.split(':')[0]]||'').filter(Boolean).join('或');
      lines.push(describe((users.length>1?nm(m)+' · ':'')+types+(tier||'')+'宝石',need,available)+(row?.manual?' · '+row.manual:''));
      if(!row&&users.length>1&&available!=null&&C.reserveRanks){
        const paid=C.reserveRanks(m,bag,undefined,snap);
        if(paid.missing)for(const key of k)bag[key]=0;
      }
    }
  }
  return lines;
}
const type406={normal:'一般',fighting:'格斗',flying:'飞行',poison:'毒',ground:'地面',rock:'岩石',bug:'虫',ghost:'幽灵',steel:'钢',fire:'火',water:'水',grass:'草',electric:'电',psychic:'超能力',ice:'冰',dragon:'龙',dark:'恶',fairy:'妖精'};
function input406(recipe){
  if(!recipe)return '';
  const list=[];
  for(const [k,v] of Object.entries(recipe)){
    if(!v)continue;
    if(k==='unknownXp'||k==='unknownTaste'){list.push(v);continue}
    list.push((k==='gems'?'宝石':items[k]||k)+' ×'+v);
  }
  return list.length?'投入　'+list.join(' · '):'已经练满';
}
// Rank only paired, fielded results. Unowned builds have no inventory or
// "paid" flags. Their actual simulated gain is still comparable.
function ranked419(input,candy){
  const ready=[],others=[],eps=1e-8;
  for(const x of input){
    const r=x?.after;
    if(!r||r.screen||!Number.isFinite(r.gain)||!Number.isFinite(r.score))continue;
    const value=candy?r.reward-x.baseline?.reward:r.reward+r.rainbow;
    if(!Number.isFinite(value))continue;
    const collides=!x.keys?.every(k=>r.team?.some(m=>m.i+':'+Number(!!m.s)===k));
    if(collides)continue;
    const loses=candy?Object.values(r.delta||{}).some(v=>v< -eps):r.reward< -eps||r.rainbow< -eps;
    const useful=!x.rewash&&!loses&&r.gain>=-eps&&(value>eps&&(!candy||r.improves!==false)||Math.abs(value)<=eps&&r.gain>eps);
    (useful?ready:others).push({x,value});
  }
  const coreRank=x=>x?.core565?.total||0;
  const byGain=(a,b)=>{
    const dv=b.value-a.value;
    if(Math.abs(dv)>1e-6)return dv;
    return coreRank(b.x)-coreRank(a.x)||b.x.after.gain-a.x.after.gain||a.x.i-b.x.i||b.x.s-a.x.s;
  };
  ready.sort(byGain);others.sort(byGain);
  const top=ready.slice(0,10),rest=ready.slice(10).concat(others);
  return {top:top.map(v=>v.x),rest:rest.map(v=>v.x),paid:top.some(v=>v.value>eps)};
}
// Use settled rows only. Preserve the ranking of the single-member list and
// never combine the gains of two separate simulations.
function priority444(job,now,n,gate,rows,combos){
  const candy=job.kind==='candy',eps=1e-8;
  const owned=new Map(rows.filter(x=>x.can&&x.now&&!x.ready&&!x.rewash&&!x.modeled&&!x.future).map(x=>[x.key,x.now]));
  if(!owned.size||!Number.isFinite(gate)||!Number.isFinite(now.score)||!n)return;
  function check(x){
    const a=x?.after,b=x?.baseline;
    if(!a||!b||a.screen||x.modeled||a.modeled||a.n!==n||a.gate!==gate||
       !Number.isFinite(a.score)||a.score<Math.max(now.score,b.score)-eps||!Number.isFinite(a.hits)||
       a.hits<Math.max(now.hits,b.hits)||a.hits>n||!x.keys?.length||!x.keys.every(k=>{
         const m=owned.get(k);
         return m&&a.team?.some(t=>String(t.u)===String(m.u)&&t.i+':'+Number(!!t.s)===k);
       }))return;
    if(candy&&(!a.pay||!b.pay||!now.pay||Object.keys(now.pay).some(k=>!(k in a.pay))))return;
    const change=delta441(job,a,now),values=Object.values(change);
    if(!values.length||values.some(v=>!Number.isFinite(v)||v< -eps))return;
    if(b!==now&&Object.values(delta441(job,a,b)).some(v=>!Number.isFinite(v)||v< -eps))return;
    const paid=values.some(v=>v>eps);
    if(paid&&(!x.paid||candy&&!a.improves))return;
    return {keys:x.keys,after:a,change,paid};
  }
  for(const row of rows){
    const r=check(row);
    if(r?.paid&&r.keys.length===1)return r;
  }
  let best;
  for(const x of combos()){
    if(!(x?.keys?.length>=2))continue;
    const r=check(x);
    if(!r||!r.paid&&(r.after.score<=now.score+eps||r.after.score>=gate))continue;
    if(!best||+r.paid>+best.paid||r.paid===best.paid&&r.after.score>best.after.score)best=r;
  }
  return best;
}
// Keep the no-loss shortlist intact. A higher XP equivalent with fewer
// candies of one kind is a separate trade-off, not a guaranteed upgrade.
function tradeoff450(rows,now,n,gate){
  let best;
  for(const x of rows){
    const a=x.after;
    if(!x.can||!x.now||x.ready||x.rewash||x.modeled||x.future||x.keys?.length!==1||
       !a||a.screen||a.modeled||!a.improves||a.n!==n||a.gate!==gate||!(a.reward>now.reward)||
       !a.team?.some(m=>String(m.u)===String(x.now.u)&&m.i+':'+Number(!!m.s)===x.key))continue;
    if(!best||PCF.compareSettled450(a,best.after)>0)best=x;
  }
  if(best&&Object.values(best.after.delta||{}).some(v=>v< -1e-8))return best;
}
function gain419(v,unit,before,after){
  // The displayed change must add up to the two numbers on screen.
  if(Number.isFinite(before)&&Number.isFinite(after)){
    const shown=+fmt(after)-Number(fmt(before));
    if(Math.abs(shown)>1e-8)v=shown;
    else if(Math.abs(v)>1e-8)return (v>0?'升':'降')+'不到 0.01 '+unit;
  }
  if(Math.abs(v)<1e-8)return '持平';
  if(Math.abs(v)<.005)return (v>0?'升':'降')+'不到 0.01 '+unit;
  return signed(v)+' '+unit;
}

// A road is a series of counterfactuals on the same day and attempts.
// All deltas below come from whole teams, never from adding single rows.
function delta441(job,a,b){
  const pay=r=>job.kind==='candy'?r.pay:{[tastes[job.taste].split(' / ')[0]]:r.got*r.n,'mystery-candy':r.rb*r.n};
  const after=pay(a),before=pay(b);
  return Object.fromEntries(Object.keys(after).map(k=>[k,after[k]-before[k]]));
}
// All rows are compared with the same untrained winner, same remaining
// attempts and same samples. No extrapolation from a fractional floor.
function today453(job,now,n,gate,rows,joint,focus){
  const candy=job.kind==='candy',by=new Map(rows.map(x=>[x.key,x]));
  const known=[],missing=[],steps=[],skippedRewash=[];
  for(const x of [...rows,...joint]){
    const a=x.after;
    if(!a||a.screen||a.n!==n||a.gate!==gate||!x.keys?.length||!Number.isFinite(a.score)||
      !Number.isInteger(a.hits)||a.hits<0||a.hits>n||!x.keys.every(k=>a.team?.some(m=>m.i+':'+Number(!!m.s)===k)))continue;
    const models=x.keys.map(k=>by.get(k));
    if(models.some(m=>!m||m.future||m.ready))continue;
    const own=models.every(m=>m.can&&m.now&&a.team.some(t=>String(t.u)===String(m.now.u)&&t.i+':'+Number(!!t.s)===m.key));
    const acquire=models.length===1&&!models[0].now&&x.modeled;
    if(!acquire&&(!own||a.modeled||x.modeled))continue;
    if(candy&&(!a.pay||!now.pay||Object.keys(now.pay).some(k=>!Number.isFinite(a.pay[k]))))continue;
    const diff=delta441(job,a,now),v=Object.values(diff);
    if(!v.length||v.some(z=>!Number.isFinite(z)))continue;
    const total=Object.fromEntries(Object.entries(diff).map(([k,z])=>[k,z*(candy?job.left:1)]));
    const safe=v.every(z=>z>=-1e-8)&&a.score>=now.score-1e-8&&a.hits>=now.hits;
    const value=candy?a.reward-now.reward:v.reduce((s,z)=>s+z,0);
    const paid=safe&&value>1e-8&&(!candy||a.improves===true);
    const r={x,after:a,keys:x.keys,total,paid,value,safe};
    if(acquire){if(paid||safe&&a.score>now.score)missing.push(r);continue}
    if(models.some(m=>m.rewash)){
      if(models.length===1&&(paid||safe&&a.score>now.score))skippedRewash.push(r);
      continue;
    }
    known.push(r);
    if(focus?.slice(0,x.keys.length).join()===x.keys.join())steps.push(r);
  }
  const coreSum=r=>r.keys.reduce((s,k)=>s+(by.get(k)?.core565?.total||0),0);
  const rank=(a,b)=>{
    const dv=b.value-a.value;
    if(Math.abs(dv)>1e-6)return dv;
    return a.keys.length-b.keys.length||coreSum(b)-coreSum(a)||b.after.hits-a.after.hits||b.after.score-a.after.score;
  };
  const paidPlans=known.filter(x=>x.paid).sort(rank),best=paidPlans[0];
  const tier=known.filter(x=>x.safe&&x.after.hits>now.hits).sort((a,b)=>a.keys.length-b.keys.length||b.after.hits-a.after.hits||rank(a,b))[0];
  return {best,tier,paidPlans,acquire:missing.sort(rank)[0],steps:steps.sort((a,b)=>a.keys.length-b.keys.length),skippedRewash:skippedRewash.sort(rank)};
}
function next441(job,r){
  if(job.kind==='candy'){
    const F=G.PCF,g=F.nextPay108(r.score).floor;
    const delta=delta441(job,{pay:F.predictRewards(g)},{pay:F.predictRewards(g-1)});
    return '下个奖励在 '+g+' 层 · '+payout(delta);
  }
  if(!r.next441)return '已满档';
  const k=tastes[job.taste].split(' / ')[0];
  return '第 '+(r.low+1)+' 档再得 · '+payout({[k]:r.next441.g||0,'mystery-candy':r.next441.rb||0});
}
function choose441(job,{tests,targets},first,before,queue,done){
  const candy=job.kind==='candy',uid=m=>String(m.u),eps=1e-8;
  const byKey=new Map(queue.map(x=>[x.key,x]));
  const value=r=>candy?r.reward:r.got+r.rb;
  const best=(a,b)=>value(b)>value(a)+eps?b:a;
  const paid=(a,b)=>{
    const d=Object.values(delta441(job,a,b));
    return d.every(x=>x>=-eps)&&d.some(x=>x>eps);
  };
  const baseline=tests.reduce((r,t)=>best(r,targets[t.prior]),before);
  const initial=tests.reduce((r,t)=>best(r,targets[t.original]),first);
  const choices=[];
  for(const t of tests){
    const result=targets[t.after],xs=t.keys.map(k=>byKey.get(k));
    if(!xs.length||xs.some(x=>!x)||t.without.length!==xs.length||
       ![...done,...xs].every(x=>result.team.some(m=>uid(m)===uid(x)&&G.PCGraduate.key(m)===x.key&&G.PCGraduate.qualified(m,x.plus))))continue;
    if(result.score<before.score-eps||!paid(result,baseline)||!paid(result,initial)||!paid(result,before)||
       !t.without.every(i=>paid(result,targets[i])))continue;
    choices.push({xs,result,reuse:xs.reduce((s,x)=>s+x.reuse.length,0)});
  }
  // If a single investment already yields the same reward, spare the other.
  const choice=choices.sort((a,b)=>value(b.result)-value(a.result)||a.xs.length-b.xs.length||
    b.reuse-a.reuse||b.result.score-a.result.score)[0];
  if(!choice)return null;
  const {result:after,xs}=choice;
  const gate=candy?G.PCF.nextPay108(baseline.score).floor:baseline.low+1;
  const hits=r=>(candy?r.floors:r.runs.map(x=>x.step)).filter(f=>f>=gate).length;
  return {xs,before,after,baseline,initial,gate,hits:[hits(baseline),hits(after)],
    gain:delta441(job,after,baseline),total:delta441(job,after,initial)};
}

async function road441(job,now,rows,n,{search,verify,progress,valid}){
  const seen=new Set(),done=[],steps=[],size=job.kind==='candy'?6:10;
  let current=now,initial=now,queue=[];
  for(const x of rows){
    if(!x.can||x.future||x.modeled||x.ready||x.rewash||!x.now||seen.has(x.key)||x.after?.screen||
      !x.after?.team?.some(m=>String(m.u)===String(x.now.u)))continue;
    seen.add(x.key);
    queue.push({key:x.key,u:x.now.u,plus:x.plus,minus:x.minus,reuse:x.reuse||[],input:x.input||null,gemUsers:x.gemUsers||[]});
  }
  // Use only today’s screened rosters, including their alternative fillers.
  const pool=[...new Set(rows.filter(x=>x.can&&!x.modeled).flatMap(x=>x.after?.team?.map(m=>m.u)||[]))].slice(0,24);
  const check=()=>{if(!valid())throw Error('已停止')};
  if(!queue.length)return {steps,empty:true};
  while(queue.length&&done.length<size&&steps.length<size/2){
    check();const round=steps.length+1;
    progress(round);
    const packet=await search({team:current.team.map(m=>m.u),done,queue,pool});
    check();
    if(!packet?.tests?.length)break;
    if(job.kind==='candy')await verify(packet.targets,n,(i,count,advanced)=>progress(round,i,count,advanced));
    check();
    const step=choose441(job,packet,initial,current,queue,done);
    if(!step)break;
    steps.push(step);done.push(...step.xs);current=step.after;initial=step.initial;
    queue=queue.filter(x=>!done.includes(x));
  }
  return {steps};
}

function updateClock435(box,s){
  const node=box?.querySelector?.('[data-save-time435]');
  if(!node||node.dataset.saveTime435!==(PCP.ugOwner(s)||''))return;
  const label=PCP.saveLabel435(s);
  if(node.textContent!==label)node.textContent=label;
}
// Official attack() saves the filtered lineup and increments runs in the same transaction.
function blocTarget477(job){
  const {snap,used,day}=job,b=snap.bloc;
  if(!Number.isSafeInteger(used)||used<0||!job.left||day!==PCP.ugDate()||
     (used?b?.played!==day||b.runs!==used:b?.played===day))return null;
  return {attempt:used+1,after:Math.max(Date.now(),b?.last?.at||0)};
}
function blocReceipt477(job,target){
  const {snap,day,arg,taste,used}=job,b=snap.bloc,r=b?.last,t=target.bloc477;
  if(!PCP.ugOwner(snap)||target.key!==scopeKey(job)||!t||!Number.isSafeInteger(t.attempt)||
     t.attempt<1||t.attempt!==used||b?.runs!==used||b.played!==day||r?.day!==day||
     !Number.isSafeInteger(+arg)||+arg<=0||r.boss!==+arg||!taste||r.taste!==taste||
     !Number.isSafeInteger(t.after)||t.after<=0||!Number.isSafeInteger(r.at)||r.at<=t.after||
     r.at>Date.now()||day!==PCP.ugDate()||PCP.ugDate(r.at)!==day||PCP.ugDate(t.after)!==day)return false;
  const full=ids=>Array.isArray(ids)&&ids.length===10&&Array.from(ids).every(u=>
    typeof u==='string'?!!u.trim():Number.isSafeInteger(u)&&u>0)&&new Set(ids.map(String)).size===10;
  return full(r.team)&&Array.isArray(target.team)&&full(target.team.map(m=>m?.u));
}
function audit441(job,target,nm){
  const {snap,kind,arg,day}=job,bloc=kind==='bloc',last=bloc?snap.bloc?.last:snap.candy?.last;
  const recent=bloc?blocReceipt477(job,target):kind==='candy'&&last?.day===day&&last.type===arg&&last.at>target.last&&last.team?.length===6;
  const live=recent?last.team:bloc?null:snap.eventTeams?.[kind];
  const source=recent?'最近一趟实战':'已存队伍';
  if(!bloc&&!live?.length)return ['还没读到能核对的队伍。'];
  const team=live?.map(String),byId=new Map(snap.mons.map(m=>[String(m.u),m]));
  const rows=[bloc?(recent?'方块第 '+job.used+' 场实战':'方块上阵顺序待核'):source+(recent?'':' · 暂无新实战记录')];
  const waiting=target.picked.filter(x=>{
    const m=byId.get(x.u);return !G.PCGraduate.qualified(m,x.plus)||m?.taste?.h!==x.minus;
  });
  if(waiting.length)rows.push('还没练到目标 · '+waiting.map(x=>nm(labelKey(x.key))).join('、'));
  if(!team)return rows;
  const held=new Set((job.held||[]).map(String));
  let misses=0;
  target.team.forEach((m,i)=>{
    const uid=String(m.u),actual=byId.get(team[i]);
    if(team[i]===uid&&actual&&G.PCGraduate.key(actual)===G.PCGraduate.key(m))return;
    misses++;
    const j=team.indexOf(uid),cur=byId.get(uid);
    const why=!cur?'当前未在箱中':G.PCGraduate.key(cur)!==G.PCGraduate.key(m)?'形态或种类已变':
      j!==-1?'在第 '+(j+1)+' 位':cur.link89?'连动占用':held.has(uid)?'当前已预留':
      cur.w==='under'?'当前地下派遣中':actual&&G.PCGraduate.key(m)===G.PCGraduate.key(actual)?'同种的另一只':'未上场，原因未确认';
    rows.push('第 '+(i+1)+' 位 · 预计 '+nm(m)+'，'+(actual?nm(actual):team[i]?'成员待核':'空位')+' · '+why);
  });
  if(!misses)rows.push('成员和顺序都一致。');
  return rows;
}
function compare446(box,res,now,job,nm,open){
  const ref=res.reference;
  if(!ref?.team?.length)return;
  const panel=add(box,'',space+'padding:3px 6px','details');
  panel.dataset.dex446='';
  add(panel,'图鉴满配与现队对照（100级5阶参考）',soft+';min-height:32px;color:#bfeee2','summary');
  panel.addEventListener('toggle',()=>{
    if(!panel.open||panel.childElementCount>1)return;
    const key=m=>m.i+':'+Number(!!m.s),level=m=>m.l+' 级 · '+(m.r??0)+' 阶';
    const sources=new Map(res.sources.map(x=>[x.key,x]));
    const label=m=>nm(m)+(m.i===711?'（中尺寸）':'');
    add(panel,res.kind==='candy'?'糖厂仅初筛参考，实际增益见上方推荐。':'这里按图鉴里的宝可梦都练满来算。单练一只能多拿多少，看上方推荐。',soft+';font-size:11.5px;margin:2px 0 6px');
    const grid=add(panel,'',space+'display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:6px');
    for(const [i,m] of ref.team.entries()){
      const x=sources.get(key(m)),slot=now.team.findIndex(a=>key(a)===key(m));
      const row=add(grid,'',space+'padding:6px 8px;border:1px solid #2b4059;border-radius:9px;background:#101b2c');
      row.dataset.ref446=key(m);
      const badge=slot>=0?'现队第 '+(slot+1)+' 位':x?.future?'未开放':(x?.now&&!x.can?'暂不可用':x?.now?'未上阵':'未持有');
      const bColor=slot>=0?'#6ce8c2':x?.now?'#ffda93':'#9ab1cc';
      const head=add(row,'',space+'display:flex;justify-content:space-between;align-items:center;gap:6px');
      add(head,(i+1)+'. '+label(m),strong+';font-size:13px');
      add(head,badge,space+'font-size:11px;font-weight:700;padding:1px 6px;border-radius:999px;background:#1a2b42;color:'+bColor+';flex:none','span');
      const held=slot>=0?now.team[slot]:x?.now;
      add(row,held?'持有 · '+level(held)+(slot<0&&!x.can?' · 暂不可用':''):x?'未持有':'持有情况待核',soft+';font-size:11.5px;margin-top:2px');
      add(row,'来源 · '+(x?.where||'待核实'),soft+';font-size:11.5px;opacity:.85');
    }
    const sizes=add(panel,'',space+'padding:5px 0;margin-top:4px','details');
    sizes.dataset.sizes446='';
    add(sizes,'南瓜怪人 · 四种尺寸核对',soft+';min-height:32px;color:#bfeee2','summary');
    sizes.addEventListener('toggle',()=>{
      if(!sizes.open||sizes.childElementCount>1)return;
      add(sizes,'卡洛斯第 9 章 16 号道路，夜间捕捉对应尺寸的南瓜精，再用连接线进化。这里只核对自己的持有情况。',soft);
      const forms=new Map([[711,'中'],[71101,'小'],[71102,'大'],[71103,'特大']]);
      const held=new Map();
      for(const m of job.snap.mons){
        if(!m||m.u==null||String(m.u).startsWith('f:')||!forms.has(m.i))continue;
        const k=key(m),prev=held.get(k);
        if(!prev||m.r>prev.r||m.r===prev.r&&m.l>prev.l)held.set(k,m);
      }
      for(const [id,size] of forms){
        const status=[0,1].map(s=>{
          const k=id+':'+s,m=held.get(k);
          return (s?'异色':'普通')+' '+(m?level(m):'未持有')+(ref.team.some(a=>key(a)===k)?'（满配入选）':'');
        });
        add(sizes,size+'尺寸 · '+status.join(' / '),soft);
      }
    });
  });
  panel.open=open;
}
function screen(box,res,job,api){
  const {name,picks,run,accurate}=api;
  const candy=res.kind==='candy',unit=candy?'层':'档',gate=accurate?.gate??res.gate,now=accurate?.rows?.[0]||res.now;
  const matches=new Map(accurate?.rows.filter(q=>q.keys).map(q=>[q.keys.join(),q])||[]);
  const measured=(x)=>{
    if(!candy||!accurate||!x?.after)return x;
    const row=matches.get(x.keys?.join());
    if(!row)return x;
    return {...x,baseline:now,after:{...row,n:accurate.n,gate:accurate.gate,gain:row.score-now.score,screen:false},improves:row.improves,paid:row.improves&&!x.modeled};
  };
  const nm=m=>(m.s?'✨':'普通 ')+name(m.i),names=keys=>keys.map(k=>nm(labelKey(k))).join('、');
  const legal=candy?G.PCF?.legal:G.PCB?.legal;
  const change=x=>changes406(x.baseline?.team,x.after?.team,x.keys,nm,legal);
  const issue=x=>conflict406(x.keys,candy?6:10,legal,nm);
  function stockDetail(el,x){
    if(!x.input||x.modeled)return;
    const list=add(el,'',soft);
    const paint=()=>{
      if(!el.open)return;
      list.replaceChildren();
      for(const line of stock406(x,api.snap?.()||job.snap,G.PCC,nm))add(list,line,soft);
    };
    el.addEventListener('toggle',paint);paint();
  }
  const reward=r=>candy?Object.entries(r.pay||{}).map(([k,v])=>items[k]+' '+fmt(v)).join(' · '):tastes[job.taste].split(' / ')[0]+' '+fmt(r.got)+' · 彩虹 '+fmt(r.rb);
  const chip=(el,m,size=44)=>{
    const shell=add(el,'','position:relative;flex:none;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:'+size+'px;height:'+size+'px;min-width:0;border:1px solid '+(m.s?'#6b5834':'#425675')+';border-radius:12px;background:radial-gradient(ellipse at 48% 58%,'+(m.s?'#53442b,#272b39':'#344b69,#1c293e')+')','span');
    shell.title=nm(m);shell.setAttribute('aria-label',nm(m));
    const img=add(shell,'','position:relative;z-index:1;display:block;width:100%;height:100%;max-width:100%;max-height:100%;image-rendering:pixelated;object-fit:contain;filter:drop-shadow(0 2px 1px #0005)','img');
    img.alt='';img.loading=size>=54?'eager':'lazy';img.decoding='async';img.referrerPolicy='no-referrer';
    if(G.PCP_APP){img.className='spr';img.crossOrigin='anonymous';img.style.padding='3px';img.style.boxSizing='border-box'}
    else {img.style.transform='translateY(-10%) scale(1.32)';img.style.clipPath='inset(10% 9% 0)';}
    const src='https://pokecatch-online.app/assets/pokemon/';
    img.onerror=()=>{
      if(m.s&&!img.dataset.fb){img.dataset.fb='1';img.title='异色图片暂缺，显示普通图作参照';img.src=src+Number(m.i)+'.png';return}
      img.onerror=null;img.remove();add(shell,'#'+Number(m.i),'color:#c4d3e8;font:600 10px system-ui','small');
    };
    const load=()=>{img.src=src+(m.s?'shiny/':'')+Number(m.i)+'.png'};
    const hidden=el.closest('summary')?null:el.closest('details:not([open])');
    if(hidden){const onOpen=()=>{if(hidden.open){hidden.removeEventListener('toggle',onOpen);load()}};hidden.addEventListener('toggle',onOpen)}else load();
    if(m.s)add(shell,'✦','position:absolute;top:-6px;right:-4px;font:700 15px system-ui;color:#ffdb60;text-shadow:0 0 4px #261d09;z-index:2','span');
    return shell;
  };
  const strip=(el,ms,showNames=true)=>{
    const collapsed=el.closest('details:not([open])');
    if(collapsed){
      const open=()=>{if(collapsed.open){collapsed.removeEventListener('toggle',open);strip(el,ms,showNames)}};
      collapsed.addEventListener('toggle',open);return;
    }
    const list=add(el,'',space+'display:grid;grid-template-columns:repeat(auto-fit,minmax('+ (showNames?'78':'42')+'px,1fr));gap:6px;margin:7px 0');
    for(const [i,m] of ms.entries()){
      const cell=add(list,'',space+'display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center');
      chip(cell,m,showNames?50:40);
      if(showNames)add(cell,(i+1)+'. '+(m.s?'':'普 ')+name(m.i),soft+';line-height:1.3');
    }
  };
  const prior=box.scrollTop;
  const wasOpen=!!box.querySelector('[data-more419][aria-expanded=true]');
  const openRows=new Set([...box.querySelectorAll('[data-row403] details[open]')].map(x=>x.closest('[data-row403]').dataset.row403));
  const waiting=candy&&now&&(!accurate||api.pending);
  const dexOpen=!!box.querySelector('[data-dex446][open]');
  const shown=box.querySelector('[data-team440]');
  box.replaceChildren();box.dataset.graduate403=waiting?'working':'loaded';
  box.dataset.stage440=waiting?(accurate?'training':'teams'):'done';
  box.dataset.samples405=String(waiting?0:accurate?.n||0);
  box.style.background='#111d2e';box.style.color='#eef5ff';box.style.padding='10px';
  box.style.fontSize='13px';box.style.borderRadius='14px';box.style.lineHeight='1.4';box.style.fontVariantNumeric='tabular-nums';
  const css=add(box,'','','style');
  css.textContent=`
    [data-graduate403] summary{list-style:none;display:flex;align-items:center;gap:4px;cursor:pointer;min-width:0}
    [data-dex446] summary:after{width:20px;height:20px;line-height:20px;text-align:center}
    [data-graduate403] summary::-webkit-details-marker{display:none}
    [data-graduate403] summary:after{content:'›';font:500 18px system-ui;color:#91a8bf;flex:none;margin-left:auto}
    [data-graduate403] details[open]>summary:after{transform:rotate(90deg)}
    [data-graduate403] [data-row403]{display:flex;align-items:flex-start;gap:5px;min-width:0;padding:6px 0;border-top:1px solid #304358}
    [data-graduate403] [data-row403] details{flex:1;margin:0;padding:0;border:0;background:none;min-width:0;box-shadow:none}
    [data-graduate403] [data-row403] summary{padding:0;margin:0;gap:7px;background:none;min-height:52px}
    [data-graduate403] [data-row403]:has(input:checked){background:#173749}
    [data-graduate403] input[type=checkbox]{margin:0;width:17px;height:17px;accent-color:#50d6b0;cursor:pointer}
    [data-graduate403] [data-controls405], [data-graduate403] [data-status403]{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:4px 0;color:#a6bdd5;font-size:12px}
    [data-graduate403] [data-controls405]:empty, [data-graduate403] [data-status403]:empty, [data-graduate403] [hidden]{display:none!important}
    [data-graduate403] button:focus-visible,[data-graduate403] summary:focus-visible{outline:2px solid #a4eee5;outline-offset:1px}
    [data-graduate403] [data-status403] button{font-size:12px!important;padding:4px 7px!important;min-height:29px!important}
    [data-graduate403] [data-grad-list405]{display:block}
    [data-graduate403] [data-gain405]{white-space:nowrap;font-weight:750;font-size:14px}
    @media(min-width:700px){[data-graduate403]{padding:14px!important}[data-graduate403] [data-row403]{padding:8px 5px}}
  `;
  const top=add(box,'',space+'display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap');
  const heading=candy?'糖果工厂 · '+(G.PCF?.ZH?.[job.arg]||job.arg)+'系':'方块 · '+name(+job.arg);
  add(top,heading,'font-size:16px;font-weight:760');
  const topTools=add(top,'','display:flex;align-items:center;gap:6px;flex-wrap:wrap');
  if(G.PCP_APP&&G.PCEndgameView565?.openFromPlanner){
    const egBtn=button(topTools,'🏆 终极毕业表',()=>G.PCEndgameView565.openFromPlanner());
    egBtn.dataset.openEndgame565='1';
    egBtn.style.cssText+=';font-size:12px;padding:4px 8px;min-height:30px;border-color:#7d6833;background:#2f2614;color:#ffdf87';
  }
  if(!waiting&&!api.pending&&api.recalc557){
    const rb=button(topTools,'全部重算',()=>api.recalc557());
    rb.dataset.recalc557='1';
    rb.style.cssText+=';font-size:12px;padding:4px 8px;min-height:30px';
  }
  const scope=add(topTools,'',soft+';display:flex;align-items:center;gap:6px;min-height:34px;cursor:pointer;color:#d8e7fa','label');
  const toggle=add(scope,'','','input');toggle.type='checkbox';toggle.setAttribute('role','switch');toggle.dataset.future408='';
  toggle.checked=!!job.includeFuture;toggle.onchange=()=>api.scope(toggle.checked);
  add(scope,'包含未开放','','span');
  const stamp=add(box,'剩 '+job.left+' 次 · ',soft);
  add(stamp,PCP.saveLabel435(job.snap),'','span').dataset.saveTime435=PCP.ugOwner(job.snap)||'';
  if(!now){add(box,res.unavailable?'暂时没人能上场。':'今天的次数用完了。',warn);return}
  const status=add(box,'',soft+';justify-content:space-between');status.dataset.status403='1';
  if(candy&&!accurate){
    if(!res.rows?.length&&now.team.length<6)status.textContent='还差 '+(6-now.team.length)+' 只才能组满队伍。';
    return;
  }
  const base=add(box,'',space+'margin:7px 0 4px;border-radius:10px;background:#1b3048;padding:7px 10px','details');
  base.dataset.team440='';
  if(shown?.open)base.open=true;
  const summary=add(base,'','','summary');
  const metrics=add(summary,'',space+'flex:1');
  const line=add(metrics,'',space+'display:flex;gap:7px;flex-wrap:wrap;align-items:baseline');
  const n=candy?accurate.n:now.n;
  const winner=candy&&!api.pending&&api.winner654;
  if(winner){
    // A deeper, already settled comparison can outlive this training batch.
    // Keep gains paired with their original control, and name only one winner.
    const byId=new Map(job.snap.mons.map(m=>[String(m.u),m]));
    const live=winner.team.map(u=>byId.get(String(u)));
    const card=add(box,'',space+'margin:7px 0;border-radius:10px;background:#153743;padding:8px 10px','details');
    card.dataset.winner654='';
    const head=add(card,'',space+'color:#88ebcb;font-weight:750','summary');
    add(head,'今日出战 · '+winner.trials314+' 趟平均 '+fmt(winner.floor)+' 层');
    const why=PCF.reason654(winner.graduation654,winner.team,winner.floors,name);
    if(why)add(card,why,soft);
    strip(card,live);
    add(card,'下方按相同趟数比较培养前后的收益。',soft);
    box.insertBefore(card,status);
  }
  add(line,(candy&&api.pending?'暂定队伍':winner?'培养对照':'建议队伍')+' · 平均 '+fmt(now.score)+' '+unit,'font-size:17px;font-weight:750;color:#f3f8ff');
  if(candy){
    add(line,n+' 趟',soft+';color:#a5e2dc');
    const reason=PCF.reason654(now.graduation654,now.team,now.floors,name);
    if(reason)add(metrics,reason,soft+';color:#a5e2dc').dataset.compare654='';
  }
  add(metrics,'每'+(candy?'趟 ':'场 ')+reward(now),soft);
  add(base,candy?'过 '+gate+' 层 '+now.hits+'/'+n+' 趟':now.runs.map((v,i)=>'第 '+(job.used+i+1)+' 场 '+v.step+' 档').join(' · '),soft+';color:#a5e2dc;margin-top:6px');
  if(!candy&&res.skills433){
    const a=res.skills433,r=a.best,b=a.current;
    const gain=[r.got>b.got?'方块 +'+(r.got-b.got):'',r.rb>b.rb?'彩虹 +'+(r.rb-b.rb):''].filter(Boolean).join(' · ');
    const headline=a.paid?'改 '+a.cost+' 招 · '+gain:'招式对比';
    const hint=add(a.paid?metrics:base,headline,a.paid?strong:soft+';color:#9fd5ff');
    hint.dataset.moves433='summary';
    const panel=add(base,'',space+'padding:5px 0 8px;border-bottom:1px solid #405571;margin-bottom:6px');
    panel.dataset.moves433='detail';
    const totals=x=>fmt(x.score)+' 档 · 方块 '+x.got+' · 彩虹 '+x.rb;
    add(panel,'剩下 '+a.n+' 场 · 平均进度与奖励总数',soft);
    const better=a.paid||fmt(r.score)!==fmt(b.score);
    const rows=[['当前',b],['全开',a.open],['通用',a.general]];
    if(better)rows.push(['改 '+a.cost+' 招',r]);
    for(const [label,row] of rows){
      const line=add(panel,'',space+'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:3px;line-height:1.65;font-size:12px');
      add(line,label,row===r?strong:soft,'span');add(line,totals(row),'font-variant-numeric:tabular-nums','span');
    }
    if(better){
      if(a.paid)add(panel,rounds406({runs:b.steps.map(step=>({step}))},{runs:r.steps.map(step=>({step}))},job.used),soft);
      const how=a.paid?panel:add(panel,'',space+'padding:3px 0','details');
      if(!a.paid)add(how,'奖励不变 · 查看改法',soft,'summary');
      for(const c of a.changes){
        const who=now.team[c.i];if(!who)continue;
        const row=add(how,'',space+'padding-top:5px;font-size:13px');
        add(row,(c.i+1)+'. '+nm(who)+' · '+c.from+' → '+c.to,strong);
        const text=[c.on.length?(c.off.length?'先开 ':'开 ')+c.on.join('、'):'',c.off.length?(c.on.length?'再关 ':'关 ')+c.off.join('、'):''].filter(Boolean);
        add(row,text.join('，'),space+'color:#ffdc91');
      }
      add(how,'只针对今天的方块，打完可恢复原设置。',soft);
    }else add(panel,'保留当前招式。',soft);
    add(panel,(a.complete?'已比较全部 ':'已试 ')+a.tried+' 种出招组合',soft);
  }
  strip(base,now.team);
  if(candy&&accurate.prior)add(base,'原队 '+fmt(accurate.prior.score)+' → '+fmt(now.score)+' 层',soft);
  if(candy&&res.wall679?.foes?.length){
    const [w0,w1]=res.wall679.range||[];
    const rangeTxt=w0&&w1?(w0===w1?w0+'层':w0+'～'+w1+'层'):'高层';
    const wEl=add(base,'🎯 高层拦路（'+rangeTxt+'）：'+res.wall679.foes.map(id=>name(id)).join('、')+' · 已定向纳入克制候选复核',soft+';color:#9dd5f3;margin-top:2px');
    wEl.dataset.wall679='1';
  }
  if(!candy&&res.previous)add(base,rounds406(res.previous,now,job.used),soft);
  box.insertBefore(base,status);
  if(candy&&accurate?.busyAdvice678){
    const ba=accurate.busyAdvice678;
    const card=add(box,'',space+'margin:6px 0;padding:8px 10px;border-radius:10px;background:#2f2414;border:1px solid #d49b4b66');
    card.dataset.busyAdvice678='1';
    const hasPen=ba.pension?.length>0,hasUg=ba.under?.length>0;
    const fmtHM=ts=>{try{return new Date(ts).toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hour12:false})}catch{return ''}};
    add(card,hasPen?'🏠 等队员回来后可再提升':'⏳ 有更强队员在地下','font-weight:750;font-size:13.5px;color:#ffe29a');
    const parts=[];
    if(hasPen)parts.push('培育屋：'+ba.pension.map(m=>nm(m)+'（'+m.l+'级'+m.r+'阶）').join('、'));
    if(hasUg)parts.push('地下：'+ba.under.map(m=>nm(m)+(m.backAt?'（预计北京时间 '+fmtHM(m.backAt)+' 回来）':'')).join('、'));
    add(card,parts.join(' · '),soft+';color:#fff3d6;margin-top:2px');
    const full=new Set(ba.team.map(m=>String(m.u)));
    const subs=now.team.filter(m=>!full.has(String(m.u)));
    if(subs.length)add(card,'现在可用 '+subs.map(nm).join('、'),soft+';margin-top:3px');
    add(card,'现在约 '+fmt(now.score)+' 层 → 全员回来后约 '+fmt(ba.score)+' 层 · '+payout(ba.delta),soft+';color:#9df2d6;margin-top:2px');
    if(hasUg&&!hasPen){
      add(card,'建议等地下队伍回来后再打今天场次。',soft+';color:#ffd98a;margin-top:3px');
    }
    if(hasPen){
      add(card,'领回会重置寄养进度。'+(hasUg?'只领回培育屋成员，地下队员仍需等候。':''),soft+';color:#ffd98a;margin-top:3px');
      const actRow=add(card,'',space+'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px');
      const statusEl=add(card,'',soft+';margin-top:4px;color:#cde8ff');
      const pullBtn=button(actRow,'领回 '+ba.pension.length+' 只并回选队',async()=>{
        if(pullBtn.disabled)return;
        pullBtn.disabled=true;statusEl.textContent='正在通知游戏页从培育屋取出…';
        try{
          const B=globalThis.browser||globalThis.chrome;
          const r=await new Promise(resolve=>{
            const members=ba.pension.map(m=>({u:String(m.u),i:+m.i,s:+!!m.s}));
            const msg={pcp:'pensionWithdraw678',owner:PCP.ugOwner(job.snap),day:job.day,members,uids:members.map(m=>m.u),target:'candy'};
            if(globalThis.browser)B.runtime.sendMessage(msg).then(resolve,()=>resolve({ok:false,message:'连接游戏页失败'}));
            else B.runtime.sendMessage(msg,x=>resolve(B.runtime.lastError?{ok:false,message:'连接游戏页失败'}:x));
          });
          statusEl.textContent=r?.ok?(r.message||'✅ 已从培育屋取出，可回游戏糖厂换队'):('⚠️ '+(r?.message||'未能取出'));
          if(r?.withdrawn===0)pullBtn.disabled=false;
        }catch{statusEl.textContent='⚠️ 未收到回执，请先查看培育屋'}
      },true);
      pullBtn.dataset.pcpPenPull678='1';
    }
    box.insertBefore(card,status);
  }
  compare446(box,res,now,job,nm,dexOpen);
  if(api.pending)return;
  if(candy)api.showExact(status,accurate);
  const checks=[];
  const audit=api.target&&(api.target.team||api.target.picked.length!==picks.size)?
    add(box,'',space+'padding:1px 6px','details'):null;
  if(audit){
    audit.dataset.audit441='';
    add(audit,'上次勾选 · 核对队伍',soft+';min-height:30px;color:#bfeee2','summary');
    audit.addEventListener('toggle',()=>{
      if(!audit.open||audit.childElementCount>1)return;
      add(audit,names(api.target.picked.map(x=>x.key)),strong);
      if(api.target.team)for(const line of audit441(job,api.target,nm))add(audit,line,soft);
      if(api.target.picked.length!==picks.size)add(audit,'部分目标已练满、不可用或不在本页。',warn);
      button(audit,'清除这次勾选',clear);
    });
  }
  function remember(){
    audit?.remove();
    const keys=[...picks],x=res.chosen;
    const chosen=x&&!x.modeled&&x.keys.join()===keys.join()?measured(x).after:null;
    api.remember(keys,chosen&&!chosen.screen?chosen.team:null);
  }
  function clear(){picks.clear();for(const c of checks)c.checked=false;remember();update()}
  const action=add(box,'',space+'position:sticky;top:0;z-index:3;background:#111d2e;padding:4px 0');action.dataset.controls405='';
  const go=button(action,'',()=>run([...picks],false));
  button(action,'清空',clear);
  const collision=add(action,'',warn);
  const combo=add(box,'',space+'margin-bottom:6px;border:1px solid #40625f;border-radius:9px;padding:7px 9px;background:#153337');
  combo.dataset.combo403='1';
  const update=()=>{
    const list=[...picks],reason=conflict406(list,candy?6:10,legal,nm);
    combo.hidden=!res.chosen||list.join()!==res.chosen.keys.join();
    action.hidden=!list.length;go.disabled=list.length<2||!!reason||!combo.hidden;
    go.textContent=!combo.hidden?'已选 '+list.length+' 只':list.length<2?'再选一只':'一起算这 '+list.length+' 只';
    go.style.opacity=go.disabled?'.72':'1';collision.textContent=reason;
  };
  const delta=x=>candy?payout(x.after.delta):blocTotal406(x.after,tastes[job.taste].split(' / ')[0]);
  function detail(el,x){
    const r=x.after;
    if(!r){add(el,issue(x)||'这几只无法一起上场',warn);return}
    add(el,fmt(x.baseline.score)+' → '+fmt(r.score)+' '+unit+'　'+(r.gate>r.cap?'已满档':(r.gate??gate)+' '+unit+'　'+x.baseline.hits+'/'+n+' → '+r.hits+'/'+n+' 次'),soft);
    if(!candy)add(el,rounds406(x.baseline,r,job.used),soft);
    const full=change(x);if(full&&(x.keys.length>1||full.includes('不能同队')||full.includes('换上')))add(el,full,soft);
    if(x.rewash&&x.otherTaste)add(el,'⚠ '+rewashNote564(x),warn+';font-weight:650');
    if(x.plus){
      const actual=x.now?x.now.l+' 级 '+(x.now.r||0)+' 阶 · '+tastes[x.plus].split(' / ')[0]+' '+fmt(x.level||0)+' → ':'';
      add(el,actual+'100 级 5 阶 · '+tastes[x.plus]+' 25 · 减'+tastes[x.minus].split(' / ')[1],soft);
    }
    if(x.now&&x.h&&x.h!==x.minus)add(el,x.rewash?'需吃彩虹重抽（会清空原口味）':'需重抽口味',warn);
    if(x.modeled&&x.where)add(el,x.where,soft);
    if(x.input){
      if(x.input.unknownXp||x.input.unknownTaste)add(el,[x.input.unknownXp,x.input.unknownTaste].filter(Boolean).join(' · '),soft);
      stockDetail(el,x);
    }
    strip(el,r.team);
    if(candy&&accurate&&!api.pending&&x.keys?.length===1&&matches.has(x.keys[0])&&api.swap448){
      const candidate=r.team.find(m=>m.i+':'+Number(!!m.s)===x.keys[0]);
      if(candidate&&!now.team.some(m=>String(m.u)===String(candidate.u))){
        const out=add(el,'',space);out.dataset.swaps448='';
        const show=({rows,original,whole,count})=>{
          out.replaceChildren();
          const top=rows[0];
          if(!top){add(out,'没有合法的单换位置。',soft);return}
          add(out,'只换一只 · 其余五只不动 · 每队 '+count+' 趟',strong);
          const beats=PCF.compareSettled450(top,whole)>0;
          const win=[original,whole,top].sort((a,b)=>PCF.compareSettled450(b,a))[0];
          add(out,win===original?'本批建议保留原队':beats?'本批建议只换下 '+nm(now.team[top.slot]):'本批建议采用上方整队方案',strong);
          for(const t of rows){
            const pay=Object.fromEntries(Object.keys(t.pay).map(k=>[k,t.pay[k]-original.pay[k]]));
            add(out,(t===top?'单换最佳 · ':'')+'换下 '+(t.slot+1)+'. '+nm(now.team[t.slot])+' · '+gain419(t.score-original.score,'层',original.score,t.score)+' · '+payout(pay),t===top?strong:soft);
          }

          add(out,'按平均奖励排序，仅比较本批合法队伍。',soft);if(count<256)ask(256);
        };
        const ask=(count=n)=>button(out,count===256?'复核到 256 趟':'逐位比较 · 只换这一只',async b=>{
          b.disabled=true;b.textContent='正在逐位比较…';
          try{show(await api.swap448(candidate,now,r,count,out))}
          catch(e){if(out.isConnected){out.replaceChildren();add(out,e.message,soft);ask(count)}}
        });
        ask();
      }
    }
    if(x.core565){
      const c=x.core565;
      const parts=[c.candy?'糖厂 '+c.candy+' 系':'',c.bloc?'方块 '+c.bloc+' 首领':'',c.ug?'地下 '+c.ug+' 区':'',c.raid?'团战 '+c.raid+' 场':''].filter(Boolean);
      add(el,'🏆 全游戏终极毕业主力 · 通用 '+c.total+' 场（'+parts.join(' · ')+'），练满一次永久不浪费',soft+';color:#ffdf87');
    }
    if(x.reuse?.length)add(el,'也适合 '+x.reuse.join('、'),soft);
  }
  if(res.chosen){
    const x=measured(res.chosen),r=x.after;
    if(!r||r.screen)add(combo,issue(x)||'这几只无法一起上场',warn);
    else{
      const details=add(combo,'',space,'details');
      const intro=add(details,'',space,'summary');
      const block=add(intro,'',space+'flex:1');
      const a=add(block,'',space+'display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap');
      add(a,'合练后 '+fmt(r.score)+' '+unit,strong+';font-size:15px');
      add(a,gain419(r.gain,unit,x.baseline.score,r.score),strong);
      add(block,delta(x),soft);
      add(details,names(x.keys),strong+';margin-top:6px');
      detail(details,x);
    }
  }
  update();
  const ranked=ranked419(res.rows.map(measured),candy);
  const unchanged=candy?'糖果不变':'方块不变';
  const header=add(status,'练满（100 级 5 阶 + 口味 25）'+(ranked.top.length?' · '+(ranked.paid?(candy?'每趟多拿':'今天多拿'):unchanged):''),soft);
  status.prepend(header);
  if(ranked.top.length||ranked.rest.length){
    const singles=ranked.top.concat(ranked.rest),byKey564=new Map(singles.map(x=>[x.key,x]));
    const focus=candy?accurate.focus453:res.focus453;
    const joint=candy?accurate.rows.filter(r=>r.keys?.length>1).map(a=>({keys:a.keys,after:{...a,n,gate},baseline:now,modeled:a.modeled})):
      [...res.joint,...(res.chosen?.keys?.length>1?[res.chosen]:[])];
    const {best,acquire,tier,steps,skippedRewash,paidPlans}=today453(job,now,n,gate,singles,joint,focus);
    if(api.sourceStamp642)G.PCInvestView?.eventGoals642?.(job,now,n,paidPlans,byKey564,api.sourceStamp642);
    const guide=add(box,'',space+'margin:6px 0;padding:7px 10px;background:#153337;border:1px solid #315862;border-radius:10px','details');
    guide.dataset.priority444='';
    box.insertBefore(guide,base.nextSibling);
    const hero=add(guide,'','','summary'),lead=add(hero,'',space+'flex:1;line-height:1.5');
    const nominal=job.left+' 场'+(candy?'预计':'合计');
    const per=x=>gain419(x.after.score-now.score,unit,now.score,x.after.score);
    const outcome=x=>nominal+' '+payout(x.total)+' · 平均 '+per(x);
    const atCap=!candy&&gate>now.cap;
    const pass=x=>atCap?'已满档':gate+' '+unit+' '+now.hits+'/'+n+' → '+x.after.hits+'/'+n+(candy?' 趟':' 场');
    const choice=best||tier;
    const choiceCores=choice?choice.keys.map(k=>byKey564.get(k)?.core565).filter(Boolean):[];
    const heroPrefix=choiceCores.length?'🏆 ':'';
    const headRow=add(lead,'',space+'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 8px');
    add(headRow,best?heroPrefix+'今天练 '+names(best.keys):tier?heroPrefix+'想冲档可试 '+names(tier.keys):'今天先保留材料',strong+';font-size:14.5px');
    if(choiceCores.length){
      const cov=choiceCores.reduce((s,c)=>s+c.total,0);
      const cEl=add(headRow,'终极主力 · '+cov+' 场',space+'font-size:11.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:#3a2f12;border:1px solid #ffdf8755;color:#ffdf87','span');
      cEl.dataset.heroCore565='1';
    }
    if(choice){
      add(lead,outcome(choice),soft+';color:#ecf7fa;margin-top:2px');
      const needs=choice.keys.map(k=>{
        const row=byKey564.get(k),txt=deficit564(row);
        return txt?(choice.keys.length>1?nm(labelKey(k))+'（'+txt+'）':txt):'';
      }).filter(Boolean);
      if(needs.length){
        const nEl=add(lead,'差什么：'+needs.join('；'),space+'display:inline-block;margin-top:4px;padding:2px 7px;border-radius:7px;background:#3a2b10;border:1px solid #ffd98a44;color:#ffd98a;font-size:12px');
        nEl.dataset.heroDeficit564='1';
      }
    }
    else add(lead,'已试方案里，练后没有明确的奖励提升。',soft);
    const gapNote=!atCap&&gate>now.score?'（差 '+(gate-now.score<.005?'<0.01':fmt(gate-now.score))+' '+unit+'）':'';
    const threshold=tier?pass(tier)+gapNote:
      atCap?'剩余场次均已满档':(candy?'过 ':'达 ')+gate+' '+unit+' '+now.hits+'/'+n+gapNote;
    add(lead,threshold,soft+';color:#aedbd5;margin-top:3px;font-size:12px');
    if(skippedRewash?.length){
      const kept=skippedRewash.slice(0,2).map(p=>{
        const row=byKey564.get(p.keys[0]),o=row?.otherTaste;
        const oTag=o?(tasteShort564[o.k]||o.k)+(o.full?'已满':fmt(o.v)):'原口味';
        return nm(labelKey(p.keys[0]))+'（'+oTag+'）';
      });
      const rEl=add(lead,'已保原口味不重洗：'+kept.join('、')+(skippedRewash.length>2?' 等 '+skippedRewash.length+' 只':''),soft+';color:#ffda93;font-size:12px;margin-top:2px');
      rEl.dataset.rewashGuard564='1';
    }
    guide.addEventListener('toggle',()=>{
      if(!guide.open||guide.childElementCount>1)return;
      const note=add(guide,'',space+'padding:5px 0 2px');
      if(acquire)add(note,'可补 '+names(acquire.keys)+' · 练满后 '+per(acquire)+' · '+payout(acquire.total),soft+';color:#ffda93;margin-bottom:4px');
      add(note,'以下均按 100 级、5 阶、目标口味 25 比较。',soft);
      if(candy)add(note,'本批 '+(accurate.controls453||'多')+' 支现有队 · 每队 '+n+' 趟模拟，实际奖励会波动。',soft);
      else add(note,'按今天剩余场次和出场顺序逐场计算。',soft);
      const shown=new Set();
      const explain=(p,label)=>{
        if(!p||shown.has(p.keys.join()))return;
        shown.add(p.keys.join());
        const el=add(note,'',space+'margin-top:6px;padding-top:6px;border-top:1px solid #375859');
        el.dataset.plan453=String(p.keys.length);
        add(el,label+' · '+names(p.keys),p.safe?strong:warn);
        add(el,outcome(p),soft+';color:#e4f3fc');
        add(el,'平均 '+fmt(now.score)+' → '+fmt(p.after.score)+' '+unit+' · '+pass(p),soft);
        if(!candy)add(el,rounds406(now,p.after,job.used),soft);
        const text=changes406(now.team,p.after.team,p.keys,nm,legal);if(text)add(el,text,soft);
        if(p.x.modeled)add(el,'尚未拥有 · '+(p.x.where||'来源待核')+(candy?'':' · 实际获得后编号不同，须重算'),warn);
        else if(!p.safe)add(el,'有取舍，先不投入。',warn);
        if(p.keys.length>1){
          const view=add(el,'',space,'details');
          add(view,'整队顺序与花费',soft+';min-height:32px','summary');
          strip(view,p.after.team);
          const group=singles.filter(x=>p.keys.includes(x.key));
          if(p.x.input)stockDetail(view,p.x);
          else if(group.length===p.keys.length&&group.every(x=>x.input)){
            const input={};
            for(const x of group)for(const [k,v] of Object.entries(x.input))input[k]=typeof v==='number'?(input[k]||0)+v:v;
            stockDetail(view,{input,gemUsers:group.flatMap(x=>x.gemUsers||[])});
          }
        }
      };
      explain(best,'本批奖励提升最多');
      explain(tier,'提高过档次数，最少练这几只');
      for(const p of steps)explain(p,p.keys.length===1?'单练':'合练 '+p.keys.length+' 只');
      explain(acquire,'补齐后再练');
      const trade=candy&&tradeoff450(singles,now,n,gate);
      if(trade){
        add(note,'折算经验最高 · '+names(trade.keys),strong);
        add(note,'每趟有取舍 · '+payout(trade.after.delta),warn);
        const text=change(trade);if(text)add(note,text,soft);
      }
      if(!best&&!tier)add(note,'也可以自行勾选几只，按同一套对手复算。',soft);
      add(note,'工厂只能用自己的宝可梦。借宠收益见地下和支持借宠的团战。',soft);
    });
  }
  if(api.road&&now.team.length===(candy?6:10)&&res.rows.some(x=>x.can&&!x.future)){
    const road=add(box,'',space+'margin:0 0 5px;padding:2px 7px;background:#182b40;border-radius:8px','details');
    road.dataset.road441='';
    add(road,'每轮最多练两只 · 已拥有',soft+';min-height:33px;color:#bfeee2;font-weight:650','summary');
    const panel=add(road,'',space+'padding:1px 0 6px');
    let active,ready=false;
    function sumRecipe557(list){
      const acc={},seenU=new Set();
      for(const x of list){
        const id=String(x.u??x.key);
        if(seenU.has(id)||!x.input)continue;
        seenU.add(id);
        for(const [k,v] of Object.entries(x.input)){
          if(!v)continue;
          acc[k]=typeof v==='number'?(acc[k]||0)+v:v;
        }
      }
      return Object.keys(acc).length?acc:null;
    }
    function paint({steps,empty}){
      panel.replaceChildren();
      if(!steps.length){
        add(panel,empty?'暂时没有可上场的培养对象。':'这批组合没有多拿奖励，先保留材料。',soft);return;
      }
      add(panel,(candy?'今天的属性 · 每趟平均（模拟 '+n+' 趟）':'今天剩下 '+n+' 场的总奖励')+'。练过的继续上场，已投资源不重复计入。',soft);
      const invested=[];
      for(const [i,s] of steps.entries()){
        invested.push(...s.xs);
        const line=add(panel,'',space+'padding:6px 0;border-top:1px solid #345067;margin-top:5px');
        line.dataset.round441=String(i+1);
        const keys=s.xs.map(x=>x.key);
        add(line,'第 '+(i+1)+' 轮 · '+names(keys),strong);
        if(s.baseline!==s.before)add(line,'先调阵就能多拿 · '+payout(delta441(job,s.baseline,s.before)),soft+';color:#ffdb98');
        const change=changes406(s.before.team,s.after.team,keys,nm,legal);
        if(change)add(line,change,soft);
        const [a,b]=s.hits;
        add(line,'平均 '+fmt(s.baseline.score)+' → '+fmt(s.after.score)+' '+unit+' · 过 '+s.gate+' '+unit+' '+a+'/'+n+' → '+b+'/'+n,soft);
        add(line,'本轮 '+payout(s.gain)+(i?' · 累计 '+payout(s.total):''),'color:#9de9df;font-size:12px');
        const stepCost=sumRecipe557(s.xs),cumCost=i?sumRecipe557(invested):null;
        if(stepCost){
          const stepTxt=input406(stepCost).replace(/^投入　/,'本轮投入　');
          const cumTxt=cumCost?input406(cumCost).replace(/^投入　/,'累计投入（不重复计）　'):'';
          add(line,stepTxt+(cumTxt?' · '+cumTxt:''),soft).dataset.roadCost557=String(i+1);
        }
        const crossReuse=[...new Set(s.xs.flatMap(x=>x.reuse||[]))];
        if(crossReuse.length)add(line,'未来轮换复用 · '+crossReuse.slice(0,5).join('、')+(crossReuse.length>5?' 等 '+crossReuse.length+' 场':''),soft+';color:#bfe5ff').dataset.roadReuse557=String(i+1);
        add(line,next441(job,s.after),soft);
        const view=add(line,'',space,'details');
        add(view,'上场顺序和其他用途',soft+';min-height:30px','summary');
        if(s.baseline!==s.before){
          add(view,'不练也能提升的排法',soft);strip(view,s.baseline.team);
          add(view,'练好后这样上场',soft);
        }
        if(s.initial!==now)add(view,'累计对照重新排好的初始队伍 · 平均 '+fmt(s.initial.score)+' '+unit,soft);
        for(const x of s.xs){
          const plus=tastes[x.plus].split(' / ')[0],also=x.reuse.slice(0,4);
          add(view,names([x.key])+' · '+plus+' 25'+(also.length?' · 未来轮换同样口味可用在 '+also.join('、'):''),soft);
        }
        if(!candy)add(view,rounds406(s.baseline,s.after,job.used),soft);
        strip(view,s.after.team);
      }
      add(panel,'最多试'+(candy?'三':'五')+'轮。累计按整队重算，已投入成员后续轮次不重复计算资源，跨属性复用同口味满配。',soft);
    }
    async function start(){
      const ctl=active=new AbortController();
      panel.replaceChildren();
      const note=add(panel,'正在筛选…',soft);
      button(panel,'停止',()=>{ctl.abort();road.open=false});
      const progress=(round,i,count)=>{note.textContent='正在算第 '+round+' 轮'+(count?' · '+i+'/'+count:'…')};
      try{
        const r=await api.road(ctl,now,ranked.top.concat(ranked.rest),n,progress);
        if(active!==ctl||!road.open||ctl.signal.aborted)return;
        paint(r);ready=true;
      }catch(err){
        if(active!==ctl||!road.open||!road.isConnected)return;
        if(api.changed()){
          panel.replaceChildren();add(panel,'阵容已变，点上方「按新阵容重算」。',warn);return;
        }
        panel.replaceChildren();add(panel,err.message||'这轮没算完。',warn);
        button(panel,'重试',start);
      }
    }
    road.addEventListener('toggle',()=>{
      if(!road.open)active?.abort();
      else if(!ready)start();
    });
  }
  const list=add(box,'',space);list.dataset.gradList405='';
  if(!ranked.top.length)add(list,ranked.rest.length?'暂不推荐单练，可选几只一起算。':'这些宝可梦都已练满或还在地下。',soft);
  function renderRow(x,rank){
    const r=x.after;
    const el=add(list,'',space);el.dataset.row403=x.key;
    const pick=add(el,'','display:flex;flex-direction:column;gap:4px;align-items:center;justify-content:center;min-height:52px;width:29px;flex:none;cursor:pointer','label');
    if(rank){
      el.dataset.rank419=String(rank);
      add(pick,String(rank),'font:700 12px/1.1 system-ui;color:'+(rank<=3?'#ffdc84':'#b5c6da'));
    }
    const cb=add(pick,'','','input');cb.type='checkbox';cb.disabled=!!x.now?.pickType735;cb.checked=!cb.disabled&&picks.has(x.key);cb.dataset.key403=x.key;
    cb.setAttribute('aria-label','选择'+nm(x));checks.push(cb);
    cb.onchange=()=>{if(cb.checked)picks.add(x.key);else picks.delete(x.key);remember();update()};
    const details=add(el,'',space,'details');
    const row=add(details,'',space,'summary');
    chip(row,x,38);
    const meta=add(row,'',space+'flex:1');
    const title=add(meta,'',space+'display:flex;align-items:baseline;justify-content:space-between;gap:4px');
    const nameWrap=add(title,'','display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0','span');
    add(nameWrap,(x.s?'异色 ':'普通 ')+name(x.i),'font-weight:730;font-size:14px;color:'+(x.s?'#ffdc84':'#eaf4ff'),'span');
    if(x.busyWhere){
      const bTxt=x.busyWhere==='pension'?'🏠 在培育屋':'⛏️ 在地下';
      const bEl=add(nameWrap,bTxt,'font-size:10.5px;font-weight:700;padding:1px 5px;border-radius:6px;background:#3b2616;border:1px solid #d49b4b66;color:#ffe29a;white-space:nowrap','span');
      bEl.dataset.busyWhere678=x.busyWhere;
    }
    if(x.core565){
      const badge=add(nameWrap,'🏆 终极·'+x.core565.total+'场','font-size:10.5px;font-weight:700;padding:1px 5px;border-radius:6px;background:#3a2f15;border:1px solid #7f672e;color:#ffe28a;white-space:nowrap','span');
      badge.dataset.core565='1';
    }else if(x.core565===null){
      const badge=add(nameWrap,'过渡','font-size:10.5px;padding:1px 5px;border-radius:6px;background:#1e2f45;color:#8fa6bf;white-space:nowrap','span');
      badge.dataset.core565='0';
    }
    const gainText=delta(x),same=gainText==='奖励不变',progress=gain419(r.gain,unit,x.baseline.score,r.score);
    const primary=!same&&gainText.length<=12;
    const gain=add(title,primary?gainText:progress,'color:'+(rank||r.gain>0?'#81eccc':'#b3bfd3'));gain.dataset.gain405='';
    const info=add(meta,'',space+'display:flex;align-items:baseline;justify-content:space-between;gap:3px;flex-wrap:wrap;margin-top:2px;column-gap:9px');
    const lost=x.baseline.team.filter(a=>!r.team.some(b=>String(a.u)===String(b.u)));
    const state=x.future?'未开放':!x.now?'未拥有':'';
    const replace=candy&&lost.length>1?'整队重排 · 换下 '+lost.length+' 只':lost.length?'换下 '+nm(lost[0]).replace('普通 ','')+(lost.length>1?' 等 '+lost.length+' 只':''):(change(x)||'原队提升');
    add(info,(state?state+' · ':'')+replace,soft+';flex:1;min-width:106px;font-weight:500');
    const outcome=primary?progress:same?(rank&&!ranked.paid?'到 '+fmt(r.score)+' '+unit:unchanged):gainText;
    add(info,outcome,soft+';text-align:right;font-weight:650;color:'+(same?'#b5c6da':rank?'#87e4c8':'#afc3d8'));
    const deficit=deficit564(x);
    if(deficit){
      const dEl=add(meta,deficit,soft+';margin-top:2px;font-size:11.5px;color:'+(x.rewash||x.now.l>=100&&x.now.r>=5?'#ffd98a':'#9dd5f3'));
      dEl.dataset.deficit564='1';
    }
    if(candy&&(accurate?.stepVerified679?.[x.key]||x.step679)){
      const sv=accurate?.stepVerified679?.[x.key],st=x.step679;
      let sTxt='',sCol='#a8e6cf';
      if(sv&&sv.improves&&sv.lv<100&&sv.lv<=sv.maxAffordLv){
        const c=sv.breakCost||sv.affordCost||{big:0,xl:0};
        const pct=sv.bigHave>0&&c.big>0?Math.min(100,Math.round(c.big*100/sv.bigHave)):0;
        sTxt=`💡 临界点：无需喂满，喂到 ${sv.lv} 级（特大×${c.big}${c.xl?'+XL×'+c.xl:''}${pct?'，占库存 '+pct+'%':''}）即可上场 ${signed(sv.gain)} 层 · ${payout(sv.delta)}`;
        sCol='#8ef0c8';
      }else if((sv?sv.maxAffordLv:st?.maxAffordLv)<100&&!(sv?.improves)){
        const mlv=sv?sv.maxAffordLv:st.maxAffordLv;
        const nlv=sv?sv.minBreakLv:st?.minBreakLv;
        sTxt=mlv<=x.now.l
          ?`💡 库存评估：现有经验糖不足升 1 级${nlv?'（反超约需 '+nlv+' 级）':''} · 建议放培育屋白嫖经验`
          :`💡 库存评估：现有经验糖最多喂到 ${mlv} 级，尚不涨奖励${nlv&&nlv>mlv?'（反超约需 '+nlv+' 级）':''} · 建议先放培育屋白嫖经验`;
        sCol='#ffd98a';
      }else if((sv?sv.maxAffordLv:st?.maxAffordLv)>=100&&!x.paid&&x.now?.r>=5&&x.now?.l<100){
        sTxt='💡 今日评估：即使喂满 100 级今日也不涨奖励 · 先留材料或放培育屋慢练';
        sCol='#b5c6da';
      }
      if(sTxt){
        const sEl=add(meta,sTxt,soft+';margin-top:2px;font-size:11.5px;color:'+sCol);
        sEl.dataset.step679='1';
      }
    }
    const expand=()=>{if(details.open){details.removeEventListener('toggle',expand);detail(details,x)}};
    details.addEventListener('toggle',expand);
    if(openRows.has(x.key)){details.open=true;expand()}
  }
  ranked.top.forEach((x,i)=>renderRow(x,i+1));
  if(ranked.rest.length){
    const label='比较其他 '+ranked.rest.length+' 只';
    let built=false;
    const more=button(list,label,()=>expand(more.getAttribute('aria-expanded')!=='true'));
    more.dataset.more419='';more.style.cssText+=';width:100%;margin:5px 0';
    function expand(open){
      if(open&&!built){
        for(const x of ranked.rest)renderRow(x,0);
        built=true;
      }
      if(built)for(const row of list.querySelectorAll('[data-row403]:not([data-rank419])'))row.hidden=!open;
      more.setAttribute('aria-expanded',String(open));
      more.textContent=open?'收起其他候选':label;
    }
    expand(wasOpen||ranked.rest.some(x=>picks.has(x.key)));
  }
  if(prior)box.scrollTop=prior;
}
function proof416(j,r,trialCount=0,exact=null,res=null){
  if(!j||!r||!PCP.ugOwner(j.snap)||!j.left||r.team.length!==(j.kind==='bloc'?10:6))return;
  if(j.kind==='candy'&&!trialCount)return;
  const proof={day:j.day,kind:j.kind,arg:j.arg,taste:j.taste,used:j.used,sig:PCP.eventSignature(j.snap,j.kind),
    team:r.team.map(m=>m.u),got:r.got,rb:r.rb,lo:r.low,hi:r.high,score:r.score,pay:r.pay,n:trialCount,at:Date.now()};
  if(j.kind==='candy'){
    const check=PCF.replay404(j.snap,r.team,j.day,j.arg,trialCount);
    if(!check||!r.floors||!r.receipts)return;
    const ba=exact?.busyAdvice678;
    const full=ba?.team?.length===6?{
      team:ba.team.map(m=>m.u),avg:ba.score,gain:ba.gain,
      busy:[...(ba.pension||[]),...(ba.under||[])]
    }:undefined;
    const wall679=res?.wall679||undefined;
    Object.assign(proof,{graduation654:r.graduation654,key414:check.key,floors:r.floors,receipts:r.receipts,before495:j.snap.eventTeams?.candy??null,...(full?{full}:{}),...(wall679?{wall679}:{})});
  }
  if(PCP.checkedTeam403(j.snap,j.kind,j.arg,j.taste,proof))return {['pcpChecked403_'+j.kind]:proof};
}
// Native and planner views, and the idle queue, consume the same result.
// Jobs own their workers. An interrupted job cannot deliver a late row.
function lanes440(n,remaining,foreground,battery,cores){
  // Keep idle precomputation, short continuations and low-power phones serial.
  if(!foreground||!(cores>=4)||remaining<=(n===32?600:240))return 1;
  return battery===undefined||battery&&!battery.charging&&!(battery.level>.25)?1:2;
}
// Only sequential batches of one comparison share these workers. The main
// recommendation, a manual swap and a new comparison each get a fresh set.
function workers644(makeWorker){
  const pending=new Map();
  function get(id,file){
    if(!pending.has(id))pending.set(id,Promise.resolve(makeWorker(file)));
    return pending.get(id);
  }
  return {
    search:()=>get('search','evtworker.js'),
    lane:i=>get(i,'candy-worker.js'),
    close(){for(const p of pending.values())p.then(w=>w.terminate(),()=>{});pending.clear()}
  };
}
async function replay416(job,r,n,options){
  const workers=workers644(options.makeWorker);
  let pending;
  const store=options.store;
  if(job.kind==='candy'&&job.day&&job.day===PCP.ugDate?.()&&!job.night689&&store?.get&&PCP.ugOwner?.(job.snap)){
    const slot=nightSlot689(job);
    options={...options,overnight:()=>pending??=Promise.resolve(store.get(slot)).then(data=>readTrials689(job,data?.[slot]))};
  }
  try{return await batch453(job,r,n,options,workers.lane)}
  finally{workers.close()}
}
async function batch453(job,r,n,{store,signal,progress,valid,attached,onCurrent,trialTeams,refine448=false,joint453=false,rest,overnight},laneWorker){
  const nav=G.navigator;
  let battery=progress&&G.__pcpHealthInput220?.(Date.now())?.battery;
  // The planner iframe doesn't own the HUD. Resolve its battery in parallel
  // with the checkpoint read. A delayed battery call must not hold up results.
  let probe;
  if(!battery)battery=null; // No API: preserve desktop concurrency. Undefined means pending.
  if(progress&&!battery&&nav?.getBattery)try{
    battery=undefined;
    probe=Promise.resolve(nav.getBattery()).then(b=>{battery=b||null},()=>{battery=null});
  }catch{battery=null}

  const snap=job.snap,plan=trialTeams?
    {targets:trialTeams,before:new Set(trialTeams),finish:()=>trialTeams}:
    G.PCGraduate.compare405(r,snap,n),targets=plan.targets;
  if(!plan.before.size)throw Error('当前可用成员不足六只。');
  const checkpoints=targets.map(t=>PCF.replay404(snap,t.team,job.day,job.arg,n,store));
  const replayHub=store&&PCF.replayHub654;
  if(store?.get){
    try{
      const saved=await store.get(checkpoints.filter(Boolean).map(x=>x.name));
      for(const record of checkpoints)record?.load(saved);
      if(replayHub)for(const cp of checkpoints){
        if(!cp||cp.count>=n)continue;
        const mem=replayHub.get(cp.name,cp.key);
        if(mem&&mem.floors.length>cp.count)cp.load({[cp.name]:mem});
      }
      // A fresh ranking can still contain yesterday's exact comparisons
      // for this game day. Do not replace a deeper or conflicting prefix.
      if(overnight&&checkpoints.some(x=>x&&x.count<12)){
        const rows=await overnight();
        for(const cp of checkpoints){
          if(!cp||cp.count>=12)continue;
          const rec=rows?.[cp.name];
          if(rec?.floors?.length===12&&(!cp.count||cp.prefix.floors.every((f,i)=>f===rec.floors[i])))cp.load(rows);
        }
      }
    }catch(err){swallow403('grad.checkpoint.read',err)}
  }
  const check=()=>{if(signal.aborted||!valid())throw Error('模拟已停止')};
  if(attached&&!valid())await attached();
  check();
  let done=0,nextIndex=0,remaining=0,controls=plan.before.size,started=false;
  const queue=[],training=[];
  function showCurrent(){
    if(controls||done===targets.length||!onCurrent)return;
    const team=plan.current();
    if(!team)return;
    onCurrent(team);onCurrent=null;
  }
  function settle(index,data,restored){
    const cur=targets[index],result=restored||data&&PCF.settle314(cur.team,data,n);
    if(!result)throw Error('逐趟奖励与游戏结算未对上，已停止推荐。');
    checkpoints[index]?.record(data);
    if(replayHub&&checkpoints[index]&&data)replayHub.put(checkpoints[index].name,checkpoints[index].key,data);
    Object.assign(cur,{score:result.avg,floors:result.floors,receipts:data.receipts,pay:G.PCGraduate.candyPay(PCF,result.floors),reward:result.payout.mean,rewardLow:result.payout.low});
    done++;
    if(plan.before.has(cur)){
      controls--;
      if(started&&!controls)showCurrent();
    }
  }
  for(let index=0;index<targets.length;index++){
    const cp=checkpoints[index];
    if(cp?.count===n)settle(index,cp.prefix,cp.settled);
    else{
      (plan.before.has(targets[index])?queue:training).push(index);
      remaining+=n-(cp?.count||0);
    }
  }
  queue.push(...training);
  started=true;showCurrent();
  async function lane(id){
    const w=await laneWorker(id);
    const fail=()=>rejectLane?.(Error('模拟中断，已保留算完的部分。'));
    let rejectLane;
    try{
      if(attached&&!valid())await attached();
      check();
      await new Promise((resolve,reject)=>{
        rejectLane=reject;
        const end=resolve;
        signal.addEventListener('abort',fail,{once:true});
        w.onerror=w.onmessageerror=fail;
        function next(){
          check();
          if(nextIndex>=queue.length||id>=lanes440(n,remaining,!!progress,battery,nav?.hardwareConcurrency))return end();
          const index=queue[nextIndex++],cp=checkpoints[index];
          let prefix=cp?.count||0;
          w.onmessage=async({data})=>{
            try{
              if(attached&&!valid())await attached();
              check();
              if(data.partial){
                const size=data.floors?.length;
                if(cp?cp.record(data):size>prefix&&size<n){
                  prefix=size;valid.progress?.();progress?.(done,targets.length,true);
                }
                return;
              }
              settle(index,data);progress?.(done,targets.length);
              if(rest)await rest();
              next();
            }catch(err){reject(err)}
          };
          w.postMessage({experiment:PCF.experiment414(snap,targets[index].team,job.day,job.arg,n,cp?.prefix)});
        }
        next();
      });
    }finally{signal.removeEventListener('abort',fail);w.onmessage=w.onerror=w.onmessageerror=null}
  }
  if(queue.length){
    progress?.(done,targets.length);
    const first=lane(0);
    // Never wait for a stalled battery API after the serial lane has finished.
    if(probe&&battery===undefined)await Promise.race([first,probe]);
    if(nextIndex<queue.length&&lanes440(n,remaining,!!progress,battery,nav?.hardwareConcurrency)>1){
      await Promise.all([first,lane(1)]);
    }else await first;
  }
  check();
  if(refine448&&!trialTeams&&(n===12||n===32)){
    // Compare all legal swaps of owned targets on the quick pass. Models wait for 32.
    const extra=plan.refine448(n===12);
    if(extra.length)await batch453(job,null,n,{store,signal,progress:progress&&((i,m,a)=>progress(i,m,a,'逐位核对')),valid,attached,trialTeams:extra,rest,overnight},laneWorker);
    check();
  }
  let focus453;
  if(joint453&&!trialTeams){
    const combo=plan.joint453();
    focus453=combo.focus453;
    if(combo.extra.length)await batch453(job,null,n,{store,signal,progress:progress&&((i,m,a)=>progress(i,m,a,'核对合练')),valid,attached,trialTeams:combo.extra,rest,overnight},laneWorker);
    check();
  }
  const result=plan.finish();
  if(!result)throw Error('未能核实完整结算。');
  if(focus453)Object.assign(result,{focus453,lineups453:targets.length,controls453:plan.before.size});
  return result;
}
function fromPlan416(job,plans){
  const prior=plans?.[plans?.['last|'+job.kind+'|'+job.arg]?.key]?.res;
  if(prior?.eventSignature===PCP.eventSignature(job.snap,job.kind)&&!prior.preview314&&
    (job.kind==='candy'?prior.type===job.arg:prior.taste===job.taste&&prior.attempt===job.used+1)){
    job.team=prior.team;
    const rows=prior.rows314||prior.rows;
    if(job.kind==='candy'&&prior.trials314&&prior.graduation654&&Array.isArray(prior.rows314))
      job.slate654=prior.rows314.map(r=>r.team);
    if(job.kind==='candy'&&Array.isArray(rows))job.challengers557=rows.filter(r=>Array.isArray(r?.team)&&!PCF.same654(r.team,prior.team)).slice(0,4).map(r=>r.team);
  }
  return job;
}
function entry495(job,key,res,exact){
  const row={key,res,exact};
  if(job.kind==='candy'&&exact?.n>=12)row.before495=job.snap.eventTeams?.candy??null;
  return row;
}
function savedCard495(job,entry,key){
  if(!entry||entry.res?.kind!==job.kind)return false;
  if(entry.key===key)return true;
  const row=entry.exact?.rows?.[0];
  if(job.kind!=='candy'||entry.before495===undefined||!Array.isArray(row?.team)||
     !PCP.savedCandy495?.(job.snap,row.team.map(m=>m?.u)))return false;
  // Restore only the seed team in the old key. Picks, day, mode, owner and
  // roster must still match, including details not used for native selection.
  return entry.key===signature(job,entry.before495)+key.slice(key.indexOf('|'))&&
    !!proof416(job,row,entry.exact.n);
}
function slot416(job,keys=[]){
  return 'pcpGraduate403_'+job.kind+(job.includeFuture?'_all':'')+(keys.length?'_combo':'');
}
const targetSlot=job=>'pcpGradTarget441_'+job.kind;
const scopeKey=job=>JSON.stringify([PCP.ugOwner(job.snap),job.kind,job.day,job.arg,job.taste]);
// An idle hit may have a stronger training card than the shared picker proof.
// Recover it without replaying a battle or republishing an identical result.
function restoreProof725(job,hit,previous){
  const bloc=job.kind==='bloc',row=bloc?hit?.res.now:hit?.exact?.rows?.[0];
  if(!row?.team?.length)return;
  const n=hit.exact?.n||0;
  if(bloc){
    if(PCP.checkedTeam403(job.snap,job.kind,job.arg,job.taste,previous))return;
  }else if(previous?.n>=n&&(previous.n>n||
    PCF.same654(previous.team,row.team)&&(!row.graduation654||previous.graduation654)&&
    Array.isArray(previous.floors)&&previous.floors.length===n&&previous.floors.every((f,i)=>f===row.floors?.[i]))&&
    PCF.daily654(job.snap,job.arg,null,previous))return;
  const patch=proof416(job,row,n,hit.exact,hit.res);
  if(!patch)return false;
  if(!bloc&&PCF.keepProof654(job.snap,job.arg,previous,patch.pcpChecked403_candy))return;
  return patch;
}
async function saveCandy725(job,slot,key,res,exact,proof,store,valid){
  const name='pcpChecked403_candy',next=proof[name];
  const previous=(await store.get([name]))?.[name];
  if(!valid())return false;
  const keep=PCF.keepProof654(job.snap,job.arg,previous,next);
  // Only read the large card again on a conflict. The other tab may have
  // finished its 32-trial analysis while this 12-trial pass was running.
  if(keep){
    const saved=(await store.get([slot]))?.[slot];
    if(!valid())return false;
    if(saved?.exact?.n>=next.n&&savedCard495(job,saved,key)){
      const old=proof416(job,saved.exact.rows?.[0],saved.exact.n,saved.exact,saved.res);
      if(old&&PCF.keepProof654(job.snap,job.arg,old[name],next))return true;
    }
  }
  await store.set({[slot]:entry495(job,key,res,exact),...(keep?null:proof)});
  return true;
}
// Keep tomorrow's guesses separate from the live cards, picker proofs and
// replay index. Two alternating calendar days bound storage without a scan.
function nightSlot689(job){
  const parity=(Date.parse(job.day+'T00:00Z')/86400000)&1;
  return ['pcpNight689',parity,job.kind,job.arg,job.taste].join('_');
}
function nightKey689(job,key){
  const version=(globalThis.browser||globalThis.chrome)?.runtime?.getManifest?.()?.version||'local';
  return ['2',version,job.day,key].join('|');
}
function advice689(job){
  const name=nightSlot689({...job,arg:'advice',taste:''});
  return {name,id:nightKey689(job,PCP.eventSignature(job.snap,'bloc',undefined,job.day))};
}
async function packNight689(entry){
  const raw=JSON.stringify(entry);
  const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  let out='';
  for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(out);
}
async function unpackNight689(data,limit){
  if(typeof data!=='string'||data.length>524288)return;
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  if(limit){
    const reader=stream.getReader(),parts=[];
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if((limit-=value.byteLength)<0){await reader.cancel();return}
      parts.push(value);
    }
    return JSON.parse(await new Blob(parts).text());
  }
  return JSON.parse(await new Response(stream).text());
}
// An unrelated capture may change the training board without changing a
// single battle. Keep the verified per-lineup histories outside that board.
// No trainer or party data here. replay404.load still checks the ordered
// team, rules, dex, account, day and each reward before any reuse.
function trialScope689(job){
  return nightKey689(job,['trials',PCP.ugOwner(job.snap),job.arg,!!job.snap.client640].join('|'));
}
// A new capture invalidates the card's outer key. Offer its comparison
// only for the same event, and bind the digest to the exact stored bytes.
function blocSeal752(job,card,key){
  return hash(JSON.stringify([nightKey689(job,'bloc752'),job.night689,PCP.ugOwner(job.snap),!!job.snap.client640,
    job.arg,job.taste,job.used,job.left,card.id,key,card.data]));
}
async function readBloc752(job,old){
  const key=old?.rank752?.key;
  if(typeof key!=='string'||!/^[a-z0-9]{1,14}$/.test(key)||typeof old.data!=='string'||old.data.length>524288||
     old.rank752.seal!==blocSeal752(job,old,key))return;
  try{
    const entry=await unpackNight689(old.data,2*1024*1024),res=entry?.res;
    if(old.id===nightKey689(job,entry?.key)&&res?.kind==='bloc'&&res.now&&res.left===job.left&&res.used===job.used)
      return {key,res};
  }catch(err){swallow403('grad.night.bloc',err)}
}
async function readTrials689(job,old){
  const out=Object.create(null),saved=old?.trials689;
  if(!saved||saved.scope!==trialScope689(job)||typeof saved.data!=='string'||saved.data.length>65536)return out;
  try{
    const rows=await unpackNight689(saved.data,2*1024*1024);
    if(!Array.isArray(rows)||rows.length>512)return out;
    for(const row of rows){
      if(typeof row?.key!=='string'||!/^[a-z0-9]{1,14}-[a-z0-9]{1,14}$/.test(row.key)||
        !Array.isArray(row.floors)||row.floors.length!==12||!Array.isArray(row.receipts)||row.receipts.length!==12)continue;
      out['pcpCandyReplay404_'+row.key]=row;
    }
  }catch(err){swallow403('grad.night.history',err)}
  return out;
}
async function packTrials689(job,partial){
  try{
    const rows=[];
    for(const name of partial.used){
      const row=partial.rows[name];
      if(row?.floors?.length===12)rows.push(row);
      if(rows.length===512)break;
    }
    if(!rows.length)return;
    const data=await packNight689(rows);
    if(data.length<=65536)return {scope:trialScope689(job),data};
  }catch(err){swallow403('grad.night.pack',err)}
}
function nightItem689(snap,now=Date.now(),boxes,only){
  const source=PCP.ugDate(now),reset=PCP.resetAt479(now,source),day=PCP.ugDate(reset);
  const owner=PCP.ugOwner(snap);
  if(!source||!Number.isFinite(reset)||!day||!owner||snap.lockOnly||snap.linkSide==='to'||!snap.mons?.length)return;
  const jobs={};
  for(const kind of ['candy','bloc']){
    if(only&&kind!==only)continue;
    const ev=PCP.eventDaily(snap,kind,reset,day);
    if(!ev.left||ev.used||snap[kind]?.run)continue;
    const held=kind==='candy'?PCP.raidGuard106(snap,day).held:[];
    jobs[kind]={t:'run',invest:true,kind,day,snap,used:0,left:ev.left,held,night689:source};
  }
  if(!jobs.candy&&!jobs.bloc)return;
  // Scope controls whether the batch may continue, never a cache hit.
  // Only the idle queue supplies immutable worker snapshots. A verified
  // XP-only patch shares a token. Never retain the roster or the activity.
  const box=boxes&&PCP.quickBox693(snap.mons);
  let flags=box&&boxes.get(box);
  if(!flags){
    const links=[];
    flags={reserved:reserved689(snap.mons,links),links};
    if(box)boxes.set(box,flags);
  }
  const {reserved,links}=flags,list=Object.values(jobs);
  const nightScope689=JSON.stringify([owner,day,reset,!!snap.client640,snap.god736?.colourKey??snap.god736?.bonus,snap.linkSide,
    list.map(j=>[j.kind,j.left,j.held,snap.eventTeams?.[j.kind]]),snap.under?.slots?.map(x=>x.mons),reserved,
    links]);
  return {reset,day,jobs,reserved,nightScope689,key:day+'|'+list.map(j=>signature(j,undefined,reserved)).join('|')};
}
function nightCases689(item,bosses){
  const {candy,bloc}=item.jobs;
  const types=candy?PCF.TYPES:[],ids=bloc?Object.keys(bosses||{}).map(Number):[];
  // Cover every type, boss and taste. Weekend ordering is only a hint from
  // the offline client. It never decides which card a live player sees.
  const order=Object.keys(tastes);
  if([0,6].includes(new Date(item.day+'T12:00Z').getUTCDay()))order.unshift(order.pop());
  // A factory type can need thousands of battles. Persist the short block
  // jobs first so a suspended phone can already show every boss and taste.
  // All six tastes of a boss share its attack templates.
  const blocks=ids.flatMap(arg=>order.map(taste=>({...bloc,taste,arg})));
  return blocks.concat(types.map(arg=>({...candy,arg,taste:null})));
}
// One bounded record for an unfinished type. It contains only the same
// settled histories as a completed card, never a publishable recommendation.
// Loading it still goes through replay404's ordered lineup and reward checks.
const work843='pcpNightWork843';
async function warmNight689(item,{store,makeWorker,url,signal,valid,resume,bosses,rest,durable=false,onCard}){
  const idle=G.PCPIdle416,workers=workers644(makeWorker);
  rest??=valid.rest||idle.nightPace689(signal);
  const check=()=>{if(signal.aborted||!valid()||Date.now()>=item.reset)throw Error('night expired')};
  let computed=0,failed=0,advice,sent,active;
  try{
    const cases=nightCases689(item,bosses),pending=resume.night??={};
    let draft;
    if(durable&&item.jobs.candy){
      check();
      try{draft=(await store.get(work843))?.[work843]}catch(err){swallow403('grad.night.checkpoint',err)}
      check();
    }
    // Restore the incomplete type first, even if a newly stale card precedes
    // it. The disk copy covers a reload, RAM also covers the latest slice.
    const interrupted=pending.candy?.scope||draft?.trials689?.scope;
    if(item.jobs.candy&&interrupted){
      const first=cases.findIndex(j=>j.kind==='candy');
      const index=cases.findIndex(j=>j.kind==='candy'&&trialScope689(j)===interrupted);
      if(index<0)pending.candy=null;
      else if(index>first)cases.splice(first,0,cases.splice(index,1)[0]);
    }
    let page,end=0,single=false;
    for(const [index,{kind,arg,taste}] of cases.entries()){
      check();
      const current=valid.item||item;
      if(current.key!==active?.key){
        end=0;
        active=current;
        if(active.jobs.bloc){
          advice=advice689(active.jobs.bloc);
          const cached=(await store.get(advice.name))?.[advice.name];
          if(cached?.id===advice.id&&cached.data)advice.ready=true;
          check();
        }
      }
      const job={...active.jobs[kind],arg,taste};
      try{
        const key=signature(job,undefined,active.reserved)+'|',slot=nightSlot689(job),id=nightKey689(job,key);
        // Only read the next group of compressed cards. Keep all per-card
        // checks and writes independent, including after a failed batch.
        if(!single&&index>=end){
          const keys=cases.slice(index,index+12).map(nightSlot689);
          try{page=await store.get(keys);end=index+keys.length}
          catch(err){check();single=true;swallow403('grad.night.read',err)}
        }
        const old=(single?await store.get(slot):page)?.[slot];
        check();
        if(old?.id===id&&old.data&&(job.kind!=='bloc'||advice.ready)){
          if(pending[kind]?.id===id)pending[kind]=null;
          onCard?.(kind,cases.length,active.key);
          continue;
        }
        // One unfinished comparison per event kind, in memory only.
        // replay404 checks each ordered lineup and reward before reuse.
        const candy=job.kind==='candy';
        let partial=pending[kind];
        if(partial?.id!==id){
          const scope=candy?trialScope689(job):null;
          const rows=candy?await readTrials689(job,old):{};
          if(candy&&scope===draft?.trials689?.scope)Object.assign(rows,await readTrials689(job,draft));
          check();
          if(scope&&partial?.scope===scope)Object.assign(rows,partial.rows);
          partial=pending[kind]={id,scope,rows,used:new Set()};
        }
        if(!partial.res){
          // Send a new box only after the snapshot's inputs really change.
          const prior=!candy&&await readBloc752(job,old);
          check();
          const m={...job,base:url,graduate403:true,picks:[],deep:false,advice689:!advice?.ready,
            nightKey689:active.key,snap:sent===active.key?undefined:job.snap};
          if(!candy)m.rank752=prior?.key||'';
          const data=await idle.execute(workers.search,'evtworker.js',m,signal,null,true);
          check();
          if(data?.res?.kind!==job.kind)throw Error('night result');
          if(data.res.reused752){
            if(!prior||prior.key!==data.rank752)throw Error('night comparison');
            data.res=prior.res;
          }
          sent=active.key;
          partial.rank752=data.rank752;
          partial.res=data.res;partial.summary=data.summary689;
          await rest();
        }
        check();
        const res=partial.res;
        if(!res.now){pending[kind]=null;continue}
        let settled=0;
        const checkpoints={
          get:async keys=>{
            for(const key of keys)partial.used.add(key);
            return partial.rows;
          },
          set:async patch=>{
            Object.assign(partial.rows,patch);
            if(durable&&Object.values(patch)[0]?.floors?.length===12)settled++;
          }
        };
        const pause=async()=>{
          // Group writes so a phone never has to commit on every battle.
          if(durable&&settled>=32){
            settled=0;
            check();
            const trials689=await packTrials689(job,partial);
            check();
            if(trials689){
              try{
                await store.set({[work843]:{trials689}});
                draft={trials689};
              }catch(err){
                durable=false;swallow403('grad.night.checkpoint',err);
              }
            }
            check();
          }
          await rest();
        };
        const exact=candy?await batch453(job,res,12,{store:checkpoints,signal,valid,rest:pause,refine448:true,joint453:true},workers.lane):null;
        check();
        if(job.kind==='candy'&&(!exact?.rows?.[0]||exact.n!==12))throw Error('night replay');
        const entry=entry495(job,key,res,exact),patch={};
        if(partial.summary){
          const {adv,...summary}=partial.summary;
          if(!advice.ready&&Array.isArray(adv)){
            patch[advice.name]={id:advice.id,data:await packNight689(adv)};
          }
          if(advice.ready||patch[advice.name])entry.summary689=summary;
        }
        const data=await packNight689(entry),card={id,data};
        const trials=candy&&await packTrials689(job,partial);
        if(trials)card.trials689=trials;
        // Clear only this type's checkpoint in the same write as the card.
        if(candy&&draft?.trials689?.scope===partial.scope)patch[work843]=null;
        if(!candy&&partial.rank752)card.rank752={key:partial.rank752,seal:blocSeal752(job,card,partial.rank752)};
        check();
        try{await store.set({[slot]:card,...patch})}
        catch(err){
          if(!trials&&!card.rank752)throw err;
          check();
          // A full extension store must never cost the player the card.
          await store.set({[slot]:{id,data},...patch});
        }
        if(advice&&patch[advice.name])advice.ready=true;
        if(patch[work843]===null)draft=null;
        computed++;pending[kind]=null;
        check();
        onCard?.(kind,cases.length,active.key);
        await rest();
      }catch(err){
        check();
        // A single unavailable event must not block the other 113. Drop
        // terminated workers before asking the next one to handle a case.
        workers.close();sent=null;pending[kind]=null;failed++;
        swallow403('grad.night.case',err);
        await rest(true);
      }
    }
    return failed?false:computed?true:'hit';
  }finally{workers.close()}
}
// Only consume a matching, unused live event. Reconstruct the usual proof
// against today's actual roster, reservations and reward receipts first.
async function adoptNight689(job,store,valid,known){
  if(!job?.left||job.used||job.includeFuture||job.night689||job.day!==PCP.ugDate()||
     job.snap?.lockOnly||job.snap?.linkSide==='to'||job.snap?.[job.kind]?.run||
     !PCP.ugOwner(job.snap)||!store?.get||!store?.set||!['bloc','candy'].includes(job.kind))return;
  const file=job.snap.program8,actual=file?.day===job.day&&file[job.kind];
  if(actual?(job.kind==='candy'?actual!==job.arg:+actual.boss!==+job.arg||actual.taste!==job.taste):
     job.observed689!==JSON.stringify([job.day,job.arg,job.taste]))return;
  const slot=slot416(job),proofKey='pcpChecked403_'+job.kind,key=signature(job)+'|';
  const name=nightSlot689(job),live=()=>valid()&&job.day===PCP.ugDate();
  try{
    const data=known||await store.get([slot,proofKey]);
    if(!live())return;
    const current=data?.[slot];
    if(savedCard495(job,current,key)&&(job.kind==='bloc'||current.exact?.n>=12)){
      const patch=restoreProof725(job,current,data?.[proofKey]);
      if(patch===false)return;
      if(patch&&live())await store.set(patch);
      return live()?current:null;
    }
    const advice=job.kind==='bloc'?advice689(job):null;
    const packed=await store.get(advice?[name,advice.name]:name),candidate=packed?.[name];
    if(!live()||candidate?.id!==nightKey689(job,key))return;
    const entry=await unpackNight689(candidate.data);
    if(!live()||entry?.key!==key||entry.res?.kind!==job.kind||!entry.res.now||entry.res.left!==job.left)return;
    const {res,exact}=entry,candy=job.kind==='candy';
    if(candy&&exact?.n!==12||!candy&&res.used!==job.used)return;
    if(entry.summary689&&advice){
      const shared=packed?.[advice.name];
      const adv=shared?.id===advice.id&&await unpackNight689(shared.data);
      if(Array.isArray(adv))entry.summary689.adv=adv;
      else delete entry.summary689;
    }
    const proof=proof416(job,candy?exact.rows[0]:res.now,exact?.n||0,exact,res);
    if(!proof||!live())return;
    if(candy){
      if(!await saveCandy725(job,slot,key,res,exact,proof,store,live))return;
    }else{
      const latest=await store.get([slot,proofKey]);
      if(!live())return;
      if(savedCard495(job,latest?.[slot],key))return latest[slot];
      const keep=PCP.checkedTeam403(job.snap,job.kind,job.arg,job.taste,latest?.[proofKey]);
      await store.set({[slot]:entry,...(keep?null:proof)});
    }
    return live()?entry:null;
  }catch(err){swallow403('grad.cache.load',err)}
}
async function precompute416(job,{preparedSig,plans,store,makeWorker,url,signal,valid,resume}){
  const slot=slot416(job),key=(preparedSig??signature(job))+'|';
  const bloc=job.kind==='bloc',name=bloc&&targetSlot(job);
  const proofKey='pcpChecked403_'+job.kind;
  const data=await store.get(bloc?[slot,name,proofKey]:[slot,proofKey]),saved=data?.[slot];
  if(!valid())return false;
  const ordinary=savedCard495(job,saved,key);
  const hit=ordinary?saved:await adoptNight689(job,store,valid,data);
  if(!valid())return false;
  const patch=ordinary?restoreProof725(job,hit,data?.[proofKey]):null;
  if(patch===false)return false;
  if(patch){
    await store.set(patch);
    if(!valid())return false;
  }
  const target=bloc&&data?.[name];
  const picks=target&&target.key===scopeKey(job)?G.PCPIdle416.blocPicks441(job,target,hit?.res.rows):[];
  const combo=slot416(job,picks),comboKey=key+picks.join(',');
  if(hit&&picks.length){
    const prior=(await store.get(combo))?.[combo];
    if(!valid())return false;
    if(prior?.key===comboKey&&prior.res?.kind==='bloc'&&prior.res.chosen?.keys?.join(',')===picks.join(','))return 'hit';
  }else if(hit&&(bloc||!hit.res.now||hit.exact?.n>=12)){
    if(resume&&!bloc)resume.candy=null;
    return 'hit';
  }
  // Only this queue can reuse an interrupted search. The picker never
  // sees it until the full replay and all its receipts have passed.
  fromPlan416(job,plans);
  const stage=key+JSON.stringify(job.team||[]);
  let res;
  if(!bloc)res=hit?.res||(resume?.candy?.key===stage?resume.candy.res:null);
  if(!res)res=(await G.PCPIdle416.execute(makeWorker,'evtworker.js',{
    ...job,base:url,graduate403:true,picks,deep:false
  },signal))?.res;
  if(!valid()||res?.kind!==job.kind)return false;
  if(!bloc&&resume)resume.candy={key:stage,res};
  if(!bloc&&valid.rest)await valid.rest();
  const extra={};
  if(picks.length){
    if(res.chosen?.keys?.join(',')===picks.join(',')&&!res.chosen.modeled&&Array.isArray(res.rows)&&
      G.PCPIdle416.blocPicks441(job,target,res.rows).length===picks.length){
      extra[combo]={key:comboKey,res,exact:null};
    }
    if(hit){
      if(!extra[combo])return 'hit';
      await store.set(extra);return true;
    }
    // A combined rehearsal must not change the ordinary card or its team.
    if(res.chosen)res={...res,chosen:null};
  }
  const exact=job.kind==='candy'&&res.now?await replay416(job,res,12,{store,makeWorker,signal,valid,rest:valid.rest,refine448:true,joint453:true}):null;
  if(!valid())return false;
  const proof=proof416(job,exact?.rows?.[0]||res.now,exact?.n||0,exact,res);
  if(!proof&&res.now)return false;
  if(!bloc&&proof){
    if(!await saveCandy725(job,slot,key,res,exact,proof,store,valid))return false;
  }else await store.set({[slot]:entry495(job,key,res,exact),...proof,...extra});
  if(!bloc&&resume)resume.candy=null;
  return true;
}
// PLAN679: Tail idle 32-run deep prewarm for Candy Factory (reuses 12-run replay404 prefix cache).
async function precomputeDeep679(job,{preparedSig,plans,store,makeWorker,url,signal,valid}){
  if(job?.kind!=='candy'||!job.left)return 'hit';
  const slot=slot416(job),key=(preparedSig??signature(job))+'|',proofKey='pcpChecked403_candy';
  const data=await store.get([slot,proofKey]),saved=data?.[slot];
  if(!valid())return false;
  const hit=savedCard495(job,saved,key)?saved:null;
  if(hit?.exact?.n>=32){
    const patch=restoreProof725(job,hit,data?.[proofKey]);
    if(patch===false)return false;
    if(patch)await store.set(patch);
    return 'hit';
  }
  fromPlan416(job,plans);
  let res=hit?.res||null;
  if(!res)res=(await G.PCPIdle416.execute(makeWorker,'evtworker.js',{
    ...job,base:url,graduate403:true,picks:[],deep:false
  },signal))?.res;
  if(!valid()||res?.kind!=='candy')return false;
  if(!res.now)return 'hit';
  if(valid.rest)await valid.rest();
  const exact=await replay416(job,res,32,{store,makeWorker,signal,valid,rest:valid.rest,refine448:true,joint453:true});
  if(!valid()||!exact)return false;
  const proof=proof416(job,exact.rows?.[0]||res.now,exact.n||32,exact,res);
  return proof?saveCandy725(job,slot,key,res,exact,proof,store,valid):false;
}
function controller(makeWorker,url,name,portrait){
  const store=(globalThis.browser||globalThis.chrome)?.storage?.local;
  const cache=new Map(),picks=new Set(),roads=new Map(),targets=new Map();
  let depth=12,context,serial=0,worker,timer,el,summary,activeKey='',latest,exact,storedKey='',storedSlot,hadCache=false;
  let roadControl,pending448,reserve450,changedKey450,plans654,proof654;
  function selected654(job,accurate){
    const row=accurate?.rows?.[0];
    if(job.kind!=='candy'||!row?.floors||reserve450||pending448)return null;
    const pick=PCF.daily654(job.snap,job.arg,plans654,proof654);
    if(!pick||pick.trials314<accurate.n)return null;
    if(pick.trials314===accurate.n&&(PCF.same654(pick.team,row.team)||
       PCF.first681({team:row.team,avg:row.score,payout:PCF.rewardScore(row.floors)},
         {team:pick.team,avg:pick.floor,payout:PCF.rewardScore(pick.floors)},pick.graduation654||row.graduation654,job.snap)))return null;
    return pick;
  }
  // A small level change on a low-rank reserve can wait until another
  // calculation. Never relax the event, storage or auto-selection signature.
  function reserveOnly450(job){
    const old=context.snap.mons,next=job.snap.mons;
    if(!old||!next||next.length<old.length)return false;
    const used=new Set([...(context.snap.eventTeams?.[job.kind]||[]),...(context.team||[]),
      ...(exact?.rows?.[0]?.team||latest?.now?.team||[]).map(m=>m.u)].map(String));
    // Isolate only newly appended low-level duplicates and non-active bench level-ups
    // (including rank 0..5 Giant Chasm passengers below Lv.100). A new dex entry,
    // Lv.100 graduation, rank change, held member or roster order still invalidates.
    if(next.length>old.length){
      const known=new Set(old.filter(m=>!m.s&&!m.link89).map(m=>m.i));
      const seen=new Set(old.map(m=>String(m.u)));
      for(let i=old.length;i<next.length;i++){
        const m=next[i],uid=String(m.u);
        if(m.u==null||seen.has(uid)||!known.has(m.i)||m.link89||m.s||m.protected||m.td||
           m.w&&m.w!=='box'||m.r!==0||!(m.l>=1&&m.l<=20)||m.taste||m.b?.length||used.has(uid))return false;
        seen.add(uid);
      }
    }
    let changes=next.length-old.length;
    const normalized=next.slice(0,old.length).map((m,i)=>{
      const prior=old[i];
      if(m.l===prior.l||m.u!==prior.u||used.has(String(m.u))||m.r!==prior.r||
         !Number.isFinite(m.l)||!Number.isFinite(prior.l)||m.l<=prior.l||m.l>=100||m.l-prior.l>5)return m;
      changes++;return {...m,l:prior.l};
    });
    return changes>0&&signature({...job,snap:{...job.snap,mons:normalized}})===activeKey;
  }
  function guard450(e){
    if(!pending448)return;
    const target=e.target.closest?.('button,input,select');
    if(!target||target.closest('[data-refresh448],[data-more419]'))return;
    e.stopImmediatePropagation();e.preventDefault();
  }
  function listen450(node,active){
    for(const type of ['click','input','change'])node?.[active?'addEventListener':'removeEventListener'](type,guard450,true);
  }
  function thaw450(node){
    const interrupted=pending448&&exact&&depth>exact.n&&!worker;
    listen450(node,false);changedKey450=reserve450=pending448=null;
    node.querySelector('[data-refresh448]')?.remove();
    node.querySelector('[data-reserve493]')?.remove();
    for(const child of node.querySelectorAll('[data-frozen448]')){child.disabled=false;child.removeAttribute('data-frozen448')}
    if(interrupted){
      depth=exact.n;
      const status=node.querySelector('[data-status403]');
      if(status)showExact(status,exact);
    }
  }
  let resume466,deadline476,start476,deepStart476;
  const clock476=()=>G.performance?.now?.()??Date.now();
  function begin476(retry){
    start476=clock476();deepStart476=null;
    const d=el.dataset;
    delete d.firstMs476;delete d.fullMs476;delete d.late476;delete d.stall476;delete d.deepMs476;
    d.reruns476=retry?String((+d.reruns476||0)+1):'0';d.cache476='0';
  }
  function watch476(id,host){
    clearTimeout(deadline476);
    if(el.dataset.firstMs476!=null)return;
    const warnLate=()=>{
      if(!current(id)||el.dataset.firstMs476!=null)return;
      el.dataset.late476='1';
      add(host,'已等 20 秒，首个结果仍未就绪。可继续等待或停止。',warn).dataset.lateNote476='';
      if(summary)summary.textContent='今日培养 · 等待已达 20 秒，展开可停止';
    };
    const left=20000-(clock476()-start476);
    if(left>0)deadline476=setTimeout(warnLate,left);
    else warnLate();
  }
  function result476(full){
    clearTimeout(deadline476);
    const d=el.dataset,ms=clock476()-start476;
    if(d.firstMs476==null){
      d.firstMs476=String(ms);
      if(ms>=20000)d.late476='1';
    }
    if(full&&deepStart476!=null)d.deepMs476=String(clock476()-deepStart476);
    else if(full)d.fullMs476=String(ms);
  }
  // The native raid root replaces its children before the open training
  // card is put back. Hold replies briefly without writing while detached.
  let detach493;
  function reattach493(){
    if(!detach493)return;
    const {timer,resolve}=detach493;
    detach493=null;clearTimeout(timer);resolve();
  }
  function attached493(id){
    if(id!==serial||!summary||!el||el.isConnected||document.hidden||context?.day!==PCP.ugDate())return;
    if(!detach493){
      let resolve;
      const wait=new Promise(r=>{resolve=r});
      detach493={resolve,wait,timer:setTimeout(()=>{
        if(current(id))reattach493();
        else if(id===serial)stop();
      },500)};
    }
    return detach493.wait;
  }
  function cancel(){serial++;reattach493();clearTimeout(deadline476);roadControl?.abort();clearTimeout(timer);resume466?.();resume466=null;worker?.terminate();worker=null;if(el)delete el.dataset.comparing405}
  function stop(){cancel();listen450(el,false);changedKey450=reserve450=pending448=null;depth=12;picks.clear();activeKey='';el=latest=exact=context=summary=null}
  const current=id=>serial===id&&el?.isConnected&&context&&context.day===PCP.ugDate()&&!document.hidden;
  function save(o){try{store?.set(o)?.catch?.(()=>{})}catch(err){swallow403('grad.cache.save',err)}}
  function remember(keys,team){
    if(!context||!PCP.ugOwner(context.snap))return;
    const key=scopeKey(context);
    const picked=keys.map(k=>latest.rows.find(x=>x.key===k)).filter(Boolean)
      .map(x=>({key:x.key,u:x.now?String(x.now.u):null,plus:x.plus,minus:x.minus}));
    const target=picked.length?{key,picked,last:context.snap.candy?.last?.at||0,
      ...(context.kind==='bloc'?{bloc477:blocTarget477(context)}:{}),
      team:team?.map(({i,s,u})=>({i,s,u}))}:null;
    if(targets.size>=6)targets.delete(targets.keys().next().value);
    targets.set(key,target);save({[targetSlot(context)]:target});
  }
  function writeProof(r,n,known){
    if(reserve450||pending448)return;
    const patch=proof416(context,r,n);
    if(!patch)return;
    const job=context,id=serial,key='pcpChecked403_'+job.kind;
    if(job.kind!=='candy'||!store?.get){save(patch);return}
    // A quick comparison must not replace a longer verified run. Check the
    // shared proof too, since another tab can replace it between two opens.
    const publish=previous=>{
      if(!current(id)||pending448||reserve450)return;
      const keep=PCF.keepProof654(job.snap,job.arg,previous,patch[key]);
      proof654=keep?previous:patch[key];
      if(!keep)save(patch);
      if(keep&&exact?.rows?.[0]===r&&selected654(job,exact))paint();
    };
    if(known)publish(known[key]);
    else try{Promise.resolve(store.get(key)).then(data=>publish(data?.[key])).catch(()=>{})}catch(err){swallow403('grad.proof.read',err)}
  }
  function showExact(status,data){
    status.replaceChildren();
    if(data.n<32)button(status,'加算到 32 趟',()=>inspect(status,32));
  }
  function auto405(){
    if(context.kind==='candy'&&latest?.now&&(!exact||exact.n<depth)&&!worker&&el?.isConnected){
      inspect(el.querySelector('[data-status403]'),depth);
    }
  }
  function scope(value){
    if(!context||!!context.includeFuture===value)return;
    picks.clear();depth=12;
    adopt493();
    context={...context,includeFuture:value};activeKey=signature(context);el.scrollTop=0;
    run();
  }
  function adopt493(){
    if(reserve450){
      const {job,head}=reserve450;
      thaw450(el);context=job;summary=head;activeKey=signature(job);
      return;
    }
    if(pending448){
      const job=pending448;
      thaw450(el);context=job;activeKey=signature(job);
    }
  }
  function reserveHint493(){
    if(!reserve450||!el||el.querySelector('[data-reserve493]'))return;
    const note=add(el,'后备有变化，合练仍按本次阵容计算。',soft);
    note.dataset.reserve493='';
    button(note,'更新阵容',()=>{if(reserve450)run([...picks],false)});
    const scroll=el.scrollTop;el.prepend(note);
    if(scroll)el.scrollTop=scroll+note.offsetHeight;
  }
  function freeze448(){
    if(!pending448||el.querySelector('[data-refresh448]'))return;
    cancel();listen450(el,true);
    for(const child of el.querySelectorAll('button:enabled,input:enabled,select:enabled')){
      child.disabled=true;child.dataset.frozen448='';
    }
    const note=add(el,'阵容有变化 · 以下是上次结果 ',warn);note.dataset.refresh448='';
    note.style.cssText+=';position:sticky;top:0;z-index:4;background:#192d45;padding:6px';
    const scroll=el.scrollTop;el.prepend(note);if(scroll)el.scrollTop=scroll+note.offsetHeight;
    button(note,'按新阵容重算',()=>{
      if(!pending448||!note.isConnected)return;
      picks.clear();depth=12;run();
    });
  }
  function recalc557(){
    if(!context||!el?.isConnected)return;
    adopt493();
    for(const k of [...cache.keys()])if(k.startsWith(activeKey+'|'))cache.delete(k);
    G.PCF?.replayHub654?.clear?.();
    roads.clear();depth=12;
    const keys=[...picks],rm=[slot416(context),slot416(context,keys),'pcpChecked403_'+context.kind];
    try{store?.remove?.([...new Set(rm)])?.catch?.(()=>{})}catch(err){swallow403('grad.cache.remove',err)}
    run(keys,true,false);
  }
  function paint(accurate=exact,pending=false){
    if(!latest||!el?.isConnected)return;
    const key=scopeKey(context);
    let target=targets.get(key);
    if(target&&!pending&&(latest.kind==='bloc'||accurate)){
      picks.clear();
      for(const x of target.picked){
        if(latest.rows.some(r=>r.key===x.key&&(!x.u||String(r.now?.u)===x.u)))picks.add(x.key);
      }
      const match=latest.chosen,selected=[...picks].join();
      if(match&&!match.modeled&&match.keys.join()===selected&&picks.size===target.picked.length){
        const win=accurate?accurate.rows.find(r=>r.keys?.join()===selected):match.after;
        if((context.kind!=='bloc'||target.bloc477?.attempt===context.used+1)&&
           win?.team&&target.picked.every(x=>win.team.some(m=>String(m.u)===x.u))&&
           JSON.stringify(target.team?.map(m=>m.u))!==JSON.stringify(win.team.map(m=>m.u))){
          remember([...picks],win.team);target=targets.get(key);
        }
      }
    }
    function* combos(){
      for(const [key,entry] of cache)if(key.startsWith(activeKey+'|')&&entry.res?.kind===context.kind)yield entry;
    }
    const winner654=pending?null:selected654(context,accurate);
    screen(el,latest,context,{winner654,snap:()=>context?.snap,changed:()=>!!pending448,name,portrait,picks,run,recalc557,stop,scope,inspect,road,swap448,showExact,accurate,pending,target,remember,combos,cacheHit:hadCache,sourceStamp642:!pending&&!reserve450&&!pending448?activeKey:null});
    reserveHint493();
    if(!latest.now)clearTimeout(deadline476);
    else if(latest.kind==='bloc'||accurate?.rows?.[0])result476(!pending);
    else watch476(serial,el.querySelector('[data-status403]'));
    if(summary)summary.textContent=!latest.now?'查看今日培养':latest.kind==='candy'&&!accurate?'今日培养 · 正在配队…':
      '今日培养 · 建议队伍 '+fmt(winner654?.floor??accurate?.rows?.[0]?.score??latest.now.score)+(latest.kind==='bloc'?' 档':' 层');
    // A main lineup update may have arrived before the first result. Expose
    // the refresh action now, even if no more save events follow.
    if(!pending&&pending448&&el.dataset.stage440==='done')freeze448();
  }
  async function swap448(candidate,base,proposal,n,out){
    if(worker||roadControl&&!roadControl.signal.aborted&&el.querySelector('[data-road441][open]'))throw Error('等当前计算结束再试。');
    if(pending448)throw Error('阵容已改变，请按新阵容重算。');
    const job=context,id=serial;
    const control=new AbortController(),valid=()=>current(id)&&out.isConnected&&out.closest('details')?.open;
    const alternatives=PCF.swaps450(base.team,candidate);
    const original={team:base.team},whole={team:proposal.team};
    const trials=new Map();
    // This batch shares one save, event, day and sample sequence.
    const unique=row=>{
      const k=JSON.stringify(row.team);
      if(!trials.has(k))trials.set(k,row);
      return trials.get(k);
    };
    alternatives.forEach(unique);
    const before=unique(original),after=unique(whole);
    const task=worker={terminate:()=>control.abort()};
    const details=out.closest('details'),close=()=>{if(!details.open)control.abort()};
    details.addEventListener('toggle',close);
    const timer=setTimeout(()=>control.abort(),45000);
    try{
      await replay416(job,null,n,{store,makeWorker,signal:control.signal,valid,trialTeams:[...trials.values()]});
      if(!valid())throw Error('配队已改变');
      return {original:before,whole:after,count:n,rows:alternatives.sort((a,b)=>PCF.compareSettled450(b,a))};
    }finally{
      clearTimeout(timer);details.removeEventListener('toggle',close);
      if(worker===task)worker=null;
    }
  }
  async function road(control,now,rows,n,progress){
    // Bench-only updates are staged separately. The displayed rows, costs,
    // participants and all replays must belong to the same comparison.
    if(pending448)throw Error('阵容已改变，请按新阵容重算。');
    if(worker)throw Error('等当前计算结束后再试。');
    const job=context,id=serial,{signal}=control;
    const key=storedKey+'|'+n+'|'+JSON.stringify(now.team.map(m=>m.u));
    if(roads.has(key))return roads.get(key);
    roadControl?.abort();roadControl=control;
    const valid=()=>!signal.aborted&&current(id);
    const workers=workers644(makeWorker);
    let timer,rejectIdle,lastProgress;
    const budget=new Promise((_,reject)=>{rejectIdle=reject});
    const report=(round,i,count,advanced)=>{
      if(!valid())return;
      const step=round+'|'+i+'|'+count;
      if(step===lastProgress&&!advanced)return;
      if(step!==lastProgress)progress(round,i,count);
      lastProgress=step;
      clearTimeout(timer);
      timer=setTimeout(()=>{rejectIdle(Error('连续 19.5 秒没有进展，重试会沿用核实过的结果。'));control.abort()},19500);
    };
    async function search(q){
      const w=await workers.search();
      let stop;
      try{
        if(!valid())throw Error('已停止');
        return await new Promise((resolve,reject)=>{
          stop=()=>reject(Error('已停止'));
          signal.addEventListener('abort',stop,{once:true});
          w.onerror=w.onmessageerror=()=>reject(Error('没能核实这组队伍。'));
          w.onmessage=({data})=>{
            if(data.t==='done')resolve(data.res);
            else if(data.t==='fail')w.onerror();
          };
          w.postMessage({...job,t:'run',base:url,graduate403:true,road441:q});
        });
      }finally{
        if(stop)signal.removeEventListener('abort',stop);
        w.onmessage=w.onerror=w.onmessageerror=null;
      }
    }
    const verify=(trialTeams,level,note)=>batch453(job,null,level,{store,signal,progress:note,valid,trialTeams},workers.lane);
    try{
      const result=await Promise.race([budget,road441(job,now,rows,n,{search,verify,progress:report,valid})]);
      if(!valid())throw Error('已停止');
      if(roads.size>=4)roads.delete(roads.keys().next().value);
      roads.set(key,result);return result;
    }catch(e){
      control.abort();throw e;
    }finally{clearTimeout(timer);workers.close();if(roadControl===control)roadControl=null}
  }
  function memo(){
    if(!latest)return;
    const entry=entry495(context,storedKey,latest,exact);
    if(cache.size>=6)cache.delete(cache.keys().next().value);
    cache.set(storedKey,entry);
    if(!reserve450&&!pending448&&PCP.ugOwner(context.snap))save({[storedSlot]:entry});
  }
  async function fail(id,text){
    if(!current(id))await attached493(id);
    if(!current(id))return;
    cancel();el.dataset.graduate403='error';el.replaceChildren();
    add(el,text,warn);button(el,'重试',()=>run([...picks],true));
    if(summary)summary.textContent='培养计算未完成 · 展开重试';
  }
  async function run(keys=[],force=false,automatic=false){
    adopt493();
    cancel();const id=serial,job=context;
    if(!current(id))return;
    begin476(force&&storedKey===activeKey+'|'+keys.join(','));
    const slot=storedSlot=slot416(job,keys);
    const previous=!force&&keys.length&&job.kind==='candy'&&latest?.search440&&
      storedKey.startsWith(activeKey+'|')&&JSON.stringify((job.team||[]).map(String))===JSON.stringify(latest.search440.prior)?latest:null;
    storedKey=activeKey+'|'+keys.join(',');
    latest=exact=null;hadCache=false;
    const memHit578=!force?cache.get(storedKey):null;
    if(memHit578&&savedCard495(job,memHit578,storedKey)){
      latest=memHit578.res;exact=memHit578.exact;depth=Math.max(depth,exact?.n||0);hadCache=true;el.dataset.cache476='1';paint();
      if(job.kind==='bloc')writeProof(latest.now);
      else if(exact?.n>=12)writeProof(exact.rows[0],exact.n);
      if(automatic&&job.kind==='candy'&&latest.now&&(!exact||exact.n<depth))
        timer=setTimeout(async()=>{if(!current(id))await attached493(id);if(current(id))auto405()},150);
      else auto405();
      return;
    }
    el.dataset.graduate403='loading';el.dataset.stage440='search';el.dataset.samples405='0';el.replaceChildren();
    add(el,keys.length?'正在试这几只一起上场…':'正在配队…',soft);
    button(el,'停止计算',()=>fail(id,'已停止'));
    watch476(id,el);
    if(!force){
      let hit=cache.get(storedKey),known;
      if(!hit&&store&&PCP.ugOwner(job.snap))try{
        const k=scopeKey(job),name=targetSlot(job),load=!targets.has(k);
        const fields=load?[slot,name]:[slot];
        if(job.kind==='candy')fields.push('pcpChecked403_candy');
        const data=known=await store.get(fields);
        if(!current(id))await attached493(id);
        if(load&&current(id)&&data?.[name]?.key===k&&Array.isArray(data[name].picked))targets.set(k,data[name]);
        hit=data?.[slot];
        if(!keys.length&&!savedCard495(job,hit,storedKey)&&current(id)){
          hit=await adoptNight689(job,store,()=>current(id),known);
          if(hit)known=null;
        }
      }catch(err){swallow403('grad.cache.load',err)}
      if(!current(id))await attached493(id);
      if(!current(id))return;
      if(savedCard495(job,hit,storedKey)){
        latest=hit.res;exact=hit.exact;depth=Math.max(depth,exact?.n||0);hadCache=true;el.dataset.cache476='1';paint();
        if(job.kind==='bloc')writeProof(latest.now);
        else if(exact?.n>=12)writeProof(exact.rows[0],exact.n,known);
        if(automatic&&job.kind==='candy'&&latest.now&&(!exact||exact.n<depth))
          timer=setTimeout(async()=>{if(!current(id))await attached493(id);if(current(id))auto405()},150);
        else auto405();
        return;
      }
    }
    // Let a transient mount disappear before allocating a search worker.
    if(automatic){
      await new Promise(resolve=>{resume466=resolve;timer=setTimeout(()=>{resume466=null;resolve()},150)});
      if(!current(id))await attached493(id);
      if(!current(id))return;
    }
    timer=setTimeout(()=>fail(id,'本次计算超时，请重试。'),45000);
    try{
      const w=await makeWorker('evtworker.js');
      if(!current(id))await attached493(id);
      if(!current(id)){w.terminate();return}
      worker=w;
      w.onerror=w.onmessageerror=()=>fail(id,'计算中断，请重试。');
      w.onmessage=async({data})=>{
        if(!current(id))await attached493(id);
        if(!current(id))return;
        if(data.t==='fail')return fail(id,'未能核对活动和阵容，请重试。');
        if(data.t!=='done')return;
        clearTimeout(timer);w.terminate();worker=null;
        latest=data.res.choice440?{...previous,chosen:data.res.chosen}:data.res;
        memo();paint();auto405();
        if(job.kind==='bloc')writeProof(latest.now);
      };
      w.postMessage({...job,base:url,graduate403:true,picks:keys,deep:force,search440:previous?.search440});
    }catch{fail(id,'当前无法启动培养模拟。')}
  }
  async function inspect(status,n=12){
    const job=context,r=latest;
    if(!status||!r||r.kind!=='candy'||!r.now||worker)return;
    if(exact?.n>=n){showExact(status,exact);return}
    depth=Math.max(n,depth);cancel();const id=serial;
    if(exact&&deepStart476==null)deepStart476=clock476();
    status.replaceChildren();const stat=add(status,'正在准备模拟…');
    if(summary&&!exact)summary.textContent='今日培养 · 正在配队…';
    watch476(id,status);
    el.dataset.comparing405=String(n);
    el.querySelector('[data-start405]')?.remove();
    const abort=text=>{
      if(!current(id))return;
      cancel();status.textContent=text;
      if(summary)summary.textContent='今日培养 · 模拟已暂停，展开可继续';
      button(status,'继续模拟',()=>{
        if(serial!==id+1||latest!==r)return;
        el.dataset.reruns476=String(+el.dataset.reruns476+1);
        inspect(status,n);
      });
    };
    button(status,'停止模拟',()=>abort('已停止，保留已结算的进度。'));
    const control=new AbortController();
    worker={terminate:()=>control.abort()};
    let last=-1,stage='';
    const onCurrent=exact||el.dataset.stage440==='training'?null:data=>{
      if(!current(id))return;
      status.querySelector?.('[data-late-note476]')?.remove();
      paint(data,true);
      // Keep the same stop/resume buttons and abort controller across stages.
      el.querySelector('[data-status403]').replaceWith(status);
    };
    const stalled=async()=>{
      if(!current(id))await attached493(id);
      if(!current(id))return;
      el.dataset.stall476='1';
      abort('连续 19.5 秒无进展，已暂停。可接着算。');
    };
    const progress=(count,total,advanced=false,phase='')=>{
      if(!current(id))return;
      const label=phase||(el.dataset.stage440==='training'?'正在算培养':exact?'正在加算':'正在算队伍');
      if(count===last&&label===stage&&!advanced)return;
      if(count!==last||label!==stage){
        last=count;stage=label;
        stat.textContent=label+' · '+count+'/'+total;
      }
      clearTimeout(timer);timer=setTimeout(stalled,19500);
    };
    timer=setTimeout(stalled,19500);
    try{
      const result=await replay416(job,r,n,{store,makeWorker,signal:control.signal,valid:()=>current(id),attached:()=>attached493(id),progress,onCurrent,refine448:true,joint453:true});
      if(!current(id))await attached493(id);
      if(!current(id))return;
      clearTimeout(timer);worker=null;
      delete el.dataset.comparing405;exact=result;
      writeProof(exact.rows[0],n);
      memo();paint();
    }catch(err){
      if(!current(id))await attached493(id);
      abort(err.message||'无法载入完整战斗。');
    }
  }
  // A completed day has no prospective lineup. Read only the last selected
  // target, scoped to this trainer/event. Never start a worker or save a team.
  async function receipt478(node,job,head){
    const k=scopeKey(job),slot=targetSlot(job),last=job.snap[job.kind]?.last;
    const key='receipt|'+k+'|'+JSON.stringify([job.used,last?.day,last?.at,last?.team,last?.boss,last?.taste,last?.type]);
    if(el===node&&activeKey===key&&context?.snap===job.snap)return;
    if(el===node&&activeKey===key&&context?.snap.mons===job.snap.mons){context=job;return}
    stop();context=job;summary=head;el=node;activeKey=key;
    const id=serial;
    node.replaceChildren();node.dataset.stage440='receipt';
    if(head)head.textContent='今日次数已用完 · 查看上阵对照';
    add(node,'今天次数已用完，今日额外收益为 0。',soft);
    let t=targets.get(k);
    if(!targets.has(k)&&store)try{
      const data=await store.get(slot);
      if(!current(id))return;
      t=data?.[slot];
      if(t?.key===k&&Array.isArray(t.picked)){
        if(targets.size>=6)targets.delete(targets.keys().next().value);
        targets.set(k,t);
      }
    }catch{
      if(current(id))add(node,'暂时无法读取上次勾选。',warn);
      return;
    }
    if(!current(id))return;
    if(t?.key!==k||!Array.isArray(t.picked)||!t.picked.length||
       !t.picked.every(x=>typeof x?.key==='string'))return add(node,'本场没有可核对的培养目标。',soft);
    const nm=m=>(m.s?'✨':'普通 ')+name(m.i);
    add(node,'上次勾选 · '+t.picked.map(x=>nm(labelKey(x.key))).join('、'),strong);
    if(!Array.isArray(t.team)||!t.team.every(m=>m?.u!=null&&m.i))return add(node,'未保存预期队伍，无法核对顺序。',warn);
    for(const line of audit441(job,t,nm))add(node,line,space+soft);
  }
  function mount(node,job,head,plans,automatic=true){
    if(job.receiptOnly)return receipt478(node,job,head);
    if(el===node&&context?.kind===job.kind&&context.day===job.day&&context.arg===job.arg&&
       PCP.ugOwner(context.snap)===PCP.ugOwner(job.snap))job.includeFuture=!!context.includeFuture;
    const key=signature(job);
    // A picker result is optional input for the next comparison. Its arrival must
    // never remount a live comparison or reset the active progress indicator.
    fromPlan416(job,plans);
    const changed654=job.kind==='candy'&&plans654!==plans;
    plans654=plans;
    if(el===node&&node.isConnected)reattach493();
    if(el===node&&activeKey!==key&&job.kind==='candy'&&context?.kind==='candy'&&
       !worker&&!pending448&&!reserve450&&exact?.n>=12&&storedKey.startsWith(activeKey+'|')){
      const next=key+storedKey.slice(activeKey.length);
      if(savedCard495(job,entry495(context,storedKey,latest,exact),next)){
        activeKey=key;storedKey=next;
      }
    }
    if(activeKey===key&&el===node){
      if(pending448||reserve450)thaw450(node);
      context=job;summary=head;updateClock435(node,job.snap);
      if(changed654&&exact&&!worker&&!pending448&&!reserve450&&
         (node.querySelector('[data-winner654]')||selected654(job,exact)))paint();
      return;
    }
    // Keep a finished comparison readable until the reader requests a new one.
    // Applies to both candy and bloc so background Giant Chasm leveling never wipes the page.
    // Never transfer a saved result between trainers, attempts or event days.
    const sameAttempt572=job.kind==='candy'
      ?context?.snap?.candy?.last?.at===job.snap.candy?.last?.at&&!job.snap.candy?.run
      :job.kind==='bloc'&&context?.snap?.bloc?.last?.at===job.snap.bloc?.last?.at&&!job.snap.bloc?.run;
    // Reserve changes may keep a finished card readable. A different battle
    // ruleset or Arceus bonus cannot share even a frozen comparison.
    if(el===node&&(job.kind==='candy'||job.kind==='bloc')&&context?.kind===job.kind&&
       !!context.snap.client640===!!job.snap.client640&&
       (!job.snap.client640||(context.snap.god736?.colourKey??context.snap.god736?.bonus??0)===(job.snap.god736?.colourKey??job.snap.god736?.bonus??0))&&
       scopeKey(context)===scopeKey(job)&&context.left===job.left&&context.used===job.used&&
       sameAttempt572&&PCP.ugOwner(job.snap)&&!job.snap.lockOnly){
      if(changedKey450===key){
        if(reserve450)reserve450={job,head,plans};
        else pending448=job;
        updateClock435(node,job.snap);return;
      }
      if(reserveOnly450(job)){
        if(pending448)thaw450(node);
        changedKey450=key;reserve450={job,head,plans};reserveHint493();
        updateClock435(node,job.snap);return;
      }
      const finished572=(job.kind==='candy'?!!exact:!!latest?.now)&&node.dataset.stage440==='done';
      if(!finished572){
        // Do not abort an actively computing search worker on background save ticks;
        // defer the latest snapshot and let the current run finish cleanly.
        if(worker||node.dataset.graduate403==='loading'){
          changedKey450=key;pending448=job;updateClock435(node,job.snap);return;
        }
        stop();mount(node,job,head,plans,automatic);return;
      }
      node.querySelector('[data-reserve493]')?.remove();
      changedKey450=key;reserve450=null;
      pending448=job;freeze448();
      return;
    }
    stop();context=job;summary=head;el=node;activeKey=key;proof654=null;
    node.style.maxHeight=head?'65vh':'none';node.style.overflow=head?'auto':'visible';
    if(head)head.textContent='今日培养 · 正在比较奖励';
    run([],false,automatic);
  }
  return {mount,stop};
}
G.PCGraduateView={today453,tradeoff450,priority444,audit441,road441,choose441,lanes440,replay416,updateClock435,ranked419,gain419,deficit564,rewashNote564,controller,signature,precompute416,precomputeDeep679,best406,rounds406,blocHeadline406,changes406,conflict406,input406,stock406,
  nightItem689,nightCases689,warmNight689,adoptNight689};
})(globalThis);
