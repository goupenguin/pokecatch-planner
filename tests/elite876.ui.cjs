'use strict';
// Exercise the real earnings worker and the editable calculator with synthetic
// teams only. PCP_ELITE_PACKED also runs both extensions and the userscript.
const assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const game='https://pokecatch-online.app/',panel='https://planner.test/';
const root=path.resolve(__dirname,'..'),shots=process.env.PCP_QA_876;
const files={chromium:'pcplanner-chrome.zip',firefox:'pcplanner-firefox-android-nightly.xpi'};
async function exercise(browser,dir,script){
  const engine=browser.browserType().name(),label=engine+(script?'-script':process.env.PCP_ELITE_PACKED?'-ext':'');
  const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',hasTouch:true});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>{
    const u=new URL(r.request().url()),rel=u.pathname.slice(1);
    if(script&&u.href===game)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><div id="app"></div>'});
    if(!script&&u.origin===new URL(panel).origin&&/^(?:data\/)?[\w.-]+$/.test(rel)&&fs.existsSync(path.join(dir,rel)))return r.fulfill({path:path.join(dir,rel)});
    if(r.request().resourceType()==='image')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><circle cx="18" cy="18" r="13" fill="#82bebb"/></svg>'});
    return r.abort();
  });
  await ctx.addInitScript(()=>{
    window.writes876=0;window.jobs876=0;window.queue876=[];
    const put=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(k==='gachamon-save-v1')writes876++;return put.call(this,k,v)};

  });
  let f=p;
  const shot=async name=>{if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,'elite876-'+label+'-'+name+'.png')})}};
  try{
    if(script){
      await p.goto(game);await p.addScriptTag({path:path.join(root,'pcplanner.user.js')});
      await p.locator('[data-pcp=btn]').evaluate(b=>b.click());
      f=await (await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
    }else{
      await p.addInitScript(version=>{
        const store={};
        window.chrome=window.browser={runtime:{getURL:k=>location.origin+'/'+k,getManifest:()=>({version}),
          onMessage:{addListener(){}},sendMessage:async()=>({})},storage:{local:{get:async()=>store,set:async v=>Object.assign(store,v),remove:async()=>{}},onChanged:{addListener(){}}}};
      },JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).version);
      await p.goto(panel+'planner.html');
    }
    await f.waitForFunction(()=>!!window.PCP_APP?.data()?.species);

    await f.evaluate(()=>{
      // The userscript uses a proxy Worker. Count the view's outgoing jobs
      // at the common boundary so iframe and native Worker cases match.
      const mount=PCElite876.mount;
      PCElite876.mount=(node,ctx)=>mount(node,{...ctx,spawn(){
        const worker=ctx.spawn(),post=worker.postMessage.bind(worker);
        worker.postMessage=(m,...rest)=>{
          if(m?.t==='elite876'){jobs876++;queue876.push(m.cell.key)}
          return post(m,...rest);
        };
        return worker;
      }});
      const ids=[6,9,25,65,68,94,130,143,144,145,149,150,196,212,248,257,260,282,373,376,445,448,461,635,658,700];
      const mons=ids.map((id,i)=>({uid:'demo'+i,id,level:100,rank:5,reg:'kanto'}));
      const raw={mons,trainer:{id:'fixture876',since:1},adv:{badges:['Forêt','Maître'],unlocked:102,chapter:101},
        team:mons.slice(0,6).map(m=>m.uid),dex:Object.fromEntries(ids.map(id=>[id,{caught:1}])),items:{},
        elite:{144:{t:2,r:{t:2},got:{1:'gem',2:'gem'}}},eliteLeague:{kanto:{t:2,gems:{1:'ice',2:null}}},
        under:{slots:[],gems:{'flying:3':7}}};
      const snap=PCP.slim(raw,{client640:true,client641:true});
      window.sample876=snap;
      window.send876=(patch={},src='manual')=>PCP_APP.setSnap({...structuredClone(snap),...patch,readAt:Date.now()},src);
      send876();
    });
    const loc=s=>f.locator(s),field=s=>loc('[name='+s+'876]'),act=s=>loc('#elite876 [data-ea='+s+']');
    const enter=async()=>{await loc('.battle699 [data-t=elite876]').click();await loc('#elite876 .earn-top').waitFor()};
    const target=id=>loc('[data-target="'+id+'"]'),cell=(id,t)=>target(id).locator('.earn-grid [data-val="'+id+'/'+t+'"]');
    const idle=async()=>{await act('stop').waitFor({state:'hidden',timeout:30000})};
    const jobs=()=>f.evaluate(()=>jobs876);
    await loc('#tabs [data-t=raids]').click();await enter();
    assert.match(await loc('#elite876 [data-earned]').innerText(),/已领 3\s*\/\s*370/);
    assert.match(await loc('.earn-caption').innerText(),/74 个目标/);
    assert.equal(await jobs(),0);
    const size=async(width,height,name)=>{
      await p.setViewportSize({width,height});
      await f.waitForTimeout(120);
      const bad=await f.evaluate(()=>{
        const max=document.documentElement.clientWidth,errors=[];
        for(const e of document.querySelectorAll('#elite876 .earn-row,#elite876 button,#elite876 select,.battle699 button')){
          if(!e.offsetWidth)continue;
          const r=e.getBoundingClientRect();
          if(r.left<-.51||r.right>max+.51||e.scrollWidth>e.clientWidth+2)
            errors.push([e.tagName,e.className,e.textContent.slice(0,45),r.x,r.right,max,e.scrollWidth-e.clientWidth]);
        }
        return errors.slice(0,6);
      });
      await shot(name+'-'+width);
      assert.deepEqual(bad,[]);
    };
    for(const [w,h] of [[1280,800],[820,1180],[390,844],[348,540]])await size(w,h,'home');
    await p.setViewportSize({width:390,height:844});
    await cell(144,3).click();assert.match(await loc('.earn-detail').innerText(),/飞行传说宝石/);
    assert.match(await loc('.earn-detail').innerText(),/库存 7/);
    const begin=Date.now();
    await act('one').click();await idle();
    await loc('.earn-rate').waitFor();
    const cold=Date.now()-begin;
    const sample=await loc('.earn-rate').innerText();
    assert.match(sample,/\d+ 胜 \/ \d+ 负/);
    assert.equal(await loc('.earn-team>div').count(),6);
    await loc('.earn-detail').scrollIntoViewIfNeeded();
    for(const [w,h] of [[390,844],[820,1180],[1280,800]])await size(w,h,'team');
    await act('open').click();await loc('#bc584-res-host .bc584-win').waitFor();
    const calc=await f.evaluate(()=>{const {bid,mode,samples,lastResult}=PCBossCalc584._state;return [bid,mode,samples,lastResult.wins]});
    assert.deepEqual(calc,[144,'elite3',400,parseInt(sample)]);
    await enter();assert.equal(await jobs(),1);
    await field('query').fill('急冻鸟');
    await act('run').click();await idle();
    assert.equal(await jobs(),4);
    assert.ok(await act('run').isDisabled());
    for(const threshold of ['0','0.9','1','0.8'])await field('criterion').selectOption(threshold);
    await f.evaluate(()=>send876({battles:999,money:1000}));
    await f.waitForTimeout(250);
    assert.equal(await jobs(),4);
    assert.ok(await act('run').isDisabled());
    await field('criterion').selectOption('0');
    await loc('.earn-metrics [data-val=gain]').click();
    assert.match(await target(144).locator('.earn-note').innerText(),/飞行传说宝石/);
    await field('criterion').selectOption('0.8');
    await field('filter').selectOption('todo');
    await field('query').fill('急冻鸟');
    await field('samples').selectOption('4000');
    if(!await loc('.earn-detail').count())await cell(144,3).click();
    await act('one').click();await idle();
    const deep=await loc('.earn-rate').innerText();
    const parts=deep.match(/\d+/g);assert.equal(+parts[0]+ +parts[1],4000);
    await field('samples').selectOption('400');
    assert.ok(await act('one').isDisabled());
    await field('query').fill('');
    await loc('.earn-metrics [data-val=pending]').click();
    assert.equal(await target('kanto').count(),1);
    await cell('kanto',2).click();assert.match(await loc('.earn-detail').innerText(),/可选属性/);
    await cell('kanto',3).click();await act('one').click();await idle();
    assert.match(await loc('.earn-rate').innerText(),/整轮约/);
    await act('open').click();await loc('#tier89').waitFor();assert.equal(await loc('#tier89').inputValue(),'3');
    await enter();
    await field('filter').selectOption('all');
    await act('preview').click();await act('stop').click();
    const count=await jobs();await f.waitForTimeout(300);
    assert.equal(await jobs(),count);
    await field('query').fill('闪电鸟');
    await act('run').click();await idle();
    assert.ok(await act('run').isDisabled());
    const resumed=await jobs();
    await loc('.battle699 [data-t=bosses]').click();await enter();
    assert.equal(await jobs(),resumed);
    assert.ok(await act('run').isDisabled());
    await field('query').fill('');
    await field('filter').selectOption('todo');
    await f.evaluate(()=>{
      const {elite,elite876}=structuredClone(sample876);
      elite[144].t=5;elite[144].cx={caught:true};
      elite876.got[144]=['g','g','g','g','f'];
      send876({elite,elite876,dexShiny:[144]});
    });
    await act('fold').waitFor();
    assert.equal(await target(144).count(),0);
    assert.match(await loc('.earn-caption').innerText(),/73 个目标/);
    await act('fold').click();assert.match(await loc('.earn-caption').innerText(),/74 个目标/);
    await field('query').fill('急冻鸟');
    assert.match(await target(144).innerText(),/已登记/);
    await f.evaluate(()=>send876());
    await act('fold').waitFor({state:'hidden'});
    await field('query').fill('水流卡带');
    await target(649).locator('[data-val="64901/6"]').first().click();
    assert.match(await loc('.earn-detail').innerText(),/先捕获本体异色/);
    await act('one').click();await idle();
    assert.equal(await loc('.earn-team>div').count(),6);
    await f.evaluate(()=>send876({seed:{id:'other876',since:2},elite:{},elite876:{got:{},forms:[],items:[],league:{}}}));
    await f.waitForFunction(()=>document.querySelector('#elite876 [data-earned]')?.innerText.includes('已领 0'));
    assert.equal(await loc('.earn-grid .pass,.earn-grid .miss').count(),0);
    assert.equal(await field('query').inputValue(),'');
    await f.evaluate(()=>send876());await f.waitForFunction(()=>document.querySelector('#elite876 [data-earned]')?.innerText.includes('已领 3'));
    assert.match(await cell(144,3).innerText(),/%/);
    await f.evaluate(()=>send876({under:{slots:[{mons:['demo2']}],shown:[],gems:{}}}));
    await f.waitForFunction(()=>!document.querySelector('#elite876 .earn-grid .pass,#elite876 .earn-grid .miss'));
    // A preset with one legal friend must survive the transfer to hand editing.
    await f.evaluate(()=>{
      const mons=sample876.mons.filter(m=>[6,9,65,68,94].includes(m.i)),uid='f:sample:6';
      window.loan876={mons,eventTeams:{'zone:144':[...mons.map(m=>m.u),uid]},
        zoneCopies507:{day:PCP.ugDate(),copies:{[PCP.inputHash(uid)]:{i:149,l:100,r:5,s:1,sb:10,statMult:1.03}}}};
      send876(loan876);
    });
    await field('query').fill('急冻鸟');await cell(144,3).click();
    await act('one').click();await idle();
    await loc('.earn-rate').waitFor();
    const loanSample=parseInt(await loc('.earn-rate').innerText());
    assert.match(await loc('.earn-team').innerText(),/借入/);
    assert.equal(await loc('.earn-team>div').count(),6);
    await act('open').click();await loc('#bc584-res-host .bc584-win').waitFor();
    assert.deepEqual(await f.evaluate(()=>{const s=PCBossCalc584._state;return [s.slots.filter(m=>m?.borrowed).length,s.lastResult.wins]}),[1,loanSample]);
    await enter();await f.evaluate(()=>send876({...loan876,zoneCopies507:{...loan876.zoneCopies507,day:'2000-01-01'}}));
    await f.waitForFunction(()=>!document.querySelector('#elite876 .earn-grid .pass,#elite876 .earn-grid .miss'));
    await field('query').fill('急冻鸟');await cell(144,3).click();
    await act('one').click();await idle();
    assert.match(await loc('.earn-warn').innerText(),/六只/);
    assert.equal(await loc('.earn-team').count(),0);
    if(process.env.PCP_SWEEP_876){
      await f.evaluate(()=>send876({eventTeams:{'zone:144':[]},elite:{},league89:{tiers:{}},elite876:{got:{},items:[],forms:[],league:{}}}));
      // Wait for the new progress to be painted. If started against an old
      // loan, the in-flight queue is correctly stopped on replacement.
      await f.waitForFunction(()=>document.querySelector('#elite876 [data-earned]')?.innerText.includes('已领 0')&&
        !document.querySelector('#elite876 .earn-warn'));
      await field('query').fill('');await field('filter').selectOption('all');
      await field('samples').selectOption('400');
      const i=await jobs(),start=Date.now();
      await act('preview').click();
      await act('stop').waitFor({state:'hidden',timeout:480000});
      const queue=await f.evaluate(i=>queue876.slice(i),i);
      assert.equal(queue.length,445);assert.equal(new Set(queue).size,445);
      assert.ok(await act('preview').isDisabled());
      assert.match(await loc('.earn-progress').innerText(),/已测 445 关/);
      await f.waitForTimeout(650);
      const persisted=await f.evaluate(()=>JSON.parse(localStorage.getItem('pcp-finished94')).some(([k,r])=>k.startsWith('earn')&&r.length===445));
      assert.equal(persisted,true);
      console.log('full queue',label,Date.now()-start,'ms',queue.length,'cached');
      // Verify the local cache is readable after a fresh mount, with no
      // dependency on the old page's in-memory result map.
      await f.evaluate(()=>{PCElite876.reset();send876({eventTeams:{'zone:144':[]},elite:{},league89:{tiers:{}},elite876:{got:{},items:[],forms:[],league:{}}})});
      await f.waitForFunction(()=>document.querySelector('.earn-progress')?.innerText.includes('已测 445 关'));
      assert.ok(await act('preview').isDisabled());
      assert.equal(await jobs(),i+445);
    }
    assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>writes876),0);
    console.log('PASS ELITE876',label,'cold ms',cold,'Articuno 3',sample,'deep',deep,'jobs',await jobs());
  }catch(e){
    await shot('failure').catch(()=>{});
    console.error(label,errors.slice(0,3),await f.locator('#main').innerText({timeout:1500}).then(t=>t.slice(0,650),()=>''));throw e;
  }finally{await ctx.close()}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:Object.keys(files)){
    const packed=!!process.env.PCP_ELITE_PACKED,dir=packed?fs.mkdtempSync(path.join(os.tmpdir(),'pcp-elite876-')):path.join(root,'chrome');
    try{
      if(packed)execFileSync('python',['-m','zipfile','-e',path.join(root,files[engine]),dir],{windowsHide:true});
      const b=await play[engine].launch({headless:true});
      try{await exercise(b,dir,false);if(packed)await exercise(b,dir,true)}finally{await b.close()}
    }finally{if(packed)fs.rmSync(dir,{recursive:true,force:true})}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
