'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:320,height:700}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
    const url=new URL(r.request().url()),file='chrome'+url.pathname;
    if(url.origin==='http://localhost'&&/^\/([a-z-]+\.(html|js))$/.test(url.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
    return r.abort();
  });
  await p.addInitScript(()=>{
    const memory=new Map(),sent=[];
    window.fake={memory,sent,user:'cloud1'};
    window.chrome={runtime:{id:'local',getManifest:()=>({manifest_version:3}),onMessage:{addListener(fn){window.receive=fn}}},
      permissions:{request:async()=>true},identity:{getRedirectURL:()=> 'https://local.chromiumapp.org/drive',
        launchWebAuthFlow:async({url})=>{
          const args=new URL(url).searchParams;
          return args.get('redirect_uri')+'#'+new URLSearchParams({state:fake.tamper?'bad':args.get('state'),access_token:'synthetic',scope:args.get('scope')});
        }}};
    window.fetch=async(url,opts)=>{
      const u=new URL(url);
      if(u.host!=='www.googleapis.com'||opts.headers.Authorization!=='Bearer synthetic'||url.includes('synthetic'))throw Error();
      if(u.pathname.endsWith('/about'))return Response.json({user:{permissionId:fake.user,displayName:'测试账号'}});
      if(u.pathname.endsWith('/generateIds'))return Response.json({ids:['file'+memory.size]});
      if(opts.method==='POST'){
        const [meta,raw]=opts.body.split('\r\n').filter(x=>x.startsWith('{')).map(JSON.parse);
        sent.push(meta.id);
        if(memory.has(meta.id))return new Response('',{status:409});
        memory.set(meta.id,JSON.stringify(raw));
        if(sent.length===1)throw Error('simulate interrupted response');
        return Response.json({id:meta.id});
      }
      const id=u.pathname.split('/').at(-1);
      if(u.searchParams.has('alt'))return new Response(fake.damaged?'{}':memory.get(id));
      return Response.json({id,ownedByMe:true,shared:false});
    };
  });
  await p.goto('http://localhost/backup.html');
  await p.evaluate(async()=>{
    document.querySelector('#pcpVault').remove();
    const t=document.createElement('script');t.src='vault.js';
    await new Promise(r=>{t.onload=r;document.head.append(t)});
    const old=Date.now;let now=old()-5*900001;Date.now=()=>now;
    for(let i=0;i<4;i++){
      const save={trainer:{id:13,since:2,name:'样例'},adv:{node:i,chapter:1},mons:[{uid:'a',id:25,level:30+i}]};
      if(i===2){save.fmt=2;save.mz={m:[['a',25,32,0,0,0]],r:['kanto'],w:['box']};delete save.mons}
      const x=await new Promise(send=>window.receive({pcp:'backupSave',raw:JSON.stringify(save)},{id:'local',frameId:0,url:'https://pokecatch-online.app/'},send));
      if(!x.changed)throw Error('failed to create slot');
      now+=900001;
    }
    Date.now=old;
  });
  await p.reload();p.setDefaultTimeout(4500);
  const button=name=>p.getByRole('button',{name,exact:true});
  await button('独立恢复演练').click();
  await p.getByText(/备份 .*仅在独立/).waitFor();
  assert.equal(((await p.locator('main').innerText()).match(/通过（1 只）/g)||[]).length,3);
  await p.locator('main summary').click();
  await p.locator('main input').fill('123-test.apps.googleusercontent.com');
  await p.evaluate(()=>fake.tamper=true);
  await button('连接并核对账号').click();
  await p.getByText(/授权回执不符/).waitFor();
  await p.evaluate(()=>fake.tamper=false);
  await button('连接并核对账号').click();
  await button('上传并回读 3 份').click();
  await p.getByText(/云盘回读一致 3/).waitFor();
  assert.deepEqual(await p.evaluate(()=>fake.sent),['file0','file0','file1','file2']);
  await p.evaluate(()=>fake.damaged=true);
  await button('上传并回读 3 份').click();
  await p.getByText(/云端回读校验失败/).waitFor();
  assert.equal(await p.evaluate(()=>fake.sent.length),4);
  await p.reload();await p.locator('summary').click();
  await p.evaluate(()=>fake.user='cloud2');
  await button('连接并核对账号').click();await p.getByText(/已绑定另一云盘/).waitFor();
  assert.equal(await p.evaluate(()=>fake.sent.length),0);
  assert(await p.evaluate(()=>document.body.scrollWidth<=320));
  await p.evaluate(async()=>{
    const db=await new Promise(resolve=>{const q=indexedDB.open('pcp-save-v1');q.onsuccess=()=>resolve(q.result)});
    const t=db.transaction('profiles','readwrite'),store=t.objectStore('profiles');
    const q=store.getAll();q.onsuccess=()=>{const x=q.result[0];x.rows[1].raw='{}';store.put(x,x.id)};
    await new Promise(r=>t.oncomplete=r);db.close();
  });
  await p.reload();await button('独立恢复演练').click();await p.getByText(/未通过/).waitFor();
  assert.equal(((await p.locator('main').innerText()).match(/通过（1 只）/g)||[]).length,2);
  assert.deepEqual(errors,[]);
  assert.equal(await p.evaluate(()=>localStorage.getItem('gachamon-save-v1')),null);
  console.log('PASS local IDB 4 writes, 3 slots, isolated workers, 1 damaged, 320px, mock consent, interrupted upload, idempotency, bad readback, account mismatch');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
