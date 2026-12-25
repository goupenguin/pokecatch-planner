'use strict';
const assert=require('node:assert/strict');
const width=Number(process.argv[2])||390;
require('./page407.cjs')(async(page,errors)=>{
 const q='[data-pcp=team-eta-fold]';
 await page.evaluate(async()=>{
   const s=mock;
   s.team=[1,2,3,4,5,6];s.travelTo=['johto','hoenn','sinnoh','unova','kalos'];
   for(let i=0;i<6;i++)Object.assign(s.mons[i],{id:[64601,647,249,693,503,226][i],level:[100,17,14,43,19,57][i],rank:[5,5,5,1,1,1][i],xp:0,shiny:true});
   const screen=document.createElement('section');screen.className='screen active';screen.id='screen-team';
   screen.innerHTML='<div id="team-slots">'+s.team.map(u=>'<div class="slot filled" data-uid="'+u+'"><div class="name">补位'+u+'</div></div>').join('')+'</div>';
   document.body.prepend(screen);store161();
   window.mode465='pcpCandyMode441-'+PCP.ugOwner(PCP.slim(s,{}));
   await browser.storage.local.set({[mode465]:'red'});
 });
 const state=()=>page.locator(q+' summary > span').evaluateAll(rows=>rows.map(e=>[e.querySelector('b').textContent,e.querySelector('small')?.textContent,e.querySelector('b').scrollWidth-e.clientWidth,e.querySelector('small')?.scrollWidth-e.clientWidth]));
 await page.waitForFunction(q=>document.querySelectorAll(q+' summary small').length===5&&document.querySelector(q+' summary > span:last-child small')?.textContent.includes('黄线 91级'),q,{timeout:6000});
 const before=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const rows=await state();assert.equal(rows.length,5);
 assert.deepEqual(rows.map(r=>r[1]),[67,67,91,91,91].map(n=>'黄线 '+n+'级'));
 for(const [time,goal,extra,overflow] of rows){
   assert.match(time,/\d[时分]/);assert(!time.includes('不喂'));assert(extra<=1&&overflow<=1,JSON.stringify(rows));
 }
 await page.locator(q+' summary').click({force:true});
 await page.waitForFunction(q=>document.querySelectorAll(q+' [data-pcp=team-eta]>div').length===5,q);
 const full=await page.locator(q+' [data-pcp=team-eta]>div > span:last-child').allTextContents();
 const eta=await page.locator(q+' [data-pcp=team-eta]>div > span:nth-child(2)').evaluateAll(nodes=>nodes.map(e=>[e.firstChild.textContent,e.querySelector('small').textContent]));
 assert.deepEqual(rows.map(x=>x[0]),eta.map(r=>r[0]));
 assert.deepEqual(eta.map(r=>r[1]),[67,67,91,91,91].map(l=>'到 '+l+' 级'));
 assert.equal(full.length,5);
 for(const time of full)assert.match(time,/\d[时分]/);
 assert(full.some((x,i)=>x!==rows[i][0]));
 await page.evaluate(()=>browser.storage.local.set({[mode465]:'yellow'}));
 await page.waitForFunction(q=>[...document.querySelectorAll(q+' summary small')].every(e=>e.textContent.includes('黄线')),q);
 assert.deepEqual(await state(),rows);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),before);
 await page.evaluate(()=>{mock.mons[5].level=100;store161()});
 await page.waitForFunction(q=>document.querySelector(q+' summary > span:last-child b')?.textContent==='可换人',q);
 assert.equal((await state()).length,5);assert.deepEqual(errors,[]);
 console.log('PASS',width,rows.map(r=>r.slice(0,2)),'no writes, details equal, cap, yellow');
},{width,height:900,mini:true}).catch(e=>{console.error(e);process.exitCode=1});
