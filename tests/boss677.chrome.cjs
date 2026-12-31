'use strict';
// Headless Chrome, real tab visibility. The Playwright focus emulation used
// by most UI tests makes document.hidden false in every tab.
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{StringDecoder}=require('node:string_decoder');
const {app,host,gameFile,document677}=require('./boss677.browser-fixture.cjs');
const root=path.resolve(process.env.PCP_SHOTS||process.env.PCP_DIST633||'dist/boss677'),ext=path.resolve(process.env.EXT669||'chrome');
const has=x=>process.argv.includes(x),runtime=has('runtime'),packed=has('packed'),account=has('account');
const timerOnly=has('timer'),blocked=has('blocked'),unknown=has('unknown');
const probe=has('probe');
const scriptURL=unknown?gameFile.replace(/app\.[a-f0-9]{10}\.js$/,'app.deadbeef00.js'):gameFile;
const script=process.argv.includes('script'),mode=has('fast')?'fast':process.argv.includes('first')?'first':process.argv.includes('ten')?'10':'5';
const retry=process.argv.includes('retry'),abort=process.argv.includes('abort'),cancel=process.argv.includes('cancel'),live=process.argv.includes('live');
const outage=process.argv.includes('outage'),tablet=process.argv.includes('tablet'),desktop=process.argv.includes('desktop');
const [width,height]=desktop?[1280,800]:tablet?[820,1180]:[390,844];
const label=[mode,script?'script':'ext',width,...process.argv.slice(2)].join('-');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,desc,ms=12000){
  const end=Date.now()+ms;
  do{const r=await fn();if(r)return r;await wait(150)}while(Date.now()<end);
  throw Error('Timed out: '+desc);
}
const base=fs.mkdtempSync(path.join(root,'profile-'));
const child=spawn(pw.chromium.executablePath(),['--headless=new','--no-first-run','--no-default-browser-check','--user-data-dir='+base,'--remote-debugging-pipe','--proxy-server=http://127.0.0.1:9','--disable-background-networking',...script?['--disable-extensions']:['--disable-extensions-except='+ext,'--load-extension='+ext],'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let next=0,buf='',body='',loadCount=0;const q=new Map(),decode=new StringDecoder('utf8'),errors=[];
const call=(method,params={},sessionId)=>new Promise((ok,no)=>{
  const id=++next,t=setTimeout(()=>{q.delete(id);no(Error(method+' timed out'))},has('keep')?45000:method==='Page.navigate'?30000:12000);
  q.set(id,m=>{clearTimeout(t);m.error?no(Error(method+': '+m.error.message)):ok(m.result)});
  child.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
});
child.stdio[4].on('data',b=>{buf+=decode.write(b);for(let i;(i=buf.indexOf('\0'))!==-1;){
  let s=buf.slice(0,i);buf=buf.slice(i+1);let m=JSON.parse(s);
  if(m.id&&q.has(m.id)){q.get(m.id)(m);q.delete(m.id)}
  if(m.method==='Fetch.requestPaused')serve(m.params,m.sessionId).catch(e=>errors.push(e.message));
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description?.slice(0,220)||'uncaught');
}});
const tabs=async()=>(await call('Target.getTargets')).targetInfos.filter(t=>t.type==='page');
async function attach(targetId){
  const {sessionId:id}=await call('Target.attachToTarget',{targetId,flatten:true});
  const send=(m,p)=>call(m,p,id);
  await send('Runtime.enable');await send('Page.enable');
  const js=async expression=>{
    const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    return r.result.value
  };
  const click=async exp=>{
    const pos=await js('(()=>{const el='+exp+';el.scrollIntoView({block:"center"});const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:document.elementFromPoint(x,y)===el}})()');
    assert(pos.hit,'obscured '+exp);
    for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,x:pos.x,y:pos.y,button:'left',clickCount:1});
  };
  const shot=async key=>fs.writeFileSync(path.join(root,key+'.png'),Buffer.from((await send('Page.captureScreenshot')).data,'base64'));
  return {id,js,click,send,shot};
}
async function serve({requestId,request},id){
  const url=request.url;
  let type,content;
  // Official Clock reads a HEAD Date before settling. No request goes to the network.
  if(request.method==='HEAD'&&url.startsWith(host+'?clock=')){
    if(outage&&loadCount>1)return call('Fetch.failRequest',{requestId,errorReason:'Failed'},id);
    return call('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Date',value:new Date().toUTCString()}]},id);
  }
  if(url===host){type='text/html';content=body;loadCount++}
  else if(url===scriptURL){type='text/javascript';content=app}
  else if(url===host+'fixture.js'){type='text/javascript';content=fs.readFileSync('pcplanner.user.js','utf8')}
  else if(url.startsWith(host)&&/\.(png|svg|webp|gif)$/.test(new URL(url).pathname)){type='image/png';content=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64')}
  else return call('Fetch.failRequest',{requestId,errorReason:'Failed'},id);
  await call('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:type+';charset=utf-8'},{name:'Cache-Control',value:'no-store'}],body:Buffer.from(content).toString('base64')},id);
}
async function test(){
  const plain=has('plain'),flow=has('flow693')?require('./flow693.live.cjs'):null;
  if(flow)assert(runtime&&live&&has('keep')&&!has('shiny')&&!has('field'));
  body=document677({mode,live,retry,script,abort,packed,runtime,account,plain,chroma:has('shiny'),berry:has('berry'),midPity:has('mid')},flow?.prepare).replace(gameFile,scriptURL);
  const target=await until(async()=>(await tabs()).find(t=>t.url==='about:blank'),'initial tab');
  const setup=async targetId=>{
    const h=await attach(targetId);
    await h.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await h.send('Fetch.enable',{patterns:[{urlPattern:host+'*'}]});
    return h;
  };
  const g=await setup(target.targetId);
  if(flow)await g.send('Page.addScriptToEvaluateOnNewDocument',{source:'('+flow.settings+')('+has('fx')+')'});
  await g.send('Page.navigate',{url:host});
  if(has('keep')){
    assert(runtime&&live);g.tabId=target.targetId;
    const find=async()=>{
      const x=(await tabs()).find(t=>t.targetId!==g.tabId&&(script?t.url==='about:blank':t.url.includes('/away310.html')));
      if(!x)return;
      const h=await attach(x.targetId);h.tabId=x.targetId;
      await h.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
      return h;
    };
    const session=flow?.open({g,wait,until,tag:label,loads:()=>loadCount});
    if(session)await session.beforeCapture();
    await require('./away690.live.cjs')({g,wait,until,mode,has,find,loads:()=>loadCount,tag:label,
      active:t=>t.js('!document.hidden'),activate:t=>call('Target.activateTarget',{targetId:t.tabId})});
    if(session)await session.afterCapture();
    assert.deepEqual(errors,[]);return;
  }
  const btn=timerOnly&&!unknown?'[...document.querySelectorAll("[data-pcp=boss-live] button")].find(e=>e.textContent==="只计时")':
    '[...document.querySelectorAll("[data-pcp=boss-live] button")].find(e=>e.textContent.includes("筛选"))';
  await wait(2300);
  console.log('init',await g.js('JSON.stringify([location.href,document.readyState,typeof client677,!!document.documentElement.dataset.pcpInst,document.querySelectorAll("[data-pcp]").length,document.hidden,window.client677?.Game?.S?.adv?.zone?.id,!!window.result677,localStorage.getItem("gachamon-save-v1")?.length,document.querySelector("[data-pcp=minbar]")?.innerText?.slice(0,130)])'),(await tabs()).map(t=>t.url.slice(0,42)),errors.slice(0,2));
  await g.shot('boss677-init-'+label);
  await until(()=>g.js('!!('+btn+')'),'native control',3600);
  await g.js('document.querySelector("[aria-label=离线捕获目标]").value='+JSON.stringify(mode));
  console.log('ready',await g.js('['+btn+'.disabled,document.hidden,document.querySelector("[data-pcp=boss-live]").innerText.slice(-72)]'));
  await g.shot('boss677-'+label);
  if(has('hud736')){
    const card='document.querySelector("[data-pcp=boss-live]")';
    const hint=await g.js(card+'.innerText');
    assert.match(hint,/其他首领投球也占序号/);
    assert.match(hint,plain?/预计第 \d+ 球/:/预计下一球/);
    assert.doesNotMatch(hint,/每次投球独立估算/);
    await g.click('document.querySelector("[data-pcp=away-start]")');
    assert(await g.js('document.querySelector("[data-pcp=away-warning]").innerText.includes("刷新不会重抽")'));
    assert(!await g.js('!!document.querySelector("[data-pcp=away-repeat]")'));
    assert(await g.js(card+'.scrollWidth<='+card+'.clientWidth'));
    await g.shot('boss736-'+label);
    await g.click('document.querySelector("[data-pcp=away-cancel]")');
    if(plain&&mode==='first'){
      await g.click(btn);
      await until(()=>g.js(card+'.innerText.includes("刷新不会重抽")'),'known miss');
      assert.equal(loadCount,1);assert.equal((await tabs()).length,1);
      assert.equal(await g.js("localStorage.getItem('pcpAwayReceipt677')"),null);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS fixed capture counter, refresh warning, single attempt and card width');return;
  }
  const searchStart=Date.now();
  // Inspect the names of fields changed by a pending animation on the
  // isolated profile. Never log a save, individual monster or random state.
  const changed=()=>g.js(`(()=>{
    const save=JSON.parse(localStorage.getItem('gachamon-save-v1'));
    const diff=(a,b)=>Object.keys({...a,...b}).filter(k=>JSON.stringify(a?.[k])!==JSON.stringify(b?.[k]));
    return {top:diff(pre677,save),adv:diff(pre677.adv,save.adv),battle:diff(pre677.adv.battle,save.adv.battle),
      tick:save.lastTick===pre677.lastTick,hidden:document.hidden,ms:Date.now()-save.lastTick};
  })()`);
  if(probe){
    assert(runtime&&plain&&live&&!script);
    const delay=Number(process.argv.find(t=>t.startsWith('probeMs='))?.split('=')[1]||1000);
    const other=(await call('Target.createTarget',{url:'about:blank'})).targetId;
    for(let k=0;k<6;k++){
      await call('Target.activateTarget',{targetId:target.targetId});
      await wait(delay+k*27);
      await call('Target.activateTarget',{targetId:other});
      await until(()=>g.js('document.hidden'),'probe hide');
      await wait(700);
      await g.js("window.pre677=JSON.parse(localStorage.getItem('gachamon-save-v1'))");
      await wait(5300);
      console.log('probe',delay,k,JSON.stringify(await changed()));
      if(!await g.js('!!pre677.adv.zone'))break;
    }
    return;
  }
  if(unknown){
    assert(await g.js(btn+'.disabled'));
    assert(await g.js('document.querySelector("[data-pcp=boss-live]").innerText.includes("版本未核对")'));
    console.log('PASS unverified client blocked');
    if(!timerOnly)return;
  }
  if(blocked){assert(script);await g.js('window.open=()=>null')}
  if(timerOnly){
    await g.click('[...document.querySelectorAll("[data-pcp=boss-live] button")].find(b=>b.textContent==="只计时")');
  }else await g.click(btn);
  if(blocked){
    await until(()=>g.js('document.querySelector("[data-pcp=boss-live]").innerText.includes("请允许打开计时页")'),'blocked popup');
    assert.equal(loadCount,1);assert.equal((await tabs()).length,1);
    assert.equal(await g.js("localStorage.getItem('pcpAwayReceipt677')"),null);
    console.log('PASS popup blocked, game retained');return;
  }
  const tab=await until(async()=>(await tabs()).find(t=>t.targetId!==target.targetId&&(script?t.url==='about:blank':t.url.includes(timerOnly?'/away309.html':'/away310.html'))),'timer');
  const h=await attach(tab.targetId);
  await h.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  const status=()=>h.js('document.body?.innerText||""');
  await wait(1800);
  console.log('hidden',await g.js('document.hidden'),'helper',await status());
  if(timerOnly){
    assert.match(await status(),/北京时间/);
    assert((await tabs()).some(t=>t.targetId===target.targetId&&t.url===host));
    if(has('back693'))await require('./away690.live.cjs').checkReturn693(h.js,has);
    await h.shot('boss677-timer-'+label);
    await h.click('document.querySelector("a")');
    await until(()=>g.js('!document.hidden'),'original game');
    assert.equal(loadCount,1);assert.equal(await g.js("localStorage.getItem('pcpAwayReceipt677')"),null);
    console.log('PASS timer only, original game kept');return;
  }
  if(script&&retry){
    await wait(3500);
    if((await status()).includes('浏览器限制了自动切页')){
      console.log('browser requires switching manually');
      await call('Target.activateTarget',{targetId:target.targetId});
      await until(async()=>await g.js('document.hidden||!!document.querySelector("[data-pcp=away-resume]")'),'return prompt',14000);
      if(!await g.js('document.hidden'))await call('Target.activateTarget',{targetId:tab.targetId});
    }
  }
  if(cancel){await h.click('document.querySelector("button")');await wait(350)}
  if(abort||cancel||account){
    await until(async()=>/筛选已停止/.test(await status()),'abort',41000);
    assert((await tabs()).some(t=>t.targetId===target.targetId&&t.url===host));
    assert.equal(await g.js("localStorage.getItem('pcpAwayReceipt677')"),null);
    console.log('PASS stopped',await status());return;
  }
  let attempts=0;
  const result=await until(async()=>{
    const s=await status(),turn=Number(s.match(/(\d+) \/ 30/)?.[1]||0);
    if(turn>attempts){attempts=turn;console.log('attempt',turn)}
    if(plain&&s.includes('30 次内没找到'))return 'exhausted';
    if(plain&&s.includes('已停止')){
      console.log('early stop',s,await g.js('JSON.stringify([!!client677.Game.S.adv.zone,client677.Game.S.mons.some(m=>m.id===150)])'));
    }
    assert(!s.includes('已停止'),s);
    return s.includes('预计第')?'hit':false;
  },'first opportunity',plain?620000:40000);
  console.log('outcome',result,'turns',attempts||1,'search ms',Date.now()-searchStart);
  if(result==='exhausted'){
    assert.equal(attempts,30);assert((await tabs()).some(t=>t.targetId===target.targetId&&t.url===host));
    assert.equal(await g.js("localStorage.getItem('pcpAwayReceipt677')"),null);
    console.log('NO HIT',mode,'game kept open');return;
  }
  const predicted=Number((await status()).match(/预计第 (\d+) 球/)?.[1]);
  assert(predicted>=1&&(!has('first')||predicted===1));
  await h.shot('boss677-standby-'+label);
  if(runtime)await g.js("window.pre677=JSON.parse(localStorage.getItem('gachamon-save-v1'))");
  const before=runtime?await g.js('pre677.legTries?.[150]||0'):0;
  await until(async()=>{
    if(script)return (await tabs()).some(t=>t.targetId===target.targetId&&t.url.startsWith('blob:'));
    const t=await status();
    if(t.includes('已停止')){
      if(runtime)console.log('native changes before close',await changed());
      throw Error(t);
    }
    return t.includes('倒计时')||t.includes('可以回游戏了');
  },'commit',43000);
  console.log('committed',script?'local timer':await status());
  if(live){
    const clock=script?null:await h.js('JSON.parse(sessionStorage.getItem("end677"))');
    const span=has('due')?Math.max(0,clock.end-Date.now()+1200):outage?55000:mode==='10'?600000:300000;
    console.log('waiting',span,'ms',clock&&clock.end-Date.now(),'ms to recommended return');
    await wait(span);
  }
  const back=script?g:h;
  if(has('back693'))await require('./away690.live.cjs').checkReturn693(back.js,has);
  if(!script)await h.send('Fetch.enable',{patterns:[{urlPattern:host+'*'}]});
  await back.click('document.querySelector("a")');
  const proof=await until(()=>back.js('window.result677'),'native settlement');
  const timing=await back.js('window.timing677');
  console.log('native',proof,timing);
  if(outage){
    assert(!timing.sure&&timing.kept&&timing.wall-timing.span>45000);
    if(runtime){
      const note=await until(()=>back.js('document.querySelector("[data-pcp=away-receipt]")?.textContent'),'outage receipt');
      console.log('outage receipt',note);
      if(!proof[1])assert.match(note,/结算时长不足|未核实预测/);
      assert.equal(await back.js("localStorage.getItem('pcpAwayReceipt677')"),null);
      assert.equal(loadCount,2);assert.deepEqual(errors,[]);
    }
    console.log('PASS clock outage reproduced');return;
  }
  assert(timing.sure&&!timing.kept);
  if(live)assert(Math.abs(timing.wall-timing.span)<1000&&timing.span>=(has('due')?35000:300000));
  if(runtime){
    await wait(1800);
    console.log('native receipt check',await back.js(`[window.wasArmed677,!!localStorage.getItem("pcpAwayReceipt677"),
      localStorage.getItem('test-delta677'),!!document.querySelector('[data-pcp=minbar]'),
      !!document.querySelector('[data-pcp=away-receipt]'),!!document.querySelector('.modal'),
      JSON.parse(localStorage.getItem("gachamon-save-v1")).stats.awayMs]`));
    await back.shot('boss677-settle-'+label);
    assert(proof[3]>=(has('due')?35000:300000),'native play duration');
    const throws=await back.js('client677.Game.S.mons.find(m=>m.id===150)?.tries');
    console.log('throws',JSON.stringify({before,predicted,actual:throws-before}));
    assert.equal(throws-before,predicted,'native attempts after leaving');
  }
  assert.deepEqual(proof.slice(0,3),[false,true,true]);
  const receipt=await until(()=>back.js('document.querySelector("[data-pcp=away-receipt]")?.textContent'),'planner receipt');
  console.log('receipt',receipt,'wall ms',Date.now()-searchStart);assert(receipt.includes('已核对离线捕获，第 '+predicted+' 球'));assert.equal(loadCount,2);
  assert.deepEqual(errors,[]);console.log('PASS',mode,{retry,script,live});
}
test().catch(e=>{console.error(e.stack,errors.slice(0,2));process.exitCode=1}).finally(async()=>{
  const closed=new Promise(r=>child.exitCode!==null?r():child.once('close',r));
  try{await call('Browser.close')}catch{child.kill()}
  await closed;
  if(path.dirname(base)===root&&/^profile-[a-zA-Z0-9]+$/.test(path.basename(base))&&!fs.lstatSync(base).isSymbolicLink()){
    fs.rmSync(base,{recursive:true,maxRetries:5,retryDelay:300});
  }
});
