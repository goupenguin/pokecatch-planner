'use strict';
// No real Google or game traffic. Run the bundled client, receipt validation,
// UI and private database against a synthetic clock and an offline responder.
const assert=require('node:assert/strict'),fs=require('node:fs');
const engine=process.env.ENGINE407||'firefox',width=+(process.argv[2]||390),height=width===390?844:width===820?1180:800;
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
(async()=>{
 const browser=await play[engine].launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200});
  const errors=[];page.on('pageerror',e=>errors.push(e.message.slice(0,95)));
  await page.route('**/*',r=>{
    const url=new URL(r.request().url()),f='chrome'+url.pathname;
    if(url.origin==='http://localhost'&&/^\/[a-z-]+\.(?:html|js)$/.test(url.pathname)&&fs.existsSync(f))return r.fulfill({path:f});
    return r.abort();
  });
  await page.addInitScript(()=>{
    window.fake={now:Date.now()-3*3600000,history:[],fail:false};
    Date.now=()=>fake.now;
    window.browser={runtime:{id:'test',getURL:x=>'http://localhost/'+x,getManifest:()=>({manifest_version:2}),
      onMessage:{addListener(fn){window.recv421=fn}},
      sendMessage:m=>new Promise(resolve=>window.recv421(m,{id:'test',url:'http://localhost/backup.html'},resolve))},
      permissions:{request:async()=>true,contains:async()=>true}};
    window.fetch=async(url,opts)=>{
      const b=JSON.parse(opts.body),s=JSON.parse(b.raw);
      const owner=s.trainer.id,secret=(owner===1?'ab':'cd').repeat(32),fields=[b.id,b.at,b.digest,b.now];
      const endpoint='https://script.google.com/macros/s/'+(owner===1?'a':'b').repeat(40)+'/exec';
      if(url!==endpoint||opts.credentials!=='omit'||b.mac!==await PCDriveAuto.sign(secret,fields))throw Error('scope');
      fake.history.push([owner,s.adv.node]);
      if(fake.hold)await new Promise(resolve=>{fake.release=resolve;fake.hold=false});
      if(fake.fail)throw Error('offline');
      const mac=await PCDriveAuto.sign(secret,['ack',...fields]);
      return {ok:true,url:'https://script.googleusercontent.com/echo',json:async()=>({ok:true,id:b.id,at:b.at,digest:b.digest,mac:fake.bad?'0'.repeat(64):mac})};
    };
  });
  await page.goto('http://localhost/backup.html');
  page.setDefaultTimeout(4000);
  await page.evaluate(async()=>{
    const root=document.getElementById('pcpVault');root.remove();
    const s=document.createElement('script');s.src='vault.js';await new Promise(resolve=>{s.onload=resolve;document.head.append(s)});
    document.getElementById('status').before(root);
    window.record421=(id,n,manual=false,at=fake.now)=>{
      const save={trainer:{id,since:id+1,name:'训练家 '+id},updatedAt:at,adv:{node:n},mons:[{uid:'test',id:25,level:80}]};
      return new Promise(resolve=>recv421({pcp:'backupSave',raw:JSON.stringify(save),manual},{id:'test',frameId:0,url:'https://pokecatch-online.app/'},resolve));
    };
    window.list421=async()=>{
      const q=indexedDB.open('pcp-save-v1');const db=await new Promise(resolve=>q.onsuccess=()=>resolve(q.result));
      try{const r=db.transaction('profiles').objectStore('profiles').getAll();return await new Promise(resolve=>r.onsuccess=()=>resolve(r.result))}
      finally{db.close()}
    };
    window.enable421=async id=>{
      const p=(await list421()).find(a=>a.name==='训练家 '+id);
      return browser.runtime.sendMessage({pcp:'autoDrive',id:p.id,action:'enable',url:'https://script.google.com/macros/s/'+(id===1?'a':'b').repeat(40)+'/exec',secret:(id===1?'ab':'cd').repeat(32)});
    };
  });
  const evaluate=f=>page.evaluate(f);
  const result=await evaluate(async()=>{
    await record421(1,1);fake.now+=4000;
    const offline=await record421(1,2,true);
    await enable421(1);
    return [offline.cloud,fake.history];
  });
  assert.deepEqual(result,['disabled',[[1,2]]],'first link must upload the latest save, not a prior local slot');
  const schedule=await evaluate(async()=>{
    const start=fake.now;
    fake.now+=22*60000;
    const mid=await record421(1,3);
    const second=await record421(2,1,true);
    const seen=fake.history.slice();
    fake.now=start+30*60000;
    const late=await record421(1,4);
    return {mid,second,seen,late,hist:fake.history};
  });
  assert.equal(schedule.mid.cloud,'pending');assert.equal(schedule.mid.nextMs,8*60000);
  assert.equal(schedule.second.cloud,'disabled');assert.deepEqual(schedule.seen,[[1,2]]);
  assert.equal(schedule.late.cloud,'confirmed');assert.deepEqual(schedule.hist,[[1,2],[1,4]]);
  const stale=await evaluate(async()=>{
    await enable421(2);fake.now+=3200;
    const old=await record421(1,2,true,fake.now-15*60000);
    return {old,h:fake.history};
  });
  assert.equal(stale.old.cloud,'older');assert.deepEqual(stale.h.at(-1),[2,1]);assert.equal(stale.h.length,3);
  const busy=await evaluate(async()=>{
    fake.hold=true;fake.now+=1000;
    const a=record421(1,5,true);
    for(let i=0;!fake.release&&i<100;i++)await new Promise(r=>setTimeout(r,15));
    if(!fake.release)throw Error('missing upload');
    fake.now+=1000;
    const b=record421(1,6,true),c=record421(1,6,true);
    await new Promise(r=>setTimeout(r,80));fake.release();
    const rows=await Promise.all([a,b,c]);
    return {h:fake.history,res:rows.map(r=>r.cloud)};
  });
  assert.deepEqual(busy.h.slice(3),[[1,5],[1,6]]);
  assert.equal(busy.res.at(-1),'confirmed','manual save must wait for its receipt');
  const recover=await evaluate(async()=>{
    fake.now+=2e3;fake.fail=true;
    const bad=await record421(2,2,true),n=fake.history.length;
    fake.fail=false;
    fake.now+=5000;const early=await record421(2,3);
    const same=n===fake.history.length;fake.now+=bad.nextMs;
    const done=await record421(2,4);
    fake.now+=2000;fake.bad=true;const badAck=await record421(2,5,true);fake.bad=false;
    const newest=await record421(2,6,true);
    return {bad,early,same,done,badAck,newest,h:fake.history};
  });
  assert.equal(recover.bad.cloud,'error');assert(recover.bad.nextMs>=30000&&recover.bad.nextMs<=300000);
  assert(recover.same);assert.equal(recover.done.cloud,'confirmed');assert.equal(recover.badAck.cloud,'error');
  assert.equal(recover.newest.cloud,'confirmed');assert.deepEqual(recover.h.slice(-3),[[2,4],[2,5],[2,6]]);
  await page.locator('#refresh').click();
  await page.getByText(/游戏存档/).first().waitFor();
  const txt=await page.locator('main').innerText();assert.match(txt,/云端校验/);
  assert.equal(await evaluate(()=>document.body.scrollWidth<=innerWidth),true);
  assert.equal(await page.locator('main section section').first().evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight),true,'show Drive status and controls without scrolling');
  if(process.env.PCP_SHOTS)await page.screenshot({path:process.env.PCP_SHOTS+'/backup421-'+engine+'-'+width+'.png'});
  const reads=await evaluate(async()=>{
    const before=IDBObjectStore.prototype.get;
    let count=0;
    IDBObjectStore.prototype.get=function(...args){if(this.name==='profiles')count++;return before.apply(this,args)};
    const h=fake.history.length;
    try{for(let i=0;i<10;i++)await record421(2,6,true)}
    finally{IDBObjectStore.prototype.get=before}
    return [count,fake.history.length-h];
  });
  console.log('unchanged reads, uploads',...reads);
  assert.deepEqual(reads,[10,0]);
  const revoke=await evaluate(async()=>{
    const p=(await list421()).find(a=>a.name==='训练家 2');
    delete fake.release;fake.hold=true;fake.now+=10;
    const uploading=record421(2,7,true);
    for(let i=0;!fake.release&&i<100;i++)await new Promise(r=>setTimeout(r,15));
    if(!fake.release)throw Error('missing upload');
    const off=await browser.runtime.sendMessage({pcp:'autoDrive',id:p.id,action:'disable'});
    fake.release();
    const r=await uploading;
    const n=fake.history.length;
    fake.now+=2000;await record421(2,8,true);
    return [off.ok,r.cloud,(await list421()).find(a=>a.id===p.id).autoDrive,n===fake.history.length];
  });
  assert.deepEqual(revoke,[true,'disabled',null,true],'old receipts must not restore a revoked binding');
  const stop=await evaluate(async()=>{
    const p=(await list421()).find(a=>a.name==='训练家 1');
    await browser.runtime.sendMessage({pcp:'autoDrive',id:p.id,action:'disable'});
    const n=fake.history.length;
    fake.now+=40*60000;const a=await record421(1,9,true);
    return [a.cloud,n===fake.history.length,(await list421()).every(p=>p.rows.length<=3)];
  });
  assert.deepEqual(stop,['disabled',true,true]);assert.deepEqual(errors,[]);
  console.log('PASS',engine,width,'latest bind, 22+8 min, owner, delayed and duplicate saves, retries, receipt, stop');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,190),e.stack?.split('\n').find(l=>l.includes('.cjs:')));process.exitCode=1});
