'use strict';
// Exercise the native card and real solver in the local public game bundle.
// Only synthetic saves are used. Never dispatch a real team.
const assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
process.env.PCP_CLIENT||='0640';
const {selected}=require('./client673.cjs');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
function instrument(){
  const audit=window.ug739={jobs:[],settled:0,paints:0,saves:0,sends:0};
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-ug-go]'))audit.sends++},true);
  const post=Worker.prototype.postMessage,seen=new WeakSet();
  Worker.prototype.postMessage=function(msg,...args){
    if(msg?.jobs?.some(q=>q.job?.k==='ugday')){
      audit.jobs.push({teams:msg.snap?.eventTeams,fixed:msg.jobs.some(q=>q.job.fixed252)});
      if(!seen.has(this)){
        seen.add(this);
        this.addEventListener('message',({data})=>{
          if(data?.t!=='done'||data.tag!=='ugday')return;
          const r=audit.route=data.res;
          audit.settled++;
          if(!r?.route)audit.error=r?.err||'empty route';
        },true);
      }
    }
    return post.call(this,msg,...args);
  };
  window.observe739=scope=>new MutationObserver(list=>{
    if(list.some(x=>x.type==='childList'))audit.paints++;
  }).observe(scope,{childList:true,subtree:true});
  addEventListener('pcp-save-ready',()=>audit.saves++);
}

