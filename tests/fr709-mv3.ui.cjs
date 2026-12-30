'use strict';
// Run a fresh unpacked Chrome MV3 profile with a local copy of the public client.
// No game origin traffic leaves the process. The browser blocks all other connections.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const ext=path.resolve(process.env.EXT669||'chrome'),idle=process.argv.includes('--observe');
(async()=>{
  const ctx=await pw.chromium.launchPersistentContext('',{
    headless:true,executablePath:process.env.CHROME685||pw.chromium.executablePath(),
    proxy:{server:'http://127.0.0.1:9'},viewport:{width:390,height:844},hasTouch:true,
    args:['--disable-background-networking','--disable-extensions-except='+ext,'--load-extension='+ext]});
  try{
    const bg=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:10000});
    assert.match(bg.url(),/^chrome-extension:.*\/bg\.js/);
    console.log('MV3',ctx.browser()?.version(),await bg.evaluate(()=>chrome.runtime.getManifest().version));
    // Reading through an inert extension document does not depend on a
    // particular MV3 worker surviving the whole observation.
    const probe=await ctx.newPage();
    await probe.goto(new URL('/icon-96.png',bg.url()).href);
    const state=()=>probe.evaluate(async()=>{
      const o=await chrome.storage.local.get(['pcpLastReload','pcpReloadTarget709']);
      return [o.pcpLastReload||0,o.pcpReloadTarget709||''];
    });
    const initial=await state();assert.deepEqual(initial,[0,'']);
    let injections=0,navigations=0;
    const page=await open({newPage:async()=>{
      const p=await ctx.newPage();
      const dev=await ctx.newCDPSession(p);
      dev.on('Debugger.scriptParsed',m=>{if(/^chrome-extension:.*\/game\.js$/.test(m.url))injections++});
      await dev.send('Debugger.enable');
      p.on('framenavigated',f=>{if(f===p.mainFrame())navigations++});
      return p;
    }},390,844);
    const metrics=async()=>({navigations,injections,history:await page.evaluate(()=>performance.getEntriesByType('navigation').map(n=>n.type)),reload:await state()});
    await page.bringToFront();await page.waitForTimeout(2600);
    assert.equal(injections,1,JSON.stringify(await metrics()));
    if(idle){
      const start=Date.now();
      while(Date.now()-start<600000){
        await page.waitForTimeout(20000);
        const m=await metrics();
        assert.deepEqual(m,{navigations:1,injections:1,history:['navigate'],reload:initial});
        assert.equal(await page.evaluate(()=>sessionStorage.getItem('pcp.away685')),null);
        if(Math.floor((Date.now()-start)/20000)%3===0)console.log('observation',Date.now()-start,m);
      }
      console.log('PASS MV3 idle',Date.now()-start,await metrics());return;
    }
    await page.evaluate(()=>{
      const a=client633;
      const S=a.Game.S;
      S.mons=[248,473,461,464,471].map((id,i)=>({id,uid:'u'+i,rank:3,level:98,shiny:false,xp:0}));
      S.team=S.mons.map(m=>m.uid);S.eventTeams={'zone:145':S.team.slice()};a.Game.save();
      const rows=[{name:'Sample',uid:'demo',since:123,pts:90,status:'accepted',lend:[
        {u:'a',id:142,level:96,rank:5,shiny:true,sb:12},{u:'b',id:376,level:100,rank:5,shiny:true,sb:12}]}];
      window.Game=a.Game;window.CONFIG=a.CONFIG;
      let ready=false,probes=0;
      a.Cloud.friends.test([]);
      window.Cloud={friends:{isTest:true,get loaded(){probes++;return ready},get list(){return ready?rows:[]}}};
      const texts=new Set();
      window.stats709=()=>({ready,probes,labels:[...texts].slice(-9),slots:[...document.querySelectorAll('#evt-team>.slot')].filter(x=>x.dataset.uid).length});
      new MutationObserver(()=>{
        const label=document.querySelector('[data-friend472]')?.textContent;
        if(label)texts.add(label);
      }).observe(document.body,{childList:true,subtree:true,characterData:true});
      window.enable709=()=>{a.Cloud.friends.test(rows);ready=true};
    });
    const c={key:'zone:145'};
    await page.evaluate(()=>{
      const a=client633,z=a.LegendZones.get(145);
      const cfg={key:'zone:145',zone:145,size:6,label:'队伍',cap:z.level,borrow:a.FriendLend.stepBorrow('zone:145','kanto')};
      const b=document.createElement('button');b.id='open709';b.dataset.lzTeam='145';b.textContent='队伍';
      b.style.cssText='position:fixed;top:53vh;left:45px;display:block;z-index:9000';
      b.onclick=()=>{b.remove();a.EventTeam.open(145,cfg)};
      document.body.appendChild(b);
    });
    await page.waitForTimeout(1250);
    await page.locator('#open709').tap();
    assert(await page.locator('#evt-pick.open #evt-seg [data-tab=lend]').isVisible());
    try{
      await page.waitForFunction(()=>stats709().probes>0,null,{timeout:5000});
      await page.waitForTimeout(3900);
      const before=await page.evaluate(()=>stats709());
      console.log('waiting',before);
      assert.equal(before.slots,5);assert(before.labels.some(x=>x.includes('读取好友')));
      assert(!before.labels.some(x=>/暂无可借|已选自有|保留原队/.test(x)));
      await page.evaluate(()=>enable709());
      await page.waitForFunction(c=>{
        const slots=[...document.querySelectorAll('#evt-team>.slot')].map(x=>x.dataset.uid);
        const saved=saved633().eventTeams?.[c.key];
        return slots.filter(Boolean).length===6&&slots.slice(0,5).every((u,i)=>u==='u'+i)&&slots[5]==='f:demo:b'&&JSON.stringify(saved)===JSON.stringify(slots);
      },c,{timeout:48000});
      await page.waitForFunction(()=>/已借入/.test(document.querySelector('[data-friend472]')?.textContent),null,{timeout:5000});
      console.log('PASS MV3 cold roster and native saved borrowed team',await page.evaluate(()=>stats709()),await metrics());
    }catch(e){console.log('picker',await page.evaluate(()=>[stats709(),document.querySelector('.pm-chip')?.innerText,document.querySelector('[data-pcp=minbar]')?.textContent?.slice(0,60)]));throw e}
    assert.deepEqual(page.errors,[]);
  }finally{await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
