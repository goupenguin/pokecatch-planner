'use strict';
// Full planner, its real event and battle workers, and the background verifier.
// Offline routing and throwaway browser contexts only. No game saves or network.
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const version=require('../chrome/manifest.json').version;
const src=fs.readFileSync('chrome/bg.js','utf8');
const background=src.slice(src.indexOf('const EVT_BUSY='),src.indexOf("try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp==='evtPlan'"));
assert(background.includes('function verify314(')&&background.includes('function evtPlan('));
async function run(engine){
  const browser=await pw[engine].launch({headless:true});
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,timezoneId:'Asia/Shanghai',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(25000);
  try{
    await page.context().route('**/*',r=>{
      const u=new URL(r.request().url()),file='chrome'+u.pathname;
      if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file))return r.fulfill({path:file});
      return r.abort();
    });
    await page.addInitScript(version=>{
      const callbacks=new Set(),state=window.store654={};
      window.traces654=[];window.requests654=0;window.reads654=[];
      window.Worker=class extends Worker{
        postMessage(d,...args){
          if(d?.experiment)traces654.push(d.experiment.team.join(','));
          super.postMessage(d,...args);
        }
      };
      window.browser={runtime:{id:'fixture654',getURL:k=>location.origin+'/'+k,getManifest:()=>({version}),
        sendMessage:async m=>m?.pcp==='evtPlan'&&m.kind==='candy'?window.calculate654(m):{},onMessage:{addListener(){}}},
        storage:{local:{get:async ks=>{
          if(Array.isArray(ks)&&ks.some(k=>k.startsWith('pcpCandyReplay404_')))reads654.push(ks.length);
          return structuredClone(ks?Object.fromEntries([].concat(ks).map(k=>[k,state[k]])):state);
        },
          set:async d=>{Object.assign(state,structuredClone(d));for(const fn of callbacks)fn(Object.fromEntries(Object.entries(d).map(([k,v])=>[k,{newValue:structuredClone(v)}])),'local')},
          remove:async ks=>{for(const k of [].concat(ks))delete state[k]}},onChanged:{addListener:f=>callbacks.add(f),removeListener:f=>callbacks.delete(f)}}};
    },version);
    await page.goto('http://localhost/planner.html');
    await page.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&PCP_APP.data().moves);
    await page.evaluate(async source=>{
      const D=PCP_APP.data(),day=PCP.ugDate(),team=D.endgame565.candy.rock;
      // A graduate can also be one of the reserves after a table update.
      const pairs=[...team,...[[383,1],[483,0],[652,1],[74481,1],[250,1],[530,1]]
        .filter(([id,s])=>!team.some(([i,c])=>i===id&&c===s))];
      const mons=pairs.map(([id,sh],i)=>{
        const [plus,h]=D.endgame565.tastes[id]||['atk','spa'];
        return {uid:'slot'+i,id,level:100,rank:5,shiny:!!sh,xp:0,taste:{h,up:{[plus]:25},sw:{},n:25}};
      });
      const order=[3,2,1,4,0,5],available=pairs.map(([i,s],j)=>({i,s,u:mons[j].uid}));
      const saved=available.slice(6).flatMap(m=>order.map((_,j)=>order.map(i=>available[i]).with(j,m))).find(t=>PCF.legal(t));
      if(!saved)throw Error('fixture must contain a distinct legal saved lineup');
      const old=saved.map(m=>m.u);
      const raw={trainer:{id:654,since:1},lastTick:Date.now(),autoSwitch:true,mons,team:mons.slice(0,6).map(m=>m.uid),
        adv:{chapter:83,unlocked:101,badges:['Maître Hoenn','Maître Kalos']},travel:{to:['johto','hoenn','sinnoh','unova','kalos']},
        candy:{played:day,runs:0},eventTeams:{candy:old},items:{},under:{day,sent:0,used:{},slots:[],gems:{}},updatedAt:Date.now()};
      const snap=window.snap654=PCP.slim(raw);
      snap.program8={day,candy:'rock',bloc:{boss:71,taste:'atk'}};snap.eventTeams={candy:old};
      const init=`const B=browser,P=B.storage.local.get,BG_WORKERS=new Set(),BG_PAUSED=false,BG_REV=0;
        const bgActive=async()=>true,bgSwallow588=(where,e)=>{throw e};
        const calcData=async()=>{const D=PCP_APP.data();if(!PCF.ready())PCF.set(D.bloc,D.moves,D.species,D.evo)};
        const BG_W_EVT={acquire:()=>new Worker('evtworker.js'),drop(){},arm(){}};`;
      const calculate=new Function(init+source+';return evtPlan')();
      window.calculate654=m=>{requests654++;return calculate(m,{tab:1,deadline:Date.now()+28000})};
      await browser.storage.local.set({pcpSnap:snap,pcpEvtDay:{candy:{type:'rock',day}}});
      PCP_APP.setSnap(snap,'manual');PCEndgameView565.openFromPlanner();
    },background);
    await page.getByRole('button',{name:/各玩法最强队/}).click();
    const live=page.locator('[data-daily654]');
    await page.waitForFunction(()=>document.querySelector('[data-daily654]')?.innerText.includes('今日出战'));
    const info=await page.evaluate(()=>{
      const p=store654.pcpEvtPlan,r=p[p['last|candy|rock'].key].res;
      const daily=PCF.daily654(snap654,'rock',p,null);
      return {teams:r.rows314.map(r=>r.team.join(',')),winner:r.team,daily:daily.team,graduate:r.graduation654,old:snap654.eventTeams.candy,posts:traces654.slice(),requests:requests654};
    });
    assert.deepEqual(info.winner,info.daily);
    assert.equal(info.requests,1);
    assert.equal(info.graduate.team.join(','),'slot0,slot1,slot2,slot3,slot4,slot5');
    assert(info.teams.includes(info.graduate.team.join(','))&&info.teams.includes(info.old.join(',')));
    assert.equal(new Set(info.teams).size,info.teams.length);
    assert.equal(info.graduate.floors.length,12);
    assert.equal(info.posts.length,info.teams.length);
    assert.deepEqual(await page.evaluate(()=>reads654),[info.teams.length]);
    await page.getByText('查看逐层对手',{exact:true}).click();
    const floor=page.getByRole('spinbutton',{name:'查看第几层'});
    await floor.fill('90');await floor.press('Enter');
    const waves=page.locator('[data-fold631="foes654-rock"]');
    assert((await waves.innerText()).includes('无需对战'));
    await waves.getByText('下一层',{exact:true}).click();
    assert.equal(await floor.inputValue(),'91');
    assert.equal(await waves.locator('.eg565-team-grid > div').count(),6);
    const expected=await page.evaluate(()=>PCF.foes(PCP.ugDate(),91,'rock',721).map(i=>PCP_APP.data().species.sp[i].n));
    assert.deepEqual(await waves.locator('.eg565-team-grid > div > div').allTextContents(),expected);
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await page.setViewportSize({width,height});
      const panel=live.locator('..');
      await panel.evaluate(n=>n.scrollIntoView({block:'start',behavior:'instant'}));
      await page.waitForTimeout(100);
      const covered=await live.evaluate(n=>{
        const rect=n.getBoundingClientRect();
        return !n.contains(document.elementFromPoint(rect.x+15,rect.y+8));
      });
      assert.equal(covered,false,'current team readable at '+width);
      const overflow=await panel.evaluate(n=>[n,...n.querySelectorAll('summary,button,.eg565-team-grid,.eg565-team-grid > *')].some(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2));
      assert.equal(overflow,false,'hub width '+width);
      await panel.screenshot({path:'dist/cf654-'+engine+'-'+width+'.png',animations:'disabled'});
    }
    await page.getByRole('button',{name:/各玩法最强队/}).click();
    await page.waitForTimeout(200);
    assert.deepEqual(await page.evaluate(()=>[requests654,traces654.length]),[1,info.posts.length]);
    await page.getByRole('button',{name:'去今日糖厂看多打几层'}).click();
    await page.waitForFunction(()=>store654.pcpChecked403_candy?.n===12&&document.querySelector('[data-stage440="done"] [data-compare654]'));
    const check=await page.evaluate(()=>{
      const proof=store654.pcpChecked403_candy,p=store654.pcpEvtPlan;
      const day=PCF.daily654(snap654,'rock',p,proof);
      return {proof:proof.team,today:day.team,ref:proof.graduation654,comparison:document.querySelector('[data-compare654]').innerText,
        repeated:traces654.filter(t=>t==='slot0,slot1,slot2,slot3,slot4,slot5').length};
    });
    assert.deepEqual(check.today,check.proof);assert.deepEqual(check.ref,info.graduate);
    assert.equal(check.repeated,1);
    await page.evaluate(()=>PCEndgameView565.openFromPlanner());
    await live.waitFor();assert((await live.innerText()).includes(check.comparison));
    // Simulate a separate tab finishing a deeper comparison. The old cached
    // 12-run control remains paired with the training gains, never the picker.
    const deep=await page.evaluate(async()=>{
      const p=store654.pcpEvtPlan,r=p[p['last|candy|rock'].key].res;
      const team=r.graduation654.team,byUid=new Map(snap654.mons.map(m=>[m.u,m]));
      const day=PCP.ugDate(),floors=Array(32).fill(95);
      const proof={...store654.pcpChecked403_candy,team,at:Date.now(),n:32,score:95,lo:95,hi:95,
        key414:PCF.replay404(snap654,team.map(u=>byUid.get(u)),day,'rock',32).key,
        floors,receipts:floors.map(f=>PCF.predictRewards(f)),graduation654:{team,floors},pay:PCF.predictRewardsAvg(floors)};
      await browser.storage.local.set({pcpChecked403_candy:proof});
      return PCF.daily654(snap654,'rock',p,proof)?.team;
    });
    assert.deepEqual(deep,info.graduate.team);
    await page.waitForFunction(()=>document.querySelector('[data-daily654]')?.innerText.includes('32 趟'));
    await page.getByRole('button',{name:'去今日糖厂看多打几层'}).click();
    await page.waitForFunction(()=>document.querySelector('[data-winner654]')?.textContent.includes('32 趟'));
    assert.equal(await page.evaluate(()=>store654.pcpChecked403_candy.n),32);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'3 sizes',info.teams.length,'picker teams, replayed graduation once, proof and hub agree:',check.comparison);
  }catch(e){
    console.error(errors,await page.evaluate(()=>[document.querySelector('[data-daily654]')?.textContent,requests654,traces654.length,
      document.getElementById('main')?.innerText.slice(0,450),Object.keys(store654).slice(-5)]).catch(()=>[]));throw e;
  }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
