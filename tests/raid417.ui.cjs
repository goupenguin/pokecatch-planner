'use strict';
const assert=require('node:assert/strict');
const economy=process.argv[3]==='economy';
const width=+(process.argv[2]||820),height=width===390?844:width===820?1180:800;
require('./page407.cjs')(async(page,errors)=>{
 const panel=page.locator('[data-pcp="prep304"]'),top=panel.locator(':scope > summary'),tiers=panel.locator('[data-tier417]');
 const press=async x=>x[width<1200?'tap':'click']({timeout:3000});
 const active=id=>page.evaluate(id=>window.render417(id),id);
 const show=async name=>{
   await page.waitForFunction(name=>{
     const el=document.querySelector('[data-pcp="prep304"]');
     return el?.textContent.includes(name)&&el.querySelectorAll('[data-tier417]').length===6;
   },name,{timeout:5000}).catch(async e=>{console.log(await page.evaluate(()=>({root:document.getElementById('raid-root').innerHTML.slice(0,280),calls:count417,ready:typeof PCMega417,owner:PCP.ugOwner(PCP.slim(mock)),snap:setup407.pcpSnap?.mons?.length,lock:setup407.pcpSnap?.lockOnly,key:PCMega417.signature(PCP.slim(mock),73801,PCP.ugDate()),invisible:document.hidden})),(await panel.first().textContent({timeout:700}).catch(()=>''))?.slice(0,95),errors);throw e});
   assert.equal(await panel.count(),1);assert.equal(await tiers.count(),6);
   assert.match(await top.textContent(),/本场.*档胜率 .*%/);
 };
 await page.evaluate(()=>{
   window.render417=id=>{
     document.querySelector('#raid-root').innerHTML=id?'<button data-mr-team="'+id+'">换人</button>':'<button>关闭</button>';
     dispatchEvent(new Event('pcp-save-ready'));
   };
   window.count417=0;window.pending417=0;window.actions417=0;
   const raw=Worker.prototype.postMessage;
   Worker.prototype.postMessage=function(m,...a){
     if(m?.kind==='prep304'){
       count417++;
       if(m.bid===73821){
         pending417++;
         setTimeout(()=>raw.call(this,m,...a),1100);
         return;
       }
     }
     return raw.call(this,m,...a);
   };
   document.body.insertAdjacentHTML('afterbegin','<section id="screen-raid" class="screen active"><div id="raid-root"></div></section>');
   document.querySelector('#raid-root').addEventListener('click',e=>{if(e.target.closest('[data-mr-team]'))actions417++});
   render417(73801);
 });
 if(economy){
   await page.waitForTimeout(16400);
   assert.equal(await page.evaluate(()=>count417),0,'must not restart fights on a timed refresh while saving power');
   assert.equal(await panel.count(),0);
   assert.deepEqual(errors,[]);console.log('PASS save power',width);return;
 }
 await show('超级拉帝亚斯');
 assert(!(await panel.evaluate(n=>n.open)));
 await press(top);await press(tiers.nth(4));
 assert.equal(await tiers.nth(4).getAttribute('aria-pressed'),'true');
 const calls=()=>page.evaluate(()=>count417);
 const first=await calls();
 await active(73801);await page.waitForTimeout(470);
 assert.equal(await panel.count(),1);
 assert.equal(await tiers.nth(4).getAttribute('aria-pressed'),'true');
 assert.equal(await calls(),first);
 await press(top);await press(top);
 assert.equal(await calls(),first);
 await active(73821);
 await page.waitForFunction(()=>pending417>0,null,{timeout:3800});
 await active(73831);await show('原始固拉多');
 await page.waitForTimeout(1400);
 await show('原始固拉多');
 assert(!(await top.textContent()).includes('拉帝亚斯'));
 if(!(await panel.evaluate(n=>n.open)))await press(top);
 await press(tiers.nth(5));
 const shots=process.env.PCP_RAID_SHOTS;
 if(shots)await page.screenshot({path:shots+'/native-'+(process.env.ENGINE407||'chromium')+'-'+width+'.png'});
 assert.equal(await page.locator('[data-raid-team440] img').count(),6);
 assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 const stayed=await page.evaluate(async()=>{
   const tier=document.querySelector('[data-tier417="6"]'),body=tier.closest('[data-pcp=prep304]').querySelector('[data-raid-team440]');
   for(let i=0;i<5;i++){
     render417(73831);
     await new Promise(r=>requestAnimationFrame(()=>r()));
     if(!tier.isConnected||!body.isConnected||tier.getAttribute('aria-pressed')!=='true')return false;
   }
   return true;
 });
 assert(stayed,'native raid panel disappeared before the next frame');
 assert.equal(await calls(),first+2);
 await active(0);await panel.waitFor({state:'detached',timeout:2400});
 await active(73831);await show('原始固拉多');
 assert.equal(await calls(),first+2,'must use warm result on reopen');
 await page.locator('[data-rank458]').waitFor({state:'attached',timeout:12000});
 assert.equal(await calls(),first+2,'completing the training comparison must not repeat team searches');
 await active(0);await panel.waitFor({state:'detached',timeout:2400});
 await active(73831);await show('原始固拉多');
 assert.equal(await calls(),first+2,'the completed cache must survive closing the drawer');
 assert.equal(await page.evaluate(()=>actions417),0);
 assert.deepEqual(errors,[]);
 console.log('PASS current raid, delayed target, redraw, reopen',width);
},{width,height,mini:width<1200,economy}).catch(e=>{console.error(e.stack.slice(0,580));process.exitCode=1});
