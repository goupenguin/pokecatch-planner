const {firefox:chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const server=require('node:http').createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><style>body{margin:0}iframe{border:0}</style><iframe width="320" height="750" src="/planner.html"></iframe>')}
 if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json|html|png)$/.test(path)||!fs.existsSync('chrome'+path)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'js':'application/javascript','html':'text/html;charset=utf-8','json':'application/json','css':'text/css','png':'image/png'})[path.split('.').pop()]);
 res.end(fs.readFileSync('chrome'+path));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
const shell=await b.newPage({viewport:{width:320,height:750}});
shell.setDefaultTimeout(28000);
const errs=[];shell.on('pageerror',e=>{errs.push(e.message);console.log('err',e.message.slice(0,160))});
shell.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('Failed to load resource'))console.log('!',m.text().slice(0,150))});
await shell.route('**/*',r=>{const a=new URL(r.request().url());return a.origin===origin&&/^[a-zA-Z0-9_./-]+$/.test(a.pathname)&&fs.existsSync('chrome'+a.pathname)&&a.pathname!=='/'?r.fulfill({path:'chrome'+a.pathname}):r.abort()});
await shell.addInitScript(()=>{
window.PCP_TK='local';const memory={};
window.browser={runtime:{id:'local',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'1.3.0'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
});
await shell.route(origin+'/',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}iframe{border:0}</style><iframe width="320" height="750" src="/planner.html"></iframe>'}));
await shell.goto(origin+'/');

global.self=global;require('./core');require('./tower');
const time=Date.parse('2026-12-16T14:13Z');
const E=createTowerEngine(Math,class extends Date{static now(){return time}});
const {Game:g,Tower:t,Adventure:a}=E,s=g.freshState();
s.trainer={id:222,since:101};s.autoSwitch=false;s.lastTick=time;
s.mons=Array.from({length:64},(_,i)=>({id:i+1,uid:i+1,level:100,rank:5,shiny:true}));
g.sandbox(s,()=>{a.ensure();t.newRun();t.run().floor=195;
 for(const m of t.run().mons.slice(0,60))m.hp=0;
 a.startTower(true);a.tick();
});
const snap=PCP.slim(s),live=PCT.checkpoint184(s);
const p=shell.frames()[1];
await shell.evaluate(({snap,live})=>{window.requests=0;window.reply={live,snap};window.addEventListener('message',e=>{
 if(e.data?.pcp!=='tower-live184')return;
 requests++;e.source.postMessage({pcp:'tower-point184',tk:'test',id:e.data.id,...window.reply},'*')
})},{snap,live});
await p.evaluate(s=>{window.PCP_TK='test';PCP_APP.setSnap(s,'模拟')},snap);
await p.waitForSelector("#tabs .hitech319, .route106");
await shell.evaluate(()=>document.querySelector('iframe').contentWindow.postMessage({pcp:'jump',to:'tower'},'*'));
await p.locator('#main[data-page="tower"], [data-t=tower], #towercard').first().waitFor({timeout:8000});
await p.locator('[data-fold=tower-current]>summary').click();await p.locator('[data-compare184]').click();
await p.waitForFunction(()=>document.querySelector('#towercard')?.innerText.includes('假设换人'),null,{timeout:28000}).catch(async e=>{console.log(await p.locator('#towercard').innerText());throw e});
const txt=await p.locator('#towercard').innerText();
assert.match(txt,/已过 194 层/);assert.match(txt,/存档换人关/);assert.match(txt,/假设换人开/);
assert.equal(await shell.evaluate(()=>requests),1);
const paused=structuredClone(s);g.sandbox(paused,()=>a.leaveTower(true));paused.adv.event={raid:true};paused.adv.battle={turn:777,enemies:[{id:382,shiny:true}]};
await shell.evaluate(reply=>{window.reply=reply},{live:PCT.checkpoint184(paused),snap:PCP.slim(paused)});
await p.locator('[data-compare184]').click();
await p.waitForFunction(()=>document.querySelector('#towercard')?.innerText.includes('暂停中的塔记录'));
assert(!((await p.locator('#towercard').innerText()).includes('777')));
await shell.evaluate(()=>{window.reply={live:null,snap:null,error:'conflict'}});
await p.locator('[data-compare184]').click();
await p.waitForFunction(()=>document.querySelector('#towercard')?.innerText.includes('检测到存档冲突'));
assert.equal(await shell.evaluate(()=>requests),3);
assert.equal(errs.length,0);console.log('PASS 320px active, paused raid, separated error',txt);
}finally{server.close();await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
