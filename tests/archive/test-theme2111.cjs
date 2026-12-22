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
window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'2.1.11'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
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
assert.equal(await p.locator('html').getAttribute('data-skin'),'native');
await click('rem');await click('farm',true);await click('rem',true);await check('rem');
await p.locator('details[data-fold=v7-style] summary').click();
for(const k of ['blue','neon','oled','eco','native']){
 await p.selectOption('[data-pref7=skin]',k);
 assert.equal(await p.locator('html').getAttribute('data-skin'),k);
 assert.equal(await p.evaluate(()=>localStorage.getItem('pcp7skin')),k);
}
for(const k of ['small','large','auto']){
 await p.evaluate(k=>document.querySelector('button[data-fit="'+k+'"]').click(),k);
 await click('home');await click('raids',true);await check('raids');
 const labels=await p.locator('#tabs button').evaluateAll(bs=>bs.filter(x=>x.scrollWidth>x.clientWidth+2||x.getBoundingClientRect().right>innerWidth+1).map(x=>x.innerText));
 assert.deepEqual(labels,[]);
}
console.log('PASS themes and three size modes');
await p.locator('[data-find218]').click();
await p.locator('dialog input').fill('活动 地下');
await p.locator('dialog [data-tasks] button').filter({hasText:'地下派遣'}).click();
await check('ug');
await p.locator('[data-find218]').click();
await p.locator('dialog input').fill('老虎机');
await p.locator('dialog [data-tasks] button').filter({hasText:'游戏城'}).click();
await check('casino');
console.log('PASS activity search');
await shell.evaluate(()=>document.querySelector('iframe').contentWindow.postMessage({pcp:'jump',to:'dex:trade'},'*'));
await check('trade');
await p.locator('#tabs [data-pilot-jump105]').click();await check('home');
assert.deepEqual(errs,[]);
}finally{server.close();await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
