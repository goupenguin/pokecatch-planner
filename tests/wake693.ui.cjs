'use strict';
// Offline public client, generated save and real planner scripts. Shift only the
// fixture's clock. No page reload, planner refresh call or save during suspension.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium',script=process.env.PCP_USER693;
const width=Number(process.env.WIDTH693||390);
process.env.REF515=script?'off':'working';
const reset=Date.parse(process.env.SUMMER693?'2026-07-06T22:00:00Z':'2026-12-28T23:00:00Z');
async function prepare(page){
  await page.evaluate(reset=>{
    document.querySelectorAll('.title-fx,#title-screen').forEach(n=>n.remove());
    document.body.classList.remove('titled');
    localStorage.setItem('pcpHudMini','0');
    const start=Date.now,time=reset-150000;
    let offset=time-start();
    function clock(getOffset){
      const Native=Date;
      globalThis.Date=new Proxy(Native,{
        construct:(D,a)=>Reflect.construct(D,a.length?a:[D.now()+getOffset()]),
        get:(D,k)=>k==='now'?()=>D.now()+getOffset():Reflect.get(D,k)
      });
    }
    clock(()=>offset);
    window.Blob=class extends Blob{
      constructor(parts,opt){
        if(opt?.type?.includes('javascript')){
          const prologue='(()=>{if(self.__wakeClock693)return;self.__wakeClock693=true;let d='+offset+';('+clock+')(()=>d);self.addEventListener("message",e=>{if(Number.isFinite(e.data?.clock693))d=e.data.clock693},true)})();\n';
          parts=[prologue,...parts];
        }
        super(parts,opt);
      }
    };
    const day=new Date(reset-86400000+7200000).toISOString().slice(0,10);
    const a=real440,g=a.Game,s=g.S;
    // The synthetic profile has no clock server. Share the same simulated
    // instant with the native day helpers, retaining their own date rules.
    a.Clock.now=()=>Date.now();
    if(a.Underground.dayKey()!==day)throw Error('game and test time differ');
    s.adv.badges.push('Maître Hoenn','Maître Unys','Maître Kalos');
    s.under.day=day;s.under.sent=8;
    window.refreshDay693=()=>{
      if(s.trainer.name!=='Demo'||s.mons[0].uid!==1)throw Error('unexpected profile');
      const before=s.under.day;
      a.Underground.today();
      g.save();
      return [before,s.under.day,s.under.sent,a.Underground.perDay(),a.Underground.left(),a.Raids.dateKey(),a.BlocBoss.perDay(),a.CandyRun.perDay()];
    };
    s.candy={played:day,runs:2};s.bloc={played:day,runs:1};
    s.buffs.capture={key:'golden-razz-berry',until:reset-20000};
    localStorage.setItem('pokecatch.dayfile',JSON.stringify({day}));
    g.save();
    const seen=window.wake693={events:[],saves:[],read:[],clicks:0};
    let advanced=false;
    const watch=ev=>{
      seen.events.push([ev.type,document.hidden,navigator.onLine]);
      if(!advanced&&(ev.type==='resume'||ev.type==='online')){offset=reset+30000-start();advanced=true}
    };
    for(const type of ['freeze','resume','visibilitychange'])document.addEventListener(type,watch,true);
    for(const type of ['online','offline'])window.addEventListener(type,watch,true);
    const send=Worker.prototype.postMessage,workers=new WeakSet();
    let previous;

    Worker.prototype.postMessage=function(m,...rest){
      if(m?.why){
        seen.saves.push([m.why,typeof m.raw==='string'&&previous===m.raw]);
        previous=m.raw;
        if(!workers.has(this)){
          workers.add(this);
          this.addEventListener('message',e=>{
            const r=e.data;
            if(r?.type==='result')seen.read.push([r.why,r.snapshot?.readAt-reset,r.snapshot?.under?.day]);
          });
        }
        m={...m,clock693:offset};
      }
      return send.call(this,m,...rest);
    };
    // Count unintended game actions during wake-up.
    document.addEventListener('click',e=>{if(e.target.closest('[data-ug-go],.mp-go,[data-zone],#evt-go,[data-buy]'))seen.clicks++},true);
    const tiles=()=>Object.fromEntries([...document.querySelectorAll('[data-pcp=minbar] [data-daily]')].map(n=>[n.dataset.daily,n.querySelector('b')?.textContent]));
    const reminders=()=>{
      if(!window.PCR)return null;
      const now=Date.now(),rows=PCR.events({},null,null,now);
      return rows.filter(x=>['daily','weekly'].includes(x.kind)).map(x=>[x.kind,x.at-reset,x.body]);
    };
    window.read693=()=>({time:Date.now()-reset,reminders:reminders(),tiles:tiles(),...seen});
  },reset);
}
async function run(p){
  if(script){
    await prepare(p);await p.evaluate(()=>{delete window.browser});
    await p.addScriptTag({path:path.resolve(script)});
  }
  const wait=ms=>p.waitForTimeout(ms),read=()=>p.evaluate(()=>read693());
  const before=new Date(reset-12*3600000).toISOString().slice(0,10);
  const after=new Date(reset+12*3600000).toISOString().slice(0,10);
  const label=process.env.SUMMER693?'06:00':'07:00';
  function verify(data){
    assert.equal(data.clicks,0);
    const current=data.reminders.filter(row=>row[1]===0);
    assert.deepEqual(current.map(row=>row[0]).sort(),['daily','weekly']);
    for(const row of current)assert.ok(row[2].includes(label),row[2]);
  }
  async function until(phase){
    try{
      await p.waitForFunction(({phase,oldDay,newDay})=>{
        const {tiles,read}=read693();
        if(phase==='old')return tiles.ug==='余1'&&tiles.bloc==='余1'&&read.some(r=>r[0]==='startup');
        return tiles.bloc==='余2'&&tiles.candy==='余2'&&tiles.ug===(phase==='wait'?'待核':'余9')&&
          read.some(([,delta,day])=>delta>0&&day===(phase==='wait'?oldDay:newDay));
      },{phase,oldDay:before,newDay:after},{timeout:8500});
    }catch(e){console.error(phase,await read());throw e}
    const data=await read();
    verify(data);
    return data;
  }
  await p.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats&&window.__pcpSetMini);
  await p.evaluate(()=>window.__pcpSetMini(false));
  // Allow independent extension workers to finish their local imports
  // before Firefox disables even the intercepted fixture URLs.
  await wait(1800);
  const initial=await until('old');
  assert.ok(initial.time<0&&initial.read.some(([why,delta,d])=>why==='startup'&&delta<0&&d===before));
  assert.equal(initial.tiles.candy,undefined);
  const ctx=p.context(),cdp=engine==='chromium'?await ctx.newCDPSession(p):null;
  await ctx.setOffline(true);await wait(180);
  if(cdp){
    await cdp.send('Page.enable');
    const other=await ctx.newPage();await other.bringToFront();await wait(195);
    await cdp.send('Page.setWebLifecycleState',{state:'frozen'});await wait(930);
    await cdp.send('Page.setWebLifecycleState',{state:'active'});
    await p.bringToFront();await other.close();
  }
  await wait(220);await ctx.setOffline(false);
  const resumed=await until('wait');
  const freeze=[['visibilitychange',true,false],['freeze',true,false],['resume',true,false],['visibilitychange',false,false]];
  assert.deepEqual(resumed.events,[['offline',false,false],...(cdp?freeze:[]),['online',false,true]]);
  // The online, visibility and hourly checks coalesce. Whichever wins
  // must have received the old snapshot with a new read time.
  assert.ok(resumed.time>0&&resumed.read.some(([,delta,d])=>delta>0&&d===before));
  assert.deepEqual(await p.evaluate(()=>refreshDay693()),[before,after,0,9,9,after,2,2]);
  const fresh=await until('new');
  assert.ok(fresh.read.some(([,delta,d])=>delta>0&&d===after));
  // A second reconnect in the very same minute must not parse the same save again.
  await ctx.setOffline(true);
  await p.waitForFunction(()=>!navigator.onLine);
  await ctx.setOffline(false);
  await p.waitForFunction(()=>wake693.events.filter(row=>row[0]==='online').length===2);
  await wait(450);
  const settled=await read();
  verify(settled);
  assert.deepEqual(settled.tiles,fresh.tiles);
  assert.deepEqual(settled.saves.slice(fresh.saves.length).filter(([,same])=>same),[],JSON.stringify(settled.read));
  assert.ok(settled.saves.filter(([why])=>why==='resume-108').length<=1,JSON.stringify(settled.read));
  assert.deepEqual(await p.evaluate(()=>window.blocked),[]);
  console.log('WAKE693',engine,width,script?'userscript':'extension',after,label,JSON.stringify({
    events:settled.events.map(e=>e[0]),saves:settled.saves,tiles:[initial.tiles,resumed.tiles,settled.tiles],clicks:settled.clicks
  }));
}
// Playwright normally forces every tab to stay focused, suppressing
// visibility, freeze and resume. Use a private pipe to a disposable profile.
async function chrome(run){
  const {spawn}=require('node:child_process'),fs=require('node:fs');
  const root=path.resolve('dist');fs.mkdirSync(root,{recursive:true});
  const profile=fs.mkdtempSync(path.join(root,'wake693-'));
  const child=spawn(pw.chromium.executablePath(),['--headless=new','--user-data-dir='+profile,
    '--disable-extensions','--disable-background-networking','--no-first-run','--no-default-browser-check',
    '--proxy-server=http://127.0.0.1:9','--remote-debugging-pipe','about:blank'],
    {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
  const ended=new Promise(resolve=>child.once('close',resolve));
  const timeout=ms=>new Promise(resolve=>setTimeout(resolve,ms).unref());
  let buf='',b;
  const io={
    send(m){child.stdio[3].write(JSON.stringify(m)+'\0')},
    close(){if(child.exitCode===null&&!child.killed)child.kill()}
  };
  child.stdio[4].setEncoding('utf8').on('data',data=>{
    buf+=data;
    for(let i;(i=buf.indexOf('\0'))>=0;){
      const raw=buf.slice(0,i);buf=buf.slice(i+1);
      if(raw)io.onmessage?.(JSON.parse(raw));
    }
  });
  child.once('close',()=>io.onclose?.());
  try{
    b=await pw.chromium.connectOverCDP(io,{noDefaults:true,isLocal:true,timeout:10000});
    const ctx=b.contexts()[0];
    await run({async newPage({viewport}){
      const p=await ctx.newPage();await p.setViewportSize(viewport);await p.bringToFront();return p;
    }});
  }finally{
    if(b?.isConnected()){
      // connectOverCDP disconnects from an existing browser on close. Give
      // Chromium a chance to exit cleanly and release its profile on Windows.
      const quit=async()=>{const session=await b.newBrowserCDPSession();await session.send('Browser.close')};
      await Promise.race([quit().then(()=>ended).catch(()=>ended),timeout(4000)]);
      await b.close().catch(()=>{});
    }
    io.close();await ended;
    if(path.dirname(profile)===root&&/^wake693-[a-zA-Z0-9]+$/.test(path.basename(profile))&&!fs.lstatSync(profile).isSymbolicLink())
      await fs.promises.rm(profile,{recursive:true,maxRetries:8,retryDelay:250});
  }
}
(async()=>{
 const probe=b=>setup(b,width,run,script?null:prepare,null,{nativeNetwork:true});
 if(engine==='chromium')await chrome(probe);
 else {
   const b=await pw[engine].launch({headless:true});
   try{await probe(b)}finally{await b.close()}
 }
 console.log('PASS WAKE693',engine,width,script?'userscript':'extension');
})().catch(e=>{console.error(e);process.exitCode=1});
