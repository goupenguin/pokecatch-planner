'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:320,height:820}});
 await p.route('**/*',r=>r.fulfill({status:404,body:'{}'}));
 await p.setContent('<main id="main"></main>');
 await p.addStyleTag({path:'src/style.css'});
 for(let name of ['core','cf','calc'])await p.addScriptTag({path:'src/'+name+'.js'});
 const src=fs.readFileSync('src/app.js','utf8');
 const D=Object.fromEntries(['species','evo','bloc','moves','live'].map(k=>[k,require('./data/'+k+'.json')]));
 await p.evaluate(({src,D,t})=>{
 const C=PCC,CF_TZH=PCF.ZH,TAB='candy',factoryData=t,CFST={},sprImg=id=>'<i></i>',esc=String,nm=id=>D.species.sp[id].n;
 C.setData(D);
 const SNAP={seed:{id:4,since:18},team:[1,2,3,4,5,6],mons:[445,149,6,9,25,248,250,382,483,486,717,484,383].map((i,j)=>({u:j+1,i,r:4,l:90,w:'box',s:true})),story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']},under:{slots:[{mons:[8]}]},dexShiny:[],dexCaught:[]};
 const d=PCP.eventDaily(SNAP,'candy');
 eval(src+';function render(){document.querySelector("main").innerHTML=calendar166(d,{day:d.day,type:"rock"},"rock")}render()');
 },{src:src.slice(src.indexOf('const week166='),src.indexOf('function candyCard()')),D,t:require('./data/candy-best.json')});
 assert.equal(await p.locator('[data-day166]').count(),7);
 assert.equal(await p.locator('.cfpick166').count(),3);
 assert(!await p.locator('.cfpick166').filter({hasText:'盖欧卡'}).count());
 await p.locator('[data-day166]').nth(1).click();
 await p.waitForTimeout(180);
 assert.match(await p.locator('main').textContent(),/假设为岩石系/);
 await p.locator('[data-floors166] summary').click();
 await p.waitForFunction(()=>document.querySelector('[data-out166]').textContent.includes('129'));
 await p.locator('[data-gain166]').click();
 await p.waitForFunction(()=>document.querySelector('[data-lines166]').textContent.includes('基准'),null,{timeout:5000});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320));
 if(process.env.WEEK_SHOT)await p.screenshot({path:process.env.WEEK_SHOT,fullPage:true});
 console.log('PASS seven days, unpublished day, top 3 excluding dispatched, floors, paired upgrade simulation, 320px');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
