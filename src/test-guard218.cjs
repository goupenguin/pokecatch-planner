'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:360,height:780},timezoneId:'Asia/Shanghai'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const p=new URL(r.request().url()).pathname;
    if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><body><div id="screen-adventure" class="active"></div><div id="tabs"></div><div id="screen-map"></div></body>'});
    return /^\/(data\/)?[\w.-]+$/.test(p)&&fs.existsSync('chrome'+p)?r.fulfill({path:'chrome'+p}):r.abort();
  });
  await page.goto('http://localhost/');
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
  const check=await page.evaluate(()=>{
    const b=document.createElement('button');b.dataset.ugGo='0';document.body.append(b);
    let sent=0;b.onclick=()=>sent++;b.click();return [sent,document.querySelector('section[role=alert]')?.textContent];
  });
  assert.equal(check[0],0);assert.match(check[1],/带走.*2/);
  await page.evaluate(()=>{state.under.slots=[{start:Date.now(),end:Date.now()+20000,mons:state.mons.splice(0,2)}];state.road=state.road.slice(2);state.eventTeams['zone:645']=state.road;save()});
  await page.waitForFunction(()=>document.querySelector('section[role=alert]')?.textContent.includes('4/6'),null,{timeout:7000});
  assert.match(await page.locator('section[role=alert]').innerText(),/土地云.*4\/6/);
  await page.evaluate(()=>{state.adv.zone=null;state.adv.battle=null;save()});
  await page.locator('section[role=alert]').waitFor({state:'detached',timeout:7000});
  assert.equal(await page.evaluate(()=>{const b=document.createElement('button');b.className='mp-go';b.dataset.zone='645';document.body.append(b);let n=0;b.onclick=()=>n++;b.click();return n}),0);
  assert.deepEqual(errors,[]);console.log('PASS Landorus dispatch, four-member warning, exit, incomplete retry');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
