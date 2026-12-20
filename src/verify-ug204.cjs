// Node 22+, Playwright Firefox. Temporary WebDriver BiDi install in an isolated test profile.
// The game origin is fulfilled locally. No live save, dispatch or battle.
'use strict';
const {firefox}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict');
async function freePort(){
 const srv=net.createServer();
 await new Promise((ok,bad)=>srv.once('error',bad).listen(0,'127.0.0.1',ok));
 const port=srv.address().port;await new Promise(ok=>srv.close(ok));return port;
}
async function install(port){
 const socket=new WebSocket('ws://127.0.0.1:'+port+'/session');
 try{
  await new Promise((ok,bad)=>{socket.onopen=ok;socket.onerror=bad});
  function send(id,method,params){
   return new Promise((ok,bad)=>{
    const timeout=setTimeout(()=>bad(Error(method+' timed out')),15000);
    socket.onmessage=ev=>{
     const data=JSON.parse(ev.data);
     if(data.id!==id)return;
     clearTimeout(timeout);
     if(data.type==='error')bad(Error(data.message));else ok(data.result);
    };
    socket.send(JSON.stringify({id,method,params}));
   });
  }
  await send(1,'session.new',{capabilities:{alwaysMatch:{}}});
  const ext=await send(2,'webExtension.install',{extensionData:{type:'path',path:path.resolve(__dirname,'../pcplanner-firefox-android-nightly.xpi')}});
  assert.equal(ext.extension,'{b527ddfa-b202-4855-9cf2-3094e3c1ab10}');
  return socket;
 }catch(e){socket.close();throw e}
}
(async()=>{
 const port=await freePort(),errors=[];
 const ctx=await firefox.launchPersistentContext('',{viewport:{width:360,height:810},timezoneId:'Asia/Shanghai',headless:true,
  args:['--remote-debugging-port='+port]});
 let connection;
 try{
  const p=ctx.pages()[0]||await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const test=fs.readFileSync(path.join(__dirname,'test-goal201.cjs'),'utf8');
  const start=test.indexOf(' const day=new Intl'),end=test.indexOf(' window.runs161=0');
  assert(start>0&&end>start);
  const mock='<!doctype html><html><head><meta charset="utf-8"></head><body><script>'+test.slice(start,end)+`
  mock.mons.push(...ids.map((id,j)=>({uid:j+101,id,level:100,rank:5,shiny:true})));
  if(['quick','stale224','hold226'].includes(${JSON.stringify(process.argv[2])})){
    const script=document.createElement('script');script.type='application/json';script.src='/bundle/app.c278bcb03f.js';document.head.appendChild(script);mock.under.n=5;
  }
  mock.eventTeams={};
  mock.under.sent=0;mock.under.used={};mock.under.best=416;mock.under.next=['crystal','ancient','volcanic','galleries'];
  mock.adv.zone={id:716,foe:716};mock.adv.battle={zone:716,enemies:[{id:716,hp:35,maxHp:70}]};
  document.querySelectorAll('.ug-theme').forEach((el,i)=>el.textContent=['水晶','远古','火山','坑道'][i]);
  window.goCount=0;document.addEventListener('click',e=>{if(e.target.matches('[data-ug-go]'))goCount++});
  window.scenario=${JSON.stringify(process.argv[2]||'far')};
  if(scenario==='hold226'){
    const party=[445,149,373,248,376,289,143,462,468,350,130,466,467,464,282,475,208,212,214,230,242,365,306,330,392,395,389,448,461,473,442,429,405,407,460,65,94,59,68,76,181,196,197,227,229,232,257,260,254];
    mock.trainer={id:29,since:12345678};mock.adv.chapter=101;mock.adv.badges=['Maître Kalos'];
    mock.travel={to:['kanto','johto','hoenn','sinnoh','unova','kalos']};
    mock.mons=party.map(id=>({id,uid:id,level:100,rank:5,shiny:false}));mock.team=[];
    Object.assign(mock.under,{n:1,sent:7,best:150,next:['flooded','ancient','volcanic','volcanic'],slots:[1,2,3].map((bay,i)=>({bay,theme:['crystal','dark','galleries'][i],mons:[],end:Date.now()+(i+1)*600000}))});
    document.querySelectorAll('.ug-bay').forEach((el,i)=>{if(i)el.className='ug-bay active';el.querySelector('.ug-theme').textContent=['水淹','水晶','幽暗','坑道'][i]});
  }
  mock.wildN=scenario==='near'?9290:7964;
  if(scenario==='duplicate'||scenario==='switch-account'){
    window.addEventListener('pointerdown',e=>{
      if(!e.target.closest('[data-batch8=prepare]'))return;
      if(scenario==='switch-account')mock.trainer.id++;
      else mock.wildN=7965;
      store161();
    },true);
  }
  if(${JSON.stringify(process.argv[2]||'far')}!=='none')localStorage.setItem('pcp-wild-lock',JSON.stringify({uid:'ug204',seed:'123:45',id:16,nm:'Route 1',ci:0,part:1,at:9299,createdAt:Date.now(),updatedAt:Date.now()}));
  window.opens=[];window.moves=[];
  const picker=document.createElement('div');picker.id='evt-pick';document.body.append(picker);
  let drag=null,bay;
  document.addEventListener('click',e=>{
    const slot=e.target.closest('[data-ug-slot]');if(!slot)return;
    bay=+slot.dataset.ugSlot.split('.')[0];opens.push(bay);
    picker.className='open';picker.style.cssText='position:fixed;inset:0;z-index:999999;background:white';
    picker.innerHTML='<div id="evt-pick-head"><h2>地下 '+(bay+1)+' 号</h2><b class="ug-theme">'+slot.closest('.ug-bay').querySelector('.ug-theme').textContent+'</b></div><button data-evt-close>关闭</button><div id="evt-team">'+[0,1,2].map(i=>'<button style="width:60px;height:45px" class="slot">空</button>').join('')+'</div><input id="evt-search"><div id="evt-pc">'+mock.mons.map(m=>'<button class="pc-cell" data-uid="'+m.uid+'">'+m.uid+'</button>').join('')+'</div>';
    picker.querySelector('[data-evt-close]').onclick=()=>{picker.className='';picker.style.display='none';picker.innerHTML=''};
  });
  document.addEventListener('pointerdown',e=>{drag=e.target.closest('.pc-cell')?.dataset.uid});
  document.addEventListener('pointerup',e=>{
    if(!drag)return;
    const dst=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot');if(!dst)return;
    dst.dataset.uid=drag;dst.textContent=drag;moves.push([bay,+drag]);drag=null;
    mock.eventTeams['under:'+bay]=Array.from(picker.querySelectorAll('#evt-team .slot'),el=>+el.dataset.uid||null);
    if(scenario==='interrupt'&&moves.length===1)mock.wildN=9290;
    store161();window.dispatchEvent(new Event('storage'));
  });
  store161();`+'</script></body></html>';
  const url='https://pokecatch-online.app/';
  await ctx.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:mock}):r.abort());
  connection=await install(port);
  await p.goto(url);
  console.log(await p.evaluate(()=>navigator.userAgent));
  const sel=p.locator('[data-pcp-maximize] select');
  await sel.waitFor({timeout:15000});
  const mode=process.argv[2]||'clone';
  if(mode==='clone')await p.evaluate(()=>{
    for(const key of ['[data-pcp-maximize]','[data-pcp-ug-route]']){
      const node=document.querySelector(key);node.replaceWith(node.cloneNode(true));
    }
  });
  if(mode==='switch')await p.locator('[data-pcp-ug-toggle]').click({timeout:5000});
  if(mode==='silent')await sel.evaluate(e=>e.value='mega');
  else await sel.selectOption('mega',{timeout:15000});
  const btn=p.locator('[data-pcp-ug-toggle]'),route=p.locator('[data-pcp-ug-route]');
  const show=async()=>console.log(await sel.inputValue(),await p.locator('[data-pcp-maximize] small').textContent(),(await route.innerText()).slice(0,105),errors.slice(0,2));
  await show();if(mode!=='switch')await btn.click({timeout:4500});await show();
  assert.equal(await btn.getAttribute('aria-expanded'),'true');
  assert.equal(await sel.inputValue(),'mega');
  for(let i=0;i<18;i++){await p.waitForTimeout(1800);await show();if((await route.innerText()).includes('第10场'))break}
  assert.match(await route.innerText(),/第10场/);
  if(mode==='search216'){
    const level=p.locator('[data-ug-mode]');
    assert.match(await level.innerText(),/标准/);
    for(const label of ['深度','极限','快速','标准']){
      await level.click({timeout:5000});
      await p.waitForFunction(label=>document.querySelector('[data-ug-mode]')?.textContent.includes(label)&&
        document.querySelector('[data-pcp-ug-route]')?.innerText.includes('第10场'),label,{timeout:34000});
      console.log(label,(await route.innerText()).slice(0,130));
      if(label==='快速')assert.doesNotMatch(await route.innerText(),/种调整/);
      else{
        const text=await route.innerText();
        assert.match(text,/种调整/);
        assert.match(text,/多队重组/);
        assert.match(text,/揭晓后复算/);
        if(label==='极限')assert.match(text,/模型上限/);
      }
    }
    assert.equal(await p.evaluate(()=>goCount),0);assert.deepEqual(errors,[]);return;
  }
  if(mode==='hold226'){
    const note=await p.locator('[data-pcp-hold226]').innerText({timeout:3000});
    assert.match(note,/暂留 1号位/);assert.match(await route.innerText(),/已排 3 场/);
    assert.equal(await p.locator('[data-batch8=quick],[data-batch8=prepare]').count(),0);
    assert.equal(await p.evaluate(()=>goCount),0);assert.deepEqual(errors,[]);
    console.log('PASS hold first bay, no immediate dispatch',note);return
  }
  assert.match(await route.innerText(),/已排 10 场/);
  assert.match(await p.locator('[data-pcp-maximize] small').textContent(),/至尊晶洞/);
  assert.equal(await p.locator('[data-pcp-batch8]').count(),1);
  assert.match(await route.innerText(),/至尊晶洞/);
  const panel=p.locator('[data-pcp-batch8]'),button=p.locator('[data-batch8=prepare]');
  console.log(await panel.innerText());
  assert.match(await button.innerText(),/配好 4 队/);
  if(mode==='quick'||mode==='stale224'){
    const line=await panel.innerText();assert.match(line,/比较 24 种顺序/);
    const order=Array.from(line.matchAll(/([1-4])号/g),m=>Number(m[1])-1);
    assert.equal(order.length,4);
    await p.evaluate(()=>{
      document.addEventListener('click',e=>{
        const go=e.target.closest('[data-ug-go]');if(!go)return;
        const bay=+go.dataset.ugGo,card=go.closest('.ug-bay'),uids=mock.eventTeams['under:'+bay];
        const u=mock.under;
        u.n+=window.scenario==='stale224'?2:1;u.sent++;uids.forEach(uid=>u.used[uid]=1);
        u.slots.push({bay,theme:u.next[bay],from:+card.querySelector('select').value,end:Date.now()+3600000,mons:uids.map(uid=>mock.mons.find(m=>m.uid===uid))});
        card.className='ug-bay active';go.disabled=true;store161();window.dispatchEvent(new Event('storage'));
      });
    });
    await p.locator('[data-batch8=quick]').click({timeout:6000});
    if(mode==='stale224'){
      await p.waitForFunction(()=>document.querySelector('[data-pcp-batch8]')?.innerText.includes('派遣序号'),null,{timeout:35000});
      assert.equal(await p.evaluate(()=>goCount),1);assert.deepEqual(errors,[]);console.log('PASS changed sequence stops before second click');return
    }
    try{await p.waitForFunction(()=>goCount===4,null,{timeout:35000})}finally{console.log(await panel.innerText())}
    await p.waitForTimeout(1000);
    assert.deepEqual(await p.evaluate(()=>mock.under.slots.map(x=>x.bay)),order);
    assert.deepEqual(await p.evaluate(()=>[goCount,mock.under.sent,mock.under.n]),[4,4,9]);
    assert.deepEqual(errors,[]);console.log('PASS quick dispatch ordered receipts');return
  }
  if(mode==='clone')await panel.evaluate(n=>n.replaceWith(n.cloneNode(true)));
  if(mode==='duplicate'){
    await panel.evaluate(n=>{n.before(n.cloneNode(true));n.before(n.cloneNode(true))});
    await p.waitForTimeout(250);
    console.log('before',await button.count());
    assert.equal(await button.count(),1);
    await p.evaluate(()=>{
      const n=document.querySelector('[data-pcp-batch8]');
      for(let i=0;i<4;i++)n.before(n.cloneNode(true));
    });
    await p.waitForFunction(()=>document.querySelectorAll('[data-batch8=prepare]').length===1,null,{timeout:3000});
  }
  await button.last().click({timeout:5000});
  await p.waitForTimeout(200);
  console.log('after',await panel.count(),await panel.allInnerTexts());
  assert.equal(await panel.count(),1);
  assert((await button.count())<=1);

  for(let i=0;i<60;i++){
    await p.waitForTimeout(350);
    const note=await panel.innerText();
    if(i%5===0)console.log(note.slice(-110));
    if(note.includes('确认派出')||note.includes('按规划配好'))break;
  }
  const data=await p.evaluate(()=>({teams:JSON.parse(localStorage.getItem('gachamon-save-v1')).eventTeams,opens,moves,lock:JSON.parse(localStorage.getItem('pcp-wild-lock'))?.at}));
  console.log(data,await panel.innerText());
  if(mode==='near'||mode==='interrupt'||mode==='switch-account'){
    assert.equal(data.moves.length,mode==='interrupt'?1:0);
    assert.equal(await p.locator('[data-batch8=send]').count(),0);
    assert.equal(await p.evaluate(()=>goCount),0);
    if(mode==='switch-account')assert.equal(data.lock,undefined);else assert.equal(data.lock,9299);
    assert.deepEqual(errors,[]);return;
  }
  assert.equal(await panel.count(),1);
  assert.equal(await p.locator('[data-batch8=send]').count(),1);
  assert.equal(data.opens.length,4);
  const teams=[0,1,2,3].map(b=>data.teams['under:'+b]);
  assert(teams.every(row=>row?.length===3&&row.every(Boolean)));
  assert.equal(new Set(teams.flat()).size,12);
  assert.equal(data.moves.length,12);
  assert.match(await panel.innerText(),/确认派出 4 队/);
  if(process.argv[2]!=='none')assert.equal(data.lock,9299);
  assert.equal(await p.evaluate(()=>goCount),0);
  assert.deepEqual(errors,[]);
  if(mode==='duplicate'){
    await p.locator('[data-batch8=cancel]').click({timeout:5000});
    await button.waitFor({timeout:9000});
    assert.equal(await button.count(),1);
    await button.click({timeout:5000});
    await p.locator('[data-batch8=send]').waitFor({timeout:6000});
    assert.deepEqual(await p.evaluate(()=>[opens.length,moves.length,goCount]),[4,12,0]);
    assert.equal(await panel.count(),1);
    assert.deepEqual(errors,[]);
  }
  if(mode==='dispatch'||mode==='mixed216'){
    // Offline receipts only. The page route is fully intercepted above.
    await p.evaluate(()=>{
      window.departures216=[];
      document.addEventListener('click',e=>{
        const go=e.target.closest('[data-ug-go]');if(!go)return;
        const bay=+go.dataset.ugGo,card=go.closest('.ug-bay'),uids=mock.eventTeams['under:'+bay];
        const u=mock.under;
        u.sent++;uids.forEach(uid=>u.used[uid]=1);
        u.slots.push({bay,theme:u.next[bay],from:+card.querySelector('select').value,end:Date.now()+3600000,mons:uids.map(uid=>mock.mons.find(m=>m.uid===uid))});
        departures216.push([bay,performance.now()]);
        if(scenario==='mixed216'){
          const slot=u.slots.at(-1);
          if(u.sent===1){
            delete slot.theme;
            setTimeout(()=>{
              slot.theme=u.next[bay];window.receipt216=performance.now();
              store161();window.dispatchEvent(new Event('storage'));
            },900);
          }else if(u.sent===2)slot.theme='dark';
        }
        card.className='ug-bay active';go.disabled=true;store161();window.dispatchEvent(new Event('storage'));
      });
    });
    await p.locator('[data-batch8=send]').click({timeout:6000});
    if(mode==='mixed216'){
      await panel.filter({hasText:/已确认派出 1 队.*洞穴回执不符.*未自动重试/}).waitFor({timeout:20000});
      const data=await p.evaluate(()=>({sent:mock.under.sent,count:goCount,rows:departures216,receipt:receipt216,
        lock:JSON.parse(localStorage.getItem('pcp-wild-lock'))?.at,moves:moves.length}));
      assert.equal(data.sent,2);assert.equal(data.count,2);assert.equal(data.moves,12);
      assert.equal(data.rows.length,2);assert.notEqual(data.rows[0][0],data.rows[1][0]);
      assert(data.rows[1][1]-data.receipt>=1200,'settling interval starts after complete receipt');
      assert.equal(data.lock,9299);assert.deepEqual(errors,[]);
      assert.equal(await p.locator('[data-batch8=send],iframe').count(),0);
      console.log('PASS installed XPI late first cave, second cave mismatch, no third send or replay, lock retained');return;
    }
    try{await p.waitForFunction(()=>goCount===4,null,{timeout:20000})}finally{console.log(await panel.innerText())}
    await p.waitForTimeout(1000);
    assert.deepEqual(await p.evaluate(()=>[goCount,mock.under.sent,new Set(mock.under.slots.map(x=>x.bay)).size]),[4,4,4]);
    assert.match(await panel.innerText(),/已派出 4 队/);assert.deepEqual(errors,[]);
  }
 }finally{if(errors.length)console.error(errors.slice(0,3));connection?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
