'use strict';
// Use real installed packages with an isolated public client and a synthetic account.
const path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require(path.resolve('tests/heat515.ui.cjs'));
const {freePort,install}=require(path.resolve('tests/plan669-extensions.ui.cjs'));
const engine=process.argv[2]||'chromium',ff=engine==='firefox';
const ext=path.resolve(process.env.EXT669||'chrome');
process.env.REF515='off';
process.env.BOX515=process.env.BOX515||'1544';
const count=+process.env.BOX515;
async function waitStorage(f,probe,params,limit=14000){
  const until=Date.now()+limit;
  do{
    if(await f.evaluate(probe,params))return;
    await f.waitForTimeout(100);
  }while(Date.now()<until);
  throw Error('installed storage did not settle');
}
const key='pcpChecked403_bloc';
async function test(page){
  const panel='iframe[data-pcp=panel][data-health=ok]';
  page.setDefaultTimeout(18000);
  page.on('pageerror',e=>console.log('pageerror',e.message.slice(0,160)));
  await page.waitForFunction(()=>real440.Game.S.adv.layout!=null&&real440.Game.S.adv.capture!=null);
  await page.evaluate(()=>{
    const a=real440,g=a.Game,s=g.S;
    const day=a.Raids.dateKey();
    localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,bloc:{day,boss:631,taste:'all'},candy:{day,type:'dragon'}}));
    s.adv.badges.push(a.CONFIG.RAID.UNLOCK,'Maître Unys','Maître Kalos');
    s.bossN=3;
    s.bloc={ignoreLock:true,played:null,runs:0,last:null,best:-1};
    s.wildN=5005;s.seen={};s.seenShiny={};s.dex={};
    if(s.mons.length!==240)s.mons=s.mons.map((m,i)=>({...g.makeMon(i%721+1,60+i%41,{shiny:i%3===0}),uid:i+1,rank:i%5}));
    for(const m of s.mons){
      const d=s.dex[m.id]??={caught:0,n:0};
      d.caught++;s.seen[m.id]=true;
      if(m.shiny)d.shiny=s.seenShiny[m.id]=true;else d.n=1;
    }
    a.Cloud.friends.test?.([]);
    g.save();
    const set=Storage.prototype.setItem;
    window.changes905=0;window.saved905=localStorage.getItem(a.CONFIG.SAVE_KEY);
    Storage.prototype.setItem=function(k,v){if(k===a.CONFIG.SAVE_KEY)changes905++;return set.call(this,k,v)};
  });
  const open=async()=>{
    const btn=page.locator('[data-pcp=btn]');
    await btn.waitFor({state:'attached'});
    if(!await btn.isVisible())await page.locator('.pcp-mini-ic').first().click();
    await btn.click();
    const f=await (await page.waitForSelector(panel)).contentFrame();
    assert(f.url().startsWith(ff?'moz-extension:':'chrome-extension:'),f.url().slice(0,20));
    await waitStorage(f,async count=>{
      const o=await (globalThis.browser||chrome).storage.local.get('pcpSnap');
      return o.pcpSnap?.mons?.length===count&&o.pcpSnap?.program8?.bloc?.boss===631;
    },count);
    await f.locator('#tabs .main-tabs [data-t=home]').click();
    await f.locator('#tabs button[data-t=bloc]').click();
    return f;
  };
  const read=async(f,after=0)=>{
    await f.waitForFunction(()=>/建议队伍|未能核对|计算中断|本次计算超时/.test(document.querySelector('#main')?.innerText),null,{timeout:35000});
    const text=await f.locator('#main').innerText();
    assert.match(text,/熔蚁兽/);assert.match(text,/建议队伍/);assert.match(text,/五色/);assert.match(text,/彩虹/);
    await waitStorage(f,async({key,after})=>((await (globalThis.browser||chrome).storage.local.get(key))[key]?.at||0)>after,{key,after},8000);
    const p=await f.evaluate(async k=>{
      const a=await (globalThis.browser||chrome).storage.local.get([k,'pcpSnap']),p=a[k];
      return {kind:p.kind,arg:p.arg,taste:p.taste,at:p.at,got:p.got,rb:p.rb,team:p.team,accepted:!!PCP.checkedTeam403(a.pcpSnap,'bloc',631,'all',p)};
    },key);
    assert.deepEqual([p.kind,p.arg,p.taste,p.team.length,new Set(p.team).size,p.accepted],['bloc',631,'all',10,10,true]);
    assert(p.got>0&&p.rb>=0);assert(text.includes('五色 '+p.got)&&text.includes('彩虹 '+p.rb));
    const card=f.locator('#main [data-team440]').first();
    if(!await card.evaluate(el=>el.open))await card.locator('summary').click();
    await card.locator('img').nth(9).waitFor({state:'visible',timeout:5000});
    assert.equal(await card.locator('img').count(),10);
    return p;
  };
  const first=await open(),one=await read(first);
  console.log('PASS',engine,count,'first',one.team.length,one.got,one.rb);
  if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'bloc905-'+engine+'-'+count+'-'+page.viewportSize().width+'.png')});
  await first.getByRole('button',{name:'全部重算',exact:true}).click();
  const two=await read(first,one.at);
  for(const k of ['team','got','rb'])assert.deepEqual(two[k],one[k]);
  await first.locator('#closepanel').evaluate(b=>b.click());
  await page.locator('iframe[data-pcp=panel]').waitFor({state:'detached'});
  await page.waitForTimeout(1450);
  const reopened=await open(),three=await read(reopened);
  for(const k of ['team','got','rb'])assert.deepEqual(three[k],one[k]);
  assert.deepEqual(await page.evaluate(()=>[changes905,localStorage.getItem(real440.CONFIG.SAVE_KEY)===saved905]),[0,true]);
  console.log('PASS',engine,count,'10 distinct members, rewards, recalculate, reopen and no native writes');
}
(async()=>{
  const port=ff?await freePort():0;
  const opts=ff?{args:['--remote-debugging-port='+port]}:
    {channel:'chromium',args:['--disable-extensions-except='+ext,'--load-extension='+ext]};
  const ctx=await pw[engine].launchPersistentContext('',{headless:true,hasTouch:true,proxy:{server:'http://127.0.0.1:9'},...opts});
  let ws;
  try{
    if(ff)ws=await install(port);
    else if(!ctx.serviceWorkers().length)await ctx.waitForEvent('serviceworker',{timeout:12000});
    const browser={newPage:async({viewport})=>{
      const p=await ctx.newPage();await p.setViewportSize(viewport);return p;
    }};
    for(const width of (process.env.WIDTH704||'390').split(',').map(Number))await setup(browser,width,test);
  }finally{ws?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
