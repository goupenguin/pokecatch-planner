const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:320,height:740}});
 const code=fs.readFileSync('chrome/game.js','utf8');
 const routes=await p.evaluate(async src=>{
 const NativeObserver=MutationObserver,paused=false,pureAFK=false,dead=()=>false;
 const names='adventure team pension underground raid trade map shop casino'.split(' ');
 document.body.innerHTML=names.map(k=>'<div id="screen-'+k+'"></div>').join('');
 const out=[];window.__pcpOpen=()=>out.push(window.__pcpOpenJump);
 eval(src);
 for(const root of document.body.children){
 root.classList.add('active');await Promise.resolve();
 if(root.querySelectorAll("[data-pcp=routes169]").length!==1)throw Error("initial "+root.id);
 root.replaceChildren(document.createElement("section"));await Promise.resolve();
 const bars=document.querySelectorAll('[data-pcp=routes169]');
 if(bars.length!==1||bars[0].parentElement!==root||bars[0].scrollWidth>bars[0].clientWidth)throw Error(root.id);
 for(const btn of bars[0].querySelectorAll('button.btn.ghost'))btn.click();
 root.classList.remove('active');await Promise.resolve();
 if(document.querySelector('[data-pcp=routes169]'))throw Error('stale');
 }
 return out;
 },code.slice(code.indexOf('function watchScreen('),code.indexOf('function nativeHint(')));
 assert.deepEqual(routes,'home:pilot story farm lv lv box gain breed:eggs breed:eta breed lv ug:plan ug lv raids candy tower bloc raids:skills trade dex:trade dex:gaps wild wild:hunt mega dex:gaps home:rare farm casino home:pilot home:rare farm'.split(' '));assert.equal(routes.filter(x=>x==='home:rare').length,2);
 console.log('PASS nine native screens, 32 actions, 320px');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
