'use strict';
const {firefox}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
const server=require('node:http').createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(!/^\/(?:data\/)?[\w.-]+\.(js|css|json|html|png)$/.test(path)||!fs.existsSync('chrome'+path)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'js':'application/javascript','html':'text/html;charset=utf-8','json':'application/json','css':'text/css','png':'image/png'})[path.split('.').pop()]);
 res.end(fs.readFileSync('chrome'+path));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;

 const browser=await firefox.launch();
 try{
  const page=await browser.newPage({viewport:{width:360,height:780},timezoneId:'Asia/Shanghai'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const p=new URL(r.request().url()).pathname;
    if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><body><div id="screen-adventure" class="active"></div><div id="tabs"></div><div id="screen-map"></div></body>'});
    return /^\/(data\/)?[\w.-]+$/.test(p)&&fs.existsSync('chrome'+p)?r.fulfill({path:'chrome'+p}):r.abort();
  });
  await page.goto(origin+'/');
  await page.evaluate(manifest=>{
    const store={},listeners=[];
    window.browser={runtime:{id:'simulation',getURL:x=>location.origin+'/'+x,getManifest:()=>manifest,sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{onChanged:{addListener:f=>listeners.push(f)},local:{get:async()=>({...store}),remove:async()=>{},set:async obj=>{
       Object.assign(store,obj);for(const f of listeners)f(Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,{newValue:v}])),'local');
      }}}};
    const team=[308,4,7,12,15,25];
    const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
    window.state={trainer:{id:14,since:8},adv:{chapter:5,unlocked:9,nodes:[],node:0,
       zone:{id:645,foe:645,tries:1,chroma:2,elite:5},
       battle:{zone:645,enemies:[{uid:'one',id:73821,hp:45,maxHp:90}]}},
       mons:team.map(id=>({uid:id,id,level:88,rank:4})),team,road:team,eventTeams:{'zone:645':team,'under:0':[308,4,90]},stats:{battles:100,wins:90},wildN:20,
       under:{day,extra:3,sent:2,used:{},slots:[]},elite:{382:{cx:{won:true,tries:4}}}};
    window.save=()=>{localStorage.setItem('gachamon-save-v1',JSON.stringify(state));window.dispatchEvent(new Event('storage'))};
    save();
  },require('../chrome/manifest.json'));
  for(const f of require('../chrome/manifest.json').content_scripts[0].js)await page.addScriptTag({path:'chrome/'+f});
  await page.waitForFunction(()=>document.querySelector('[data-pcp=boss-live]'));

 await page.evaluate(()=>{state.candy={run:{mons:[{src:308},{src:4}]}};save()});
 await page.waitForFunction(()=>document.querySelector('section[role=alert]')?.textContent.includes('4/6'),null,{timeout:4000});
 await page.evaluate(()=>{state.candy=null;save()});
 await page.locator('section[role=alert]').waitFor({state:'detached',timeout:4000});
 await page.evaluate(()=>{
    const b=document.createElement('button');b.dataset.ugGo='0';b.style.cssText='position:fixed;top:60%;left:30%;z-index:2147483647';b.textContent='测试派遣';document.body.append(b);
    window.sent=0;b.onclick=()=>sent++;
 });
 await page.getByText('测试派遣').click({timeout:4000});
 await page.evaluate(()=>document.querySelector('[data-ug-go]').dataset.ugGo='1');
 await page.getByText('仍要出发').click({timeout:3500});
 assert.equal(await page.evaluate(()=>sent),0);
 assert.match(await page.locator('section[role=alert]').innerText(),/未出发/);
 assert.deepEqual(errors,[]);console.log('PASS unchanged road, availability changes and recovery');
 }finally{server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
