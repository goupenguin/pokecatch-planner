'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const code=fs.readFileSync(__dirname+'/app.js','utf8');
const patch=code.slice(code.indexOf('let homeParts212,'),code.indexOf('function paintMain('));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:360,height:800}});
  const res=await page.evaluate(source=>{
   document.body.innerHTML='<main data-page="home"></main>';
   const main=document.querySelector('main'),snap={};
   const frame=i=>({owner:1,snap,quick:'<section class="home105"><b>'+i+'</b></section>',agendaHtml:'<div id="pc-agenda">A</div>',todo:'todo',cockpit:'cockpit'});
   const html=f=>f.quick+'<div class="dashboard">'+f.cockpit+'</div>'+f.agendaHtml+'<section data-order="待办与树果">'+f.todo+'</section><input><details data-fold="x"><summary>more</summary>'+'<span>item</span>'.repeat(100)+'</details>';
   const simulate=new Function('main','frame','html',source+`
    let MAINHTML=html(frame(0)); const rtify=()=>{},updateUgCountdown=()=>{};
    function run(patch){
     painted212=frame(0);main.innerHTML=MAINHTML=html(painted212);
     const input=main.querySelector('input'),details=main.querySelector('details');
     input.focus();details.open=true;
     const observer=new MutationObserver(()=>{});observer.observe(main,{childList:true,subtree:true});
     const t=performance.now();
     for(let i=1;i<=100;i++){
      homeParts212=frame(i);
      if(patch){if(!patchHome212(main,html(homeParts212)))throw Error('miss')}
      else main.innerHTML=html(homeParts212);
     }
     const ms=performance.now()-t;
     if(main.querySelector('b').textContent!=='100')throw Error('stale');
     if(patch&&(document.activeElement!==input||!details.isConnected||!details.open))throw Error('lost state');
     const added=observer.takeRecords().flatMap(r=>[...r.addedNodes]).reduce((n,x)=>n+1+(x.querySelectorAll?.('*').length||0),0);
     observer.disconnect();return {ms,added};
    }
    const full=run(false),partial=run(true);
    homeParts212={...frame(101),owner:2};
    if(patchHome212(main,html(homeParts212)))throw Error('owner changed');
    homeParts212=frame(102);if(patchHome212(main,html(homeParts212)+'extra'))throw Error('incomplete update');
    return {full,partial}`);
   return simulate(main,frame,html);
  },patch);
  assert(res.partial.added<res.full.added*.8);console.log(res);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
