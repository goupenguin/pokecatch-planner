/* 3.1.1 · 高科技六入口，原生助手卡片收成紧凑摘要，展开只显示一次完整列表。 */
(function(){
  if(window.__pcpHiTech319)return;
  window.__pcpHiTech319=1;
  const LABEL='高科技';
  const NAV_KEY='pc-nav-open';
  const NAV_ITEMS=[['wild','闪光狙击','map'],['mega','超级石','gems'],['plan','培养规划','team'],['fight','战斗配队','raid'],['daily','日常工具','adventure'],['other','设置与原版','shop']];
  const HUB={wild:'wild',shiny:'wild',mega:'mega',dex:'mega',plan:'plan',lv:'plan',best:'plan',team:'plan',train:'plan',farm:'plan',box:'plan',fight:'fight',candy:'fight',bloc:'fight',ug:'fight',tower:'fight',bosses:'fight',raids:'fight',league:'fight',story:'fight',daily:'daily',home:'daily',gain:'daily',breed:'daily',trade:'daily',casino:'daily',giant:'daily',other:'other',rem:'other',friends:'other'};
  const HUBJUMP={plan:'lv',fight:'candy',daily:'home',other:'other',wild:'wild',mega:'mega'};
  const HOLLOW=['candy319','ug319','casino319','breed319','trade319','mega319','pick319','team319','bloc319','candy319b','tower319','boss319','league319','story319','map319'];
  const ZOOM_KEY='pcp-game-zoom',LAYOUT_KEY='pcp-game-layout';
  let SNAP=null,DATA=null,dataWait=null;
  const B=globalThis.browser||globalThis.chrome;
  const readSnap=()=>{
    try{
      const p=B?.storage?.local?.get?.('pcpSnap');
      if(p&&p.then)p.then(o=>{if(o?.pcpSnap)SNAP=o.pcpSnap}).catch(()=>{});
    }catch(_){}
    return SNAP;
  };
  try{B?.storage?.onChanged?.addListener?.((c,a)=>{if(a==='local'&&c.pcpSnap)SNAP=c.pcpSnap.newValue||SNAP})}catch(_){}
  window.addEventListener('pcp-save-ready',readSnap);
  readSnap();

  const loadData=()=>{
    if(DATA)return Promise.resolve(DATA);
    if(dataWait)return dataWait;
    const get=n=>fetch(B.runtime.getURL('data/'+n+'.json')).then(r=>r.ok?r.json():null).catch(()=>null);
    dataWait=Promise.all(['species','farm','live','taste','bloc','story','boss','ug','mega','evo','xp','moves'].map(get)).then(([species,farm,live,taste,bloc,story,boss,ug,mega,evo,xp,moves])=>{
      DATA={species,farm,live,taste,bloc,story,boss,ug,mega,evo,xp,moves};
      try{
        const patch={};
        for(const k of ['species','farm','live','taste','bloc','story','boss','ug','mega','evo','xp','moves'])if(DATA[k])patch[k]=DATA[k];
        if(species)window.PCC?.setData?.(patch);
        if(bloc)window.PCB?.set?.(bloc);
        if(moves)window.PCB?.setMoves?.(moves);
      }catch(_){}
      return DATA;
    }).catch(()=>{dataWait=null;return DATA||{}});
    return dataWait;
  };
  loadData();

  const FOLD=new Set();
  const escHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const bjFmt=ms=>{
    if(!Number.isFinite(ms))return '时间待同步';
    try{return new Date(ms).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})}catch(_){return '时间待同步'}
  };
  const leftFmt=ms=>{
    if(!Number.isFinite(ms))return '倒计时待同步';
    const sec=Math.max(0,Math.round((ms-Date.now())/1000));
    if(sec<=0)return '现在';
    const m=Math.ceil(sec/60);
    if(m<60)return m+' 分钟';
    const h=Math.floor(m/60),mm=m%60;
    if(h<48)return h+' 小时'+(mm?mm+' 分':'');
    return Math.floor(h/24)+' 天';
  };
  function rollMegaWindows(windows,now){
    if(!windows.length)return [];
    const last=Math.max(...windows.map(w=>w.end));
    if(last>now)return windows;
    const first=Math.min(...windows.map(w=>w.start));
    const period=Math.max(7*86400000,last-first);
    let shift=0;
    while(last+shift<=now)shift+=period;
    return windows.map(w=>({...w,start:w.start+shift,end:w.end+shift,s:w.s,e:w.e}));
  }
  function ensureSkin(){
    let st=document.getElementById('pcp-native-skin321');
    if(!st){
      st=document.createElement('style');
      st.id='pcp-native-skin321';
      (document.head||document.documentElement).append(st);
    }
    const css=`
      [data-pcp].pcp-card321,[data-pcp-native-score-list]{box-sizing:border-box!important;display:block!important;width:100%!important;max-width:100%!important;grid-column:1/-1;flex:0 0 auto!important;align-self:stretch;margin:4px 0!important;padding:6px 8px!important;border-radius:8px!important;border:1px solid var(--line,#333a52)!important;background:var(--panel,#1c2030)!important;color:var(--text,#eef1f8)!important;font:600 12px/1.25 system-ui,sans-serif!important;overflow-wrap:anywhere}
      [data-pcp].pcp-card321 .pcp-kicker{display:none!important}
      [data-pcp].pcp-card321 .pcp-head{display:flex!important;align-items:center;gap:6px;min-width:0}
      [data-pcp].pcp-card321 .pcp-title{display:block!important;margin:0!important;font-size:12px!important;line-height:1.25!important;color:var(--yellow,#ffcb05)!important;flex:1 1 auto;min-width:0}
      [data-pcp].pcp-card321 .pcp-sum{margin:2px 0 0!important;color:var(--text,#eef1f8)!important;font-weight:650;font-size:11px!important;line-height:1.25!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;min-height:1.25em;max-height:1.25em}
      [data-pcp].pcp-card321 .pcp-chips{display:flex;flex-wrap:wrap;gap:3px;margin:3px 0 0}
      [data-pcp].pcp-card321 .pcp-chip{display:inline-flex;flex-direction:row;align-items:center;gap:3px;min-width:0;max-width:100%;padding:1px 5px;border-radius:6px;border:1px solid var(--line,#333a52);background:var(--panel-2,#252a3d);font-size:11px!important;line-height:1.2}
      [data-pcp].pcp-card321 .pcp-chip b{font-size:11px!important}
      [data-pcp].pcp-card321 .pcp-chip small{color:var(--muted,#9aa3b8);font-weight:600}
      [data-pcp].pcp-card321 .pcp-more{flex:none;margin:0!important;min-height:22px!important;padding:1px 6px!important;border:1px solid var(--line,#333a52);border-radius:6px;background:transparent;color:var(--text,#eef1f8);font:700 11px/1.2 system-ui,sans-serif!important}
      [data-pcp].pcp-card321 .pcp-detail{margin:3px 0 0!important;padding:0!important;border:0}
      [data-pcp].pcp-card321 .pcp-row{display:flex!important;align-items:center;gap:4px;margin:2px 0!important;font-weight:600;font-size:11px!important;line-height:1.25!important;min-width:0}
      [data-pcp].pcp-card321 .pcp-ico{width:16px;height:16px;object-fit:contain;flex:none;image-rendering:pixelated}
      [data-pcp].pcp-card321 .pcp-row span{min-width:0;font-size:11px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      #screen-trade [data-pcp=market72]{margin-right:44px;max-width:calc(100% - 48px)}
      .topbar,#topbar{flex-wrap:nowrap!important;align-items:center}
      .topbar .side-money,.side-money,#money{white-space:nowrap!important;font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}
      .topbar .tb-who,.topbar .tb-acts,.topbar .side-wallet{flex:none;min-width:0}
      #app>main,.screen,#screen-hitech{scrollbar-gutter:stable}
      [data-pcp-native-eta]::after,[data-pcp-native-score]::after,[data-pcp-native-tip]::after{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;overflow-wrap:normal!important;max-height:1.25em}
      [data-pcp=minbar]:not(.mini) [data-pcp=health220]{height:30px!important;min-height:30px!important;max-height:30px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}
      #screen-hitech{position:relative;overflow:hidden;height:100%;min-height:0;display:flex;flex-direction:column}
      #screen-hitech.active{display:flex!important;flex-direction:column!important}
      #screen-hitech:not(.active){display:none!important}
      #screen-hitech iframe[data-pcp=panel]{position:relative!important;flex:1 1 auto!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;border:0}
      #tabs .nav-grp[data-grp="hitech"] .nav-grp-in .l{overflow:visible;text-overflow:clip;white-space:nowrap;font-size:16px}
      #tabs .nav-grp[data-grp="hitech"] .nav-grp-in [data-pcp-nav]{pointer-events:auto!important;position:relative;z-index:2}
      #tabs .nav-grp.sheet,#tabs .nav-grp.sheet .nav-grp-in{z-index:2000!important}
      #tabs .nav-grp[data-grp="hitech"].sheet>.nav-grp-in{max-height:min(70dvh,calc(100dvh - 148px))!important;overflow-y:auto!important;top:auto!important}
      #side{scroll-padding-bottom:18px}
      [data-pcp=minbar]{z-index:1000}
      [data-pcp=minbar].pcp-legacy-hud{z-index:2147483647!important;opacity:1!important;visibility:visible!important;pointer-events:auto!important}
    `;
    if(st.textContent!==css)st.textContent=css;
  }
  const rowText=row=>row&&typeof row==='object'?String(row.t||''):String(row||'');
  const rowKey=row=>row&&typeof row==='object'?String(row.k||row.t||''):String(row||'');
  function uniqRows(rows){
    const seen=new Set(),out=[];
    for(const row of rows||[]){
      if(!row)continue;
      const key=rowKey(row);
      if(!key||seen.has(key))continue;
      seen.add(key);
      out.push(row);
    }
    return out;
  }
  function rowHtml(row){
    const icon=row&&typeof row==='object'&&row.icon?'<img class="pcp-ico" src="'+escHtml(row.icon)+'" alt="">':'';
    return '<div class="pcp-row">'+icon+'<span>'+escHtml(rowText(row))+'</span></div>';
  }
  function cardItems(spec){
    return uniqRows(spec.items||spec.details||spec.lines||[]);
  }
  function cardHtml(title,spec){
    const items=cardItems(spec);
    const summary=spec.summary||rowText(items[0])||'';
    const chips=(spec.chips||[]).filter(Boolean).map(c=>'<span class="pcp-chip"><b>'+escHtml(c.t||c)+'</b>'+(c.s?'<small>'+escHtml(c.s)+'</small>':'')+'</span>').join('');
    const fold=spec.fold!==false&&items.length>1;
    const open=fold&&FOLD.has(spec.key);
    const more=fold?'<button type="button" class="pcp-more" data-pcp-fold="'+escHtml(spec.key)+'" aria-expanded="'+open+'">'+(open?'收起 ▴':'展开 ▾')+'</button>':'';
    const head='<div class="pcp-head"><b class="pcp-title">'+escHtml(title)+'</b>'+more+'</div>';
    if(!fold)return head+(items.length?('<div class="pcp-detail">'+items.map(rowHtml).join('')+'</div>'):(summary?'<p class="pcp-sum">'+escHtml(summary)+'</p>':''));
    if(open)return head+'<div class="pcp-detail">'+items.map(rowHtml).join('')+'</div>'+(chips?'<div class="pcp-chips">'+chips+'</div>':'');
    return head+(summary?'<p class="pcp-sum">'+escHtml(summary)+'</p>':'');
  }
  function bindFold(card){
    const btn=card.querySelector('[data-pcp-fold]');
    if(!btn||btn.dataset.bound)return;
    btn.dataset.bound='1';
    btn.addEventListener('click',e=>{
      e.preventDefault();
      e.stopPropagation();
      const key=btn.dataset.pcpFold;
      if(FOLD.has(key))FOLD.delete(key);else FOLD.add(key);
      const pack=card._pcpSpec;
      if(pack){
        card.dataset.sig='';
        fillCard(card,pack.spec.key,pack.title,pack.spec);
      }
    });
  }
  function fillCard(el,key,title,spec){
    ensureSkin();
    el.classList.add('pcp-card321');
    el.dataset.pcp=key;
    const packed={...spec,key};
    el._pcpSpec={title,spec:packed};
    const html=cardHtml(title,packed);
    if(el.dataset.sig!==html){
      el.innerHTML=html;
      el.dataset.sig=html;
      el.dataset.details=cardItems(packed).map(rowText).join('\n');
    }
    bindFold(el);
    return el;
  }
  function specFromLines(key,title,lines,extra){
    const rows=uniqRows((extra?.items||extra?.details||lines||[]).filter(Boolean));
    const summary=extra?.summary||rows.map(rowText).filter(Boolean).slice(0,2).join(' · ')||title;
    return {summary,items:rows,chips:extra?.chips,fold:extra?.fold??rows.length>1,key};
  }
  const nativeCard=(key,title,lines,extra)=>{
    let el=document.querySelector('[data-pcp="'+key+'"]');
    if(!el){
      el=document.createElement('section');
      el.dataset.pcp=key;
    }
    return fillCard(el,key,title,specFromLines(key,title,lines,extra));
  };
  const fillExisting=(sel,title,lines)=>{
    const el=document.querySelector(sel);
    if(!el)return null;
    const text=[title].concat((lines||[]).filter(Boolean)).join(' · ');
    let row=el.querySelector(':scope > [data-pcp-fill320]');
    if(!row){
      row=document.createElement('div');
      row.dataset.pcpFill320='1';
      row.style.cssText='margin-top:4px;font-weight:700';
      el.append(row);
    }
    if(row.textContent!==text)row.textContent=text;
    return el;
  };
  const mount=(host,card)=>{if(host&&card&&card.parentElement!==host)host.prepend(card)};
  const active=id=>document.getElementById(id)?.classList.contains('active');
  const nameOf=id=>DATA?.species?.sp?.[id]?.n||window.__pcpSP?.sp?.[id]?.n||window.PCP_NAMES?.sp?.[id]||('#'+id);
  const monOf=(s,u)=>(s?.mons||[]).find(m=>String(m.u)===String(u));
  const away=m=>m&&m.w&&m.w!=='box'&&m.w!=='team';
  const teamMons=s=>(s?.team||[]).map(u=>monOf(s,u)).filter(Boolean);
  const teamLabel=s=>teamMons(s).map(m=>nameOf(m.i)+(m.s?'✨':'')+' Lv.'+m.l+(away(m)?' · 外出':'')).join(' · ');
  const dropHollow=()=>{for(const key of HOLLOW)document.querySelectorAll('[data-pcp="'+key+'"]').forEach(el=>el.remove())};
  const MEM=new Map();
  const snapKey=s=>JSON.stringify([s?.seed,s?.team,(s?.mons||[]).map(m=>[m.u,m.i,m.l,m.r,m.w,m.s]),s?.under?.next,s?.casino?.coins,s?.mega,s?.dexCaught,s?.dexShiny,s?.bloc,s?.candy]);
  const readyCombat=()=>!!(DATA?.species&&DATA?.bloc&&DATA?.moves&&DATA?.boss&&window.PCC?.bossTeam);
  const available=s=>(s?.mons||[]).filter(m=>m&&m.i&&(!m.w||m.w==='box'||m.w==='team'||m.w==='candy')&&!m.link89);
  const monLabel=m=>nameOf(m.i)+(m.s?'✨':'')+' Lv.'+(m.l||'?');
  const namesOf=(s,ids)=>(ids||[]).map(u=>monOf(s,u)).filter(Boolean).map(monLabel);
  const pct=v=>Number.isFinite(v)?(Math.round(v*1000)/10+'%'):'';
  const helperText=el=>(el?.innerText||el?.textContent||'').replace(/\s+/g,' ').trim();
  const helperReady=(el,re)=>!!(el&&re.test(helperText(el)));
  function memoSync(key,fn){
    if(MEM.has(key))return MEM.get(key);
    let v=null;try{v=fn()}catch(_){v=null}
    if(v!=null)MEM.set(key,v);return v;
  }
  function memoAsync(key,fn){
    const hit=MEM.get(key);
    if(hit&&hit.done)return hit.v;
    if(hit)return hit.v;
    const slot={done:false,v:null};
    MEM.set(key,slot);
    Promise.resolve().then(fn).then(v=>{slot.v=v;slot.done=v!=null;if(v==null)MEM.delete(key)}).catch(()=>{MEM.delete(key)});
    return null;
  }
  const SCRIPT={};
  function loadScript(name,ready){
    if(ready())return Promise.resolve();
    if(SCRIPT[name])return SCRIPT[name];
    SCRIPT[name]=new Promise((resolve,reject)=>{
      const done=()=>ready()?resolve():reject(Error(name));
      const fallback=()=>fetch(B.runtime.getURL(name)).then(r=>r.text()).then(code=>{
        try{(0,eval)(code)}catch(_){}
        done();
      }).catch(reject);
      const s=document.createElement('script');
      s.src=B.runtime.getURL(name);
      s.onload=()=>ready()?resolve():fallback();
      s.onerror=fallback;
      (document.head||document.documentElement).appendChild(s);
    }).catch(err=>{delete SCRIPT[name];throw err});
    return SCRIPT[name];
  }
  function loadCf(){
    return loadScript('cf.js',()=>!!window.PCF).then(()=>window.PCF);
  }
  function paintOwned(host,key,title,lines,extra){
    if(!host)return null;
    let card=host.querySelector('[data-pcp="'+key+'"]');
    if(!card){
      card=document.createElement('section');
      card.dataset.pcp=key;
    }
    if(card.parentElement!==host){
      if(host.id==='team-slots'||host.id==='pc-grid')host.parentElement?.insertBefore(card,host);
      else host.prepend(card);
    }
    return fillCard(card,key,title,specFromLines(key,title,lines,extra));
  }
  function bidFromZone(zone){
    const z=+zone;
    if(!z)return 0;
    if(z>9000000)return z-9000000;
    if(window.PCC?.bossIdx?.(z)>=0)return z;
    for(const id of DATA?.boss?.bosses||[]){
      if(+window.PCC?.bossZone?.(id)===z)return +id;
    }
    return 0;
  }
  function pickerBossId(pk){
    const head=pk?.querySelector?.('#evt-pick-head');
    const img=head?.querySelector?.('.evt-leg img[data-id]');
    return +img?.dataset.id||0;
  }
  function bossIdOf(root){
    const picker=root?.id==='evt-pick'||root?.classList?.contains('evt-pick')?root:root?.closest?.('#evt-pick');
    const fromPicker=pickerBossId(picker||root);
    if(fromPicker)return fromPicker;
    const mega=root?.querySelector?.('[data-mr-team]');
    if(mega?.dataset.mrTeam)return +mega.dataset.mrTeam||0;
    const elite=root?.querySelector?.('[data-lz-team]');
    if(elite?.dataset.lzTeam)return bidFromZone(elite.dataset.lzTeam);
    return 0;
  }
  function bossAdvice(s,bid,elite){
    if(!s||!bid||!readyCombat())return null;
    return memoSync('boss|'+bid+'|'+(elite?1:0)+'|'+snapKey(s),()=>{
      const sh=window.PCC.shinyCtx(s);
      const rule=(elite?window.PCC.BOSSRULE?.elite:window.PCC.BOSSRULE?.plain)||{};
      const all=(s.mons||[]).filter(m=>m&&m.i);
      const ideal=window.PCC.bossTeam(bid,all,sh,6,[],rule);
      const idealMons=(ideal?.team||[]).map(x=>x.m||x).filter(Boolean);
      const gone=idealMons.filter(away);
      const pool=gone.length?available(s):all.filter(m=>!away(m)||m.w==='team'||!m.w);
      const picked=window.PCC.bossTeam(bid,pool.length?pool:available(s),sh,6,[],rule);
      const team=(picked?.team||[]).map(x=>x.m||x).filter(Boolean);
      if(!team.length)return null;
      const win=window.PCC.bossWin(bid,team,sh,64);
      return {team,win:win&&!win.invalid?win.win:null,gone,swap:team.filter(m=>!idealMons.some(x=>String(x.u)===String(m.u)))};
    });
  }
  function recLines(s,bid,title,elite){
    if(!bid)return [title+'推荐计算中'];
    const plan=bossAdvice(s,bid,elite);
    if(!plan)return [title+'推荐计算中'];
    const lines=['推荐队 · '+plan.team.map(monLabel).join(' · ')];
    if(Number.isFinite(plan.win))lines.push('模拟胜率 '+pct(plan.win));
    if(plan.gone.length)lines.push('外出 '+plan.gone.map(m=>nameOf(m.i)).join('、')+(plan.swap.length?' · 可换 '+plan.swap.map(monLabel).join('、'):''));
    return lines;
  }
  function leagueRegionOf(root){
    const btn=root?.querySelector?.('[data-lg-team]');
    return btn?.dataset.lgTeam||'';
  }
  function leagueTierOf(s,region){
    const done=+(s?.league89?.tiers?.[region]||0);
    return Math.min(5,Math.max(1,done+1));
  }
  function leagueAdvice(s,region){
    if(!s||!region||!readyCombat()||!DATA?.story||!window.PCC?.league89)return null;
    const tier=leagueTierOf(s,region);
    return memoAsync('league|'+region+'|'+tier+'|'+snapKey(s),()=>{
      const chapters=(DATA.story.chapters||[]).filter(c=>c.league&&c.reg===region);
      const gyms=chapters.flatMap(c=>c.gyms||[]);
      if(!gyms.length)return null;
      const snap={...s,mons:(s.mons||[]).map(m=>({...m,w:(!m.w||m.w==='team'||m.w==='box')?'box':m.w}))};
      return window.PCC.league89(snap,gyms,tier,region);
    });
  }
  function leagueLines(s,region){
    const plan=leagueAdvice(s,region);
    if(plan?.team){
      const lines=['联盟推荐队 · '+namesOf(s,plan.team).join(' · ')];
      if(Number.isFinite(plan.win))lines.push('模拟胜率 '+pct(plan.win));
      return lines;
    }
    return ['联盟推荐计算中'];
  }
  function ourCard(el){
    return !!(el&&(el.classList?.contains('pcp-card321')||el.querySelector(':scope > b, :scope > .pcp-title')));
  }
  function dropOwned(root,key){
    root?.querySelectorAll('[data-pcp="'+key+'"]').forEach(el=>{if(ourCard(el))el.remove()});
  }
  function ugAdvice(s){
    if(!s||!readyCombat()||!DATA?.ug||!window.PCC?.ugBest)return null;
    const biome=s.under?.next?.[0]||Object.keys(DATA.ug.biomes||{})[0]||'flooded';
    return memoSync('ug|'+biome+'|'+snapKey(s),()=>{
      const sh=window.PCC.shinyCtx(s);
      const best=window.PCC.ugBest(biome,available(s),sh,1);
      if(!best?.team?.length)return null;
      const left=Math.max(0,(s.under?.extra||0)+(s.under?.sent!=null?0:0));
      const runs=s.under?.slots?('在途 '+(s.under.slots||[]).length+' 队'):'';
      return {biome,team:best.team,floor:best.floor,runs,left};
    });
  }
  function candyAdvice(s,type){
    if(!s||!type)return null;
    return memoAsync('candy|'+type+'|'+JSON.stringify([s?.seed,(s?.mons||[]).map(m=>[m.u,m.i,m.l,m.r,m.w,m.s,m.taste,m.b]),s?.dexShiny,s?.candy?.played,s?.candy?.runs,s?.eventTeams?.candy]),async()=>{
      await loadData();
      const F=await loadCf();
      if(!F||!DATA?.bloc||!DATA?.moves)return null;
      F.set(DATA.bloc,DATA.moves,DATA.species,DATA.evo);
      const sh=window.PCC.shinyCtx(s),shb=m=>sh.bonus(m)||0;
      const box=available(s);
      const maxDex=(F.maxDexFromSnap&&F.maxDexFromSnap(s))||721;
      const r=F.best(box,type,shb,{maxDex,quick:true,deadline:Date.now()+8000,today:F.today(),last:s.candy?.last});
      return r?{team:r.team,avg:r.avg,lo:r.lo}:null;
    });
  }
  function blocAdvice(s,bid,taste){
    if(!s||!bid||!window.PCB?.best||!DATA?.bloc)return null;
    return memoAsync('bloc|'+bid+'|'+taste+'|'+snapKey(s),()=>{
      window.PCB.set(DATA.bloc);
      if(DATA.moves)window.PCB.setMoves(DATA.moves);
      const sh=window.PCC.shinyCtx(s),shb=m=>sh.bonus(m)||0;
      const pool=window.PCB.pool?window.PCB.pool(s.mons):available(s);
      const r=window.PCB.best(+bid,taste||'atk',pool,shb,{days:4,cand:14,deadline:Date.now()+8000});
      return r?{team:(r.team||[]).map(m=>m.u||m),step:r.res?.medStep,dmg:r.res?.dmg}:null;
    });
  }
  function towerAdvice(s){
    if(!s||!window.PCT?.plan)return null;
    return memoAsync('tower|'+snapKey(s),()=>new Promise((resolve,reject)=>{
      let w;
      try{w=new Worker(B.runtime.getURL('evtworker.js'))}catch(e){reject(e);return}
      const timer=setTimeout(()=>{w.terminate();reject(Error('tower'))},15000);
      w.onerror=()=>{clearTimeout(timer);w.terminate();reject(Error('tower'))};
      w.onmessage=e=>{
        if(e.data?.t!=='done')return;
        clearTimeout(timer);w.terminate();
        if(e.data.res?.team)resolve(e.data.res);else reject(Error('tower'));
      };
      const week=window.PCT?.weekKey?.(s.lastTick||Date.now())||'';
      w.postMessage({t:'run',kind:'tower',snap:s,arg:week,pace:2.5,samples:3,training:true,deadline:Date.now()+14000,base:B.runtime.getURL('data/')});
    }));
  }
  function casinoAdvice(s){
    if(!s||!window.PCP?.casinoAnalyze)return null;
    return memoSync('casino|'+snapKey(s),()=>window.PCP.casinoAnalyze(s,{compact:true,lookahead:80}));
  }
  function giantCarry(s){
    const rows=window.PCGIANT_GLOBAL?.rows||[];
    const rank=new Map(rows.map((r,i)=>[r.id,i]));
    const shiny=(s?.mons||[]).filter(m=>m.s&&(!m.w||m.w==='box'||m.w==='candy'||m.w==='team'));
    shiny.sort((a,b)=>(rank.has(a.i)?rank.get(a.i):9999)-(rank.has(b.i)?rank.get(b.i):9999)||(b.l||0)-(a.l||0));
    return shiny[0]||null;
  }
  function pensionLines(s){
    const pen=(s?.mons||[]).filter(m=>m.w==='pension');
    if(!pen.length)return ['寄养 0 只'];
    if(!DATA?.xp||!window.PCP?.pensionEstimates)return ['寄养 '+pen.length+' 只 · 满级倒计时计算中'];
    const lines=window.PCC?.candyPlan?.(s,DATA||{},'smart')?.lines||[];
    const rows=window.PCP.pensionEstimates(s,{xp:DATA.xp,species:DATA.species,evo:DATA.evo},lines);
    return ['寄养 '+pen.length+' 只'].concat(rows.map(r=>{
      const name=nameOf(r.mon.i)+(r.mon.s?'✨':'');
      if(r.status)return name+' · '+r.status;
      if(Number.isFinite(r.ms))return name+' · 满级 '+Math.max(1,Math.ceil(r.ms/60000))+' 分钟';
      return name+' · 满级待同步';
    }));
  }
  function tradeLines(s){
    const total=DATA?.species?.sp?Object.keys(DATA.species.sp).length:0;
    const caught=(s?.dexCaught||[]).length,shiny=(s?.dexShiny||[]).length;
    if(!total)return ['图鉴统计计算中'];
    return ['已有普通 '+caught+' · 缺少 '+Math.max(0,total-caught),'已有异色 '+shiny+' · 缺少 '+Math.max(0,total-shiny)];
  }
  function megaLines(s){
    const plan=megaPlan(s);
    return plan.lines;
  }
  function megaPlan(s){
    const stones=DATA?.mega?.stones||[];
    if(!stones.length||!window.PCP?.ownCnt)return {lines:['超级石进度计算中'],summary:'超级石进度计算中',details:[],chips:[]};
    let missN=0,missS=0,next=null;
    const missing=[];
    for(const st of stones){
      const n=!!window.PCP.ownCnt(s?.mega,st.k,false),sh=!!window.PCP.ownCnt(s?.mega,st.k,true);
      if(!n)missN++;
      if(!sh)missS++;
      if(!n||!sh)missing.push({st,n,sh});
      if(!next&&(!n||!sh))next={st,n,sh};
    }
    const now=Date.now();
    const rawWindows=(DATA?.mega?.windows||[]).map(w=>({...w,start:Date.parse(String(w.s||'').replace(' ','T')+':00+08:00'),end:Date.parse(String(w.e||'').replace(' ','T')+':00+08:00')})).filter(w=>Number.isFinite(w.start)&&Number.isFinite(w.end));
    const windows=rollMegaWindows(rawWindows,now);
    const stoneZh=next?(next.st.zh||next.st.megaZh||''):'';
    const upcoming=windows.filter(w=>w.end>now).sort((a,b)=>a.start-b.start);
    const nextWin=(stoneZh?upcoming.find(w=>(w.st||[]).includes(stoneZh)):null)||upcoming[0];
    const nextName=next?(next.st.megaZh||next.st.zh||next.st.k):'';
    const when=nextWin?(nextWin.start<=now?'现在进行中 · 至 '+bjFmt(nextWin.end)+' · 还剩 '+leftFmt(nextWin.end):'下次 '+bjFmt(nextWin.start)+' · '+leftFmt(nextWin.start)+' 后'):'下次上班时间待同步';
    const summary=next?('缺普通 '+missN+' · 缺异色 '+missS+' · 接下来 '+nextName+' · '+when):'普通和异色超级石已齐';
    const lines=['缺普通 '+missN+' · 缺异色 '+missS];
    const details=missing.slice(0,12).map(x=>(x.st.megaZh||x.st.zh||x.st.k)+' · '+(x.n?'缺异色':'缺普通')+(x.st.src?.[0]?' · '+x.st.src[0]:''));
    if(nextWin)details.unshift((nextWin.st||[]).join('、')+' · '+((nextWin.ch||'')+' · ')+bjFmt(nextWin.start)+' 至 '+bjFmt(nextWin.end));
    upcoming.slice(0,8).forEach(w=>details.push((w.st||[]).join('、')+' · '+(w.ch||'')+' · '+bjFmt(w.start)+' · '+leftFmt(w.start)));
    return {lines,summary,details,chips:missing.slice(0,4).map(x=>({t:x.st.megaZh||x.st.zh,s:x.n?'缺异色':'缺普通'}))};
  }

  let openingPlanner=false,navTab='best';
  function phoneNav(){
    const mode=readLayout();
    if(mode==='phone')return true;
    if(mode==='tablet')return false;
    try{return window.matchMedia('(max-width: 640px)').matches}catch(_){return window.innerWidth<=640}
  }
  function readNavOpen(){
    try{return JSON.parse(localStorage.getItem(NAV_KEY)||'{}')||{}}catch(_){return {}}
  }
  function writeNavOpen(map){
    try{localStorage.setItem(NAV_KEY,JSON.stringify(map))}catch(_){}
  }
  function hitechGrp(){return document.querySelector('#tabs .nav-grp[data-grp="hitech"]')}
  function iconHtml(screen){
    const src=document.querySelector('#tabs [data-screen="'+screen+'"] .ic')||document.querySelector('#tabs [data-screen="pokedex"] .ic')||document.querySelector('#tabs .nav-grp[data-grp="collection"] .ic')||document.querySelector('#tabs .ic');
    return src?src.outerHTML:'<span class="ic"></span>';
  }
  function navBtn(id,label,screen){
    const b=document.createElement('button');
    b.type='button';
    b.dataset.pcpNav=id;
    b.innerHTML=iconHtml(screen)+'<span class="l">'+label+'</span>';
    b.setAttribute('aria-label',label);
    return b;
  }
  function restoreFriendsIfMoved(){
    const friends=document.querySelector('#tabs [data-screen="friends"]');
    const grp=hitechGrp();
    if(friends&&grp&&grp.contains(friends))grp.before(friends);
  }
  function hitechScreen(){return document.getElementById('screen-hitech')}
  function ensureHiTechScreen(){
    let screen=hitechScreen();
    if(screen)return screen;
    const main=document.querySelector('main')||document.getElementById('app');
    if(!main)return null;
    screen=document.createElement('section');
    screen.className='screen';
    screen.id='screen-hitech';
    main.append(screen);
    return screen;
  }
  function closeSheets(except){
    document.querySelectorAll('#tabs .nav-grp.sheet').forEach(el=>{if(el!==except)el.classList.remove('sheet')});
  }
  let navWasOpen=false;
  function revealNavItem(btn){
    if(!btn)return;
    try{btn.scrollIntoView({block:'end',inline:'nearest'})}catch(_){}
    const side=document.getElementById('side');
    if(side){
      const box=btn.getBoundingClientRect(),host=side.getBoundingClientRect();
      if(box.bottom>host.bottom-8)side.scrollTop+=box.bottom-host.bottom+20;
      if(box.top<host.top+8)side.scrollTop-=host.top-box.top+20;
    }
    const inn=btn.closest('.nav-grp-in');
    if(inn&&inn.scrollHeight>inn.clientHeight+2){
      const box=btn.getBoundingClientRect(),host=inn.getBoundingClientRect();
      if(box.bottom>host.bottom-4)inn.scrollTop+=box.bottom-host.bottom+12;
    }
  }
  function syncNavGrp(){
    const grp=hitechGrp();
    if(!grp)return;
    const phone=phoneNav();
    const open=phone?grp.classList.contains('sheet'):!!readNavOpen().hitech;
    if(phone)grp.classList.remove('open');
    else{
      grp.classList.remove('sheet');
      grp.classList.toggle('open',open);
    }
    const head=grp.querySelector('.nav-grp-h');
    const inn=grp.querySelector('.nav-grp-in');
    const childActive=!!grp.querySelector('.nav-grp-in [data-pcp-nav].active, .nav-grp-in [data-pcp-legacy].active')||!!hitechScreen()?.classList.contains('active');
    if(head){
      head.setAttribute('aria-expanded',String(open));
      head.classList.toggle('active',childActive&&(phone||!open));
    }
    if(inn)inn.inert=!open;
    paintHudToggle();
    try{window.__pcpHudYield?.(!!document.querySelector('#tabs .nav-grp.sheet'))}catch(_){}
    paintNavActive();
    if(open&&!navWasOpen)revealNavItem(grp.querySelector('[data-pcp-nav="other"]'));
    navWasOpen=open;
  }
  function paintNavActive(){
    const grp=hitechGrp();
    if(!grp)return;
    const hub=HUB[navTab]||navTab;
    const on=!!hitechScreen()?.classList.contains('active');
    grp.querySelectorAll('.nav-grp-in [data-pcp-nav]').forEach(btn=>btn.classList.toggle('active',on&&btn.dataset.pcpNav===hub));
    if(on)document.querySelectorAll('#tabs [data-screen].active').forEach(btn=>btn.classList.remove('active'));
  }
  function mountNav(){
    const tabs=document.getElementById('tabs');
    if(!tabs)return;
    restoreFriendsIfMoved();
    ensureHiTechScreen();
    let grp=hitechGrp();
    if(!grp){
      grp=document.createElement('div');
      grp.className='nav-grp';
      grp.dataset.grp='hitech';
      const ic=iconHtml('pokedex');
      grp.innerHTML='<button class="nav-grp-h" type="button" aria-expanded="false" aria-controls="nav-grp-hitech">'+ic+'<span class="l">'+LABEL+'</span><span class="nav-chev" aria-hidden="true"></span></button><div class="nav-grp-in" id="nav-grp-hitech" inert><div><span class="nav-grp-t">'+LABEL+'</span></div></div>';
      const friends=tabs.querySelector(':scope > [data-screen="friends"]');
      const shop=tabs.querySelector(':scope > [data-screen="shop"]');
      const event=tabs.querySelector(':scope > [data-screen="event"]');
      (shop||friends||event||tabs.lastElementChild)?.after(grp);
      if(!grp.parentElement)tabs.append(grp);
    }
    const box=grp.querySelector('.nav-grp-in > div');
    if(!box)return;
    if(!grp.querySelector('.nav-grp-h'))return;
    box.querySelectorAll('[data-pcp-nav],[data-pcp-legacy],[data-pcp-hud]').forEach(btn=>{
      if(btn.dataset.pcpNav&&NAV_ITEMS.some(([id])=>id===btn.dataset.pcpNav))return;
      btn.remove();
    });
    for(const [id,label,screen] of NAV_ITEMS){
      let btn=box.querySelector('[data-pcp-nav="'+id+'"]');
      if(!btn){
        btn=navBtn(id,label,screen);
        box.append(btn);
      }
      const lab=btn.querySelector('.l');
      if(lab&&lab.textContent!==label)lab.textContent=label;
      if(btn.getAttribute('aria-label')!==label)btn.setAttribute('aria-label',label);
    }
    const want=NAV_ITEMS.map(([id])=>box.querySelector('[data-pcp-nav="'+id+'"]')).filter(Boolean);
    const cur=[...box.children].filter(el=>el.matches?.('[data-pcp-nav]'));
    if(want.length!==cur.length||want.some((el,i)=>el!==cur[i]))want.forEach(el=>box.append(el));
    mountHudToggle(tabs,grp);
    bindNav(grp);
    syncNavGrp();
  }
  function mountHudToggle(tabs,grp){
    let btn=tabs.querySelector(':scope > [data-pcp-hud]');
    if(!btn){
      btn=document.createElement('button');
      btn.type='button';
      btn.dataset.pcpHud='1';
      btn.innerHTML=iconHtml('adventure')+'<span class="l">悬浮条</span><span class="pcp-hud-dot" aria-hidden="true"></span>';
    }
    if(btn.nextElementSibling!==grp)grp.before(btn);
    if(!btn.dataset.pcpBound){
      btn.dataset.pcpBound='1';
      btn.addEventListener('click',e=>{
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const hidden=!window.__pcpHudHidden?.();
        try{window.__pcpHudSetHidden?.(hidden)}catch(_){}
        if(!hidden){
          try{window.__pcpSetMini?.(false)}catch(_){}
          try{window.__pcpHudRaise?.(false)}catch(_){}
          try{window.__pcpBarRefresh?.()}catch(_){}
        }
        paintHudToggle();
      },true);
    }
    paintHudToggle();
  }
  function paintHudToggle(){
    const btn=document.querySelector('#tabs > [data-pcp-hud]');
    if(!btn)return;
    const on=!window.__pcpHudHidden?.();
    btn.classList.toggle('active',on);
    btn.setAttribute('aria-pressed',String(on));
    btn.setAttribute('aria-label',on?'隐藏悬浮条':'显示悬浮条');
    const lab=btn.querySelector('.l');
    if(lab)lab.textContent='悬浮条';
  }
  function bindNav(grp){
    let head=grp.querySelector('.nav-grp-h');
    if(head&&!head.dataset.pcpBound){
      const clean=head.cloneNode(true);
      clean.dataset.pcpBound='1';
      head.replaceWith(clean);
      head=clean;
      const toggle=e=>{
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        if(phoneNav()){
          const on=grp.classList.contains('sheet');
          closeSheets();
          grp.classList.toggle('sheet',!on);
        }else{
          const map=readNavOpen();
          map.hitech=!map.hitech;
          writeNavOpen(map);
        }
        syncNavGrp();
      };
      head.addEventListener('click',toggle,true);
    }
    grp.querySelectorAll('[data-pcp-nav]').forEach(btn=>{
      if(btn.dataset.pcpBound)return;
      btn.dataset.pcpBound='1';
      btn.addEventListener('click',e=>{
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        revealNavItem(btn);
        openPlannerTab(btn.dataset.pcpNav);
      },true);
    });
  }
  function relabel(){mountNav()}
  function panel(){return document.querySelector('iframe[data-pcp=panel]')}
  function hideHiTech(){
    const screen=hitechScreen();
    if(screen)screen.classList.remove('active');
    if(!document.querySelector('.screen.active')){
      document.getElementById('screen-adventure')?.classList.add('active');
      document.querySelector('#tabs [data-screen="adventure"]')?.classList.add('active');
    }
    if(!window.__pcpLegacy319&&window.__pcpIsOpen?.()&&document.querySelector('iframe[data-pcp=panel][data-native="1"]')){
      try{(window.__pcpClosePanel||window.__pcpCloseForPause)?.()}catch(_){}
    }
    paintNavActive();
  }
  function showHiTech(){
    window.__pcpLegacy319=0;
    const screen=ensureHiTechScreen();
    if(!screen)return;
    document.querySelectorAll('.screen.active').forEach(el=>{if(el!==screen)el.classList.remove('active')});
    screen.classList.add('active');
    paintNavActive();
  }
  function phoneBottomBar(){
    const tabs=document.getElementById('tabs');
    if(!tabs)return 0;
    const box=tabs.getBoundingClientRect();
    const vw=window.innerWidth||0,vh=window.innerHeight||0;
    if(box.height>0&&box.width>=vw*0.7&&box.top>vh*0.45)return box.top;
    return 0;
  }
  function fillHiTech(screen){
    if(!screen)return;
    const top=Math.max(0,Math.round(screen.getBoundingClientRect().top||0));
    let bottom=window.innerHeight||0;
    const bar=phoneBottomBar();
    if(bar)bottom=Math.min(bottom,bar);
    const h=Math.max(240,Math.round(bottom-top));
    const next={position:'relative',display:'flex',flexDirection:'column',height:h+'px',minHeight:'0',maxHeight:h+'px',overflow:'hidden',paddingTop:'0px',boxSizing:'border-box'};
    for(const [k,v] of Object.entries(next))if(screen.style[k]!==v)screen.style[k]=v;
  }
  let lastHudPad=-1,lastPadFrame=null;
  function dock(){
    const screen=ensureHiTechScreen();
    if(!screen)return;
    fillHiTech(screen);
    const fr=panel();
    if(fr&&fr.parentElement!==screen)screen.append(fr);
    if(fr){
      fr.dataset.native='1';
      const next={display:'block',position:'relative',flex:'1 1 auto',left:'auto',right:'auto',top:'auto',bottom:'auto',width:'100%',height:'100%',minHeight:'0',maxHeight:'100%',zIndex:'2',border:'0',background:'transparent'};
      for(const [k,v] of Object.entries(next))if(fr.style[k]!==v)fr.style[k]=v;
      const hud=document.querySelector('[data-pcp=minbar]');
      let pad=0;
      if(hud&&!window.__pcpHudHidden?.()&&getComputedStyle(hud).display!=='none'){
        const hr=hud.getBoundingClientRect(),frr=fr.getBoundingClientRect();
        const overlapsX=hr.width>0&&hr.height>0&&hr.right>frr.left+4&&hr.left<frr.right-4;
        const overlapsTop=overlapsX&&hr.top<frr.top+80&&hr.bottom>frr.top;
        pad=overlapsTop?Math.min(140,Math.max(0,Math.round(hr.bottom-(frr.top+46)+6))):0;
      }
      if(pad!==lastHudPad||fr!==lastPadFrame){
        lastHudPad=pad;lastPadFrame=fr;
        try{fr.contentWindow?.postMessage({pcp:'hitech-hudpad',pad,tk:window.PCP_TK},'*')}catch(_){}
      }
      if(fr.dataset.padBound!=='1'){
        fr.dataset.padBound='1';
        fr.addEventListener('load',()=>{lastHudPad=-1;dock()});
      }
    }
  }
  function jumpPlanner(to){
    if(!to)return;
    navTab=String(to).split(':')[0]||navTab;
    window.__pcpOpenJump=to;
    const send=()=>{try{panel()?.contentWindow?.postMessage({pcp:'jump',to,tk:window.PCP_TK},'*')}catch(_){}};
    send();
    setTimeout(send,400);
  }
  function openHiTech(jump){
    openingPlanner=true;
    relabel();
    if(jump)window.__pcpOpenJump=jump;
    showHiTech();
    window.__pcpOpenNative319?.(true);
    dock();
    if(jump)jumpPlanner(jump);
    openingPlanner=false;
    if(phoneNav())closeSheets();
    syncNavGrp();
  }
  function openPlannerTab(tab){
    navTab=tab||'plan';
    openHiTech(HUBJUMP[navTab]||navTab);
  }
  function restoreOriginalHud(){
    try{window.__pcpHudSetHidden?.(false)}catch(_){}
    try{window.__pcpSetMini?.(false)}catch(_){}
    try{window.__pcpHudRaise?.(true)}catch(_){}
    try{window.__pcpBarRefresh?.()}catch(_){}
    paintHudToggle();
  }
  function openLegacy(){
    window.__pcpLegacy319=1;
    hideHiTech();
    restoreOriginalHud();
    try{window.__pcpOpenLegacy319?.(true)}catch(_){}
    restoreOriginalHud();
  }

  const clampZoom=n=>Math.min(140,Math.max(70,Math.round(Number(n)||100)));
  const readZoom=()=>{try{return clampZoom(localStorage.getItem(ZOOM_KEY)||100)}catch(_){return 100}};
  const readLayout=()=>{try{const v=localStorage.getItem(LAYOUT_KEY);return v==='tablet'||v==='phone'?v:'auto'}catch(_){return 'auto'}};
  const LAYOUT_ORIG=new Map();
  function walk(rules,fn){for(const r of rules){if(r.type===4)fn(r);if(r.cssRules)try{walk(r.cssRules,fn)}catch(_){}}}
  function restoreLayoutCss(){
    for(const [r,orig] of LAYOUT_ORIG){try{if(r.media.mediaText!==orig)r.media.mediaText=orig}catch(_){}}
    LAYOUT_ORIG.clear();
  }
  function forceQuery(orig,mode){
    return orig.replace(/\(\s*(min|max)-width\s*:\s*([0-9.]+)(px|em|rem)\s*\)/gi,(all,m,n,u)=>{
      const wantPhone=mode==='phone';
      const isMax=m.toLowerCase()==='max';
      const match=wantPhone?isMax:!isMax;
      return match?'(min-width: 0px)':'(max-width: 0px)';
    });
  }
  function applyLayoutCss(mode){
    restoreLayoutCss();
    if(mode==='auto')return;
    for(const sh of document.styleSheets){
      let rules;try{rules=sh.cssRules}catch(_){continue}
      if(!rules)continue;
      walk(rules,r=>{
        const orig=LAYOUT_ORIG.has(r)?LAYOUT_ORIG.get(r):r.media.mediaText;
        if(!/(min|max)-width/i.test(orig))return;
        if(!LAYOUT_ORIG.has(r))LAYOUT_ORIG.set(r,orig);
        const nt=forceQuery(orig,mode);
        if(r.media.mediaText!==nt)try{r.media.mediaText=nt}catch(_){}
      });
    }
  }
  const nativeMatchMedia=window.matchMedia.bind(window);
  let layoutMode='auto';
  window.matchMedia=query=>{
    const q=String(query||'');
    if(layoutMode!=='auto'&&/(?:max|min)-width\s*:\s*6(?:39|40|41)px/i.test(q)){
      const phone=layoutMode==='phone';
      const max=/max-width/i.test(q);
      const matches=phone?max:!max;
      const mql=nativeMatchMedia(q);
      try{Object.defineProperty(mql,'matches',{configurable:true,get:()=>matches})}catch(_){}
      return mql;
    }
    return nativeMatchMedia(q);
  };
  function applyZoom(n){
    const z=clampZoom(n);
    try{localStorage.setItem(ZOOM_KEY,String(z))}catch(_){}
    document.documentElement.style.zoom=z===100?'':(z+'%');
    document.documentElement.dataset.pcpZoom=String(z);
    paintUiChrome();
    return z;
  }
  function applyLayout(mode){
    layoutMode=mode==='tablet'||mode==='phone'?mode:'auto';
    try{localStorage.setItem(LAYOUT_KEY,layoutMode)}catch(_){}
    document.documentElement.dataset.pcpLayout=layoutMode;
    applyLayoutCss(layoutMode);
    try{window.dispatchEvent(new Event('resize'))}catch(_){}
    paintUiChrome();
    syncNavGrp();
    return layoutMode;
  }
  function bumpZoom(delta){
    const cur=readZoom();
    return applyZoom(delta?cur+delta:100);
  }
  function paintUiChrome(){
    const z=readZoom(),mode=readLayout();
    const mini=document.querySelector('[data-pcp=game-ui320]');
    if(mini){
      const val=mini.querySelector('[data-game-zoom-val]');
      if(val)val.textContent=z+'%';
      mini.querySelectorAll('[data-game-layout]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gameLayout===mode||(mode==='auto'&&b.dataset.gameLayout==='auto'))));
    }
    const uiSig=z+'|'+mode;
    if(paintUiChrome.sig!==uiSig){
      paintUiChrome.sig=uiSig;
      try{
        panel()?.contentWindow?.postMessage({pcp:'hitech-ui',zoom:z,layout:mode,tk:window.PCP_TK},'*');
      }catch(_){}
    }
  }
  function mountMini(){
    document.querySelectorAll('[data-pcp=game-ui320]').forEach(el=>el.remove());
  }

  function candyLines(s){
    try{return window.PCC?.candyPlan?.(s,DATA||window.PCC._data||{},'smart')?.lines||window.PCC?.smartCandyLines?.(s)}catch(_){return null}
  }
  function paintCandyDetail(){
    const card=document.querySelector('#modal-root .mon-modal .mon-card');
    const candies=card?.querySelector('.dc-sec.dc-xp .dc-candies');
    if(!card||!candies)return;
    const green=card.querySelector('[data-pcp=candy-green]');
    const s=SNAP;
    const lines=candyLines(s);
    const rankTxt=(card.querySelector('.dc-hero .rk-n')?.textContent||'').trim();
    const rank={I:1,II:2,III:3,IV:4,V:5}[rankTxt]||0;
    const line=Array.isArray(lines)?lines[rank]:null;
    const text=line!=null?('智能糖线 · '+rank+' 阶 '+line+' 级起喂'):'';
    if(green){
      if(text&&!green.textContent.includes('智能糖线')){
        const row=document.createElement('div');
        row.dataset.pcpSmart320='1';
        row.textContent=text;
        green.append(row);
      }
      return;
    }
    if(!text)return;
    const badge=nativeCard('candy-green','规划 · 喂糖',[text]);
    if(badge.previousElementSibling!==candies)candies.after(badge);
  }
  function trainList(s){
    const skip=m=>{try{return !!window.PCC?.cultivationRankSkip?.(m)}catch(_){return (+m.r||0)>=5&&(+m.l||0)>=100}};
    const pool=(s?.mons||[]).filter(m=>!skip(m));
    let ranked=pool;
    try{
      if(window.PCC?.scoreIndex&&window.PCGIANT_GLOBAL){
        const index=window.PCC.scoreIndex(window.PCGIANT_GLOBAL);
        const {scores}=index(pool,window.PCC.shinyCtx(s),true);
        ranked=pool.map(m=>({m,v:scores.get(m.u)})).filter(x=>x.v).sort((a,b)=>(b.v.training||0)-(a.v.training||0)).map(x=>x.m);
      }else{
        ranked=pool.slice().sort((a,b)=>(a.r||0)-(b.r||0)||(a.l||0)-(b.l||0));
      }
    }catch(_){
      ranked=pool.slice().sort((a,b)=>(a.r||0)-(b.r||0)||(a.l||0)-(b.l||0));
    }
    return ranked.slice(0,5);
  }
  function sprOf(m){
    return 'https://pokecatch-online.app/assets/pokemon/'+(m?.s?'shiny/':'')+(m?.i||0)+'.png';
  }
  function greenEtaText(hours){
    if(!Number.isFinite(hours))return '时间待同步';
    const mm=Math.max(0,Math.round(hours*60));
    if(mm<1)return '约不到1分';
    const hh=Math.floor(mm/60),m2=mm%60;
    return '约'+(hh?(m2?hh+'小时'+m2+'分':hh+'小时'):m2+'分');
  }
  function greenHours(m,line,slot){
    const lv=(window.__pcpLv?.list||[]).find(x=>String(x.uid)===String(m.u));
    if(lv?.green?.done||(+m.l||0)>=line)return 0;
    if(Number.isFinite(lv?.green?.h))return lv.green.h;
    try{
      const farm=window.PCC?.storyBestFarm?.(SNAP,DATA?.farm,DATA?.live)?.[0];
      if(!farm?.xpPerHour||!window.PCC?.xpTo)return null;
      const xp=window.PCC.xpTo(m,line,window.PCC.regionXpMult?.(farm.reg)||1);
      const sm=(DATA?.xp?.slot_mult||[1.1,1.02081,1.006,1,1,1])[slot]||1;
      return xp/Math.max(1,farm.xpPerHour*sm);
    }catch(_){return null}
  }
  function greenLineItems(s){
    let lines=null;
    try{lines=window.PCC?.candyPlan?.(s,DATA||window.PCC._data||{},'smart')?.lines}catch(_){}
    if(!Array.isArray(lines))lines=[98,91,85,79,73,67];
    const seen=new Set();
    const team=[];
    for(const u of s?.team||[]){
      if(seen.has(String(u)))continue;
      seen.add(String(u));
      const m=(s.mons||[]).find(x=>String(x.u)===String(u));
      if(m)team.push(m);
    }
    return team.map((m,slot)=>{
      const line=lines[m.r];
      const name=nameOf(m.i)+(m.s?'✨':'');
      const icon=sprOf(m);
      if(line==null)return {k:String(m.u),icon,t:name+' · 本阶不用喂到绿线',name,done:true,hours:0,l:m.l,line:null};
      const hours=greenHours(m,line,slot);
      const done=(+m.l||0)>=line||hours===0;
      const eta=done?'已达绿线':greenEtaText(hours);
      const t=done?name+' 已达绿线':name+' Lv.'+(m.l||'?')+'→'+line+' · '+eta;
      return {k:String(m.u),icon,t,name,done,hours,l:m.l,line,eta};
    });
  }
  function paintGreenCard(screen,key){
    const s=SNAP;if(!screen||!s)return;
    const items=greenLineItems(s);
    const pending=items.filter(x=>!x.done);
    const ready=items.filter(x=>x.done).length;
    const nearest=pending.slice().sort((a,b)=>(a.hours??1e9)-(b.hours??1e9))[0];
    const summary=nearest
      ?('绿线最近：'+nearest.name+' Lv.'+(nearest.l||'?')+'→'+nearest.line+' · '+nearest.eta+(ready?' · 已达'+ready+'只':''))
      :(items.length?('已达绿线 '+ready+'只'):'队伍还没同步');
    let card=screen.querySelector('[data-pcp="'+key+'"]');
    if(!card){
      card=document.createElement('section');
      card.dataset.pcp=key;
    }
    card.removeAttribute('data-pcp-native-score');
    card.removeAttribute('data-pcp-native-score-list');
    fillCard(card,key,'还有多久到绿线',{
      summary,
      items,
      fold:items.length>1
    });
    return card;
  }
  function paintTeam(){
    if(!active('screen-team'))return;
    const screen=document.getElementById('screen-team');
    const slots=screen?.querySelector('#team-slots');
    const s=SNAP;if(!s||!screen)return;
    document.querySelectorAll('[data-pcp=native-train320]').forEach(el=>{if(el.isConnected)el.remove()});
    const card=paintGreenCard(screen,'team-train321');
    if(!card)return;
    if(slots){
      if(card.nextElementSibling!==slots)slots.after(card);
    }else if(card.parentElement!==screen)screen.append(card);
    screen.querySelectorAll('[data-pcp=team-eta-fold],[data-pcp=team-eta]').forEach(el=>{
      if(el.hidden)el.hidden=false;
    });
  }
  function paintAdventureGreen(){
    if(!active('screen-adventure'))return;
    const screen=document.getElementById('screen-adventure');
    if(!screen)return;
    const card=paintGreenCard(screen,'adv-green321');
    if(!card)return;
    const bag=screen.querySelector('.bag-panel,#bag-root,.adv-bag,[data-bag]');
    if(bag){
      if(card.previousElementSibling!==bag)bag.after(card);
    }else if(card.parentElement!==screen)screen.append(card);
  }
  function paintPension(){
    if(!active('screen-pension'))return;
    const host=document.querySelector('#screen-pension .pen-panel')||document.getElementById('screen-pension');
    const s=SNAP;if(!host)return;
    const eggs=Array.isArray(s?.eggs)?s.eggs:[];
    const now=Date.now();
    const eggLine=eggs.length?eggs.map(e=>{
      const left=Number(e.hatchAt)>0?Math.max(0,e.hatchAt-now):null;
      const name=nameOf(e.id||0);
      return name+' · '+(left==null?'待同步':left<=0?'可领取':Math.ceil(left/60000)+' 分钟');
    }).join('；'):'饲育屋没有蛋';
    const lines=pensionLines(s).concat([eggLine]);
    const nextEgg=eggs.slice().sort((a,b)=>(+a.hatchAt||0)-(+b.hatchAt||0))[0];
    const eggWhen=nextEgg?(Number(nextEgg.hatchAt)>0?(nextEgg.hatchAt<=now?'可领取':bjFmt(nextEgg.hatchAt)+' · '+leftFmt(nextEgg.hatchAt)):'待同步'):'没有蛋';
    const summary='接下来 '+((s?.mons||[]).filter(m=>m.w==='pension').length)+' 只寄养 · 下一颗蛋 '+eggWhen;
    const eta=document.querySelector('[data-pcp=pension-eta]');
    const eggBox=document.querySelector('[data-pcp=eggs171]');
    if(eggBox){
      eggBox.hidden=false;
      eggBox.style.removeProperty('display');
    }
    if(eta){
      eta.hidden=false;
      eta.style.removeProperty('display');
      if(!helperReady(eta,/满级|已满级|家族糖|下一颗蛋|寄养/)){
        fillCard(eta,'pension-eta','饲育屋',{summary,items:lines,fold:lines.length>1});
      }
    }else mount(host,nativeCard('pension-eta','饲育屋',lines,{summary,items:lines,fold:lines.length>1}));
  }
  function paintMap(){
    if(!active('screen-map'))return;
    const screen=document.getElementById('screen-map');
    const s=SNAP;
    let farm='最快练级待同步';
    try{
      const best=window.PCC?.storyBestFarm?.(s,DATA?.farm,DATA?.live)?.[0];
      if(best?.place)farm='最快练级 · '+best.place;
      else if(s?.story?.unlocked>=101||s?.adv?.unlocked>=83)farm='最快练级 · 巨人洞窟';
    }catch(_){}
    let giant='巨人洞窟一拖五待同步';
    try{
      const carry=giantCarry(s);
      if(carry)giant='一拖五 · 车头 '+nameOf(carry.i)+'✨ Lv.'+carry.l;
    }catch(_){}
    const lines=[farm,giant];
    mount(screen,nativeCard('map-train320','练级',lines));
    const region=leagueRegionOf(screen);
    if(region){
      const host=screen.querySelector('[data-lg-team]')?.closest('.lz-team,.mp-det,.lg-elite')||screen;
      const exist=screen.querySelector('[data-pcp=bosstip],[data-pcp=league-plan320]');
      if(exist&&!ourCard(exist)&&helperReady(exist,/推荐队|胜率/)){}
      else paintOwned(host,'league-plan320','联盟备战',leagueLines(s,region));
    }else dropOwned(screen,'league-plan320');
    paintElite(screen,s);
  }
  function paintElite(root,s){
    if(!root||!s)return;
    const btn=root.querySelector('[data-lz-team]');
    if(!btn)return;
    const bid=bidFromZone(btn.dataset.lzTeam);
    const elite=btn.hasAttribute('data-lz-tier')||true;
    const exist=root.querySelector('[data-pcp=prep304],[data-pcp=bosstip]');
    if(exist&&!ourCard(exist)&&helperReady(exist,/胜率|推荐队|换队/))return;
    const host=btn.closest('.lz-team,.mp-det,.pg-info')||root;
    paintOwned(host,'prep304','首领备战',recLines(s,bid,'首领',elite));
  }
  function paintTower(root){
    const s=SNAP;if(!root||!s)return;
    const exist=root.querySelector('[data-pcp=tower-advice]');
    if(helperReady(exist,/开局可选|预计 \d+ 层/)&&!/计算中/.test(helperText(exist)))return;
    const plan=towerAdvice(s);
    const lines=plan?.team?['推荐队 · '+plan.team.map(x=>typeof x==='object'?monLabel(x):((monOf(s,x)&&monLabel(monOf(s,x)))||x)).join(' · '),'预计 '+Math.round(plan.floor||0)+' 层']:['对战塔推荐计算中'];
    if(exist&&helperReady(exist,/开局可选/))fillExisting('[data-pcp=tower-advice]','对战塔推荐',lines);
    else paintOwned(root.querySelector('#tower-root')||root,'tower-advice','对战塔',lines);
  }
  function paintPrep(){
    const s=SNAP;if(!s)return;
    const raid=document.querySelector('#screen-raid.active #raid-root,#screen-raid.active');
    if(raid){
      const mega=raid.querySelector('[data-mr-team]');
      const hub=!!raid.querySelector('.rh-hb,[data-raid-draw]')&&!mega&&!raid.querySelector('[data-lz-team]');
      if(hub){
        dropOwned(raid,'prep304');
        dropOwned(raid,'raid8');
      }else if(mega){
        const bid=+mega.dataset.mrTeam||0;
        const prep=raid.querySelector('[data-pcp=prep304]');
        if(prep&&!ourCard(prep)&&helperReady(prep,/胜率|推荐|换队/)){}
        else paintOwned(raid,'prep304','首领备战',recLines(s,bid,'首领',true));
      }else{
        dropOwned(raid,'prep304');
        dropOwned(raid,'raid8');
      }
      paintElite(raid,s);
      if(raid.querySelector('.cr-hero,.cr-type,[data-cr-team]')){
        const candy=raid.querySelector('[data-pcp=cf224]');
        if(!helperReady(candy,/推荐队|平均|保守/)||/计算中/.test(helperText(candy))){
          const type=raid.querySelector('.cr-type .type[data-type],.cr-hero .type[data-type],[data-type]')?.dataset.type||s.candy?.last?.type||'fire';
          const plan=candyAdvice(s,type);
          const lines=plan?.team?['推荐队 · '+namesOf(s,plan.team).join(' · '),Number.isFinite(plan.avg)?'平均 '+plan.avg.toFixed(1)+' 层':'']:['糖厂推荐计算中'];
          if(candy&&helperReady(candy,/平均|保守/)&&!candy.querySelector('b'))fillExisting('#screen-raid [data-pcp=cf224]','糖厂推荐',lines);
          else paintOwned(raid.querySelector('.cr-body,.cr')||raid,'cf224','糖果工厂',lines);
        }
      }
      if(raid.querySelector('.bb-boss,[data-bb-team]')){
        const fold=raid.querySelector('[data-pcp=training-fold],[data-pcp=bloc-plan320]');
        if(!helperReady(fold,/推荐队|档/)||/计算中/.test(helperText(fold))){
          const bidB=+(raid.querySelector('.bb-boss,[data-bb-team]')?.dataset.boss||raid.querySelector('[data-bb-team]')?.dataset.bbTeam||71);
          const plan=blocAdvice(s,bidB,s.bloc?.last?.taste||'atk');
          const lines=plan?.team?['推荐队 · '+namesOf(s,plan.team).join(' · ')+(Number.isFinite(plan.step)?' · 预计 '+plan.step+' 档':'')]:['方块推荐计算中'];
          if(fold&&fold.dataset.pcp==='training-fold')fillExisting('#screen-raid [data-pcp=training-fold]','方块推荐',lines);
          else paintOwned(raid,'bloc-plan320','宝可方块',lines);
        }
      }
      if(raid.querySelector('#tower-root,.tw-body'))paintTower(raid);
    }
    const towerScreen=document.querySelector('#screen-tower.active');
    if(towerScreen)paintTower(towerScreen);
    if(active('screen-adventure')){paintElite(document.getElementById('screen-adventure'),s);paintAdventureGreen()}
    const pick=document.querySelector('#evt-pick.open,.evt-pick.open,#evt-pick.open');
    if(pick){
      const host=pick.querySelector('#evt-pick-head,.evt-pick,.team-panel,.map-region')||pick;
      const exist=pick.querySelector('[data-pcp=prep304],[data-pcp=raid8],[data-pcp=bosstip],[data-pcp=league-plan320]');
      const bid=pickerBossId(pick);
      const head=(pick.querySelector('#evt-pick-head h2')?.textContent||'')+(pick.querySelector('#evt-pick-head')?.textContent||'');
      const leaguePick=/联盟|精英|League|Ligue|Maître/i.test(head);
      if(leaguePick){
        const region=leagueRegionOf(document.getElementById('screen-map'))||s.league89?.active||'';
        if(exist&&!ourCard(exist)&&helperReady(exist,/推荐队|胜率/)){}
        else paintOwned(host,'league-plan320','联盟备战',leagueLines(s,region));
      }else if(bid){
        const elite=!!pick.querySelector('#evt-pick-head .evt-legends')||/精英|Élite|Elite/i.test(head);
        if(exist&&!ourCard(exist)&&helperReady(exist,/胜率|推荐队|换队/)){}
        else paintOwned(host,'prep304','推荐队伍',recLines(s,bid,'备战',elite));
      }else{
        dropOwned(pick,'prep304');
        dropOwned(pick,'league-plan320');
      }
    }
  }
  function paintDaily(){
    const s=SNAP;
    if(active('screen-underground')){
      const host=document.querySelector('#screen-underground #ug-root')||document.getElementById('screen-underground');
      const planEl=document.querySelector('#screen-underground [data-pcp-ug-plan],#screen-underground [data-pcp-ug-route]');
      if(!helperReady(planEl,/预计|推荐|今日剩余|已排/)){
        const plan=ugAdvice(s);
        const names=plan?.team?plan.team.map(monLabel).join(' · '):'';
        const floor=Number.isFinite(plan?.floor)?'预计 '+Math.round(plan.floor)+' 层':'';
        const lines=[names?('推荐派遣 · '+names):'地下推荐计算中',floor,plan?.runs||'今日计划按地下助手路线'].filter(Boolean);
        if(planEl)fillExisting('#screen-underground [data-pcp-ug-plan],#screen-underground [data-pcp-ug-route]','地下推荐',lines);
        else mount(host,nativeCard('ug-plan320','地下',lines));
      }
    }
    if(active('screen-casino')){
      const host=document.getElementById('screen-casino');
      const helper=document.querySelector('[data-pcp=casino-helper]');
      const strip=document.querySelector('#screen-casino [data-strip166]');
      if(strip){strip.hidden=false;strip.style.removeProperty('display')}
      if(helper&&helper.hidden)helper.hidden=false;
      if(!helperReady(helper,/最佳方案|预计代币/)||/计算中/.test(helperText(helper))){
        const a=casinoAdvice(s);
        const pick=a?.slots?.bestPick||a?.slots?.portfolio?.tokens?.picks?.[0];
        const port=a?.slots?.portfolio?.tokens;
        const lines=[];
        if(pick)lines.push('最佳方案 · '+pick.mult+' 倍 × '+pick.steps+' 次');
        if(port)lines.push('预计代币 '+Math.round(port.out||0)+' · 花费 '+Math.round(port.cost||0));
        if(a?.pachi)lines.push('弹珠还差 '+a.pachi.needCoins+' 币到下一档');
        if(!lines.length)lines.push('方案计算中');
        if(helper&&helperReady(helper,/本次收益|老虎机/)&&!helper.querySelector('b'))fillExisting('[data-pcp=casino-helper]','本次收益',lines);
        else if(!helper||!helperReady(helper,/最佳方案|预计代币|本次收益|老虎机/))paintOwned(host,'casino-helper','游戏城',lines);
      }
    }
    if(active('screen-trade')){
      const host=document.querySelector('#screen-trade #trade-root')||document.getElementById('screen-trade');
      const helper=document.querySelector('[data-pcp=market72]');
      if(!helperReady(helper,/已有|缺少|缺闪/)){
        const lines=tradeLines(s);
        if(helper)fillExisting('[data-pcp=market72]','交换',lines);
        else mount(host,nativeCard('market72','交换',lines));
      }
    }
    if(active('screen-gems')){
      const host=document.querySelector('#screen-gems #gems-root')||document.getElementById('screen-gems');
      const exist=document.querySelector('#screen-gems [data-pcp=dexmega],#screen-gems [data-pcp=mega-plan320]');
      if(!helperReady(exist,/缺普通|缺异色|下一颗/)){
        const plan=megaPlan(s);
        if(exist)fillCard(exist,exist.dataset.pcp||'mega-plan320','超级石',plan);
        else mount(host,nativeCard('mega-plan320','超级石',plan.lines,plan));
      }
    }
  }
  function tick(){
    if(document.hidden)return;
    readSnap();
    loadData();
    relabel();
    dropHollow();
    const screen=hitechScreen();
    if(screen?.classList.contains('active')&&!window.__pcpLegacy319){
      if(!panel()||panel().dataset.native!=='1')openHiTech(window.__pcpOpenJump||'');
      else dock();
    }
    syncNavGrp();
    paintCandyDetail();
    paintTeam();
    paintAdventureGreen();
    paintPension();
    paintMap();
    paintPrep();
    paintDaily();
    paintUiChrome();
  }
  let obsWait=0;
  const obs=new MutationObserver(()=>{
    if(obsWait)return;
    obsWait=setTimeout(()=>{
      obsWait=0;
      relabel();
      const nativeOn=[...document.querySelectorAll('.screen.active')].some(el=>el.id!=='screen-hitech');
      if(nativeOn)hideHiTech();
      else if(hitechScreen()?.classList.contains('active'))dock();
    },80);
  });
  function bind(){
    ensureSkin();
    relabel();
    mountMini();
    applyZoom(readZoom());
    applyLayout(readLayout());
    const screen=ensureHiTechScreen();
    if(screen)obs.observe(screen,{attributes:true,attributeFilter:['class']});
    document.querySelectorAll('.screen').forEach(el=>{if(el.id!=='screen-hitech')obs.observe(el,{attributes:true,attributeFilter:['class']})});
    obs.observe(document.getElementById('tabs')||document.body,{childList:true,subtree:true});
  }
  window.addEventListener('message',e=>{
    const d=e.data;if(!d||typeof d!=='object')return;
    if(d.pcp==='hitech-legacy')openLegacy();
    if(d.pcp==='hitech-show')showHiTech();
    if(d.pcp==='hitech-native'&&d.screen){
      document.querySelector('[data-screen="'+d.screen+'"]:not(.locked)')?.click();
    }
    if(d.pcp==='hitech-zoom')bumpZoom(Number(d.delta)||0);
    if(d.pcp==='hitech-layout')applyLayout(d.mode);
  });
  document.addEventListener('click',e=>{
    if(openingPlanner)return;
    if(e.target.closest?.('#tabs .nav-grp-h')&&e.target.closest?.('#tabs .nav-grp:not([data-grp="hitech"])')){
      setTimeout(()=>{
        const grp=hitechGrp();
        if(grp&&(grp.classList.contains('open')||grp.classList.contains('sheet')))revealNavItem(grp.querySelector('[data-pcp-nav="other"]'));
      },220);
    }
    if(e.target.closest?.('#tabs .nav-grp[data-grp="hitech"],#tabs > [data-pcp-hud]'))return;
    if(e.target.closest?.('#tabs [data-screen]'))hideHiTech();
  },true);
  document.addEventListener('pointerdown',e=>{
    if(!phoneNav())return;
    const sheet=document.querySelector('#tabs .nav-grp[data-grp="hitech"].sheet');
    if(!sheet||e.target.closest?.('#tabs .nav-grp[data-grp="hitech"],#tabs > [data-pcp-hud]'))return;
    sheet.classList.remove('sheet');
    syncNavGrp();
  });
  window.addEventListener('resize',()=>{syncNavGrp();if(!window.__pcpLegacy319&&hitechScreen()?.classList.contains('active'))dock()});
  const prevOpen=window.__pcpOpen;
  window.__pcpOpenNative319=prevOpen;
  window.__pcpOpenLegacy319=window.__pcpOpenLegacy319||prevOpen;
  window.__pcpOpen=force=>{
    if(window.__pcpLegacy319)return (window.__pcpOpenLegacy319||prevOpen)?.(force);
    openHiTech(window.__pcpOpenJump||'');
  };
  window.__pcpOpenLegacy=openLegacy;
  window.__pcpGameUi320={zoom:applyZoom,layout:applyLayout,bump:bumpZoom};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
  setInterval(()=>{if(!document.hidden)tick()},1600);
  tick();
})();
