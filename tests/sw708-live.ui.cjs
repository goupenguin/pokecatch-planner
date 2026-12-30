'use strict';
// Full extension or userscript with the offline client's factory and settings.
// Supply the daily event, hold paired results, and test stale launch conditions.
// 0.6.354 supports only floor 1. The extra start selector is synthetic.
// Only native Game.save and Options handlers touch the disposable game profile.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const script=process.env.SCRIPT708,base=process.argv.includes('--baseline');
if(script)process.env.REF515='off';
if(base)assert.equal(JSON.parse(fs.readFileSync(path.resolve(process.env.CHROME515||'chrome','manifest.json'),'utf8')).version,'6.5.64');
process.env.BOX515='1544';
async function prepare(page){
  await page.addInitScript(()=>{
    const log=window.sw708={forecasts:0,paused:0,settings:0,switched:0,go:0,term:0};
    window.Worker=class extends Worker{
      postMessage(m,...args){
        if(!m?.experiment?.native224||m.experiment.paired403!==12)return super.postMessage(m,...args);
        this.tag708=true;
        const reply=f=>{
          const data={floors:Array(12).fill(f),receipts:Array.from({length:12},()=>PCF.predictRewards(f))};
          this.dispatchEvent(new MessageEvent('message',{data}));
        };
        if(m.experiment.autoSwitch===false){log.paused++;log.resume=()=>reply(70)}
        else{
          log.forecasts++;queueMicrotask(()=>reply(80));
        }
      }
      terminate(){if(this.tag708)log.term++;super.terminate()}
    };
    document.addEventListener('click',e=>{
      if(e.target.closest?.('#options-btn'))log.settings++;
      if(e.target.closest?.('[data-sw=autoswitch]')&&!e.isTrusted)log.switched++;
      if(e.target.closest?.('[data-cr-go],[data-tw-go],[data-evt-go]'))log.go++;
    },true);
  });
}
async function run(p,width,change){
  p.setDefaultTimeout(14000);
  if(script){await p.evaluate(()=>{delete window.browser});await p.addScriptTag({path:script})}
  const state=()=>p.evaluate(()=>({
    ...sw708,resume:!!sw708.resume,actual:real440.Game.S.autoSwitch,save:JSON.parse(localStorage.getItem('gachamon-save-v1')).autoSwitch,
    applied:window.__pcpDiagnostics20?.().applied,modal:!!document.querySelector('#modal-root.open'),
    card:document.querySelector('pcp-candy-forecast')?.innerText.slice(0,116),
    root:!!document.querySelector('#screen-raid.active #raid-root .cr-hero'),hidden:document.hidden,
    picker:!!document.querySelector('#evt-pick.open'),mode:window.__pcpDiagnostics20?.().mode,
    requested:window.__pcpDiagnostics20?.().requested,screen:document.querySelector('.screen.active')?.id,
    candy:!!document.querySelector('#candy-root .cr-hero'),head:document.querySelector('#raid-root')?.textContent.trim().slice(0,70)
  }));
  try{
    await p.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats);
    await p.evaluate(()=>{
      const a=real440,g=a.Game,s=g.S;
      s.adv.badges.push('Maître Hoenn');s.autoSwitch=false;s.candy={runs:0};s.stats.battles=44;
      s.eventTeams={...s.eventTeams,candy:s.team.slice()};
      document.querySelector('#options-btn').onclick=()=>a.Options.open();
      g.save();
    });
    await p.waitForFunction(()=>__pcpFastSave(['stats'])?.stats?.battles===44);
    await p.evaluate(()=>{
      const a=real440,day={day:PCP.ugDate(),type:'water'};
      a.Screens.team.leave?.();
      // Provide the daily event locally. Keep the original factory render,
      // options, trainer, team, save, and the planner's actual entry points.
      a.App.refresh=()=>{};
      // Without the event service, an unrelated failed raid sync redraws
      // the event home over the factory. Supply the settled daily state.
      a.Raids.ready=()=>true;
      Object.assign(a.CandyRun,{today:()=>day,loadDay:async()=>day,why:()=>null});
      const target=document.querySelector('#screen-raid');
      const root=target.querySelector('#raid-root')||target.appendChild(document.createElement('div'));
      root.id='raid-root';
      a.Screens.raid.page=()=>'candy';
      a.Screens.raid.render=()=>{
        if(!root.querySelector('#candy-root'))root.innerHTML='<div id="candy-root"></div>';
        root.querySelector('#candy-root').dataset.day=day.day;
        a.Screens.candy.render(()=>'');
      };
      // Native render normalizes the synthetic story progress. Wait for that
      // save before showing the screen, unless testing an in-flight change.
      a.Screens.raid.render();
      a.Game.S.stats.battles++;a.Game.save();
    });
    await p.waitForFunction(()=>__pcpFastSave(['stats'])?.stats?.battles===45);
    await p.evaluate(()=>{
      document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
      document.querySelector('#screen-raid').classList.add('active');window.current515='raid';
    });
    await p.waitForFunction(()=>sw708.paused===1,null,{timeout:8000});
    const before=await state();assert.equal(before.save,false);
    await p.evaluate(action=>{
      if(action==='start'){
        const root=document.querySelector('#raid-root .cr-body');
        if(root.querySelector('[data-cr-from]'))throw Error('check new client start options');
        root.insertAdjacentHTML('beforeend','<button class="on" data-cr-from="51">51</button>');
      }else if(action==='type')document.querySelector('#raid-root .cr-type .type[data-type],#raid-root .cr-hero .type[data-type]').dataset.type='fire';
      else if(action==='reenter')return sw708.resume();
      else if(action){
        const g=real440.Game;
        if(action==='swap')g.S.eventTeams.candy.reverse();
        else if(action==='owner')g.S.trainer.since++;
        else if(action==='xp')g.S.mons[600].xp=(g.S.mons[600].xp||0)+1;
        else if(action==='rank')g.S.mons[0].rank++;
        else throw Error('unknown scenario');
        g.save();
      }
      sw708.resume();
    },change);
    const expect=!change||change==='xp'||change==='reenter'||base;
    if(expect)await p.waitForFunction(id=>{
      const d=__pcpDiagnostics20();
      return d.applied>id&&d.applied===d.requested&&real440.Game.S.autoSwitch===true&&!document.querySelector('#modal-root.open');
    },before.applied);
    else await p.waitForFunction(({id,saved})=>{
      const d=__pcpDiagnostics20();
      return sw708.term>=2&&(!saved||d.applied>id&&d.applied===d.requested);
    },{id:before.applied,saved:['swap','owner','rank'].includes(change)});
    await p.waitForTimeout(300);
    const d=await state();
    assert.equal(d.go,0);assert.equal(d.modal,false);assert.equal(d.actual,expect);
    assert.equal(d.save,expect);if(expect)assert.ok(d.applied>before.applied);
    assert.equal(d.switched,+expect);assert.equal(d.settings,+expect);
    if(!base&&expect){assert.equal(d.forecasts,1);assert.equal(d.paused,1)}
    if(change==='reenter'){
      // A manual override lasts for the visit, even after swapping members.
      await p.evaluate(()=>document.querySelector('#options-btn').click());
      const dialog=p.locator('#modal-root .opt-modal');await dialog.waitFor({state:'attached'});
      if(!await dialog.locator('[data-sw=autoswitch]').count())await dialog.locator('[data-p=general]').evaluate(el=>el.click());
      const toggle=dialog.locator('[data-sw=autoswitch]');await toggle.focus();
      assert.equal(await toggle.getAttribute('aria-checked'),'true');
      await p.keyboard.press('Space');assert.equal(await toggle.getAttribute('aria-checked'),'false');
      await dialog.locator('.dc-x').evaluate(el=>el.click());
      await p.waitForFunction(()=>!document.querySelector('#modal-root.open'));
      await p.evaluate(()=>{const g=real440.Game;g.S.eventTeams.candy.reverse();g.S.stats.battles++;g.save()});
      await p.waitForFunction(()=>__pcpFastSave(['stats'])?.stats?.battles===46&&sw708.forecasts>1);
      await p.waitForTimeout(350);
      const manual=await state();
      assert.equal(manual.save,false);assert.equal(manual.paused,1);assert.equal(manual.switched,1);
      await p.evaluate(()=>document.querySelector('#screen-raid').classList.remove('active'));
      await p.waitForFunction(()=>!document.querySelector('pcp-candy-forecast'));
      await p.evaluate(()=>document.querySelector('#screen-raid').classList.add('active'));
      await p.waitForFunction(()=>sw708.paused===2);
      await p.evaluate(()=>sw708.resume());
      await p.waitForFunction(id=>real440.Game.S.autoSwitch&&__pcpDiagnostics20().applied>id&&!document.querySelector('#modal-root.open'),manual.applied);
      const again=await state();
      assert.equal(again.save,true);assert.equal(again.switched,2);assert.equal(again.settings,3);
      assert.equal(again.paused,2);assert.equal(again.forecasts,2);assert.equal(again.go,0);
    }
    console.log(base?'BASE':'PASS',p.context().browser().browserType().name(),width,script?'script':'extension',change||'unchanged',
      'native toggle and save',d.actual,'forecasts',d.forecasts,'off jobs',d.paused);
  }catch(e){console.log(await state());throw e}
}
(async()=>{
  const b=await pw[process.env.ENGINE407||'chromium'].launch({headless:true});
  try{
    for(const width of (process.env.WIDTH708||'390').split(',').map(Number))
      for(const mode of (process.env.CHANGE708||'start,type,keep,owner,swap,rank,xp,reenter').split(','))
        await setup(b,width,p=>run(p,width,mode==='keep'?'':mode),null,prepare);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
