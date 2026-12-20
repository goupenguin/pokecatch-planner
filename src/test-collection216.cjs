'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const hud=page.locator('[data-pcp=hud-night]'),box=page.locator('#pcp-night216');
 const team=page.locator('#screen-team'),pen=page.locator('#screen-pension .pen-panel');
 const pc=team.locator('[data-pcp=box216]'),parents=pen.locator('[data-pcp=parents216]');
 const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 const locate=page.locator('#pc-grid [data-located216]');
 const open=async(id,term,panel)=>{
   await hud.click();await box.getByRole('searchbox').fill(term);
   await box.locator('[data-find216='+id+']').click();
   try{await box.waitFor({state:'hidden'});await panel.locator('li').first().waitFor()}
   catch(e){console.error(await box.locator('.finder216 small').textContent(),await panel.allTextContents());throw e}
   assert.equal(await panel.count(),1);assert.equal(await page.locator('iframe').count(),0);
 };
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 const before=await save();
 for(const [width,height] of [[280,660],[768,360],[320,844]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>scrollTo(0,408));
   await open('box',width===280?'盒子 定位':'培养潜力',pc);
   assert.equal(await pc.evaluate(n=>n.nextElementSibling?.id),'pc-grid');
   assert.equal(await pc.locator('li').count(),6);
   await pc.getByText('下页').click();assert.match(await pc.innerText(),/2 \/ /);
   await pc.getByText('上页').click();
   // Cross-check against the same grid score formula, without reading any
   // planner-generated row or passing a proposed order into the UI.
   const order=pc.getByLabel('排序');
   await page.evaluate(()=>{
     const original=PCC.scoreIndex;
     window.restoreScore216=()=>{PCC.scoreIndex=original};
     window.scan216=0;
     PCC.scoreIndex=board=>{
       const index=original(board);
       return (...args)=>{
         if(args[0].length>6&&args[2]===true)window.scan216++;
         return index(...args);
       };
     };
   });
   await order.selectOption('base');
   await pc.locator('li').filter({hasText:'潜力'}).first().waitFor();
   const expected=await page.evaluate(async()=>{
     const s=PCP.slim(JSON.parse(localStorage.getItem('gachamon-save-v1')));
     const sp=(await (await fetch('data/species.json')).json()).sp;
     const {scores}=PCC.scoreIndex(PCGIANT_GLOBAL)(s.mons,PCC.shinyCtx(s));
     return s.mons.map(m=>{
       const x=scores.get(m.u);
       const label=x?'潜力 '+x.base.toFixed(1)+' · 培养 '+x.training.toFixed(1)+'% · 评分 '+x.now.toFixed(1)+' → '+x.after.toFixed(1)+'（+'+(x.after-x.now).toFixed(1)+'）':'暂无评分';
       return {name:sp[m.i]?.n||'#'+m.i,label,base:x?.base??-1,training:x?.training??-1,growth:x?x.after-x.now:-1};
     });
   });
   for(const key of ['base','training','growth']){
     await order.selectOption(key);
     const ranked=expected.slice().sort((a,b)=>b[key]-a[key]);
     for(let i=0;i<ranked.length;i+=6){
       if(i)await pc.getByText('下页').click();
       const actual=await pc.locator('li').allTextContents();
       assert.equal(actual.length,Math.min(6,ranked.length-i));
       actual.forEach((txt,j)=>{
         const row=ranked[i+j];
         assert(txt.includes(row.name)&&txt.includes(row.label),JSON.stringify({key,i,j,txt,row}));
       });
     }
     assert(await pc.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   }
   const scans=await page.evaluate(()=>{restoreScore216();return window.scan216});
   assert.equal(scans,1,'reused the same box score index while paging and changing sort');
   assert.equal(await save(),before);
   assert.equal(await page.evaluate(()=>nativeClicks),0);
   await pc.getByLabel('筛选').selectOption('team');
   assert.equal(await pc.locator('li').count(),6);
   await pc.getByLabel('排序').selectOption('dex');
   assert.match(await pc.locator('li').first().textContent(),/妙蛙种子/);
   await pc.getByLabel('筛选').selectOption('free');
   assert.doesNotMatch(await pc.locator('ol').innerText(),/已派|寄养|出战/);
   await pc.getByLabel('搜盒子').fill('70061');
   await pc.getByRole('button',{name:/定位 超级喷火龙/}).click();
   assert.equal(await locate.getAttribute('data-uid'),'101');
   assert.equal(await team.locator('#pc-search').inputValue(),'原筛选');
   await locate.evaluate(n=>n.dataset.uid='102');
   assert.equal(await locate.count(),0);
   await team.locator('.pc-cell').evaluate(n=>n.dataset.uid='101');
   await pc.getByLabel('搜盒子').fill('玛纳霏');
   assert.equal(await locate.count(),0);
   await pc.getByRole('button',{name:'定位 玛纳霏'}).click();
   assert.match(await pc.innerText(),/不可见/);
   assert.equal(await page.evaluate(()=>nativeClicks),0);
   await pc.locator('button').first().click();
   assert.equal(await pc.locator('li').count(),0);
   await page.evaluate(()=>rebuild());
   await pc.locator('button').first().click();await pc.locator('li').first().waitFor();
   assert.equal(await pc.count(),1);
   await open('parents','亲本 补图鉴',parents);
   assert.equal(await parents.evaluate(n=>n.previousElementSibling?.className),'pen-top');
   assert.match(await parents.innerText(),/百变怪已寄养/);
   assert.match(await parents.innerText(),/超级喷火龙.*小火龙蛋/);
   assert.match(await parents.innerText(),/玛纳霏.*霏欧纳蛋/);
   assert.doesNotMatch(await parents.innerText(),/超梦|皮卡丘|妙蛙种子|皮丘|巴大蝶|派拉斯/);
   await parents.getByLabel('搜亲本或蛋').fill('4');
   assert.equal(await parents.locator('li').count(),1);
   await parents.getByLabel('搜亲本或蛋').fill('霏欧纳');
   assert.match(await parents.innerText(),/玛纳霏/);
   await parents.getByLabel('筛选').selectOption('shiny');
   assert.equal(await parents.locator('li').count(),0);
   await parents.getByLabel('搜亲本或蛋').fill('');
   assert.equal(await parents.locator('li').count(),1);
   assert(await parents.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   await page.evaluate(()=>rebuild());
   assert.equal(await parents.count(),1);
   await parents.locator('button').first().click();
   await parents.locator('li').first().waitFor();
   await parents.getByText('刷新').scrollIntoViewIfNeeded();
   const y=await page.evaluate(()=>scrollY);assert(y>0);
   await parents.getByText('刷新').click();
   await parents.locator('li').first().waitFor();
   assert.equal(await page.evaluate(()=>scrollY),y);
   assert.equal(await save(),before);
 }
 await page.evaluate(()=>{
   const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
   s.trainer.id++;s.mons=s.mons.slice(0,6);localStorage.setItem(k,JSON.stringify(s));
 });
 await parents.locator('section').waitFor({state:'hidden'});
 assert.equal(await parents.locator('li').count(),0);
 await parents.locator('button').first().click();
 await parents.getByText(/0 只/).waitFor();
 assert.equal(await page.evaluate(()=>nativeClicks),0);
 assert.equal(await page.locator('iframe').count(),0);assert.deepEqual(errors,[]);
 console.log('PASS native box scores and growth orders, filters, paging and locate, manual breeding, forms, excluded parents, remount, owner swap and scroll');
},()=>{
 const k='gachamon-save-v1',s=JSON.parse(localStorage.getItem(k));
 s.mons.push({uid:101,id:70061,shiny:true,level:78},{uid:102,id:490},{uid:103,id:150},{uid:104,id:17201},{uid:105,id:46,noEgg:true});
 s.pension={open:{slots:2},mons:[{mon:{id:132,uid:132}}]};
 s.under={slots:[{mons:[{uid:106,id:1}]}]};
 localStorage.setItem(k,JSON.stringify(s));
 document.body.insertAdjacentHTML('afterbegin','<style>body{margin:0;padding-top:410px;min-height:2200px}div[id^=screen-]:not(.active){display:none}.pc-cell{height:42px;width:68px}</style><nav id="tabs"><button data-screen="team">队伍</button><button data-screen="pension">饲育屋</button></nav><div id="screen-pension"></div>');
 const team=document.querySelector('#screen-team'),pen=document.querySelector('#screen-pension');
 window.nativeClicks=0;
 window.rebuild=()=>{
   team.innerHTML='<input id="pc-search" value="原筛选"><div id="pc-grid"><div class="pc-cell" data-uid="101">101</div></div>';
   pen.innerHTML='<div class="pen-panel"><div class="pen-top"><button>寄养</button></div></div>';
 };
 rebuild();
 document.addEventListener('click',e=>{if(e.target.closest('.pc-cell,.pen-top button'))nativeClicks++});
 document.querySelector('#tabs').onclick=e=>{
   document.querySelector('[id^=screen-].active').classList.remove('active');
   document.querySelector('#screen-'+e.target.dataset.screen).classList.add('active');
 };
}).catch(e=>{console.error(e);process.exitCode=1});
