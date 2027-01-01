'use strict';
// Exercise the real panel with a synthetic progress update and independent browser profiles.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {observe,roster,visit,frozen,sizes}=require('./planner879.bench.cjs');
const root=path.resolve(process.env.PCP_PANEL879||'chrome');
const version=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8')).version;
async function run(engine){
  const browser=await pw[engine].launch({headless:true});
  try{
    const errors=[];
    const page=await browser.newPage({hasTouch:true,viewport:{width:320,height:720},timezoneId:'Asia/Shanghai'});
    page.setDefaultTimeout(10000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const url=new URL(r.request().url()),file=path.join(root,url.pathname);
      if(url.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(url.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
      return r.abort();
    });
    await page.addInitScript(observe,frozen);
    await page.addInitScript(({snap,version})=>{
      window.snap879=snap;
      window.browser={runtime:{id:'offline',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
        storage:{local:{get:async()=>({pcpSnap:structuredClone(snap)}),set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}};
    },{snap:roster(480),version});
    await page.goto('http://localhost/planner.html');
    await page.waitForFunction(()=>window.boot879?.frame);
    const check=async(group,tab)=>{
      await page.waitForFunction(tab=>document.querySelector('#main')?.dataset.page===tab&&!document.querySelector('#main').inert,tab);
      const state=await page.evaluate(()=>{
        const current=sel=>Array.from(document.querySelectorAll(sel+' [aria-current=page]'),n=>n.dataset.t);
        const row=document.querySelector('.subtabs');
        const b=row?.querySelector('button.on');
        const rb=row?.getBoundingClientRect(),rect=b?.getBoundingClientRect();
        if(b){
          const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
          if(!b.contains(document.elementFromPoint(x,y)))throw Error('covered '+b.textContent);
          if(rect.left<rb.left-2||rect.right>rb.right+2)throw Error('partially hidden '+b.textContent);
        }
        const heights=Array.from(document.querySelectorAll('#tabs button'),n=>n.getBoundingClientRect().height);
        return {main:current('#tabs .main-tabs'),sub:current('#tabs .subtabs'),width:document.documentElement.scrollWidth-innerWidth,
          target:Math.min(...heights),ok:!document.querySelector('#main').innerText.includes('这一页算的时候出错了')};
      });
      assert.deepEqual(state.main,[group]);assert.deepEqual(state.sub,tab==='rem'?[]:[tab]);
      assert.ok(state.width<=1,JSON.stringify(state));assert.ok(state.target>=43.9,JSON.stringify(state));assert.ok(state.ok);
    };
    for(const [width,height] of [[320,720],...sizes]){
      await page.setViewportSize({width,height});
      await page.evaluate(visit,'home');await check('home','home');
      await page.evaluate(()=>{window.nav879=document.querySelector('.subtabs [data-t=tower]');nav879.focus()});
      await page.keyboard.press('Enter');
      await check('home','tower');
      assert.ok(await page.evaluate(()=>nav879===document.activeElement&&nav879.isConnected),'keyboard focus survives the page change');
      for(const [group,tab] of [['home','home'],['dex','dex'],['dex','trade'],['rem','rem'],['home','home']]){
        await page.evaluate(visit,tab);await check(group,tab);
      }
      assert.ok(await page.evaluate(()=>document.querySelector('.subtabs [data-t=tower]')===nav879),'reuse fixed navigation across groups');
      await page.evaluate(visit,'farm');await check('farm','farm');
      for(const done of [false,true,false]){
        await page.evaluate(done=>{
          const next=structuredClone(snap879);
          next.story.badges=done?['Maître Kalos']:[];
          PCP_APP.setSnap(next,'manual');
          PCP_APP.render();
        },done);
        await page.waitForFunction(done=>document.querySelector('.subtabs [data-t=story]').textContent.includes('已通')===done,done);
        await check('farm','farm');
      }
      await page.evaluate(visit,'home');
      await page.evaluate(visit,'raids');
      await page.evaluate(visit,'bosscalc');
      const search=page.locator('#bc584-root input:not([type=hidden])').first();
      await search.focus();
      await search.evaluate(n=>{
        window.savedField879=n;
        n.value='25';
        PCP_APP.render();
      });
      await page.waitForTimeout(220);
      assert.ok(await search.evaluate(n=>n===savedField879&&document.activeElement===n&&n.value==='25'),
        'same-account repaint keeps calculator input and focus');
      await page.evaluate(visit,'elite876');
      await page.locator('#elite876 [data-earned]').waitFor();
      await page.evaluate(()=>{
        window.eliteRoot879=document.getElementById('elite876');
        PCP_APP.render();
      });
      await page.waitForTimeout(220);
      assert.ok(await page.evaluate(()=>document.getElementById('elite876')===eliteRoot879));
      const work=await page.evaluate(()=>{
        const node=document.querySelector('#elite876 [data-ea="preview"]');
        if(!node||node.disabled)return null;
        const before=__pcpPanelHealth600().workers;
        node.click();
        const during=__pcpPanelHealth600().workers;
        document.querySelector('.hub-nav567 [data-t=megashiny630]').click();
        return {before,during,after:__pcpPanelHealth600().workers};
      });
      assert.ok(work&&work.during>work.before&&work.after<=work.before,'elite worker stopped when leaving: '+JSON.stringify(work));
      await page.waitForSelector('#main[data-page=megashiny630]');
      await page.locator('.msg630-calc').waitFor();
      const toggle=page.locator('.msg630-guide article details>summary').first();
      const before=await toggle.evaluate(n=>n.parentNode.open);
      await toggle.tap();
      assert.equal(await toggle.evaluate(n=>n.parentNode.open),!before);
      console.log('PASS',engine,width,height,'focus, hit test, back and forth, live badge and guide tap');
    }
    assert.equal(await page.evaluate(()=>saveWrites879),0);assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
(async()=>{for(const name of ['chromium','firefox'])await run(name)})().catch(e=>{console.error(e);process.exitCode=1});