async function checkEdits(p){
  // Preparing fills the native slots and stops at explicit confirmation.
  // Cancelling preserves them for manual edits. No dispatch is allowed here.
  await p.locator('[data-pcp-batch8] [data-batch8=prepare]').click();
  await p.locator('[data-pcp-batch8] [data-batch8=send]').waitFor();
  await p.locator('[data-pcp-batch8] [data-batch8=cancel]').click();
  const key=await p.evaluate(()=>Object.keys(Game.S.eventTeams).find(k=>k.startsWith('under:')&&Game.S.eventTeams[k].length===3));
  assert(key,'at least one prepared team');
  const slot=p.locator('[data-ug-slot="'+key.split(':')[1]+'.0"]');
  const read=()=>p.evaluate(key=>({
    selected:Game.S.eventTeams[key],accepted:test633.live()?.eventTeams?.[key],
    jobs:ug739.jobs.map(j=>j.teams?.[key]),settled:ug739.settled,sent:Game.S.under.sent,sends:ug739.sends
  }),key);
  const finalSave=()=>p.waitForFunction(key=>test633.ready()&&
    JSON.stringify(test633.live()?.eventTeams?.[key])===JSON.stringify(Game.S.eventTeams[key]),key);
  await finalSave();
  for(const delay of [0,110]){
    const before=await read();
    assert.equal(before.selected.length,3);
    await slot.click();
    const picker=p.locator('#evt-pick.open');
    await picker.waitFor();
    await picker.locator('#evt-team > .slot').first().click();
    if(delay)await p.waitForTimeout(delay);
    const cell=picker.locator('#evt-pc .pc-cell:not(.off):not(.selected):not(.busy)').first();
    await cell.click();
    if(delay)await p.waitForTimeout(delay);
    const expected=await picker.locator('#evt-team > .slot').evaluateAll(ns=>ns.map(n=>n.dataset.uid));
    assert.equal(new Set(expected).size,3);assert(expected.every(Boolean));
    assert.notDeepEqual(expected,before.selected);
    await picker.locator('[data-evt-close]').first().click();
    await picker.waitFor({state:'hidden'});
    await finalSave();
    await p.waitForFunction(n=>ug739.settled>n,before.settled);
    await p.waitForTimeout(300);
    const after=await read();
    const posted=after.jobs.slice(before.jobs.length);
    console.log('edit',delay,'ms',JSON.stringify({expected,accepted:after.accepted,posted,completed:after.settled-before.settled}));
    assert.deepEqual(after.selected,expected);
    assert.deepEqual(after.accepted,expected);
    assert.deepEqual(posted,[expected],'only the final roster can start a worker');
    assert.equal(after.settled,before.settled+1);
    assert.equal(after.sends,0);
    assert.equal(after.sent,before.sent);
  }
}
async function native(browser,editing=false){
  const p=await open(browser,390,844);
  p.setDefaultTimeout(30000);
  try{
    await p.evaluate(instrument);
    await p.evaluate(({hash,build,editing})=>{
      const a=client633,G=a.Game,S=G.S;
      if(!a.CONFIG.SOLO||a.Cloud.eggServer!==false||window.BUILD!==build)throw Error('requires the selected 0.6.40 family build');
      const script=document.createElement('script');script.type='application/json';script.src='/bundle/app.'+hash+'.js';document.head.append(script);
      S.eventTeams={};S.under.sent=editing?8:7;S.under.n=2;
      S.mons.forEach((m,i)=>Object.assign(m,{level:i<10?1:98,rank:i<10?0:3,xp:0}));
      Object.assign(S.mons[10],{level:98,id:493,reg:'sinnoh'});
      Object.assign(S.mons[11],{level:98,id:49302,reg:'sinnoh'});
      void a.Adventure.state;
      a.Cloud.friends.test?.([]);window.Cloud={friends:{list:[],loaded:true,isTest:true}};
      window.Game=G;
      window.screen633='underground';
      document.querySelector('#screen-raid').classList.remove('active');
      document.querySelector('#screen-underground').classList.add('active');
      a.App.refresh=()=>a.Screens.underground.render();
      a.Screens.underground.enter();a.Screens.underground.render();
      G.save();observe739(document.querySelector('#ug-root'));
    },{hash:selected.hash.slice(0,10),build:selected.build,editing});
    await inject(p,s=>s.replace('function publishSnapshot(force=false){','window.publish739=()=>publishSnapshot(true);function publishSnapshot(force=false){')
      .replace('window.test633={',`window.test633={
      live:()=>undergroundSnap106(snapshot20()),
      publish:()=>{publish739();return store633.pcpSnap},
    `));
    const toggle=p.locator('[data-pcp-ug-toggle]');
    await toggle.waitFor();
    // With two trips left the native card warms the route without a click.
    if(!editing&&!await p.evaluate(()=>ug739.jobs.length))await toggle.click();
    await p.waitForFunction(()=>ug739.settled>0);
    await p.waitForTimeout(500);
    if(editing){
      assert.deepEqual(await p.evaluate(()=>[Game.S.under.sent,ug739.jobs.length,ug739.settled]),[8,1,1]);
      await checkEdits(p);assert.deepEqual(p.errors,[]);return;
    }
    const samples=[],measure=async label=>{
      const [snapshot,sample]=await p.evaluate(label=>{
        const s=test633.live(),r=PCP.ugRoster(s),a=ug739,route=a.route,published=test633.publish();
        const sample={label,count:a.jobs.length,settled:a.settled,paints:a.paints,saves:a.saves,sends:a.sends,
          mode:!!s.localUnder689,ready:r.matches({res:route,tag:'ugday'},'ugday'),
          review:r.review739({res:route,tag:'ugday'},true),recheck:!!document.querySelector('[data-ug-recheck739]:not([hidden])'),
          prepare:!!document.querySelector('[data-batch8=prepare]:enabled'),checked:route?.search?.checkedXp689?.length,rosterChanged:a.stamp!==r.stamp(),xpChanged:a.xp!==r.fixedStamp646(),
          changed:a.csig!==published._calcSig,slots:s.under.slots.length,route:route?.plan?.length,
          quick:!!document.querySelector('[data-batch8=quick]:enabled'),active:document.querySelector('[data-pcp-ug-toggle]')?.textContent,error:a.error};
        a.csig=published._calcSig;a.stamp=r.stamp();a.xp=r.fixedStamp646();
        return [published,sample];
      },label);
      assert(snapshot?.client640&&snapshot._sig&&snapshot._calcSig);
      if(label!=='rechecked')samples.push([label,snapshot]);
      console.log('native',JSON.stringify(sample));
      return sample;
    };
    const first=await measure('initial');
    assert.equal(first.count,1);assert.equal(first.mode,true);
    const uid=await p.evaluate(()=>ug739.route.plan.flatMap(r=>r.team).find(u=>client633.Game.getMon(u)?.level===98&&ug739.route.search?.checkedXp689?.some(([v])=>v===u)));
    assert(uid,'must exercise a simulated actor');
    const feed=async label=>{
      const saves=await p.evaluate(async({label,uid})=>{
        const G=client633.Game,S=G.S,m=S.mons.find(x=>x.uid===uid),n=ug739.saves;
        if(label==='outside'){
          const skip=S.mons.find(m=>!ug739.route.search.checkedXp689.some(([u])=>m.uid===u));
          if(!skip)throw Error('need one member outside all evaluated teams');
          skip.xp++;
        }
        if(label==='money'){S.money=(S.money||0)+30;S.stats.battles++}
        if(label.startsWith('xp')){m.xp++;S.stats.battles++;S.money=(S.money||0)+30}
        if(label==='level'){m.level=99;m.xp=0}
        if(label==='rank')m.rank++;
        if(label==='max'){m.level=100;m.xp=0}
        if(label==='switch')S.eventTeams['under:0']=['m0','m1','m2'];
        const U=client633.Underground;
        if(label==='dispatch'){
          const row=ug739.route.plan[0],receipt=await U.send(row.team,row.bay,row.start||1);
          if(!receipt?.id)throw Error(receipt?.error||'dispatch failed');
          ug739.out=receipt.id;
        }
        if(label==='collect'){
          U.recall(ug739.out);U.collect(ug739.out);
          if(S.under.slots.length)throw Error('collect failed');
        }
        if(label==='oldDay')S.under.day=PCP.ugDate(Date.now()-86400000);
        if(label==='newDay')U.today();
        G.save();test633.refresh();return n;
      },{label,uid});
      await p.waitForFunction(n=>ug739.saves>n,saves);
      await p.waitForTimeout(650);
      if(label==='newDay'&&await toggle.textContent()==='计算配队'){
        const n=await p.evaluate(()=>ug739.jobs.length);
        await toggle.click();await p.waitForFunction(n=>ug739.jobs.length>n,n);
      }
      await p.waitForFunction(()=>ug739.settled===ug739.jobs.length);
      await p.waitForTimeout(200);
      return measure(label);
    };
    const rows=[first];
    for(const label of ['money','outside','xp','xpAgain','level','rank','max','switch','dispatch','collect','oldDay','newDay']){
      const latest=await feed(label);rows.push(latest);
      if(label==='level'){
        await p.locator('[data-ug-recheck739]').click({timeout:4000});
        await p.waitForFunction(n=>ug739.settled>n,latest.settled);
        await p.waitForFunction(()=>!!document.querySelector('[data-batch8=prepare]:enabled'));
        rows.push(await measure('rechecked'));
      }
    }
    assert.deepEqual(p.errors,[]);
    return {rows,samples};
  }finally{await p.close()}
}

