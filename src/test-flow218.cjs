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
  s.eggLaid=24;s.eggs=[{id:172,k:23,sp:2,bx:true}];window.mySnap=s;PCP_APP.setSnap(s,'样例');
});
await p.waitForSelector('#tabs .hitech319, .route106');
await p.locator('[data-find218]').click();
await p.locator('dialog input').fill('土地云');
await p.locator('dialog [data-tasks] button').first().click();
await p.locator('#bdetail').waitFor({timeout:5000});
assert.match(await p.locator('#bdetail').textContent(),/土地云/);
await p.locator('[data-find218]').click();
await p.locator('dialog [data-tasks] button').filter({hasText:'孵蛋闪光预测'}).click();
await p.locator('[data-fold=breed-predictions][open]').waitFor();
await p.evaluate(()=>window.scrollTo(0,document.scrollingElement.scrollHeight));
await p.evaluate(()=>{PCP_APP.setSnap({...mySnap,eggs:Array.from({length:4},(_,i)=>({id:172,k:i,sp:2,uid:i+1})),eggLaid:4},'更新')});
await p.waitForTimeout(550);
const gap=await p.evaluate(()=>document.scrollingElement.scrollHeight-innerHeight-scrollY);
assert(gap<5,'bottom gap '+gap);assert.deepEqual(errs,[]);console.log('PASS task search, boss, egg deep link, bottom retention',gap);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
