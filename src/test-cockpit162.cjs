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
await shell.route('http://localhost/',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}iframe{border:0}</style><iframe width="320" height="750" src="/planner.html?legacy=1"></iframe>'}));
await shell.goto('http://localhost/');
await shell.evaluate(()=>{window.messages=[];window.addEventListener('message',e=>{if(e.data?.pcp==='pilot7')messages.push(e.data)})});
const p=shell.frames()[1];
await p.evaluate(()=>{
 window.PCP_TK='test';const mons=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25,70061,143,65,448,658].map((id,j)=>({id,uid:j+1,level:47+j,rank:0}));
 const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
 Object.assign(s,{under:{extra:3,sent:6,slots:[],day:PCP.ugDate(),next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':5}});
 PCP_APP.setSnap(s,'样例');
});
await p.waitForSelector('.route106');

await p.locator('[data-fold=schedule300]>summary').click();
await p.waitForSelector('#pc-agenda .schedule84');
const more=p.locator('#pc-agenda details[data-fold^=more84]').first();
if(await more.count()){
 assert.equal(await more.locator('.slot84').count(),0);
 await more.locator('summary').click();await more.locator('.slot84').first().waitFor();
}
await p.locator('[data-pref7=earnMode]').selectOption('kalos');
await p.waitForFunction(()=>document.querySelector('.farmPick162')?.innerText.includes('打败联盟后'));
await p.locator('[data-pref7=earnMode]').selectOption('split');
await p.waitForSelector('.farmPick162');
await p.locator('[data-fold=why162] summary').click();
assert.match(await p.locator('.farmSummary162').innerText(),/巨人洞窟/);
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320));
await p.locator('.earn162 [data-t=farm]').click();
await p.locator('#farm150 summary[data-sample]').click();
for(const [k,v] of Object.entries({spent:1000,big:10,rare:10,switchSec:8}))await p.locator('[data-earn='+k+']').fill(String(v));
await p.locator('[data-earn=level]').selectOption('80');
await p.locator('[data-earn=phase]').selectOption('22');
await p.locator('.farmLinks162 [data-t=home]').click();
await p.waitForSelector('[data-pilot7=train162]');
assert.match(await p.locator('.earn162').innerText(),/小时练满一只/);
assert.equal(await p.locator('[data-pref7=earnMode]').inputValue(),'split');
await p.locator('[data-pilot7=train162]').click();
await shell.waitForFunction(()=>messages.some(x=>x.action==='start'));
const msg=await shell.evaluate(()=>messages.find(x=>x.action==='start'));
assert.equal(msg.objective,'xp');assert.equal(msg.earn162.mode,'split');assert.equal(msg.earn162.rare,10);assert.equal(msg.earn162.switchSec,8);assert(!msg.earn162.phase);
assert.deepEqual(msg.lines,[100,100,96,89,83,80]);assert.equal(msg.flash,false);
assert.deepEqual(errs,[]);console.log('PASS 320px embedded cockpit, sample, carry, lines, scoped launch message');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
