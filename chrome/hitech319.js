/* 3.0.19 · 好友页改成高科技；日常建议嵌进对应原生画面。 */
(function(){
  if(window.__pcpHiTech319)return;
  window.__pcpHiTech319=1;
  const LABEL='高科技';
  const TABS=[['team','配队'],['train','培养'],['shiny','闪光狙击'],['friends','好友'],['other','其他']];
  let SNAP=null;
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
  const mount=(host,card)=>{if(host&&card&&card.parentElement!==host)host.prepend(card)};
  const active=id=>document.getElementById(id)?.classList.contains('active');
  const nameOf=id=>window.__pcpSP?.sp?.[id]?.n||window.PCP_NAMES?.sp?.[id]||('#'+id);
  const teamNames=s=>(s?.team||[]).map(u=>(s.mons||[]).find(m=>String(m.u)===String(u))).filter(Boolean).map(m=>nameOf(m.i)+(m.s?'✨':'')+' Lv.'+m.l);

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
            try{panel()?.contentWindow?.postMessage({pcp:'jump',to:id,tk:window.PCP_TK},'*')}catch(_){}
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

  function paintCandyDetail(){
    const card=document.querySelector('#modal-root .mon-modal .mon-card');
    const candies=card?.querySelector('.dc-sec.dc-xp .dc-candies');
    if(!card||!candies)return;
    const s=SNAP;
    let lines=null;
    try{if(s?.mons)lines=window.PCC?.candyPlan?.(s,window.PCC._data||{},'smart')?.lines||window.PCC?.smartCandyLines?.(s)}catch(_){}
    const rank=+(card.querySelector('[data-rank],.dc-rank')?.dataset?.rank||card.querySelector('.rank')?.textContent||0)||0;
    const line=Array.isArray(lines)?lines[rank]:null;
    const text=line!=null?'智能糖线 · '+rank+' 阶 '+line+' 级起喂':'智能糖线待同步';
    const badge=nativeCard('candy319','喂糖', [text]);
    if(badge.previousElementSibling!==candies)candies.after(badge);
  }
  function paintPicker(){
    const pick=document.querySelector('#evt-pick.open,.evt-pick');
    if(!pick)return;
    const s=SNAP;if(!s)return;
    const names=teamNames(s);
    const host=pick.querySelector('.evt-pick,.team-panel,.map-region')||pick;
    mount(host,nativeCard('pick319','推荐队伍',[names.length?names.join(' · '):'队伍待同步','胜率以本页已有备战卡为准']));
  }
  function paintMap(){
    const screen=document.getElementById('screen-map');
    if(!active('screen-map'))return;
    const s=SNAP;
    let farm='练级路线待同步';
    try{
      const best=window.PCC?.storyBestFarm?.(s,null,null)?.[0];
      if(best?.place)farm='最快练级 · '+best.place;
      else if(s?.story?.unlocked>=101)farm='最快练级 · 巨人洞窟';
    }catch(_){}
    const hunt=window.__pcpWildLockHud?.();
    const shiny=hunt?.txt||hunt?.name||(window.__pcpWildReminder?.()?.txt)||'当前无狙击目标';
    mount(screen,nativeCard('map319','本页提示',[farm,'闪光狙击 · '+shiny]));
  }
  function paintMega(){
    const screen=document.getElementById('screen-gems');
    if(!active('screen-gems'))return;
    const host=screen.querySelector('#gems-root')||screen;
    const mega=SNAP?.mega||{};
    const owned=Object.keys(mega).length;
    mount(host,nativeCard('mega319','超级石',[owned?'已记录超级石 '+owned+' 项':'打开本页后按当前缺石显示路线','缺普通或异色的石头看本页卡片']));
  }
  function paintLeagueStory(){
    const s=SNAP;
    const pick=document.querySelector('#evt-pick.open');
    const title=(pick?.innerText||'')+(document.querySelector('#screen-map.active .mp-row.sel')?.innerText||'');
    if(/联盟|League|Conseil|Elite/i.test(title) || document.querySelector('[data-lg],.lg-team,.league')){
      const host=pick||document.getElementById('screen-map');
      if(host)mount(host,nativeCard('league319','联盟',[teamNames(s).join(' · ')||'六人队待同步','胜率看本页备战结果']));
    }
    if(/道馆|冠军|Gym|Champion|主线/i.test(title)){
      const host=pick||document.getElementById('screen-map');
      if(host)mount(host,nativeCard('story319','主线',[teamNames(s).slice(0,6).join(' · ')||'队伍待同步']));
    }
  }
  function paintRaidBoss(){
    const root=document.querySelector('#screen-raid.active #raid-root');
    if(!root)return;
    const s=SNAP;
    if(root.querySelector('.bb-boss,[data-bb-team]'))mount(root,nativeCard('bloc319','宝可方块',[teamNames(s).join(' · ')||'推荐队待同步']));
    if(root.querySelector('.cr-hero,.cr-type,[data-cr-team]'))mount(root,nativeCard('candy319b','糖果工厂',[teamNames(s).join(' · ')||'推荐队待同步']));
    if(root.querySelector('#tower-root,.tw-body'))mount(root,nativeCard('tower319','对战塔',[teamNames(s).join(' · ')||'推荐队待同步']));
    if(root.querySelector('[data-raid-draw],[data-mr-team],.rh-hb'))mount(root,nativeCard('boss319','首领 / 团战',[teamNames(s).join(' · ')||'推荐队待同步','胜率见本页备战卡']));
  }
  function paintOthers(){
    const s=SNAP;
    if(active('screen-underground')){
      const host=document.querySelector('#screen-underground #ug-root')||document.getElementById('screen-underground');
      mount(host,nativeCard('ug319','地下',[teamNames(s).slice(0,3).join(' · ')||'派遣队待同步','今日计划与配队在本页']));
    }
    if(active('screen-casino')){
      const host=document.getElementById('screen-casino');
      mount(host,nativeCard('casino319','游戏城',['最优方案和预计用时在本页']));
    }
    if(active('screen-pension')){
      const host=document.querySelector('#screen-pension .pen-panel')||document.getElementById('screen-pension');
      mount(host,nativeCard('breed319','饲育屋',['下一颗蛋和寄养状态在本页']));
    }
    if(active('screen-trade')){
      const host=document.querySelector('#screen-trade #trade-root')||document.getElementById('screen-trade');
      mount(host,nativeCard('trade319','交换',['已有 / 缺少标记在本页列表']));
    }
    if(active('screen-team')){
      const host=document.querySelector('#screen-team #team-slots')||document.getElementById('screen-team');
      mount(host,nativeCard('team319','队伍',[teamNames(s).join(' · ')||'队伍待同步']));
    }
  }
  function tick(){
    if(document.hidden)return;
    readSnap();
    relabel();
    const screen=friendsScreen();
    if(screen?.classList.contains('active')){
      if(!panel()||panel().dataset.native!=='1')openHiTech(window.__pcpOpenJump||'');
      else dock();
    }
    paintCandyDetail();
    paintPicker();
    paintMap();
    paintMega();
    paintLeagueStory();
    paintRaidBoss();
    paintOthers();
  }
  const obs=new MutationObserver(()=>{relabel();if(friendsScreen()?.classList.contains('active'))dock()});
  function bind(){
    relabel();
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
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
  setInterval(tick,1200);
  tick();
})();
