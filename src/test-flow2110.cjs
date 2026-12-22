const {firefox}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const server=require('node:http').createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json|html|png)$/.test(path)||!fs.existsSync('chrome'+path)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'js':'application/javascript','html':'text/html;charset=utf-8','json':'application/json','css':'text/css','png':'image/png'})[path.split('.').pop()]);
 res.end(fs.readFileSync('chrome'+path));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;

const b=await firefox.launch();
try{
const shell=await b.newPage({viewport:{width:320,height:750}});
shell.setDefaultTimeout(10000);
const errs=[];shell.on('pageerror',e=>{errs.push(e.message);console.log('err',e.message.slice(0,160))});
shell.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('Failed to load resource'))console.log('!',m.text().slice(0,150))});
await shell.route('**/*',r=>{const a=new URL(r.request().url());return a.origin===origin&&/^[a-zA-Z0-9_./-]+$/.test(a.pathname)&&fs.existsSync('chrome'+a.pathname)&&a.pathname!=='/'?r.fulfill({path:'chrome'+a.pathname}):r.abort()});
await shell.addInitScript(()=>{
window.PCP_TK='local';const memory={};
window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.3.0'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
});
await shell.route(origin+'/',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}iframe{border:0}</style><iframe width="320" height="750" src="/planner.html"></iframe>'}));
await shell.goto(origin+'/');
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

const replaced=await p.evaluate(async()=>{
 let count=0;const nav=document.querySelector('#tabs'),obs=new MutationObserver(rows=>count+=rows.length);
 obs.observe(nav,{childList:true});
 for(let i=0;i<10;i++){PCP_APP.setSnap({...mySnap,wildN:200+i},'更新');await new Promise(r=>setTimeout(r,30))}
 obs.disconnect();return count;
});
console.log('nav replacements',replaced);
assert.equal(replaced,0);
async function search(q,title){
 await p.locator('[data-find218]').click();await p.locator('dialog input').fill(q);
 const row=p.locator('dialog [data-tasks] button').filter({hasText:title});
 await row.first().click({timeout:2000});
}
await search('方块 配队','宝可方块配队');
await p.locator('#main[data-page=bloc]').waitFor();
await search('自动重置','自动重置');
await p.locator('#hunt-special').waitFor();
await search('盒子','盒子');
await p.locator('#q').fill('25');
await p.evaluate(()=>{document.querySelector('#q').setSelectionRange(1,1);PCP_APP.setSnap({...mySnap,mons:mySnap.mons.slice(1)},'更新')});
await p.waitForTimeout(450);
assert.deepEqual(await p.evaluate(()=>[document.activeElement.id,document.activeElement.value,document.activeElement.selectionStart]),['q','25',1]);
assert.deepEqual(errs,[]);console.log('PASS flow');
}finally{server.close();await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
