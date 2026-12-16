const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
const results=[];
for(const dir of [process.argv[3]||'original161',process.argv[2]||'chrome']){
const p=await b.newPage({viewport:{width:320,height:750},timezoneId:'Asia/Shanghai'});
p.setDefaultTimeout(10000);
const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('err',e.message.slice(0,160))});
p.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('Failed to load resource'))console.log('!',m.text().slice(0,150))});
await p.route('**/*',r=>{const a=new URL(r.request().url());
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
await p.waitForSelector('.route106');

const result=await p.evaluate(()=>{
 const out={};
 for(const name of ['home','farm']){
  const main=document.createElement('main'),samples=[];
  for(let i=0;i<13;i++){
   const t=performance.now();
   for(let r=0;r<5;r++)main.innerHTML=PCP_APP[name]();
   if(i>=2)samples.push(performance.now()-t);
  }
  out[name]={ms:samples.sort((a,b)=>a-b)[5],nodes:main.querySelectorAll('*').length};
 }
 return out;
});
assert.deepEqual(errs,[]);results.push(result);console.log(dir,result);await p.close();
}
const ratios=['home','farm'].map(k=>results[1][k].ms/results[0][k].ms);
console.log('ratios',ratios);
if(process.argv.includes('--gate'))assert(ratios.every(x=>x<=.8),'page construction above 80%');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
