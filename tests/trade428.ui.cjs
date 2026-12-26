'use strict';
const assert=require('node:assert/strict'),run=require('./page407.cjs');
run(async(page,errors)=>{
 const q='[data-pcp=quote428]';
 await page.evaluate(()=>{
  window.published428=0;
  document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
  const div=document.createElement('div');
  div.innerHTML='<section class="screen" id="screen-trade"><div id="trade-root"><button data-ot-tab="0" class="on">交换</button></div></section>';
  if(!document.querySelector('#modal-root'))div.innerHTML+='<div id="modal-root"></div>';
  document.body.append(div);
  mock.mons.push({id:599,uid:8290,level:5,shiny:true,ivs:{hp:22,df:21}});
  store161();document.dispatchEvent(new Event('visibilitychange'));
  window.modal428=document.querySelector('#modal-root');window.market428=document.querySelector('#screen-trade');
  window.piece428=(id,cls)=>'<div class="ot-box '+cls+'"><img data-id="'+id+'" src="assets/pokemon/shiny/'+id+'.png"><i class="shiny-ico"></i><span class="ot-lv">Lv.5</span></div>';
  window.offer428=(id,d)=>{
   modal428.className='open';modal428.innerHTML='<div class="ot-dlg"><div class="ot-dlg-top">'+piece428(599,'give')+piece428(id,'get')+'<div class="ot-facts"><div class="dc-fact"><b><span class="ot-dem d'+d+'">需求</span></b></div></div></div><button class="primary">发布</button></div>';
   modal428.querySelector('button').onclick=()=>published428++;
  };
  window.row428=id=>'<button class="ot-cell">'+piece428(id,'get')+'<span class="ot-dem d3"></span></button>';
  window.back428=()=>{
   modal428.innerHTML='<div class="ot-dlg"><div class="ot-pick-give">'+piece428(599,'give')+'</div><div class="ot-grid">'+row428(10)+'</div></div>';
  };
 });
 await page.waitForFunction(()=>setup407.pcpSnap?.mons?.some(m=>m.i===599),null,{timeout:6900});
 await page.evaluate(()=>{market428.classList.add('active');offer428(25,2);window.orig428=localStorage.getItem('gachamon-save-v1')});
 const label=page.locator(q);await label.waitFor({state:'visible',timeout:5000});
 assert.match(await label.innerText(),/能成|必成|不会成交/);
 await page.evaluate(()=>offer428(1,0));await page.waitForFunction(q=>document.querySelector(q)?.textContent.includes('不会成交'),q,{timeout:2000});
 await page.evaluate(()=>back428());
 await page.waitForFunction(q=>document.querySelector(q)?.textContent.includes('%'),q,{timeout:2000});
 await page.evaluate(()=>{const n=modal428.querySelector('.ot-grid');for(let k=0;k<35;k++)n.innerHTML=row428(10)+row428(13)});
 await page.waitForFunction(q=>document.querySelectorAll(q).length===2,q,{timeout:2000});
 await page.evaluate(()=>{for(let i=0;i<20;i++)dispatchEvent(new Event('pcp-save-ready'))});
 assert.equal(await label.count(),2);
 await page.evaluate(()=>market428.classList.remove('active'));await label.first().waitFor({state:'detached',timeout:2500});
 assert.equal(await page.evaluate(()=>published428),0);
 assert(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')===orig428));
 assert.deepEqual(errors,[]);console.log('PASS NPC confirmation, list, filter, no duplicates, unmount, zero submissions');
},{width:390,mini:true}).catch(e=>{console.error(e.stack?.slice(0,540));process.exitCode=1});
