'use strict';
// From the package directory, set EXT669 to the extracted Chrome ZIP.
// Use a temporary offline profile and the pinned public client with a synthetic save.
const path=require('node:path'),assert=require('node:assert/strict');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require('./heat515.ui.cjs'),{freePort,install}=require('./plan669-extensions.ui.cjs');
const mode=process.argv[2]||'chromium',ff=mode==='firefox',script=mode==='script';
assert(['chromium','firefox','script'].includes(mode));
process.env.REF515='off';
process.env.BOX515='1544';
async function check(page){
  page.setDefaultTimeout(13000);
  const width=page.viewportSize().width;
  await page.evaluate(w=>{
    const a=real440,E=a.Game;
    E.S.trainer.id=w+1000;
    E.S.adv.badges.push('Maître Kalos');
    // Refresh the native XP multiplier after the fixture unlocks all regions.
    E.save();E.load();
    const s=E.S,m=E.getMon(2);
    for(const id of [1,3,4,5,6])E.getMon(id).level=100;
    m.rank=5;m.level=71;m.xp=E.xpForNext(m.level,m)-1;
    s.items={'rare-candy':40,'exp-candy-s':5};s.candyRare=true;
    E.save();a.Screens.team.render();
    window.log759=[];
    const use=E.useItem;
    E.useItem=(...args)=>{
      const before=[m.level,s.items['exp-candy-s'],s.items['rare-candy']];
      const ok=use(...args);
      if(ok)log759.push([before[0],before[1]-s.items['exp-candy-s'],before[2]-s.items['rare-candy']]);
      return ok;
    };
  },width);
  if(script){
    await page.evaluate(()=>{delete window.browser});
    await page.addScriptTag({path:path.resolve('pcplanner.user.js')});
  }
  const fold='[data-pcp=team-eta-fold]',toggle='[data-pcp=candy-green]';
  const button=page.locator(toggle);
  const summary=page.locator(fold+' summary');
  await page.waitForFunction(s=>document.querySelector(s+' summary small')?.textContent==='黄线 67级',fold);
  const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
  const before=await save();
  await summary.tap();
  await page.locator('[data-pcp=team-eta-mode]').tap();
  await page.waitForFunction(s=>document.querySelector(s+' summary small')?.textContent==='橙线 72级',fold);
  if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'installed-team-'+mode+'-'+width+'.png')});
  await page.locator('#team-slots>.slot').nth(1).tap();
  await page.waitForFunction(s=>document.querySelector(s)?.textContent==='橙线 72 级'&&!document.querySelector(s).disabled,toggle);
  // Let the client's opening animation finish before comparing tap positions.
  await button.tap({trial:true});
  const first=await button.boundingBox();
  for(const [color,level] of [['红',77],['黄',67],['橙',72]]){
    await button.tap();
    await page.waitForFunction(([s,name])=>document.querySelector(s)?.textContent===name,[toggle,color+'线 '+level+' 级']);
    assert.equal(await summary.locator('small').first().textContent(),color+'线 '+level+'级');
    const rect=await button.boundingBox();
    assert(Math.abs(first.y-rect.y)<=1&&rect.x>=0&&rect.x+rect.width<=width,JSON.stringify({first,rect}));
  }
  assert.equal(await save(),before);
  assert.deepEqual(await page.evaluate(()=>log759),[]);
  if(process.env.PCP_SHOTS)await page.screenshot({path:path.join(process.env.PCP_SHOTS,'installed-card-'+mode+'-'+width+'.png')});
  const info=await page.locator('[data-pcp=feed514]').innerText();
  assert.match(info,/至多 28 颗/);
  await page.locator('[data-pcp=feed503]').tap();
  await page.waitForFunction(()=>real440.Game.getMon(2).level===100);
  const final=await page.evaluate(()=>[real440.Game.S.items['rare-candy'],real440.Game.S.items['exp-candy-s'],log759]);
  assert.deepEqual(final,[12,4,[[71,1,0],...Array.from({length:28},(_,i)=>[72+i,0,1])]]);
  console.log('PASS FEED759 installed',mode,width,'switches 0, EXP 1, rare 28, level 100');
}
(async()=>{
  const port=ff?await freePort():0,ext=path.resolve(process.env.EXT669||'chrome');
  const opts=ff?{args:['--remote-debugging-port='+port]}:script?{}:
    {channel:'chromium',args:['--disable-extensions-except='+ext,'--load-extension='+ext]};
  const ctx=await play[ff?'firefox':'chromium'].launchPersistentContext('',{headless:true,hasTouch:true,proxy:{server:'http://127.0.0.1:9'},...opts});
  let ws;
  try{
    if(ff)ws=await install(port);
    else if(!script&&!ctx.serviceWorkers().length)await ctx.waitForEvent('serviceworker',{timeout:15000});
    const browser={newPage:async({viewport})=>{
      const p=await ctx.newPage();await p.setViewportSize(viewport);return p;
    }};
    for(const width of (process.env.WIDTH704||'390,820,1280').split(',').map(Number))
      await setup(browser,width,check,null,p=>p.addInitScript(()=>localStorage.setItem('pcpHudMini','1')));
  }finally{ws?.close();await ctx.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
