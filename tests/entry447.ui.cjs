'use strict';
const assert=require('node:assert/strict');
require('./page407.cjs')(async(page,errors)=>{
 await page.evaluate(()=>{
  window.record447=[];
  const add=(type,html)=>{
   const screen=document.createElement('section');
   screen.id='screen-'+type;screen.className='screen active';
   screen.innerHTML='<div id="'+type+'-root">'+html+'</div>';
   document.body.prepend(screen);
   screen.addEventListener('click',e=>{
    const item=e.target.closest('button');
    if(item.dataset.raidDrawer){
     screen.querySelector('#raid-root').insertAdjacentHTML('beforeend','<div class="rh-pn" data-pn="mega"><button data-mr-go>Fight</button><button data-mr-team="71501">Team</button></div>');
    }else if(item.dataset.ch){
     item.classList.add('sel');
     screen.querySelector('#map-root').insertAdjacentHTML('beforeend','<button data-lz-team="245">Other</button><button data-lz-team="146">Team</button>');
    }else record447.push(item.dataset.mrTeam||item.dataset.lzTeam||'fight');
   });
  };
  add('map','<button class="mp-row" data-ch="Z146">Map</button>');
  add('raid','<button data-raid-drawer="mega">Mega</button>');
 });
 async function clickEntry(selector){
  await page.waitForFunction(s=>{
   const el=document.querySelector(s),r=el.getBoundingClientRect();
   return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
  },selector,{timeout:3000});
  await page.click(selector);
 }
 await clickEntry('[data-raid-drawer]');
 await page.waitForFunction(()=>record447.length===1,null,{timeout:3000});
 await clickEntry('.mp-row');
 await page.waitForFunction(()=>record447.length===2,null,{timeout:3000});
 await page.waitForTimeout(300);
 const grip=page.locator('[data-pcp=hud-drag]');
 const box=await grip.boundingBox();
 assert.ok(box&&box.width&&box.height,'default drag handle visible');
 const x=box.x+box.width/2,y=box.y+box.height/2;
 await page.mouse.move(x,y);
 await page.mouse.down();
 await page.mouse.move(x,y-48,{steps:4});
 await page.mouse.up();
 assert.ok((await grip.boundingBox()).y<box.y-20,'HUD still draggable');
 assert.deepEqual(await page.evaluate(()=>record447),['71501','146']);
 assert.deepEqual(errors,[]);
 console.log('PASS exact mega and zone entry, no battle or duplicate edit');
}).catch(e=>{console.error(e);process.exitCode=1});
