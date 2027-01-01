'use strict';
// Intercept all requests, including the planner's real calculation worker.
// Only the inventory and extension storage are synthetic.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,firefox}=require('playwright');
const root=path.resolve(__dirname,'../chrome'),shots=process.env.PCP_SHOTS;
const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
const app=source.replace('window.PCP_APP={setSnap,',`window.PCP_APP={
  routeReply874(b,floor){
    const old=PCP_CACHE.getTag,root=document.querySelector('[data-fold="theory84"]');
    const bench=root.querySelector('[data-fold631="'+b+'-bench"]');
    try{
      PCP_CACHE.getTag=(tag,...args)=>tag==='ugday'?{res:{zoneExcl:{[b]:{floor}}}}:old.call(PCP_CACHE,tag,...args);
      refreshUgComparison874(root);
      const row=root.querySelector('[data-theo-ug="'+b+'"]');
      return [bench===row.querySelector('[data-fold631="'+b+'-bench"]'),
        row.querySelectorAll('.eg631-bench-grid [data-mon631]').length,
        row.querySelector('summary').textContent.includes('第 '+floor+' 层）')];
    }finally{PCP_CACHE.getTag=old}
  },
  bossAlternatives874(){
    const list=[248,473,461,464,471,131,409,142,376,149,9,130,229,3,429,65];
    const s=structuredClone(SNAP);
    s.mons=list.map(i=>({i,u:'boss'+i,s:true,l:100,r:5,w:'box'}));
    s._sig=s._calcSig='alternatives';
    setSnap(s,'manual');
    const alts=Array.from({length:10},(_,j)=>({ids:list.slice(j,j+6)}));
    const calls=[],boss=C.bossWin;
    C.bossWin=(id,team,sh,n,...rest)=>{
      const out=boss(id,team,sh,n,...rest);
      if(+id===145&&n===600)calls.push(pcW(out.win));
      return out;
    };
    const box=document.createElement('div');
    box.id='boss-alts874';
    box.innerHTML=altList(alts,()=>'', 'boss',145);
    document.body.append(box);
    window.trials874=calls;
    const root=D.endgame565;
    const unique=eg=>[...new Set(Object.values(eg.ugAlts).flat().flatMap(a=>a.ids))];
    return {blocked:unique(root).filter(i=>!trainingOpen874(i)),
      future:unique(root.allMega).filter(i=>!trainingOpen874(i)),calls};
  },
  sharedBoss874(bid,rank,alternate,opt={}){
    const {away=false,permute=false,illegal=false,missingData=false,owner=101,rankOther=rank,otherMissing=false,unobtainableId=null,clearMemo=true,godBonus=0,useArceus=false}=typeof opt==='boolean'?{away:opt}:opt;
    const list=useArceus?[49301,473,461,464,471,131,409]:[248,473,461,464,471,131,409];
    const ids=illegal?[list[0],list[0],...list.slice(2,6)]:list.slice(0,6),second=list.slice(1);
    const s=structuredClone(SNAP);
    s.seed={id:owner,since:12};
    s.mons=list.filter((_,j)=>!(otherMissing&&j===6)).map((i,j)=>({i,u:'same'+owner+'-'+i,s:true,l:100,r:j===6?rankOther:rank,w:'box',godAway736:away&&j===0}));
    if(useArceus){
      s.god736={count:18,mastered:[49301],bonus:godBonus,faces:[s.mons[0]]};
    }
    s.dexCaught=[];s.dexShiny=[];s.elite={};s.bossWeather={};
    s._sig=s._calcSig=JSON.stringify([bid,rank,rankOther,alternate,away,permute,illegal,missingData,owner,otherMissing,godBonus,useArceus]);
    if(clearMemo)memo94.clear();
    setSnap(s,'manual');
    const first={ids,win:1,dealt:1},okTeam=permute?{ids:ids.slice().reverse(),win:1,dealt:1}:first,other={ids:second,win:.8,dealt:.95};
    const alts=[first,other];
    if(unobtainableId)alts.push({ids:[unobtainableId,...ids.slice(1)],win:.9,dealt:.96});
    const tag='theo|boss|'+bid+'|6',prior=PCP_CACHE.getTag,win=C.bossWin;
    const theory={...(alternate?other:first),ok:okTeam,alts,
      bossStage:C.bossStage(tag,s),bossModel:C.bossModel677(s),battleStamp736:C.battleStamp736(s,bid)};
    const calls600=[],calls1000=[],sameKey=ids.slice().sort((a,b)=>a-b).join();
    let same1000=0,same600=0;
    try{
      PCP_CACHE.getTag=k=>k===tag?{res:theory}:null;
      C.bossWin=(id,team,sh,n,...rest)=>{
        if(missingData&&+id===bid)return {invalid:true,reason:'missing-combat-data'};
        const k=team.map(m=>m.i).slice().sort((a,b)=>a-b).join();
        const isBase=team.length===ids.length&&k===sameKey&&team.every(m=>!m._o&&m.r===rank&&m.l===100&&m.s);
        if(+id===bid&&n===600){calls600.push(team.map(m=>m.i).join());if(isBase)same600++}
        if(+id===bid&&n===1000){calls1000.push(team.map(m=>m.i).join());if(isBase)same1000++}
        return win(id,team,sh,n,...rest);
      };
      const root=document.createElement('section');
      root.innerHTML=theoBossSection({bid,size:6,rule:C.BOSSRULE.plain});
      const box=root.querySelector('[data-alt874="boss"]'),closed600=calls600.length,beforeExpand1000=same1000;
      box.open=true;fillAlternatives874(box);
      const afterExpand600=calls600.length,afterExpand1000=same1000;
      box.open=false;box.open=true;fillAlternatives874(box);
      const afterReopen600=calls600.length,afterReopen1000=same1000;
      root.id='boss-shared874';
      document.getElementById('boss-shared874')?.remove();
      root.className='card';
      document.querySelector('#main').prepend(root);
      const row=box.querySelector('[data-team874="'+ids.join()+'"]');
      const otherRow=box.querySelector('[data-team874="'+second.join()+'"]');
      const advice=root.querySelector('details + h4 + p');
      const ref1000=missingData?{invalid:true,reason:'missing-combat-data'}:win(bid,ids.map(ownBest),SH,1000);
      const ref600=missingData?{invalid:true,reason:'missing-combat-data'}:win(bid,ids.map(ownBest),SH,600);
      const otherRef600=otherMissing||missingData?null:win(bid,second.map(ownBest),SH,600);
      return {
        closed:closed600,calls:calls600,same1000,same600,beforeExpand1000,afterExpand1000,afterReopen1000,
        afterExpand600,afterReopen600,
        value:row?.textContent||'',otherValue:otherRow?.textContent||'',
        expected:ref1000.invalid?null:pcW(ref1000.win),expected600:ref600.invalid?null:pcW(ref600.win),
        otherExpected:otherRef600&&!otherRef600.invalid?pcW(otherRef600.win):null,
        actual:ref1000.trial?.n,detail:advice?.textContent||'',other:second.join(),
        invalid:!!ref1000.invalid,feasTexts:[...box.querySelectorAll('.t10-r .fz')].map(n=>n.textContent),
        gradTexts:[...box.querySelectorAll('.t10-r b')].map(n=>n.textContent),
        cellCount:box.querySelectorAll('[data-team874]').length
      };
    }finally{C.bossWin=win;PCP_CACHE.getTag=prior}
  },
  async bossLiveRefresh874(){
    const list=[248,473,461,464,471,131,409],ids=list.slice(0,6),second=list.slice(1);
    const first={ids,win:1,dealt:1},other={ids:second,win:.8,dealt:.95};
    const bid=249,tag='theo|boss|'+bid+'|6',prior=PCP_CACHE.getTag,win=C.bossWin;
    const calls=[];
    const flush=()=>new Promise(r=>{moving218=0;setTimeout(()=>requestAnimationFrame(()=>r()),40)});
    const buildSnap=(owner,rank1,rankOther,tick)=>{
      const s=structuredClone(SNAP);
      s.seed={id:owner,since:12};
      s.mons=list.map((i,j)=>({i,u:'live'+owner+'-'+i,s:true,l:100,r:j===6?rankOther:rank1,w:'box'}));
      s.dexCaught=[];s.dexShiny=[];s.elite={};s.bossWeather={};
      s.money=tick;s.readAt=1700000000000+tick;
      s._sig='live'+owner+':'+rank1+':'+rankOther+':'+tick;
      s._calcSig='calc'+owner+':'+rank1+':'+rankOther;
      return s;
    };
    try{
      memo94.clear();
      PCP_CACHE.getTag=k=>k===tag?{res:{...first,ok:first,alts:[first,other],
        bossStage:C.bossStage(tag,SNAP),bossModel:C.bossModel677(SNAP),battleStamp736:C.battleStamp736(SNAP,bid)}}:null;
      C.bossWin=(id,team,sh,n,...rest)=>{
        if(+id===bid)calls.push([n,team.map(m=>m.i).join()]);
        return win(id,team,sh,n,...rest);
      };
      TAB='bosses';MAINHTML=null;
      setSnap(buildSnap(301,0,0,1),'manual');
      await flush();
      BOPEN=String(bid);render();
      await flush();
      const box1=document.querySelector('#bdetail [data-alt874="boss"]');
      const closedCalls600=calls.filter(c=>c[0]===600).length;
      box1.open=true;fillAlternatives874(box1);
      const afterOpenCalls600=calls.filter(c=>c[0]===600);
      const otherBefore=box1.querySelector('[data-team874="'+second.join()+'"]').textContent;
      const sameBefore=box1.querySelector('[data-team874="'+ids.join()+'"]').textContent;
      // Counter-only tick must do zero work.
      const beforeTick=calls.length;
      setSnap(buildSnap(301,0,0,2),'live572');
      await flush();
      const afterTickDelta=calls.length-beforeTick;
      // Change only candidate #2's 7th member rank 0 -> 4 (same "待练 战槌龙" feas text -> same raw578!).
      const beforeOtherChange=calls.length;
      setSnap(buildSnap(301,0,4,3),'manual');
      await flush();
      const box2=document.querySelector('#bdetail [data-alt874="boss"]');
      const otherAfter=box2.querySelector('[data-team874="'+second.join()+'"]').textContent;
      const sameAfterOther=box2.querySelector('[data-team874="'+ids.join()+'"]').textContent;
      const otherChangeCalls600=calls.slice(beforeOtherChange).filter(c=>c[0]===600);
      // Change candidate #1 rank 0 -> 5 while open -> both cells and advice refresh.
      const beforeRank5=calls.length;
      setSnap(buildSnap(301,5,4,4),'manual');
      await flush();
      const box3=document.querySelector('#bdetail [data-alt874="boss"]');
      const sameAtRank5=box3.querySelector('[data-team874="'+ids.join()+'"]').textContent;
      const adviceAtRank5=document.querySelector('#bdetail details + h4 + p')?.textContent||'';
      const rank5Calls600=calls.slice(beforeRank5).filter(c=>c[0]===600);
      // Switch account to owner 302 with rank 0 -> must not reuse owner 301's 100% cache, starts closed (0 calls to 600).
      const beforeOwner=calls.length;
      setSnap(buildSnap(302,0,0,5),'manual');
      await flush();
      BOPEN=String(bid);render();
      await flush();
      const box4=document.querySelector('#bdetail [data-alt874="boss"]');
      const ownerClosedOpen=box4.open;
      const ownerClosedCalls600=calls.slice(beforeOwner).filter(c=>c[0]===600).length;
      box4.open=true;fillAlternatives874(box4);
      const ownerSame=box4.querySelector('[data-team874="'+ids.join()+'"]').textContent;
      const ownerOther=box4.querySelector('[data-team874="'+second.join()+'"]').textContent;
      const ownerAdvice=document.querySelector('#bdetail details + h4 + p')?.textContent||'';
      return {
        closedCalls600,afterOpenCalls600,otherBefore,sameBefore,afterTickDelta,
        box2Open:box2.open,otherAfter,sameAfterOther,otherChangeCalls600,
        box3Open:box3.open,sameAtRank5,adviceAtRank5,rank5Calls600,
        ownerClosedOpen,ownerClosedCalls600,ownerSame,ownerOther,ownerAdvice
      };
    }finally{C.bossWin=win;PCP_CACHE.getTag=prior;BOPEN='';TAB='ug';MAINHTML=null}
  },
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
  // An already expanded theme and bench can survive a save tick even if
  // their outer summary did not change. Use identical timestamps, a
  // stronger normal copy and an acquired plate form in all alternatives.
  if(await demand.getAttribute('aria-expanded')==='false')await demand.click();
  const current=page.locator('[data-ug302] [data-ugmode="obtainable"]');
  if(await current.getAttribute('aria-pressed')!=='true')await current.click();
  await page.locator('[data-ug302] [data-ugmode="obtainable"][aria-pressed=true]').waitFor();
  const members=Array.from(new Set([eg.ug[b].map(p=>p[0]),eg.ugBench[b].map(p=>p[0]),...eg.ugAlts[b].map(a=>a.ids)].flat()));
  const starter=eg.ug[b][0][0],substitute=eg.ugBench[b][0][0];
  const alternatives=zone.locator('.top10');
  const setRoster=async (rank,src,tick,owner=21)=>{
    await page.evaluate(({original,members,starter,substitute,rank,src,tick,owner})=>{
      const s=structuredClone(original),eg=PCP_APP.data().endgame565;
      s.seed={...s.seed,id:owner};
      s.mons=members.map(i=>{
        const [up,h]=eg.tastes[i];
        return {i,u:'u'+i,l:100,r:i===starter||i===substitute?rank:5,w:'box',s:true,taste:{up:{[up]:25},h}};
      });
      s.mons.unshift({...s.mons[0],u:'plain',r:5,s:false});
      s._sig='theme'+tick+':'+owner;s._calcSig='themeRank'+rank+':'+owner;s.money=tick;s.readAt=1700000000000;
      PCP_APP.setSnap(s,src);
    },{original,members,starter,substitute,rank,src,tick,owner});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  const stage=async()=>{
    for(const el of [comparison,zone,bench]){
      await el.waitFor();
      if(!await el.evaluate(e=>e.open))await el.locator('>summary').click();
    }
    await bench.locator('[data-mon631]').nth(14).waitFor();
  };
  const check=async state=>{
    for(const [grid,id] of [['wave',starter],['bench',substitute]]){
      const cell=zone.locator('.eg631-'+grid+'-grid [data-mon631="'+id+':1"] .eg631-'+state).first();
      await cell.waitFor({state:'visible',timeout:3500});
    }
  };
  await comparison.evaluate(n=>n.open=false);
  await page.evaluate(b=>{
    window.depths874=[];
    const depth=PCC.ugDepth;
    PCC.ugDepth=(...args)=>{
      const value=depth(...args);
      if(args[0]===b&&args[4]===80&&args[5]===5)depths874.push(value.toFixed(1));
      return value;
    };
  },b);
  await setRoster(5,'manual',1);
  await stage();await check('done');
  for(const floor of [123,178,178]){
    const response=await page.evaluate(([b,floor])=>PCP_APP.routeReply874(b,floor),[b,floor]);
    assert.deepEqual(response,[true,15,true],'late dispatch report must only update the current depth');
  }
  await comparison.evaluate((root,b)=>{
    const report=window.blank874={count:0};
    window.watch874=new MutationObserver(()=>{
      const panel=root.querySelector('[data-fold631="'+b+'-bench"]');
      if(!panel?.open||panel.querySelectorAll('[data-mon631]').length!==15)report.count++;
    });
    watch874.observe(root,{childList:true,subtree:true});
  },b);
  await setRoster(4,'manual',2);await check('todo');
  await setRoster(5,'live572',3);await check('done');
  await setRoster(4,'live572',4);await check('todo');
  await bench.evaluate(n=>window.bench874=n);
  await setRoster(4,'live572',5);await check('todo');
  assert(await bench.evaluate(n=>window.bench874===n),'counter-only tick replaced bench');
  assert.equal(await alternatives.locator('.t10-r small').filter({hasText:'你现在'}).count(),0,'collapsed comparisons should not simulate');
  assert.deepEqual(await page.evaluate(()=>window.depths874),[],'collapsed underground list ran a trial');
  await alternatives.locator('>summary').click();
  await alternatives.locator('.t10-r small').nth(9).waitFor();
  assert.doesNotMatch(await alternatives.innerText(),/还没开放|未开放|未确认可得/);
  assert.equal(await alternatives.locator('.t10-r small').filter({hasText:'平均第'}).count(),10);
  assert.equal(await alternatives.locator('.t10-r b').filter({hasText:'全闪光毕业队 · 平均第'}).count(),10);
  const floors=await page.evaluate(()=>window.depths874);
  assert.equal(floors.length,10);
  assert.deepEqual(await alternatives.locator('.t10-r small').allTextContents(),floors.map(f=>'你现在这几只，平均第 '+f+' 层'));
  for(let i=0;i<2;i++)await alternatives.locator('>summary').click();
  await setRoster(4,'live572',8);await check('todo');
  assert.deepEqual(await page.evaluate(()=>window.depths874),floors,'reopened list repeated depths');
  await setRoster(5,'live572',6);await check('done');
  assert(await alternatives.evaluate(n=>n.open),'top ten collapsed on rank change');
  await alternatives.locator('.t10-r small').nth(9).waitFor();
  assert.equal(await page.evaluate(()=>window.depths874.length),20,'changing rank did not refresh the visible comparison');
  assert.equal(await page.evaluate(()=>{watch874.disconnect();return blank874.count}),0,'temporarily emptied an expanded bench');
  await setRoster(4,'manual',7,22);await stage();await check('todo');
  console.log('PASS',engine,'existing shiny form, ten alternatives, open starters and reserves, same timestamp, rank and account changes');
  const boss=await page.evaluate(()=>PCP_APP.bossAlternatives874());
  assert.deepEqual(boss.blocked,[]);
  const eligible=new Set(Object.values(eg.ugAlts).flat().flatMap(a=>a.ids));
  assert(boss.future.every(i=>!eligible.has(i)));
  assert.deepEqual(boss.calls,[],'closed boss alternatives ran a trial');
  const ten=page.locator('#boss-alts874 .top10');
  await ten.locator('>summary').click();
  await ten.locator('.t10-r small').nth(9).waitFor();
  const wins=await page.evaluate(()=>window.trials874);
  assert.equal(wins.length,10);
  assert.deepEqual(await ten.locator('.t10-r small').allTextContents(),wins.map(w=>'你现在这几只，胜率 '+w));
  for(let i=0;i<2;i++)await ten.locator('>summary').click();
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.deepEqual(await page.evaluate(()=>window.trials874),wins,'reopened list repeated trials');
  console.log('PASS',engine,'closed boss list 0 calls, open 10 x 600, reopen 0 extra');
  for(const [bid,rank,alternate,expectDiverge] of [[249,0,false,true],[144,0,true,true],[382,4,true,true],[249,5,false,false]]){
    const q=await page.evaluate(args=>PCP_APP.sharedBoss874(...args),[bid,rank,alternate]);
    assert.equal(q.actual,1000);
    assert.equal(q.closed,0,'closed boss alternatives must not run 600-battle trials');
    assert.equal(q.same1000,1,'same team 1,000-battle trial must run exactly once for '+bid);
    assert.equal(q.beforeExpand1000,1);
    assert.equal(q.afterExpand1000,1,'expanding must not rerun 1,000-battle trial');
    assert.equal(q.afterReopen1000,1,'reopening must not rerun 1,000-battle trial');
    assert.equal(q.afterReopen600,q.afterExpand600,'reopening must not rerun 600-battle trials');
    assert.equal(q.same600,0,'same team must never run a 600-battle trial');
    if(expectDiverge)assert.notEqual(q.expected,q.expected600,'fixture must verify real 600/1000 conflict for '+bid);
    assert.equal(q.value,'你现在这几只，胜率 '+q.expected,'same team should use the training trial for '+bid);
    assert.equal(q.otherValue,'你现在这几只，胜率 '+q.otherExpected,'other candidate must remain independent for '+bid);
    assert.deepEqual(q.calls,[q.other],'only the other party needs a 600-battle trial');
    assert(q.detail?.includes(q.value),q.detail);
  }
  const permuted=await page.evaluate(()=>PCP_APP.sharedBoss874(249,0,false,{permute:true}));
  assert.equal(permuted.same1000,1);
  assert.equal(permuted.same600,0);
  assert.deepEqual(permuted.calls,[permuted.other]);
  assert.equal(permuted.value,'你现在这几只，胜率 '+permuted.expected);
  assert(permuted.detail.includes(permuted.value));
  const futureMon=boss.future[0];
  const mixed=await page.evaluate(f=>PCP_APP.sharedBoss874(249,0,false,{otherMissing:true,unobtainableId:f}),futureMon);
  assert.equal(mixed.cellCount,1,'missing and unobtainable alternatives must not get current-team simulation cells');
  assert.deepEqual(mixed.calls,[],'no 600-battle call when only the shared team is fully owned');
  assert(mixed.feasTexts.some(t=>t.includes('还缺')));
  if(futureMon)assert(mixed.feasTexts.some(t=>t.includes('当前不可得')));
  for(const [width,height] of [[1280,800],[820,1180],[390,844],[320,740]]){
    await page.setViewportSize({width,height});
    const q=await page.evaluate(()=>PCP_APP.sharedBoss874(249,0,true));
    const root=page.locator('#boss-shared874');
    await root.waitFor();
    assert.equal(await root.getByText(q.value,{exact:false}).count(),2);
    assert.equal(await root.locator('.t10-r b').filter({hasText:'全闪光毕业队 · 胜率'}).count(),2);
    await root.locator('[data-alt874]').evaluate(el=>el.scrollIntoView({block:'center'}));
    await geometry('shared-boss',width,'#boss-shared874, #boss-shared874 .t10-r, #boss-shared874 .sub');
  }
  const away=await page.evaluate(()=>PCP_APP.sharedBoss874(249,0,true,{away:true}));
  assert(away.invalid);
  assert.equal(away.same600,0);
  assert.doesNotMatch(away.value,/胜率|0%/);
  assert.match(away.value,/地下派遣/);
  assert.equal(away.detail,away.value);
  const illegal=await page.evaluate(()=>PCP_APP.sharedBoss874(249,5,false,{illegal:true}));
  assert(illegal.invalid);
  assert.equal(illegal.same600,0);
  assert.equal(illegal.value,'这队暂不可用');
  assert.equal(illegal.detail,illegal.value);
  const noData=await page.evaluate(()=>PCP_APP.sharedBoss874(249,0,false,{missingData:true}));
  assert(noData.invalid);
  assert.equal(noData.same600,0);
  assert.equal(noData.value,'对战资料不全，暂时无法试算');
  assert.equal(noData.detail,noData.value);
  const god0=await page.evaluate(()=>PCP_APP.sharedBoss874(249,0,false,{useArceus:true,godBonus:0,clearMemo:true}));
  const god20=await page.evaluate(()=>PCP_APP.sharedBoss874(249,0,false,{useArceus:true,godBonus:.2,clearMemo:false}));
  assert.equal(god20.same1000,1,'god736 bonus change must invalidate memo94');
  assert.equal(god20.value,'你现在这几只，胜率 '+god20.expected);
  const live=await page.evaluate(()=>PCP_APP.bossLiveRefresh874());
  assert.equal(live.closedCalls600,0,'closed boss detail must not run 600-battle trials');
  assert.equal(live.afterOpenCalls600.length,1);
  assert.equal(live.afterTickDelta,0,'counter-only tick must not recalculate');
  assert.equal(live.box2Open,true,'expanded boss list stays open on candidate #2 change');
  assert.notEqual(live.otherAfter,live.otherBefore,'candidate #2 must refresh even when outer HTML stays identical');
  assert.equal(live.sameAfterOther,live.sameBefore);
  assert.equal(live.otherChangeCalls600.length,1,'only candidate #2 reruns 600 on its own rank change');
  assert.equal(live.box3Open,true);
  assert.equal(live.sameAtRank5,'你现在这几只，胜率 100%');
  assert(live.adviceAtRank5.includes(live.sameAtRank5));
  assert.equal(live.rank5Calls600.length,1);
  assert.equal(live.ownerClosedOpen,false,'account switch must start collapsed');
  assert.equal(live.ownerClosedCalls600,0,'account switch must not run 600-battle trials while collapsed');
  assert.equal(live.ownerSame,live.sameBefore,'new owner must not inherit previous owner 100% cache');
  assert.equal(live.ownerOther,live.otherBefore);
  assert(live.ownerAdvice.includes(live.ownerSame));
  console.log('PASS',engine,'shared 1000-battle baseline, permuted order, independent candidates, unavailable states, god736 bonus, live DOM refresh & account switch');
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  for(const launcher of [chromium,firefox]){
    const browser=await launcher.launch({headless:true});
    try{await run(browser)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
