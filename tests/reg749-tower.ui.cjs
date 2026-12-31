'use strict';
// REG749-SW browser regression: Battle Tower occupancy (including linked region
// and other active battle activities), cross-week stale run rollover, and page
// switching between Tower, Raid/Candy/Bloc, and Party screens.
// Isolated synthetic profiles only; unmodified offline official bundles.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
process.env.PCP_CLIENT??='0640';
process.env.REF515='working';process.env.BOX515='8';
const pw=require(process.env.PCP_PLAYWRIGHT||process.env.PW706||'playwright');
const setup=require('./heat515.ui.cjs');
const {selected}=require('./client673.cjs');
const dir=path.resolve(process.env.CHROME515||'chrome');
global.self=global;
for(const f of ['core','tower-engine','tower'])require(path.join(dir,f+'.js'));

async function seed(p,scenario){
  await p.route('**/planner.html*',r=>r.fulfill({contentType:'text/html',body:
    fs.readFileSync(path.join(dir,'planner.html'),'utf8').replace('<head>','<head><script>window.browser=parent.browser</script>')}));
  await p.evaluate(({scenario,client640})=>{
    document.querySelectorAll('.title-fx,#title-screen').forEach(n=>n.remove());
    document.body.classList.remove('titled');
    const a=real440,g=a.Game,s=g.S,t=a.Tower,week=t.weekKey();
    const prevWeek=new Date(Date.parse(week)-604800000).toISOString().slice(0,10);
    s.adv.badges.push('Maître Hoenn');s.adv.chapter=83;s.adv.unlocked=101;
    s.autoSwitch=false;
    const ids=[150,384,382,383,249,250,445,376,248,149,94,6,493,49301,130,373];
    s.mons=ids.map((id,j)=>({...g.makeMon(id,100,{shiny:!!(j%2)}),uid:'m'+j,rank:5,reg:'kanto',taste:{up:{spa:12},h:'atk'}}));
    // Put distinct mons into other activities & linked destination region
    const penNormal=s.mons.pop(),penSup=s.mons.pop();
    const underArc=s.mons.pop(); // 49301 in underground
    const underOwn=s.mons.pop(); // 493 in underground
    const linkDest=s.mons.pop(); // 6 in linked destination region 'johto'
    linkDest.reg='johto';
    s.mons.push(linkDest);
    s.link={side:'from',from:'kanto',to:'johto',stash:{money:0,items:{},team:[],teamSets:null}};
    s.pension={mons:[{mon:penNormal},{mon:penSup,sup:true}],eggs:[]};
    s.under.slots=[{bay:0,from:1,mons:[underOwn,underArc,{...underOwn,id:716,uid:'f:friend1:u1',lent:{from:'friend1',u:'u1'}}]}];
    s.tradeOut={mon:{...g.makeMon(212,100,{shiny:false}),uid:'tr1',rank:5,reg:'kanto'},expires:Date.now()+3600000};
    s.worldOuts=[{mon:{...g.makeMon(289,100,{shiny:false}),uid:'wo1',rank:5,reg:'kanto'}}];
    s.team=['m0','m1','m2','m3','m4','m5'];
    s.eventTeams={
      ...s.eventTeams,
      candy:['m6','m7','m8','m9','m10','m0'],
      bloc:['m0','m1','m2','m3','m4','m5','m6','m7','m8','m9'],
      'zone:150':['m1','m2','m3','m4','m5','m6'],
      'league:kanto':['m2','m3','m4','m5','m6','m7']
    };
    s.candy={v:3,played:PCP.ugDate(),runs:1,run:{day:PCP.ugDate(),type:'fire',floor:3,
      mons:s.eventTeams.candy.map(u=>({uid:'c:'+u,src:u,id:s.mons.find(m=>m.uid===u).id,level:100,rank:5}))}};
    s.dex={};for(const m of s.mons)if(m.shiny)s.dex[m.id]={shiny:true,caught:1};
    s.tower={best:{week,floor:0,ms:0},top:0,paid:{}};
    s.lastTick=Date.now();

    if(scenario==='other-activity-zone'){
      s.adv.zone={id:150,back:83};
    }else if(scenario==='other-activity-event'){
      s.adv.event={id:150,back:83};
    }else if(scenario==='other-activity-league'){
      s.adv.league={reg:'kanto',tier:1,back:83};
    }else if(scenario==='other-activity-candy'){
      s.adv.tower={kind:'candy',back:83};
    }else if(scenario==='cross-week'){
      // Save still holds last week's paused tower run & Sunday night lastTick
      s.lastTick=Date.parse(week+'T00:00:00Z')-300000;
      s.tower={
        best:{week:prevWeek,floor:30,ms:45000},top:30,paid:{[prevWeek]:30},
        run:{week:prevWeek,floor:42,ms:12000,mons:[{uid:'t:m0',src:'m0',id:150,level:100,rank:5}],log:[{f:40,ko:[],hp:[]}]}
      };
    }
    const audit=window.audit749={
      asked:0,done:0,errors:[],toggles:0,holds:[],held:scenario==='page-switch',
      origTeam:s.team.slice(),origEvents:structuredClone(s.eventTeams),
      week,prevWeek,client640
    };
    g.save();
    document.querySelector('#options-btn').onclick=()=>a.Options.open();
    document.addEventListener('click',e=>{
      if(e.target.closest('[data-sw="autoswitch"]'))audit.toggles++;
    },true);
    const original=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(m,...args){
      // Workers keep the system clock when Playwright fixes page time.
      if(m?.deadline)m={...m,deadline:performance.timeOrigin+performance.now()+(m.deadline-Date.now())};
      if(m?.kind==='tower'&&m.pairedOnly706){
        audit.asked++;
        const reply=this.onmessage;
        this.onmessage=e=>{
          if(e.data?.t==='progress')return reply.call(this,e);
          audit.done++;
          if(e.data?.t==='fail'||e.data?.err)audit.errors.push(e.data.err||'fail');
          if(audit.held)audit.holds.push(()=>reply.call(this,e));else return reply.call(this,e);
        };
      }
      return original.call(this,m,...args);
    };
    window.release749=async()=>{audit.held=false;for(const fn of audit.holds.splice(0))await fn()};
    window.visitTower749=()=>{
      a.Screens.team.leave?.();window.current515='tower';a.App.refresh=()=>a.Screens.tower.render();
      document.querySelectorAll('.screen').forEach(n=>n.classList.toggle('active',n.id==='screen-tower'));
      a.Screens.tower.init?.();a.Screens.tower.enter?.();a.Screens.tower.render();
    };
    window.visitScreen749=name=>{
      window.current515=name;
      document.querySelectorAll('.screen').forEach(n=>n.classList.toggle('active',n.id==='screen-'+name));
    };
  },{scenario,client640:selected?.id==='0640'});
}

