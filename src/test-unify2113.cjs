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
window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'2.1.13'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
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


const click=async (k,sub=false)=>p.locator('#tabs .'+(sub?'subtabs':'main-tabs')+' [data-t="'+k+'"]').click({timeout:4000});
const check=async k=>{
 await p.locator('#main[data-page="'+k+'"]').waitFor({timeout:4500});
 assert.equal(await p.locator('#tabs .subtabs .on').getAttribute('data-t'),k);
};
const keys=await p.locator('.home105 .route106 [data-t],.tiles105 [data-t]').evaluateAll(a=>a.map(b=>b.dataset.t));
for(const k of ['ug','breed','mega','wild'])assert.equal(keys.filter(t=>t===k).length,1,k);
await click('home');await click('ug',true);await check('ug');
await p.waitForSelector('[data-plan2113]');
assert(await p.locator('#main [data-stop-calc]').count()<=1);
await click('home');await click('candy',true);await check('candy');
const panel=p.locator('[data-pcp=training140]');
await panel.locator('summary').first().click();
await panel.getByText('对战塔',{exact:true}).click();
await panel.getByText(/当前看对战塔/).waitFor();await check('candy');
assert.deepEqual(errs,[]);
const g=await b.newPage({viewport:{width:320,height:730}});
g.setDefaultTimeout(4000);
const code=fs.readFileSync('chrome/game.js','utf8');
await g.evaluate(code=>{
 window.mock={};window.paused=window.pureAFK=false;window.dead=()=>false;
 window.rewardNative174=()=>{};window.watchScreen=(id,f)=>mock[id]=f;
 window.opened=[];window.__pcpOpen=()=>opened.push(window.__pcpOpenJump);
 const script=document.createElement('script');script.textContent=code;document.body.append(script);
},code.slice(code.indexOf('(function nativeRoutes169()'),code.indexOf('function nativeHint(')));
for(const [name,html,label] of [
 ['team','<details data-pcp="team-eta-fold"><summary>练级</summary></details>','练级详情'],
 ['trade','<div data-pcp="market72"><details><summary>统计</summary></details></div>','交换统计'],
 ['pension','<button data-pcp-pen-toggle aria-expanded="false" onclick="this.setAttribute(\'aria-expanded\',true)">详情</button>','寄养倒计时'],
 ['underground','<div data-pcp-ug-route>派遣</div>','今日计划'],
 ['map','',''],['raid','',''],['adventure','',''],['shop','',''],['casino','','']
]){
 await g.evaluate(([n,html])=>{
 const id='screen-'+n;document.body.innerHTML='<div class="active" id="'+id+'">'+html+'</div>';
 for(let i=0;i<5;i++)mock[id]();
 },[name,html]);
 const nav=g.locator('nav[data-pcp=routes169]');
 assert.equal(await nav.count(),1);assert(await nav.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 if(label){
 const count=await g.evaluate(()=>opened.length);
 await nav.getByText(label,{exact:true}).click();
 assert.equal(await g.evaluate(()=>opened.length),count);
 if(name!=='underground')assert(await g.locator('details[open],[aria-expanded=true]').count());
 }
 const link=nav.locator('button:not([data-local2113])').first();
 await link.click();assert.equal(await g.evaluate(()=>opened.at(-1)),await link.getAttribute('data-route2113'));
 await g.evaluate(n=>{document.querySelector('.active').classList.remove('active');mock['screen-'+n]()},name);
 assert.equal(await nav.count(),0);
}
console.log('PASS home, ug, training and nine native route bars');
}finally{server.close();await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
