'use strict';
// Local fixtures with a controlled clipboard. No real player or live network.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const V=require('../chrome/manifest.json').version;
const root=path.resolve(__dirname,'../chrome'),log=process.env.PCP_QA_669;
const forbidden=/PRIVATE|somebody|@example|demo\.invalid|f:borrower|gachamon|SEEDTAG|pcpSecret|C:\\Users|private-[a-z]+|token=|moz-extension:|chrome-extension:|blob:/i;
async function setup(browser,failure=''){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  page.setDefaultTimeout(8000);page.errors=[];page.logs=[];page.calls=[];
  page.on('pageerror',e=>page.errors.push(e.message));
  page.on('console',m=>{if(m.type()==='info'||m.type()==='log')page.logs.push(m.text())});
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!=='http://localhost')return r.abort();
    const file=path.join(root,u.pathname);
    if(failure&&u.pathname==='/app.js'){
      if(failure==='missing')return r.abort();
      return r.fulfill({contentType:'text/javascript',body:'throw new ReferenceError("PRIVATE_somebody@example.org");'});
    }
    if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    page.calls.push(u.pathname);
    return r.fulfill({path:file});
  });
  await page.addInitScript(version=>{
    const mem={};
    const runtime={id:'fixture',getURL:f=>location.origin+'/'+f,getManifest:()=>({version}),onMessage:{addListener(){}},sendMessage:async()=>({})};
    window.browser={runtime,storage:{local:{get:async()=>mem,set:async o=>Object.assign(mem,o),remove:async()=>{}},onChanged:{addListener(){}}}};
    window.clipboard669=[];
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{
      if(window.deny669)throw new DOMException('PRIVATE_somebody@example.org','NotAllowedError');
      if(window.pause669)return new Promise(r=>window.finish669=r);
      clipboard669.push(text);
    }}});
  },V);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(f=>window.PCPReport669&&(f||window.PCP_APP?.data()?.moves),!!failure);
  await page.locator('#tools summary').click();
  return page;
}
async function verify(browser){
  const name=browser.browserType().name();
  const p=await setup(browser);
  try{
    const copy=p.locator('#copy-diag669'),save=p.locator('#export-diag569'),status=p.locator('#diag669-status'),text=p.locator('#diag669-text');
    const empty=await p.evaluate(()=>{
      PCPD.clear();
      PCPD.swallow('PRIVATE',new TypeError('PRIVATE'));
      PCPD.record('PRIVATE','token=PRIVATE',0,{safe:'private-history',token:'private-name'});
      PCPD.swallow('boss.mode',new TypeError('SECRET somebody@example.org'));
      const fake='PRIVATE_somebody@example.org';
      const event=new ErrorEvent('error',{filename:location.origin+'/app.js',lineno:184,message:fake,error:new TypeError(fake),cancelable:true});
      for(let i=0;i<50;i++)window.dispatchEvent(event);
      const other=new ErrorEvent('error',{filename:'https://demo.invalid/app.js?token=PRIVATE',lineno:998,error:new SyntaxError(fake)});
      window.dispatchEvent(other);
      const re=new Event('unhandledrejection',{cancelable:true});
      Object.defineProperty(re,'reason',{value:new RangeError(fake)});
      window.dispatchEvent(re);
      return {prevented:event.defaultPrevented||re.defaultPrevented,hud:PCP_DIAG570.buildAnonDiagCode({reason:fake,error:fake}),
        repeated:PCPD.recent().filter(r=>r.tag==='ui.app.js:184').length};
    });
    assert.equal(empty.repeated,1);assert.equal(empty.prevented,false);
    assert.doesNotMatch(empty.hud,forbidden);assert.match(empty.hud,/boss.mode/);
    await copy.click();await status.waitFor();
    assert.match(await status.innerText(),/已复制/);
    const report=await p.evaluate(()=>clipboard669[0]);
    assert(report.includes(V));
    assert.match(report,/ui\.app\.js:184 TypeError ×50/);assert.match(report,/ui\.promise RangeError/);
    assert.doesNotMatch(report,/998/);assert.doesNotMatch(report,forbidden);assert.match(report,/未连接/);
    assert.equal(await text.isVisible(),false);
    const [download]=await Promise.all([p.waitForEvent('download'),save.click()]);
    assert.equal(await download.failure(),null);
    const file=fs.readFileSync(await download.path(),'utf8');
    assert.doesNotMatch(file,forbidden);
    const obj=JSON.parse(file);
    assert.equal(obj.game,null);assert.equal(obj.version,V);
    assert(obj.swallowed.some(e=>e.tag==='ui.app.js:184'&&e.name==='TypeError'));
    assert.equal(await p.evaluate(()=>clipboard669.length),1);
    assert.match(await status.innerText(),/已请求下载/);
    await p.evaluate(()=>{window.deny669=true;HTMLAnchorElement.prototype.click=()=>{throw new Error('blocked')}});
    for(const [width,height] of [[390,844],[820,1180],[1280,800],[320,568],[640,390]]){
      await p.setViewportSize({width,height});
      await copy.click();await text.waitFor();
      const result=await text.inputValue();
      assert.doesNotMatch(result,forbidden);
      assert.match(result,/ui\.app\.js:184/);
      assert.match(await status.innerText(),/长按/);
      assert.doesNotMatch(await status.innerText(),/已导出|已复制/);
      const fit=await p.evaluate(()=>{
        const el=document.querySelector('#diag669-text'),box=document.querySelector('#tools .toolbox');
        const b=el.getBoundingClientRect(),r=box.getBoundingClientRect();
        return [el.readOnly,el.selectionEnd===el.value.length,el.selectionStart===0,
          r.right<=innerWidth+1&&r.left>=-1&&r.bottom<=innerHeight+1,b.left>=r.left&&b.right<=r.right+1,
          Math.max(box.scrollWidth-box.clientWidth,document.documentElement.scrollWidth-innerWidth)<=1];
      });
      assert(fit.every(Boolean),name+' '+width+' fit '+fit);
      if(log){fs.mkdirSync(log,{recursive:true});await p.screenshot({path:path.join(log,'report-'+name+'-'+width+'.png')})}
    }
    await save.click();await text.waitFor();
    assert.match(await status.innerText(),/没能下载/);
    assert.doesNotMatch(await text.inputValue(),forbidden);
    assert.equal(JSON.parse(await text.inputValue()).version,V);
    await p.evaluate(()=>{window.deny669=false;window.pause669=true});
    await copy.click();await p.waitForFunction(()=>!!window.finish669);
    await p.locator('#tools summary').click();
    await p.waitForFunction(()=>!document.querySelector('#copy-diag669').disabled);
    await p.evaluate(()=>finish669());
    await p.locator('#tools summary').click();
    assert.equal(await status.isVisible(),false);assert.equal(await text.inputValue(),'');
    assert.equal(await p.evaluate(()=>localStorage.getItem('gachamon-save-v1')),null);
    assert.deepEqual(p.errors,[]);assert.doesNotMatch(p.logs.join(' '),forbidden);
    console.log('PASS PLAN669',name,'real JSON, denied clipboard + failed download, fallback 5 sizes, event dedup, manual selection, no save, late receipt');
  }finally{await p.close()}
  for(const failure of ['missing','crash']){
    const broken=await setup(browser,failure);
    try{
      await broken.locator('#copy-diag669').click();
      await broken.waitForFunction(()=>clipboard669.length>0);
      const data=await broken.evaluate(()=>clipboard669[0]);
      assert.match(data,failure==='missing'?/ui\.load\.app\.js/:/ui\.app\.js:1 ReferenceError/);
      assert.doesNotMatch(data,forbidden);
      assert.equal(broken.errors.filter(e=>e.includes('PRIVATE')).length,failure==='missing'?0:1);
      console.log('PASS PLAN669',name,'app.js',failure,'report still works');
    }finally{await broken.close()}
  }
}
(async()=>{
 for(const engine of ['chromium','firefox']){
  const b=await pw[engine].launch({headless:true});
  try{await verify(b)}finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
