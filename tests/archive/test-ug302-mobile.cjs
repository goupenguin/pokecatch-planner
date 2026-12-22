const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path');
(async()=>{const b=await chromium.launch({executablePath:''+(process.env.CHROMIUM_PATH||'/tmp/chromium')+'',args:['--no-sandbox']});
try{
const p=await b.newPage({viewport:{width:360,height:760}});p.setDefaultTimeout(4000);
p.on('pageerror',x=>console.log('ERROR',x.message,x.stack.slice(0,240)));
const fs=require('fs'),dir='chrome';
await p.route('**/*',r=>{const a=new URL(r.request().url());
 if(a.pathname==='/app.js'){
   const code=fs.readFileSync(dir+'/app.js','utf8').replace('window.PCP_APP={setSnap,render,','window.PCP_APP={ugTest:s=>{SNAP=s;SH=C.shinyCtx(s);document.querySelector("#main").innerHTML=ugList301()},setSnap,render,');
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
await p.waitForFunction(()=>window.PCP_APP?.data()?.ugUlt);
await p.evaluate(()=>{PCP_APP.ugTest({mons:[73761,376,483,483,130,383,244].map((i,j)=>({i,u:'u'+j,l:80+j,r:4,w:'box',s:j!==3&&j!==4})),seed:{id:1,since:1},under:{day:PCP.ugDate(),extra:3,used:{u5:true},regionBlocked:[],slots:[]},dexShiny:[]})});
await p.click('[data-fold=ug-pool301]>summary');
const button=p.locator('[data-ug-member=u3]').first();await button.evaluate(x=>{for(let a=x;a;a=a.parentElement)if(a.tagName==='DETAILS')a.open=true});await button.click();
console.log(await p.locator('dialog[open]').innerText());assert((await p.locator('dialog[open]').innerText()).includes('83 级'));
await p.getByText('🌈 口味',{exact:true}).click();await p.click('dialog button');
await p.locator('[data-ug-member=u2]:visible').first().click();assert((await p.locator('dialog[open]').innerText()).includes('82 级'));
await p.click('dialog button');await p.locator('[data-ug-target="73821"]').evaluate(x=>x.click());assert((await p.locator('dialog[open]').innerText()).includes('原始盖欧卡'));console.log('PASS mobile');
}finally{await b.close()}})();
