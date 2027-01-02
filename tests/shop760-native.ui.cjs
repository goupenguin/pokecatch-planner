'use strict';
// Offline 0.6.401 and 0.6.41, fresh synthetic trainers only. The shared fixture intercepts
// every request, serves local CSS/JS and substitutes 1 px artwork.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
process.env.PCP_CLIENT||='0640';
const {selected}=require('./client673.cjs'),{open}=require('./vx633-all-teamswitch-matrix.test.cjs');
assert(selected.version==='0.6.401'||selected.rules641,'unexpected pinned shop client '+selected.version);
console.log('SHOP760',selected.version,selected.build);
const engine=process.argv[2]||process.env.ENGINE407||'chromium',shots=process.env.SHOTS760||'dist/shop760';
const box='[data-pcp=shop760]',start='[data-sell760]',settings='[data-settings760]',status=box+' [role=status]';
const basics={'exp-candy-s':9,'exp-candy-m':7,'exp-candy-xl':2,'exp-candy-big':4,'rare-candy':2,
  'fire-stone':5,'water-stone':2,'thunder-stone':1,protector:2,'berry-oran':8,'berry-pecha':3,
  'razz-berry':1,'pinap-berry':5,'dome-fossil':7,'sail-fossil':2,coin:2000,'no-price':82};
const cash=100007;
async function pageFor(browser,width,height,zh=true){
  // Install the local translation before the public app reads LANG_PICK.
  const locale={async newPage(options){
    const page=await browser.newPage(options),add=page.addScriptTag.bind(page);
    page.addScriptTag=async opts=>{
      if(opts.content?.includes('window.client633=')){
        page.addScriptTag=add;
        await page.evaluate(()=>{window.LANG_PICK={pref:'zh-Hans',lang:'zh-Hans',LANGS:['zh-Hans','fr']}});
        await add({path:path.join(process.env.PCP_DIST633||'dist','public-0640-zh.js')});
      }
      return add(opts);
    };
    return page;
  }};
  const p=await open(zh?locale:browser,width,height);
  p.setDefaultTimeout(7000);
  await p.evaluate(([items,money])=>{
    const a=client633,G=a.Game,s=G.S,shop=a.Screens.shop;
    window.screen633='shop';
    document.querySelectorAll('.screen.active').forEach(n=>n.classList.remove('active'));
    document.getElementById('screen-shop').classList.add('active');
    s.money=money;s.items=items;s.dex={};s.stats.sold=0;s.stats.moneyIn=0;
    G.save();
    a.App.refresh=()=>{
      document.getElementById('money').textContent=s.money.toLocaleString(document.documentElement.lang);
      shop.render();
    };
    shop.init();shop.enter();a.App.refresh();
    const old=G.sell,write=Storage.prototype.setItem;
    window.audit760={calls:[],clicks:0,writes:0};
    G.sell=function(key,n){
      audit760.calls.push([key,n]);audit760.selling=true;
      try{return old.call(this,key,n)}finally{audit760.selling=false}
    };
    Storage.prototype.setItem=function(k,v){
      if(k===a.CONFIG.SAVE_KEY&&!audit760.selling)audit760.writes++;
      return write.call(this,k,v);
    };
    document.addEventListener('click',e=>{if(e.target.closest?.('#screen-shop button.sell'))audit760.clicks++},true);
  },[basics,cash]);
  for(const f of require('../chrome/manifest.json').content_scripts[0].js)await p.addScriptTag({path:'chrome/'+f});
  await p.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
  assert.equal(await p.locator(box).count(),0,'no shop tools on buy page');
  await p.evaluate(()=>document.querySelector('[data-sh-mode=sell]').click());
  await p.waitForSelector(settings);
  await p.waitForFunction(()=>document.querySelector('[data-settings760]')?.disabled===false);
  return p;
}
async function configure(p,key,n){
  const check=p.locator('[data-item760='+key+']');
  const keep=p.locator('[data-keep760='+key+']');
  await check.check();
  if(n===0)await p.locator('[data-clear760='+key+']').check();
  else{
    await p.locator('[data-reserve760='+key+']').check();
    await keep.fill(String(n));
  }
}
const audit=p=>p.evaluate(()=>({calls:audit760.calls,clicks:audit760.clicks,writes:audit760.writes,
  bag:client633.Game.S.items,money:client633.Game.S.money,sales:client633.Game.S.stats.sold,
  state:document.querySelector('[data-pcp=shop760] [role=status]')?.innerText||'',errors:window.__pcpGameErrors588||[]}));
