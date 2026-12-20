'use strict';
const assert=require('node:assert/strict');
async function checkSlots(p,errors){
 const host=p.locator('#screen-pension.active');
 const panel=host.locator('[data-pcp=eggs171]');
 const records=panel.locator('details').filter({has:p.locator('summary',{hasText:'在槽蛋序与记录'})});
 const special=panel.locator('details').filter({has:p.locator('summary',{hasText:'皮丘后续形态与闪光'})});
 const slot=host.locator('#pen-eggs [data-egg="61"]');
 const grid=host.locator('#pen-eggs');
 const marked=grid.locator('[data-pcp-egg-shiny]');
 const unknown=grid.locator('[data-pcp-egg-mark="待同步"]');
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('gachamon-save-v1')));
 const write=async s=>{
   await p.evaluate(x=>{
     localStorage.setItem('gachamon-save-v1',JSON.stringify(x));
     dispatchEvent(new Event('storage'));
   },s);
 };
 await p.setViewportSize({width:280,height:720});
 await slot.waitFor();await marked.waitFor();
 await host.locator('[data-route2113="breed:eggs"]').click();
 await records.locator('summary').click();
 assert.match(await records.innerText(),/刺刺耳皮丘.*已记录 ✨ 异色/);
 await special.locator('summary').click();
 const initial=await read();
 assert.equal(await marked.count(),1);
 // The game replaces occupied nodes before writing its next save.
 await grid.evaluate(n=>n.children[1].dataset.egg='61');
 assert.equal(await unknown.count(),2);
 assert.equal(await marked.count(),0);
 assert.equal(await grid.locator('[data-pcp-egg-mark="待核"]').count(),1);
 await grid.evaluate(n=>n.children[1].dataset.egg='62');
 assert.equal(await marked.count(),1);
 let y;
 for(const [width,height] of [[760,360],[320,800],[280,720]]){
   await p.setViewportSize({width,height});
   y=await p.evaluate(()=>{scrollTo(0,365);return scrollY});assert(y>360);
   await grid.evaluate(n=>n.replaceWith(n.cloneNode(true)));
   await slot.waitFor();
   assert.equal(await marked.count(),1);assert.equal(await panel.count(),1);
   assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   assert.equal(await p.evaluate(()=>scrollY),y);
 }
 // Same account, same uid and laying time, one sync omits the serial and color.
 const partial=structuredClone(initial),egg=partial.pension.eggs[0];
 delete egg.so;delete egg.k;
 await write(partial);
 await records.getByText(/上次同步.*异色/).waitFor();
 assert.equal(await marked.count(),1);
 assert.equal(await slot.getAttribute('data-pcp-egg-mark'),'✨ 上次闪');
 assert(await special.evaluate(n=>n.open));assert(await records.evaluate(n=>n.open));
 assert.equal(await p.evaluate(()=>scrollY),y);
 // A fresh explicit normal result overrides the cached color.
 egg.so=0;await write(partial);
 await records.locator(':scope>div').first().filter({hasText:/刺刺耳皮丘.*已记录 普通色/}).waitFor();
 assert.equal(await marked.count(),0);
 egg.so=1;await write(partial);await marked.waitFor();
 // Recycling a uid is not evidence of the color of the new egg.
 delete egg.so;egg.laidAt+=100;await write(partial);
 await slot.and(unknown).waitFor();assert.equal(await marked.count(),0);
 assert.match(await records.innerText(),/缺蛋序/);
 await write(initial);await marked.waitFor();
 const next=structuredClone(initial);next.trainer.id++;delete next.pension.eggs[0].so;delete next.pension.eggs[0].k;
 await write(next);await slot.and(unknown).waitFor();
 assert(!(await panel.evaluate(n=>n.open)));assert.equal(await marked.count(),0);
 assert.equal(await p.locator('iframe').count(),0);
 assert.equal(await p.evaluate(()=>window.hatches),0);
 assert.deepEqual(await read(),next);assert.deepEqual(errors,[]);
 console.log('PASS native egg slot identities, duplicate ids, partial sync, form, explicit correction, remount, rotation, scroll and account switch');
}
function mountPension(){
 document.querySelector('[id^=screen-].active').className='';
 document.body.insertAdjacentHTML('afterbegin','<style>body{min-height:2100px;margin:0}.pen-egg{width:30%;height:40px}</style><div id="screen-pension" class="active"><div class="pen-panel"><div class="pen-top">饲育屋</div><div id="pen-eggs"><button class="pen-egg" data-egg="61"></button><button class="pen-egg" data-egg="62"></button><button class="pen-egg empty"></button></div></div></div>');
 window.hatches=0;document.addEventListener('click',e=>{if(e.target.closest('.pen-egg'))hatches++});
 const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));
 s.pension={laid:24,open:{eggs:3},eggs:[{uid:61,id:17201,k:22,so:1,laidAt:1200,hatchAt:Date.now()+86400000},{uid:62,id:172,k:23,so:0,laidAt:1800}]};
 localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
}
module.exports={mountPension,checkSlots};
if(require.main===module)require('./native-fixture216.cjs')(checkSlots,mountPension);