async function runScenario(b,scenario,width){
  await setup(b,width,async p=>{
    p.setDefaultTimeout(14000);
    await p.evaluate(()=>visitTower749());
    await p.locator('[data-pcp=tower-advice]').waitFor();

    if(scenario==='link-and-occupied'){
      await p.waitForFunction(()=>audit749.done>=1&&real440.Game.S.autoSwitch===true&&!document.querySelector('#modal-root.open'));
      const check=await p.evaluate(()=>{
        const {Game:g,Tower:t,Adventure:a}=real440,s=g.S;
        const snap=PCP.slim(JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)),{client640:audit749.client640});
        document.querySelector('[data-tw-go]').click();
        const run=t.run();
        if(!s.adv.battle)a.tick();
        return {
          snap,week:audit749.week,errors:audit749.errors,auto:s.autoSwitch,toggles:audit749.toggles,
          officialRoster:run.mons.map(m=>m.src),
          officialTeam:t.team().map(u=>t.runMon(u).src),
          battleTeam:g.teamMons().map(m=>m.uid),nativeTeam:t.team(),
          teamAfter:s.team.slice(),eventsAfter:s.eventTeams,
          origTeam:audit749.origTeam,origEvents:audit749.origEvents
        };
      });
      const sim=PCT.run(check.snap,check.week,1);
      assert.deepEqual(check.errors,[]);
      assert.equal(check.auto,true);
      assert.equal(check.toggles,1);
      assert.deepEqual(sim.roster,check.officialRoster,'linked+occupied roster mismatch');
      assert.deepEqual(sim.team,check.officialTeam,'linked+occupied opening team mismatch');
      assert.deepEqual(check.battleTeam,check.nativeTeam,'battle team mismatch');
      // Excluded mons (pension, trade, worldOut, lent, linked dest 'm11') must not enter
      for(const ex of ['m11','m14','m15','f:friend1:u1','tr1','wo1'])assert(!check.officialRoster.includes(ex),ex);
      // Included mons (box, candy copy, underground own) must enter
      for(const inc of ['m0','m6','m12'])assert(check.officialRoster.includes(inc),inc);
      assert.deepEqual(check.teamAfter,check.origTeam,'main party mutated');
      assert.deepEqual(check.eventsAfter,check.origEvents,'eventTeams mutated');
    }else if(scenario.startsWith('other-activity-')){
      await p.waitForTimeout(700);
      const check=await p.evaluate(()=>({
        asked:audit749.asked,toggles:audit749.toggles,auto:real440.Game.S.autoSwitch,
        modal:!!document.querySelector('#modal-root.open'),
        teamAfter:real440.Game.S.team.slice(),eventsAfter:real440.Game.S.eventTeams,
        origTeam:audit749.origTeam,origEvents:audit749.origEvents
      }));
      assert.equal(check.asked,0,scenario+' must not run tower706 during active battle activity');
      assert.equal(check.toggles,0);assert.equal(check.auto,false);assert.equal(check.modal,false);
      assert.deepEqual(check.teamAfter,check.origTeam);
      assert.deepEqual(check.eventsAfter,check.origEvents);
    }else if(scenario==='cross-week'){
      // Native #screen-tower must NOT show stale floor 42 fold and MUST allow tower706 for the new week
      await p.waitForFunction(()=>audit749.done>=1&&real440.Game.S.autoSwitch===true&&!document.querySelector('#modal-root.open'));
      const nativeCheck=await p.evaluate(()=>{
        const raw=JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY));
        const snap=PCP.slim(raw,{client640:audit749.client640});
        return {
          staleFold:!!document.querySelector('[data-floor721]'),
          auto:real440.Game.S.autoSwitch,errors:audit749.errors,
          runFloorNow:PCT.runFloor749(snap,audit749.week),
          record:PCT.record635(snap,audit749.week)
        };
      });
      assert.equal(nativeCheck.staleFold,false,'stale previous-week floor721 fold must not mount');
      assert.equal(nativeCheck.auto,true,'new-week tower706 must not be blocked by stale run');
      assert.deepEqual(nativeCheck.errors,[]);
      assert.equal(nativeCheck.runFloorNow,0);
      assert.equal(nativeCheck.record.label,'上次纪录');
      // Also verify panel towerCard() + tower-live184 reject stale previous-week run!
      const staleSnap=await p.evaluate(async()=>{
        // Re-write a save with last week's tower.run & Sunday lastTick (without running Tower.run())
        const raw=JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY));
        raw.lastTick=Date.parse(audit749.week+'T00:00:00Z')-300000;
        raw.tower={
          best:{week:audit749.prevWeek,floor:30,ms:45000},top:30,paid:{[audit749.prevWeek]:30},
          run:{week:audit749.prevWeek,floor:42,ms:12000,mons:[{uid:'t:m0',src:'m0',id:150,level:100,rank:5}],log:[]}
        };
        localStorage.setItem(real440.CONFIG.SAVE_KEY,JSON.stringify(raw));
        const s=PCP.slim(raw,{client640:audit749.client640});
        s.program8={day:PCP.ugDate()};
        await browser.storage.local.set({pcpSnap:s});
        return s;
      });
      assert.equal(staleSnap.tower.runFloor,42);
      assert.equal(staleSnap.tower.runWeek,await p.evaluate(()=>audit749.prevWeek));
      const monday=Date.parse(await p.evaluate(()=>audit749.week));
      assert.equal(PCT.runFloor749(staleSnap,PCT.weekKey(monday-1)),42);
      assert.equal(PCT.runFloor749(staleSnap,PCT.weekKey(monday)),0);
      await p.locator('[data-pcp=hud-tl][title="展开规划器"]:visible,[data-pcp=btn]:visible').first().click();
      const f=await (await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
      await f.waitForFunction(()=>window.PCP_APP?.data()?.moves);
      await f.evaluate(s=>PCP_APP.setSnap(s,'manual'),staleSnap);
      if(!await f.locator('#towercard').isVisible())await f.locator('[data-t=tower]:visible').first().click();
      await f.locator('#towercard').waitFor();
      const cardText=await f.locator('#towercard').innerText();
      assert.match(cardText,/对战塔 · 从第 1 层模拟/,'cross-week panel must not show last week as active run');
      assert.doesNotMatch(cardText,/本轮续算|当前第 42 层/);
      // Directly probe tower-live184 bridge with stale save -> must reply error='no-run'
      const liveReply=await f.evaluate(s=>new Promise(resolve=>{
        const id=99901;
        const on=e=>{if(e.data?.pcp==='tower-point184'&&e.data.id===id){window.removeEventListener('message',on);resolve(e.data)}};
        window.addEventListener('message',on);
        window.parent.postMessage({pcp:'tower-live184',id,owner:PCP.ugOwner(s),tk:window.PCP_TK},'*');
      }),staleSnap);
      assert.equal(liveReply.error,'no-run','tower-live184 must reject previous-week run');
      assert.equal(liveReply.live,null);
    }else if(scenario==='page-switch'){
      await p.waitForFunction(()=>audit749.done>=1);
      // Switch to #screen-raid and open #evt-pick before worker reply is delivered
      await p.evaluate(()=>{
        visitScreen749('raid');
        const pk=document.querySelector('#evt-pick');
        if(pk)pk.classList.add('open');
      });
      await p.evaluate(()=>release749());
      await p.waitForTimeout(250);
      const mid=await p.evaluate(()=>({
        auto:real440.Game.S.autoSwitch,toggles:audit749.toggles,
        modal:!!document.querySelector('#modal-root.open')
      }));
      assert.equal(mid.auto,false,'pending tower706 must not flip autoSwitch after switching away');
      assert.equal(mid.toggles,0);assert.equal(mid.modal,false);
      // Close #evt-pick, visit #screen-team, then return to #screen-tower and start Tower
      await p.evaluate(()=>{
        const pk=document.querySelector('#evt-pick');
        if(pk)pk.classList.remove('open');
        visitScreen749('team');
        visitTower749();
      });
      await p.locator('[data-tw-go]:enabled').waitFor();
      const after=await p.evaluate(()=>{
        const {Game:g,Tower:t,Adventure:a}=real440,s=g.S;
        document.querySelector('[data-tw-go]').click();
        if(!s.adv.battle)a.tick();
        const run=t.run();
        const nativeTeam=t.team();
        return {
          battleTeam:g.teamMons().map(m=>m.uid),nativeTeam,
          battleSrcs:nativeTeam.map(u=>t.runMon(u).src),
          teamAfter:s.team.slice(),eventsAfter:s.eventTeams,
          origTeam:audit749.origTeam,origEvents:audit749.origEvents
        };
      });
      assert.deepEqual(after.battleTeam,after.nativeTeam);
      assert.notDeepEqual(after.battleSrcs,after.origEvents.candy,'must not reuse candy team in tower');
      assert.deepEqual(after.teamAfter,after.origTeam);
      assert.deepEqual(after.eventsAfter,after.origEvents);
    }
    console.log('PASS REG749',selected?.version,b.browserType().name(),width,scenario);
  },p=>seed(p,scenario),p=>p.clock.setFixedTime(new Date('2026-12-30T12:00:00Z')));
}

(async()=>{
  const engines=process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox'];
  const widths=(process.env.WIDTH749||'390,1280').split(',').map(Number);
  const scenarios=(process.env.MODE749||'link-and-occupied,other-activity-zone,other-activity-event,other-activity-league,other-activity-candy,cross-week,page-switch').split(',');
  for(const eng of engines){
    const b=await pw[eng].launch({headless:true});
    try{
      for(const w of widths)for(const sc of scenarios)await runScenario(b,sc,w);
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
