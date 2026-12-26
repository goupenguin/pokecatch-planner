'use strict';
// Exercise current native teamLine, both real click handlers and EventTeam.
// Synthetic six-region schedule. Intercept all network and start commands.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {setup}=require('./friends472.ui.cjs');
const cases={kanto:6,johto:160,hoenn:257,sinnoh:395,unova:635,kalos:658};
const engine=process.argv[2]||'chromium';
const names=process.argv.slice(3);
async function run(browser,region,entry,width,kind='normal'){
 const t=Date.now(),fixture={current:true,open:async page=>page.evaluate(({region,entry,kind,cases})=>{
  const a=real440,E=a.Game,S=E.S,G=a.Raids,screen=document.querySelector('#screen-raid');
  window.start530=0;window.opens530=0;
  window.steps530=[];
  document.addEventListener('pointerdown',e=>{if(!e.isTrusted)steps530.push([e.target.closest('[data-uid]')?.dataset.uid])},true);
  document.addEventListener('pointerup',e=>{if(!e.isTrusted&&steps530.length)steps530.at(-1).push([...document.querySelectorAll('#evt-team > .slot')].findIndex(el=>el.classList.contains('drop-over')),S.eventTeams['raid:'+region]?.join('/'))},true);
  for(const ev of ['pointerdown','click'])document.addEventListener(ev,e=>{
   if(e.target.closest('[data-raid-go],#evt-go,[data-evt-go]')){e.stopImmediatePropagation();e.preventDefault();window.start530++}
  },true);
  for(const x of document.querySelectorAll('.screen.active'))x.classList.remove('active');
  screen.classList.add('active');
  Object.defineProperty(a.App,'current',{get:()=>'raid'});
  a.App.refresh=()=>{};
  S.travel={to:Object.keys(cases)};
  S.adv.badges=['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos'];
  G.bossOn=reg=>cases[reg];
  const key=G.teamKey(region);
  if(kind!=='empty')S.eventTeams[key]=['u0','u1'];
  E.save();
  // The client clock can repaint #raid-root while a fixture is binding.
  // Keep the real team line and native handlers in a sibling drawer.
  const root=document.createElement('section');screen.appendChild(root);
  root.innerHTML='<div class="rh-pn-box" style="display:block;position:fixed;inset:100px 0 auto;z-index:10004;pointer-events:auto"><div data-rc="'+region+'">'+a.Screens.raid.teamLine(region)+'</div></div>';
  const row=root.querySelector('[data-rc]');
  if(!row.querySelector('[data-raid-'+entry+']'))throw Error('missing native '+entry+' entry');
  a.Screens.raid.bind530(root.querySelector('.rh-pn-box'));
  const selector='[data-raid-'+entry+'="'+region+'"]';
  if(['late','isolated','stuck'].includes(kind)){
   window.late530=a.Cloud.friends.list;
   a.Cloud.friends.list=[];a.Cloud.friends.loaded=false;
   if(kind!=='isolated')window.Cloud=a.Cloud;
  }
  if(kind==='partial'){
   // The native counter is already complete while only one card is mounted.
   const desc=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
   // Start the same 1500ms partial render at the first mounted list.
   // The fixture's pre-click wait and browser scheduling must not consume it.
   let hold;
   window.incomplete536=0;
   Object.defineProperty(Element.prototype,'innerHTML',{...desc,set(v){
     desc.set.call(this,v);
     if(this.id==='evt-lend'&&this.querySelectorAll('.pc-cell[data-uid]').length>1){
       hold??=Date.now()+1500;
       if(Date.now()>=hold)return;
       for(const el of [...this.querySelectorAll('.pc-cell[data-uid]')].slice(1))el.remove();
       window.incomplete536++;
     }
   }});
  }
  const native=a.EventTeam.open;
  a.EventTeam.open=(id,opt)=>{opens530++;window.opt530={id,key:opt.key,tab:opt.tab||'pc'};const ret=native(id,opt);root.querySelector('.rh-pn-box').style.pointerEvents='none';
    if(window.late530&&kind!=='stuck')setTimeout(()=>{a.Cloud.friends.list=late530;a.Cloud.friends.loaded=true},kind==='late'?770:325);
    return ret;
  };
  return {selector,key};
 },{region,entry,kind,cases})};
 const abort=['used','withdraw','manual','switch','close','day','region'].includes(kind);
 const {page,state,errors,key}=await setup(browser,'raid',width,abort?kind:'',fixture);
 try{
  const read=()=>page.evaluate(()=>({
   status:document.querySelector('[data-friend472]')?.textContent,
   text:document.querySelector('#evt-pick-head')?.innerText,
   selected:[...document.querySelectorAll('#evt-team >.slot')].map(el=>el.dataset.uid||''),
   tab:document.querySelector('#evt-seg .on')?.dataset.tab,
   open:opens530,fight:start530,visited:opt530,comparisons,gestures,guests,sentPersonal,debug
  }));
  if(abort){
    await page.waitForFunction(()=>comparisons===1);
    const before=await state();
    if(kind==='manual')await page.locator('#evt-seg [data-tab=pc]').click();
    if(kind==='close')await page.locator('#evt-pick [data-evt-close]').first().click();
    if(kind==='switch')await page.evaluate(()=>{real440.Game.S.trainer.id++;real440.Game.save()});
    if(kind==='withdraw')await page.evaluate(()=>{real440.Cloud.friends.list[0].lend=[]});
    if(kind==='used')await page.evaluate(()=>{real440.Game.S.fl.used['f:demo:a']=1;real440.Game.save()});
    if(kind==='day')await page.evaluate(()=>{PCP.ugDate=()=>'2040-02-01'});
    if(kind==='region')await page.evaluate(()=>{document.querySelector('#evt-pick-head .evt-leg img[data-id]').dataset.id='160'});
    await page.waitForTimeout(1940);
    assert.deepEqual(await state(),before);assert.equal(await page.evaluate(()=>gestures+start530),0);assert.deepEqual(errors,[]);
    console.log('PASS guard530',kind);return;
  }
  await page.waitForFunction(()=>{const s=document.querySelector('[data-friend472]')?.textContent;return s&&!s.includes('正在')},null,{timeout:18000});
  const d=await read(),[team,saved,started]=await state();
  console.log(engine,region,entry,kind,Date.now()-t,JSON.stringify(d),JSON.stringify(team),JSON.stringify(saved));
  assert.equal(d.open,1);assert.equal(started+d.fight,0);assert.equal(d.sentPersonal,false);
  assert.equal(d.visited.key,key);assert.equal(d.visited.id,cases[region]);assert.equal(d.tab,entry==='lend'?'lend':'pc');
  if(kind==='stuck'){
    assert.equal(d.comparisons,0);assert.equal(d.gestures,0);assert.match(d.status,/好友列表.*保留原队/);
    assert.deepEqual(team,['u0','u1']);assert.deepEqual(team,saved);assert.deepEqual(errors,[]);console.log('PASS guard530',kind);return;
  }
  if(kind==='partial')assert(await page.evaluate(()=>incomplete536>0));
  assert.equal(d.comparisons,1);assert.equal(d.guests,4);
  assert.deepEqual(team,saved);assert.deepEqual(team.map(String),d.selected.filter(Boolean));
  assert.equal(team.length,6);assert.equal(new Set(team).size,6);
  assert(team.slice(0,2).every(u=>!String(u).startsWith('f:'))&&team.slice(2).every(u=>u.startsWith('f:')));
  assert.match(d.status,/已借入.*未开战/);assert.deepEqual(errors,[]);
  console.log('PASS raid530',region,entry,kind,width);
 }catch(e){
   console.log('FAIL snapshot',JSON.stringify(await page.evaluate(()=>({comparisons,gestures,debug,opened:window.opt530,
     header:document.querySelector('#evt-pick-head')?.innerText,ally:document.querySelector('#evt-lendline')?.innerText,
     msg:document.querySelector('[data-friend472]')?.textContent,team:real440.Game.S.eventTeams,steps:steps530}))),errors);throw e;
 }finally{await page.close()}
}
(async()=>{
 const browser=await play[engine].launch();
 try{
  for(const [i,region] of Object.keys(cases).entries()){
   if(names.length&&!names.includes(region))continue;
   for(const entry of ['edit','lend'])await run(browser,region,entry,[320,390,820][(i+(entry==='lend'))%3],i%3===1?'empty':'normal');
  }
   for(const kind of ['late','isolated','partial','stuck','used','withdraw','manual','switch','close','day','region']){
     if(!names.length||names.includes(kind))await run(browser,'kanto','lend',390,kind);
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
