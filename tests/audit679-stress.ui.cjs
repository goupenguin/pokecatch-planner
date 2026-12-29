'use strict';
// Edge-case & slow-device brute-force switch test against real 0.6.354 EventTeam/VGrid.
// Synthetic 1,400-mon box + 84 friend offers. No live account, network, or real save.
const assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {load}=require('./audit677-device.ui.cjs');

async function exercise(browser,width,height,rate){
  const p=await open(browser,width,height);
  const name=browser.browserType().name();
  try{
    await load(p);
    if(rate>1)await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate});
    await p.evaluate(()=>{
      const a=client633,E=a.Game,s=E.S;
      // Add Mega/Primal forms to the 1,400-mon synthetic box so base-dex lookup & legal swaps are exercised.
      for(const id of [70091,70801,71301,72601,73821]){
        if(E.DEX[id]&&!s.mons.some(m=>m.uid==='m'+id))
          s.mons.push({id,uid:'m'+id,rank:5,level:100,xp:0,shiny:false});
      }
      E.save();test633.refresh();
      const origDo=test633.doSetEventTeam;
      window.stats679={tabs:0,inputs:0,grid:0,efp:0};
      const origEfp=document.elementFromPoint.bind(document);
      document.elementFromPoint=function(x,y){
        if(window.measuring679)stats679.efp++;
        return origEfp(x,y);
      };
      test633.doSetEventTeam=async(...args)=>{
        window.stats679={tabs:0,inputs:0,grid:0,efp:0};
        window.measuring679=true;
        try{return await origDo(...args)}
        finally{window.measuring679=false}
      };
      document.addEventListener('click',e=>{if(window.measuring679&&e.target.closest('#evt-seg [data-tab]'))stats679.tabs++},true);
      document.addEventListener('input',e=>{if(window.measuring679&&e.target.id==='evt-search')stats679.inputs++},true);
      document.addEventListener('pointerdown',e=>{
        if(window.measuring679&&e.target.closest('#evt-lend .pc-cell'))
          stats679.grid=document.querySelectorAll('#evt-lend .pc-cell').length;
      },true);
    });

    const own=[9,130,134,230,272,226].map(n=>'m'+n);
    const tail=[693,691,700,689,692,660].map((n,i)=>(i===4?'s':'m')+n);
    const g='f:guest5:p0',h='f:guest7:p1';

    // 1. Bug repro: #evt-shiny ON + #evt-search ALREADY equals target's dex number ('226') while wanting NORMAL m226.
    const shinySameDex=await p.evaluate(async({before,after})=>{
      const a=client633,E=a.Game,key='zone:73831';
      E.S.eventTeams[key]=before.slice();E.save();test633.refresh();
      a.EventTeam.open(73831,{key,zone:73831,size:6,elite:1,label:'Raid',cap:100,legends:1,borrow:a.FriendLend.stepBorrow(null,'hoenn')});
      const pk=document.querySelector('#evt-pick.open'),inp=pk.querySelector('#evt-search'),sh=pk.querySelector('#evt-shiny');
      if(!sh.classList.contains('on'))sh.click();
      inp.value='226';inp.dispatchEvent(new Event('input',{bubbles:true}));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const ids=after.map(u=>E.S.mons.find(m=>m.uid===u).id);
      let err='';
      try{
        const res=await test633.doSetEventTeam(key,6,after,ids,ids.map(i=>E.DEX[i].name),()=>{},{picker:pk,check:()=>{if(!pk.isConnected||!pk.matches('.open'))throw Error('closed')}});
        if(!res.ok)err=res.msg;
      }catch(e){err=e.message}
      const actual=[...pk.querySelectorAll('#evt-team > .slot[data-uid]')].map(el=>el.dataset.uid);
      const saved=saved633().eventTeams[key];
      const qAfter=inp.value;
      if(sh.classList.contains('on'))sh.click();
      pk.querySelector('[data-evt-close]').click();
      return {err,actual,saved,qAfter,efp:stats679.efp};
    },{before:own.with(5,'m114'),after:own});
    console.log(name,width,rate,'shiny-same-dex',shinySameDex.err||'ok','efp='+shinySameDex.efp);
    assert.equal(shinySameDex.err,'',JSON.stringify(shinySameDex));
    assert.deepEqual(shinySameDex.actual,own);
    assert.deepEqual(shinySameDex.saved,own);
    assert.equal(shinySameDex.qAfter,'226');
    assert.equal(shinySameDex.efp,0,'synthetic switch must not trigger warnHit elementFromPoint');

    // 2. Bug repro: #evt-shiny ON + type filter chip ON + query ON, switching BOTH owned and borrowed!
    const multiFilter=await p.evaluate(async({before,after})=>{
      const a=client633,E=a.Game,key='zone:73831',offers=a.FriendLend.offers();
      const local=new Map();
      const m=offers.find(x=>x.uid==='f:guest7:p1');
      local.set(m.uid,{u:m.uid,i:m.id,l:m.level,r:m.rank,s:+!!m.shiny,bonus:15,borrowed:true,selected:false,group:PCP.inputHash('guest7')});
      E.S.eventTeams[key]=before.slice();E.save();test633.refresh();
      a.EventTeam.open(73831,{key,zone:73831,size:6,elite:1,label:'Raid',cap:100,legends:1,borrow:a.FriendLend.stepBorrow(null,'hoenn')});
      const pk=document.querySelector('#evt-pick.open'),inp=pk.querySelector('#evt-search'),sh=pk.querySelector('#evt-shiny');
      if(!sh.classList.contains('on'))sh.click();
      // Open sort/filter popover and toggle fire type filter if present.
      const sfBtn=pk.querySelector('#evt-sf button');
      if(sfBtn){
        sfBtn.click();
        const fire=document.querySelector('[data-type="fire"],.sf-pop button[data-v="fire"]');
        if(fire)fire.click();
        sfBtn.click();
      }
      inp.value='NoMatch679';inp.dispatchEvent(new Event('input',{bubbles:true}));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const ids=after.map(u=>local.get(u)?.i||E.S.mons.find(x=>x.uid===u).id);
      let err='';
      try{
        const res=await test633.doSetEventTeam(key,6,after,ids,ids.map(i=>E.DEX[i].name),()=>{},{picker:pk,friend472:{local,day:E.S.fl.day,rule:PCC.BOSSRULE.mega,tab:'pc'},check:()=>{if(!pk.isConnected||!pk.matches('.open'))throw Error('closed')}});
        if(!res.ok)err=res.msg;
      }catch(e){err=e.message}
      const actual=[...pk.querySelectorAll('#evt-team > .slot[data-uid]')].map(el=>el.dataset.uid);
      const saved=saved633().eventTeams[key];
      pk.querySelector('[data-evt-close]').click();
      return {err,actual,saved,efp:stats679.efp,tabs:stats679.tabs};
    },{before:own,after:tail.with(3,h)});
    console.log(name,width,rate,'multi-filter-mixed',multiFilter.err||'ok','tabs='+multiFilter.tabs,'efp='+multiFilter.efp);
    assert.equal(multiFilter.err,'',JSON.stringify(multiFilter));
    assert.deepEqual(multiFilter.actual,tail.with(3,h));
    assert.deepEqual(multiFilter.saved,tail.with(3,h));
    assert.equal(multiFilter.efp,0);

    // 3. Bug repro: Step 2 missing UID after Step 1 already narrowed #evt-search to '693' (must NOT clear search & scroll 120+ times!).
    const step2Missing=await p.evaluate(async()=>{
      const a=client633;
      a.EventTeam.open(73831,{key:'zone:73831',zone:73831,size:6,elite:1,label:'Raid',cap:100,legends:1,borrow:a.FriendLend.stepBorrow(null,'hoenn')});
      const host=document.querySelector('#evt-pick.open'),grid=host.querySelector('#evt-pc'),input=host.querySelector('#evt-search');
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      // Simulate Step 1 having already filtered the box to species 693 (grid.scrollHeight <= clientHeight).
      input.value='693';input.dispatchEvent(new Event('input',{bubbles:true}));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      metrics677.scroll=0;
      const start=performance.now();
      const hit=await PCTeamSwitch630.findCell({host,grid,input,uid:'missing-step2-uid',id:691,name:'Dragalge',large:true});
      const ms=Math.round(performance.now()-start);
      const scroll=metrics677.scroll;
      host.querySelector('[data-evt-close]').click();
      return {found:!!hit,ms,scroll};
    });
    console.log(name,width,rate,'step2-missing',JSON.stringify(step2Missing));
    assert(!step2Missing.found);
    assert(step2Missing.scroll<8,'step-2 missing UID scanned entire box: scroll='+step2Missing.scroll);

    // 4. Friend-to-friend swaps at DIFFERENT slots (must stay <= 2 tab switches and keep lend grid filtered!).
    for(const [tag,before,after] of [
      ['diff-0-1',own.with(0,g),tail.with(1,h)],
      ['diff-1-3',own.with(1,g),tail.with(3,h)],
      ['diff-5-0',own.with(5,g),tail.with(0,h)],
      ['diff-keep-0-5',own.with(0,g),tail.with(5,g)],
    ]){
      const r=await p.evaluate(async args=>({...await run677(args),...stats679}),{tag,before,after});
      console.log(name,width,rate,tag,r.ms,'tabs='+r.tabs,'grid='+r.grid,'efp='+r.efp,r.err||'ok');
      assert.equal(r.err,'',JSON.stringify(r));
      assert.deepEqual(r.actual,after);assert.deepEqual(r.saved,after);assert.deepEqual(r.active,after);
      assert.equal(r.efp,0);
      if(!tag.includes('keep')){
        assert(r.tabs<=2,tag+' switched tabs too many times: '+r.tabs);
        assert(r.grid>0&&r.grid<=30,tag+' rendered unfiltered lend grid: '+r.grid);
      }
    }

    // 5. Mega + Legend + Base-species conflict swaps (all inside 1,400-mon box, searching by base dex!).
    const megaCases=[
      ['mega-slowbro-to-primal-kyogre',['m70801','m382','m693','m130','m230','m226'],['m73821','m80','m693','m130','m230','m407']],
      ['primal-kyogre-to-mega-slowbro',['m73821','m80','m693','m130','m230','m407'],['m70801','m382','m693','m130','m230','m226']],
      ['mega-blastoise-to-mega-swampert',['m70091','m260','m693','m130','m230','m226'],['m72601','m9','m693','m130','m230','m226']],
      ['mega-swampert-to-primal-kyogre',['m72601','m9','m693','m130','m230','m226'],['m73821','m260','m693','m130','m230','m226']],
      ['partial-2-to-full-mega-loan',['m226',g],['m73821','m693','m407','m130',h,'m226']],
      ['partial-4-keep-loan',['m9',g,'m130','m226'],['m70801','m693',g,'m230','m272','m226']],
    ];
    for(const [tag,before,after] of megaCases){
      const r=await p.evaluate(async args=>({...await run677(args),...stats679}),{tag,before,after});
      console.log(name,width,rate,tag,r.ms,'taps='+r.taps.length,'efp='+r.efp,r.err||'ok');
      assert.equal(r.err,'',JSON.stringify(r));
      assert.deepEqual(r.actual,after);assert.deepEqual(r.saved,after);assert.deepEqual(r.active,after);
      assert.equal(r.efp,0);
    }

    assert.deepEqual(p.errors,[]);
  }finally{await p.close()}
}

(async()=>{
  const engines=process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox'];
  for(const engine of engines){
    const b=await pw[engine].launch({headless:true});
    try{
      await exercise(b,390,844,engine==='chromium'?4:1);
      await exercise(b,1280,800,1);
    }finally{await b.close()}
  }
  console.log('PASS audit679-stress');
})().catch(e=>{console.error(e);process.exitCode=1});
