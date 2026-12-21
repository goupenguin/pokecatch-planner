'use strict';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const dir=process.argv[2]||'chrome';
 const p=await browser.newPage({viewport:{width:320,height:820}});
 await p.route('**/*',r=>r.fulfill({status:404,body:'{}'}));
 await p.setContent('<main id="main"></main>');
 await p.addStyleTag({path:dir+'/style.css'});
 for(let name of ['core','cf','calc'])await p.addScriptTag({path:dir+'/'+name+'.js'});
 const src=fs.readFileSync(dir+'/app.js','utf8');
 const D=Object.fromEntries(['species','evo','bloc','moves','live'].map(k=>[k,require('./data/'+k+'.json')]));
 await p.evaluate(({src,D,t})=>{
 const sprImg=(id,sh)=>'<img class="spr" alt="" data-id="'+id+'">',C=PCC,CF_TZH=PCF.ZH,TAB='candy',factoryData=t,CFST={},esc=String,nm=id=>D.species.sp[id].n;
 C.setData(D);
 let SNAP={seed:{id:4,since:18},team:[1,2,3,4,5,6],mons:[445,149,6,9,25,248,250,382,483,486,717,484,383].map((i,j)=>({u:j+1,i,r:4,l:90,w:'box',s:true})),story:{unlocked:101,badges:['Maître Hoenn','Maître Kalos']},under:{slots:[{mons:[8]}]},dexShiny:[],dexCaught:[]};
 const d=PCP.eventDaily(SNAP,'candy');
 const run=PCF.run;window.calls=0;PCF.run=(...args)=>{calls++;return run(...args)};
 eval(src+';function render(){document.querySelector("main").innerHTML=calendar166(d,{day:d.day,type:"rock"},"rock")}window.five312=()=>{SNAP={...SNAP,under:{slots:[]},mons:[...factoryData[721].rock.obtainable.ids.slice(1),1,2,3,4,5,6,248,383,150,9].map((i,j)=>({u:j+1,i,r:5,l:100,w:"box",s:true}))};render()};window.change=()=>{SNAP={...SNAP,mons:SNAP.mons.map((m,i)=>i?m:{...m,l:91})};render()};render()');
 },{src:src.slice(src.indexOf('const week166='),src.indexOf('function candyCard()')),D,t:require('./data/candy-best.json')});
 const count=()=>p.evaluate(()=>calls);
 const lines=p.locator('[data-lines166]');
 async function compare(){
   await p.locator('[data-gain166]').click();
   await p.waitForFunction(()=>document.querySelector('[data-lines166]').textContent.includes('基准'));
 }
 const cdp=await p.context().newCDPSession(p);
 await cdp.send('Performance.enable',{timeDomain:'threadTicks'});
 const sample=async()=>1000*(await cdp.send('Performance.getMetrics')).metrics.find(x=>x.name==='TaskDuration').value;
 const initial=await sample();
 await compare();
 const cold=(await sample())-initial;
 const first=await count(),txt=await lines.textContent();
 assert(first>0);
 for(const width of [320,390,850]){
   await p.setViewportSize({width,height:800});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 const before=await sample();
 for(const i of [1,0]){
   await p.locator('[data-day166]').nth(i).click();
   await p.waitForTimeout(200);
 }
 if(!(await lines.textContent()).includes('基准'))await compare();
 assert.equal(await lines.textContent(),txt);
 const back=(await sample())-before;
 const second=await count();
 await p.locator('[data-week172]').click();
 await p.waitForFunction(()=>document.querySelector('[data-weekout172]').textContent.includes('计入'));
 const weekly=(await sample())-before-back;
 const third=await count();
 console.log(JSON.stringify({dir,first,repeat:second-first,week:third-second,cold,back,weekly}));
 if(dir==='chrome'){
   assert.equal(second,first);assert.equal(third,first);
   await p.evaluate(()=>change());
   assert.equal(await lines.textContent(),'');
   assert.equal(await p.locator('[data-weekout172]').textContent(),'');
   await p.evaluate(()=>five312());
   await compare();
   assert.equal(await p.locator('.versus312 > .side312 .faces312 img').count(),12);
   assert.match(await lines.innerText(),/保留已有 5 只/);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
