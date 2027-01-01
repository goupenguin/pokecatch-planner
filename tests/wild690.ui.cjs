'use strict';
// Offline planner, synthetic trainer. No game state is loaded or saved.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
const root=path.resolve(process.env.PCP_PANEL690||'chrome'),manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
const stamp=Date.UTC(2026,11,28,2);
async function openWild(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:shots?2:1,hasTouch:width<1000,timezoneId:'Asia/Shanghai'});
  page.setDefaultTimeout(5500);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(stamp);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=path.join(root,u.pathname);
    if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
    if(process.env.PCP_ICONS690==='1'&&u.origin==='https://pokecatch-online.app'&&/^\/assets\/pokemon\/(?:shiny\/)?\d+\.png$/.test(u.pathname))return r.continue();
    return r.abort();
  });
  await page.addInitScript(version=>{
    const store=window.testStore={};window.storageListeners690=[];
    const write=Storage.prototype.setItem;
    window.saveWrites=0;
    Storage.prototype.setItem=function(k,v){if(k==='gachamon-save-v1')throw new Error('attempted save write '+(++saveWrites));return write.call(this,k,v)};
    window.browser={runtime:{id:'offline',getManifest:()=>({version}),getURL:p=>location.origin+'/'+p,sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{local:{get:async()=>store,set:async m=>Object.assign(store,m),remove:async()=>{}},onChanged:{addListener(f){storageListeners690.push(f)}}}};
  },manifest.version);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.capture&&PCP_APP.data().endgame565);
  const fixture=scenario=>page.evaluate(fixture690,scenario);
  const loc=s=>page.locator(s).first(),tap=s=>loc(s)[width<1000?'tap':'click']();
  return {page,errors,fixture,loc,tap};
}
function fixture690(scenario){
    const now=Date.now(),all=Object.keys(PCP_APP.data().species.sp).map(Number);
    const s=PCP.slim({trainer:{since:42,id:'offline'},adv:{chapter:0,unlocked:101,node:0,nodes:[{type:'wild',name:'Route 1'}]},
      mons:[{id:80,uid:1,level:63,rank:3},{id:123,uid:2,shiny:true,rank:0,level:32}],team:[1],wildN:5005,mega:{},elite:{}},{});
    Object.assign(s,{seed:{id:'offline',since:42},wildN:5005,wildGifts:{},buffs:{},dexCaught:[],dexShiny:all,
      rst:{ch:0,node:0,nodes:[{type:'wild',name:'Route 1'}]},capture505:{on:true,shiny:true,open:Object.keys(PCP_APP.data().species.regions)}});
    if(scenario==='new'||scenario==='other')s.dexShiny=[123];
    if(scenario==='other')s.seed={id:'other',since:53};
    if(scenario==='full')s.capture505.full=true;
    if(scenario==='off')s.capture505.on=false;
    if(scenario==='candy'){
      const W=PCP_APP.data().wild;
      s.seed={since:651,id:498};s.dexCaught=all;s.dexShiny=all.slice(0,260);
      s.mons=all.slice(0,260).flatMap(i=>[0,1].map(k=>({i,s:1,u:i*2+k,l:k?100:12,r:0})));
      const R=PCP.mkRoll(W.key,s.seed.since,s.seed.id);
      for(let n=200;n<200000;n++)if(R('wild',n,0)<PCP.wildRate(W.shinyRate,true,1)&&PCP.wildOrdinalInfo556(R,n).need>=.93){s.wildN=n-80;break}
    }
    s.wildPace={owner:PCP.ugOwner(s),at:now,ms:2000,n:s.wildN};
    window.current690=s;PCP_APP.setSnap(s,'manual');
}
module.exports=openWild;
module.exports.fixture690=fixture690;
async function run(browser,width,height){
  const {page,errors,fixture,loc,tap}=await openWild(browser,width,height);
  const shot=async name=>{
    if(!shots)return;
    fs.mkdirSync(shots,{recursive:true});
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForTimeout(180);
    if(process.env.PCP_ICONS690==='1')await page.waitForFunction(()=>[...document.querySelectorAll('.ws-pick img')].every(n=>n.complete),null,{timeout:6000}).catch(()=>{});
    await page.screenshot({path:path.join(shots,'wild690-'+engine+'-'+width+'-'+name+'.png')});
  };
  const inspect=async(name,first=false)=>{
    const read=()=>page.evaluate(()=>{
      const card=document.getElementById('wildcard');
      const rect=b=>{const r=b.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
      const controls=[...card.querySelectorAll('button,summary,select,input')].filter(b=>b.offsetWidth&&b.offsetHeight&&
        (!b.closest('details:not([open])')||b.matches('summary')&&!b.parentElement.parentElement.closest('details:not([open])')));
      const buttons=controls.filter(b=>b.tagName!=='SUMMARY'&&b.closest('.ws-head,.ws-tools,.ws-pick'));
      const box=buttons.map(rect);
      const overlaps=box.some(([x,y,w,h],i)=>box.slice(i+1).some(([l,t,a,b])=>l<x+w-1&&l+a>x+1&&t<y+h-1&&t+b>y+1));
      const lead=card.querySelector('.ws-lead [data-wq-add]'),r=lead?.getBoundingClientRect();
      const clear=!!r&&lead.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      return {over:Math.max(document.documentElement.scrollWidth-innerWidth,card.scrollWidth-card.clientWidth),
        overlaps,bounds:box,clear,leadBottom:r?.bottom,controls:controls.filter(b=>b.compareDocumentPosition(lead||card)&4).length};
    });
    const a=await read();assert(a.over<=1&&!a.overlaps,name+' '+JSON.stringify(a));
    if(first){
      assert(a.leadBottom<height&&a.clear,name+': first booking is visible and unobstructed');
      assert(a.controls<=13,name+' '+JSON.stringify(a));
      await page.waitForTimeout(220);assert.deepEqual(await read(),a,name+': stable positions');
      console.log(engine,width,name,'lead bottom',a.leadBottom.toFixed(0),'controls before booking',a.controls);
    }
  };
  try{
    await fixture('keep');await tap('[data-t=wild]:visible');
    const lead='.ws-lead[data-wid="628"]',row='.wq-row.active',filter='[data-ws-toggle="ws-filter"]';
    await loc(lead).waitFor();
    assert.equal(await page.locator('.ws-alt .ws-pick').count()<=2,true);
    assert.match(await loc(lead).innerText(),/勇士雄鹰.*补回强力异色/s);
    assert.match(await loc(lead).innerText(),/低捕获率.*种族值 510/s);
    assert.match(await loc(lead).innerText(),/还差 30 只.*10:01:00/);
    await inspect('keep',true);await shot('keep');
    assert.equal(await loc('#wild-owned').inputValue(),'smart');
    await page.fill('#wild-search','飞天螳螂');await loc('.wild-grid [data-wid="123"] [data-wq-add]').waitFor();
    const text=await loc('.wild-grid [data-wid="123"]').innerText();
    const current=await page.evaluate(()=>{
      const table=PCP_APP.data().endgame565;
      return [['candy','糖厂'],['bloc','方块'],['ug','地下']].filter(([kind])=>
        Object.values(table[kind]).some(team=>team.some(([id,shiny])=>shiny&&[123,212,72121].includes(id))))
        .map(([,label])=>label);
    });
    assert.match(text,/已有/);
    if(current.length)assert.ok(text.includes(current.join('、')+'毕业队'),text);
    else{assert.doesNotMatch(text,/毕业队/);assert.match(text,/可进化为 Mega/)}
    await page.fill('#wild-search','');await loc(lead).waitFor();
    await tap('[data-ws-gap]');await loc('.ws-links [role=status]').waitFor();
    await tap(lead+' summary');assert.match(await loc(lead).innerText(),/预计能抓到|预计可抓|预判命中/);
    await tap(lead+' summary');
    await tap('[data-hunt-priority="auto"]');await loc('[data-hunt-priority="auto"][aria-pressed=true]').waitFor();
    assert(await page.evaluate(()=>PCP.autoPref(testStore.pcpWildLockQueue,current690).autoPriority441));
    await tap(lead+' [data-wq-add]');await loc(row).waitFor();
    const queued=()=>page.evaluate(()=>testStore.pcpWildLockQueue.items);
    const [item]=await queued();assert.equal(item.at,5034);assert.equal(item.formId,628);assert(item.requireCatch505&&!item.smart690);
    assert.match(await loc('.ws-period button').innerText(),/✓/);await inspect('booked');await shot('booked');
    await tap(row+' [data-wq-open]');await loc('[data-wq-back]').waitFor();
    await tap('[data-wq-back]');await loc('[data-wq-back]').waitFor({state:'detached'});
    assert.equal((await queued())[0].uid,item.uid);
    await tap(row+' [data-wq-del]');await loc(row).waitFor({state:'detached'});
    assert.equal((await queued()).length,0);
    assert.equal(await page.evaluate(()=>PCP.autoPref(testStore.pcpWildLockQueue,current690).skipAt690),5034);
    await fixture('new');await loc('.ws-lead[data-wstate=miss]').waitFor();await inspect('new',true);await shot('new');
    assert.match(await loc('.ws-overview').innerText(),/门槛 4.1%/);
    assert.match(await loc('.ws-lead summary').innerText(),/白天.*单球/s);
    await loc('[data-ws-species]').scrollIntoViewIfNeeded();await page.waitForTimeout(150);
    if(shots)await page.screenshot({path:path.join(shots,'choose-'+engine+'-'+width+'.png')});
    await tap('[data-ws-filters]');await loc('#ws-filter:visible').waitFor();await tap(filter);
    const icon=loc('[data-ws-species]'),id=await icon.getAttribute('data-ws-species');
    await icon.click();await loc('.wild-grid .wild-row').waitFor();
    assert(await page.locator('.wild-grid .wild-row').evaluateAll((rs,id)=>rs.every(r=>r.dataset.wid===id),id));
    await tap('[data-ws-more]');await loc('.ws-lead').waitFor();
    await tap('.ws-quick [data-wfilt=miss]');await loc('.wild-grid .wild-row').waitFor();
    assert.equal(await page.locator('.wild-grid .wild-row:not([data-wstate=miss])').count(),0);
    await tap('[data-ws-reset]');await loc('.ws-lead').waitFor();
    await tap('.ws-quick [data-wfilt=keep2]');await loc('.ws-chosen').waitFor();
    assert.equal(await loc('#wild-owned').inputValue(),'keep2');
    await tap('[data-ws-reset]');await loc('.ws-lead').waitFor();
    await tap('.ws-quick [data-wmode=special]');await loc('.ws-chosen').waitFor();
    assert.match(await loc('.ws-chosen').innerText(),/特殊/);
    await tap('[data-ws-reset]');await loc('.ws-lead').waitFor();
    await tap('.ws-quick [data-wcatch505=all]');await loc('.ws-chosen').waitFor();
    assert.match(await loc('.ws-chosen').innerText(),/含抓不到/);
    await tap('[data-ws-reset]');await loc('.ws-lead').waitFor();
    await tap('[data-ws-more]');await loc('#wild-results .wild-grid').waitFor();
    await page.evaluate(()=>PCP_APP.setSnap({...current690,money:400},'manual'));
    await loc('[data-ws-more][aria-expanded=true]').waitFor();await tap('[data-ws-more]');
    await loc('.ws-lead').waitFor();
    await tap(filter);await loc('#ws-filter:visible').waitFor();
    await page.selectOption('#wild-owned','have');await loc('.ws-chosen').waitFor();
    await tap(filter);await loc('#ws-filter').waitFor({state:'hidden'});
    assert.match(await loc('.ws-chosen').innerText(),/已有/);
    await tap('[data-ws-reset]');await loc('.ws-lead').waitFor();
    assert.equal(await page.locator('.ws-period button').count(),7);
    await tap('.ws-period [data-wperiod="6"]');await loc('.ws-period [data-wperiod="6"][aria-pressed=true]').waitFor();
    assert(await loc('.ws-period [aria-pressed=true]').evaluate(b=>b.getBoundingClientRect().right<=innerWidth));
    await tap('.ws-period [data-wperiod="1"]');await loc('.ws-period [data-wperiod="1"][aria-pressed=true]').waitFor();
    await tap('.ws-period [data-wperiod="0"]');await loc('#ws-sort').waitFor();
    await tap('[data-ws-home]');await loc('.ws-lead[data-wstate=miss]').waitFor();
    await tap('[data-ws-species]');await loc('.wild-grid .wild-row').waitFor();
    await tap('.wild-grid [data-wq-add]');await loc(row).waitFor();
    assert.equal(String((await queued())[0].formId),id);
    await tap(row+' [data-wq-del]');await loc(row).waitFor({state:'detached'});
    assert.equal((await queued()).length,0);
    await fixture('full');await loc('.ws-empty').waitFor();assert.match(await loc('.ws-empty').innerText(),/仓库已满/);
    assert.equal(await page.locator('#wild-results [data-wq-add]').count(),0);await inspect('full');
    await fixture('off');await loc('.ws-empty').filter({hasText:'已关闭捕捉'}).waitFor();assert.equal(await page.locator('#wild-results [data-wq-add]').count(),0);
    await fixture('other');await loc('[data-hunt-priority=manual][aria-pressed=true]').waitFor();
    await fixture('candy');await loc('.ws-empty').waitFor();
    assert.doesNotMatch(await loc('#wildcard').innerText(),/死号|死序号|转塘|止损|不投球必成/);
    assert.equal(await page.locator('.ws-pick').count(),0);await inspect('candy');await shot('candy');
    await tap('[data-t=dex]:visible');await loc('#wildcard').waitFor({state:'detached'});
    await page.evaluate(()=>postMessage({pcp:'jump',to:'wild:candy561'},location.origin));
    await loc('.ws-empty').waitFor();
    assert.match(await loc('.ws-empty').innerText(),/抓不到.*巨人洞窟/s);
    assert.equal(await page.locator('[data-wcatch505=candy],.ws-candy,[data-dead-candy561],.wild-row [data-wq-add]').count(),0);
    assert.equal((await queued()).length,0);assert.equal(await page.evaluate(()=>saveWrites),0);
    assert.deepEqual(errors,[]);console.log('PASS WILD690',engine,width,height);
  }catch(err){
    console.error(errors,(await loc('#main').innerText()).slice(0,690));await shot('failure');throw err;
  }finally{await page.close()}
}
if(require.main===module)(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{for(const size of [[390,844],[820,1180],[1280,800]])await run(browser,...size)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
