'use strict';
// Intercept all requests, including the planner's real calculation worker.
// Only the inventory and extension storage are synthetic.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,firefox}=require('playwright');
const root=path.resolve(__dirname,'../chrome'),shots=process.env.PCP_SHOTS;
const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
const app=source.replace('window.PCP_APP={setSnap,',`window.PCP_APP={
  setup874(){
    const eg=D.endgame565,day=PCP.ugDate(),trios=Object.values(eg.ug);
    const ids=trios[3].concat([trios[0][0],trios[7][1]]).map(p=>p[0]);
    const mons=ids.map((id,j)=>({id,uid:'member'+j,level:100,rank:5,shiny:true}));
    const s=PCP.slim({trainer:{id:22,since:12},mons,team:[],adv:{chapter:0,unlocked:101,badges:[],gifts:{}},
      under:{day,extra:3,sent:0,slots:[],used:{},next:Object.keys(eg.ug).slice(0,4),regionBlocked:[]}}, {client640:true,client641:true});
    for(const m of s.mons){
      const [up,h]=eg.tastes[m.i];
      m.taste={up:{[up]:25},h};
    }
    s.mons.push({...s.mons[0],u:'f:123',i:trios[4][0][0],borrowed:true});
    s.mons.push({...s.mons[0],u:'plain',i:trios[4][0][0],s:false});
    PCP.trainingSnapshot874(s);
    SNAP=s;C.setTiers(s);SH=C.shinyCtx(s);
    this.list874();
    return s;
  },
  list874(){
    TAB='ug';MAINHTML=null;render();
  },
  detail874(results){
    const old=PCP_CACHE.getTag;
    try{
      PCP_CACHE.getTag=t=>results[t]?{res:results[t]}:null;
      TAB='lv';MAINHTML=null;trainingView='plan';paintMain(ugUltimateCard('ug:all'),false);
    }finally{PCP_CACHE.getTag=old}
  },
  info874(){
    const plan=ugSource301(),groups=plan.order.map(j=>plan.zone[plan.keys[j]]);
    const need=collection(SNAP).goals,all=groups.flatMap(t=>t.ids);
    return {groups,need,all,mode:ugMode874(),names:Object.fromEntries(all.map(i=>[i,nm(i)])),snap:SNAP};
  },
  setSnap,`);
