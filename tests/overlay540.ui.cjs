'use strict';
// Compare visible behavior, including replacement roots, using the production
// selectors on a synthetic game shell. No timers or game actions required.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const dir=path.resolve(process.env.CHROME540||'chrome');
const engine=process.argv[2]||'chromium';
const source=f=>fs.readFileSync(path.join(dir,f),'utf8');
const css=source('hud-style.js');
const content=source('game.js');
const extra=content.split(/\r?\n/).filter(s=>s.startsWith('html:has(#modal-root.open)')||s.startsWith('html:has(#evt-pick.open)')||s.startsWith('#evt-pick.open [data-pcp-slot=')||s.includes("mcss.textContent+='html:has(#screen-underground")).map(s=>s.replace(/^.*mcss\.textContent\+='/,'').replace(/';$/,'')).join('\n');
(async()=>{
 const browser=await play[engine].launch();
 try{
  for(const width of [320,820]){
   const page=await browser.newPage({viewport:{width,height:840}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.setContent('<div id="app"><header id="topbar"><i class="tb-sep"></i></header><nav id="tabs" class="side-nav"><div data-pcp="nav408"><button aria-expanded="false"></button></div></nav><main><div id="screen-raid"><div id="raid-root"></div></div><div id="screen-tower"></div><div id="screen-underground"></div><div id="screen-casino"><span id="cs-money">999</span></div></main></div><div id="modal-root"></div><div id="evt-pick"></div><div data-pcp="mark">hint</div>');
   await page.evaluate(()=>{globalThis.PCP={};globalThis.line=document.createElement('div');line.dataset.pcp='minbar';line.dataset.mode='medium';line.textContent='悬浮条';document.documentElement.append(line)});
   await page.addScriptTag({content:css});
   await page.addStyleTag({content:await page.evaluate(()=>pcpHudStyle220)+extra});
   await page.addScriptTag({content:source('render-mode.js')});
   const r=await page.evaluate(async()=>{
    const el=id=>document.getElementById(id);
    const {documentElement:root}=document;
    const rail=document.querySelector('.tb-sep'),mark=document.querySelector('[data-pcp=mark]');
    let killed=false;const vis=[];
    PCP.hudVisibility540?.({line,dead:()=>killed,onVis:f=>vis.push(f)});
    const states=[],fail=[];
    async function check(label,hide=false,marked=false,railWidth=false){
      await new Promise(r=>requestAnimationFrame(r));
      const c=getComputedStyle(line);
      states.push(label);
      if((c.visibility==='hidden')!==hide||hide&&c.pointerEvents!=='none'||(getComputedStyle(mark).display==='none')!==marked||
         (getComputedStyle(rail).minWidth==='212px')!==(railWidth&&innerWidth>640))
         fail.push([label,c.visibility,c.pointerEvents,getComputedStyle(mark).display,getComputedStyle(rail).minWidth]);
    }
    await check('shown');
    el('tabs').querySelector('button').setAttribute('aria-expanded','true');await check('nav',innerWidth<=640);
    el('tabs').className='';await check('nav large');
    el('tabs').remove();
    el('modal-root').classList.add('open');await check('modal',true);
    el('evt-pick').classList.add('open');await check('both',true,true);
    el('modal-root').classList.remove('open');await check('picker',true,true);
    el('evt-pick').remove();await check('removed');
    document.body.insertAdjacentHTML('beforeend','<div id="evt-pick" class="open"></div>');await check('reinserted',true,true);
    el('evt-pick').className='';await check('closed');
    el('modal-root').outerHTML='<div id="modal-root" class="open"></div>';await check('new modal',true);
    el('modal-root').remove();await check('close modal');
    const raid=el('screen-raid'),ug=el('screen-underground'),tower=el('screen-tower');
    el('raid-root').innerHTML='<aside class="rh-pn" data-pn="bloc"></aside>';await check('inactive');
    raid.classList.add('active');await check('bloc',true);
    el('raid-root').firstChild.dataset.pn='candy';await check('candy',true);
    el('raid-root').firstChild.dataset.pn='other';await check('other');
    el('raid-root').innerHTML='<details data-pcp="prep304" open></details>';await check('prep',true);
    el('raid-root').firstChild.open=false;await check('prep closed');
    raid.className='';tower.className='active';
    tower.innerHTML='<div data-pcp="tower-advice"><details open></details></div>';await check('full tower');
    line.className='mini';await check('tower',true);
    tower.firstChild.remove();await check('tower removed');
    tower.innerHTML='<details data-pcp="training-fold" open></details>';await check('training',true);
    tower.className='';ug.className='active';await check('underground');
    ug.innerHTML='<button data-pcp-ug-toggle aria-expanded="true"></button>';await check('expanded',true);
    ug.firstChild.setAttribute('aria-expanded','false');await check('collapsed');
    line.className='';ug.innerHTML='<button data-batch8="prepare"></button>';await check('batch');
    const batch=getComputedStyle(line).maxHeight;
    ug.className='';await check('batch away');
    const normal=getComputedStyle(line).maxHeight;
    line.className='mini';line.toggleAttribute('data-event416',true);await check('wide',false,false,true);
    line.className='';await check('restored');
    let writes=0;const changes=new MutationObserver(q=>{writes+=q.length});
    changes.observe(root,{attributes:true});changes.observe(line,{attributes:true});
    for(let i=0;i<12;i++){el('cs-money').textContent=String(999+i);await Promise.resolve()}
    writes+=changes.takeRecords().length;changes.disconnect();
    const value=el('cs-money').textContent;
    killed=true;for(const f of vis)f();
    return {fail,count:states.length,batch,normal,writes,value};
   });
   assert.deepEqual(errors,[]);assert.deepEqual(r.fail,[]);
   assert.equal(r.writes,0);assert.equal(r.value,'1010');assert.equal(r.batch,'372px');assert.notEqual(r.normal,r.batch);
   console.log('PASS overlay540',engine,width,r.count,'states, wallet writes',r.writes);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
