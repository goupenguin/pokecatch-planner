'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const files=['core','calc','cf','bloc','tower-engine','tower','graduation403','grad-view403','view140','endgame-view565','vx570-ui'];
const D=Object.fromEntries('live endgame565 ug species xp taste whole403 dex story evo bloc moves boss'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
function setup(d){
  const G=globalThis;
  PCC.setData(d);PCF.set(d.bloc,d.moves,d.species,d.evo);
  const day=PCP.ugDate();
  const e=d.endgame565.cores.find(x=>x[4].length&&x[0]!==149&&x[0]!==248);
  const mon=(i,s,u,l=90,up='atk')=>({u,i,s,w:'box',r:5,l,x:0,taste:{up:{[up]:25}}});
  const team=[mon(149,0,'individual-a'),mon(248,1,'individual-b'),mon(e[0],e[1],'individual-c',95,e[2])];
  const snap={seed:{id:'local-player-642',since:1},story:{unlocked:100,badges:['Maître Hoenn','Maître Kalos']},travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
    lastTick:Date.now(),mons:team,under:{gems:{}},items:{'rare-candy':20},tower:{bestWeek:PCT.weekKey(Date.now()),bestFloor:30},
    candy:{},bloc:{},program8:{day,candy:'dragon',bloc:{boss:71,taste:'spa'}}};
  const info={candy:{day,type:'dragon'},bloc:{day,boss:71,taste:'spa'}};
  const view=PCInvestView,eg=PCEndgameView565,ui=PCP_UI570;
  const queue=(s=snap,context=info)=>{
    const sum=eg.summarize(s,d,PCC,{todayCandy:'dragon',todayBloc:71});
    const evidence=eg.measured642(sum,s,d,context);
    return ui.trainingQueue641(sum,s,0,ui.queuePrefs641(s),evidence);
  };
  const event=(kind,opts={})=>{
    const job=view.request(kind,snap,info);
    if(typeof job==='string')throw Error(job);
    const candy=kind==='candy',n=opts.n||(candy?12:job.left),gate=candy?90:10;
    const now={n,gate,team,score:gate-1,hits:0,reward:10,pay:{'rare-candy':10},got:6,rb:0};
    const keys=team.map(m=>m.i+':'+m.s);
    const result=(ids,gain)=>({key:keys[ids[0]],keys:ids.map(j=>keys[j]),now:team[ids[0]],can:true,baseline:now,plus:'atk',minus:'spa',
      after:{...now,score:gate+1,hits:n,got:6+gain,reward:candy?10+gain:gain,improves:true,pay:{'rare-candy':10+gain}}});
    const singles=[result([0],candy?0:1),result([1],0)];
    const joint=result([0,1],candy?2:0);
    if(opts.rewash)singles[0].rewash=true;
    if(opts.loan)joint.after.team=team.map((m,j)=>j?m:{...m,u:'f:guest'});
    const picked=PCGraduateView.today453(job,now,n,gate,singles,[joint],[]);
    view.eventGoals642(job,now,n,picked.paidPlans,new Map(singles.map(r=>[r.key,r])),PCGraduateView.signature(job));
    return job;
  };
  const tower=(before=false)=>{
    const job=view.request('tower',snap);
    const base={values:before?[41,42,45]:[30,35,34],mean:before?42:33};
    const res={kind:'tower',next:{f:job.target635},base,signature:PCT.signature(snap),rows:[{u:team[1].u,hits:3,mean:44}]};
    view.towerGoals642(job,res,new Map(team.map(m=>[m.u,m])));
    return job;
  };
  const draw=()=>eg.render(document.querySelector('#hub'),snap,d,{info,todayCandy:'dragon',todayBloc:71,name:id=>d.species.sp[id].n});
  return G.fixture642={queue,event,snap,team,day,tower,draw,info};
}
async function nodeTests(){
  global.self=global;
  for(const f of files)require('../chrome/'+f+'.js');
  const saved={},writes=[];
  global.chrome={storage:{local:{set:obj=>{writes.push(obj);Object.assign(saved,structuredClone(obj))}}}};
  const {queue,event,snap,team,day,tower,info}=setup(D);
  const ui=PCP_UI570,view=PCInvestView,original=JSON.stringify(snap);
  const qids=q=>q.rows.map(y=>y.x.m.u);
  event('candy',{rewash:true});assert.equal(view.readGoals642(snap,info).length,0);
  event('candy',{loan:true});assert.equal(view.readGoals642(snap,info).length,0);
  event('candy',{n:1});assert.equal(view.readGoals642(snap,info).length,0);
  const j=event('candy');
  let q=queue();
  assert.deepEqual(qids(q),['individual-a','individual-b']);
  assert.equal(q.gains[0].targets.length,2);assert.match(q.gains[0].note,new RegExp('神奇糖果 \\+'+(j.left*2)));
  assert.equal(q.used['rare-candy'],20);
  assert.match(queue({...snap,autoSwitch:false}).gains[0].note,/需先开启自动替换/);
  assert.equal(q.rows[0].pinned,false);
  const count=writes.length;event('candy');assert.equal(writes.length,count);
  assert.equal(view.readGoals642({...snap,seed:{id:'another',since:1}},info).length,0);
  assert.equal(view.readGoals642({...snap,mons:team.map((m,i)=>i===1?{...m,l:91}:m)},info).length,0);
  assert.equal(view.readGoals642({...snap,candy:{run:{}}},info).length,0);
  assert.equal(view.readGoals642(snap,{...info,candy:{day,type:'ghost'}}).length,0);
  assert.equal(view.readGoals642({...snap,under:{slots:[{mons:[team[1].u]}]}},info).length,0);
  ui.changeQueue641(snap,'one');
  assert(!queue().gains?.length);
  ui.changeQueue641(snap,'two');
  ui.changeQueue641(snap,'skip',{m:team[0]});assert(!queue().gains?.length);
  ui.changeQueue641(snap,'restore',{m:team[0]});
  ui.changeQueue641(snap,'pin',{m:team[2]});assert.equal(queue().rows[0].x.m.u,team[2].u);assert(!queue().gains?.length);
  ui.changeQueue641(snap,'unpin',{m:team[2]});
  event('bloc');q=queue();
  assert.equal(q.gains.length,2);assert.match(q.gains[1].note,/蓝·涩 \+2/);
  assert.equal(q.used['rare-candy'],20);
  ui.changeQueue641(snap,'bloc');assert.equal(queue().gains[0].kind,'bloc');
  assert(!queue({...snap,bloc:{played:day,runs:2}}).gains?.length);
  ui.changeQueue641(snap,'tower');
  assert.equal(queue().rows.length,0);
  const job=tower();q=queue();
  assert.equal(q.rows.length,1);assert(q.rows[0].x.levelOnly);
  assert.deepEqual(q.used,{'rare-candy':10});assert.match(q.gains[0].note,/0\/3 → 3\/3/);
  assert(!queue({...snap,tower:{...snap.tower,bestFloor:33}}).gains?.length);
  assert.equal(queue().rows.length,1,'restore the same observed target after the invalidation case');
  const finished={...snap,mons:team.map((m,j)=>j===1?{...m,l:100,taste:null}:m)};
  assert.equal(queue(finished).finished.length,1,'the replay goal kept the old taste');
  tower(true);assert.equal(queue().rows.length,0);
  assert.equal(JSON.stringify(snap),original);
  assert.doesNotMatch(JSON.stringify(saved),/local-player-642|individual-|gachamon|trainer|seed/);
  console.log('PASS paid singles, joint rewards, roster, mode changes, key, tower threshold, no rewash, read-only, privacy');
}
async function browserTests(){
 const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
 const dir='dist/qa642';fs.mkdirSync(dir,{recursive:true});
 for(const name of ['chromium','firefox']){
  const browser=await play[name].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]]){
    const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><main id="main"><section id="hub" class="card"></section></main>'}):r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'}));
    await page.goto('https://planner.test/');
    await page.addStyleTag({path:'chrome/style.css'});
    for(const f of files)await page.addScriptTag({path:path.resolve('chrome',f+'.js')});
    await page.evaluate(setup,D);
    await page.evaluate(()=>{const t=fixture642;t.event('candy');t.event('bloc');t.tower();t.draw()});
    const card=page.locator('[data-roi570]');
    assert.equal(await card.locator('[data-gain642]').count(),2);
    assert.match(await card.innerText(),/两只合练/);
    assert(await card.evaluate(c=>[document.documentElement,c,...c.querySelectorAll('button')].every(n=>!n.clientWidth||n.scrollWidth<=n.clientWidth+1)));
    await page.screenshot({path:path.join(dir,name+'-'+w+'.png')});
    await card.locator('[data-fold631=options641] summary').click();
    await card.locator('[data-action641=tower]').click();
    assert.equal(await card.locator('[data-gain642=tower]').count(),1);
    assert.match(await card.innerText(),/保留口味/);
    assert.equal(await card.locator('[data-slot641]').count(),1);
    await card.locator('[data-action641=candy]').click();
    await card.locator('[data-action641=one]').click();
    assert.equal(await card.locator('[data-gain642=candy]').count(),0);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS',name,w,h);
  }}finally{await browser.close()}
 }
}
if(require.main!==module){
  module.exports={setup,files,D};
}else if(process.argv.includes('--bench')){
  require('./plan642-goals.perf.cjs')(files,D,setup);
}else (process.argv.includes('--ui')?browserTests():nodeTests()).catch(e=>{console.error(e);process.exitCode=1});
