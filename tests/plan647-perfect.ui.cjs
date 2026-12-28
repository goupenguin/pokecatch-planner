'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const hook='window.PCP_APP={setSnap,';
const app=fs.readFileSync('chrome/app.js','utf8');
assert(app.includes(hook));
function fixture647(){
  const start=[248,473,461,464,471,131],all=start.concat([409,142,376]).map((i,k)=>({u:'test'+k,i,l:100,r:5,w:'box',s:false}));
  const team=all.slice(0,6),ids=team.map(m=>m.u);
  SNAP={...PCP.slim({trainer:{id:62,since:10},adv:{chapter:6,unlocked:101,badges:{},gifts:{}},mons:[]}),
    mons:all,dexCaught:[],dexShiny:[],elite:{},team:ids,eventTeams:{['zone:'+C.bossZone(145)]:ids}};
  SH=C.shinyCtx(SNAP);C.setTiers(SNAP);
  TAB='bosses';BOPEN='145';
  const orig=C.bossWin(145,team,SH,2000);
  const pick=C.raidTempo(145,all,SH,C.BOSSRULE.plain,team,orig);
  const plan={team:pick.team,...pick.result,tempo647:pick.tempo647,ups:[],cand:[]};
  const detail=p=>bossDetail({bid:145,isLeg:true,tier:{elite:0},size:6,cat:'传说首领',plan:p});
  const content=detail(plan);
  const loss={...plan,win:1999/2000,trial:{...plan.trial,wins:1999}};
  const suppressed=[loss,{...plan,stale:true},{...plan,quick:true}].map(p=>/data-tempo647|data-boss-race647/.test(detail(p)));
  const node=document.createElement('main');node.className='wrap';node.id='plan647';
  node.innerHTML='<section class="card"><h2>闪电鸟</h2>'+content+'</section>';
  document.body.replaceChildren(node);
  return {suppressed,loss:winText(loss),orig:orig.trial.meanWinSteps,fast:plan.trial.meanWinSteps};
}
const body=app.replace(hook,'window.PCP_APP={fixture647:'+fixture647.toString()+',setSnap,');
async function run(engine){
  const browser=await pw[engine].launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(15000);
    await page.route('**/*',r=>{
      const u=new URL(r.request().url()),file='chrome'+u.pathname;
      if(u.origin!=='http://localhost'||!/^\/[\w./-]+$/.test(u.pathname)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
      return u.pathname==='/app.js'?r.fulfill({contentType:'text/javascript',body}):r.fulfill({path:file});
    });
    await page.addInitScript(version=>{
      const memory={};
      window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
    },require('../chrome/manifest.json').version);
    await page.goto('http://localhost/planner.html');
    await page.waitForFunction(()=>window.PCP_APP?.data()?.moves);
    const res=await page.evaluate(()=>PCP_APP.fixture647());
    assert.deepEqual(res.suppressed,[false,false,false]);
    assert.match(res.loss,/99\.95%/);assert.doesNotMatch(res.loss,/100%|全胜|4×/);
    assert(res.fast<res.orig);
    const panel=page.locator('#plan647');
    const note=await panel.locator('[data-boss-race647]').innerText();
    assert.match(note,/预设队 → 推荐队 · 各 2000 场全胜/);
    assert(note.includes('4×约 '+(res.orig*1.12).toFixed(1)+' → '+(res.fast*1.12).toFixed(1)+' 秒'));
    assert(note.includes('每场省 '+((res.orig-res.fast)*1.12).toFixed(1)+' 秒'));
    assert.match(await panel.locator('[data-tempo647]').innerText(),/每轮 2,000 场全胜.*不含进场和结算/);
    fs.mkdirSync('dist/qa647',{recursive:true});
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>document.fonts.ready);
      const boxes=()=>panel.evaluate(el=>[...el.querySelectorAll('[data-boss-race647],.hero-mini,.hm-t,[data-tempo647]')].map(n=>{
        const r=n.getBoundingClientRect();
        return [Math.round(r.left),Math.round(r.right),Math.round(r.top),Math.round(r.bottom),n.scrollWidth-n.clientWidth];
      }));
      const a=await boxes();assert.equal(a.length,4);
      for(const [l,r,t,b,over] of a)assert(l>=-1&&r<=width+1&&r>l&&b>t&&over<=1,engine+width+JSON.stringify(a));
      assert(a[0][3]<=a[1][2]+1&&a[1][3]<=a[3][2]+1,JSON.stringify(a));
      await page.screenshot({path:'dist/qa647/'+engine+'-boss-'+width+'.png'});
      assert.deepEqual(await boxes(),a);
      console.log('PASS',engine,width,note);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