async function panel(browser,samples){
  const fs=require('node:fs'),path=require('node:path'),origin='https://planner.test';
  const p=await browser.newPage({serviceWorkers:'block'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  try{
    await p.route('**/*',route=>{
      const u=new URL(route.request().url()),file=path.join(__dirname,'../chrome',u.pathname);
      if(u.origin===origin&&/^\/(?:data\/)?[\w.-]+\.(?:js|css|html|json)$/.test(u.pathname)&&fs.existsSync(file))
        return route.fulfill({path:file});
      return route.abort();
    });
    await p.addInitScript(instrument);
    await p.addInitScript(()=>{
      const store={};
      window.chrome={runtime:{getURL:u=>location.origin+'/'+u,onMessage:{addListener(){}},sendMessage:(m,cb)=>cb?.({})},
        storage:{local:{get:(k,cb)=>cb?.(Object.fromEntries([].concat(k||[]).map(v=>[v,store[v]]))),
          set:(data,cb)=>{Object.assign(store,data);cb?.()},remove:(k,cb)=>cb?.()},onChanged:{addListener(){}}}};
    });
    await p.goto(origin+'/planner.html');
    await p.waitForFunction(()=>!!window.PCP_APP?.setSnap);
    await p.evaluate(()=>observe739(document.querySelector('#main')));
    const rows=[];
    for(const [label,s] of samples){
      await p.evaluate(s=>{s.readAt=Date.now();window.current739=s;PCP_APP.setSnap(s,'live572')},s);
      if(label==='initial'){
        await p.getByRole('button',{name:'地下派遣',exact:true}).click();
        await p.waitForFunction(()=>ug739.jobs.length>0);
      }
      await p.waitForTimeout(550);
      await p.waitForFunction(()=>!PCP_CACHE.progress().running);
      const inspect=label=>p.evaluate(label=>{
        const a=ug739,K=PCP_CACHE,k=K.byTag.ugday,entry=K.byKey[k],s=current739,r=PCP.ugRoster(s);
        const button=document.querySelector('[data-ug-previous739] [data-ug-recheck739]');
        const sample={label,count:a.jobs.length,settled:a.settled,paints:a.paints,keyChanged:a.key!==k,fixed:a.jobs.at(-1)?.fixed,
          cached:!!entry,ready:r.matches(entry,'ugday'),review:r.review739(entry,!!a.jobs.at(-1)?.fixed),
          recheck:!!(button&&!button.hidden&&!button.disabled&&button.getClientRects().length),error:a.error||K.failed,stale:!!entry?.stale,
          deferred:!!document.querySelector('#stamp')?.dataset.deferred572};
        a.key=k;return sample;
      },label);
      const info=await inspect(label);
      console.log('panel',JSON.stringify(info));rows.push(info);
      if(label==='level'){
        const recalc=p.locator('[data-ug-previous739] [data-ug-recheck739]');
        await recalc.click({timeout:4000});
        await p.waitForFunction(n=>ug739.settled>n&&!PCP_CACHE.progress().running,info.settled);
        rows.push(await inspect('rechecked'));
      }
    }
    assert.deepEqual(errors,[]);
    return rows;
  }finally{await p.close()}
}

function verify(rows,native){
  const history=new Set(['xp','xpAgain','level']);
  let expected=0;
  for(const row of rows){
    const {label}=row;
    const reason=(native?'native ':'panel ')+label+' '+JSON.stringify(row);
    if(!['money','outside','xp','xpAgain','level','oldDay'].includes(label))expected++;
    assert.equal(row.count,expected,reason);
    assert.equal(row.settled,expected,reason);
    assert(!row.error,reason);
    if(label==='oldDay'){
      assert(!row.ready&&!row.review&&!row.quick&&!row.prepare,reason);
      continue;
    }
    if(history.has(label)){
      assert(!row.ready&&row.review,reason);
      if(native){
        assert(row.recheck&&!row.prepare&&!row.quick,reason);
        assert.equal(row.active,'路线详情',reason);
      }else assert(row.cached&&!row.keyChanged&&!row.stale,reason);
    }else{
      assert(row.ready,reason);
      if(!native)assert(!row.deferred,reason);
    }
    if(!native){
      if(history.has(label))assert(row.recheck,reason);
      if(['money','outside','rechecked'].includes(label))assert(!row.recheck,reason);
      if(label==='xpAgain')assert.equal(row.paints,rows.find(r=>r.label==='xp').paints,reason);
    }
    if(native){
      assert.equal(row.sends,0,reason);
      if(label==='dispatch'||label==='collect')assert.equal(row.slots,Number(label==='dispatch'),reason);
      if(label==='outside')assert(row.xpChanged&&!row.rosterChanged,reason);
      if(label==='rechecked')assert(row.prepare,reason);
    }
  }
  console.log('PASS',native?'native':'panel',expected,'completed routes, no XP or level retries, milestones and daily reset');
}
(async()=>{
  const browser=await play[process.argv[2]||'chromium'].launch({headless:true});
  try{
    await native(browser,true);
    const {rows,samples}=await native(browser),report=await panel(browser,samples);
    verify(rows,true);verify(report,false);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
