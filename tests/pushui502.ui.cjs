'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..');
const file=name=>path.join(root,'chrome',name+'.js');
const game=fs.readFileSync(file('game'),'utf8');
const start=game.indexOf('const set519='),end=game.indexOf('strip.onclick=',start);
assert.ok(start>=0&&end>start,'native push lobby controls');
const lobby=game.slice(game.indexOf('function text519('),game.indexOf('function time222('))+
  game.slice(start,end);
assert.ok(lobby.includes('function text519(')&&lobby.includes('const set519='));
assert.ok(lobby.includes('push425.enter440'));
(async()=>{
 for(const engine of ['chromium','firefox']){
  const browser=await play[engine].launch();
  try{for(const width of [320,390,768]){
   const page=await browser.newPage({viewport:{width,height:width===320?568:844},hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.setContent('<style>*{box-sizing:border-box}body{margin:0;padding:0 4vw}section{padding:5px 6px;font:12px system-ui}</style><main class="active" data-tab="push" id="screen-casino"><div id="cs-sum"><b>1,237</b></div><button data-cs-tab="push">推币</button><div data-coin440><button data-lobby440="auto"></button><button data-lobby440="strategy">策略</button></div><section data-game425="push"></section><div class="cs-push"><button class="cs-uauto" aria-pressed="false"></button><button class="cs-uqty">×1</button><button class="cs-ulaunch"><b class="cs-ucost">10</b></button></div></main>');
   for(const name of ['core','push425'])await page.addScriptTag({path:file(name)});
   await page.evaluate(code=>{
    const screen=document.querySelector('main'),box=document.querySelector('section'),strip=screen;
    const snap={seed:{since:1,id:1},story:{unlocked:50},casino:{coins:1237,push:{played:20,paid:200,won:0,mc:23,gg:49,k:2}}},saveSnapshot=snap;
    const manual166=null,pending169=null,dead=()=>false,paused=false,pureAFK=false;
    PCP.ugOwner=()=>'one';
    let push425;
    function render(){
     if(screen.dataset.tab!=='push'||push425)return;
     box.replaceChildren(document.createElement('aside'));
     const forecast=PCP.pushForecast426(box.firstChild);forecast.update(snap,{});
     push425=PCP.push425({screen,box,owner:'one',forecast,guard:()=>'',snapshot:()=>snap.casino,refresh(){}});
    }
    screen.querySelector('[data-cs-tab]').onclick=()=>{screen.dataset.tab='push';render()};
    window.slots=()=>{push425.destroy();push425=null;screen.dataset.tab='slots';eval(code)};
    window.fires=0;screen.querySelector('.cs-ulaunch').onclick=()=>fires++;
    window.stale=()=>push425.enter440('auto',10);
    render();
   },lobby);
   const go=page.locator('[data-go425]'),aim=page.locator('[data-aim440]'),note=page.locator('[data-note425]'),plan=page.locator('[data-plan574]');
   assert.equal(await go.textContent(),'一键投完所有');
   assert.equal(await page.locator('[data-pct474]').count(),0);
   assert.match(await plan.textContent(),/投完.*预计.*预计.*空投/);
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('[data-go425],[data-aim440]')].every(el=>{
    const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<innerHeight&&r.left>=0&&r.right<=innerWidth&&r.height>0&&el.scrollWidth<=el.clientWidth+1;
   })&&scrollY===0&&document.documentElement.scrollWidth<=innerWidth));
   await aim.selectOption('direct');
   await page.evaluate(()=>stale());assert.equal(await go.textContent(),'一键投完所有');
   await go.tap();assert.match(await note.textContent(),/已投 0 枚/);
   await go.tap();assert.equal(await go.textContent(),'继续');
   await go.tap();await page.locator('[data-stop425]').tap();assert.match(await note.textContent(),/已停止/);
   await page.evaluate(()=>slots());
   const auto=page.locator('[data-lobby440=auto]');
   assert.match(await auto.textContent(),/一键投完所有 · 1,237 币（含回币）/);await auto.tap();
   assert.equal(await go.count(),1);assert.equal(await aim.inputValue(),'direct');assert.match(await note.textContent(),/已投 0 枚/);
   await page.locator('.cs-uqty').tap();assert.match(await note.textContent(),/手动接管/);
   assert.equal(await page.evaluate(()=>PCP.pushBudget502('guest',1237).count),123);
   assert.equal(await page.evaluate(()=>fires),0);assert.deepEqual(errors,[]);
   await page.close();console.log('PASS',engine,width);
  }}finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
