const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
const dir='chrome';

const p=await b.newPage({viewport:{width:320,height:750},timezoneId:'Asia/Shanghai'});
p.setDefaultTimeout(10000);
const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('err',e.message.slice(0,160))});
p.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('Failed to load resource'))console.log('!',m.text().slice(0,150))});
await p.route('**/*',r=>{const a=new URL(r.request().url());
 if(a.pathname==='/app.js'){
   const code=fs.readFileSync(dir+'/app.js','utf8').replace('window.PCP_APP={setSnap,render,','window.PCP_APP={visit185:key=>{TAB=key;render()},setSnap,render,');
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

 for(const key of 'home best league story bosses raids bloc candy tower ug lv giant mega wild farm breed dex box rem gain home'.split(' ')){
   await p.evaluate(key=>PCP_APP.visit185(key),key);
   await p.waitForFunction(()=>{const el=document.querySelector('#main');return el&&!el.querySelector('.busy')&&el.textContent.trim().length>8},null,{timeout:6000});
   await p.waitForTimeout(170);
   const text=await p.locator('#main').innerText();
   console.log(key,text.length,text.match(/.{0,8}(正在读取|等待读取|出错了|undefined|NaN).{0,40}/g)||'ok');
   assert.doesNotMatch(text,/这一页算的时候出错了|正在读取喂糖数据|等待读取口味资料/);
 }
 assert.deepEqual(errs,[]);await p.close();
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
