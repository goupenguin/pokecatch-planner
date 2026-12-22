/* 3.0.20 · 高科技四页签；日常结论放进对应原生画面。 */
(function(){
  if(window.__pcpHiTech319)return;
  window.__pcpHiTech319=1;
  const LABEL='高科技';
  const TABS=[['shiny','闪光狙击'],['team','配队'],['friends','好友'],['other','其他']];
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

  const nativeCard=(key,title,lines)=>{
    let el=document.querySelector('[data-pcp="'+key+'"]');
    if(!el){
      el=document.createElement('section');
      el.dataset.pcp=key;
      el.style.cssText='box-sizing:border-box;width:100%;margin:8px 0;padding:8px 10px;border-radius:var(--radius,14px);border:1px solid var(--line,#333a52);background:var(--panel,#1c2030);color:var(--text,#eef1f8);font:600 13px/1.45 inherit';
    }
    const body=(lines||[]).filter(Boolean).map(t=>'<div>'+t+'</div>').join('');
    const html='<b>'+title+'</b>'+body;
    if(el.innerHTML!==html)el.innerHTML=html;
    return el;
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
  const snapKey=s=>JSON.stringify([s?.seed,s?.team,(s?.mons||[]).map(m=>[m.u,m.i,m.l,m.r,m.w,m.s]),s?.under?.next,s?.money,s?.casino,s?.mega,s?.dexCaught,s?.dexShiny,s?.bloc,s?.candy]);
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
  function paintOwned(host,key,title,lines){
    if(!host)return null;
    let card=host.querySelector('[data-pcp="'+key+'"]');
    if(!card){
      card=document.createElement('section');
      card.dataset.pcp=key;
      card.style.cssText='box-sizing:border-box;width:100%;margin:8px 0;padding:8px 10px;border-radius:var(--radius,14px);border:1px solid var(--line,#333a52);background:var(--panel,#1c2030);color:var(--text,#eef1f8);font:600 13px/1.45 inherit';
      host.prepend(card);
    }
    const body=(lines||[]).filter(Boolean).map(t=>'<div>'+t+'</div>').join('');
    const html='<b>'+title+'</b>'+body;
    if(card.innerHTML!==html)card.innerHTML=html;
    return card;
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
    return !!(el&&el.querySelector(':scope > b'));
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
    return memoAsync('candy|'+type+'|'+snapKey(s),async()=>{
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
    const stones=DATA?.mega?.stones||[];
    if(!stones.length||!window.PCP?.ownCnt)return ['超级石进度计算中'];
    let missN=0,missS=0,next=null;
    for(const st of stones){
      const n=!!window.PCP.ownCnt(s?.mega,st.k,false),sh=!!window.PCP.ownCnt(s?.mega,st.k,true);
      if(!n)missN++;
      if(!sh)missS++;
      if(!next&&(!n||!sh))next={st,n,sh};
    }
    const lines=['缺普通 '+missN+' · 缺异色 '+missS];
    if(next)lines.push('下一颗 · '+(next.st.megaZh||next.st.zh||next.st.k)+' · '+(next.n?'补异色':'补普通')+(next.st.src?.[0]?' · '+next.st.src[0]:''));
    else lines.push('普通和异色超级石已齐');
    return lines;
  }

  const friendsButtons=()=>[...document.querySelectorAll('[data-screen="friends"]')];
  function relabel(){
    for(const btn of friendsButtons()){
      const lab=btn.querySelector('.l')||btn;
      if(lab!==btn&&lab.textContent!==LABEL)lab.textContent=LABEL;
      btn.setAttribute('aria-label',LABEL);
      btn.title=LABEL;
      btn.dataset.pcpHitech='1';
    }
  }
  function friendsScreen(){return document.getElementById('screen-friends')}
  function friendsRoot(){return document.getElementById('friends-root')}
  function panel(){return document.querySelector('iframe[data-pcp=panel]')}
  function showFriends(on){
    const root=friendsRoot(),fr=panel();
    let bar=document.querySelector('[data-pcp=hitech-back]');
    if(root)root.hidden=!on;
    if(fr)fr.style.display=on?'none':'block';
    if(on){
      if(!bar){
        bar=document.createElement('nav');
        bar.dataset.pcp='hitech-back';
        bar.setAttribute('aria-label','高科技');
        bar.style.cssText='display:flex;flex-wrap:nowrap;gap:3px;padding:6px 8px;background:var(--panel,#1c2030);border-bottom:1px solid var(--line,#333a52)';
        for(const [id,text] of TABS){
          const b=document.createElement('button');
          b.type='button';b.dataset.hitechTab=id;b.textContent=text;
          b.style.cssText='flex:1 1 0;min-width:0;min-height:36px;border:0;border-radius:9px;background:'+(id==='friends'?'var(--yellow,#ffcb05)':'transparent')+';color:'+(id==='friends'?'#2a2200':'var(--text,#eef1f8)')+';font:700 12.5px/1 inherit;white-space:nowrap';
          b.onclick=()=>{
            if(id==='friends')return;
            showFriends(false);
            try{panel()?.contentWindow?.postMessage({pcp:'jump',to:id==='team'?'best':id==='shiny'?'wild':id,tk:window.PCP_TK},'*')}catch(_){}
          };
          bar.append(b);
        }
      }
      const screen=friendsScreen();
      if(screen&&bar.parentElement!==screen)screen.prepend(bar);
      bar.hidden=false;
    }else if(bar)bar.hidden=true;
  }
  function dock(){
    const screen=friendsScreen();
    if(!screen)return;
    screen.style.position=screen.style.position||'relative';
    if(!screen.style.minHeight)screen.style.minHeight='100%';
    const fr=panel();
    if(fr&&fr.parentElement!==screen)screen.append(fr);
    if(fr){
      fr.dataset.native='1';
      Object.assign(fr.style,{display:fr.style.display==='none'?'none':'block',position:'absolute',left:'0',right:'0',top:'0',bottom:'0',width:'100%',height:'100%',minHeight:'70vh',zIndex:'2',border:'0',background:'transparent'});
    }
    const root=friendsRoot();
    if(root&&fr&&fr.style.display!=='none')root.hidden=true;
  }
  function openHiTech(jump){
    relabel();
    const btn=friendsButtons().find(b=>!b.disabled&&!b.classList.contains('locked'))||friendsButtons()[0];
    if(btn&&!friendsScreen()?.classList.contains('active'))btn.click();
    const screen=friendsScreen();
    if(screen&&!screen.classList.contains('active')){
      document.querySelectorAll('.screen.active').forEach(el=>{if(el!==screen)el.classList.remove('active')});
      screen.classList.add('active');
      friendsButtons().forEach(b=>b.classList.add('active'));
    }
    if(jump)window.__pcpOpenJump=jump;
    window.__pcpOpenNative319?.(true);
    dock();
    if(jump)setTimeout(()=>{try{panel()?.contentWindow?.postMessage({pcp:'jump',to:jump},'*')}catch(_){}},400);
  }
  function openLegacy(){
    window.__pcpLegacy319=1;
    try{window.__pcpOpenLegacy319?.(true)}catch(_){}
    setTimeout(()=>{window.__pcpLegacy319=0},800);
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
    try{
      panel()?.contentWindow?.postMessage({pcp:'hitech-ui',zoom:z,layout:mode,tk:window.PCP_TK},'*');
    }catch(_){}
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
  function paintTeam(){
    if(!active('screen-team'))return;
    const host=document.querySelector('#screen-team #team-slots')||document.getElementById('screen-team');
    const s=SNAP;if(!s||!host)return;
    document.querySelectorAll('[data-pcp=native-train320]').forEach(el=>el.remove());
    const list=trainList(s);
    const text='先培养谁 · '+(list.length?list.map((m,i)=>(i+1)+'. '+nameOf(m.i)+(m.s?'✨':'')+' · '+m.r+' 阶 Lv.'+m.l).join(' · '):'暂无待培养成员');
    let row=document.querySelector('#screen-team [data-pcp-native-score-list]');
    if(!row){
      row=document.createElement('div');
      row.setAttribute('data-pcp-native-score-list','1');
      host.prepend(row);
    }
    if(row.getAttribute('data-pcp-native-score')!==text)row.setAttribute('data-pcp-native-score',text);
    if(row.textContent!==text)row.textContent=text;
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
    const eta=document.querySelector('[data-pcp=pension-eta]');
    const eggBox=document.querySelector('[data-pcp=eggs171]');
    if(eta&&!helperReady(eta,/满级|已满级|家族糖/))fillExisting('[data-pcp=pension-eta]','寄养倒计时',lines);
    else if(!eta)mount(host,nativeCard('pension-eta','饲育屋',lines));
    if(eggBox&&!helperReady(eggBox,/分钟|可领取|没有蛋/))fillExisting('[data-pcp=eggs171]','下一颗蛋',[eggLine]);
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
    if(active('screen-adventure'))paintElite(document.getElementById('screen-adventure'),s);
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
      if(!helperReady(helper,/最佳方案|预计代币/)||/计算中/.test(helperText(helper))){
        const a=casinoAdvice(s);
        const pick=a?.slots?.bestPick||a?.slots?.portfolio?.tokens?.picks?.[0];
        const port=a?.slots?.portfolio?.tokens;
        const lines=[];
        if(pick)lines.push('最佳方案 · '+pick.mult+' 倍 × '+pick.steps+' 次');
        if(port)lines.push('预计代币 '+Math.round(port.out||0)+' · 花费 '+Math.round(port.cost||0));
        if(a?.pachi)lines.push('弹珠还差 '+a.pachi.needCoins+' 币到下一档');
        if(!lines.length)lines.push(s?.money!=null?'现金 '+s.money+' · 方案计算中':'方案计算中');
        if(helper&&helperReady(helper,/本次收益|老虎机/)&&!helper.querySelector('b'))fillExisting('[data-pcp=casino-helper]','本次收益',lines);
        else paintOwned(host,'casino-helper','游戏城',lines);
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
        const lines=megaLines(s);
        if(exist)fillExisting('#screen-gems [data-pcp=dexmega],#screen-gems [data-pcp=mega-plan320]','超级石',lines);
        else mount(host,nativeCard('mega-plan320','超级石',lines));
      }
    }
  }
  function tick(){
    if(document.hidden)return;
    readSnap();
    loadData();
    relabel();
    dropHollow();
    const screen=friendsScreen();
    if(screen?.classList.contains('active')){
      if(!panel()||panel().dataset.native!=='1')openHiTech(window.__pcpOpenJump||'');
      else dock();
    }
    paintCandyDetail();
    paintTeam();
    paintPension();
    paintMap();
    paintPrep();
    paintDaily();
    paintUiChrome();
  }
  const obs=new MutationObserver(()=>{relabel();if(friendsScreen()?.classList.contains('active'))dock()});
  function bind(){
    relabel();
    mountMini();
    applyZoom(readZoom());
    applyLayout(readLayout());
    const screen=friendsScreen();
    if(screen)obs.observe(screen,{attributes:true,attributeFilter:['class'],childList:true});
    obs.observe(document.getElementById('tabs')||document.body,{childList:true,subtree:true,characterData:true});
  }
  window.addEventListener('message',e=>{
    const d=e.data;if(!d||typeof d!=='object')return;
    if(d.pcp==='hitech-friends')showFriends(true);
    if(d.pcp==='hitech-legacy')openLegacy();
    if(d.pcp==='hitech-show')showFriends(false);
    if(d.pcp==='hitech-native'&&d.screen){
      document.querySelector('[data-screen="'+d.screen+'"]:not(.locked)')?.click();
    }
    if(d.pcp==='hitech-zoom')bumpZoom(Number(d.delta)||0);
    if(d.pcp==='hitech-layout')applyLayout(d.mode);
  });
  document.addEventListener('click',e=>{
    const btn=e.target.closest?.('[data-screen="friends"]');
    if(!btn)return;
    setTimeout(()=>{openHiTech('');showFriends(false)},0);
  },true);
  const prevOpen=window.__pcpOpen;
  window.__pcpOpenNative319=prevOpen;
  window.__pcpOpenLegacy319=window.__pcpOpenLegacy319||prevOpen;
  window.__pcpOpen=force=>{
    if(window.__pcpLegacy319)return (window.__pcpOpenLegacy319||prevOpen)?.(force);
    openHiTech(window.__pcpOpenJump||'');
  };
  window.__pcpOpenLegacy=openLegacy;
  window.__pcpHiTechShowFriends=showFriends;
  window.__pcpGameUi320={zoom:applyZoom,layout:applyLayout,bump:bumpZoom};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
  setInterval(tick,1200);
  tick();
})();
