'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const run=require('./page407.cjs');
const engine=process.env.ENGINE407=process.argv[2]||'chromium';
async function prepare407(page){
 await page.evaluate(()=>{
   const source=(id,uid,level=100,shiny=true)=>({id,uid,level,shiny,rank:level===100?5:3,reg:'kanto',xp:0});
   mock.mons=[443,281,373,4].map((id,i)=>source(id,'k'+i,72,false));
   mock.mons.push(source(17201,'old',100,false));
   mock.pension={tick:Date.now(),laid:829,eggs:[],open:{slots:4,eggs:4},mons:[74451,72821,73731,70062].map((id,i)=>({mon:source(id,'p'+i),candy:90000}))};
   mock.travel={to:['kanto','johto','hoenn','sinnoh','unova','kalos']};
   mock.team=[];mock.eventTeams={};store161();
   const root=document.createElement('section');
   root.id='screen-pension';root.className='screen active';
   root.innerHTML='<div class="pen-panel"><div class="pen-top">培育屋</div><div class="pcp-native-slot" data-pcp-slot="pension-eggs">刺刺耳已毕业自动隐藏</div><div id="pen-eggs"></div></div><div id="pen-pc"><div class="pc-sticky"><input type="search" id="pc-search" placeholder="搜索宝可梦"></div><div id="pen-grid"></div></div>';
   const style=document.createElement('style');style.textContent='body{margin:0;background:#112338;color:#f5f5f5;font:14px system-ui}#screen-pension{display:block;width:min(100%,720px);margin:90px auto 0}.pc-sticky{margin:10px 0}#pc-search{width:100%;height:44px}.pen-panel{display:grid;grid-template-columns:minmax(0,1fr)}';
   document.head.append(style);document.body.prepend(root);
 });
}
async function test(width){
 await run(async(page,errors)=>{
   const root=page.locator('#screen-pension'),egg=page.locator('[data-pcp="eggs171"]'),summary=egg.locator('summary').first();
   const toggle=root.locator('[data-pcp-pen-toggle]'),families=root.locator('[data-family528]');
   await root.locator('[data-family-summary528]').waitFor({timeout:7500});
   const old=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
   assert.match(await root.innerText(),/4 只满级仍产糖.*带练 4 只/);
   assert.equal(await root.locator('[data-pcp-slot]').isVisible(),false);
   assert.match(await summary.innerText(),/普通 1.*闪光 0.*缺闪光/);
   await toggle.click();
   await families.first().waitFor();
   assert.equal(await families.count(),4);
   assert.equal(await root.locator('[data-recipient528]').count(),4);
   assert.match(await root.innerText(),/下次 \+[\d,]+ 经验[\s\S]+黄线[\s\S]+满级 约/);
   const fit=async()=>assert(await root.evaluate(el=>[...el.querySelectorAll('[data-family528],summary,[data-recipient528]')].filter(e=>e.getClientRects().length).every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1})));
   await fit();
   if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'pension529-'+engine+'-'+width+'.png')});
   await toggle.click();await summary.click();
   await egg.locator('[data-spiky527]').first().waitFor();
   await fit();
   assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),old);
   await page.evaluate(()=>{mock.mons[0].level=100;mock.mons.push({...mock.mons.at(-1),uid:'shine',shiny:true});store161()});
   await page.waitForFunction(()=>document.querySelector('[data-family-summary528]')?.textContent.includes('带练 3 只')&&document.querySelector('[data-spiky527]')?.innerText.includes('闪光 1'));
   assert(await egg.evaluate(e=>e.open));
   await page.evaluate(()=>{mock.trainer={id:7991,since:21};mock.mons=mock.mons.filter(x=>x.id!==17201);store161()});
   await page.waitForFunction(()=>document.querySelector('[data-pcp=eggs171] > summary')?.innerText.includes('两色均缺'));
   assert(!await egg.evaluate(e=>e.open));assert.equal(await toggle.getAttribute('aria-expanded'),'false');
   assert.deepEqual(errors,[]);
   console.log('PASS family UI',engine,width);
 },{width,height:width===320?920:1120,economy:false,prepare407});
}
(async()=>{for(const w of [320,820])await test(w)})().catch(e=>{console.error(e);process.exitCode=1});
