'use strict';
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
const css=fs.readFileSync(path.join(process.env.PCP_OFFICIAL440||process.env.PCP_OFFICIAL||'dist/official453','game440.css'),'utf8');
const file=path.resolve(process.env.CHROME540||'chrome','render-mode.js');
(async()=>{
 const b=await play[engine].launch();
 try{
  const page=await b.newPage({viewport:{width:390,height:810},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://other.invalid/**',r=>r.fulfill({contentType:'text/css',body:'@media (max-width:800px){#raid-root:has(> .rh-pn) > :not(.rh-pn), #raid-root > .rh-pn > .pg-scrim {display:none}}'}));
  await page.setContent('<div id="raid-root"></div>');
  await page.addStyleTag({content:css});
  await page.addStyleTag({url:'https://other.invalid/style.css'});
  await page.evaluate(()=>{globalThis.PCP={} });
  await page.addScriptTag({path:file});
  const r=await page.evaluate(()=>{
   const sheet=document.styleSheets[0],find=()=>[...sheet.cssRules].find(x=>x.cssRules?.[0]?.selectorText?.includes('#raid-root:has(> .rh-pn)'))?.cssRules[0];
   const rule=find();if(!rule)throw Error('missing current native rule');
   const root=document.querySelector('#raid-root'),old=rule.selectorText;
   function record(){
     const rows=[];
     for(let n=0;n<32;n++){
       root.replaceChildren();
       for(let k=0;k<5;k++){
        const el=document.createElement(k%2?'aside':'section');
        if((n>>k)&1)el.className='rh-pn';
        el.innerHTML='<div class="pg-scrim"></div><div><div class="rh-pn"></div></div>';
        root.append('text',el);
       }
       const visible=()=>[...root.querySelectorAll(':scope>*,.pg-scrim')].map(x=>getComputedStyle(x).display).join(',');
       rows.push(visible());
       root.lastElementChild.classList.toggle('rh-pn');
       root.prepend(root.lastElementChild);
       rows.push(visible());
       root.firstElementChild.remove();rows.push(visible());
     }
     return rows;
   }
   const before=record(),state={paused:false,pureAFK:false};
   const author=document.createElement('style');
   author.textContent='@media(max-width:200px){#raid-root > .rh-pn ~ :not(.rh-pn), #raid-root > :not(.rh-pn):has(~ .rh-pn), #raid-root > .rh-pn > .pg-scrim{display:none}}';
   document.head.append(author);
   const original=author.sheet.cssRules[0].cssRules[0],other=original.selectorText;
   let protectedSheet=false;
   try{void document.styleSheets[1].cssRules}catch(_){protectedSheet=true}
   const mode=PCP.renderMode519({dead:()=>false,onVis(){},syncWatch(){},state});
   mode.changeBoost?.(false);
   mode.change('lite');
   const revised=rule.selectorText,after=record();
   mode.change('full');const full=rule.selectorText,untouched=original.selectorText===other;
   mode.change('safe');const safe=rule.selectorText;
   state.paused=true;window.dispatchEvent(new Event('pcp-pause'));
   const paused=rule.selectorText;
   state.paused=false;window.dispatchEvent(new Event('pcp-pause'));
   const restored=rule.selectorText;
   rule.selectorText='#raid-root .other';
   mode.change('full');mode.change('lite');
   const foreign=rule.selectorText;
   return {protectedSheet,untouched,old,revised,full,safe,paused,restored,foreign,checks:before.length,match:before.every((x,i)=>x===after[i]),variety:new Set(before).size};
  });
  assert.deepEqual(errors,[]);assert(r.variety>12);assert(r.match);
  assert.notEqual(r.revised,r.old,'lite mode must scope the expensive selector');
  assert.ok(r.protectedSheet&&r.untouched);
  assert.equal(r.full,r.old);assert.equal(r.paused,r.old);assert.equal(r.safe,r.revised);
  assert.equal(r.restored,r.revised);assert.equal(r.foreign,'#raid-root .other');
  console.log('PASS panel543',engine,r.checks,'dynamic panels, full, pause, resume, foreign style');
  await page.close();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
