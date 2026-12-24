'use strict';
const assert=require('node:assert/strict');
const width=Number(process.argv[2])||390;
require('./page407.cjs')(async(page,errors)=>{
 const q='[data-pcp=taste]',rolls='[data-pcp=taste-rolls]';
 await page.evaluate(()=>{
   window.set430=()=>{
     Object.assign(mock.mons[0],{id:150,level:99,rank:4,shiny:false,td:9,taste:{up:{spa:25},h:'def',n:16,sw:{}}});
     Object.assign(mock.mons[1],{id:150,level:99,rank:4,shiny:false,td:3,taste:{up:{atk:3},h:'def',n:1,sw:{}}});
     Object.assign(mock.mons[2],{id:150,level:99,rank:4,shiny:true,td:5,taste:null});
     mock.items={'mystery-candy':1,'taste-dry':1};store161();
   };
   set430();
   const root=document.createElement('div');root.id='modal-root';root.className='open';document.body.append(root);
   const el=document.createElement('button');document.body.append(el);
   window.card430=u=>{
     el.dataset.uid=String(u);el.click();const mk=u===3?'<span class="shiny-mk"></span>':'';
     root.innerHTML='<div class="mon-modal"><div class="mon-card"><div class="dc-head"><h2>超梦</h2>'+mk+'</div><div class="dc-hero"><img class="art" src="/art/150.png"></div><div class="dc-facts"><span class="lvl">Lv.99</span></div></div></div>';
   };
   window.dialog430=u=>{
     const mk=u===3?'<span class="shiny-mk"></span>':'';
     const source=u===3?'<button class="gt-sq gt-mys">彩虹</button>':'<button class="gt-sq no" data-k="def">酸</button>';
     root.innerHTML='<div class="gt-modal"><div class="dc-sum"><span>超梦</span>'+mk+'</div><div class="gt-pv"></div><div class="gt-sqs">'+source+'</div><div class="gt-mysbox"></div><button class="gt-give">给予</button></div>';
     root.querySelector('.gt-give').onclick=()=>{window.unwanted430++};
   };
   window.unwanted430=0;
   window.close430=()=>root.replaceChildren();
 });
 const before=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
 for(const i of [1,2,3,1]){
   await page.evaluate(i=>card430(i),i);await page.waitForTimeout(80);
   await page.evaluate(i=>dialog430(i),i);
   await page.waitForFunction(([r,n])=>{const a=document.querySelector(r);return a?.dataset.draw===n&&a.childElementCount===3},[rolls,String([0,9,3,5][i])],{timeout:4300});
   const txt=await page.locator(q).textContent();
   if(i===1)assert.match(txt,/已满，保留口味/);else assert.doesNotMatch(txt,/已满，保留口味/);
   assert.equal(await page.locator(q).count(),1);
   const fold=page.locator(q+' [data-pcp=taste-preview] > summary');
   assert.equal(await page.locator(rolls).isVisible(),false);
   await fold.tap();
   assert.equal(await page.locator(rolls).isVisible(),true);
   assert.equal(await page.locator(rolls+' > span').count(),3);
   await fold.tap();
   assert.equal(await page.locator(rolls).isVisible(),false);
   const reused=await page.evaluate(async()=>{
     const get=()=>document.querySelector('[data-pcp=taste-rolls]').firstChild;
     const old=get();for(let j=0;j<30;j++)window.dispatchEvent(new CustomEvent('pcp-save-ready'));
     return old===get();
   });
   assert(reused);
   await page.evaluate(()=>close430());await page.waitForTimeout(90);
   assert.equal(await page.locator(q).count(),0);
 }
 await page.evaluate(()=>dialog430(0));await page.waitForTimeout(180);
 assert.match(await page.locator(q).textContent(),/有多只同名/);
 assert.equal(await page.locator(rolls+' > span').count(),0);
 assert.equal(await page.evaluate(()=>window.unwanted430),0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),before);
 assert.deepEqual(errors,[]);
 console.log('PASS taste UI',width,'same species and level, shiny, unknown origin, 120 refreshes, no writes and no clicks');
},{width,height:width===390?844:width===820?1180:800,mini:true}).catch(e=>{console.log('FAIL',e.stack?.slice(0,610));process.exitCode=1});
