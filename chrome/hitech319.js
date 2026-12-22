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
    dataWait=Promise.all(['species','farm','live','taste','bloc','story'].map(get)).then(([species,farm,live,taste,bloc,story])=>{
      DATA={species,farm,live,taste,bloc,story};
      try{if(species)window.PCC?.setData?.({species,farm,live,taste,bloc,story})}catch(_){}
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
  const replacements=(s,need)=>{
    const used=new Set((need||[]).map(m=>String(m.u)));
    return (s?.mons||[]).filter(m=>(!m.w||m.w==='box')&&!used.has(String(m.u))).sort((a,b)=>(b.l||0)-(a.l||0)||(b.r||0)-(a.r||0)).slice(0,3);
  };
  const recLines=(s,title)=>{
    const team=teamMons(s);
    const missing=team.filter(away);
    const lines=[teamLabel(s)||'推荐队待同步'];
    const win=s?.bossWin320||s?.lastWin;
    if(Number.isFinite(win))lines.push('模拟胜率 '+Math.round(win*1000)/10+'%');
    else if(team.length)lines.push('推荐 '+team.length+' 只');
    if(missing.length){
      const alt=replacements(s,team);
      lines.push('外出 '+missing.map(m=>nameOf(m.i)).join('、')+(alt.length?' · 可换 '+alt.map(m=>nameOf(m.i)+(m.s?'✨':'')).join('、'):''));
    }
    return lines;
  };
  const dropHollow=()=>{for(const key of HOLLOW)document.querySelectorAll('[data-pcp="'+key+'"]').forEach(el=>el.remove())};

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
    if(document.querySelector('[data-pcp=game-ui320]'))return;
    const box=document.createElement('div');
    box.dataset.pcp='game-ui320';
    box.setAttribute('aria-label','游戏界面大小');
    box.style.cssText='position:fixed;left:8px;bottom:72px;z-index:2147483000;display:flex;flex-direction:column;gap:4px;padding:6px;border-radius:12px;border:1px solid var(--line,#333a52);background:var(--panel,#1c2030);color:var(--text,#eef1f8);font:700 12px/1 inherit;box-shadow:0 2px 8px #0006';
    box.innerHTML='<div style="display:flex;gap:3px;align-items:center"><button type="button" data-game-zoom="-10" aria-label="缩小游戏界面" style="min-width:28px;min-height:28px">−</button><button type="button" data-game-zoom="0" data-game-zoom-val style="min-width:44px;min-height:28px">100%</button><button type="button" data-game-zoom="10" aria-label="放大游戏界面" style="min-width:28px;min-height:28px">＋</button></div><div style="display:flex;gap:3px"><button type="button" data-game-layout="tablet" style="flex:1;min-height:28px">平板</button><button type="button" data-game-layout="phone" style="flex:1;min-height:28px">手机</button></div>';
    box.addEventListener('click',e=>{
      const z=e.target.closest?.('[data-game-zoom]');
      if(z){bumpZoom(Number(z.dataset.gameZoom));return}
      const l=e.target.closest?.('[data-game-layout]');
      if(l)applyLayout(readLayout()===l.dataset.gameLayout?'auto':l.dataset.gameLayout);
    });
    document.documentElement.appendChild(box);
    paintUiChrome();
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
    const list=trainList(s);
    const lines=list.length?list.map((m,i)=>(i+1)+'. '+nameOf(m.i)+(m.s?'✨':'')+' · '+m.r+' 阶 Lv.'+m.l):['暂无待培养成员'];
    const scored=document.querySelector('#screen-team [data-pcp-native-score]');
    const card=nativeCard('native-train320','先培养谁',lines);
    card.setAttribute('data-pcp-native-score-list','1');
    if(scored&&scored.parentElement)mount(scored.parentElement,card);
    else mount(host,card);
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
    const pen=(s?.mons||[]).filter(m=>m.w==='pension');
    const eta=document.querySelector('[data-pcp=pension-eta]');
    const eggBox=document.querySelector('[data-pcp=eggs171]');
    if(eta)fillExisting('[data-pcp=pension-eta]','寄养 '+pen.length+' 只',[eggLine]);
    if(eggBox)fillExisting('[data-pcp=eggs171]','下一颗蛋',[eggLine]);
    if(!eta&&!eggBox)mount(host,nativeCard('pension-eta','饲育屋',['寄养 '+pen.length+' 只',eggLine]));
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
      const shiny=(s?.mons||[]).filter(m=>m.s&&(!m.w||m.w==='box'||m.w==='candy')).sort((a,b)=>(b.l||0)-(a.l||0)||(b.r||0)-(a.r||0));
      if(shiny[0])giant='一拖五 · 车头 '+nameOf(shiny[0].i)+'✨ Lv.'+shiny[0].l;
    }catch(_){}
    const league=document.querySelector('#screen-map [data-lg-team],#screen-map [data-lg-view],#screen-map .lg-team');
    const lines=[farm,giant];
    if(league)lines.push.apply(lines,recLines(s,'联盟'));
    mount(screen,nativeCard('map-train320','练级',lines));
  }
  function paintPrep(){
    const s=SNAP;if(!s)return;
    const raid=document.querySelector('#screen-raid.active #raid-root');
    if(raid){
      const prep=raid.querySelector('[data-pcp=prep304]');
      const raid8=raid.querySelector('[data-pcp=raid8]');
      if(prep)fillExisting('#screen-raid [data-pcp=prep304]','推荐队',recLines(s));
      else if(raid.querySelector('[data-raid-draw],[data-mr-team],.rh-hb,[data-lg-team]'))mount(raid,nativeCard('prep304','首领备战',recLines(s)));
      if(raid8)fillExisting('#screen-raid [data-pcp=raid8]','团战推荐',recLines(s));
      const candy=raid.querySelector('[data-pcp=cf224]');
      if(raid.querySelector('.cr-hero,.cr-type,[data-cr-team]')){
        const ids=s.eventTeams?.candy||s.candy?.run?.mons||s.team;
        const names=(ids||[]).map(u=>monOf(s,u)).filter(Boolean).map(m=>nameOf(m.i)+(m.s?'✨':''));
        if(candy)fillExisting('#screen-raid [data-pcp=cf224]','糖厂推荐', [names.join(' · ')||teamLabel(s)]);
        else mount(raid.querySelector('.cr-body,.cr')||raid,nativeCard('cf224','糖果工厂',[names.join(' · ')||teamLabel(s)||'推荐队待同步']));
      }
      if(raid.querySelector('.bb-boss,[data-bb-team]')){
        const fold=raid.querySelector('[data-pcp=training-fold]');
        const names=teamLabel(s);
        if(fold)fillExisting('#screen-raid [data-pcp=training-fold]','方块推荐',[names]);
        else mount(raid,nativeCard('bloc-plan320','宝可方块',[names||'推荐队待同步']));
      }
      const tower=raid.querySelector('[data-pcp=tower-advice]');
      if(raid.querySelector('#tower-root,.tw-body')){
        if(tower)fillExisting('#screen-raid [data-pcp=tower-advice]','对战塔推荐',[teamLabel(s)]);
        else mount(raid.querySelector('#tower-root')||raid,nativeCard('tower-advice','对战塔',[teamLabel(s)||'推荐队待同步']));
      }
    }
    const pick=document.querySelector('#evt-pick.open,.evt-pick.open,#evt-pick.open');
    if(pick){
      const host=pick.querySelector('.evt-pick,.team-panel,.map-region')||pick;
      const exist=pick.querySelector('[data-pcp=prep304],[data-pcp=raid8],[data-pcp=bosstip]');
      if(exist)fillExisting('#evt-pick [data-pcp=prep304],#evt-pick [data-pcp=raid8],#evt-pick [data-pcp=bosstip]','推荐队',recLines(s));
      else mount(host,nativeCard('prep304','推荐队伍',recLines(s)));
    }
  }
  function paintDaily(){
    const s=SNAP;
    if(active('screen-underground')){
      const host=document.querySelector('#screen-underground #ug-root')||document.getElementById('screen-underground');
      const plan=document.querySelector('#screen-underground [data-pcp-ug-plan],#screen-underground [data-pcp-ug-route]');
      const names=teamMons(s).slice(0,3).map(m=>nameOf(m.i)+(m.s?'✨':'')).join(' · ');
      const runs=s?.under?.slots?.length!=null?('今日已派 '+(s.under.sent||0)+' · 在途 '+(s.under.slots||[]).length):'';
      if(plan)fillExisting('#screen-underground [data-pcp-ug-plan],#screen-underground [data-pcp-ug-route]','地下推荐',[names,runs]);
      else mount(host,nativeCard('ug-plan320','地下',[names||'派遣队待同步',runs||'今日计划待同步']));
    }
    if(active('screen-casino')){
      const host=document.getElementById('screen-casino');
      const helper=document.querySelector('[data-pcp=casino-helper]');
      const money=s?.money!=null?('现金 '+s.money):'';
      if(helper)fillExisting('[data-pcp=casino-helper]','本次收益',[money]);
      else mount(host,nativeCard('casino-helper','游戏城',[money||'方案待同步']));
    }
    if(active('screen-trade')){
      const host=document.querySelector('#screen-trade #trade-root')||document.getElementById('screen-trade');
      const helper=document.querySelector('[data-pcp=market72]');
      const miss=(s?.tradeMissing||[]).length;
      if(!helper)mount(host,nativeCard('market72','交换',[miss?'缺少 '+miss+' 项':'已有 / 缺少按图鉴统计']));
    }
    if(active('screen-gems')){
      const host=document.querySelector('#screen-gems #gems-root')||document.getElementById('screen-gems');
      const mega=s?.mega||{};
      const owned=Object.keys(mega.g||mega.s||mega).length;
      const exist=document.querySelector('#screen-gems [data-pcp=dexmega],#screen-gems [data-pcp=mega-plan320]');
      if(!exist)mount(host,nativeCard('mega-plan320','超级石',[owned?'已记录超级石 '+owned+' 项':'按当前缺石显示路线']));
    }
  }
  function tick(){
    if(document.hidden)return;
    readSnap();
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
