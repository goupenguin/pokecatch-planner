'use strict';
const assert=require('node:assert/strict');
const run=require('./candy514.ui.cjs');
function prepare(kind){
 const a=real440,E=a.Game,s=E.S,m=E.getMon(2);
 m.rank=+kind;m.level=[97,90,95,88,82,76][m.rank];m.xp=E.xpForNext(m.level,m)-1;
 s.items={'rare-candy':50,'exp-candy-s':10};
 E.save();a.Screens.team.render();
}
async function probe(page,unused,kind){
 const rank=+kind, yellow=[98,91,85,79,73,67][rank],red=[0,0,96,89,83,77][rank];
 const btn=page.locator('.dc-head [data-pcp=candy-green]'),action=page.locator('[data-pcp=feed503]');
 const read=()=>page.evaluate(()=>[real440.Game.getMon(2).level,real440.Game.S.items['rare-candy'],at440.length]);
 const before=await read();
 assert.equal(await btn.textContent(),'黄线 '+yellow+' 级');
 const rect=await btn.boundingBox();assert(rect.height>=32&&rect.x>=0&&rect.x+rect.width<=page.viewportSize().width);
 const orange=[99,96,91,84,78,72][rank];
 for(const expected of ['orange','red','yellow','orange','red']){
   await btn.tap();
   assert.equal(await btn.getAttribute('data-mode'),expected);
   assert.equal(await btn.textContent(),expected==='orange'?'橙线 '+orange+' 级':expected==='red'?(red?'红线 '+red+' 级':'红线 · 可一键喂糖'):'黄线 '+yellow+' 级');
   assert.deepEqual(await read(),before);
   assert(await action.isEnabled());
 }
 assert(await btn.evaluate(b=>{let r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b}));
 if(rank===3)await page.screenshot({path:'dist/feed615-'+process.env.ENGINE407+'-'+page.viewportSize().width+'.png'});
 const key=await page.evaluate(()=> 'pcpCardLine615-'+PCP.ugOwner(PCP.slim(real440.Game.S,{})));
 assert.equal(await page.evaluate(async k=>(await browser.storage.local.get(k))[k],key),'red');
 if(!red){
   await page.evaluate(k=>browser.storage.local.set({[k+'other']:'yellow'}),key);
   assert.equal(await btn.textContent(),'红线 · 可一键喂糖');
   assert.match(await page.locator('[data-pcp=feed514]').innerText(),new RegExp('本次按黄线 '+yellow+' 级'));
   await page.evaluate(k=>browser.storage.local.set({[k]:'yellow'}),key);
   await page.waitForFunction(()=>document.querySelector('[data-pcp=candy-green]').dataset.mode==='yellow');
   assert.deepEqual(await read(),before);assert(await action.isEnabled());
   return;
 }
 await action.tap();
 await page.waitForFunction(()=>real440.Game.getMon(2).level===100,null,{timeout:9000});
 const after=await read();
 assert.equal(before[1]-after[1],100-red);
 console.log('PASS',rank,before,after);
}
(async()=>{const cases=process.argv.slice(3);for(const kind of cases.length?cases:['0','1','2','3','4','5'])await run(kind,{prepare,probe})})().catch(e=>{console.error(e);process.exitCode=1});
