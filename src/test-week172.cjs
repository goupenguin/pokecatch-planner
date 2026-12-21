'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:320,height:820}});
 let calls=0;
 await p.route('**/*',r=>{
   calls++;
   const day=r.request().url().split('/').pop().slice(0,10);
   return calls===1?r.fulfill({status:400,json:{statusCode:'404',error:'not_found'}}):calls===2?r.fulfill({json:{day,candy:{day,type:'water'}}}):r.fulfill({status:404,body:'{}'});
 });
 await p.setContent('<main id="main"></main>');
 await p.addStyleTag({path:'src/style.css'});
 for(let name of ['core','cf','calc'])await p.addScriptTag({path:'src/'+name+'.js'});
 const src=fs.readFileSync('src/app.js','utf8');
 const D=Object.fromEntries(['species','evo','bloc','moves','live'].map(k=>[k,require('./data/'+k+'.json')]));
 await p.evaluate(({src,D,t})=>{
 const C=PCC,CF_TZH=PCF.ZH,TAB='candy',factoryData=t,CFST={},esc=String,nm=id=>D.species.sp[id].n;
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
 assert.match(await p.locator('[data-day166]').nth(1).textContent(),/待公布/);
 await p.locator('[data-sync174]').click();
 await p.waitForFunction(()=>document.querySelector('[data-sync174]').disabled===false);
 assert.equal(await p.locator('[data-weekout172]').textContent(),'');
 await p.locator('[data-week172]').click();
 await p.waitForFunction(()=>document.querySelector('[data-weekout172]').textContent.includes('已公布 2/7'),null,{timeout:15000});
 const output=await p.locator('[data-weekout172]').textContent();
 assert.match(output,/计入 2 天/);assert.match(output,/合计折算经验/);
 assert.equal(calls,6);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320));
 console.log('PASS weekly 2 known 5 unknown, cached 404, 320px');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
