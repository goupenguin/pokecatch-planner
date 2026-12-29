'use strict';
// Prevent Playwright's implicit scroll before a click from hiding an off-screen
// manual action. A real native picker, a synthetic crew and no network.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject,scene,close,receipt}=require('./vx633-all-teamswitch-matrix.test.cjs');
const daily={key:'raid:johto',size:6,id:179,attr:'raid-edit',value:'johto',own:['m6','m7'],
  loans:['f:guest0:p0','f:guest0:p1','f:guest0:p2','f:guest1:p0'],manual:true};
function dimensions(){
  const chip=document.querySelector('.pm-chip'),nodes=chip.querySelectorAll('[data-pcp-resume="1"]');
  const a=nodes[0],c=chip.getBoundingClientRect(),b=a?.getBoundingClientRect();
  const card=chip.querySelector('.pm-scroll675')||chip;
  const area=document.querySelector('#evt-pick .evt-pick').getBoundingClientRect();
  const close=document.querySelector('#evt-pick.open [data-evt-close]'),x=close?.getBoundingClientRect();
  const center=r=>document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return {visible:!!b&&b.top>=c.top-1&&b.bottom<=c.bottom+1&&a.contains(center(b)),actions:nodes.length,
    usable:!!x&&close.contains(center(x)),covered:c.bottom>area.top+1,overflow:card.scrollWidth>card.clientWidth+1,
    height:Math.round(c.height),scroll:card.scrollHeight-card.clientHeight,buttonY:Math.round(b?.y||0),
    buttonHeight:Math.round(b?.height||0),rows:chip.querySelectorAll('.pm-miss .pm-m').length,
    icon:chip.querySelectorAll('[data-plan640] img').length,copy:chip.innerText};
}
async function trial(b,width,height){
  const engine=b.browserType().name(),p=await open(b,width,height);
  p.setDefaultTimeout(12000);
  try{
    await inject(p,src=>src.replace('const info=globalThis.PCTeamSwitch630?.describe640?.(',
      'if(window.count675!=null)window.count675++;const info=globalThis.PCTeamSwitch630?.describe640?.(')
     .replace('window.test633={',`window.test633={probe675:()=>{
       const t=dailyLend555.team.slice(),byUid=new Map(dailyLend555.byUid),before=['m6','','','','',''];
       const note=(slots=before,team=t,map=byUid,expanded=true)=>pickNote640(slots.slice(),team.slice(),map,expanded);
       window.count675=0;
       const first=note(),once=count675;
       let same=true;for(let i=0;i<12;i++)if(note()!==first)same=false;
       const repeats=count675-once;
       const after=note(['m6','m7','','','','']);
       const moved=note(before,[t[0],t[1],t[3],t[2],t[4],t[5]]);
       const updated=new Map(byUid);updated.set(t[2],{...updated.get(t[2]),l:81,s:true});
       const other=note(before,t,updated),compact=note(before,t,byUid,false);
       const restored=note(),refreshed=count675-once-repeats;
       delete window.count675;
       return {once,repeats,refreshed,same,changed:after!==first,moved:moved!==first,
         loan:other.includes('81级')&&other.includes('异色'),compact:compact.length<first.length,restored:restored===first};
     },`));
    await scene(p,daily);
    await p.waitForSelector('.pm-chip [data-pcp-resume="1"]');
    await p.evaluate(()=>document.querySelector('#evt-seg [data-tab=lend]').click());
    await p.waitForFunction(()=>document.querySelector('.pm-chip')?.textContent.includes('补齐 5 位'));
    const settle=()=>p.evaluate(async()=>{await document.fonts.ready;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    await settle();
    const m=await p.evaluate(dimensions);
    const {copy,...measure}=m;
    console.log(engine,width,JSON.stringify(measure));
    const dir=process.env.PCP_QA_675;
    if(dir){fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,engine+'-'+width+'.png')})}
    assert.deepEqual(await p.evaluate(()=>saved633().eventTeams['raid:johto']),['m6']);
    const perf=await p.evaluate(()=>test633.probe675());
    console.log('note',engine,width,JSON.stringify(perf));
    if(process.env.BENCH675==='1')return;
    assert.deepEqual(perf,{once:1,repeats:0,refreshed:5,same:true,changed:true,moved:true,loan:true,compact:true,restored:true});
    assert(m.visible,'manual action must be fully tappable without scrolling');
    assert(m.usable&&!m.covered&&!m.overflow);assert.equal(m.actions,1);assert(m.buttonHeight>=36);
    assert.match(copy,/自选 2 只/);assert.match(copy,/补齐 5 位/);
    for(const i of [2,3,4,5,6])assert.match(copy,new RegExp('第 '+i+' 位'));
    assert.doesNotMatch(copy,/f:guest|LocalName|undefined|NaN/);
    assert.equal(m.icon,5);assert.equal(m.rows,0,'no duplicate list');
    assert(m.scroll<=1,'all five changes should fit at the tested widths');
    for(const top of [999,0]){
      await p.evaluate(y=>{const c=document.querySelector('.pm-chip');(c.querySelector('.pm-scroll675')||c).scrollTop=y},top);
      await settle();
      const f=await p.evaluate(dimensions);assert(f.visible&&f.usable&&!f.covered);
      assert.equal(f.buttonY,m.buttonY);
    }
    const fold=p.locator('[data-pcp-min="1"]').first();
    await fold.tap();await settle();assert((await p.evaluate(dimensions)).visible);
    await fold.tap();await settle();assert((await p.evaluate(dimensions)).visible);
    const a=await p.evaluate(()=>{const n=document.querySelector('.pm-chip [data-pcp-resume="1"]'),r=n.getBoundingClientRect();
      return {x:r.x+r.width/2,y:r.y+r.height/2}});
    await p.touchscreen.tap(a.x,a.y);
    const v=await receipt(p,daily);
    assert.deepEqual(v.slots,[...daily.own,...daily.loans]);assert.deepEqual(p.errors,[]);
    await close(p);
    console.log('PASS',engine,width,'no scroll needed, exact six slots, saved and closed');
  }catch(e){console.error(engine,width,await p.evaluate(()=>document.querySelector('.pm-chip')?.innerText));throw e}
  finally{await p.close()}
}
(async()=>{
  for(const name of ['chromium','firefox']){
    const b=await pw[name].launch({headless:true});
    try{for(const [w,h] of [[390,844],[320,720],[820,1180],[1280,800]])await trial(b,w,h)}
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
