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
 window.replay=()=>PCP_APP.setSnap({...s,readAt:Date.now()},'模拟');PCP_APP.setSnap(s,'样例');
});
await p.waitForSelector('#tabs .hitech319, .route106');
const go=async tab=>{
 const main={gain:'rem',farm:'rem',story:'home',bosses:'home',league:'home',lv:'box',breed:'box',mega:'dex',wild:'dex',trade:'dex',casino:'rem',ug:'home',tower:'home',candy:'home',bloc:'box',raids:'home'}[tab];
 if(main&&!await p.locator('#tabs .subtabs [data-t="'+tab+'"]').count())await p.locator('#tabs .main-tabs [data-t="'+main+'"]').click();
 await p.locator('#tabs [data-t="'+tab+'"]').first().evaluate(b=>b.click());
 await p.waitForFunction(k=>!!document.querySelector('#tabs .on[data-t="'+k+'"]')&&!!document.querySelector(k==='home'?'.home105 .route106':'#main[data-page="'+k+'"]'),tab);
};
const choose=async(selector,wanted)=>{
 const v=await p.locator(selector).first().evaluate((el,wanted)=>{
    const key=wanted??Array.from(el.options).find(o=>!o.disabled&&o.value!==el.value)?.value;
    if(key===undefined)throw Error('No alternative for '+el.id);
    el.value=key;el.dispatchEvent(new Event('input',{bubbles:true}));
    replay();PCP_APP.render();return key;
 },wanted);
 await p.waitForTimeout(300);
 assert.equal(await p.locator(selector).first().inputValue(),v,selector);
 console.log('PASS input, new save and repaint',selector,v);
};
await go('ug');
await choose('#ug-resource','mega');
assert.equal(await p.locator('[data-ug-goal=mega]').getAttribute('aria-pressed'),'true');
await p.locator('[data-ug-goal=legend]').evaluate(b=>b.click());
await p.waitForFunction(()=>document.querySelector('#ug-resource')?.value==='legend');
await choose('#ug-resource','rare');
await go('mega');await go('dex');
await choose('#dexf','shiny');await choose('#dex-region');
await go('box');await choose('#boxf');await choose('#boxsort');
await go('ug');assert.equal(await p.locator('#ug-resource').inputValue(),'rare');
assert.deepEqual(errs,[]);
}finally{server.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
