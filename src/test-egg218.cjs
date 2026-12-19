const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:320,height:740}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000);
 await p.setContent('<main><div id="screen-pension" class="active"><div class="pen-panel"><div class="pen-top">游戏</div><div id="wrap"></div></div></div></main>');
 for(const f of ['core','pichu'])await p.addScriptTag({path:'chrome/'+f+'.js'});
 await p.evaluate(key=>{
 const roll=PCP.mkRoll(key,456,123);
 let k=2;while(roll('egg',k,0)>=1/16)k++;
 window.s={seed:{since:456,id:123},eggLaid:k+1,eggs:[{uid:1,id:12,k:k-2},{uid:2,id:5,k:k-1},{uid:3,id:172,k,sp:2,laidAt:22}],mons:[],dexCaught:[17201]};
 window.rebuild=()=>wrap.innerHTML='<div id="pen-eggs">'+s.eggs.map(e=>'<button class="pen-egg" data-egg="'+e.uid+'"></button>').join('')+'</div>';
 rebuild();window.refresh=PCP.pichu.mount(()=>s,key,()=>false);
 },require('./data/wild.json').key);
 const check=()=>p.locator('[data-egg="3"][data-pcp-egg-shiny]').waitFor({state:'attached'});
 await check();
 for(let i=0;i<10;i++){await p.evaluate(()=>{rebuild()});await check()}
 await p.evaluate(()=>{delete s.eggs[2].k;refresh()});await check();
 await p.evaluate(()=>{s.eggs.shift();rebuild();refresh()});await check();
 await p.evaluate(()=>{s={...s,seed:{id:2,since:7}};refresh()});
 assert.equal(await p.locator('[data-egg="3"][data-pcp-egg-shiny]').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS third slot, nested grid x10, incomplete sequence, reorder and account change');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
