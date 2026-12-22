const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
const results=[];
for(const dir of [process.argv[2]||'chrome']){
const p=await b.newPage({viewport:{width:320,height:750},timezoneId:'Asia/Shanghai'});
p.setDefaultTimeout(10000);
const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('err',e.message.slice(0,160))});
p.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('Failed to load resource'))console.log('!',m.text().slice(0,150))});
await p.route('**/*',r=>{const a=new URL(r.request().url());
 if(process.env.WILD_SHOT&&a.origin==='https://pokecatch-online.app'&&a.pathname.startsWith('/assets/pokemon/'))return r.continue();
 if(a.pathname==='/app.js'){
   const code=fs.readFileSync(dir+'/app.js','utf8').replace('window.PCP_APP={setSnap,render,','window.PCP_APP={home,farm,setSnap,render,');
   return r.fulfill({contentType:'text/javascript',body:code});
 }
 return a.origin==='http://localhost'&&/^[a-zA-Z0-9_./-]+$/.test(a.pathname)&&fs.existsSync(dir+a.pathname)&&a.pathname!=='/'?r.fulfill({path:dir+a.pathname}):r.abort()});
await p.addInitScript(()=>{
Date.now=()=>Date.parse('2026-12-16T04:00:00Z');
const memory={};
window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:window.testVersion}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
});
await p.addInitScript(v=>{window.testVersion=v},JSON.parse(fs.readFileSync(dir+'/manifest.json')).version);
await p.goto('http://localhost/planner.html');
await p.evaluate(()=>{
 const mons=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25,70061,143,65,448,658].map((id,j)=>({id,uid:j+1,level:47+j,rank:0}));
 const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
 Object.assign(s,{under:{extra:3,sent:6,slots:[],day:PCP.ugDate(),next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':5}});
 PCP_APP.setSnap(s,'样例');
});
await p.waitForSelector('#tabs .hitech319, .route106');

await p.locator('[data-t="wild"]').first().evaluate(n=>n.click());
const rows=p.locator('#wild-results .wild-row');
const hour=i=>p.locator('.hours312 [data-hour312="'+i+'"]');
const diff=k=>p.locator('[data-diff312="'+k+'"]');
await hour(1).click();
await diff('add').click();
console.log('added',await rows.count(),await rows.first().innerText());
assert(await rows.count()>0);
assert.equal(await rows.locator('img').count()>=await rows.count(),true);
assert.equal(await rows.locator('[data-wq-add],[data-wq-del]').count(),0);
await p.locator('#wild-results').evaluate(n=>n.scrollIntoView());
if(process.env.WILD_SHOT)await p.waitForFunction(()=>document.querySelector('#wild-results .wild-row img')?.naturalWidth>0);
if(process.env.WILD_SHOT)await p.screenshot({path:process.env.WILD_SHOT});
await diff('lost').click();
assert(await rows.count()>0);
await hour(2).click();
assert.equal(await hour(2).getAttribute('aria-pressed'),'true');
await p.locator('#wild-search').fill('皮卡丘');
await p.locator('#wild-search').fill('');
assert.equal(await rows.locator('[data-wq-add]').count(),0);
await hour(0).click();
assert(await rows.locator('[data-wq-add]').count()>0);
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320));
assert.deepEqual(errs,[]);
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
