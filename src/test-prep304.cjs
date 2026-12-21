const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
const results=[];
for(const dir of ['chrome']){
const p=await b.newPage({viewport:{width:320,height:750},timezoneId:'Asia/Shanghai'});
p.setDefaultTimeout(10000);
const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('err',e.message.slice(0,160))});
p.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('Failed to load resource'))console.log('!',m.text().slice(0,150))});
await p.route('**/*',r=>{const a=new URL(r.request().url());
 if(a.pathname==='/app.js'){
   const code=fs.readFileSync(dir+'/app.js','utf8').replace('window.PCP_APP={setSnap,render,','window.PCP_APP={home,farm,prep304,run304,setSnap,render,');
   return r.fulfill({contentType:'text/javascript',body:code});
 }
 return a.origin==='http://localhost'&&/^[a-zA-Z0-9_./-]+$/.test(a.pathname)&&fs.existsSync(dir+a.pathname)&&a.pathname!=='/'?r.fulfill({path:dir+a.pathname}):r.abort()});
await p.addInitScript(()=>{
Date.now=()=>Date.parse('2026-12-21T04:00:00Z');
const memory={};
window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:window.testVersion}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
});
await p.addInitScript(v=>{window.testVersion=v},JSON.parse(fs.readFileSync(dir+'/manifest.json')).version);
await p.goto('http://localhost/planner.html');
await p.evaluate(()=>{
 const mons=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25,70061,143,65,448,658].map((id,j)=>({id,uid:j+1,level:89+j%10,rank:3,shiny:j%2===0}));
 const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:100,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
 Object.assign(s,{under:{extra:3,sent:6,slots:[],day:PCP.ugDate(),next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':5}});
 s.story.badges=['Maître Kalos'];s.team=[1,2,3,4,5,6];s.program8={day:PCP.ugDate(),preview304:{day:'2026-12-22',id:73801}};window.sample304=s;
 PCP_APP.setSnap(s,'样例');
});

await p.waitForSelector('.quick302');

await p.evaluate(()=>{const el=document.createElement('div');el.id='probe304';el.innerHTML=PCP_APP.prep304();document.body.prepend(el)});
assert.equal(await p.locator('#foe304').inputValue(),'73801');
const output=await p.evaluate(async()=>{
 const key=PCC.tierKey(),before=JSON.stringify(sample304);
 await PCP_APP.run304(document.querySelector('[data-prep304]'));
 return {text:document.querySelector('#result304').textContent,count:document.querySelectorAll('#result304 summary').length,ok:key===PCC.tierKey()&&before===JSON.stringify(sample304)};
});
console.log(output.text.slice(0,350));assert.equal(output.count,6);assert(output.ok);assert.match(output.text,/高配/);assert.deepEqual(errs,[]);
}
}finally{await b.close()}
})();
