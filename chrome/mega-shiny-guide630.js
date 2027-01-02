// VX630C · read-only, one battle mode at a time.
(function(G){
'use strict';
const IDS=Object.freeze([71501,71502,73801,73811,73821,73831,73841,77191]);
const tastes={
  atk:['taste-spicy','红·辣（物攻）'],spa:['taste-dry','蓝·涩（特攻）'],
  spd:['taste-bitter','绿·苦（特防）'],def:['taste-sour','黄·酸（防御）'],spe:['taste-sweet','粉·甜（速度）']
};
const labels={'mystery-candy':'彩虹方块','exp-candy-big':'特大经验糖','rare-candy':'神奇糖果'};
for(const [key,name] of Object.values(tastes))labels[key]=name+'方块';
function label(key){
  const [type,tier]=key.split(':');
  return labels[key]||G.PCPCombatCore569.TYPE_ZH[type]+'系'+['普通','少见','稀有','传说','至尊'][tier]+'宝石';
}
const name=(D,i)=>D.species.sp[i]?.n||'#'+i;
const who=(D,m)=>(m.s?'异色':'普通')+name(D,m.i);
const pct=x=>(100*x).toFixed(1)+'%';
const stock=(s,k)=>k.includes(':')?s.under?.gems?.[k]||0:s.items?.[k]||0;
function firstClears(key,s,D,C){
  if(!s.elite||!key.endsWith(':3'))return [];
  const out=[],caught=new Set(s.dexCaught||[]);
  for(const id of D.boss.bosses){
    if(!D.guides?.legends?.[id]||D.boss.kind[id]!=='legend'||C.isDrive93(id)||C.bossZone(id)!==id||id===649)continue;
    const e=s.elite[id],types=D.species.sp[id]?.t||[],tiers=[];
    // 0.6.35 LegendZones.eliteGem: III uses the second type. V awards a frame.
    for(let t=1;t<=4;t++){
      if(t<=(e?.r?.t??e?.t??0)||e?.got?.[t]||e?.r?.got?.[t]||t===1&&(id===487||id===720))continue;
      if((t===3&&types[1]||types[0])?.toLowerCase()+':3'===key)tiers.push(['','I','II','III','IV'][t]);
    }
    if(tiers.length)out.push({id,locked:!caught.has(id)&&!e?.t,text:name(D,id)+' 精英 '+tiers.join('、')});
  }
  return out.sort((a,b)=>Number(a.locked)-Number(b.locked)).map(x=>x.text+(x.locked?'（先捕获）':''));
}
function farming(cost,s,D,C){
  const rows=[];
  for(const [key,n] of Object.entries(cost)){
    const have=stock(s,key),missing=n-have;
    if(missing<=0)continue;
    let route,first=[];
    if(key.includes(':')){
      first=firstClears(key,s,D,C);
      route=key.endsWith(':3')?'地下通道选传说晶洞，打碎低档晶洞攒碎片，等宝石商店刷出'+label(key)+'再换。游戏城推币机看到橙色传说宝石就单点捡走，顺带存币。':
        key.endsWith(':4')?'等对应属性的传说超级团战开放，打精英 I、II、IV 或 V。':'去地下通道开对应档的晶洞，或攒碎片到宝石商店换。';
    }else if(key==='mystery-candy')route='打每日宝可方块首领，留意活动里的彩虹方块。';
    else if(key.startsWith('taste-'))route='打每日宝可方块首领，去商店换'+label(key)+'。';
    else route='每天打满糖果工厂，去巨人洞窟挂级。主力先练到黄线，再用神奇糖果补满。';
    rows.push({key,have,missing,first,route});
  }
  return rows;
}
function plusOf(i,D){
  const stats=D.bloc.sp[i][0];
  return D.taste?.by?.[i]?.up||(stats[1]>=stats[3]?'atk':'spa');
}
function flavor(m,D,C,s){
  const plus=plusOf(m.i,D),minus=plus==='atk'?'spa':'atk';
  if(!tastes[plus]||m.taste?.up?.[plus]>=25)return null;
  const keep=m.taste?.h&&m.taste.h!==plus;
  const hit=C.tasteRoute(m,s.seed,D.live?.key,plus,keep?m.taste.h:minus,0,false,true)?.first;
  if(!hit||hit.fill==null)return null;
  const cost={},[k,title]=tastes[plus];
  if(hit.n)cost['mystery-candy']=hit.n;
  if(hit.fill)cost[k]=hit.fill;
  let taste=hit.n?{h:minus,up:{},sw:{}}:m.taste;
  if(hit.n)taste={...taste,up:{[plus]:25}};
  else for(let i=0;i<hit.fill;i++)taste=C.feedTaste403(taste,plus).t;
  return {kind:'taste',next:{...m,taste},cost,text:(hit.n?'先用 '+hit.n+' 颗彩虹方块，再':'')+'喂'+title+'方块到 +20%'};
}
function training(m,rules,C,rank,gems,D,s){
  if(!rules||rules.cap<100)return null;
  const r=m.r+Number(rank),start=rank?{l:5,x:0,r}:m,cost={};
  if(rank){
    if(C.gemTier(m.i,s)==null)return null;
    const keys=C.gemKeys(m.i,D,s).sort((a,b)=>(gems[b]||0)-(gems[a]||0));
    if(!keys.length)return null;
    let left=r;
    for(const k of keys){
      const used=Math.min(left,Math.max(0,gems[k]||0));
      if(used)cost[k]=used;
      left-=used;
    }
    if(left)cost[keys[0]]=(cost[keys[0]]||0)+left;
  }
  const line=Math.max(start.l,C.YELLOW[r]),xp=C.candyXpTo(start,line,rules);
  if(xp==null)return null;
  const big=Math.ceil(xp/rules.amount.big),st={l:line};
  // Account for experience carried past the yellow line.
  while(st.l<100&&C.candyXpTo(start,st.l+1,rules)<=big*rules.amount.big)st.l++;
  if(big)cost['exp-candy-big']=big;
  if(st.l<100)cost['rare-candy']=100-st.l;
  return {kind:rank?'rank':'level',next:{...m,r,l:100,x:0},cost,
    text:(rank?'升到 '+r+' 阶，从 5 级重练。':'')+(big?'经验糖喂到黄线 '+line+' 级，':'')+(st.l<100?'神奇糖果补到 100 级':'练到 100 级')};
}
const cache=new WeakMap();
function memo(s,D,C,opts){
  const key=JSON.stringify([s.seed,!!s.client640,!!s.client641,!!s.legacyBoss677,s.bossNight,s.bossWeather,s.dexShiny,s.dexCaught,s.elite,s.god736,s.world736,s.travelTo,s.story,s.linkSide,s.league89?.link||s.towerInput?.to,s.under?.gems,s.under?.slots,s.candy?.run?.mons,
    Object.keys(labels).map(k=>s.items?.[k]),s.mons?.map(m=>[m.u,m.i,m.l,m.x,m.r,m.s,m.b,m.w,m.link89,m.src,m._o,m.god736,m.godAway736,m.lent,m.borrowed,m.taste,m.td,m.sb,m.statMult]),opts.friendCards]);
  // One current input per dataset. Wallet-only copies of the snapshot can
  // reuse a completed trial without retaining older rosters.
  let entry=cache.get(D);
  if(entry?.key!==key||entry.C!==C)cache.set(D,entry={key,C,plans:new Map()});
  return entry.plans;
}
function analyze(bid,s,D,C,opts={}){
  bid=+bid;
  if(!IDS.includes(bid))throw Error('未知的传说超级团战');
  const plans=memo(s,D,C,opts);
  if(plans.has(bid))return plans.get(bid);
  const before=C.tierKey(),modes=D.boss.bosses.map(id=>[id,C.zoneInfo(id)]).filter(([,v])=>v);
  try{
    C.ensureTiers(s);
    if(!C.setBattleMode(bid,5,true))throw Error('无法切换到闪光档');
    const plan=solve(bid,s,D,C,opts);
    plans.set(bid,plan);
    return plan;
  }finally{
    C.ensureTiers(s);
    if(C.tierKey()!==before){
      C.setTiers(null,undefined,s);
      if(C.tierKey()!==before){
        const elite={},dexCaught=[];
        for(const [id,v] of modes)if(v.tier&&!v.active){
          const zone=C.bossZone(id);
          dexCaught.push(zone);
          elite[zone]={t:v.chroma?5:v.tier-1};
        }
        C.setTiers({elite,dexCaught},undefined,s);
      }
    }
    for(const [id,v] of modes){
      const cur=C.zoneInfo(id);
      if(v.active||v.tier!==cur?.tier||v.chroma!==cur?.chroma)C.setBattleMode(id,v.tier,v.chroma);
    }
  }
}
function solve(bid,s,D,C,opts){
  const sh=C.shinyCtx(s),rule=C.BOSSRULE.mega,rules=C.candyRules(s,D);
  const teamOf=pool=>(C.bossTeam(bid,pool,sh,6,[],rule)?.team||[]).map(x=>x.m);
  const power=m=>C.bossPower(bid,[m],sh);
  const sim=(team,n=240)=>{
    if(!team.length)return {win:0,dealt:0};
    const res=C.bossWin(bid,team,sh,n);
    if(res.invalid)throw Error('队伍数据不完整');
    return res;
  };
  const own=C.bossRoster670(s,bid).pool.filter(m=>!m.borrowed&&D.bloc.sp[m.i]).map(m=>({...m,r:+m.r||0}));
  let baseline=teamOf(own);
  const verified=t=>sim(t,600);
  // Compare the engine's greedy six with legal one-slot replacements.
  let result=verified(baseline);
  if(result.win>0&&result.win<1&&baseline.length===6){
    const reserves=teamOf(own.filter(m=>!baseline.includes(m))).slice(0,3);
    const swaps=[];
    for(const m of reserves)for(let i=0;i<6;i++){
      const t=baseline.slice();t[i]=m;
      if(C.teamLegal(t,rule))swaps.push({team:t,win:sim(t).win});
    }
    for(const x of swaps.sort((a,b)=>b.win-a.win).slice(0,3)){
      const r=verified(x.team);
      if(r.win>result.win){result=r;baseline=x.team}
    }
  }
  let team=baseline,baseWin=result.win;
  const steps=[],spent={},gems={...s.under?.gems};
  let budgetTeam,budgetCost,budgetWin,missingMons=[];
  function mark(){
    if(result.win>=.35&&!budgetTeam){
      budgetTeam=team;budgetCost={...spent};budgetWin=result.win;
      if(steps.length)steps.at(-1).crossed=true;
    }
  }
  mark();
  function apply(action,t,res){
    const cost=action.cost,items=[];
    for(const [key,n] of Object.entries(cost)){
      const have=Math.max(0,stock(s,key)-(spent[key]||0));
      items.push({key,n,have,missing:Math.max(0,n-have)});
      spent[key]=(spent[key]||0)+n;
      if(key.includes(':'))gems[key]=(gems[key]||0)-n;
    }
    steps.push({kind:action.kind,text:action.text,items,before:result.win,after:res.win});
    result=res;team=t;mark();
  }
  const maxMon=m=>{
    const up=plusOf(m.i,D);
    return {...m,l:100,r:5,taste:{h:up==='atk'?'spa':'atk',up:{[up]:25}}};
  };
  let loan;
  if(result.win<.6){
    const offers=opts.friendCards?.length?opts.friendCards:
      Object.keys(D.species.sp).map(Number).filter(i=>i<=721&&D.bloc.sp[i]&&!C.isLegend(i)&&D.bloc.sp[i][0].reduce((a,b)=>a+b,0)>=500)
        .map(i=>maxMon({i,s:1,sb:20,bonus:15,example:true}));
    const friends=offers.filter(m=>D.bloc.sp[m.i]&&!C.isLegend(m.i)&&!D.species.sp[m.i]?.L)
      .map((m,j)=>({i:m.i,l:m.l,r:m.r,s:+!!m.s,b:m.b,taste:m.taste,borrowed:true,u:'loan630-'+j,
        statMult:1,sb:m.s?m.sb??10:0,example:m.example}));
    let best;
    for(const f of teamOf(friends).slice(0,3)){
      const t=teamOf([...own,f]);
      if(!t.includes(f))continue;
      const res=sim(t);
      if(!best||res.win>best.res.win||res.win===best.res.win&&res.dealt>best.res.dealt)best={f,t,res};
    }
    if(best){
      const {f,t}=best,res=verified(t);
      if(res.win>result.win||res.win===result.win&&res.dealt>result.dealt){
        loan=f;
        apply({kind:'loan',cost:{},text:(f.example?'假设能借到':'向好友借')+who(D,f)+'（'+f.l+' 级 '+f.r+' 阶'+(f.s?'，异色图鉴 +'+f.sb+'%':'')+'），不用花培养材料。'},t,res);
      }
    }
  }
  if(result.win<.6){
    const pool=loan?[...own,loan]:own;
    const ceiling=teamOf(pool.map(m=>m.borrowed?m:maxMon(m)));
    const focus=new Set([...team,...ceiling].map(m=>m.u));
    const top=pool.filter(m=>focus.has(m.u)).sort((a,b)=>power(b)-power(a));
    const candidates=[...new Set([...team,...top])].slice(0,12);
    const flavors=new Map();
    // Evaluate upgrades cumulatively. At zero wins, damage breaks ties so a
    // sequence can progress even if no single change wins a trial yet.
    while(result.win<.6){
      const choices=[];
      for(const [idx,m] of candidates.entries()){
        if(m.borrowed)continue;
        if(!flavors.has(m.u))flavors.set(m.u,flavor(m,D,C,s));
        const taste=flavors.get(m.u);
        const actions=[taste&&{...taste,next:{...m,taste:taste.next.taste}}];
        if(m.l<100||m.r<5)actions.push(training(m,rules,C,m.l===100,gems,D,s));
        for(const a of actions){
          if(!a)continue;
          const trial=candidates.slice();trial[idx]=a.next;
          const t=teamOf(trial);
          if(!t.includes(a.next)||t.length<team.length)continue;
          const weight=Object.entries(a.cost).reduce((sum,[k,n])=>{
            const unit=k.includes(':')?[1,3,8,40,60][+k.split(':')[1]]:k==='mystery-candy'?3:k==='rare-candy'?0.4:0.08;
            return sum+unit*(n+2*Math.max(0,n+(spent[k]||0)-stock(s,k)));
          },1);
          const res=sim(t),gain=res.win-result.win;
          const score=(gain>0?gain:gain===0?(res.dealt-result.dealt)*.00001:gain)/weight;
          choices.push({idx,m,a,t,score});
        }
      }
      let changed=false;
      for(const {idx,m,a,t} of choices.sort((a,b)=>b.score-a.score)){
        const res=verified(t);
        if(res.win<result.win||res.win===result.win&&res.dealt<=result.dealt)continue;
        candidates[idx]=a.next;
        if(a.kind==='taste')flavors.set(m.u,null);
        apply({...a,text:who(D,m)+'，'+a.text},t,res);
        changed=true;break;
      }
      if(!changed)break;
    }
    if(!budgetTeam){
      const have=new Set((s.mons||[]).map(m=>m.i));
      const targets=Object.keys(D.species.sp).map(Number).filter(i=>i<=721&&!have.has(i)&&(!C.isLegend(i)||D.guides?.legends?.[i])&&D.bloc.sp[i]&&D.bloc.sp[i][0].reduce((a,b)=>a+b,0)>=520)
        .map(i=>maxMon({i,s:1,u:'target-'+i}));
      missingMons=teamOf(targets).slice(0,2).map(m=>name(D,m.i)+(C.isLegend(m.i)?'（去传说区域挑战）':'（向好友借，替换原借宠）'));
    }
  }
  const stop=steps.findIndex(x=>x.crossed);
  return {bid,baseWin,baseline,steps,budgetTeam:budgetTeam||team,budgetWin:budgetWin??result.win,
    reached:!!budgetTeam,budgetCost:budgetCost||spent,budgetSteps:baseWin>=.35?0:stop<0?steps.length:stop+1,
    finalWin:result.win,finalTeam:team,spent,missingMons,farm:farming(budgetCost||spent,s,D,C),fullFarm:farming(spent,s,D,C),
    levelBlocked:!rules||rules.cap<100};
}

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const sprite=(i,sh)=>'<img loading="lazy" alt="" width="40" height="40" src="https://pokecatch-online.app/assets/pokemon/'+(sh?'shiny/':'')+Number(i)+'.png">';
function stepHtml(x,i){
  return '<li class="'+(x.crossed?'msg630-cross':'')+'"><b>'+i+'. '+esc(x.text)+'</b>'+
    x.items.map(a=>'<div>'+esc(label(a.key))+' × '+a.n+' · 用之前有 '+a.have+' 颗'+(a.missing?'，差 '+a.missing+' 颗':'，够用')+'</div>').join('')+
    '<strong>'+pct(x.before)+' → '+pct(x.after)+'</strong>'+(x.crossed?'<p>✅ 做到这一步就能勉强磨过了</p>':'')+'</li>';
}
function farmHtml(rows){
  return rows.map(r=>'<li><b>'+esc(label(r.key))+'还差 '+r.missing+' 颗</b>'+
    (r.first.length?'<details><summary>先拿免费首通，每档 1 颗</summary>'+r.first.map(v=>'<div>'+esc(v)+'</div>').join('')+'</details>':'')+
    '<div>'+esc(r.route)+'</div></li>').join('')||'<li>现有材料够用。</li>';
}
let pending=null;
function stop(){
  const job=pending;
  if(!job)return;
  pending=null;
  clearTimeout(job.timer);
  job.worker.terminate();
}
function render(container,s,D,C,api={}){
  const opts={friendCards:api.friendCards},plans=memo(s,D,C,opts);
  const initial=Number(api.selectedBid??api.bid);
  const selected=IDS.includes(initial)?initial:IDS[0];
  const old=container._guide630;
  if(old?.plans===plans&&old.bid===selected&&(old===pending?.view||old.ready))return plans.get(selected);
  const view=container._guide630={plans,refresh(next){
    return render(container,next,D,C,{...api,selectedBid:view.bid});
  }};
  const current=()=>container._guide630===view&&(!api.active||api.active());
  // The eight choices stay mounted, including the focused button. Only
  // replace the article when the selection or the calculation changes.
  if(!old)container.innerHTML='<section class="msg630-guide"><nav aria-label="闪光首领">'+IDS.map(id=>
    '<button type="button" data-msg630="'+id+'">'+sprite(id,true)+'<span>'+esc(name(D,id))+
      '<small></small></span></button>').join('')+'</nav><article aria-live="polite"></article></section>';
  const article=container.querySelector('article'),buttons=container.querySelectorAll('[data-msg630]');
  for(const b of buttons)b.onclick=()=>{
    const next=+b.dataset.msg630;
    if(!current()||view.bid===next)return;
    api.onSelect?.(next);show(next);
  };
  function updateMenu(bid){
    for(const b of buttons){
      const id=+b.dataset.msg630,q=plans.get(id);
      const label=b.querySelector('small'),text=q?'现在 '+pct(q.baseWin):'点开试算';
      if(label.textContent!==text)label.textContent=text;
      if(b.getAttribute('aria-pressed')!==String(bid===id))b.setAttribute('aria-pressed',String(bid===id));
    }
  }
  function show(bid){
    if(!current())return;
    stop();
    view.bid=bid;view.ready=false;
    if(plans.has(bid)||!api.worker)return finish(bid);
    updateMenu(bid);
    article.setAttribute('aria-busy','true');
    article.innerHTML='<h3>'+esc(name(D,bid))+' ✦ 闪光档</h3>正在比较队伍和培养材料…';
    let job;
    const done=plan=>{
      if(!job||job!==pending)return;
      stop();
      if(!current())return;
      if(plan?.bid===bid)plans.set(bid,plan);
      finish(bid);
    };
    try{
      const worker=api.worker();
      job=pending={worker,view};
      worker.onmessage=e=>{if(e.data?.t==='megaGuide879')done(e.data.plan)};
      worker.onerror=worker.onmessageerror=()=>done(null);
      job.timer=setTimeout(()=>done(null),30000);
      worker.postMessage({t:'megaGuide879',bid,snap:s,options:opts,base:G.PCP_DATA_BASE});
    }catch{
      if(job)done(null);
      else return finish(bid);
    }
  }
  function finish(bid){
    let p;
    // The original solver is also the fallback for browsers blocking workers.
    try{p=plans.get(bid)||analyze(bid,s,D,C,opts)}
    catch{
      updateMenu(bid);
      article.removeAttribute('aria-busy');
      article.innerHTML='<p role="alert">这次没算完，<button type="button" data-retry630>重新计算</button></p>';
      article.querySelector('[data-retry630]').onclick=()=>show(bid);
      return;
    }
    view.ready=true;
    updateMenu(bid);
    const bill=Object.entries(p.budgetCost),gems=bill.filter(([k])=>k.includes(':')).reduce((a,[,n])=>a+n,0);
    const hypothetical=p.budgetTeam.find(m=>m.borrowed&&m.example);
    const conclusion=p.baseWin>=.6?'现在就能打，省下培养材料。':p.baseWin>=.35?'现在能磨过，先试几次，别急着升阶。':
      p.reached?'做到第 '+p.budgetSteps+' 步就能试。'+(gems?'共用 '+gems+' 颗宝石。':'不用花宝石。'):
      '这套方案还没到 35%，先别花材料。'+(p.levelBlocked?'请先确认已解锁 100 级并同步进度。':'')+'可以试试'+p.missingMons.map(esc).join('或')+'。';
    const slots=Array.from({length:6},(_,i)=>{
      const m=p.budgetTeam[i];
      return m?'<div>'+sprite(m.i,m.s)+'<b>'+(m.borrowed?'借 · ':'')+esc(who(D,m))+'</b><small>'+m.l+' 级 · '+m.r+' 阶</small></div>':'<div>空位</div>';
    }).join('');
    const steps=p.steps.map((x,i)=>stepHtml(x,i+1)),more=steps.slice(p.budgetSteps);
    const trial=p.reached?'勉强过线':'本次试算';
    article.innerHTML=
      '<h3>'+esc(name(D,bid))+' ✦ 闪光档</h3><b>'+conclusion+'</b>'+
      (hypothetical?'<p>这队假设能借到'+esc(who(D,hypothetical))+'（100 级、5 阶、异色图鉴 +20%）。先确认好友有，再花材料。</p>':'')+
      '<div class="msg630-rate">现在 '+pct(p.baseWin)+(p.baseWin!==p.budgetWin?' → '+trial+' '+pct(p.budgetWin):'')+'</div>'+
      '<div class="msg630-track"><div style="width:'+pct(p.budgetWin)+'"></div></div>'+
      '<small>35% 能多试几次磨过，60% 比较稳。按 600 场估算胜率，赢了还要看捕获结果。</small>'+
      '<h4>'+(p.reached?'省材料的过关队':'试算阵容')+'</h4><div class="msg630-team">'+slots+'</div>'+
      '<button type="button" class="msg630-calc">🧮 去胜率计算器微调</button>'+
      (p.budgetSteps?'<details '+(p.reached?'open':'')+'><summary>'+(p.reached?'按顺序培养':'查看试算，暂不建议投入')+' · '+p.budgetSteps+' 步</summary><ol>'+steps.slice(0,p.budgetSteps).join('')+'</ol></details>':'')+
      (p.farm.length?'<details '+(p.reached?'open':'')+'><summary>缺的资源去哪刷</summary><ul>'+farmHtml(p.farm)+'</ul></details>':'')+
      (more.length?'<details><summary>想更稳再看 · '+pct(p.finalWin)+'</summary><ol>'+more.join('')+'</ol><h4>算上前面的步骤，总共还缺</h4><ul>'+farmHtml(p.fullFarm)+'</ul></details>':'');
    article.removeAttribute('aria-busy');
    container.querySelector('.msg630-calc').onclick=()=>api.onOpenCalc?.(bid,p.budgetTeam);
    return p;
  }
  return show(selected);
}
G.PCMegaShinyGuide630={IDS,analyze,render,stop,reset(D){stop();cache.delete(D)},farming,firstClears,tastes};
})(globalThis);
