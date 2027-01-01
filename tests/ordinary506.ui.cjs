'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.env.ENGINE407||'chromium';
const shots=process.env.PCP_SHOTS;
const source=fs.readFileSync('chrome/app.js','utf8')
 .replace('function render(){','function render(){window.paints506=(window.paints506||0)+1;');
const app=source.replace('window.PCP_APP={setSnap,',`window.PCP_APP={samePanelNode638,sprImg,refresh506:()=>{MAINHTML=null;render()},fixture:(id,disabled=false)=>{
 const s=PCP.slim({trainer:{id,since:11},mons:[],team:[],dex:{25:{caught:1},1:{caught:1},7:{caught:1},10:{caught:1}},wildN:32000,
  adv:{chapter:0,unlocked:101,badges:{},capture:{on:!disabled,shiny:true,target:'new'},gifts:{},nodes:[{name:'Route 1',type:'wild'}]}});
 TAB='wild';MAINHTML=null;huntByPeriod=true;huntOpen=true;guide105=false;wildEdit=null;
 setSnap(s,'manual');
},view506:()=>({q:WQUEUE.items.map(x=>[x.at,x.formId,x.normal506]),rows:ordinary506?.rows.length,query:ordinary506?.query,owner:PCP.ugOwner(SNAP),open:!!ordinary506,only:WCATCH505}),
change506:patch=>{SNAP={...SNAP,...patch}},setSnap,`);
async function run(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,timezoneId:'Asia/Shanghai'});
  await page.clock.setFixedTime(Date.UTC(2027,0,1,2));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6000);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file='chrome'+u.pathname;
    if(u.origin!=='http://localhost'||!/^\/[\w./-]+$/.test(u.pathname)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return u.pathname==='/app.js'?r.fulfill({contentType:'text/javascript',body:app}):r.fulfill({path:file});
  });
  await page.addInitScript(version=>{
    const memory={};
    const post=Worker.prototype.postMessage;
    window.calls506=[];
    Worker.prototype.postMessage=function(m,...args){
      if(m?.t==='ordinary506'){
        calls506.push([m.options.mode,m.options.query,m.options.limit,m.snap.mons.length]);
        if(window.delay506){
          const delayed=this.onmessage;window.delay506=false;
          window.late506=()=>delayed({data:{rows:[],why:'stale reply'}});return;
        }
        if(window.fail506){
          window.fail506=false;queueMicrotask(()=>this.onmessageerror?.({}));return;
        }
      }
      return post.call(this,m,...args);
    };
    const write=Storage.prototype.setItem;
    window.writes506=0;
    Storage.prototype.setItem=function(k,v){
      if(k==='gachamon-save-v1'){writes506++;throw Error('game write')}
      return write.call(this,k,v);
    };
    window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
  },require('../chrome/manifest.json').version);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.moves&&PCP_APP.data().capture&&PCP_APP.data().wild&&PCP_APP.data().endgame565);
  page.on('pageerror',e=>console.error(e.message));
  await page.evaluate(()=>PCP_APP.fixture(100));
  const state=()=>page.evaluate(()=>PCP_APP.view506());
  const calls=()=>page.evaluate(()=>calls506.length);
  const shot=async label=>{
    if(!shots)return;
    fs.mkdirSync(shots,{recursive:true});
    await page.screenshot({path:path.join(shots,'ordinary-'+engine+'-'+width+'-'+label+'.png')});
  };
  const first=page.locator('[data-normal506=open]');
  assert.equal(await first.count(),1);
  assert.equal(await calls(),0);
  const entry=await first.evaluate(el=>{
    const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    const q=document.querySelector('#wild-search').getBoundingClientRect();
    return {x,y,ok:el===document.elementFromPoint(x,y)&&r.bottom<=innerHeight&&q.right<=r.left&&q.top<=y&&q.bottom>=y};
  });
  assert(entry.ok,JSON.stringify(entry));
  await shot('entry');
  if(width<1000)await page.touchscreen.tap(entry.x,entry.y);else await page.mouse.click(entry.x,entry.y);
  await page.locator('#query506').waitFor();
  await page.locator('[data-normal506=book]:enabled').first().waitFor();
  assert(!await page.locator('#wild-search').isVisible());
  assert.equal(await page.evaluate(()=>scrollY),0,'first ordinary target needs no scrolling');
  const defaultList=()=>page.locator('[data-normal-id]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.normalId,n.innerText]));
  const fresh=await defaultList(),cold=await calls();
  for(let i=0;i<2;i++){
    await first.click();await page.locator('#wild-search').waitFor();
    await first.click();await page.locator('[data-normal506=book]:enabled').first().waitFor();
    assert.deepEqual(await defaultList(),fresh,'same ordinary results after returning');
  }
  assert.equal(await calls(),cold,'reopening the same default list restarted the worker');
  if(width===390){
    const t=Date.UTC(2027,0,1,2);
    let jobs=cold;
    const reopen=async (when,patch)=>{
      await first.click();
      if(patch)await page.evaluate(p=>PCP_APP.change506(p),patch);
      await page.clock.setFixedTime(when);
      await first.click();await page.locator('#ordinary506 .ordinary-wait').waitFor({state:'detached'});
      assert.equal(await calls(),++jobs,'stale ordinary list reused');
    };
    await reopen(t+60000);
    await reopen(t+5000);
    await reopen(t+6000,{wildN:32001});
    await reopen(t+7000,{wildN:32000,buffs:{capture:{until:t+8000}}});
    await reopen(t+8000);
    await reopen(t+3599900);
    await reopen(t+3600000);
    await reopen(t+3601000,{capture505:{on:false}});
    assert.equal(await page.locator('[data-normal506=book]').count(),0);
    await first.click();await page.evaluate(()=>PCP_APP.fixture(100));
    await page.clock.setFixedTime(t);
    await first.click();await page.locator('[data-normal506=book]:enabled').first().waitFor();
    assert.deepEqual(await defaultList(),fresh);
    // A closed list must not outlive its queue, even without a new snapshot.
    await page.locator('[data-normal506=book]:enabled').first().click();
    await page.waitForFunction(()=>PCP_APP.view506().q.length===1);
    const booked=(await state()).q[0][1],n=await calls();
    await first.click();await first.click();
    await page.locator('[data-normal506=book]:enabled').first().waitFor();
    assert.equal(await calls(),n+1,'queue changed while viewing the default list');
    assert.equal(await page.locator('[data-normal-id="'+booked+'"]').count(),0);
    await page.locator('[data-wq-del]').first().click();
    await page.waitForFunction(()=>!PCP_APP.view506().q.length);
    await first.click();
    await page.evaluate(()=>{window.delay506=true});
    await first.click();await page.locator('#ordinary506 .ordinary-wait').waitFor();
    await first.click();await page.evaluate(()=>late506());
    assert(!await page.locator('#query506').count(),'late worker reopened a closed panel');
    await first.click();await page.locator('[data-normal506=book]:enabled').first().waitFor();
    assert.deepEqual(await defaultList(),fresh);
  }
  await first.click();
  await page.locator('#wild-search').waitFor();
  await page.locator('[data-ws-toggle=ws-filter]').click();
  const enabled=page.locator('#ws-filter [data-wcatch505=hit]');
  assert.equal(await enabled.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-catch505=escape]').count(),0);
  await page.locator('#ws-filter [data-wcatch505=all]').click();
  await page.waitForFunction(()=>!PCP_APP.view506().only);
  assert(await page.locator('[data-catch505]').count()>0);
  await enabled.click();
  await first.click();
  await page.locator('#query506').waitFor();
  assert(!await page.locator('#wild-search').isVisible());
  assert(!await enabled.isVisible());
  const button=page.locator('[data-normal506=book]:enabled').first();
  await button.waitFor();
  // Locator.click() scrolls automatically. Require a direct hit on the
  // first visible choice and the search box before attempting any click.
  const visible=async()=>page.evaluate(()=>{
    const rect=el=>{
      const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return {x,y,ok:r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(x,y))};
    };
    return {input:rect(document.querySelector('#query506')),btn:rect(document.querySelector('[data-normal506=book]:enabled'))};
  });
  const direct=async side=>{
    const r=await visible();
    assert(r.input.ok&&r.btn.ok,JSON.stringify(r));
    if(!side)return;
    const {x,y}=r.btn;
    if(width<1000)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
  };
  const target=await button.evaluate(x=>x.closest('[data-normal-id]').dataset.normalId);
  assert(target);
  const layout=await page.locator('#ordinary506').evaluate(x=>[x.scrollWidth,x.clientWidth,x.querySelector('[data-normal506=book]').getBoundingClientRect().right]);
  assert(layout[0]<=layout[1]+2&&layout[2]<=width,JSON.stringify(layout));
  if(width===390){
    const img=button.locator('xpath=ancestor::article[1]').locator('img').first();
    await page.waitForFunction(()=>document.querySelector('#ordinary506 [data-normal-id] img')?.classList.contains('x'));
    const samples=await img.evaluate((el,id)=>{
      const {samePanelNode638:equal,sprImg}=PCP_APP,t=document.createElement('template');
      const same=(form,shiny,extra='')=>{
        t.innerHTML='<span class="ws-face" data-number="'+el.parentNode.dataset.number+'" aria-hidden="true">'+sprImg(form,shiny,'sm')+extra+'</span>';
        return equal(el.parentNode,t.content.firstElementChild);
      };
      return [same(id,false),same(id,true),same(id+1,false),same(id,false,'已变化')];
    },+target);
    assert.deepEqual(samples,[true,false,false,false],'only the same fallback may stay attached');
  }
  const back=await first.elementHandle();
  await shot('open');await direct(true);
  await page.waitForFunction(()=>PCP_APP.view506().q.length===1);
  const q=(await state()).q;assert.equal(q[0][1],+target);assert.equal(q[0][2],'new');
  await page.locator('[data-wq-del]').first().click();
  await page.waitForFunction(()=>!PCP_APP.view506().q.length);
  await page.locator('[data-wq-toast]').filter({hasText:'已取消'}).waitFor();
  assert(await back.evaluate(n=>n.isConnected&&n===document.querySelector('[data-normal506=open]')),
    'booking and cancellation must preserve the return control');
  await page.locator('[data-normal506=add]').click();
  await page.locator('[data-normal506=add][aria-pressed=true]').waitFor();await button.waitFor();
  await page.fill('#query506','皮卡丘');await page.locator('#search506 button').click();
  await page.waitForFunction(()=>PCP_APP.view506().rows===1&&document.querySelectorAll('[data-normal-id]').length===1&&!!document.querySelector('[data-normal-id="25"]'));
  assert.equal(await page.locator('[data-normal-id]').count(),1);
  await direct(false);
  await shot('found');
  const before=await calls(),input=page.locator('#query506');
  await input.focus();
  await input.evaluate(n=>{window.searchNode506=n;window.paints506=0});
  await page.waitForFunction(()=>document.activeElement===searchNode506);
  for(let i=0;i<4;i++)await input.press('Enter');
  await page.locator('[data-normal506=add]').click();
  assert.equal(await calls(),before,'identical query and mode must reuse the live search');
  assert.equal(await page.evaluate(()=>paints506),0);
  // Clicking the category legitimately moves focus to the button. Begin
  // the typing check after the field has focus again, on the same node.
  await input.focus();
  await page.waitForFunction(()=>document.activeElement===searchNode506);
  await page.evaluate(()=>{window.lost506=0;searchNode506.addEventListener('blur',()=>lost506++)});
  await input.fill('绿毛虫');
  assert.equal(await page.locator('[data-normal506=book]:visible').count(),0,'never book the previous name');
  await page.locator('[data-normal-id="10"]').waitFor();
  await page.waitForFunction(()=>PCP_APP.view506().query==='绿毛虫');
  assert.equal(await calls(),before+1);
  assert.deepEqual((await state()).q,[]);
  assert(await page.evaluate(()=>!lost506&&document.activeElement===searchNode506),'query lost focus or IME');
  await page.evaluate(legacy=>{
    const main=document.querySelector('#main'),old=document.createElement('div');
    if(legacy)Object.defineProperty(main,'moveBefore',{value:undefined});
    old.id='old-card506';main.prepend(old);PCP_APP.refresh506();
  },width===357);
  await page.waitForFunction(()=>paints506>0&&!document.getElementById('old-card506')&&!!document.querySelector('[data-snipe-slot] summary'));
  await page.evaluate(()=>{window.paints506=0});
  assert(await page.evaluate(()=>!lost506&&document.activeElement===searchNode506),'live update interrupted search input');
  await page.evaluate(()=>{
    const el=document.querySelector('#query506');
    el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    el.value='皮';el.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));
  });
  await page.waitForTimeout(460);
  assert.equal(await calls(),before+1,'composition started an interim search');
  assert.equal(await page.locator('[data-normal506=book]:visible').count(),0);
  await page.evaluate(()=>{
    const el=document.querySelector('#query506');el.value='皮卡丘';
    el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));
    el.dispatchEvent(new InputEvent('input',{bubbles:true}));
  });
  await page.locator('[data-normal-id="25"]').waitFor();
  assert.equal(await calls(),before+2);
  await input.fill('皮卡');await input.fill('＃２５');await input.press('Enter');
  await page.locator('[data-normal-id="25"]').waitFor();
  assert.equal(await calls(),before+3,'quick inputs count as one search');
  assert.equal(await page.evaluate(()=>paints506),0,'searching should not redraw all other panels');
  assert(await page.evaluate(()=>document.activeElement===searchNode506));
  await shot('number');
  if(width===390){
    await page.evaluate(()=>{window.delay506=true});
    await input.fill('绿毛虫');await input.press('Enter');
    await page.waitForFunction(()=>!!window.late506);
    await input.press('Enter');assert.equal(await calls(),before+4,'same pending request');
    await input.fill('皮卡丘');await input.press('Enter');await button.waitFor();
    await page.evaluate(()=>late506());
    assert.equal(await page.locator('[data-normal-id="25"]').count(),1);
    await page.evaluate(()=>{window.fail506=true});
    await input.fill('10');await input.press('Enter');
    await page.waitForFunction(()=>document.querySelector('#ordinary506').textContent.includes('请重试'));
    await input.press('Enter');await page.locator('[data-normal-id="10"]').waitFor();
    await input.fill('');await input.press('Enter');await button.waitFor();
    assert((await state()).rows>1);
    await input.fill('皮卡丘');await input.press('Enter');await page.locator('[data-normal-id="25"]').waitFor();
    const current=await calls();
    await page.clock.setFixedTime(Date.UTC(2027,0,1,2,2));
    await input.press('Enter');await button.waitFor();
    assert.equal(await calls(),current+1,'expired search');
    await page.evaluate(()=>PCP_APP.change506({mons:[{i:25,borrowed:true},{i:25,lent:true},{i:25,u:'f:demo'}]}));
    await input.press('Enter');await button.waitFor();
    assert.equal(await calls(),current+2,'new snapshot');
    assert.equal(await page.evaluate(()=>calls506.at(-1)[3]),0,'exclude loans from own storage');
  }
  await direct(true);
  await page.waitForFunction(()=>PCP_APP.view506().q[0]?.[2]==='add');
  assert.equal((await state()).q[0][1],25);
  await page.locator('[data-normal-id="25"] [data-normal506=book]:disabled').waitFor();
  await shot('booked');
  await page.locator('[data-wq-del]').first().click();
  await page.waitForFunction(()=>!PCP_APP.view506().q.length);
  await input.fill('10');await input.press('Enter');await page.locator('[data-normal-id="10"]').waitFor();
  await page.evaluate(()=>PCP_APP.change506({capture505:{on:false}}));
  await button.click();
  await page.waitForFunction(()=>document.getElementById('ordinary506').textContent.includes('开启捕捉'));
  assert.deepEqual((await state()).q,[]);
  await input.fill('皮卡丘');
  const previous=await calls();
  await page.evaluate(()=>PCP_APP.fixture(101,true));
  assert.equal((await state()).open,false);
  await page.locator('[data-normal506=open][aria-expanded=false]').waitFor();
  await page.waitForTimeout(430);assert.equal(await calls(),previous,'draft crossed trainer boundary');
  await first.click();
  await page.waitForFunction(()=>document.getElementById('ordinary506').textContent.includes('开启捕捉'));
  await first.click();
  assert.equal((await state()).open,false);assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(()=>writes506),0);
  console.log(engine,width,'direct taps, shiny filter, ordinary new/+1, IME, auto, retry, queue, remove, owner, off, width OK',await calls());
  await page.close();
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[320,720],[357,556],[820,1180],[1280,800]])await run(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
