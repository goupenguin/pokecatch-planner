'use strict';
// Offline comparison of mega() + paintMain. Timings exclude startup, layout, GPU and network.
// The legacy panel gets its dated tables. Both panels see the same empty inventory and clock.
// PCP_PLAYWRIGHT points to an installed Playwright package. ENGINE407 can narrow the run.
const assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const legacy=require('./legacy-weather.cjs');
const tables={mega:legacy('mega'),wx:legacy('wx')};
const sources=[execFileSync('git',['show','acbf4b1:chrome/app.js'],{encoding:'utf8',maxBuffer:16000000,windowsHide:true}),fs.readFileSync('chrome/app.js','utf8')];
const hook='window.PCP_APP={setSnap,';
const apps=sources.map(src=>{
  assert(src.includes(hook));
  return src.replace(hook,`window.PCP_APP={
    setup442(){
      if(window.old442)Object.assign(D,old442);
      SNAP=PCP.slim({trainer:{id:22,since:11},mons:[{id:1,uid:2,level:100,rank:5}],team:[2],
        adv:{chapter:0,unlocked:101,badges:{},gifts:{}},mega:{g:{},s:{}}});
      SH=C.shinyCtx(SNAP);TAB='mega';MAINHTML=null;MSEL=null;
    },
    update887({id,complete=false,route,detail,unlocked,badges}={}){
      if(id)SNAP.seed.id=id;
      if(route)SNAP.roam=route;
      if(unlocked!=null)SNAP.story.unlocked=unlocked;
      if(badges)SNAP.story.badges=badges;
      if(complete){
        SNAP.mega.g={};SNAP.mega.s={};
        for(const s of D.mega.stones)SNAP.mega.g[s.k]=SNAP.mega.s[s.k]=1;
        MSEL=null;
      }
      if(detail){MSEL=detail;MSCROLL=true}
      MAINHTML=null;
      render();
    },
    agenda887(){return homeStones()},
    ranks887(key){return (rock105().get(key)||[]).map(r=>r.ci)},
    draw442(same=true){const html=mega();paintMain(html,same,0);return html},
    counts442(){
      let rank=0,locale=0;
      const rankFn=rock105,localeFn=Date.prototype.toLocaleString;
      try{
        rock105=function(...args){rank++;return rankFn(...args)};
        Date.prototype.toLocaleString=function(...args){locale++;return localeFn.apply(this,args)};
        this.draw442();return {rank,locale};
      }finally{rock105=rankFn;Date.prototype.toLocaleString=localeFn}
    },setSnap,`);
});
async function open(browser,viewport,app,errors){
  const page=await browser.newPage({viewport,timezoneId:'Asia/Shanghai',hasTouch:viewport.width<1000});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file='chrome'+u.pathname;
    if(app===apps[0]&&u.origin==='http://localhost'&&u.pathname==='/data/wx.json')return r.fulfill({json:tables.wx});
    if(u.origin!=='http://localhost'||!/^\/[\w./-]+$/.test(u.pathname)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return u.pathname==='/app.js'?r.fulfill({contentType:'text/javascript',body:app}):r.fulfill({path:file});
  });
  await page.addInitScript(version=>{
    const memory={};
    window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
  },require('../chrome/manifest.json').version);
  if(app===apps[0])await page.addInitScript(data=>{window.old442=data},tables);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
  return page;
}
const cases=['2026-12-24T15:52:00+08:00','2026-12-13T13:30:00+08:00','2027-01-02T10:12:00+08:00'];
async function compare(browser,engine,width,height){
  const errors=[],pages=[];
  try{
    for(const app of apps)pages.push(await open(browser,{width,height},app,errors));
    for(const date of cases){
      const outputs=[],counts=[],times=[[],[]];
      for(const page of pages){
        await page.clock.setFixedTime(new Date(date));
        const out=await page.evaluate(()=>{
          PCP_APP.setup442();
          let html=PCP_APP.draw442(false);
          const guide=document.querySelector('[data-fold=stone-grid699]');
          if(guide){guide.open=true;html=PCP_APP.draw442()}
          const cards=[...document.querySelectorAll('#main .mgrid>.stc.none')];
          const rows=cards.map(el=>[el.dataset.st,el.querySelector('.when')?.outerHTML,el.querySelector('.mnm')?.textContent,
            el.querySelector('.snm')?.textContent,el.querySelector('.dots')?.textContent,
            [...el.querySelectorAll('img')].map(e=>e.getAttribute('src'))]);
          const forecast=window.old442?null:PCP.stoneCalendar(PCP_APP.data(),{roam:{megaThrough:101}},Date.now());
          const now=Date.now(),entries=[];
          if(forecast)for(const key of ['swampertite','blastoisinite','cameruptite','medichamite']){
            const row=rows.find(r=>r[0]===key),next=forecast.byKey.get(key).find(x=>x.e>now);
            const time=t=>new Date(t+8*3600000).toISOString().slice(5,16).replace('T',' ');
            entries.push([key,row[1],next?next.s<=now?'到 '+time(next.e).slice(6):time(next.s):'未来 7 天暂无合适天气']);
          }
          const stable=Array.from({length:3},()=>PCP_APP.draw442()===html).every(Boolean);
          return {rows,stable,entries,overflow:document.documentElement.scrollWidth-innerWidth};
        });
        assert(out.stable);assert.equal(out.rows.length,42);
        assert.equal(new Set(out.rows.map(r=>r[0])).size,42);
        assert(out.rows.every(r=>r[0]&&r[1]));assert(out.overflow<=1);
        const old=pages[0]===page;
        assert.equal(out.rows.some(r=>r[1].includes('天气预报只到')),old&&date!==cases[1]);
        if(!old){
          assert.equal(out.entries.length,4);
          for(const [key,html,expected] of out.entries)assert(html.includes(expected),[key,date,expected,html].join(' '));
        }
        outputs.push(out.rows);
        counts.push(await page.evaluate(()=>PCP_APP.counts442()));
      }
      // Weather eligibility and ordering may change. Preserve each card, name,
      // collection indicators and both original images, independent of order.
      const signatures=rows=>rows.map(([k,,...content])=>[k,...content]).sort((a,b)=>a[0].localeCompare(b[0]));
      assert.deepEqual(signatures(outputs[1]),signatures(outputs[0]),date+' catalogue');
      for(let round=0;round<6;round++)for(const i of round%2?[1,0]:[0,1]){
        times[i].push(await pages[i].evaluate(()=>{
          const start=performance.now();
          for(let n=0;n<8;n++)PCP_APP.draw442();
          return (performance.now()-start)/8;
        }));
      }
      assert.deepEqual(errors,[]);
      const ms=times.map(t=>{t.sort((a,b)=>a-b);return +((t[2]+t[3])/2).toFixed(3)});
      console.log('PASS',engine,width,date,JSON.stringify({counts,ms,renders:48,cards:42}));
    }
  }finally{for(const page of pages)await page.close()}
}
module.exports={openCurrent:(browser,size,errors)=>open(browser,size,apps[1],errors)};
if(require.main===module)(async()=>{
  for(const engine of (process.env.ENGINE407||'chromium,firefox').split(',')){
    const browser=await play[engine].launch({headless:true});
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await compare(browser,engine,w,h)}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
