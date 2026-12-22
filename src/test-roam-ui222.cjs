const {firefox,chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const server=require('node:http').createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json|html|png)$/.test(path)||!fs.existsSync('chrome'+path)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'js':'application/javascript','html':'text/html;charset=utf-8','json':'application/json','css':'text/css','png':'image/png'})[path.split('.').pop()]);
 res.end(fs.readFileSync('chrome'+path));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;

const b=process.env.ROAM_BROWSER==="chromium"?await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]}):await firefox.launch();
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
await shell.evaluate(()=>{window.messages=[];window.addEventListener('message',e=>{if(e.data?.pcp==='set-team')messages.push(e.data)})});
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

await p.evaluate(()=>{
 mySnap.roam={at:{380:{ch:31,until:Date.now()+800000}},caught:[]};
 PCP_APP.setSnap({...mySnap,roam:{...mySnap.roam}},'游走样例');
});
await p.locator('[data-find218]').click();
await p.locator('dialog input').fill('拉帝亚斯');
await p.locator('dialog [data-tasks] button').first().click();
await p.locator('#pcp-boss-setteam').waitFor({timeout:10000});
assert.match(await p.locator('#pcp-boss-setteam').textContent(),/冒险主队/);
assert.equal(await p.locator('#pcp-roam-follow222').count(),1);
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
// A phone iframe can expose clipboard but reject writes. Verify text fallback
// and that a copy during a pending team change does not release the request.
await p.evaluate(()=>{document.execCommand=()=>false;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('denied'))}})});
await p.locator('#pcp-boss-copy').click();
await p.locator('#pcp-boss-copyout223 textarea').waitFor();
assert.match(await p.locator('#pcp-boss-copyout223 textarea').inputValue(),/拉帝亚斯/);
assert.equal((await p.locator('#pcp-boss-copyout223 textarea').inputValue()).split('\n').length,7);
await p.locator('#pcp-boss-setteam').click();
await shell.waitForFunction(()=>messages.length===1);
let packet=await shell.evaluate(()=>messages[0]);
assert.equal(packet.ctx.teamKey,'roam:380');
assert.equal(packet.ctx.teamTarget,'roam');
assert.equal(packet.ctx.follow222,false);
assert.equal(new Set(packet.uids).size,6);
await p.locator('#pcp-boss-copy').click();
await p.locator('#pcp-boss-setteam').click();
await shell.waitForTimeout(250);
assert.equal(await shell.evaluate(()=>messages.length),1,'copy must not unlock pending set-team');
await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.resolve()}})});
await p.locator('#pcp-boss-copy').click();
await p.locator('#pcp-boss-copyout223').getByText('已复制队伍名单',{exact:false}).waitFor();
assert.equal(await p.locator('#pcp-boss-copyout223 textarea').count(),0);
await shell.evaluate(()=>document.querySelector('iframe').contentWindow.postMessage({pcp:'set-team-st',ok:true,done:true,msg:'已核对',ctx:messages[0].ctx},'*'));
await p.locator('#pcp-roam-berry222').uncheck();
await p.locator('#pcp-roam-follow222').click();
await shell.waitForFunction(()=>messages.length===2);
packet=await shell.evaluate(()=>messages[1]);
assert.equal(packet.ctx.follow222,true);
assert.equal(packet.ctx.berry222,false);
await shell.evaluate(()=>document.querySelector('iframe').contentWindow.postMessage({pcp:'set-team-st',ok:true,done:true,msg:'已核对',ctx:messages[1].ctx},'*'));
await click('story',true);await check('story');
await p.evaluate(()=>document.addEventListener('pointerdown',()=>{window.dispatchEvent(new Event('pcp-story-preview'))},{once:true}));
await p.locator('[data-roam219="380"]').click();
assert.equal(await p.locator('[data-roam219="380"]').getAttribute('aria-pressed'),'true');
await p.locator('#pcp-story-copy').click();
await p.locator('#pcp-story-copyout223').getByText('已复制队伍名单',{exact:false}).waitFor();
await p.locator('#pcp-story-setteam').click();
await shell.waitForFunction(()=>messages.length===3);
packet=await shell.evaluate(()=>messages[2]);
assert.equal(packet.ctx.tid,'roam380');assert.equal(packet.ctx.follow222,false);
await shell.evaluate(()=>document.querySelector('iframe').contentWindow.postMessage({pcp:'set-team-st',ok:true,done:true,msg:'已核对',ctx:messages[2].ctx},'*'));
await p.locator('#pcp-story-roam-follow223').click();
await shell.waitForFunction(()=>messages.length===4);
packet=await shell.evaluate(()=>messages[3]);assert.equal(packet.ctx.follow222,true);assert.equal(packet.ctx.berry222,false);
assert.deepEqual(errs,[]);console.log('PASS 320px Firefox Latias adventure party and opt-in roaming follow packets');
}finally{server.close();await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
