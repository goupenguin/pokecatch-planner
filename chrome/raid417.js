// One six-tier comparison for the native raid entry, planner and idle queue.
(function(G){
'use strict';
const slot='pcpRaid417',MODEL='mega6-440.1',SAMPLES=4000;
const pct=q=>q&&Number.isFinite(q.win)?(Math.round(q.win*10000)/100)+'%':'缺员';
function signature(s,id,day){
  if(!s?.mons?.length)return '';
  const zone=PCC.bossZone(+id),owner=PCP.ugOwner(s);
  if(!owner||s.lockOnly||!PCP.megaIds417.includes(+id))return '';
  return PCP.inputHash(JSON.stringify([MODEL,owner,day,+id,PCC.roster91(s),s.mons.map(m=>[m.w||'box',!!m.link89]),
    PCC.raidIds417(s,+id),s.elite?.[zone]?.r?.t??s.elite?.[zone]?.t,s.elite?.[zone]?.mcCaught,s.elite?.[zone]?.cx?.caught,s.bossWeather?.[id],
    !!s.bossNight,s.story?.unlocked,s.story?.badges,s.travelTo,s.linkSide,s.under?.slots?.map(x=>x.mons),s.candy?.run?.mons]));
}
// Daily draws depend on shiny ownership, not XP, coins or a snapshot timestamp.
let lastDraw;
function daily(s,program,tables,day=PCP.ugDate()){
  if(!s||program?.day!==day||!tables?.species?.sp||!tables.evo)return null;
  const key=JSON.stringify([day,PCP.ugOwner(s),program.bosses,program.seed,s.raidDaily,s.story?.badges,s.story?.unlocked,
    s.dexShiny,(s.mons||[]).filter(m=>m.s||m.shiny).map(m=>m.i)]);
  if(lastDraw?.key!==key||lastDraw.tables!==tables){
    lastDraw={key,tables,report:PCP.raids8({...s,program8:program},tables,day)};
  }
  return lastDraw.report;
}
function validRows(rows,snap){
  const available=snap&&new Map(PCC.raidPool417(snap).map(m=>[String(m.u),m]));
  function member(m){
    if(!m?.i||m.u==null)return false;
    if(!available)return true;
    const live=available.get(String(m.u));
    return live&&m.i===live.i&&!!m.s===!!live.s&&m.l===live.l&&m.r===live.r;
  }
  const q=x=>x&&Number.isFinite(x.win)&&x.win>=0&&x.win<=1&&x.trial?.n===SAMPLES&&x.samples===SAMPLES&&
    Number.isInteger(x.trial.wins)&&x.trial.wins/SAMPLES===x.win&&Array.isArray(x.streams)&&x.streams.length===2&&
    x.streams.every(w=>Number.isFinite(w)&&w>=0&&w<=1)&&Math.abs(x.streams[0]+x.streams[1]-2*x.win)<1e-8;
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
      return from.x===e.from.x?e:{...e,from,...PCC.expense304(from,e.m.r,e.m.l,rules)};
    });
    return {...p,edits,big:edits.reduce((n,e)=>n+e.big,0)};
  })}));
}
async function load({snap,id,day,key},{store,makeWorker,url,signal,valid}){
  const check=()=>{if(signal.aborted||day!==PCP.ugDate()||!valid())throw Error('过期')};
  let old;
  if(key)try{old=(await store?.get(slot))?.[slot]}catch{}
  check();
  // Keep one validated entry per selectable boss. An A → B → A switch
  // must not evict A or overwrite its price with B's squad.
  const previous=old?.owner===PCP.ugOwner(snap)&&old.day===day&&old.model===MODEL?old.byBoss:{};
  const hit=old?.key===key?old:previous?.[id];
  if(key&&hit?.key===key&&validRows(hit.rows,snap))return {rows:price(hit.rows,hit.rules,snap),rules:hit.rules,hit:true};
  const data=await G.PCPIdle416.execute(makeWorker,'evtworker.js',{t:'run',kind:'prep304',bid:id,snap,base:url},signal);
  check();
  const rows=data?.rows;
  if(Array.isArray(rows)&&!rows.length)return {rows};
  if(!validRows(rows,snap))throw Error('缺少完整对战结果');
  if(key)try{
    const byBoss={...previous};
    if(old?.id&&old.id!==id&&old?.owner===PCP.ugOwner(snap)&&old.day===day&&old.model===MODEL&&PCP.megaIds417.includes(+old.id))
      byBoss[old.id]={key:old.key,rows:old.rows,rules:old.rules};
    delete byBoss[id];
    await store?.set({[slot]:{model:MODEL,owner:PCP.ugOwner(snap),day,id,key,rows,rules:data.rules,byBoss}});
  }catch{}
  check();
  return {rows,rules:data.rules,hit:false};
}
function rank(r){
  return [...r.list].sort((a,b)=>b.q.win-a.q.win||a.gems-b.gems||a.big-b.big||'低中高'.indexOf(a.label)-'低中高'.indexOf(b.label));
}
function paint(host,rows,{name,id,snap,stage,asset,head,title,onSelect,teamHTML}){
  const progress=snap.elite?.[PCC.bossZone(+id)];
  const at=Math.min(5,Math.max(0,Number.isInteger(stage)?stage:+(progress?.r?.t??progress?.t)||0));
  const add=(where,tag,text,styles='')=>{
    const el=document.createElement(tag);if(text!=null)el.textContent=text;
    if(styles)el.style.cssText=styles;
    where.append(el);return el;
  };
  const root=document.createDocumentFragment();
  if(!rows?.length){add(root,'div','空闲队员不足六只');host.replaceChildren(root);return}
  const nm=m=>(m.s?'✨':'')+name(m.i);
  const info=add(root,'div',null,'margin:6px 0;color:#b7cbe3;font-size:12px;line-height:1.5');
  add(info,'span','每队 4,000 场 · 箭头后是培养后的胜率');
  if(progress?.cx?.caught)add(info,'div','异色已捕获');
  else if(!progress?.mcCaught&&!(progress?.r?.t??progress?.t))add(info,'div','先捕获普通形态');
  // The six buttons never move. Only the one shared detail below them changes.
  const nav=add(root,'div',null,'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px');
  nav.setAttribute('role','group');nav.setAttribute('aria-label','选择团战档位');
  const body=add(root,'div',null,'padding:8px 0 3px;display:grid;gap:5px;font-size:12px;line-height:1.5;overflow-wrap:anywhere');
  body.dataset.raidTeam440='';
  const tabs=rows.map((r,i)=>{
    const plans=rank(r),best=plans.find(p=>p.q.win>r.base.win);
    const toggle=add(nav,'button',null,'display:grid;gap:2px;place-content:center;min-height:50px;min-width:0;padding:4px 1px;border-radius:8px;cursor:pointer;font:600 12px/1.4 system-ui;white-space:normal;text-align:center;overflow-wrap:anywhere');
    toggle.type='button';toggle.dataset.tier417=String(i+1);
    add(toggle,'span',(i+1)+' 档 · '+(i===5?'异色捕获':i===2?'边框':'宝石'));
    add(toggle,'span',pct(r.base)+(best?' → '+pct(best.q):''),'font-variant-numeric:tabular-nums;letter-spacing:-.25px');
    toggle.onclick=e=>{e.preventDefault();e.stopPropagation();select(i)};
    return {toggle,best,plans};
  });
  let active=-1;
  function select(i){
    if(active===i)return;
    active=i;
    for(const [j,{toggle}] of tabs.entries()){
      toggle.setAttribute('aria-pressed',String(i===j));
      toggle.style.color=i===j?'#abffea':'#e2edff';
      toggle.style.background=i===j?'#143e41':'#26354b';
      toggle.style.border='1px solid '+(i===j?'#61ddbe':'#445470');
    }
    const r=rows[i],{best,plans}=tabs[i];
    if(head)head.textContent=title+' · '+(i+1)+' 档胜率 '+pct(r.base)+(best?' → '+pct(best.q):'');
    const detail=document.createDocumentFragment();
    add(detail,'b',(i+1)+' 档 · '+(r.useAlt?'首选队':'保留现队')+' '+pct(r.base)+' · '+(r.base.trial.wins?r.base.trial.wins+' 胜':'4,000 场未胜'),'color:#a6e6e0');
    if(teamHTML)add(detail,'div').innerHTML=teamHTML(r.roster);
    else{
      const squad=add(detail,'div',null,'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px');
      for(const [j,m] of r.roster.entries()){
        const cell=add(squad,'div',null,'text-align:center;min-width:0');
        const img=add(cell,'img');img.alt=nm(m);img.title=img.alt;img.loading='lazy';img.width=img.height=32;img.className='spr';
        img.src=asset(m);img.style.cssText='display:block;margin:auto;image-rendering:pixelated;object-fit:contain';
        add(cell,'div',(j+1)+' '+nm(m));
        add(cell,'small',m.l+' 级 · '+m.r+' 阶','color:#b7cbe3');
      }
    }
    if(r.useAlt&&r.before?.length){
      const out=r.before.filter(m=>!r.roster.some(n=>n.u===m.u)),into=r.roster.filter(m=>!r.before.some(n=>n.u===m.u));
      if(r.current)add(detail,'span',r.current.win===r.base.win?'与现队胜率相同，按伤害和回合选队':'现队 '+pct(r.current)+' · '+r.current.trial.wins+' 胜');
      if(out.length)add(detail,'span','换下 '+out.map(nm).join('、')+'，换上 '+into.map(nm).join('、'));
      else add(detail,'span','按上图顺序出战');
    }
    if(i===5)add(detail,'span','每胜一场，异色捕获率 1%');
    else if((progress?.r?.t??progress?.t)>i)add(detail,'span','已通过这一档');
    let extra;
    for(const p of plans){
      const better=p.q.win>r.base.win;
      if(p!==best&&!extra){
        const more=add(detail,'button','其他培养方案','justify-self:start;cursor:pointer;min-height:32px;border:1px solid #49617b;border-radius:7px;background:#223952;color:#d4eaff;padding:3px 8px;font:inherit');
        more.type='button';more.setAttribute('aria-expanded','false');
        extra=add(detail,'div',null,'margin:3px 0');extra.hidden=true;
        more.onclick=()=>{extra.hidden=!extra.hidden;more.setAttribute('aria-expanded',String(!extra.hidden));more.textContent=extra.hidden?'其他培养方案':'收起其他方案'};
      }
      const plan=add(p===best?detail:extra,'div',null,'border-left:2px solid '+(better?'#51dbc3':'#516079')+';padding-left:6px;color:'+(better?'#aaf2dc':'#b6c6db'));
      add(plan,'b',p.label+'配 '+pct(p.q)+' · '+p.gems+' 宝石 · 约 '+p.big+' 颗特大糖'+(better?'':' · 无提升'));
      for(const {from,m} of p.edits)add(plan,'div',nm(m)+' '+from.r+' 阶 '+from.l+' 级 → '+m.r+' 阶 '+m.l+' 级');
    }
    if(r.base.win===1)add(detail,'span','4,000 场全胜，先用这队');
    else if(r.list.length&&!best)add(detail,'span','这几种培养方案都没提高胜率');
    const why=add(detail,'details');
    add(why,'summary','查看排名依据','cursor:pointer;padding:4px 0');
    add(why,'div','可用队伍按胜率、平均伤害、较少回合依次比较，完全相同保留现队。培养方案同胜率先省宝石，再省糖。');
    add(why,'div','两组各 2,000 场 · '+r.base.streams.map(win=>pct({win})).join(' / '));
    body.replaceChildren(detail);onSelect?.(i,r);
  }
  host.replaceChildren(root);select(at);
}
G.PCMega417={signature,load,paint,price,validRows,daily,rank};
})(globalThis);