async function shot(p,width,kind){
  await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const result=await p.evaluate(()=>{
    const node=document.querySelector('[data-pcp=shop760]'),b=node.getBoundingClientRect(),bad=[];
    const clipped=(e,r)=>{
      const cx=r.left+r.width/2,cy=r.top+r.height/2;
      for(let parent=e.parentElement;parent&&parent!==node;parent=parent.parentElement){
        const css=getComputedStyle(parent),overflow=css.overflow+css.overflowX+css.overflowY;
        if(!/(auto|scroll|hidden|clip)/.test(overflow))continue;
        const pr=parent.getBoundingClientRect();
        if(cx<pr.left||cx>pr.right||cy<pr.top||cy>pr.bottom)return true;
      }
      return false;
    };
    for(const e of node.querySelectorAll('button,input')){
      if(!e.getClientRects().length)continue;
      const r=e.getBoundingClientRect();
      if(clipped(e,r))continue;
      const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      if(r.left<b.left-1||r.right>b.right+1||r.width<16||r.bottom>innerHeight||!e.contains(hit))bad.push([e.outerHTML.slice(0,80),hit?.outerHTML?.slice(0,80)]);
    }
    const native=document.querySelector('#shop-grid .sh-tabs').getBoundingClientRect();
    const toasts=[...document.querySelectorAll('#toasts .toast')].filter(t=>t.getClientRects().length&&t.textContent.includes('₽'));
    return {bad,overlap:b.bottom>native.top+0.5,wide:node.scrollWidth>node.clientWidth+1||b.right>innerWidth,left:b.left<0,toasts:toasts.length};
  });
  await p.screenshot({path:path.join(shots,[engine,width,kind].join('-')+'.png')});
  assert.deepEqual(result,{bad:[],overlap:false,wide:false,left:false,toasts:0},kind+': '+JSON.stringify(result));
}
async function normal(browser,width,height){
  const p=await pageFor(browser,width,height);
  try{
    const run=p.locator(start),btn=p.locator(settings),info=p.locator('[data-preview760]');
    assert.equal(await run.isDisabled(),true);await btn.click();
    assert.equal(await p.locator('[data-item760]:checked').count(),0);
    await configure(p,'berry-oran',2);await configure(p,'berry-pecha',2);await configure(p,'fire-stone',2);await configure(p,'sail-fossil',0);
    assert.equal(await p.locator('[data-id=dome-fossil]').count(),0,'unregistered story trade cannot be sold');
    assert.equal(await info.innerText(),'4 种 · 12 件 · +98,500 ₽');
    const changes=await p.evaluate(()=>{
      const node=document.querySelector('[data-pcp=shop760]'),field=node.querySelector('[data-keep760=fire-stone]');
      field.focus();
      const top=field.getBoundingClientRect().top;
      const mo=new MutationObserver(()=>{});mo.observe(node,{subtree:true,attributes:true,childList:true,characterData:true});
      for(let i=0;i<12;i++){client633.Screens.shop.render();window.dispatchEvent(new Event('pcp-save-ready'))}
      return {same:node===document.querySelector('[data-pcp=shop760]'),focus:field===document.activeElement,
        shift:Math.abs(top-field.getBoundingClientRect().top),changes:mo.takeRecords().length};
    });
    assert.deepEqual(changes,{same:true,focus:true,shift:0,changes:0});
    await shot(p,width,'settings');
    await btn.click();await shot(p,width,'preview');
    await run.evaluate(n=>n.click());await p.waitForTimeout(310);
    assert.deepEqual((await audit(p)).calls,[],'synthetic click rejected');
    if(width===390)await run.tap();else await run.click();
    await p.waitForFunction(()=>audit760.calls.length>=1);
    await shot(p,width,'selling');
    await p.waitForFunction(()=>document.querySelector('[data-pcp=shop760] [role=status]').textContent.startsWith('完成'));
    const result=await audit(p);
    assert.deepEqual(result.calls,[['fire-stone',3],['berry-oran',6],['berry-pecha',1],['sail-fossil',2]]);
    assert.equal(result.clicks,4);assert.equal(result.sales,98500);assert.equal(result.money,cash+98500);
    assert.deepEqual(result.bag,{...basics,'fire-stone':2,'berry-oran':2,'berry-pecha':2,'sail-fossil':0});
    assert.equal(result.writes,0);assert.deepEqual(result.errors,[]);
    assert.equal(await run.isDisabled(),true);
    await shot(p,width,'complete');
    await p.evaluate(()=>document.querySelector('[data-sh-mode=buy]').click());
    assert.equal(await p.locator(box).count(),0);
    await p.evaluate(()=>document.querySelector('[data-sh-mode=sell]').click());
    await btn.click();
    // The native shop removes zero-stock rows. Settings follow the current
    // catalog, while the saved value is kept and will return with the row.
    assert.equal(await p.locator('[data-item760]:checked').count(),3);
    assert.equal(await p.locator('[data-keep760=sail-fossil]').count(),0);
    assert.deepEqual(p.errors,[]);
    console.log('PASS',engine,width+'x'+height,result.state,JSON.stringify(changes));
  }finally{await p.close()}
}
async function safety(browser){
  const p=await pageFor(browser,390,844),run=p.locator(start),panel=p.locator(settings);
  try{
    await panel.click();
    await configure(p,'berry-oran',2);await configure(p,'berry-pecha',2);
    const keep=p.locator('[data-keep760=berry-oran]');
    for(const n of ['','0','-2','1.2','1e2','9007199254740992']){
      await keep.fill(n);
      assert.equal(await run.isDisabled(),true,'blocked '+n);
    }
    await keep.fill('8');
    assert.equal(await run.isDisabled(),false,'a per-item reserve equal to stock is valid');
    assert.equal(await p.locator('[data-preview760]').innerText(),'1 种 · 1 件 · +500 ₽');
    await keep.fill('9');
    assert.equal(await run.isDisabled(),false,'a reserve above stock is valid and sells nothing from that item');
    assert.equal(await p.locator('[data-preview760]').innerText(),'1 种 · 1 件 · +500 ₽');
    await keep.fill('2');
    assert.equal(await p.locator('[data-preview760]').innerText(),'2 种 · 7 件 · +3,500 ₽');
    await panel.click();
    await p.evaluate(()=>{
      const native=document.querySelector('.sh-item[data-id=berry-oran]');
      for(const key of ['unknown-berry','it:berry-oran','__proto__']){
        const clone=native.cloneNode(true);clone.dataset.id=key;native.after(clone);
      }
      const stop=document.querySelector('[data-item760=rare-candy]');
      stop.click();stop.closest('label').click();
      document.querySelector('[data-sell760]').click();
    });
    await p.waitForTimeout(290);
    assert.deepEqual((await audit(p)).calls,[]);
    assert.equal(await p.locator('[data-item760=rare-candy]').isChecked(),false,'untrusted checkbox and label clicks must not persist');
    await p.evaluate(()=>window.dispatchEvent(new Event('pcp-save-ready')));
    assert.equal(await p.locator('[data-preview760]').innerText(),'2 种 · 7 件 · +3,500 ₽');
    // Poison the preview between rendering and the player's click. Do not
    // normalize bad native fields or let a forged row consume another item.
    const corrupt=['price','total','unit','max','have','icon','disabled','hidden','duplicate','wallet','mode'];
    for(const key of corrupt){
      await p.evaluate(k=>{
        client633.Screens.shop.render();
        const r=document.querySelector('.sh-item[data-id=berry-oran]'),get=s=>r.querySelector(s);
        if(k==='price')get('small').textContent='单价 5.00 ₽';
        if(k==='total')get('.total').textContent='+5,00 ₽';
        if(k==='unit')get('.unit').textContent='2/8';
        if(k==='max')get('input').max='8.0';
        if(k==='have')get('.have').textContent='×08';
        if(k==='icon')get('img').src='assets/items/pinap-berry.png';
        if(k==='disabled')get('button.sell').disabled=true;
        if(k==='hidden')get('button.sell').hidden=true;
        if(k==='duplicate')r.after(r.cloneNode(true));
        if(k==='wallet')document.querySelector('#shop-sum b').textContent='100,008 ₽';
        if(k==='mode')document.querySelector('[data-sh-mode=buy]').classList.add('on');
        window.dispatchEvent(new Event('pcp-save-ready'));
      },key);
      assert.equal(!await run.count()||await run.isDisabled(),true,key);
    }
    await p.evaluate(()=>client633.Screens.shop.render());
    await p.waitForFunction(()=>document.querySelector('[data-sell760]')?.disabled===false);
    await run.dblclick();await p.waitForTimeout(560);
    assert.deepEqual((await audit(p)).calls,[],'double tap');
    for(const kind of ['stop','keyboard','blur','offline','disconnected','modal','shiny','handoff','stale','native-input','lost','switch','account']){
      await p.waitForFunction(()=>document.querySelector('[data-sell760]')?.disabled===false);
      await run.click();
      if(kind==='stop')await run.click();
      else if(kind==='keyboard')await p.keyboard.press('Escape');
      else await p.evaluate(k=>{
        const G=client633.Game;
        if(k==='blur'||k==='offline')window.dispatchEvent(new Event(k));
        if(k==='disconnected')window.ONLINE=0;
        if(k==='modal')document.querySelector('#modal-root').classList.add('open');
        if(k==='shiny')document.querySelector('#enemy-slot').insertAdjacentHTML('beforeend','<i class="shiny probe760"></i>');
        if(k==='handoff'){window.orig760=window.__pcpWildHandoff;window.__pcpWildHandoff=()=>({yield:true})}
        if(k==='stale')document.querySelector('#shop-sum b').textContent='100,009 ₽';
        if(k==='native-input')document.querySelector('.sh-item[data-id=berry-oran] input').oninput=()=>{};
        if(k==='lost')document.querySelector('.sh-item[data-id=berry-oran] input').addEventListener('input',()=>client633.Screens.shop.render(),{once:true});
        if(k==='switch')document.querySelector('[data-sh-mode=buy]').click();
        if(k==='account'){G.S.trainer.id++;G.save()}
      },kind);
      await p.waitForTimeout(350);
      assert.deepEqual((await audit(p)).calls,[],kind);
      assert.equal((await audit(p)).clicks,0,kind);
      assert.equal(await p.evaluate(()=>document.querySelector('[data-sell760]')?.textContent==='停止出售'),false,kind);
      await p.evaluate(k=>{
        if(k==='disconnected')window.ONLINE=1;
        if(k==='handoff')window.__pcpWildHandoff=window.orig760;
        document.querySelector('.probe760')?.remove();document.querySelector('#modal-root').classList.remove('open');
        if(k==='switch')document.querySelector('[data-sh-mode=sell]').click();
        client633.Screens.shop.render();
      },kind);
    }
    await p.waitForFunction(()=>window.__pcpFastSave?.(['trainer'])?.trainer?.id===634);
    await panel.click();
    assert.equal(await p.locator('[data-item760]:checked').count(),0,'new account starts empty');
    await configure(p,'fire-stone',0);
    await p.evaluate(()=>{const G=client633.Game;G.S.trainer.id--;G.save()});
    await p.waitForFunction(()=>window.__pcpFastSave?.(['trainer'])?.trainer?.id===633);
    await panel.click();
    assert.equal(await p.locator('[data-item760=berry-oran]').isChecked(),true);
    assert.equal(await p.locator('[data-item760=fire-stone]').isChecked(),false);
    assert.equal(await keep.inputValue(),'2');
    assert.deepEqual((await audit(p)).calls,[]);assert.deepEqual(p.errors,[]);
    console.log('PASS',engine,'7 invalid/empty cases,',corrupt.length,'DOM guards, takeover, shutdown, double tap, isolated settings, zero native sale clicks');
  }finally{await p.close()}
}
async function receipts(browser){
  for(const kind of ['money','sold','income','qty','other','dom','wallet','account','shiny','blur','missing']){
    const p=await pageFor(browser,390,844,false);
    try{
      await p.locator(settings).click();await configure(p,'berry-oran',2);
      await p.locator(settings).click();
      await p.evaluate(k=>{
        const a=client633,G=a.Game,s=G.S,draw=a.App.refresh;
        // Inject faults in the fixture after the real native handler returns.
        a.App.refresh=()=>{
          if(k==='money')s.money++;
          if(k==='income')s.stats.moneyIn++;
          if(k==='sold')s.stats.sold--;
          if(k==='qty')s.items['berry-oran']++;
          if(k==='other')s.items['berry-pecha']++;
          if(k==='wallet')s.link={side:'to',stash:{items:{},money:0}};
          if(k==='account')s.trainer.since++;
          if(['money','income','sold','qty','other','wallet','account'].includes(k))G.save();
          draw();
          if(k==='shiny')window.__pcpWildHandoff=()=>({yield:true});
          if(k==='blur')window.dispatchEvent(new Event('blur'));
          if(k==='dom')document.querySelector('#shop-sum b').textContent='1 ₽';
        };
        if(k==='missing')document.querySelector('[data-id=berry-oran] button.sell').onclick=()=>{};
      },kind);
      await p.locator(start).click();
      await p.waitForFunction(()=>audit760.clicks>=1);
      await p.waitForFunction(()=>document.querySelector('[data-sell760]')?.textContent==='一键卖垃圾');
      await p.waitForTimeout(520);
      const result=await audit(p);
      assert.equal(result.clicks,1,kind+' must not retry');
      assert.deepEqual(result.calls,kind==='missing'?[]:[['berry-oran',6]],kind);
      if(kind!=='account')assert.match(result.state,/已停止/,kind);
      assert.doesNotMatch(result.state,/完成|已确认 6 件/,kind);
      assert.deepEqual(result.errors,[],kind);assert.deepEqual(p.errors,[],kind);
      console.log('PASS',engine,kind,'no retry, clicks',result.clicks,result.state);
    }finally{await p.close()}
  }
  for(const kind of ['midstop','midaccount']){
    const p=await pageFor(browser,390,844,false);
    try{
      await p.locator(settings).click();
      await configure(p,'berry-oran',2);await configure(p,'berry-pecha',2);
      await p.locator(settings).click();
      await p.locator(start).click();
      await p.waitForFunction(()=>audit760.calls.length===1&&document.querySelector('[data-pcp=shop760] [role=status]')?.textContent.includes('已确认 1 / 2'));
      if(kind==='midstop')await p.locator(start).click();
      else await p.evaluate(()=>{const G=client633.Game;G.S.trainer.id++;G.save();audit760.writes=0});
      await p.waitForFunction(()=>document.querySelector('[data-sell760]')?.textContent==='一键卖垃圾');
      await p.waitForTimeout(350);
      const result=await audit(p);
      assert.deepEqual(result.calls,[['berry-oran',6]],kind+' must stop before second item');
      assert.equal(result.clicks,1,kind);
      assert.equal(result.bag['berry-oran'],2,kind);
      assert.equal(result.bag['berry-pecha'],3,kind+' second item untouched');
      assert.equal(result.money,cash+3000,kind);
      assert.equal(result.writes,0,kind);
      assert.deepEqual(result.errors,[],kind);assert.deepEqual(p.errors,[],kind);
      console.log('PASS',engine,kind,'stopped after 1st confirmed item, 2nd untouched',result.state);
    }finally{await p.close()}
  }
}
const settingKey=()=>Object.keys(localStorage).find(k=>k.startsWith('pcp-shop760-'));
async function remount(p,data){
  const key=await p.evaluate(settingKey);
  assert(key);
  await p.evaluate(([k,v])=>{
    document.querySelector('[data-sh-mode=buy]').click();
    if(v)localStorage.setItem(k,JSON.stringify(v));
  },[key,data]);
  await p.locator(box).waitFor({state:'detached'});
  await p.evaluate(()=>document.querySelector('[data-sh-mode=sell]').click());
  await p.locator(settings).click();
}
async function scope(browser,width,height){
  const p=await pageFor(browser,width,height),run=p.locator(start);
  try{
    const btn=p.locator(settings),note=p.locator('[data-preview760]');
    const check=p.locator('[data-item760=berry-oran]'),keep=p.locator('[data-keep760=berry-oran]');
    const clear=p.locator('[data-clear760=berry-oran]'),retain=p.locator('[data-reserve760=berry-oran]');
    await btn.click();
    assert.equal(await p.locator('[data-all760],[data-item760^=exp-candy-]').count(),0);
    assert.equal(await p.locator('[data-keep760]:visible,[data-clear760]:visible,[data-reserve760]:visible').count(),0);
    assert.match(await check.evaluate(n=>n.closest('label').innerText),/生效/);
    await shot(p,width,'off');
    await check.check();
    assert(await retain.isChecked()&&await keep.isVisible()&&await clear.isVisible());
    assert.equal(await keep.inputValue(),'1');
    await keep.fill('2');
    assert.equal(await note.innerText(),'1 种 · 6 件 · +3,000 ₽');
    await clear.check();
    assert.equal(await keep.isVisible(),false);
    assert.equal(await note.innerText(),'1 种 · 8 件 · +4,000 ₽');
    await check.uncheck();
    assert(await run.isDisabled()&&await clear.isHidden()&&await keep.isHidden());
    await remount(p);
    assert.equal(await check.isChecked(),false);
    await check.check();
    assert(await retain.isChecked()&&await keep.isVisible());
    assert.equal(await keep.inputValue(),'2','re-enabling after remount never reactivates clearing');
    await retain.focus();
    await p.keyboard.press('ArrowRight');
    assert(await clear.isChecked()&&await keep.isHidden(),'keyboard radio switch persists clear mode');
    await p.keyboard.press('ArrowLeft');
    assert(await retain.isChecked()&&await keep.isVisible(),'keyboard radio switch returns to reserve mode');
    assert.equal(await keep.inputValue(),'2');
    await configure(p,'berry-pecha',0);
    await remount(p);
    assert(await p.locator('[data-clear760=berry-pecha]').isChecked());
    assert.equal(await note.innerText(),'2 种 · 9 件 · +4,500 ₽');
    await check.scrollIntoViewIfNeeded();
    const panel=await p.locator('[data-detail760]').boundingBox();
    assert(panel&&panel.y+panel.height<=height-62,'detail visible above navigation');
    await shot(p,width,'keep-clear');
    const quote=await note.innerText();
    await p.evaluate(()=>{
      const native=document.querySelector('.sh-item[data-id=berry-oran]');
      for(const id of ['it:berry-oran','unknown-berry','__proto__','exp-candy-s','exp-candy-m','exp-candy-xl','exp-candy-big']){
        const clone=native.cloneNode(true);clone.dataset.id=id;native.after(clone);
      }
      window.dispatchEvent(new Event('pcp-save-ready'));
    });
    await clear.check();await retain.check();
    assert.equal(await note.innerText(),quote,'unlisted keys do not participate');
    await btn.click();await run.click();
    assert.equal(await check.isDisabled(),true);
    await run.click();
    assert.deepEqual((await audit(p)).calls,[]);
    assert.deepEqual(p.errors,[]);
    console.log('PASS',engine,'scope',width,'per-item opt-in, clear or reserve, aliases excluded, safe stop');
  }finally{await p.close()}
}
async function persistence(browser){
  const p=await pageFor(browser,390,844),btn=p.locator(settings),run=p.locator(start);
  try{
    await btn.click();await configure(p,'berry-oran',2);await configure(p,'sail-fossil',0);
    const key=await p.evaluate(settingKey);
    await btn.click();await run.click();
    await p.waitForFunction(()=>document.querySelector('[data-sell760]').textContent!=='停止出售');
    assert.deepEqual((await audit(p)).calls,[['berry-oran',6],['sail-fossil',2]]);
    await btn.click();await configure(p,'berry-pecha',2);
    const saved=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    console.log('RESTOCK',engine,saved.items['sail-fossil']);
    assert.deepEqual(saved.items['sail-fossil'],{on:true,keep:1,clear:true},'other edits must not drop sold-out items');
    await p.evaluate(()=>{
      const {Game:G,App}=client633;
      G.S.items['sail-fossil']=3;G.save();App.refresh();audit760.writes=0;
    });
    await p.waitForFunction(()=>document.querySelector('[data-clear760=sail-fossil]')?.checked);
    assert.equal(await p.locator('[data-item760=sail-fossil]').isChecked(),true);
    await p.waitForFunction(()=>!document.querySelector('[data-sell760]').disabled);
    await run.click();
    await p.waitForFunction(()=>document.querySelector('[data-sell760]').textContent!=='停止出售');
    assert.deepEqual((await audit(p)).calls.slice(2),[['berry-pecha',1],['sail-fossil',3]]);
    const items={'fire-stone':{on:true,keep:2},'berry-pecha':{on:true,keep:0},'exp-candy-xl':{on:true,keep:0}};
    for(const legacy of [{stone:{on:true,keep:2}},{all:false,items},{all:true,items},{version:2,all:true,items}]){
      await remount(p,legacy);
      assert.equal(await p.locator('[data-item760]:checked').count(),0);
      assert(await run.isDisabled());
      assert.equal(await p.locator('[data-keep760=fire-stone]').inputValue(),'2');
      assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),legacy,'loading must not write');
    }
    await p.locator('[data-item760=fire-stone]').check();
    await p.waitForFunction(()=>!document.querySelector('[data-sell760]').disabled);
    await run.click();
    await p.waitForFunction(()=>document.querySelector('[data-sell760]').textContent!=='停止出售');
    assert.deepEqual((await audit(p)).calls.slice(4),[['fire-stone',3]],'only a fresh opt-in can use the old reserve');
    assert.equal((await audit(p)).writes,0);
    assert.deepEqual(p.errors,[]);
    console.log('PASS',engine,'restock, sold out, migration, raw token and exact native receipts');
  }finally{await p.close()}
}
async function edits(browser){
  const p=await pageFor(browser,390,844),run=p.locator(start),btn=p.locator(settings);
  try{
    await btn.click();await configure(p,'berry-oran',2);
    const key=await p.evaluate(settingKey);
    const other={version:2,items:{'berry-pecha':{on:true,keep:2,clear:false}}};
    await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,other]);
    await p.locator('[data-item760=fire-stone]').click();
    assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),other,'stale edit cannot overwrite another tab');
    assert.equal(await p.locator('[data-item760=berry-pecha]').isChecked(),true);
    assert.equal(await p.locator('[data-item760=berry-oran]').isChecked(),false);
    assert.match(await p.locator(status).innerText(),/设置已变化/);
    await p.evaluate(()=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k.startsWith('pcp-shop760-'))throw new Error('storage unavailable');
        return write.call(this,k,v);
      };
      window.restoreShopWrite=()=>Storage.prototype.setItem=write;
    });
    await p.locator('[data-clear760=berry-pecha]').click();
    assert.equal(await p.locator('[data-item760]:checked').count(),0,'failed write pauses sales');
    assert(await run.isDisabled());
    assert.match(await p.locator(status).innerText(),/设置未保存/);
    await p.evaluate(()=>restoreShopWrite());
    await p.locator('[data-item760=berry-pecha]').check();
    await p.evaluate(()=>document.querySelector('[data-clear760=berry-pecha]').checked=true);
    await run.click();await p.waitForTimeout(350);
    assert.deepEqual((await audit(p)).calls,[],'scripted toggle cannot expand the sale');
    await remount(p,other);
    await p.evaluate(()=>document.querySelector('[data-item760=berry-oran]').checked=true);
    await p.locator('[data-keep760=berry-pecha]').fill('1');
    assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),other,'another control may not persist a scripted toggle');
    await p.evaluate(()=>{document.querySelector('[data-pcp=shop760]').remove();window.dispatchEvent(new Event('pcp-save-ready'))});
    await btn.click();
    assert.equal(await p.locator('[data-item760=berry-pecha]').isChecked(),true,'replaced host remounts visible controls');
    await p.waitForFunction(()=>!document.querySelector('[data-sell760]').disabled);
    await run.click();
    await p.evaluate(k=>localStorage.removeItem(k),key);
    await p.waitForTimeout(370);
    assert.deepEqual((await audit(p)).calls,[],'changed persisted settings cancel pending native action');
    assert.match(await p.locator(status).innerText(),/设置已变化/);
    assert.deepEqual(p.errors,[]);
    console.log('PASS',engine,'cross-tab changes, failed writes, scripted edits and detached settings');
  }finally{await p.close()}
}
async function measures(browser){
  const p=await pageFor(browser,390,844);
  try{
    await p.locator(settings).click();
    await configure(p,'berry-oran',2);
    await p.evaluate(()=>{
      const input=HTMLInputElement.prototype,grid=document.querySelector('#shop-grid'),lookup=grid.querySelectorAll;
      window.work760={catalogs:0,reads:0,controls:document.querySelectorAll('[data-item760]').length};
      for(const key of ['value','checked']){
        const desc=Object.getOwnPropertyDescriptor(input,key);
        Object.defineProperty(input,key,{...desc,get(){
          if(this.matches('[data-keep760],[data-item760],[data-clear760],[data-reserve760]'))work760.reads++;
          return desc.get.call(this);
        }});
      }
      grid.querySelectorAll=function(q){
        if(q.endsWith('.sh-item[data-id]'))work760.catalogs++;
        return lookup.call(this,q);
      };
    });
    const keep=p.locator('[data-keep760=berry-oran]');
    for(let i=0;i<12;i++)await keep.fill(String(i%2+1));
    const work=await p.evaluate(()=>work760);
    assert(work.catalogs<=12&&work.reads<=work.controls*24,'one catalog and one pass over controls per edit');
    const info=await p.locator('[data-preview760]').innerText();
    assert.equal(info,'1 种 · 6 件 · +3,000 ₽');
    assert.deepEqual((await audit(p)).calls,[]);
    console.log('WORK',engine,JSON.stringify(work),info);
  }finally{await p.close()}
}
async function walletFormats(browser){
  const p=await pageFor(browser,390,844),run=p.locator(start);
  try{
    await p.locator(settings).click();await configure(p,'berry-oran',2);
    const cases=['-100,007','+100,007','100x007','10,0,007','100..007','100.00,7','100  007','100007.0','100,008'];
    const bad=[];
    for(const value of [...cases,'100007','100,007','100 007','100 007','100.007']){
      await p.evaluate(v=>{
        client633.Screens.shop.render();
        document.querySelector('#shop-sum b').textContent=v+' ₽';
      },value);
      if(await run.isDisabled()!==cases.includes(value))bad.push(value);
    }
    console.log('WALLET',engine,'unexpected',bad);
    assert.deepEqual(bad,[]);
    await p.evaluate(()=>{
      client633.Screens.shop.render();document.querySelector('#shop-sum b').textContent='-100,007 ₽';
    });
    assert.equal(await run.isDisabled(),true);
    await p.evaluate(()=>document.querySelector('#shop-sum b').firstChild.nodeValue='100,007 ₽');
    await p.waitForFunction(()=>!document.querySelector('[data-sell760]').disabled);
    assert.deepEqual((await audit(p)).calls,[]);
    assert.deepEqual(p.errors,[]);
    console.log('PASS',engine,'wallet grouping, signs, malformed values, locale separators');
  }finally{await p.close()}
}
async function catalog(browser){
  const p=await pageFor(browser,1280,800);
  try{
    const expected=await p.evaluate(()=>{
      const a=client633,G=a.Game,s=G.S;
      for(let n=1;n<=720;n++)s.dex[n]={caught:1};
      const ids=[...a.CONFIG.SHOP.map(x=>x.id),...Object.keys(a.CONFIG.SELL.VALUE)];
      const rows=ids.map((key,i)=>[key,i%4+1]);
      s.items={...Object.fromEntries(rows),coin:20,'unknown-berry':99};
      s.stats.shop760=1;G.save();a.App.refresh();audit760.writes=0;
      const sold=rows.filter(([key])=>!key.startsWith('exp-candy-'));
      for(const [key] of sold){
        if(PCP.pushItemEconomy570(key,{client640:true,dex:s.dex,travelTo:['hoenn','sinnoh','unova']}).sellMoney!==G.sellPrice(key))
          throw new Error('price mismatch: '+key);
      }
      return {items:rows.length,rows:sold,locked:rows.filter(([key])=>key.startsWith('exp-candy-')),total:sold.reduce((n,[,v])=>n+v,0),cash:sold.reduce((n,[k,v])=>n+G.sellPrice(k)*v,0)};
    });
    await p.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats?.shop760===1,null,{timeout:15000});
    await p.locator(settings).click();
    const ids=await p.locator('[data-item760]').evaluateAll(nodes=>nodes.map(n=>n.dataset.item760));
    assert.deepEqual(ids.sort(),expected.rows.map(([k])=>k).sort(),'each sellable item has its own setting');
    assert.equal(expected.locked.length,4);
    for(const id of ids)await configure(p,id,0);
    const info=await p.locator('[data-preview760]').textContent();
    assert.equal(info,expected.rows.length+' 种 · '+expected.total+' 件 · +'+expected.cash.toLocaleString('zh-CN')+' ₽');
    const reads=await p.evaluate(()=>{
      const old=Element.prototype.getClientRects;
      let work=0;
      Element.prototype.getClientRects=function(){if(this.closest('#shop-grid .sh-item'))work++;return old.call(this)};
      try{for(let i=0;i<20;i++)window.dispatchEvent(new Event('pcp-save-ready'))}finally{Element.prototype.getClientRects=old}
      return work;
    });
    assert.equal(reads,0,'unchanged save signals do no layout reads');
    console.log(engine,'catalog',expected.items,info,'repeated layout reads',reads);
    await p.locator(settings).click();await p.locator(start).click();
    await p.waitForFunction(()=>document.querySelector('[data-pcp=shop760] [role=status]')?.textContent.startsWith('完成'),null,{timeout:40000});
    const result=await audit(p);
    assert.equal(result.calls.length,expected.rows.length,result.state);
    assert.deepEqual(result.calls.sort(),expected.rows.sort());
    assert.equal(result.sales,expected.cash);assert.equal(result.money,cash+expected.cash);
    assert.equal(result.clicks,expected.rows.length);assert.equal(result.writes,0);
    for(const [key,n] of expected.locked)assert.equal(result.bag[key],n,key+' remains locked');
    assert.equal(result.bag['unknown-berry'],99);assert.equal(result.bag.coin,20);
    for(const [key] of expected.rows)assert.equal(result.bag[key],0,key);
    assert.deepEqual(result.errors,[]);assert.deepEqual(p.errors,[]);
    console.log('PASS',engine,'individually authorized catalog, native prices, exact receipts',expected.rows.length,result.state);
  }finally{await p.close()}
}
(async()=>{
  fs.mkdirSync(shots,{recursive:true});
  const browser=await play[engine].launch({headless:true});
  const pick=k=>!process.argv[3]||process.argv.slice(3).includes(k);
  try{
    if(pick('layout'))for(const [w,h] of [[390,844],[820,1180],[1280,800]])await normal(browser,w,h);
    if(pick('safety'))await safety(browser);
    if(pick('receipt'))await receipts(browser);
    if(pick('scope'))for(const [w,h] of [[390,844],[820,1180],[1280,800]])await scope(browser,w,h);
    if(pick('persist'))await persistence(browser);
    if(pick('wallet'))await walletFormats(browser);
    if(pick('edits'))await edits(browser);
    if(pick('measures'))await measures(browser);
    if(pick('catalog'))await catalog(browser);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
