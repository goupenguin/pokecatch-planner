'use strict';
const assert=require('node:assert/strict');
require('./native-fixture216.cjs')(async(page,errors)=>{
 const hud=page.locator('[data-pcp=hud-night]'),box=page.locator('#pcp-night216');
 const bar=page.locator('#screen-map.active>nav[data-pcp=routes169]');
 const panel=bar.locator('[data-pcp=review216]');
 const route=panel.getByLabel('模拟目标'),metric=panel.getByLabel('比较条件');
 const policy=panel.getByLabel('自动换人策略'),rows=panel.locator('li');
 const open=async()=>{
   await hud.click();await box.getByRole('searchbox').fill('前关后开');
   await box.locator('[data-find216=carry]').click();await box.waitFor({state:'hidden'});
   await policy.waitFor();assert.equal(await panel.count(),1);
   assert.equal(await route.locator('option').count(),56);
   assert.equal(await policy.locator('option').count(),4);
   assert.equal(await panel.getByText('试算',{exact:true}).isVisible(),false);
 };
 const saved=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
 await open();
 // This covers the rendered outputs; the replay validator separately
 // compares the underlying values with all 1456 original cells.
 const counts=await panel.evaluate(n=>{
   const [map,metric,policy]=n.querySelectorAll('select');
   let views=0,empty=0;
   for(const option of map.options)for(const coin of ['0','1'])for(const mode of ['all','0','1','2']){
     map.value=option.value;metric.value=coin;policy.value=mode;
     policy.dispatchEvent(new Event('change',{bubbles:true}));
     const r=PCFarm150.switchReport216(+map.value,+coin);
     const group=mode==='all'?r.all:r.groups[+mode];
     const rendered=Array.from(n.querySelectorAll('li'),el=>el.textContent);
     const want=group.slice(0,10).map((row,i)=>(i+1)+' · '+r.line(row));
     if(rendered.join('|')!==want.join('|')||/NaN|undefined|Infinity/.test(n.innerText))throw Error('rank '+option.value+' '+coin+' '+mode);
     if(!group.length){
       empty++;if(!n.textContent.includes('没有全胜'))throw Error('empty table');
     }
     if(new Set(group.map(x=>x[0])).size!==group.length)throw Error('duplicate');
     for(let i=0;i<group.length;i++){
       const x=group[i];
       if(x[4]!==32||x[5]||mode!=='all'&&x[1]!==+mode||i&&group[i-1][2+Number(coin)]<x[2+Number(coin)])throw Error('unstable row');
     }
     views++;
   }
   return {views,empty};
 });
 assert.equal(counts.views,448);
 for(const [width,height] of [[280,600],[760,360],[320,780]]){
   await page.setViewportSize({width,height});
   await route.selectOption('0');await metric.selectOption('0');
   for(const [value,text] of [['0',' · 关 · '],['1',' · 开 · '],['2','前关后开']]){
     await policy.selectOption(value);assert((await rows.first().innerText()).includes(text));
   }
   await metric.selectOption('1');assert.match(await rows.first().innerText(),/币\/时.*趟触发/);
   assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   const scroll=()=>page.evaluate(()=>[scrollY,document.querySelector('[data-pcp=review216] ol').scrollTop]);
   await page.evaluate(()=>{scrollTo(0,330);document.querySelector('[data-pcp=review216] ol').scrollTop=86});
   const before=await scroll();assert(before[1]>0);
   await page.evaluate(()=>window.dispatchEvent(new Event('pcp-save-ready')));
   assert.deepEqual(await scroll(),before);
   await panel.getByText('收起',{exact:true}).click();await panel.waitFor({state:'hidden'});
   await page.evaluate(()=>document.querySelector('#screen-map').classList.remove('active'));
   await page.waitForFunction(()=>!document.querySelector('#screen-map [data-pcp=review216]'));
   await page.evaluate(()=>document.querySelector('#screen-map').classList.add('active'));
   await open();
 }
 const mine=panel.getByRole('button',{name:'仅可组队的异色车头'});
 await route.selectOption('0');await metric.selectOption('0');await policy.selectOption('0');
 await mine.click();
 assert.equal(await rows.count(),1);assert.match(await rows.first().innerText(),/焰白酋雷姆/);
 await page.evaluate(()=>window.dispatchEvent(new Event('pcp-save-ready')));
 assert.match(await panel.innerText(),/上次快照/);
 await panel.getByRole('button',{name:'显示全部车头'}).click();
 assert((await rows.count())>1);
 await bar.locator('[data-review216=giant]').click();
 assert(!(await mine.isVisible()));await policy.waitFor({state:'hidden'});
 await rows.first().waitFor();
 assert.match(await panel.locator('[aria-live]').innerText(),/不吃果/);
 assert.equal(await metric.locator('option[value="2"]').textContent(),'吃榴石果');
 await metric.selectOption('2');
 assert.match(await panel.innerText(),/榴石果/);
 assert.match(await panel.locator('[aria-live]').innerText(),/吃榴石果/);
 assert.match(await rows.first().innerText(),/焰白酋雷姆.*737\.5 万/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),saved);
 assert.equal(await page.evaluate(()=>nativeCount),0);
 assert.equal(await page.locator('iframe').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS native map 56 time slots × 2 metrics × 4 views, trusted controls, rotation, remount and scroll',counts);
},()=>{
 document.body.insertAdjacentHTML('afterbegin','<style>body{margin:0;min-height:2200px;padding-top:410px}[id^=screen-]:not(.active){display:none}</style><nav id="tabs"><button data-screen="map">地图</button></nav><div id="screen-map"><div class="rg open active" data-rg="johto"><button class="mp-go" data-go="1">前往</button></div></div>');
 const key='gachamon-save-v1',s=JSON.parse(localStorage.getItem(key));
 s.mons[0]={uid:1,id:64602,level:100,rank:5,shiny:true};
 s.mons.push({uid:77,id:72141,level:100,rank:5,shiny:false});
 localStorage.setItem(key,JSON.stringify(s));
 window.nativeCount=0;document.querySelector('.mp-go').onclick=()=>nativeCount++;
 document.querySelector('[data-screen=map]').onclick=()=>{
   document.querySelector('#screen-adventure').classList.remove('active');
   document.querySelector('#screen-map').classList.add('active');
 };
}).catch(e=>{console.error(e);process.exitCode=1});
