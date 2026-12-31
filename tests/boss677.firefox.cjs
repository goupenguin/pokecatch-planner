'use strict';
// Use native BiDi: Playwright hides moz-extension tabs and keeps the game
// visible. This test needs real visibility changes, including on retries.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),net=require('node:net');
const {spawn}=require('node:child_process');
// The Juggler build forces docShell.forceActiveState even in background
// tabs. Run a separate stock Firefox executable with a fresh, offline profile.
const firefox=process.env.PCP_NATIVE_FIREFOX;
assert(firefox&&fs.existsSync(firefox),'Set PCP_NATIVE_FIREFOX to a stock Firefox executable');
const {app,host,gameFile,document677}=require('./boss677.browser-fixture.cjs');
const has=x=>process.argv.includes(x),mode=has('fast')?'fast':has('first')?'first':has('ten')?'10':'5';
const [width,height]=has('desktop')?[1280,800]:has('tablet')?[820,1180]:[390,844];
const root=path.resolve(process.env.PCP_SHOTS||'dist/boss677');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,name,ms=14000){
  const end=Date.now()+ms;
  do{const result=await fn();if(result)return result;await wait(160)}while(Date.now()<end);
  throw Error('Timeout: '+name);
}
async function test(){
  const server=net.createServer();
  await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));
  const {port}=server.address();
  await new Promise(ok=>server.close(ok));
  const flow=has('flow693')?require('./flow693.live.cjs'):null;
  if(flow)assert(has('keep')&&!has('shiny')&&!has('field'));
  const body=document677({mode,retry:has('retry'),packed:has('packed'),runtime:has('keep'),live:has('keep'),chroma:has('shiny'),berry:has('berry'),midPity:has('mid'),plain:has('plain')},flow?.prepare);
  const profile=fs.mkdtempSync(path.join(root,'gecko-'));
  const prefs={'network.proxy.type':1,'network.proxy.http':'127.0.0.1','network.proxy.http_port':9,
    'network.proxy.ssl':'127.0.0.1','network.proxy.ssl_port':9,'network.proxy.no_proxies_on':'localhost, 127.0.0.1',
    'browser.shell.checkDefaultBrowser':false,'browser.startup.page':0,'browser.startup.homepage':'about:blank',
    'browser.aboutwelcome.enabled':false,'datareporting.policy.dataSubmissionEnabled':false,'network.captive-portal-service.enabled':false};
  const sizeTimer=has('back693')&&!has('native');
  if(sizeTimer&&width<500){
    // Desktop Firefox normally limits its outer window to at least 500 px.
    // Only adjust the shell of this disposable profile, never page styles.
    prefs['toolkit.legacyUserProfileCustomizations.stylesheets']=true;
    fs.mkdirSync(path.join(profile,'chrome'));
    fs.writeFileSync(path.join(profile,'chrome','userChrome.css'),':root#main-window{min-width:0!important}');
  }
  fs.writeFileSync(path.join(profile,'user.js'),Object.entries(prefs).map(([k,v])=>'user_pref('+JSON.stringify(k)+', '+JSON.stringify(v)+');').join('\n'));
  const child=spawn(firefox,['-headless','-no-remote','-profile',profile,'--remote-debugging-port='+port,'about:blank'],
    // Firefox requires this process-local setting to inspect our own extension
    // tab over BiDi. No user profile or existing browser is connected.
    {windowsHide:true,stdio:'ignore',env:{...process.env,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS:'1'}});
  const closed=new Promise(ok=>child.once('close',ok));
  let id=0,ws;
  const pending=new Map();
  function send(method,params={}){
    return new Promise((ok,no)=>{
      const n=++id,t=setTimeout(()=>{pending.delete(n);no(Error(method+' timed out'))},18000);
      pending.set(n,m=>{clearTimeout(t);m.type==='error'?no(Error(method+': '+m.message)):ok(m.result)});
      ws.send(JSON.stringify({id:n,method,params}));
    });
  }
  let loads=0,failed='';
  const header=(name,value)=>({name,value:{type:'string',value}});
  async function serve({request:r}){
    const request=r.request,u=r.url;
    let type,content;
    if(u===host){type='text/html';content=body;loads++}
    else if(u===gameFile){type='text/javascript';content=app}
    else if(u.startsWith(host+'?clock=')){type='text/plain';content=''}
    else if(/\.(png|svg|webp|gif)$/.test(new URL(u).pathname)){type='image/png';content=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=','base64')}
    else return send('network.failRequest',{request});
    await send('network.provideResponse',{request,statusCode:200,headers:[header('Content-Type',type+'; charset=utf-8'),
      header('Cache-Control','no-store'),header('Date',new Date().toUTCString())],
      body:{type:'base64',value:Buffer.from(content).toString('base64')}});
  }
  const tabs=async()=>(await send('browsingContext.getTree',{maxDepth:0})).contexts;
  const evaluate=async(context,expression)=>{
    const x=await send('script.evaluate',{target:{context},expression,awaitPromise:true});
    if(x.type==='exception')throw Error(x.exceptionDetails.text);
    return x.result.value;
  };
  const click=async(context,expression)=>{
    const position=await evaluate(context,'(()=>{const el='+expression+';el.scrollIntoView({block:"center"});const r=el.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2);return JSON.stringify({x,y,hit:document.elementFromPoint(x,y)===el})})()');
    const {x,y,hit}=JSON.parse(position);
    assert(hit,'button obscured');
    await send('input.performActions',{context,actions:[{type:'pointer',id:'pointer',parameters:{pointerType:'mouse'},
      actions:[{type:'pointerMove',x,y,duration:20},{type:'pointerDown',button:0},{type:'pointerUp',button:0}]}]});
  };
  const shot=async(context,stage)=>{
    const r=await send('browsingContext.captureScreenshot',{context});
    fs.writeFileSync(path.join(root,'boss677-firefox-'+stage+'-'+width+'.png'),Buffer.from(r.data,'base64'));
  };
  try{
    ws=await until(()=>new Promise(ok=>{
      const socket=new WebSocket('ws://127.0.0.1:'+port+'/session');
      socket.onopen=()=>ok(socket);socket.onerror=()=>ok(null);
    }),'Firefox');
    ws.onmessage=e=>{
      const msg=JSON.parse(e.data);
      if(pending.has(msg.id)){pending.get(msg.id)(msg);pending.delete(msg.id)}
      if(msg.method==='network.beforeRequestSent'&&msg.params.isBlocked)
        serve(msg.params).catch(err=>{if(!failed){failed=err.message;console.error(failed)}});
    };
    await send('session.new',{capabilities:{alwaysMatch:{}}});
    await send('session.subscribe',{events:['network.beforeRequestSent']});
    await send('network.addIntercept',{phases:['beforeRequestSent'],urlPatterns:[{type:'pattern',protocol:'https',hostname:new URL(host).hostname}]});
    const inst=await send('webExtension.install',{extensionData:{type:'path',path:path.resolve('pcplanner-firefox-android-nightly.xpi')}});
    assert.equal(inst.extension,require('../manifests/firefox-classic.json').browser_specific_settings.gecko.id);
    const game=(await tabs())[0].context;
    await send('browsingContext.activate',{context:game});
    if(sizeTimer){
      // setViewport affects only the game. The timer is an extension tab,
      // so size the browser window before opening it. Restoring a maximized
      // window can change the frame border on the first pass.
      for(let n=0;n<2;n++){
        const {clientWindows:[win]}=await send('browser.getClientWindows');
        const [w,h]=JSON.parse(await evaluate(game,'JSON.stringify([innerWidth,innerHeight])'));
        if(w===width&&h===height)break;
        await send('browser.setClientWindowState',{clientWindow:win.clientWindow,state:'normal',
          width:width+win.width-w,height:height+win.height-h});
      }
    }
    if(!has('native'))await send('browsingContext.setViewport',{context:game,viewport:{width,height}});
    if(flow)await send('script.addPreloadScript',{contexts:[game],
      functionDeclaration:'()=>('+flow.settings+')('+has('fx')+')'});
    await send('browsingContext.navigate',{context:game,url:host,wait:'interactive'});
    if(has('keep')){
      const page=ctx=>({context:ctx,js:expr=>evaluate(ctx,expr),click:expr=>click(ctx,expr),shot:key=>shot(ctx,key)});
      const activate=({context})=>send('browsingContext.activate',{context});
      const find=async()=>{
        const x=(await tabs()).find(t=>t.url.includes('/away310.html'));
        if(!x)return;
        return page(x.context);
      };
      const g=page(game),tag='firefox-'+width+'-'+mode;
      const driver={...g,
        // BiDi returns typed arrays and key/value pairs, so serialize the
        // shared flow's plain data inside this isolated fixture.
        js:async expr=>{
          const value=await evaluate(game,'JSON.stringify('+expr+')');
          return value==null?undefined:JSON.parse(value);
        },
        mouse:async(type,x,y)=>{
          const actions=[{type:'pointerMove',x:Math.round(x),y:Math.round(y),duration:0}];
          if(type!=='mouseMoved')actions.push({type:type==='mousePressed'?'pointerDown':'pointerUp',button:0});
          await send('input.performActions',{context:game,actions:[{type:'pointer',id:'flow693',parameters:{pointerType:'mouse'},actions}]});
        }
      };
      const session=flow?.open({g:driver,wait,until,tag,loads:()=>loads});
      if(session)await session.beforeCapture();
      await require('./away690.live.cjs')({g,wait,until,mode,has,find,activate,loads:()=>loads,tag});
      if(session)await session.afterCapture();
      assert.equal(failed,'');return;
    }
    const btn=has('timer')?'[...document.querySelectorAll("[data-pcp=boss-live] button")].find(e=>e.textContent==="只计时")':
      '[...document.querySelectorAll("[data-pcp=boss-live] button")].find(e=>e.textContent.includes("筛选"))';
    await until(()=>evaluate(game,'!!('+btn+')'),'native UI');
    await wait(1600);
    await evaluate(game,'document.querySelector("[aria-label=离线捕获目标]").value='+JSON.stringify(mode));
    console.log('ready',await evaluate(game,'document.querySelector("[data-pcp=boss-live]").innerText.slice(-130)'));
    await evaluate(game,"window.vis677=[];document.addEventListener('visibilitychange',()=>vis677.push(document.hidden))");
    await shot(game,'start');await click(game,btn);
    const timer=(await until(async()=>(await tabs()).find(t=>t.url.includes(has('timer')?'/away309.html':'/away310.html')),'timer')).context;
    const status=()=>evaluate(timer,'document.body.innerText');
    await wait(1800);
    if(has('timer')){
      assert.match(await status(),/北京时间/);
      assert(await evaluate(game,'document.hidden'));
      if(has('back693'))await require('./away690.live.cjs').checkReturn693(expr=>evaluate(timer,expr),has);
      await shot(timer,'timer-only');
      await click(timer,'document.querySelector("a")');
      await until(()=>evaluate(game,'!document.hidden'),'original game');
      assert(await evaluate(game,'localStorage.getItem("pcpAwayReceipt677")===null'));
      assert.equal(loads,1);assert.equal(failed,'');
      console.log('PASS Firefox timer only, original game kept',width);return;
    }
    console.log('hidden',await evaluate(game,'JSON.stringify([document.hidden,document.hasFocus(),window.vis677])'),'timer',await status());
    await until(async()=>{const t=await status();assert(!t.includes('已停止'),t);return t.includes('预计第')},'hit',38000);
    await shot(timer,'timer');
    await until(async()=>{const t=await status();assert(!t.includes('已停止'),t);return /倒计时|可以回游戏/.test(t)},'close',44000);
    assert(!(await tabs()).some(t=>t.context===game),'original game is still open');
    if(has('back693'))await require('./away690.live.cjs').checkReturn693(expr=>evaluate(timer,expr),has);
    await click(timer,'document.querySelector("a")');
    await until(async()=>(await tabs()).some(t=>t.context===timer&&t.url===host),'return');
    const result=await until(()=>evaluate(timer,'JSON.stringify(window.result677)'),'settlement');
    assert.deepEqual(JSON.parse(result).slice(0,3),[false,true,true]);
    const note=await until(()=>evaluate(timer,'document.querySelector("[data-pcp=away-receipt]")?.textContent'),'receipt');
    assert.match(note,/已核对离线捕获/);
    await shot(timer,'return');
    assert.equal(loads,2);assert.equal(failed,'');console.log('PASS Firefox',mode,width,note);
  }finally{
    ws?.close();if(child.exitCode===null)child.kill();await closed;
    if(path.dirname(profile)===root&&/^gecko-[a-zA-Z0-9]+$/.test(path.basename(profile))&&!fs.lstatSync(profile).isSymbolicLink()){
      fs.rmSync(profile,{recursive:true,maxRetries:5,retryDelay:300});
    }
  }
}
test().catch(e=>{console.error(e);process.exitCode=1});
