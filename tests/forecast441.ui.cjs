'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const width=Number(process.argv[2]||390),height=width===390?844:width===820?1180:800;
const engine=process.env.ENGINE407||'chromium',dir='dist/forecast441';
fs.mkdirSync(dir,{recursive:true});
require('./page407.cjs')(async(page,errors)=>{
 const bar=page.locator('[data-pcp=boss-live]'),clock=bar.locator('time'),hud=page.locator('[data-pcp=minbar]');
 const show=async text=>{
   try{await page.waitForFunction(t=>document.querySelector('[data-pcp=boss-live]')?.innerText.includes(t),text,{timeout:6500})}
   catch(e){throw Error('missing '+text+' '+JSON.stringify([await bar.allTextContents(),errors]))}
   await bar.waitFor({state:'visible',timeout:4000});
   assert.equal(await bar.count(),1);
   assert.equal(await hud.count(),1);
   const box=await bar.boundingBox();
   assert(box.x>=-1&&box.x+box.width<=width+1&&box.y>=-1&&box.y+box.height<=height+1,JSON.stringify(box));
   const sizes=await bar.evaluate(el=>[el,...el.children].map(x=>[x.tagName,x.clientWidth,x.scrollWidth,getComputedStyle(x).whiteSpace]));
   if(sizes[0][2]>sizes[0][1]+1)await shot('overflow');
   assert(sizes[0][2]<=sizes[0][1]+1,JSON.stringify(sizes));
   return await bar.innerText();
 };
 const shot=name=>page.screenshot({path:dir+'/'+engine+'-'+width+'-'+name+'.png'});
 await page.evaluate(()=>{
   document.querySelector('#screen-adventure').classList.add('active');
   const host=document.createElement('section');
   host.innerHTML='<button>捕获</button><button>Capture</button><button>捕獲</button>';
   host.id='native441';host.style='position:absolute;top:34%;left:15%';document.body.append(host);
   window.write441=()=>store161();
   const day=PCP.ugDate();
   Object.assign(mock.adv,{event:{raid:true,date:day,reg:'kanto'},battle:{raid:true,enemies:[{id:25,shiny:true,hp:8,maxHp:10}]}});
   mock.raids={pity:{kanto:{date:day,n:148}}};
   mock.buffs={capture:{key:'golden-razz-berry',until:Date.now()+600000}};
   write441();
 });
 assert.match(await show('第 149 球 1.5%'),/最多再投 2 球保底/);
 assert.match(await clock.innerText(),/北京时间 .*换日.*余 \d\d时\d\d分/);
 await page.evaluate(()=>{
   window.card441=document.querySelector('[data-pcp=boss-live]');
   window.timer441=card441.querySelector('time');
   window.mutations441=0;
   new MutationObserver(list=>{mutations441+=list.length}).observe(card441,{childList:true,subtree:true,characterData:true,attributes:true});
   for(let i=0;i<10;i++)dispatchEvent(new Event('pcp-hud-view'));
 });
 await page.waitForTimeout(80);
 assert.equal(await page.evaluate(()=>mutations441),0,'identical redraw must not touch card');
 await page.evaluate(()=>{mock.raids.pity.kanto.n=149;write441()});
 assert.match(await show('第 150 球 100%'),/下一球保底/);
 assert.equal(((await hud.innerText()).match(/下一球保底/g)||[]).length,1);
 assert(await page.evaluate(()=>timer441===document.querySelector('[data-pcp=boss-live] time')));
 await shot('daily');
 await page.evaluate(()=>{
   document.documentElement.lang='en';document.querySelector('#native441').firstChild.textContent='Catch';
   mock.adv.event.reg='johto';write441();
 });
 assert.match(await show('第 1 球 1.5%'),/最多再投 150 球保底/);
 await page.evaluate(()=>{
   delete mock.adv.event;mock.adv.battle={roam:true,enemies:[{id:243}]};
   mock.items={'master-ball':1};write441();
 });
 assert.match(await show('大师球 100%'),/游走/);
 assert.equal(await clock.textContent(),'');
 // Verify the visible counters without replaying any offline encounter.
 await page.route('**/away306.js',r=>r.abort());
 await page.evaluate(()=>{
   mock.adv.zone={id:150,foe:150};mock.adv.battle={zone:150,enemies:[{id:150,hp:17,maxHp:50}]};
   mock.legTries={150:33};mock.buffs={};write441();
 });
 const normal=await show('投球 33 次');
 assert.match(normal,/胜后每球 1\.18%.*50% 约 59 把.*90% 约 195 把/);
 assert.doesNotMatch(normal,/保底/);
 // HUD782 removes the legacy offline-capture controls. The live boss card
 // still exposes the visible counters, but it must not resurrect that button.
 assert.equal(await bar.getByText('只计时',{exact:true}).count(),0);
 await shot('legend');
 await page.evaluate(()=>{
   mock.adv.zone={id:493,foe:493};mock.adv.battle={zone:493,enemies:[{id:493,hp:2,maxHp:50}]};
   mock.buffs={capture:{key:'golden-razz-berry',until:Date.now()+600000}};write441();
 });
 assert.match(await show('世界首领'),/胜后每球 1%.*50% 约 69 把/);
 await page.evaluate(()=>{
   mock.adv.zone={id:150,foe:150,elite:2};mock.adv.battle={zone:150,elite:2,enemies:[{id:150}]};write441();
 });
 assert.doesNotMatch(await show('精英 2'),/投球|每球|保底/);
 await page.evaluate(()=>{
   delete mock.adv.zone;delete mock.adv.battle;write441();
 });
 await bar.waitFor({state:'detached'});
 await page.evaluate(()=>{
   if(!document.querySelector('[data-pcp=afk]'))__pcpMountTools(document.body);
   document.querySelector('[data-pcp=afk]').click();
 });
 assert(await page.evaluate(()=>__pcpAFK()),'must enter lock-only mode');
 await page.evaluate(()=>{
   document.documentElement.lang='zh-Hant';
   const key='pidgeotite';
   // Look ahead for one week. A live 48 h window can
   // legitimately lack gales. Pick the last hour of a run for the exit test.
   const read=Date.now,now=read(),base=Math.ceil(now/3600000)*3600000+15*60000;
   let start=base;
   while(start-base<7*86400000&&(!PCP.raidHour445(key,start)||PCP.raidHour445(key,start+3600000)))start+=3600000;
   if(start-base>=7*86400000)throw Error('missing gale window');
   Date.now=()=>read()+start-now;
   mock.lastTick=Date.now();
   mock.adv.zone={id:9070181,mch:key,foe:70181};
   mock.adv.battle={megaRaid:key,enemies:[{id:70181,hp:145,maxHp:188,shiny:false}]};
   mock.mega={g:{},s:{},r:{[key]:44},dry:{[key]:{n:29,s:9}}};
   write441();
 });
 const first=await show('胜后普通石 3.5%');
 assert.match(first,/狂风.*第 45 场.*首领异色率 10%/);
 assert.match(await clock.innerText(),/北京时间 .*换时段.*余 \d\d时\d\d分/);
 await page.evaluate(()=>{
   mock.mega.r.pidgeotite++;
   mock.adv.battle.enemies[0].shiny=true;
   write441();
 });
 assert.match(await show('第 46 场'),/胜后异色石 4%/);
 await page.evaluate(()=>{mock.mega.g.pidgeotite=[0,1];write441()});
 assert.match(await show('首领异色率 100%'),/胜后异色石 4%/);
 assert(await page.evaluate(()=>Array.from(document.querySelectorAll('#native441 button')).every(el=>{
   const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el
 })));
 await shot('chapter');
 const before=await clock.boundingBox(),firstText=await clock.innerText();
 await page.evaluate(()=>{const read=Date.now;Date.now=()=>read()+60000});
 await page.waitForFunction(t=>{const next=document.querySelector('[data-pcp=boss-live] time')?.textContent;return next&&next!==t},firstText,{timeout:12500});
 const after=await clock.boundingBox();
 assert(Math.abs(after.y-before.y)<=1&&Math.abs(after.height-before.height)<=1,'clock must not shift on minute update');
 await page.evaluate(()=>{const read=Date.now;Date.now=()=>read()+3600000;dispatchEvent(new Event("pcp-hud-view"))});
 await bar.waitFor({state:'detached',timeout:4000});
 assert.deepEqual(errors,[]);
 console.log('PASS',engine,width,height,'daily / chapter / master ball / clock / no duplicate writes');
},{width,height,economy:false}).catch(err=>{console.error(err.stack.slice(0,1000));process.exitCode=1});
