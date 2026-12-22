const {firefox:chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const server=require('node:http').createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json|html|png)$/.test(path)||!fs.existsSync('chrome'+path)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'js':'application/javascript','html':'text/html;charset=utf-8','json':'application/json','css':'text/css','png':'image/png'})[path.split('.').pop()]);
 res.end(fs.readFileSync('chrome'+path));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
const p=await b.newPage({viewport:{width:320,height:750}});
p.setDefaultTimeout(10000);
const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('err',e.message.slice(0,160))});
p.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('Failed to load resource'))console.log('!',m.text().slice(0,150))});
await p.route('**/*',r=>{const a=new URL(r.request().url());return a.origin===origin&&/^[a-zA-Z0-9_./-]+$/.test(a.pathname)&&fs.existsSync('chrome'+a.pathname)&&a.pathname!=='/'?r.fulfill({path:'chrome'+a.pathname}):r.abort()});
await p.addInitScript(()=>{
const memory={};
window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.3.0'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
});
await p.goto(origin+'/planner.html');
await p.evaluate(()=>{
 const mons=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25,70061,143,65,448,658].map((id,j)=>({id,uid:j+1,level:47+j,rank:0}));
 const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
 Object.assign(s,{under:{extra:3,sent:6,slots:[],day:PCP.ugDate(),next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':5}});
 PCP_APP.setSnap(s,'样例');
});
await p.waitForSelector('#tabs .hitech319, .route106');
const go=async tab=>{
 const main={gain:'rem',farm:'rem',story:'home',bosses:'home',league:'home',lv:'box',breed:'box',mega:'dex',wild:'dex',trade:'dex',casino:'rem',ug:'home',tower:'home',candy:'home',bloc:'box',raids:'home'}[tab];
 if(main&&!await p.locator('#tabs .subtabs [data-t="'+tab+'"]').count())await p.locator('#tabs .main-tabs [data-t="'+main+'"]').click();
 await p.locator('#tabs [data-t="'+tab+'"]').first().evaluate(b=>b.click());
 await p.waitForFunction(k=>!!document.querySelector('#tabs .on[data-t="'+k+'"]')&&!!document.querySelector(k==='home'?'.home105 .route106':'#main[data-page="'+k+'"]'),tab);
};
const groups=['home','box','dex','rem'];
let visited=0;
for(const group of groups){
 if(group!=='home')await go(group);
 const tabs=await p.locator('#tabs .subtabs [data-t]').evaluateAll(a=>a.map(b=>b.dataset.t));
 for(const tab of tabs.length?tabs:[group]){
 if(tab!==group)await go(tab);
 if(tab==='dex'){
   await p.locator('[data-fold=collection-advanced]>summary').click();
   await p.locator('[data-fold="special-index"] summary').first().evaluate(b=>b.click());
   await p.locator('#special-find').fill('47901');
   await p.waitForFunction(()=>document.querySelector('#special-results')?.textContent.includes('首次事件规则'));
 }
 if(tab==='lv'){
   await p.locator('[data-training="plan"]').click();
   await p.waitForSelector('.tlv');
   assert.match(await p.locator('.tlv').innerText(),/同时练/);
 }
 if(tab!=='home'){
   await p.locator('[data-today2112]').click();await p.waitForSelector('[data-today-list] .route106');
   await p.locator('[data-dismiss2112]').click();
 }
 const w=await p.evaluate(()=>[document.body.scrollWidth,document.documentElement.scrollWidth]);
 console.log(tab,w);
 assert(Math.max(...w)<=320,tab);visited++;
 }
}
assert.equal(visited,20);
await go('lv');await go('farm');
await p.locator('#main [data-t="giant"]').click();
await p.waitForSelector('[data-giant-mode]');
assert.equal(await p.locator('#tabs .subtabs .on[data-t=farm]').count(),1);
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320));
await p.locator('#main [data-t="farm"]').first().click();
await p.waitForSelector('#farm150');visited++;
assert.equal(visited,21);
assert.deepEqual(errs,[]);
}finally{server.close();await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
