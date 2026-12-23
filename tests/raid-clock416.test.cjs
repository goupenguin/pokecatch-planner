'use strict';
const assert=require('node:assert/strict');
const width=Number(process.argv[2]||390),height=width===390?844:width===820?1180:800;
require('./page407.cjs')(async(page,errors)=>{
 const startMini=process.argv[3]==='mini';
 const bar=page.locator('[data-pcp=minbar]');
 await bar.waitFor({state:'attached'});
 await page.evaluate(()=>{
   document.body.insertAdjacentHTML('afterbegin','<section id="screen-raid" class="screen"><div id="raid-root"></div></section>');
 });
 await page.waitForTimeout(160);
 const isMini=()=>bar.evaluate(e=>e.classList.contains('mini'));
 const pref=()=>page.evaluate(()=>localStorage.getItem('pcpHudMini'));
 const screen=async on=>{
   await page.evaluate(on=>{
     const root=document.getElementById('raid-root');
     if(!root.querySelector('.rh-hb'))root.insertAdjacentHTML('afterbegin','<button class="rh-hb" data-raid-page="bloc">方块</button>');
     document.getElementById('screen-raid').classList.toggle('active',on);
   },on);
   await page.waitForTimeout(650);
 };
 await screen(false);
 assert.equal(await isMini(),startMini);
 const before=await pref();
 await screen(true);
 assert(await isMini(),JSON.stringify(errors));
 assert.equal(await pref(),before);
 assert.equal(await bar.count(),1);
 const tap=async sel=>page.locator(sel).first()[startMini?'tap':'click']({timeout:2500});
 await tap('[data-pcp=minbar] .pcp-mini-time');
 await page.waitForTimeout(260);
 assert(!await isMini());
 await page.evaluate(()=>{for(let i=0;i<5;i++)dispatchEvent(new Event('pcp-save-ready'))});
 await page.waitForTimeout(460);
 assert(!await isMini(),'snapshot updates must not collapse the panel again');
 assert.equal(await pref(),before);
 await tap('[data-pcp=minbar] [data-pcp=clock]');
 assert(await isMini(),JSON.stringify(errors));
 await screen(false);
 assert.equal(await isMini(),startMini);
 assert.equal(await pref(),before);
 assert.equal(await bar.count(),1);assert.deepEqual(errors,[]);
 console.log('PASS raid clock',width,'restore',startMini);
},{width,height,mini:process.argv[3]==='mini'}).catch(e=>{console.error(e.stack.slice(0,560));process.exitCode=1});
