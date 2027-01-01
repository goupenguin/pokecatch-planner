'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const width=Number(process.argv[2]||390),height=width===390?844:width===820?1180:800;
const engine=process.env.ENGINE407||'chromium',dir=(process.env.PCP_SHOTS||'dist')+'/weather445';
fs.mkdirSync(dir,{recursive:true});
require('./page407.cjs')(async(page,errors)=>{
 const bar=page.locator('[data-pcp=boss-live]'),clock=bar.locator('time');
 const show=async re=>{
   try{await page.waitForFunction(pattern=>new RegExp(pattern).test(document.querySelector('[data-pcp=boss-live]')?.innerText.replace(/\s+/g,' ')),re.source,{timeout:5200})}
   catch{throw Error('missing '+re+' '+JSON.stringify([await bar.allTextContents(),errors]))}
   assert.equal(await bar.count(),1);return (await bar.innerText()).replace(/\s+/g,' ');
 };
 const shot=async name=>{
   const box=await bar.boundingBox();assert(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=width+1&&box.y+box.height<=height+1,JSON.stringify(box));
   assert(await bar.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
   assert(await page.evaluate(()=>{const el=document.getElementById('control445'),r=el.getBoundingClientRect();return el===document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)}));
   await page.screenshot({path:dir+'/'+engine+'-'+width+'-'+name+'.png'});
 };
 const gone=async()=>{await bar.waitFor({state:'detached',timeout:6800});assert.equal(await page.locator('[data-pcp=mini-boss]').count(),0)};
 await page.evaluate(()=>{
   document.querySelector('#screen-adventure').classList.add('active');
   const control=document.createElement('button');control.id='control445';control.textContent='捕获';
   control.style='position:absolute;top:30%;left:14%';document.body.append(control);
   mock.client640=true;
   window.week445=(id,n)=>{
     const day=PCP.ugDate(t445);
     localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,mega:{boss:id,week:day}}));
     mock.lastTick=Date.now();mock.buffs={capture:{key:'golden-razz-berry',until:t445+500000}};
     mock.megaRaid={pick:{id,w:day}};
     mock.adv.zone={id,foe:id,elite:1,mcap:true};
     mock.adv.battle={zone:id,elite:1,enemies:[{id,hp:15,maxHp:20}]};
     mock.elite={[id]:{mc:{tries:n},cx:{tries:66}}};mock.legTries={[id]:888};
     store161();
   };
   week445(PCP.megaIds417[0],17);
 });
 const first=await show(/每周超级团战.*普通捕捉.*投球 17 次.*胜后每球 1%/);
 assert.doesNotMatch(first,/1\.5%|精英 1|66 次|888 次|异色石|只计时/);
 assert.match(await clock.innerText(),/北京时间 07:00 结束/);
 await shot('weekly');
 await page.evaluate(()=>{const z=mock.adv.zone;delete z.mcap;z.elite=2;mock.adv.battle.elite=2;store161()});
 assert.doesNotMatch(await show(/每周超级团战.*精英 2/),/投球|每球/);
 await page.evaluate(()=>{mock.adv.zone.chroma=2;mock.adv.battle.chroma=2;store161()});
 assert.match(await show(/异色捕捉.*投球 66 次/),/胜后每球 1%/);
 await page.evaluate(()=>{t445+=86400000;dispatchEvent(new Event('pcp-hud-view'))});await gone();
 await page.evaluate(()=>{t445+=6*86400000;dispatchEvent(new Event('pcp-hud-view'))});await gone();
 await page.evaluate(()=>{week445(PCP.megaIds417[1],9)});
 assert.doesNotMatch(await show(/普通捕捉.*投球 9 次/),/66 次|17 次/);
 await page.evaluate(()=>{
   delete mock.adv.zone;
   const day=PCP.ugDate(t445);
   mock.adv.event={raid:true,date:day,reg:'kanto'};mock.adv.battle={raid:true,enemies:[{id:25}]};
   mock.raids={pity:{kanto:{date:day,n:149}}};store161();
 });
 await show(/150 球 100%.*下一球保底/);
 await page.evaluate(()=>{t445+=86400000;dispatchEvent(new Event('pcp-hud-view'))});await gone();
 await page.evaluate(()=>{
   delete mock.adv.event;mock.buffs={};
   window.map445=key=>{
     const foe=key==='pidgeotite'?70181:74601;
     let at=PCP.nextMegaHour(key,t445);
     if(!at)throw Error('no scheduled raid '+key);
     while(PCP.raidHour445(key,at+3600000))at+=3600000;
     t445=at+60000;
     mock.lastTick=Date.now();mock.adv.zone={id:9000000+foe,foe,mch:key};
     mock.adv.battle={megaRaid:key,enemies:[{id:foe,hp:29,maxHp:60}]};
     mock.mega={r:{[key]:43},g:{},s:{},dry:{[key]:{n:29,s:9}}};store161();
   };
   map445('pidgeotite');
 });
 await show(/狂风.*第 44 场.*普通石 3.5%/);
 await page.evaluate(()=>{
   window.read445=0;window.mutations445=0;
   const f=PCP.chapterOdds441;
   PCP.chapterOdds441=(...a)=>{read445++;return f(...a)};
   new MutationObserver(list=>{mutations445+=list.length}).observe(document.querySelector('[data-pcp=boss-live]'),{childList:true,subtree:true,characterData:true,attributes:true});
   for(let i=0;i<50;i++)dispatchEvent(new Event('pcp-hud-view'));
 });
 assert.deepEqual(await page.evaluate(()=>[read445,mutations445]),[0,0]);
 await page.evaluate(()=>{mock.mega.r.pidgeotite++;mock.adv.battle.enemies[0].shiny=true;store161()});
 await show(/第 45 场.*异色石 4%/);
 await page.evaluate(()=>{map445('abomasite')});
 assert.doesNotMatch(await show(/暴风雪.*第 44 场.*普通石 3.5%/),/狂风/);
 assert.match(await clock.innerText(),/换时段.*00时59分/);
 await shot('weather');
 // Expire from the existing minute tick only, without rereading a save.
 await page.evaluate(()=>{t445+=3600000});await gone();
 assert(!await page.evaluate(()=>window.__pcpFarm?.some(x=>x.stoneKey==='abomasite'&&x.txt?.includes('连胜'))),'expired secondary raid prediction');
 await page.evaluate(()=>{mock.stats.battles++;store161()});
 await page.waitForTimeout(420);await gone();
 await page.evaluate(()=>{mock.lastTick=Date.now();store161()});
 await page.waitForTimeout(420);await gone();
 await page.evaluate(()=>{map445('pidgeotite')});await show(/狂风/);
 await page.evaluate(()=>{dispatchEvent(new Event('pcp-interrupt200'))});await gone();
 assert.deepEqual(errors,[]);
 console.log('PASS',engine,width,height,'weekly and chapter switch, fixed odds, hour, day and week rollover, no repeat paints');
},{width,height,economy:false,prepare407:page=>page.evaluate(()=>{
  // Start on a Tuesday before the content scripts record their first save.
  // Keep elapsed time advancing for the coalesced save and HUD timers.
  const origin=performance.now();
  window.t445=Date.parse('2027-01-05T12:10:03+08:00');
  Date.now=()=>t445+Math.floor(performance.now()-origin);
})}).catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