assert.notEqual(app,source);
async function run(browser){
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  const engine=browser.browserType().name();
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname);
    if(u.origin!=='http://localhost'||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
    return u.pathname==='/app.js'?r.fulfill({contentType:'text/javascript',body:app}):r.fulfill({path:file});
  });
  await page.addInitScript(version=>{
    const memory={};
    window.browser={runtime:{id:'fixture',getURL:x=>location.origin+'/'+x,getManifest:()=>({version}),sendMessage:async()=>({}),onMessage:{addListener(){}}},
      storage:{local:{get:async()=>memory,set:async o=>Object.assign(memory,o),remove:async()=>{}},onChanged:{addListener(){}}}};
  },require('../chrome/manifest.json').version);
  await page.goto('http://localhost/planner.html');
  await page.waitForFunction(()=>window.PCP_APP?.data()?.endgame565);
  const original=await page.evaluate(()=>PCP_APP.setup874());
  const results=await page.evaluate(s=>new Promise((resolve,reject)=>{
    const worker=new Worker('worker.js'),out={};
    const finish=err=>{worker.terminate();clearTimeout(timer);err?reject(Error(err)):resolve(out)};
    const timer=setTimeout(()=>finish('no worker result'),90000);
    worker.onerror=e=>finish(e.message);
    worker.onmessage=({data:d})=>{
      if(d.t==='fail'||d.res?.err)return finish(d.err||d.res.err);
      if(d.t==='done')out[d.tag]=d.res;
      if(d.t==='idle')finish();
    };
    const jobs=['obtainable','all'].map(mode=>({tag:'ugult|'+mode,key:mode,job:{k:'ugult',mode,ids:PCP_APP.data().guides._theo}}));
    worker.postMessage({t:'run',base:location.origin+'/data/',jobs,gen:1,id:1,ver:'874',snap:s});
  }),original);
  assert.equal(Object.keys(results).length,2);
  const click=selector=>page.locator(selector).first().click();
  const open=async()=>{
    await page.evaluate(()=>PCP_APP.list874());
    const d=page.locator('[data-fold="ug-pool301"]');
    await d.waitFor();
    if(!await d.evaluate(el=>el.open))await d.locator('>summary').click();
    const summary=d.locator('summary').filter({hasText:'最终版'}).first();
    await summary.waitFor();
    if(!await summary.evaluate(el=>el.parentElement.open))await summary.click();
    await page.locator('[data-ug-team]').first().waitFor();
  };
  async function geometry(name,width,sel){
    const bad=await page.evaluate(sel=>[document.documentElement,...document.querySelectorAll(sel)]
      .filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>[n.tagName,n.className,n.scrollWidth-n.clientWidth]),sel);
    assert.deepEqual(bad,[],engine+' '+name+' '+width+' '+JSON.stringify(bad));
    if(shots){
      fs.mkdirSync(shots,{recursive:true});
      await page.screenshot({path:path.join(shots,engine+'-'+name+'-'+width+'.png')});
    }
  }
  // This extra, lazily rendered list lives on the same page as the ten
  // teams. Leave its bench open during the change so stale data is visible.
  await open();
  const eg=require('../chrome/data/endgame565.json');
  const b=Object.keys(eg.ug).find(k=>JSON.stringify(eg.ugBench[k])!==JSON.stringify(eg.allMega.ugBench[k]));
  assert(b);
  const comparison=page.locator('[data-fold="theory84"]');
  const zone=comparison.locator('[data-theo-ug="'+b+'"]');
  const bench=zone.locator('[data-fold631="'+b+'-bench"]');
  for(const el of [comparison,zone,bench]){
    await el.waitFor();
    if(!await el.evaluate(e=>e.open))await el.locator('>summary').click();
  }
  for(const mode of ['obtainable','all','obtainable']){
    const button=page.locator('[data-ug302] [data-ugmode="'+mode+'"]');
    if(await button.getAttribute('aria-pressed')!=='true')await button.click();
    await page.locator('[data-ug302] [data-ugmode="'+mode+'"][aria-pressed=true]').waitFor();
    await bench.locator('[data-mon631]').nth(14).waitFor();
    const data=mode==='all'?eg.allMega:eg;
    assert((await comparison.locator('[data-ug-compare301] p').first().innerText()).includes(mode==='all'?'含全传说 Mega':'当前可得'));
    assert.deepEqual(await bench.locator('[data-mon631]').evaluateAll(ns=>ns.map(n=>n.dataset.mon631)),data.ugBench[b].map(p=>p.join(':')));
  }
  console.log('PASS',engine,'open zone and 15 substitutes in both directions');
  for(const [width,height] of [[390,844],[820,1180],[1280,800],[320,740]]){
    await page.setViewportSize({width,height});
    for(const mode of ['obtainable','all']){
      await open();
      const button=page.locator('[data-ug302] [data-ugmode="'+mode+'"]');
      if(await button.getAttribute('aria-pressed')!=='true'){
        await button.click();
        await page.locator('[data-ug302] [data-ugmode="'+mode+'"][aria-pressed=true]').waitFor();
      }
      const info=await page.evaluate(()=>PCP_APP.info874()),res=results['ugult|'+mode];
      assert.equal(info.mode,mode);
      assert.equal(res.ugSamples,64);
      assert.deepEqual(info.snap.mons,original.mons,'must not modify party');
      assert.equal(new Set(info.all).size,36);
      assert.deepEqual(new Set(info.need.map(x=>x.id)),new Set(info.all));
      const shown=await page.locator('[data-ug-team]').evaluateAll(nodes=>nodes.map(n=>({
        b:n.dataset.ugTeam,ids:[...n.querySelectorAll('[data-form],[data-ug-target]')].map(m=>Number(m.dataset.form||m.dataset.ugTarget)),head:n.querySelector('b').innerText})));
      assert.equal(shown.length,10);
      for(const [i,row] of shown.entries()){
        const t=info.groups[i];
        assert.equal(row.b,t.b);assert.deepEqual(row.ids,t.ids);
        assert(row.head.includes(t.floor.toFixed(1)+' 层'));
        assert.deepEqual(res.allocation[i].ids,t.ids);
        assert.equal(res.allocation[i].floor,t.floor);
      }
      const reference=require('../chrome/data/endgame565.json');
      const tier=mode==='all'?reference.allMega:reference;
      for(const z of info.groups)assert.deepEqual(z.ids,tier.ug[z.b].map(p=>p[0]),'checked scope '+mode);
      assert.deepEqual(await page.evaluate(()=>PCP_APP.data().endgame565[PCEndgameView565.activeScope()]?.ugBench||PCP_APP.data().endgame565.ugBench),tier.ugBench);
      await button.evaluate(n=>n.scrollIntoView({block:'center'}));
      await geometry('list-'+mode,width,'[data-ug-team], [data-ug-team] *, [data-ug302] button');
      await click('[data-ug302] [data-jump=ug631]');
      const fold=page.locator('[data-fold631="study663"]>summary');
      await fold.waitFor();
      if(!await fold.evaluate(el=>el.parentElement.open))await fold.click();
      await page.locator('[data-group663]').nth(9).waitFor();
      assert.equal(await page.locator('[data-eg-scope610][aria-pressed=true]').getAttribute('data-eg-scope610'),mode==='all'?'allMega':'open');
      const groups=await page.locator('[data-group663]').evaluateAll(ns=>ns.map(n=>({
        ids:[...n.querySelectorAll('[data-mon631]')].map(c=>+c.dataset.mon631.split(':')[0]),title:n.querySelector('strong').textContent})));
      for(const [i,g] of groups.entries()){
        assert.deepEqual(g.ids,shown[i].ids);
        assert(g.title.includes(info.groups[i].floor.toFixed(1)+' 层'));
      }
      await fold.evaluate(n=>n.scrollIntoView({block:'center'}));
      await geometry('endgame-'+mode,width,'[data-ug663], [data-group663] *');
      await page.evaluate(res=>PCP_APP.detail874(res),results);
      await click('[data-fold="ug-zone301"]>summary');
      const zones=await page.locator('[data-ug-zone]').evaluateAll(ns=>ns.map(n=>({b:n.dataset.ugZone,head:n.querySelector('.train-head').textContent,names:[...n.querySelectorAll('.train-member strong')].map(x=>x.textContent.replace(/ ✨$/,''))})));
      assert.equal(zones.length,12);
      for(const [i,z] of zones.entries()){
        const t=info.groups[i];
        assert.equal(z.b,t.b);assert.deepEqual(z.names,t.ids.map(id=>info.names[id]));
        assert(z.head.includes(t.floor.toFixed(1)+' 层'));
      }
      await page.locator('[data-ug-zone]').first().evaluate(n=>n.scrollIntoView({block:'center'}));
      await geometry('detail-'+mode,width,'[data-ug-zone], .train-head, .train-member');
      console.log('PASS',engine,width,height,mode,'worker, today, 30/36, training, collection');
    }
  }
  await open();
  const demand=page.locator('[data-ug-demand]');
  if(await demand.getAttribute('aria-expanded')==='true')await demand.click();
  await page.locator('[data-ug-demand][aria-expanded=false]').waitFor();
  // Isolate the lazy list from dispatch results. The two trios exchange
  // positions when one loses a rank, with the same ownership count.
  const finalSelector='[data-ug-team]';
  const ordered=await page.locator(finalSelector).evaluateAll(ns=>ns.map(n=>n.dataset.ugTeam));
  const six=ordered.slice(0,2).flatMap(b=>eg.ug[b].map(([i])=>i));
  const update=async (incomplete,source,mark)=>{
    await page.evaluate(({six,original,incomplete,source,mark})=>{
      const s=structuredClone(original),eg=PCP_APP.data().endgame565;
      s.mons=six.map((i,j)=>{
        const [up,h]=eg.tastes[i];
        return {i,u:'u'+i,l:100,r:j===incomplete?4:5,w:'box',s:true,taste:{up:{[up]:25},h}};
      });
      s.readAt=Date.now();s._sig='snap'+mark;s._calcSig='rank'+incomplete;
      PCP_APP.setSnap(s,source);
    },{six,original,incomplete,source,mark});
    const top=ordered[incomplete===0?1:0];
    await page.waitForFunction(top=>document.querySelector('[data-fold="ug-pool301"]>summary')?.textContent.includes('6/30')&&
      document.querySelector('[data-ug-team]')?.dataset.ugTeam===top,top);
    assert.match(await page.locator('[data-fold="ug-pool301"]>summary').innerText(),/6\/30/);
    assert.match(await page.locator(finalSelector).nth(1).innerText(),/4→5阶/);
  };
  await update(3,'manual',1);
  await update(0,'manual',2);
  await update(3,'live572',3);
  await page.locator(finalSelector).first().evaluate(n=>window.stable874=n);
  await update(3,'live572',4);
  assert(await page.evaluate(()=>window.stable874===document.querySelector('[data-ug-team]')));
  console.log('PASS',engine,'rank change with identical ownership, manual and live, stable repeat');
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  for(const launcher of [chromium,firefox]){
    const browser=await launcher.launch({headless:true});
    try{await run(browser)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
