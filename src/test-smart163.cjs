const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
const shell=await b.newPage({viewport:{width:320,height:750}});
shell.setDefaultTimeout(10000);
const errs=[];shell.on('pageerror',e=>{errs.push(e.message);console.log('err',e.message.slice(0,160))});
shell.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('Failed to load resource'))console.log('!',m.text().slice(0,150))});
await shell.route('**/*',r=>{const a=new URL(r.request().url());return a.origin==='http://localhost'&&/^[a-zA-Z0-9_./-]+$/.test(a.pathname)&&fs.existsSync('chrome'+a.pathname)&&a.pathname!=='/'?r.fulfill({path:'chrome'+a.pathname}):r.abort()});
await shell.addInitScript(()=>{
window.PCP_TK='local';const memory={};
window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.3.0'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
});
await shell.route('http://localhost/',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}iframe{border:0}</style><iframe width="320" height="750" src="/planner.html"></iframe>'}));
await shell.goto('http://localhost/');
await shell.evaluate(()=>{window.messages=[];window.addEventListener('message',e=>{if(e.data?.pcp==='pilot7')messages.push(e.data)})});
const p=shell.frames()[1];
await p.evaluate(()=>{
 window.PCP_TK='test';const mons=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25,70061,143,65,448,658].map((id,j)=>({id,uid:j+1,level:47+j,rank:0}));
 for(const id of [64602,72571,74451,484,483,382,409])mons.push({id,uid:100+id,level:100,rank:5,shiny:true});
 const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
 Object.assign(s,{under:{extra:3,sent:6,slots:[],day:PCP.ugDate(),next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':5}});
 localStorage.setItem('pcp.farm150.'+PCP.ugOwner(s),JSON.stringify({spent:1000,big:10,rare:10}));
 window.smartFixture=s;PCP_APP.setSnap(s,'样例');
});
await p.waitForSelector('#tabs .hitech319, .route106');


assert.equal(await p.locator('[data-pref7=earnMode]').inputValue(),'smart');
assert.match(await p.locator('[data-home164]').innerText(),/巨人洞窟.*替补/);
await p.evaluate(()=>{const s=structuredClone(window.smartFixture);Object.assign(s.items,{'starf-berry':150,'belue-berry':100});PCP_APP.setSnap(s,'库存充足')});
await p.waitForFunction(()=>document.querySelector('[data-home164]')?.innerText.includes('打败联盟后'));
assert.match(await p.locator('[data-home164]').innerText(),/打败联盟后.*替补/);
await p.locator('[data-fold=todo164]>summary').click();
await p.locator('[data-fold=todo164] .todo-card').waitFor();
await p.locator('[data-fold=lineup95]>summary').click();
await p.locator('[data-fold=lineup95] div').first().waitFor();
await p.locator('[data-fold=carry163-0] summary').click();
assert.match(await p.locator('[data-fold=carry163-0]').innerText(),/首选/);
assert.match(await p.locator('.earn162').innerText(),/每小时计划/);
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320));
await p.locator('[data-fold=guide96]>summary').click();
await p.locator('[data-fold=guide96-0]').waitFor();
await p.locator('[data-fold=v7-pilot]>summary').click();
await p.locator('[data-pref7=objective]').selectOption('auto');
await p.waitForSelector('[data-pref7=task0]');
await p.locator('[data-pref7=task0]').selectOption('xp');
await p.waitForFunction(()=>document.querySelector('[data-pref7=task0]')?.value==='xp');
await p.locator('[data-pilot7=train162]').click();
await shell.waitForFunction(()=>messages.some(x=>x.action==='start'));
const msg=await shell.evaluate(()=>messages.find(x=>x.action==='start'));
assert.equal(msg.earn162.mode,'smart');assert.equal(msg.earn162.rare,10);assert.equal(msg.objective,'xp');assert.equal(msg.hours,8);
assert.equal(msg.rotate,true);
for(const action of ['auto','night','train162']){
 await p.evaluate(()=>window.dispatchEvent(new MessageEvent('message',{data:{pcp:'pilot-state',tk:window.PCP_TK,owner:PCP.ugOwner({seed:{since:111,id:27}}),reply:'start'},source:parent})));
 await p.locator('[data-pref7=earnMode]').selectOption(action==='train162'?'rare':'kalos');
 if(action==='train162'){
   await p.locator('[data-rare164]').waitFor();
   assert.match(await p.locator('[data-rare164]').innerText(),/闪焰队.*|颗\/时/);
   assert.match(await p.locator('[data-pilot7=train162]').innerText(),/神奇糖果挂机.*8 小时/);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320));
 }
 if(action==='night'){
   const toggle=p.locator('[data-pref7=nightSlots301]');
   assert(await toggle.isChecked());await toggle.uncheck();assert(!await toggle.isChecked());
   assert(await p.locator('[data-pref7=slotIdle164]').isChecked());
   await toggle.check();
   assert.match(await p.locator('[data-pilot7=night]').innerText(),/巨人洞窟.*狙击.*Mega/);
 }
 if(action==='auto'){
   const toggle=p.locator('[data-pref7=slotIdle164]');
   assert.equal(await toggle.isChecked(),false);
   await toggle.check();assert(await toggle.isChecked());
 }
 await shell.evaluate(()=>{messages.length=0});
 await p.locator('[data-pilot7='+action+']').click();
 await shell.waitForFunction(()=>messages.some(x=>x.action==='start'));
 const auto=await shell.evaluate(()=>messages.find(x=>x.action==='start'));
 assert.equal(auto.earn162.mode,action==='train162'?'rare':'smart');assert.equal(auto.objective,action==='auto'?'auto':action==='night'?'sleep':'xp');
 assert.equal(auto.earn162.rare,10);assert.equal(auto.rotate,true);
 assert.equal(auto.slotIdle164,action==='auto'||action==='night');assert.equal(auto.night301,action==='night');
}
assert.deepEqual(errs,[]);
console.log('PASS smart button, saved receipt, accessible ranked plan, deferred settings, 320px');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
