// One six-tier comparison for the native raid entry, planner and idle queue.
(function(G){
'use strict';
const slot='pcpRaid417',MODEL='mega6-417.1';
const pct=q=>q&&Number.isFinite(q.win)?(Math.round(q.win*1000)/10)+'%':'缺员';
function signature(s,id,day){
  if(!s?.mons?.length)return '';
  const zone=PCC.bossZone(+id),owner=PCP.ugOwner(s);
  if(!owner||s.lockOnly||!PCP.megaIds417.includes(+id))return '';
  return PCP.inputHash(JSON.stringify([MODEL,owner,day,+id,PCC.roster91(s),s.mons.map(m=>[m.w||'box',!!m.link89]),
    PCC.raidIds417(s,+id),s.elite?.[zone]?.t,s.elite?.[zone]?.mcCaught,s.elite?.[zone]?.cx?.caught,s.bossWeather?.[id],
    !!s.bossNight,s.story?.unlocked,s.story?.badges,s.travelTo,s.linkSide,s.under?.slots?.map(x=>x.mons),s.candy?.run?.mons]));
}
function validRows(rows,snap){
  const available=snap&&new Map(PCC.raidPool417(snap).map(m=>[String(m.u),m]));
  function member(m){
    if(!m?.i||m.u==null)return false;
    if(!available)return true;
    const live=available.get(String(m.u));
    return live&&m.i===live.i&&!!m.s===!!live.s&&m.l===live.l&&m.r===live.r;
  }
  const q=x=>x&&Number.isFinite(x.win)&&x.win>=0&&x.win<=1&&x.trial?.n===192;
  return Array.isArray(rows)&&rows.length===6&&rows.every((r,i)=>r?.stage===['精英 I','精英 II','精英 III','精英 IV','精英 V','异色捕获'][i]&&
    Array.isArray(r.roster)&&r.roster.length===6&&r.roster.every(member)&&PCC.teamLegal(r.roster,PCC.BOSSRULE.mega)&&
    (!r.current||q(r.current))&&q(r.base)&&Array.isArray(r.list)&&r.list.every(p=>q(p?.q)&&Array.isArray(p.edits)&&p.edits.length&&
      p.edits.every(e=>member(e?.from)&&e.m?.u===e.from.u&&e.m.i===e.from.i&&r.roster.some(m=>m.u===e.m.u))));
}
// A level-up invalidates the fights. Partial XP only changes the number
// of candies still needed. Reprice the chosen upgrades on a cache hit.
function price(rows,rules,snap){
  if(!rules||!rows.some(r=>r.list.length))return rows;
  const by=new Map(snap.mons.map(m=>[String(m.u),m]));
  return rows.map(r=>({...r,list:r.list.map(p=>{
    const edits=p.edits.map(e=>{
      const from=by.get(String(e.m.u));
      return {...e,from,...PCC.expense304(from,e.m.r,e.m.l,rules)};
    });
    return {...p,edits,big:edits.reduce((n,e)=>n+e.big,0)};
  })}));
}
async function load({snap,id,day,key},{store,makeWorker,url,signal,valid}){
  const check=()=>{if(signal.aborted||day!==PCP.ugDate()||!valid())throw Error('过期')};
  let old;
  if(key)try{old=(await store?.get(slot))?.[slot]}catch{}
  check();
  if(key&&old?.key===key&&validRows(old.rows,snap))return {rows:price(old.rows,old.rules,snap),rules:old.rules,hit:true};
  const data=await G.PCPIdle416.execute(makeWorker,'evtworker.js',{t:'run',kind:'prep304',bid:id,snap,base:url},signal);
  check();
  const rows=data?.rows;
  if(Array.isArray(rows)&&!rows.length)return {rows};
  if(!validRows(rows,snap))throw Error('缺少完整对战结果');
  if(key)try{await store?.set({[slot]:{key,rows,rules:data.rules}})}catch{}
  check();
  return {rows,rules:data.rules,hit:false};
}
function pick(r){
  return r.list.filter(p=>p.q.win>r.base.win).sort((a,b)=>b.q.win-a.q.win||a.gems-b.gems||a.big-b.big)[0];
}
function paint(host,rows,{name,id,snap,stage,asset,head,title,onSelect}){
  const zone=PCC.bossZone(+id),progress=snap.elite?.[zone],at=Math.min(5,Math.max(0,Number.isInteger(stage)?stage:progress?.t||0));
  const add=(where,tag,text,styles='')=>{
    const el=document.createElement(tag);if(text!=null)el.textContent=text;
    if(styles)el.style.cssText=styles;
    where.append(el);return el;
  };
  host.replaceChildren();
  if(!rows?.length){add(host,'div','空闲队员不足六只');return}
  const nm=m=>(m.s?'✨':'')+name(m.i);
  const pic=(where,m)=>{
    const img=add(where,'img');img.alt=nm(m);img.title=img.alt;img.loading='lazy';img.width=img.height=30;img.className='spr';
    img.src=asset(m);img.style.cssText='image-rendering:pixelated;object-fit:contain';
  };
  const info=add(host,'div',null,'display:flex;align-items:center;gap:6px;margin:6px 0 3px;color:#aac0db;font-size:12px;flex-wrap:wrap');
  add(info,'span','每档 192 场 · 箭头后为培养后胜率');
  if(progress?.cx?.caught)add(info,'span','异色已捕获');
  else if(!progress?.mcCaught)add(info,'span','先捕获普通形态');
  const tabs=[];
  function select(i){
    for(const [j,{card,toggle}] of tabs.entries()){
      if(card.open!==(j===i))card.open=j===i;
      toggle.setAttribute('aria-pressed',String(i===j));
      toggle.style.color=i===j?'#9fe6dc':'#e2edff';
    }
    const r=rows[i],best=pick(r);
    onSelect?.(i);
    if(head)head.textContent=title+' · '+(i+1)+' 档胜率 '+pct(r.base)+(best?' → '+pct(best.q):'');
  }
  for(const [i,r] of rows.entries()){
    const card=add(host,'details',null,'box-sizing:border-box;max-width:100%;padding:0;margin:0;border:0;border-top:1px solid #435674;background:none;box-shadow:none');
    const best=pick(r),gain=best?' → '+pct(best.q):'';
    const toggle=add(card,'summary',null,'display:flex;align-items:center;justify-content:space-between;gap:4px;cursor:pointer;min-height:36px;line-height:1.35;padding:3px 0;font-weight:600;overflow-wrap:anywhere');
    toggle.dataset.tier417=String(i+1);
    const reward=i===5?'异色捕获':i===2?'边框':'至尊宝石';
    add(toggle,'span',(i+1)+' 档 · '+reward);
    add(toggle,'span',pct(r.base)+gain,'font-variant-numeric:tabular-nums');
    tabs.push({card,toggle});
    const body=add(card,'div',null,'padding:1px 0 7px;display:grid;gap:4px;font-size:12px;line-height:1.45;overflow-wrap:anywhere');
    const squad=add(body,'div',null,'display:flex;flex-wrap:wrap;gap:2px');
    for(const mon of r.roster)pic(squad,mon);
    add(body,'span',r.roster.map(nm).join(' · '));
    add(body,'span',r.useAlt?(r.current?'现队 '+pct(r.current)+' → 换人 ':'推荐队胜率 ')+pct(r.base):'现队胜率 '+pct(r.base),'color:#a6e6e0');
    if(r.useAlt&&r.before?.length){
      const out=r.before.filter(m=>!r.roster.some(n=>n.u===m.u)),into=r.roster.filter(m=>!r.before.some(n=>n.u===m.u));
      if(out.length)add(body,'span','换下 '+out.map(nm).join('、')+'，换上 '+into.map(nm).join('、'));
      else add(body,'span','按上图顺序出战');
    }
    if(i===5)add(body,'span','赢一场后，捕获概率为 1%');
    else if(progress?.t>i)add(body,'span','已通过这一档');
    let extra;
    for(const p of [...r.list].sort((a,b)=>Number(b===best)-Number(a===best))){
      const better=p.q.win>r.base.win;
      if(p!==best&&!extra){
        const more=add(body,'button','其他培养方案','justify-self:start;cursor:pointer;min-height:30px;border:1px solid #49617b;border-radius:7px;background:#223952;color:#d4eaff;padding:3px 8px;font:inherit');
        more.type='button';more.setAttribute('aria-expanded','false');
        extra=add(body,'div',null,'margin:3px 0');extra.hidden=true;
        more.onclick=()=>{extra.hidden=!extra.hidden;more.setAttribute('aria-expanded',String(!extra.hidden));more.textContent=extra.hidden?'其他培养方案':'收起其他方案'};
      }
      const plan=add(p===best?body:extra,'div',null,'border-left:2px solid '+(better?'#51dbc3':'#516079')+';padding-left:6px;color:'+(better?'#aaf2dc':'#a4b5cb'));
      add(plan,'b',p.label+'配 '+pct(p.q)+' · '+p.gems+' 宝石 · 约 '+p.big+' 颗特大糖'+(better?'':' · 无提升'));
      for(const {from,m} of p.edits)add(plan,'div',nm(m)+' '+from.r+' 阶 '+from.l+' 级 → '+m.r+' 阶 '+m.l+' 级');
    }
    if(r.base.win===1)add(body,'span','192 场全胜，先用这队');
    else if(r.list.length&&!best)add(body,'span','这几种培养方案都没提高胜率');
    toggle.onclick=e=>{e.preventDefault();select(i)};
  }
  select(at);
}
G.PCMega417={signature,load,paint,price,validRows};
})(globalThis);
