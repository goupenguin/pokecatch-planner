'use strict';
// Isolated browser + IndexedDB. No real game, extension, Google, or enrollment.
const fs=require('node:fs'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.env.ENGINE407||'firefox';
const width=Number(process.argv[2]||390),height=width===390?844:width===820?1180:800;
(async()=>{
  const browser=await play[engine].launch({headless:true,executablePath:process.env.PCP_EXE||undefined});
  try{
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200});
    const errors=[];page.on('pageerror',e=>errors.push(e.message.slice(0,90)));
    await page.route('**/*',r=>{
      const url=new URL(r.request().url()),file='chrome'+url.pathname;
      if(url.origin==='http://localhost'&&/^\/[a-z-]+\.(?:js|html)$/.test(url.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
      return r.abort();
    });
    await page.addInitScript(()=>{
      window.state={now:Date.parse('2026-12-23T15:58:00Z'),calls:[],writes:0,reads:0};
      Date.now=()=>state.now;
      const get=IDBObjectStore.prototype.get,put=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.get=function(...args){state.reads++;return get.apply(this,args)};
      IDBObjectStore.prototype.put=function(...args){state.writes++;return put.apply(this,args)};
      window.browser={runtime:{id:'mock',getURL:x=>'http://localhost/'+x,getManifest:()=>({manifest_version:2}),
        onMessage:{addListener(fn){window.receive=fn}},
        sendMessage:m=>new Promise(resolve=>receive(m,{id:'mock',url:'http://localhost/backup.html'},resolve))},
        storage:{local:{get:async()=>{if(state.hold)await new Promise(resolve=>{state.release=resolve});return {}}}},
        permissions:{request:async()=>true,contains:async()=>true}};
      window.pair=i=>({url:'https://script.google.com/macros/s/'+String(i).repeat(40)+'/exec',secret:String(i).repeat(64)});
      window.fetch=async(url,o)=>{
        const b=JSON.parse(o.body),s=JSON.parse(b.raw),id=s.trainer.id,cfg=pair(id);
        state.calls.push([id,s.adv.node,b.at]);
        const fields=[b.id,b.at,b.digest,b.now];
        if(state.fail||url!==cfg.url||o.credentials!=='omit'||await PCDriveAuto.sign(cfg.secret,fields)!==b.mac)throw Error('offline');
        const mac=await PCDriveAuto.sign(cfg.secret,['ack',...fields]);
        return {ok:true,url:'https://script.googleusercontent.com/echo',json:async()=>({ok:true,id:b.id,at:b.at,digest:b.digest,mac})};
      };
    });
    await page.goto('http://localhost/backup.html');page.setDefaultTimeout(4500);
    await page.evaluate(async()=>{
      PCDriveAuto.enroll=async()=>null;
      const root=document.getElementById('pcpVault');root.remove();
      const t=document.createElement('script');t.src='vault.js';await new Promise(done=>{t.onload=done;document.head.append(t)});
      document.getElementById('status').before(root);
      window.profile=async id=>{
        const q=indexedDB.open('pcp-save-v1'),db=await new Promise(ok=>q.onsuccess=()=>ok(q.result));
        try{const r=db.transaction('profiles').objectStore('profiles').getAll();return await new Promise(ok=>r.onsuccess=()=>ok(r.result.find(p=>p.name==='合成训练家 '+id)))}
        finally{db.close()}
      };
      window.record=(id,node,manual=false,at=state.now)=>{
        const save={trainer:{id,since:id+1,name:'合成训练家 '+id},adv:{node},lastTick:state.now-86400000,mons:[{id:25,uid:'mock'}]};
        if(at!==null)save.updatedAt=at;
        return new Promise(resolve=>receive({pcp:'backupSave',raw:JSON.stringify(save),manual},{id:'mock',frameId:0,url:'https://pokecatch-online.app/'},resolve));
      };
      window.command=async(id,action='enable',cfg=pair(id))=>browser.runtime.sendMessage({pcp:'autoDrive',id:(await profile(id)).id,action,...cfg});
    });
    const first=await page.evaluate(async()=>{
      await record(1,1);state.now+=300000;await record(1,2);
      const enabled=await command(1),old=await record(1,1,true,state.now-300000),tie=await record(1,3,true);
      return {calls:state.calls,cloud:[enabled.cloud,old.cloud,tie.cloud],at:state.now,slots:(await profile(1)).rows.length};
    });
    assert.deepEqual(first.calls,[[1,2,first.at]],'first link must include the latest observed save across Beijing midnight');
    assert.deepEqual(first.cloud,['confirmed','older','older']);assert.equal(first.slots,1);
    const pairing=await page.evaluate(async()=>{
      await record(2,1,true);
      const a=await command(2,'enable',{...pair(2),url:pair(1).url}),b=await command(2,'enable',{...pair(2),secret:pair(1).secret});
      const enabled=(await profile(2)).autoDrive?.enabled;
      const c=await command(2);
      return {wrong:[a.ok,b.ok,!!enabled],ok:c.cloud,calls:state.calls.map(c=>c[0])};
    });
    assert.deepEqual(pairing,{wrong:[false,false,false],ok:'confirmed',calls:[1,2]},'no request or binding when another trainer owns the deployment or key');
    const race=await page.evaluate(async()=>{
      state.now+=1000;await Promise.all([record(3,1),record(4,1)]);
      const before=state.calls.length;
      const r=await Promise.all([command(3),command(4,'enable',pair(3))]);
      return [r.filter(x=>x.ok).length,state.calls.length-before];
    });
    assert.deepEqual(race,[1,1],'concurrent attempts cannot both claim one deployment');
    const burst=await page.evaluate(async()=>{
      state.now+=1000;state.fail=true;
      const start=[state.calls.length,state.reads,state.writes];
      const r=await Promise.all(Array.from({length:6},()=>record(1,4,true)));
      const delta=[state.calls.length-start[0],state.reads-start[1],state.writes-start[2]];
      state.fail=false;state.now+=59999;const early=await record(1,5);
      state.now+=1;const due=await record(1,6);
      return {delta,status:r.map(x=>x.cloud),wait:r.at(-1).nextMs,early:early.cloud,due:due.cloud,node:state.calls.at(-1)[1]};
    });
    console.log(engine,width,'six identical offline calls, uploads/reads/writes',burst.delta);
    assert.equal(burst.delta[0],1);assert.equal(burst.wait,60000);
    assert(burst.status.every(x=>x==='error'));assert.deepEqual([burst.early,burst.due,burst.node],['pending','confirmed',6]);
    const retry=await page.evaluate(async()=>{
      state.now+=22*60000;const wait=await record(1,7);
      await command(1,'disable');const next=await command(1);
      state.now+=3600000;const wake=await record(1,8);
      return [wait.nextMs,next.cloud,wake.cloud,state.calls.slice(-2).map(x=>x[1])];
    });
    assert.deepEqual(retry,[8*60000,'confirmed','confirmed',[7,8]],'disable must not lose the latest observed local save');
    const revoked=await page.evaluate(async()=>{
      state.now+=1000;state.hold=true;const n=state.calls.length;
      const active=record(2,2,true);
      for(let i=0;!state.release&&i<200;i++)await new Promise(resolve=>setTimeout(resolve,10));
      if(!state.release)throw Error('expected storage read');
      await command(2,'disable');state.hold=false;state.release();
      const r=await active;return [r.cloud,state.calls.length-n];
    });
    assert.deepEqual(revoked,['disabled',0],'revoked before dispatch');
    const invalid=await page.evaluate(async()=>{
      state.now+=1000;const n=state.calls.length;
      await record(5,1,false,state.now+4000000);const bad=await command(5);
      await record(6,2,false,null);const legacy=await command(6);
      return [bad.cloud,legacy.cloud,state.calls.slice(n).map(c=>c[0])];
    });
    assert.deepEqual(invalid,['invalid','confirmed',[6]],'an invalid game time cannot masquerade as the current device time');
    await page.locator('#refresh').click();
    const box=page.locator('main>section').filter({hasText:'合成训练家 1'});
    await box.getByText(/游戏存档/).first().waitFor();
    assert.match(await box.innerText(),/游戏存档\s+2026\/12\/24/);
    assert.match(await box.innerText(),/云端校验\s+2026\/12\/24/);
    assert.match(await page.locator('main>section').filter({hasText:'合成训练家 5'}).innerText(),/存档时间异常，未上传/);
    assert.match(await page.locator('main>section').filter({hasText:'合成训练家 6'}).innerText(),/本机记录/);
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
    if(process.env.PCP_SHOTS)await page.screenshot({path:process.env.PCP_SHOTS+'/backup441-'+engine+'-'+width+'.png'});
    const corrected=await page.evaluate(async()=>{
      state.now+=4000000;
      const r=await command(5,'retry');return [r.cloud,state.calls.at(-1)[2]===state.now];
    });
    assert.deepEqual(corrected,['confirmed',true],'allow retry with the original game time after correcting the clock');
    const mixed=await page.evaluate(async()=>{
      const n=state.calls.length;
      state.fail=true;state.hold=true;delete state.release;
      const auto=record(1,9);
      for(let i=0;!state.release&&i<200;i++)await new Promise(resolve=>setTimeout(resolve,10));
      if(!state.release)throw Error('expected automatic upload');
      const manual=record(1,9,true);
      await new Promise(resolve=>setTimeout(resolve,80));state.hold=false;state.release();
      const out=await Promise.all([auto,manual]);state.fail=false;
      return [state.calls.length-n,...out.map(x=>x.nextMs)];
    });
    assert.deepEqual(mixed,[1,60000,60000],'manual and automatic attempts share one failed request');
    const slots=await page.evaluate(async()=>{
      const first=state.now;await record(7,1,true);state.now++;await record(7,2,true,first);
      return (await profile(7)).rows.map(x=>JSON.parse(x.raw).adv.node);
    });
    assert.deepEqual(slots,[2,1],'unbound local progress can advance before the cloud game time changes');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'cross-day fresh bind, collisions, simultaneous enable, deduplication, wake, stop before dispatch, invalid time');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,300),e.stack?.split('\n').find(l=>l.includes('.cjs:')));process.exitCode=1});
