'use strict';
// Local public client, synthetic roster. WeakRefs keep neither old controls
// nor their callbacks alive. Only Chromium exposes forced GC and heap data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium',off=process.env.REF515==='off';
const cycles=Number(process.env.CYCLES724||10),width=Number(process.env.WIDTH724||390);
const max=Number(process.env.BOX515=process.env.BOX515||1544);
const dir=path.resolve(process.env.CHROME515||'chrome');
const version=off?'off':JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).version;
const run=Date.now(),tag=process.env.TAG724||version;
assert.equal(require('./client673.cjs').selected?.id,'06354');
assert(Number.isInteger(cycles)&&cycles>=2);
async function prepare(p){
  await p.evaluate(()=>{
    const a=real440,g=a.Game,s=g.S;
    s.eventTeams={...s.eventTeams,'under:0':[1,2,3]};
    s.stats.battles=1000;g.save();a.Screens.team.render();
    const byGroup=new Map(),seen=new WeakSet(),reused={},team=JSON.stringify(s.team),money=s.money;
    window.probe724={
      mark(group,selector){
        if(!byGroup.has(group))byGroup.set(group,[]);
        const list=byGroup.get(group),nodes=document.querySelectorAll(selector);
        if(!nodes.length)throw Error('empty '+group);
        for(const n of nodes){
          if(!seen.has(n)){seen.add(n);list.push(new WeakRef(n))}
          else reused[group]=(reused[group]||0)+1;
        }
        return nodes.length;
      },
      stats(){
        const groups={};
        for(const [k,list] of byGroup){
          let alive=0,detached=0;
          for(const ref of list){const n=ref.deref();if(n)n.isConnected?alive++:detached++}
          groups[k]={total:list.length,alive,detached,released:list.length-alive-detached,reused:reused[k]||0};
        }
        return {groups,visible:!document.hidden,box:s.mons.length,unedited:team===JSON.stringify(s.team)&&
          s.money===money&&!s.under.sent&&JSON.stringify(s.eventTeams['under:0'])==='[1,2,3]'};
      },
      picker(){
        a.EventTeam.open('under:0',{key:'under:0',size:3,noBoss:true,label:'Expedition',cap:100,
          log:{html:()=>'<p>Demo</p>',use:()=>{}},
          head:()=>'<span class="evt-leg ug-leg"></span><h2>队伍 1 · 地下通道</h2><span class="ug-theme">水淹</span>'});
      },
      openGuide(){a.Guide.open()},
      openModal(){a.UI.modal({className:'dexcard-modal',body:'<p>Demo</p>',actions:[{label:'OK',cls:'primary'}]})}
    };
  });
}
async function trial(p,db){
  if(off)await prepare(p);
  const cdp=engine==='chromium'?await p.context().newCDPSession(p):null;
  if(cdp)await cdp.send('Performance.enable');
  const save=db.prepare('insert into samples values(?,?,?,?,?,?,?)');
  const rows=[],tick=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  async function sample(n){
    await p.waitForTimeout(450);
    let metrics={};
    if(cdp){
      await cdp.send('HeapProfiler.collectGarbage');
      const report=await cdp.send('Performance.getMetrics');
      const fields=['JSEventListeners','Nodes','Documents','JSHeapUsedSize','TaskDuration','ScriptDuration'];
      metrics=Object.fromEntries(report.metrics.filter(x=>fields.includes(x.name)).map(x=>[x.name,x.value]));
    }
    const row={...await p.evaluate(()=>probe724.stats()),...metrics,workers:p.workers().length};
    assert(row.visible&&row.unedited&&row.box===max,JSON.stringify(row));
    save.run(run,tag,version,engine,width,n,JSON.stringify(row));rows.push(row);
    console.log('sample',n,row.JSEventListeners,row.Nodes,row.workers,row.JSHeapUsedSize,JSON.stringify(row.groups));
  }
  const mark=(key,selector)=>p.evaluate(([k,s])=>probe724.mark(k,s),[key,selector]);
  const close=async(button,open)=>{
    await p.locator(button).first().tap();
    await p.locator(open).first().waitFor({state:'detached'});await tick();
  };
  for(let i=0;i<cycles;i++){
    if(!off){
      const tab=p.locator('[data-qtab679=train]');
      await tab.tap();
      await p.locator('[data-quid679]').first().waitFor();
      assert.equal(await mark('quick','[data-quid679]'),36);
      await close('[data-qtab679=train]','[data-quid679]');
    }
    await p.evaluate(()=>probe724.picker());
    await p.locator('#evt-pick.open #evt-pc .pc-cell').first().waitFor();await p.waitForTimeout(300);
    await mark('picker','#evt-pick.open #evt-pc .pc-cell');
    const overlay='[data-pcp=picker-marks] .pm-chip,[data-pcp=picker-marks] .pm-box';
    if(!off&&await p.locator(overlay).count())await mark('marks',overlay);
    await close('#evt-pick.open [data-evt-close]','#evt-pick.open');
    await p.evaluate(()=>probe724.openGuide());
    await p.locator('#modal-root.open .gd-page').waitFor();
    await mark('guide','#modal-root.open .gd-in button');
    await close('#modal-root.open .gd-in .dc-x','#modal-root.open');
    await p.evaluate(()=>probe724.openModal());
    await p.locator('#modal-root.open .modal-actions button').first().waitFor();
    await mark('modal','#modal-root.open .modal-actions button');
    await close('#modal-root.open .modal-actions button','#modal-root.open');
    if([0,1,Math.floor(cycles/2),cycles-1].includes(i))await sample(i+1);
  }
  await p.waitForTimeout(2200);await sample(cycles+1);
  if(cdp){
    const start=rows[1],last=rows.at(-1);
    assert(last.workers<=start.workers,'worker growth after warmup');
    assert(last.JSEventListeners<=start.JSEventListeners,'listeners grew after warmup');
    for(const key of (off?['guide','modal']:['quick','guide','modal'])){
      const r=last.groups[key];assert.equal(r.released,r.total,key+' retained controls');
    }
    assert(last.groups.picker.reused>0,'native grid should reuse cells');
    assert.equal(last.groups.picker.detached,0,'detached cells held');
    assert.equal(last.groups.picker.alive,await p.locator('#evt-pick #evt-pc .pc-cell').count());
    if(!off)assert.equal(last.groups.marks.released,last.groups.marks.total,'picker hints retained');
  }
  if(cdp)await cdp.detach();
  console.log('DONE',version,engine,width,cycles,run);
}
(async()=>{
  fs.mkdirSync('dist',{recursive:true});
  const db=new DatabaseSync('dist/life724.sqlite');
  db.exec('pragma busy_timeout=5000;create table if not exists samples(run integer,tag text,version text,engine text,width integer,cycle integer,metrics text,primary key(run,tag,engine,width,cycle))');
  const b=await pw[engine].launch({headless:true});
  try{await setup(b,width,p=>trial(p,db),prepare)}finally{await b.close();db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
