const assert=require('node:assert/strict');
require('./page407.cjs')(async(page,errors)=>{
 const mode=process.argv[2]||'candy',isBloc=mode.includes('bloc'),kind=isBloc?'bloc':'candy',size=isBloc?10:6,viaPage=!mode.includes('manual');
 await page.evaluate(({size,mode,kind,viaPage})=>{
   window.target=kind;
   if(mode.includes('trip'))window.__pcpPerfTrip('picker entry',600);
   if(mode.includes('spark'))document.addEventListener('pointerup',()=>{
     if(swaps.length===2){mock.adv.battle={kind:'wild',enemies:[{id:25,shiny:true}]};store161()}
   });
   window.queries=[];window.kicks=0;window.swaps=[];window.closed407=0;window.opened=0;
   const want=Array.from({length:size},(_,i)=>i+1),initial=mode.includes('ready')?want.slice():mode.includes('full')?want.map(x=>x+10):mode.includes('reorder')?want.slice().reverse():[];
   mock.eventTeams[target]=initial;
   if(mode.includes('spent'))mock[target]={played:PCP.ugDate(),runs:2};
   if(mode.includes('wild'))document.body.insertAdjacentHTML('beforeend','<section id="enemy-slot"><span class="shiny"></span></section>');
   store161();
   const root=document.createElement('section');root.id='screen-raid';root.className='active';root.style='position:absolute;right:0;top:10px;';
   root.innerHTML='<div id="raid-root"><button data-raid-page="'+target+'">进活动</button></div>';document.body.append(root);
   const host=root.firstChild;
   const grid=document.querySelector('#evt-pc'),search=document.querySelector('#evt-search'),slots=document.querySelector('#evt-team');
   const base={74601:460,64601:646};
   let dragged;
   document.addEventListener('pointerdown',e=>dragged=e.target.closest('#evt-team .slot[data-uid]'));
   document.addEventListener('pointercancel',()=>dragged=null);
   document.addEventListener('pointerup',e=>{
     if(!dragged)return;
     const to=document.elementFromPoint(e.clientX,e.clientY),slot=to?.closest('.slot');
     if(slot){
       // The event editor removes at the source and inserts at the destination.
       const list=[...slots.children],ids=list.map(el=>el.dataset.uid);
       const [uid]=ids.splice(list.indexOf(dragged),1);ids.splice(list.indexOf(slot),0,uid);
       list.forEach((el,i)=>{if(ids[i])el.dataset.uid=ids[i];else delete el.dataset.uid});
     }else if(to?.closest('#evt-pc'))delete dragged.dataset.uid;
     dragged=null;
     mock.eventTeams[target]=[...slots.children].map(s=>+s.dataset.uid).filter(Boolean);store161();
   });
   const paint=()=>{
     let cells=mock.mons.filter(x=>!search.value?mode.includes('visible')||x.uid<=2:mode.includes('fallback')&&x.uid===3?search.value==='暗黑酋雷姆':String(base[x.id]||x.id)===search.value);
     grid.innerHTML=cells.map(x=>'<div class="pc-cell '+(mode.includes('locked')&&x.uid===3?'evt-lock':'')+'" data-uid="'+x.uid+'">'+x.uid+'</div>').join('');
   };
   search.oninput=()=>{queries.push(search.value);if(mode.includes('slow'))setTimeout(paint,125);else paint()};
   const button=document.createElement('button');button.setAttribute(kind==='candy'?'data-cr-team':'data-bb-team','');button.textContent='组队';
   const go=document.createElement('button');go.setAttribute(kind==='candy'?'data-cr-go':'data-bb-go','');go.textContent='挑战';go.onclick=()=>kicks++;
   const btnX=document.createElement('button');btnX.setAttribute('data-evt-close','');btnX.onclick=()=>{closed407++;picker.classList.remove('open')};btnX.textContent='关闭';picker.append(btnX);
   if(mode.includes('hold')){
     picker.classList.add('evt-pick-back');
     const css=document.createElement('style');document.head.append(css);
     css.textContent='#evt-pick.evt-pick-back.open{display:flex;position:fixed;z-index:1000;inset:0;margin:0;padding:var(--pcp-room,16px) 16px 16px} .evt-pick-back>.evt-pick{width:100%;height:100vh;overflow:auto;position:relative} .evt-pick [data-evt-close]{position:absolute;top:0;right:0;width:52px;height:32px}';
     picker.querySelector('.evt-pick').append(btnX);
   }
   const open=()=>{
     opened++;
     slots.innerHTML=Array.from({length:size},(_,i)=>'<div class="slot" '+(initial[i]?'data-uid="'+initial[i]+'"':'')+'></div>').join('');
     document.querySelector('#evt-pick-head').innerHTML=kind==='candy'?'<h2>Équipe · Fabrique de Bonbons</h2><i class="type" data-type="rock"></i>':'<h2>Boss des Pokéblocs</h2>';
     paint();picker.classList.add('open');
   };
   button.onclick=open;
   const enter=window.enter410=()=>{
     let page=document.querySelector('#raid-root');
     if(mode.includes('replace')){const other=page.cloneNode(false);page.replaceWith(other);page=other}
     page.querySelector('.rh-pn')?.remove();
     const wrap=document.createElement('div');wrap.className='pg-narrow rh-pn wide';wrap.dataset.pn=kind;
     wrap.innerHTML='<div class="pg-info det-open rh-pane"><div class="rh-pn-box" id="'+kind+'-root"><div class="'+(kind==='candy'?'cr-team':'bb-boss')+'"></div></div></div>';
     wrap.querySelector('.cr-team,.bb-boss').insertAdjacentHTML('afterbegin',kind==='candy'?'<div class="cr-team-h"><small>队员</small></div>':'<div class="bb-eye"><span>队员</span></div>');
     wrap.querySelector('.cr-team,.bb-boss').append(button,go);page.append(wrap);
     if(mode.includes('modal')){
       const modal=document.createElement('div');modal.id='modal-root';modal.className='open';document.body.append(modal);
       setTimeout(()=>modal.remove(),360);
     }
   };
   host.firstChild.onclick=()=>setTimeout(enter,mode.includes('delay')?520:40);
   if(!viaPage)host.replaceChildren(button,go);
   const snap=PCP.slim(mock),day=PCP.ugDate(),arg=kind==='bloc'?71:'rock',taste=kind==='bloc'?'atk':undefined;
   const proof={kind,day,arg,taste,n:32,at:Date.now(),team:want,used:0,sig:PCP.eventSignature(snap,kind),score:88,lo:10,hi:11,got:25,rb:3};
   if(kind==='candy'){
     const team=want.map(u=>snap.mons.find(m=>+m.u===u)),floors=Array(32).fill(88);
     Object.assign(proof,{key414:PCF.replay404(snap,team,day,arg,32).key,lo:88,hi:88,floors,
       receipts:floors.map(f=>PCF.predictRewards(f)),before495:initial,graduation654:{team:want,floors}});
   }
   const res={kind,day,type:arg,taste,team:want,attempt:1,trials314:32,eventSignature:proof.sig};
   browser.storage.local.set({pcpSnap:snap,pcpRem:{mark:!mode.includes('off')},['pcpChecked403_'+kind]:proof,pcpEvtPlan:{['last|'+kind+'|'+arg]:{key:'case407'},case407:{res,at:1}}});
   browser.runtime.sendMessage=async m=>{if(m.pcp==='evtPlan'&&m.kind===kind)return {ok:1,res};return {}};
   document.addEventListener('pointerdown',e=>{const t=e.target.closest('.pc-cell');if(t)swaps.push(+t.dataset.uid)});
   window.st407=()=>({opened,closed:closed407,kicks,queries,swaps,saved:mock.eventTeams[target],team:[...slots.children].map(s=>+s.dataset.uid),text:document.querySelector('.pm-chip')?.innerText?.slice(0,76)});
 },{size,kind,viaPage,mode});
 const start=Date.now();
 try{
 const tile=kind==='candy'?'[data-cr-team]':'[data-bb-team]';
 if(viaPage){
   if(mode.includes('restore'))await page.evaluate(()=>enter410());
   else await page.click('[data-raid-page]');
   await page.locator(tile).waitFor();
   if(mode.includes('repeat'))await page.evaluate(()=>{const host=document.querySelector('#'+target+'-root');for(let i=0;i<40;i++)host.replaceChildren(...host.childNodes);enter410()});
   if(!/cancel|change|leave/.test(mode))await page.waitForTimeout(mode.includes('modal')?540:350);
   if(/restore|off|spent|wild/.test(mode)){
     await page.waitForTimeout(480);
     assert.deepEqual(await page.evaluate(()=>[opened,closed407,kicks,swaps.length,picker.classList.contains('open')]),[0,0,0,0,false],'blocked entry');
     if(!mode.includes('restore')){assert.deepEqual(errors,[]);console.log('PASS',mode);return}
   }
 }
 if(!viaPage||mode.includes('restore'))await page.click(tile);
 if(mode.includes('cancel')||mode.includes('change')||mode.includes('leave')){
   await page.waitForFunction(()=>swaps.length>0,null,{timeout:4600});
   if(mode.includes('cancel'))await page.keyboard.press('ArrowDown');
   if(mode.includes('leave'))await page.evaluate(()=>document.querySelector('#screen-raid').classList.remove('active'));
   if(mode.includes('change'))await page.evaluate(()=>{mock.trainer.id=99;store161();browser.storage.local.set({pcpSnap:PCP.slim(mock)})});
   await page.waitForTimeout(800);
 }else if(/off|ready|spent|wild/.test(mode))await page.waitForTimeout(850);
 else if(/locked|spark/.test(mode))await page.waitForTimeout(2400);
 else await page.waitForFunction(size=>mock.eventTeams[target]?.length===size&&mock.eventTeams[target].every((uid,i)=>uid===i+1),size,{timeout:9000});
 const data=await page.evaluate(()=>st407());console.log('result',mode,Date.now()-start,JSON.stringify(data));
 assert.equal(data.kicks,0);
 if(/cancel|locked|change|leave/.test(mode)){
   assert.equal(await page.locator('[data-filling412]').count(),0,'stale progress');
   if(mode.includes('locked'))assert.match(await page.locator('.pm-chip').innerText(),/换队暂停|找不到可上场/);
 }
 assert.equal(data.opened,1);assert.equal(data.closed,0);
 assert.equal(await page.locator('#evt-pick.open').count(),1);
 if(/off|ready|spent|wild/.test(mode)){assert.equal(data.swaps.length,0)}
 else if(mode.includes('cancel')||mode.includes('change')||mode.includes('leave'))assert(data.swaps.length<=1&&!data.closed);
 else if(mode.includes('spark')){assert.deepEqual(data.swaps,[1,2]);assert.deepEqual(data.saved,[1,2])}
 else if(mode.includes('locked'))assert(data.opened===1&&data.swaps.length===2&&!data.swaps.includes(3)&&!data.closed);
 else {
  const order=Array.from({length:size},(_,i)=>i+1);assert.deepEqual(data.team,order);assert.deepEqual(data.saved,order);
  if(mode.includes('visible')||mode.includes('reorder'))assert.equal(data.queries.length,0);
  else if(mode.includes('fallback'))assert.deepEqual(data.queries.slice(0,2),['646','暗黑酋雷姆']);
  else {assert(data.queries.includes('646'));assert(data.queries.includes('460'));assert(!data.queries.some(x=>x.length>3));assert.equal(new Set(data.queries).size,data.queries.length);assert(data.queries.length<=(mode.includes("full")?size+1:size-1))}
 }
 if(!/off|spent|wild|locked|spark|change|leave|cancel/.test(mode)){
  await page.waitForTimeout(580);
  const text=await page.locator('.pm-chip').innerText();
  assert.match(text,/已核对出战队伍|就是推荐的队伍/);
  if(mode.includes('trip'))assert(await page.evaluate(()=>Date.now()<window.__pcpPerf.until));
  assert.doesNotMatch(text,/正在后台计算|正在逐格核对/);
  if(mode.includes('fullrepeat')){
    const toggle=page.locator('.pm-chip [data-pcp-min]');
    assert.equal(await toggle.innerText(),'详情');
    await toggle.click();
    await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('就是推荐的队伍'));
    await toggle.click();
    await page.waitForFunction(()=>document.querySelector('.pm-chip [data-pcp-min]')?.innerText==='详情');
  }
  assert.deepEqual(await page.evaluate(()=>[opened,closed407,kicks,swaps.length]),[1,0,0,data.swaps.length]);
 }
 if(mode.includes('hold')){
   // A real press can straddle several frames. Cancelling the picker must
   // not slide the native button away from the finger on pointerdown.
   const close=page.locator('[data-evt-close]'),r=await close.boundingBox();
   const hit=await page.evaluate(({x,y,width:w,height:h})=>document.elementFromPoint(x+w/2,y+h/2)?.closest('[data-evt-close]')?.textContent||document.elementFromPoint(x+w/2,y+h/2)?.outerHTML.slice(0,110),r);
   assert.equal(hit,'关闭',JSON.stringify({r,hit}));
   await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();
   await page.waitForTimeout(320);
   assert.deepEqual(await close.boundingBox(),r,'button moved while pressed');
   await page.mouse.up();
 }else await page.locator('[data-evt-close]').click();
 await page.waitForTimeout(180);
 assert.equal(await page.locator('#evt-pick.open,.pm-chip:visible').count(),0);
 assert.deepEqual(await page.evaluate(()=>[opened,closed407,kicks]),[1,1,0]);
 assert.deepEqual(errors,[]);console.log('PASS',mode);
 }catch(err){console.log('FAIL',mode,errors.slice(0,2),JSON.stringify(await page.evaluate(()=>st407())));throw err}
}).catch(e=>{console.error(e.message.slice(0,196));process.exitCode=1});
