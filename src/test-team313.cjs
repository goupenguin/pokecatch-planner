'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8');
assert.equal(read('candy-worker'),read('giant-worker').replace('giant-engine.js','candy-engine.js'));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:320,height:760}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://example.test/**',r=>{
   const file=r.request().url().split('/').pop();
   return r.fulfill({contentType:file?'text/javascript':'text/html',body:file?read(file.slice(0,-3)):'<main data-lines166></main>'});
 });
 await p.goto('https://example.test/');
 await p.addStyleTag({path:'src/style.css'});
 for(const n of ['core','cf'])await p.addScriptTag({path:'src/'+n+'.js'});
 const src=read('app');
 await p.evaluate(({src,D})=>{
   const SNAP={seed:{id:7,since:2},story:{unlocked:85}},TAB='candy',nm=String,esc=String,sprImg=()=>'<i></i>';
   PCF.set(D.bloc,D.moves,D.species,D.evo);
   const t=[445,149,6,9,25,248].map((i,j)=>({i,u:j+1,r:0,l:5,s:true}));
   const top={t,avg:0,rare:0,big:0,xl:0},alt={...top,t:t.slice().reverse()};
   const planCache166={pair312:{top,alt,free:top,current:alt,former:alt,date:'2026-12-21',type:'rock',title:'补位'}};
   eval(src+';document.querySelector("main").innerHTML=teams312(planCache166)');
 },{src:src.slice(src.indexOf('let duel313;'),src.indexOf('function report173')),D:Object.fromEntries(['bloc','moves','species','evo'].map(n=>[n,require('./data/'+n+'.json')]))});
 const b=p.locator('[data-duel313]');
 await b.click();assert.match(await b.innerText(),/停止复核 .*64/);
 await b.click();assert.match(await b.innerText(),/逐回合/);
 await b.click();await p.waitForFunction(()=>document.body.innerText.includes('样本最低'),null,{timeout:30000});
 await b.click();await p.waitForFunction(()=>document.body.innerText.includes('每队 256 趟')&&!document.querySelector('[data-duel313]'),null,{timeout:60000});
 assert.equal(await p.locator('.side312').count(),2);assert.deepEqual(errors,[]);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320));
 console.log('PASS 320px cancel, dedup, real engine, ranked rewards');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
