// Only the planner loads this view. The game save and the combat engines stay read-only here.
(function(G){
'use strict';
const P=G.PCP, roman=['','I','II','III','IV','V'], levels=[400,2000,4000];
const regions={kanto:[13,'Maître'],johto:[29,'Maître Johto'],hoenn:[47,'Maître Hoenn'],sinnoh:[64,'Maître Sinnoh'],unova:[82,'Maître Unys'],kalos:[100,'Maître Kalos']};
const roams=new Set([243,244,245,380,381,481,641,642]);
const dayOnly=new Set([483,643,648,716,49201]),nightOnly=new Set([484,644,64801,717,492]);
const deoxys=[386,38601,38602,38603],genesect=[649,64901,64902,64903,64904];
const itemRules={487:[['griseous-orb','白金宝珠']],720:[['prison-bottle','惩戒之壶']],
  649:[['burn-drive','火焰卡带'],['douse-drive','水流卡带'],['shock-drive','闪电卡带'],['chill-drive','冰冻卡带']]};
const kinds={boss:'精英首领',roam:'游走首领',mega:'超级团战',league:'地区联盟'};
const typeName=t=>P.TYPE_ZH?.[String(t).toLowerCase()]||t;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const allTiers=[1,2,3,4,5];
function weeklyForm(at){
  const date=new Date(at),monday=Math.floor(at/86400000)-(date.getUTCDay()+6)%7;
  return deoxys[Math.floor(monday/7)%4];
}
function windowReason(id,night,at){
  if(dayOnly.has(id)&&night)return '白天可打';
  if(nightOnly.has(id)&&!night)return '夜间可打';
  if(id===488||id===491){
    const phase=Date.parse(P.ugDate(at-8*3600000))/86400000%8,full=id===488;
    if(!night||!(full?[0,1]:[4,5]).includes(phase))return full?'满月夜可打':'新月夜可打';
  }
  return '';
}
function reward(id,t,mega,sp){
  const item=itemRules[id]?.[t-1];
  if(item)return {type:'item',title:item[1],item:item[0]};
  if(t===(mega?3:5))return {type:'frame',title:'头像框'};
  const types=sp[id]?.t||[],type=String((t===3||mega&&t===5)&&types[1]||types[0]||'').toLowerCase();
  return {type:'gem',gem:type+(mega?':4':':3'),title:typeName(type)+(mega?'至尊':'传说')+'宝石'};
}
function targets(s,D,C,at=Date.now()){
  const entries=[],sp=D.species.sp,regs=D.species.regions,story=s.story,receipts=s.elite876;
  const dex=new Set([...(s.dexCaught||[]),...(s.dexLost||[])]),shiny=new Set(s.dexShiny||[]),own=new Set();
  for(const m of s.mons||[])if(!m.borrowed&&!m.lent&&!String(m.u).startsWith('f:'))own.add(+m.i);
  const day=P.ugDate(at),event=P.megaEvent417(s.program8,day,s);
  const sync=!receipts||!s.client640||!story||!Array.isArray(story.badges)||s.lockOnly?'入口待核实':'';
  const under=sync||(!story.badges.includes('Forêt')?'需先解锁地下通道':'');
  const regionDone=k=>story?.unlocked>regions[k][0]||story?.badges?.includes(regions[k][1]);
  const owned=id=>dex.has(id)&&own.has(id);
  const missing=id=>dex.has(id)?'未持有该形态':'需先捕获普通形态';
  const gate=(id,mega)=>{
    if(sync)return sync;
    if(mega){
      if(!regionDone('kalos')&&!receipts.megaOpen)return '需核对卡洛斯联盟进度';
      if(!event||event.slot!==day||!event.ids?.includes(id))return '非当前团战';
      if(!event.ready.includes(id))return '需持有基础形态';
      if(!s.elite?.[id]?.mcCaught)return '需先完成普通捕获';
      return '';
    }
    if(under)return under;
    if(id===386){
      if(!deoxys.every(x=>dex.has(x)))return '需集齐四种形态';
      if(!receipts.items.includes('auroraticket'))return '需持有极光船票';
    }else if(!owned(id))return missing(id);
    return windowReason(id,s.bossNight,at);
  };
  for(const id of [...Object.keys(D.guides.legends).map(Number),...P.megaIds417]){
    if(C.bossZone(id)!==id||C.isDrive93(id))continue;
    const mega=P.megaIds417.includes(id),reg=C.bossRegion670(id),entry=s.elite?.[id],best=entry?.r?.t??entry?.t??0;
    const bid=id===386?weeklyForm(at):id,reason=gate(id,mega);
    const tiers=allTiers.map(t=>{
      const r=reward(id,t,mega,sp),got=receipts?.got?.[id]?.[t-1];
      const claimed=got===r.type[0]||r.type==='frame'&&!!got||r.item&&receipts?.items.includes(r.item);
      const state=!receipts?'待核实':claimed?'已领':best>=t?'待核实':'未领';
      return {...r,bid,t,state,key:bid+'/'+t};
    });
    const forms=id===386?deoxys:id===649?genesect:[id];
    const captures=forms.map(f=>{
      const drive=C.isDrive93(f),caught=id===386?!!receipts?.forms.includes(f):!!s.elite?.[f]?.cx?.caught;
      const won=id===386?receipts?.formWins?.includes(f):!mega&&entry?.cx?.won;
      const locked=drive?under||(!entry?.cx?.caught?'先捕获本体异色':!owned(f)?missing(f):''):
        reason||(f!==bid?'非本周形态':best<5&&!won?'需先通过精英 V':'');
      return {bid:f,t:6,key:f+'/6',title:sp[f]?.n||String(f),registered:shiny.has(f),caught,reason:locked,open:!locked&&!caught};
    });
    entries.push({id,bid,reg,region:regs[reg]?.zh,kind:mega?'mega':roams.has(id)?'roam':'boss',
      name:sp[bid]?.n||String(id),best,reason,open:!reason,tiers,shiny:captures});
  }
  for(const reg of Object.keys(regions)){
    const gyms=D.story.chapters.filter(c=>c.league&&c.reg===reg).flatMap(c=>c.gyms);
    const best=s.league89?.tiers?.[reg]||0,region=regs[reg].zh;
    const reason=under||(!regionDone(reg)?'需先通过'+region+'联盟':s.league89?.active?'联盟挑战中':'');
    const types=[...new Set(gyms.map(g=>g.type))],tiers=allTiers.map(t=>{
      const gem=receipts?.league?.[reg]?.[t-1];
      const state=!receipts?'待核实':best<t?'未领':gem===null?'待选':types.includes(gem)?'已领':'待核实';
      const title=(state==='已领'?typeName(gem):'自选')+'传说宝石'+(t===5?' ＋ 头像框':'');
      return {type:'choice',title,types,state,t,reg,key:reg+'/'+t};
    });
    entries.push({id:reg,reg,region,name:region+'联盟',kind:'league',best,reason,open:!reason,tiers,shiny:[]});
  }
  const priority=r=>r.tiers.some(x=>x.state==='待选')?0:r.shiny.some(c=>c.open&&!c.registered)?1:r.open&&r.best<5?2:r.best<5?3:4;
  return entries.sort((a,b)=>priority(a)-priority(b));
}
function finished(r){
  return r.best===5&&r.tiers.every(c=>c.state==='已领')&&r.shiny.every(c=>c.registered);
}
// Remaining tiers form a chain. A preview behind a failed, untested or locked
// stage must never make a reward available, even at the lowest threshold.
function progress(r,results,threshold){
  let next=r.best,block=null;
  const rewards=[];
  if(r.open)for(const cell of r.tiers.slice(r.best)){
    const result=results.get(cell.key);
    if(!result||!(result.win>0&&result.win>=threshold)){block=cell;break}
    next=cell.t;
    if(cell.state==='未领')rewards.push(cell);
  }
  return {next,block,rewards};
}

// The key deliberately excludes money, XP inside a level, encounter counters,
// receipts and current clears. Reapply those last two to the same simulations.
function trialKey(s,D,C,at=Date.now()){
  const teams=Object.entries(s.eventTeams||{}).filter(([k])=>/^(zone|league):/.test(k));
  return P.inputHash(JSON.stringify(['elite876.1',D.meta?.game?.bundle,C.bossModel677(s),P.ugOwner(s),P.ugDate(at),
    C.roster91(s),s.mons.map(m=>m.w||'box'),s.under?.slots?.map(slot=>slot.mons),s.zoneCopies507&&[s.story?.badges,s.story?.unlocked,s.story?.paid],s.league89?.link,s.towerInput?.to,s.linkSide,
    s.cur?.zone,s.cur?.foe,s.zoneRoad,s.zoneCopies507,s.team,teams,s.bossNight,s.bossWeather,s.autoSwitch]));
}
function reportValid(r,cell,gyms){
  if(!r||!levels.includes(r.n)||!Number.isFinite(r.win)||r.win<0||r.win>1||
     !Array.isArray(r.team)||r.team.length!==6||new Set(r.team.map(String)).size!==6)return false;
  if(cell.reg)return Array.isArray(r.rounds)&&r.rounds.length===gyms.length&&r.rounds.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&
    r.rounds.reduce((a,v)=>a*v,1)===r.win;
  return Number.isInteger(r.wins)&&r.wins/r.n===r.win&&Number.isFinite(r.turns)&&r.turns>=0&&Number.isFinite(r.dealt);
}
function batch(list,results,n,onlyOpen){
  const jobs=[];
  for(const r of list){
    if(r.open||!onlyOpen)jobs.push(...r.tiers.slice(r.best));
    for(const c of r.shiny)if(!c.registered&&!c.caught&&(!onlyOpen||c.open||r.open&&c.bid===r.bid))jobs.push(c);
  }
  return jobs.filter(c=>!(results.get(c.key)?.n>=n));
}
const statusNames={todo:'未完成',all:'全部进度',open:'当前可打',push:'可推进',gain:'可拿新奖励',pending:'待选宝石',
  stuck:'卡在下一阶',more:'还没测完',missing:'异色未登记',capture:'可打异色',good:'异色战达标',closed:'入口未开或待核实',done:'五阶已过'};
// A guest's combat identifier is an opaque local alias. Resolve it only from
// this exact zone preset and the still valid loan, never from the player's box.
function restore(s,C,cell,result){
  if(!result)return [];
  if(cell.reg){
    const link=s.league89?.link;
    const by=new Map(s.mons.filter(m=>m.w==='box'&&!m.borrowed&&!m.lent&&!m.godAway736&&
      (!link||(link===cell.reg)===!!m.link89)).map(m=>[String(m.u),m]));
    const team=result.team.map(id=>by.get(String(id))).filter(Boolean);
    return team.length===6&&C.teamLegal(team,C.BOSSRULE.league)?team:[];
  }
  const saved=result.team.some(id=>String(id).startsWith('lend440-'));
  const team=C.zoneTeam164(s,saved?C.raidIds417(s,cell.bid):result.team,cell.bid,1);
  if(team.length!==6||team.some((m,i)=>String(m.u)!==String(result.team[i])))return [];
  return team;
}
function createView(){
  let root,ctx,s,stamp,key,owner,all=[],cells=new Map(),gyms={},results=new Map(),errors=new Map();
  let criterion=.8,n=400,filter='todo',kind='',query='',selected='',page=0,job=null,notice='',changed=false;
  const perPage=8;
  const score=r=>progress(r,results,criterion);
  const alive=()=>root?.isConnected&&ctx.active()&&!document.hidden;
  const pct=x=>P.simPct575(x.win,x.n);
  function commit(){
    if(!changed||!key||!owner)return;
    ctx.memo.put(key,Array.from(results));
    changed=false;
  }
  function stop(message='已暂停，继续时会跳过已测关卡'){
    if(!job)return;
    const old=job;job=null;clearTimeout(old.timer);old.worker.terminate();notice=message;
    commit();
    if(alive())paint();
  }
  function mount(node,context){
    const next=context.snap,now=Date.now();
    const mark=JSON.stringify([next._calcSig,P.ugOwner(next),P.ugDate(now),weeklyForm(now),P.ugDate(now-8*3600000),
      next.elite876,next.elite,next.league89,next.bossNight,next.story?.badges,next.story?.unlocked,next.program8?.mega,next.program8?.day]);
    const same=root===node;
    if(same&&next._calcSig&&stamp===mark&&ctx.D===context.D){
      s=next;ctx=context;
      if(!job&&!root.querySelector('[data-ea=stop]').hidden)paint();
      return;
    }
    const trial=trialKey(next,context.D,context.C,now);
    const updated=context.memo.key('earn',[trial]);
    const interrupted=key!==updated&&!!job;
    if(interrupted)stop();
    const oldOwner=owner;
    owner=P.ugOwner(next);s=next;ctx=context;root=node;stamp=mark;
    all=targets(s,ctx.D,ctx.C,now);
    cells=new Map(all.flatMap(r=>[...r.tiers,...r.shiny].map(c=>[c.key,{r,c}])));
    gyms={};
    for(const r of all)if(r.kind==='league')gyms[r.reg]=ctx.D.story.chapters.filter(c=>c.league&&c.reg===r.reg).flatMap(c=>c.gyms);
    if(key!==updated){
      key=updated;results=new Map();errors.clear();selected='';page=0;changed=false;
      notice=interrupted&&oldOwner===owner?'对战条件已变，已暂停计算':'';
      if(owner!==oldOwner){query='';kind='';filter='todo';criterion=.8;n=400}
      const cached=owner&&ctx.memo.get(key);
      if(Array.isArray(cached))for(const pair of cached){
        if(!Array.isArray(pair))continue;
        const [k,r]=pair,cell=cells.get(k)?.c;
        if(cell&&reportValid(r,cell,gyms[cell.reg])&&restore(s,ctx.C,cell,r).length===6)results.set(k,r);
      }
    }
    if(!same||oldOwner!==owner){
      root.innerHTML=header();
      root.onclick=click;root.onchange=change;
      root.oninput=e=>{if(e.target.name==='query876'){query=e.target.value;page=0;paint()}};
    }
    paint();
  }
  function start(jobs){
    if(job||!alive())return;
    if(!jobs.length){notice='当前范围没有需要补测的关卡';paint();return}
    let worker;
    try{worker=ctx.spawn()}catch(e){notice='无法启动模拟，请重新打开精英收益';paint();return}
    const task=job={worker,jobs,n,i:0,paintAt:0};
    notice='';
    const send=()=>{
      if(task!==job||!alive()){stop();return}
      const cell=jobs[task.i];
      task.timer=setTimeout(()=>stop('本关超时，已保留完成的结果'),45000);
      try{
        worker.postMessage({t:'elite876',base:ctx.base,...(!task.i?{snap:s}:{}),n:task.n,
          cell:{key:cell.key,t:cell.t,bid:cell.bid,reg:cell.reg},gyms:gyms[cell.reg]});
      }catch(e){stop('无法开始，请重新打开精英收益')}
    };
    worker.onerror=worker.onmessageerror=()=>{if(job===task)stop('计算中断，已保留完成的结果')};
    worker.onmessage=({data})=>{
      if(task!==job||data.t==='prog')return;
      if(!alive()){stop();return}
      const cell=jobs[task.i];
      if(data.key!==cell.key)return;
      clearTimeout(task.timer);
      const r=data.result;
      if(r?.n===task.n&&reportValid(r,cell,gyms[cell.reg])){
        errors.delete(cell.key);results.set(cell.key,r);changed=true;
        if((task.i+1)%12===0)commit();
      }else errors.set(cell.key,String(data.error||'本关未算完').slice(0,80));
      if(++task.i>=jobs.length){
        const failed=jobs.filter(c=>errors.has(c.key)).length;
        stop(failed?'完成 '+(jobs.length-failed)+' 关，'+failed+' 关未算完，可点开查看':'已测 '+jobs.length+' 关');
      }else{
        send();
        // Group fast consecutive replies. Always finish with a full render in stop().
        const at=performance.now();
        if(at>=task.paintAt){paint();task.paintAt=at+160}
      }
    };
    send();paint();
  }
  function match(r){
    if(kind==='drive'?!r.shiny.some(c=>ctx.C.isDrive93(c.bid)):kind&&kind!==r.kind)return false;
    const q=query.trim().toLowerCase();
    if(q&&![r.name,r.region,r.id,...r.shiny.map(x=>x.title),...r.tiers.map(x=>x.title)].join(' ').toLowerCase().includes(q))return false;
    const p=score(r);
    switch(filter){
      case 'todo':return !!q||!finished(r);
      case 'open':return r.open&&r.best<5||r.shiny.some(x=>x.open);
      case 'push':return p.next>r.best;
      case 'gain':return p.rewards.length>0;
      case 'pending':return r.tiers.some(x=>x.state==='待选');
      case 'stuck':return p.block&&results.has(p.block.key);
      case 'more':return batch([r],results,n,true).length>0;
      case 'missing':return r.shiny.some(c=>!c.registered);
      case 'capture':return r.shiny.some(c=>c.open&&!c.registered);
      case 'good':return r.shiny.some(c=>!c.registered&&results.get(c.key)?.win>0&&results.get(c.key).win>=criterion);
      case 'closed':return !r.open;
      case 'done':return r.best>=5;
      default:return true;
    }
  }
  function shown(){
    const list=all.filter(match);
    if(filter==='gain'||filter==='push'){
      // Favor more unclaimed rewards. For ties, compare the hardest step
      // in the contiguous path, without assuming one winning run clears all.
      const rank=new Map(list.map(r=>{
        const p=score(r),path=r.tiers.slice(r.best,p.next);
        return [r,{count:p.rewards.length,floor:Math.min(...path.map(c=>results.get(c.key).win))}];
      }));
      list.sort((a,b)=>rank.get(b).count-rank.get(a).count||rank.get(b).floor-rank.get(a).floor);
    }
    return list;
  }
  function teamFor(cell,result){
    return restore(s,ctx.C,cell,result);
  }
  function change(e){
    const v=e.target.value;
    switch(e.target.name){
      case 'kind876':kind=v;page=0;break;
      case 'filter876':filter=v;page=0;break;
      case 'criterion876':criterion=+v;break;
      case 'samples876':n=+v;break;
      default:return;
    }
    notice='';paint();
  }
  function click(e){
    const b=e.target.closest('button[data-ea]');
    if(!b||!alive()||b.disabled)return;
    const act=b.dataset.ea,v=b.dataset.val,k=cells.get(v),r=k?.r,c=k?.c;
    if(act==='stop')return stop();
    if(act==='run'||act==='preview')return start(batch(shown(),results,n,act==='run'));
    if(act==='row'&&r)return start(batch([r],results,n,false));
    if(act==='one'&&c)return start([c]);
    if(act==='select'&&c)selected=selected===v?'':v;
    if(act==='filter'){
      filter=filter===v?'todo':v;kind='';query='';page=0;selected='';
      root.querySelector('[name=query876]').value='';
    }
    if(act==='fold'){filter=filter==='todo'?'all':'todo';page=0;selected=''}
    if(act==='page'){page+=Number(v);selected=''}
    if(act==='open'&&c){
      const result=results.get(c.key),team=teamFor(c,result);
      if(result&&team.length!==6){notice='队伍已变化，请复核此关';paint();return}
      if(c.reg)ctx.league(c.reg,c.t);
      else ctx.calc(c.bid,c.t===6?'chroma':'elite'+c.t,team,result?.n);
      return;
    }
    notice='';paint();
    if(act==='page')root.querySelector('.earn-list').scrollIntoView({block:'start'});
  }

  const button=(act,v,html,extra='')=>`<button type="button" data-ea="${act}" data-val="${esc(v)}" ${extra}>${html}</button>`;
  const options=(obj,value)=>Object.entries(obj).map(([v,txt])=>`<option value="${v}"${String(value)===v?' selected':''}>${txt}</option>`).join('');
  const menu=(key,name,choices,v)=>`<select aria-label="${name}" name="${key}876">${options(choices,v)}</select>`;
  function header(){
    return `<section class="card earn-top">
      <div class="earn-heading"><strong>精英收益</strong><small data-earned></small></div>
      <div class="earn-metrics"></div>
      <div class="earn-opts">
        <label>达标胜率${menu('criterion','达标胜率',{'0':'有胜场','0.5':'≥ 50%','0.8':'≥ 80%','0.9':'≥ 90%','1':'100%'},criterion)}</label>
        <label>模拟场数${menu('samples','复测场数',{400:'快算 400 场',2000:'标准 2,000 场',4000:'深入 4,000 场'},n)}</label>
      </div>
      <div class="earn-run">${button('run','','测可打的','class="primary"')}${button('preview','','预演全部')}${button('stop','','暂停','hidden')}</div>
      <div class="earn-progress"><progress hidden></progress><small role="status"></small></div>
      <details><summary>怎么算 · 奖励明细</summary><div class="earn-sum"></div>
        <p>只计当前已开放、从下一阶连续达标的新奖励。点「新奖励」按份数排序，份数相同时先看最难一关胜率更高的目标。每一阶算一份，联盟 V 还含头像框。达标看原始模拟胜率，未测和没赢过都不算通过。</p>
        <p>批量按筛选补测，含后续阶位及异色预演。跳过已过阶位、已登记异色和同档或更高精度的结果。预演可看未开放的战斗，单关可随时复核。离开页面自动暂停。</p>
        <p>每关单独配队，沿用有效的已借入首领队。联盟使用自有队伍，按逐场胜率相乘。异色格显示击败率，赢了才有投球机会。阿尔宙斯当期奖励另见团战。</p>
      </details>
    </section>
    <div class="earn-filter">
      <input name="query876" type="search" aria-label="查首领、地区或奖励" placeholder="查首领、地区或奖励" value="${esc(query)}">
      ${menu('kind','类别',{'':'全部类别',...kinds,drive:'卡带'},kind)}
      ${menu('filter','进度',statusNames,filter)}
    </div>
    <div class="earn-caption"><span></span>${button('fold','','','hidden')}<small>点阶位看奖励和队伍</small></div>
    <div class="earn-list"></div><div class="earn-pages"></div>`;
  }
  function summary(){
    let earned=0,total=0,registered=0,forms=0,pending=0,advance=0,captures=0,gain=0,unknown=0;
    const byReward=new Map();
    for(const r of all){
      const p=score(r);
      if(p.next>r.best)advance++;
      for(const x of p.rewards){gain++;byReward.set(x.title,(byReward.get(x.title)||0)+1)}
      for(const c of r.tiers){
        total++;
        if(c.state==='已领')earned++;
        else if(c.state==='待选')pending++;
        else if(c.state==='待核实')unknown++;
      }
      for(const c of r.shiny){
        forms++;
        if(c.registered)registered++;
        else if(c.open)captures++;
      }
    }
    const has=results.size>0;
    const metric=(f,text,value)=>button('filter',f,`<b>${value}</b><span>${text}</span>`,'aria-pressed="'+(filter===f)+'"');
    const totals=metric('push','可推进',has?advance:'—')+metric('gain','新奖励',has?gain:'—')+
      metric('pending','待选宝石',s.elite876?pending:'—')+metric('capture','可打异色',captures);
    const desc=`已领 ${s.elite876?earned:'—'} / ${total} · 异色登记 ${registered} / ${forms}`;
    html(root.querySelector('.earn-metrics'),totals);
    root.querySelector('[data-earned]').textContent=desc;
    const note=unknown?' · '+unknown+' 阶领奖记录待核实':'';
    html(root.querySelector('.earn-sum'),esc((has?'预计新奖励 · '+([ ...byReward ].map(([title,num])=>title+' × '+num).join('、')||'暂无'):'先测可打的目标')+note));
  }
  function detail(r,c){
    const result=results.get(c.key),isShiny=c.t===6,team=teamFor(c,result),level=isShiny?'异色捕获':'精英 '+roman[c.t];
    const title=isShiny?c.title:c.title+' · '+c.state;
    const reason=isShiny?c.reason:r.reason;
    const status=isShiny?(c.registered?'图鉴已登记':'图鉴未登记')+(c.caught?' · 此战已捕获':''):c.t<=r.best?'已通关':c.t===r.best+1?'下一阶':'后续预演';
    let info='';
    if(c.types&&c.state!=='已领')info='可选属性 · '+c.types.map(typeName).join('、');
    if(c.gem)info='库存 '+(s.under?.gems?Number(s.under.gems[c.gem]||0)+' 颗':'待同步');
    if(c.state==='待选')info+='。在游戏联盟奖励中选择';
    if(isShiny&&!c.caught){
      const odds=r.kind==='mega'?P.megaCapture640(s,c.bid,true)?.rate:.01;
      info='赢一场可投一球'+(odds!=null?' · 每球 '+ +(odds*100).toFixed(2)+'%':'');
    }
    const fight=result?.rounds?`整轮约 ${pct(result)} · 每战 ${result.n} 场`:
      result?`${result.wins} 胜 / ${result.n-result.wins} 负 · 平均 ${result.turns.toFixed(1)} 回合`:'';
    const moves=team.some(m=>m.b?.length);
    return `<div class="earn-detail">
      <strong>${level} · ${esc(title)}</strong>
      <small>${esc([status,reason,info].filter(Boolean).join(' · '))}</small>
      ${errors.has(c.key)?'<p class="earn-warn">'+esc(errors.get(c.key))+'</p>':''}
      ${result?`<div class="earn-rate">${esc(fight)}</div>
        ${result.rounds?'<small>'+result.rounds.map((w,i)=>esc(gyms[c.reg][i].leaderZh||'第 '+(i+1)+' 场')+' '+esc(pct({win:w,n:result.n}))).join(' · ')+'</small>':''}
        <div class="earn-team">${team.map((m,i)=>`<div>${ctx.icon(m.i,!!m.s)}<b>${i+1}. ${m.s?'✨':''}${esc(ctx.name(m.i))}</b><small>${m.borrowed?'借入 · ':''}Lv.${+m.l} · ${+m.r||0} 阶</small></div>`).join('')}</div>
        ${moves?'<small>已按队员禁用招式计算。</small>':''}`:''}
      <div class="earn-actions">
        ${button('one',c.key,(result?'复核':'测此关')+' · '+n+' 场',job||result?.n>n?'disabled':'')}
        ${button('open',c.key,c.reg?'查看联盟':result?'带队去试算':'手动试算')}
      </div>
      ${result?.n>n?'<small>已保留 '+result.n+' 场结果。选相同或更高场数可复核。</small>':''}
    </div>`;
  }
  function row(r){
    const p=score(r),active=cells.get(selected),focus=active?.r===r?active.c:null;
    const form=focus?.t===6?focus:r.shiny.find(x=>x.bid===r.bid),hasForms=r.shiny.length>1;
    const need=batch([r],results,n,false).length;
    const cell=c=>{
      const result=results.get(c.key),isShiny=c.t===6,on=c.key===selected;
      const title=isShiny?'异色':'精英 '+roman[c.t];
      const state=isShiny?c.registered?'已登记':c.caught?'已捕获':'未登记':c.state;
      const mode=result?result.win>0&&result.win>=criterion?'pass':'miss':errors.has(c.key)?'err':'';
      const cls=!isShiny&&c.t<=r.best?'done':isShiny&&c.open||!isShiny&&r.open&&c.t===r.best+1?'next':'';
      const label=title+' · '+c.title+' · '+state+(result?' · '+pct(result):'');
      return button('select',c.key,`<span>${isShiny?'异色':roman[c.t]}</span><b>${result?esc(pct(result)):mode==='err'?'重试':'—'}</b><small>${state}</small>`,
        `class="earn-cell ${cls} ${mode}" aria-expanded="${on}" aria-label="${esc(label)}" title="${esc(label)}"`);
    };
    const gains=new Map();
    for(const x of p.rewards)gains.set(x.title,(gains.get(x.title)||0)+1);
    const rewardText=[...gains].map(([title,num])=>title+(num>1?' × '+num:'')).join('、');
    const note=!r.open?r.reason:p.next>r.best?'可推进到 '+roman[p.next]+' · '+(rewardText||'已领过，无新增奖励'):
      p.block&&results.has(p.block.key)?roman[p.block.t]+' 未达标':r.best<5?'下一阶 '+roman[r.best+1]+' · '+r.tiers[r.best].title+(r.tiers[r.best].state==='已领'?'（已领）':''):
      r.shiny.some(c=>c.open&&!c.registered)?'可挑战异色':r.tiers.some(c=>c.state==='待选')?'有宝石待选':'五阶已通关';
    return `<div class="earn-row-head">${r.bid?ctx.icon(r.bid,false):'<span class="earn-league">联</span>'}
      <div><strong>${esc(r.name)}</strong><small>${esc([r.kind!=='league'?r.region:'',kinds[r.kind],r.best?'已过 '+roman[r.best]:'未通关'].filter(Boolean).join(' · '))}</small></div>
      ${button('row',r.tiers[0].key,need?'测本行':'已测完',!need||job?'disabled':'')}
    </div>
    <div class="earn-grid">${r.tiers.map(cell).join('')}${form?cell(form):''}</div>
    <div class="earn-note${p.next>r.best?' earned':''}">${esc(note)}</div>
    ${hasForms?'<div class="earn-forms">'+r.shiny.map(x=>button('select',x.key,ctx.icon(x.bid,true)+esc(x.title.replace(/^.*?[（(](.+)[）)]$/,'$1'))+(x.registered?' ✓':''),'aria-pressed="'+(selected===x.key)+'"')).join('')+'</div>':''}
    ${focus?detail(r,focus):''}`;
  }

  function html(el,value){
    if(el._earnHTML===value)return;
    el.innerHTML=value;el._earnHTML=value;
  }
  function paint(){
    if(!alive())return;
    const list=shown(),run=root.querySelector('[data-ea=run]'),preview=root.querySelector('[data-ea=preview]');
    const stopButton=root.querySelector('[data-ea=stop]'),status=root.querySelector('.earn-progress small'),bar=root.querySelector('progress');
    const possible=job?0:batch(list,results,n,true).length,remaining=job?0:batch(list,results,n,false).length;
    summary();
    for(const [name,v] of Object.entries({criterion,samples:n,filter,kind}))root.querySelector('[name='+name+'876]').value=v;
    run.hidden=preview.hidden=!!job;stopButton.hidden=bar.hidden=!job;
    root.querySelector('[name=samples876]').disabled=!!job;
    run.disabled=!possible;preview.disabled=!remaining;
    run.textContent=possible?'测开放目标 · '+possible+' 关':'无需补测';
    preview.textContent=query||kind||!['todo','all'].includes(filter)?'预演筛选结果':'预演全部';
    if(job){
      bar.max=job.jobs.length;bar.value=job.i;
      const current=job.jobs[job.i],r=cells.get(current.key).r;
      status.textContent=job.i+' / '+job.jobs.length+' · '+r.name+' '+(current.t===6?'异色':roman[current.t]);
    }else status.textContent=notice||(!s.elite876?'请在新版游戏中重新同步进度':results.size?'已测 '+results.size+' 关 · 更改达标胜率无需重算':'只计下一阶起连续达标的奖励。异色格显示击败率。');
    const pages=Math.max(1,Math.ceil(list.length/perPage));
    page=Math.max(0,Math.min(page,pages-1));
    root.querySelector('.earn-caption span').textContent=list.length+' 个目标';
    const fold=root.querySelector('[data-ea=fold]');
    const done=all.filter(finished).length;
    fold.hidden=!done||!!kind||!!query||!['all','todo'].includes(filter);
    fold.textContent=(filter==='todo'?'展开':'收起')+'已完成 '+done;
    fold.setAttribute('aria-expanded',filter==='all');
    const part=list.slice(page*perPage,(page+1)*perPage),container=root.querySelector('.earn-list');
    const order=part.map(r=>r.id).join(',');
    if(container.dataset.order!==order){
      container.dataset.order=order;
      container.innerHTML=part.map(r=>`<article class="card earn-row" data-target="${r.id}"></article>`).join('')||
        '<p class="sub">没有符合条件的目标。'+button('filter','all','清除筛选')+'</p>';
    }
    for(const [i,r] of part.entries())html(container.children[i],row(r));
    html(root.querySelector('.earn-pages'),pages>1?button('page',-1,'上一页',!page?'disabled':'')+
      '<span>'+(page+1)+' / '+pages+'</span>'+button('page',1,'下一页',page+1===pages?'disabled':''):'');
  }
  return {mount,stop,commit};
}
let view;
G.PCElite876={targets,progress,finished,reward,weeklyForm,windowReason,batch,trialKey,reportValid,restore,
  mount:(el,ctx)=>(view??=createView()).mount(el,ctx),
  stop:()=>view?.stop(),
  reset:()=>{view?.stop();view=null}};
})(globalThis);
