// Run node ../src/verify-away310.cjs from chrome/. Synthetic trainer only.
const assert=require('node:assert/strict');
process.env.TZ='Asia/Shanghai';
const fs=require('fs'),vm=require('vm');
const source=fs.readFileSync('game.js','utf8');
let code=fs.readFileSync('giant-engine.js','utf8');
eval(source.slice(source.indexOf("      const marker='Rs.type"),source.indexOf("    }\n    source=source.replace(\"importScripts('giant-engine.js')")));
const setup=()=>new Function('self',fs.readFileSync('away306.js','utf8').replace("importScripts('giant-engine.js');",()=>code)+';return {replay307,compare307,speed308}')(global);
Object.assign(global,{window:global,self:global,importScripts:f=>vm.runInThisContext(fs.readFileSync(f,'utf8'),{filename:f}),onmessage:null});
const realNow=Date.now;importScripts('giant-worker.js');
const ids=[250,589,376,72081,49316,31],team=ids.map((i,j)=>({u:'p'+j,i,l:100,r:5,s:1,b:[]}));
const base=prepare({mons:team,team:team.map(m=>m.u),seed:{since:1,id:'test'},wildN:0,autoSwitch:true,buffs:{},items:{},roam:{at:{},caught:[]},chapter:83,unlocked:101,badges:[],dexCaught:ids,dexShiny:ids});
const b=base.adv;
b.zone={id:716,foe:716,level:100,back:83};
b.nodes=[{type:'static',name:'boss',id:716,level:100,zone:716,hp:6.05,power:.63,legend:true}];
base.lastTick=realNow()-3600000;
const test=setup(),simNow=Date.now;Date.now=realNow;
const raw=JSON.stringify(base);

// Disable Playwright's forced page focus in memory so real tab visibility events fire.
const Module=require('node:module'),compile=Module.prototype._compile;
Module.prototype._compile=function(text,file){
 if(file.endsWith('coreBundle.js'))text=text.replace('send("Emulation.setFocusEmulationEnabled", { enabled: true })','send("Emulation.setFocusEmulationEnabled", { enabled: false })');
 return compile.call(this,text,file);
};
const {chromium}=require('playwright'),path=require('path');
(async()=>{
 const ext=path.resolve('.');
 const c=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,args:['--disable-extensions-except='+ext,'--load-extension='+ext]});
 try{
 const mode=process.argv[2]||'retry',limit=Number(process.argv[3]||5);
 const page=c.pages()[0];
 page.on('pageerror',e=>console.log('fixture',e.message.slice(0,100)));
 c.on('page',t=>t.on('pageerror',e=>console.log('timer',e.message)));
 await c.route(/^https?:/,r=>r.request().resourceType()==='script'?r.fulfill({contentType:'application/javascript',body:'/* offline fixture */'}):r.fulfill({contentType:'text/html',body:'<body><script src="/bundle/app.34dfb8a4eb.js"></script><div class="active" id="screen-adventure"></div><div id="modal-root"></div></body>'}));
 await page.addInitScript(data=>{
 const key='gachamon-save-v1';
 localStorage.setItem(key,JSON.stringify(data));
 document.addEventListener('visibilitychange',()=>{
   if(!document.hidden)return;
   const s=JSON.parse(localStorage.getItem(key));
   s.lastTick=window.ticks.shift();localStorage.setItem(key,JSON.stringify(s));
 });
 },base);
 c.on('page',async p=>{await (await c.newCDPSession(p)).send('Emulation.setFocusEmulationEnabled',{enabled:false})});await (await c.newCDPSession(page)).send('Emulation.setFocusEmulationEnabled',{enabled:false});await page.goto('https://pokecatch-online.app/');
 page.on('dialog',d=>{throw Error('unexpected dialog')});
 const scan=page.getByText('自动筛选并关页',{exact:true});
 await scan.waitFor({state:'attached',timeout:12000});
 console.log('button',await scan.boundingBox());
 const ticks=[];let miss,hit;
 for(let i=0;i<500&&(!miss||!hit);i++){
   const v=JSON.parse(raw);v.lastTick=Date.now()-9000+i;
   const tick=v.lastTick;let d;try{Date.now=simNow;d=test.replay307(v,limit*60000)}finally{Date.now=realNow}
   if(!d.elapsed)miss??=tick;
   else if(d.elapsed>45000&&tick>miss)hit=tick;
 }
 assert(miss&&hit);
 if(mode==='retry')ticks.push(miss);
 ticks.push(hit);
 await page.evaluate(t=>window.ticks=t,ticks);
 await page.locator('select[aria-label="目标时长"]').selectOption(String(limit));
 const created=c.waitForEvent('page',{timeout:9000});
 await scan.click({timeout:5000});
 const t=await created;
 await t.waitForSelector('button',{timeout:5000});
 for(let i=0;i<60;i++){
  await t.waitForTimeout(1000);
  if(i===0)console.log(await page.evaluate(()=>[document.hidden,window.ticks.length]));const h=await t.locator('h1').innerText();
  if(i<3||i%10===0||h.includes('停止'))console.log(h,await t.locator('#info').innerText());
  if(mode==='cancel'&&i===1)await t.locator('button').click();
  if(mode==='mutate'&&i===2)await page.evaluate(()=>{const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));s.lastTick++;localStorage.setItem(k,JSON.stringify(s))});
  if(mode==='change'&&i===2)await page.evaluate(()=>{const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));s.trainer.id='other';localStorage.setItem(k,JSON.stringify(s))});
  if(h.includes('停止')){assert(i>=1);if(mode==='change')assert.match(await t.locator('#info').innerText(),/账号/);if(mode==='mutate')assert.match(await t.locator('#info').innerText(),/存档发生变化/);assert(['cancel','change','mutate'].includes(mode));assert(!page.isClosed());console.log('PASS',mode);return}
  if(page.isClosed()){
    assert.equal(mode,'retry');await t.reload();await t.waitForSelector('a:visible',{timeout:3000});
    console.log('PASS retry, close, reload');return;
  }
 }
 throw Error('timeout');
 }finally{await c.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
