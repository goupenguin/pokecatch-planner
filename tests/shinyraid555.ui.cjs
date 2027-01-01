'use strict';
// End-to-end Chromium + Firefox verification of all 5 Shiny Raid & friend-borrowing fixes:
// 1. Clicking [data-raid-page="chroma"] auto-opens primary unfinished region's EventTeam via enter447 and borrows up to 4 friends.
// 2. Clicking [data-raid-go="<reg>"] when own 2 slots are empty binds beginEdit447 + splitRaid472 and borrows up to 4 friends without starting battle.
// 3. Re-opening EventTeam when all of a friend's lent cards are already selected into #evt-team (0 sibling cards left in #evt-lend) resolves friendship tier cleanly via Cloud/FriendLend.
// 4. Manual #evt-lend tab view in Shiny Raid runs solveDailyLend555, highlighting both own + recommended friend cards and displaying friend count & win estimate.
// 5. Stage 6 Shiny Raid (:capture, Elite V cleared) borrows an upgrading friend instead of discarding it when 6 own mons are slotted.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {setup}=require('./friends472.ui.cjs');
const cases={kanto:6,johto:160,hoenn:257,sinnoh:395,unova:635,kalos:658};

async function testChromaEntry(browser,via){
  const region='hoenn';
  const fixture={current:true,open:async page=>page.evaluate(({region,via,cases})=>{
    const a=real440,E=a.Game,S=E.S,G=a.Raids,screen=document.querySelector('#screen-raid');
    window.start555=0;window.opens555=0;
    for(const ev of ['pointerdown','click'])document.addEventListener(ev,e=>{
      const go=e.target.closest('[data-raid-go],#evt-go,[data-evt-go]');
      if(!go)return;
      if(via==='emptyGo'&&go.matches('[data-raid-go="'+region+'"]')&&!E.eventTeam(G.teamKey(region)).length)return;
      e.stopImmediatePropagation();e.preventDefault();window.start555++;
    },true);
    for(const x of document.querySelectorAll('.screen.active'))x.classList.remove('active');
    screen.classList.add('active');
    Object.defineProperty(a.App,'current',{get:()=>'raid'});
    a.App.refresh=()=>{};
    S.travel={to:Object.keys(cases)};
    S.adv.badges=['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos'];
    G.bossOn=reg=>cases[reg];
    const key=G.teamKey(region);
    S.eventTeams[key]=via==='emptyGo'?[]:['u0','u1'];
    if(via==='allSelected'){
      // Simulate Firefox wrappedJSObject / direct page Cloud access when all lent cards of friend 'two' are already slotted.
      window.Cloud=a.Cloud;window.FriendLend=a.FriendLend;window.FriendGifts=a.FriendGifts;
      a.Cloud.friends.list=[
        {name:'主力甲',uid:'two',since:678,pts:45,status:'accepted',lend:[{u:'d',id:9,level:100,rank:5,shiny:true},{u:'e',id:134,level:100,rank:5,shiny:true}]},
        {name:'主力乙',uid:'demo',since:123,pts:80,status:'accepted',lend:[{u:'a',id:260,level:100,rank:5,shiny:true},{u:'x',id:130,level:100,rank:5,shiny:true},{u:'y',id:395,level:95,rank:4}]}
      ];
      a.FriendLend.keep();
      const dCopy=a.FriendLend.offers().find(m=>m.uid==='f:two:d'),eCopy=a.FriendLend.offers().find(m=>m.uid==='f:two:e');
      S.fl.copies['f:two:d']=dCopy;S.fl.copies['f:two:e']=eCopy;
      S.eventTeams[key]=['u0','u1','f:two:d','f:two:e'];
    }
    E.save();
    const native=a.EventTeam.open;
    a.EventTeam.open=(id,opt)=>{
      opens555++;window.opt555={id,key:opt.key};
      const ret=native(id,opt);
      document.querySelector('#chroma-root')?.style.setProperty('pointer-events','none');
      return ret;
    };
    if(via==='banner'){
      // Mount a sibling button outside #raid-root's 1s repaint timer that opens #raid-root > .rh-pn[data-pn="chroma"] identically to Oe("chroma").
      const trigger=document.createElement('button');
      trigger.className='rh-hb';trigger.dataset.raidPage='chroma';trigger.id='banner555';
      trigger.textContent='异色团体战';trigger.style.cssText='position:fixed;top:260px;left:140px;z-index:2147483646';
      screen.appendChild(trigger);
      trigger.onclick=()=>{
        trigger.remove();
        const root=screen.querySelector('#raid-root');
        const mount=()=>{
          if(root.querySelector(':scope > .rh-pn[data-pn="chroma"]'))return;
          const pane=document.createElement('div');
          pane.className='rh-pn';pane.dataset.pn='chroma';
          pane.style.cssText='display:block;position:fixed;inset:100px 0 auto;z-index:10004;pointer-events:auto;visibility:visible';
          pane.innerHTML='<div id="chroma-root" class="rh-pn-box" style="display:block;visibility:visible">'+
            '<div class="mp-det rc-det done" data-rc="kanto"><button class="mp-go" disabled>明天再来</button></div>'+
            '<div class="mp-det rc-det" data-rc="johto">'+a.Screens.raid.teamLine('johto')+'<button class="mp-go rc-alt" data-raid-go="johto">团体战</button></div>'+
            '<div class="mp-det rc-det" data-rc="'+region+'">'+a.Screens.raid.teamLine(region)+'<button class="mp-go" data-raid-go="'+region+'">团体战</button></div>'+
            '</div>';
          root.appendChild(pane);
          a.Screens.raid.bind530(pane.querySelector('#chroma-root'));
        };
        mount();
        new MutationObserver(mount).observe(root,{childList:true});
      };
      return {selector:'#banner555',key};
    }
    const box=document.createElement('section');screen.appendChild(box);
    box.innerHTML='<div id="chroma-root" class="rh-pn-box" style="display:block;position:fixed;inset:100px 0 auto;z-index:10004;pointer-events:auto">'+
      '<div class="mp-det rc-det" data-rc="'+region+'"><img data-id="'+cases[region]+'">'+a.Screens.raid.teamLine(region)+
      '<button class="mp-go" data-raid-go="'+region+'">团体战</button></div></div>';
    a.Screens.raid.bind530(box.querySelector('#chroma-root'));
    if(via==='manualTab'){
      // Open picker directly without beginEdit447 so fightOf(pk) must recognize 6-slot split raid from DOM alone!
      const btn=document.createElement('button');
      btn.id='direct555';btn.textContent='直开';btn.style.cssText='position:fixed;top:260px;left:140px;z-index:2147483646';
      btn.onclick=()=>{btn.remove();a.EventTeam.open(cases[region],{key,size:6,split:{own:2,lent:4},legends:1,label:'团体战',cap:100,reg:region,borrow:{reg:region,bonus:()=>'',line:()=>''}})};
      document.body.appendChild(btn);
      return {selector:'#direct555',key};
    }
    return {selector:via==='emptyGo'?'[data-raid-go="'+region+'"]':'[data-raid-edit="'+region+'"]',key};
  },{region,via,cases})};

  const {page,state,errors}=await setup(browser,'raid',390,'',fixture);
  try{
    if(via==='manualTab'){
      await page.locator('#evt-seg [data-tab="lend"]').click();
      // Native recommended slots can occupy the list's first screen. The
      // planner deliberately clips off-screen markers. Bring the first row
      // into view after the worker has finished and check both colours.
      await page.waitForFunction(()=>document.querySelector('.pm-chip')?.textContent.includes('推荐好友'),null,{timeout:18000});
      await page.locator('#evt-lend .pc-cell:not(.evt-lock)').first().scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>{
        const chip=document.querySelector('.pm-chip')?.textContent||'';
        const boxes=[...document.querySelectorAll('[data-pcp="picker-marks"] .pm-box')].filter(b=>b.style.display==='block');
        return chip.includes('推荐好友')&&boxes.length>=2&&boxes.some(b=>b.classList.contains('in'))&&boxes.some(b=>!b.classList.contains('in'));
      },null,{timeout:18000});
      const info=await page.evaluate(()=>({
        chip:document.querySelector('.pm-chip')?.textContent||'',
        boxes:[...document.querySelectorAll('[data-pcp="picker-marks"] .pm-box')].filter(b=>b.style.display==='block').length,
        cards:[...document.querySelectorAll('#evt-lend .pc-cell[data-uid]')].map(el=>({
          group:el.dataset.uid.split(':')[1],locked:el.classList.contains('evt-lock'),
          name:el.querySelector('[data-pcp-pfr-btn]')?.dataset.owner})),
        gestures,fight:start555
      }));
      assert.equal(info.gestures,0);
      assert.equal(info.fight,0);
      assert.match(info.chip,/自选 2 只 ＋ 推荐好友 [1-4] 只/);
      assert(info.boxes>=2);
      assert(info.cards.some(c=>c.locked));
      assert.equal(info.cards.length,5);
      for(const card of info.cards){
        const expected=card.group==='demo'?'样本':'测试二';
        assert(card.name===expected||(card.locked&&card.name==='好友'),JSON.stringify(card));
      }
      assert.deepEqual(errors,[]);
      return;
    }
    await page.waitForFunction(()=>{
      const s=document.querySelector('[data-friend472]')?.textContent;
      return s&&!s.includes('正在');
    },null,{timeout:20000});
    const d=await page.evaluate(()=>({
      status:document.querySelector('[data-friend472]')?.textContent||'',
      warn:document.querySelector('[data-daily505]')?.textContent||null,
      open:opens555,fight:start555,opt:opt555
    }));
    const [team,saved,started]=await state();
    assert.equal(d.open,1);
    assert.equal(started+d.fight,0);
    assert.equal(d.opt.key,'raid:'+region);
    assert.equal(d.warn,null);
    assert.deepEqual(team,saved);
    assert.equal(team.length,6);
    assert(team.slice(0,2).every(u=>!String(u).startsWith('f:'))&&team.slice(2).every(u=>String(u).startsWith('f:')));
    assert.match(d.status,/已借入.*未开战/);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}

async function testStage6CaptureBorrow(browser,trained){
  const fixture={current:true,beforeOpen:async page=>page.evaluate(trained=>{
    const a=real440,S=a.Game.S;
    // Mark Articuno (144) caught + Elite V cleared -> Stage 6 Shiny Raid (:capture).
    // Six own slots, including a weak Caterpie. Regional dex bonuses changed
    // the baseline, so check both sides of the actual replacement threshold.
    if(trained)for(let i=1;i<=650;i++)S.dex[i]={caught:1,shiny:1};
    else S.dex[144]={caught:1};
    S.elite={144:{t:5,r:{t:5}}};
    S.adv.badges=['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos'];
    S.mons=[409,464,462,476,306,10].map((id,i)=>({id,uid:'u'+i,level:i===5?30:100,rank:i===5?0:5,shiny:i!==5,xp:0}));
    S.eventTeams['zone:144']=S.mons.map(m=>m.uid);
    a.Cloud.friends.list=[{name:'强力盟友',uid:'demo',since:123,pts:90,status:'accepted',
      lend:[{u:'a',id:248,level:100,rank:5,shiny:true}]}];
    a.Game.save();
  },trained),open:async page=>page.evaluate(()=>{
    const a=real440,z=a.LegendZones.get(144);
    const opt={key:'zone:144',zone:144,elite:5,size:6,label:'异色团体战',cap:100,borrow:a.FriendLend.stepBorrow('elite:144:6',z.region)};
    const btn=document.createElement('button');
    btn.id='cap555';btn.dataset.lzTeam='144';btn.dataset.lzTier='5';btn.dataset.lzChroma='1';
    btn.textContent='异色团体战编队';btn.style.cssText='position:fixed;top:260px;left:140px;z-index:2147483646';
    btn.onclick=()=>{btn.remove();a.EventTeam.open(144,opt)};
    document.body.appendChild(btn);
    return {selector:'#cap555',key:'zone:144'};
  })};
  const {page,state,errors}=await setup(browser,'legend',390,'',fixture);
  try{
    await page.waitForFunction(()=>{
      const s=document.querySelector('[data-friend472]')?.textContent;
      return s&&!s.includes('正在');
    },null,{timeout:22000});
    const status=await page.evaluate(()=>document.querySelector('[data-friend472]')?.textContent||'');
    const [team,saved,started]=await state();
    assert.equal(started,0);
    assert.deepEqual(team,saved);
    assert.equal(team.length,6);
    const duel=await page.evaluate(()=>window.lastDuel472);
    const modern=require('./client673.cjs').selected?.id==='0640';
    // The 0.6.40 family wins over 98% with a complete dex. Even a 100% loan
    // cannot add the required two percentage points. Earlier games differ.
    const improve=modern?!trained:trained;
    if(modern){
      assert.equal(duel.before.n,4000);
      assert.equal(duel.after.n,4000);
      assert.equal(duel.retained,!improve);
      if(improve){
        assert.ok(duel.after.wins-duel.before.wins>=80);
        assert.ok(duel.after.wins/4000>duel.own);
      }else{
        assert.ok(duel.before.wins>3920);
        assert.deepEqual(duel.before,duel.after);
      }
      console.log('Stage 6 native lineup',duel.before.wins,duel.after.wins,duel.retained?'kept':'loan');
    }
    if(improve){
      assert.equal(team.filter(u=>String(u)==='f:demo:a').length,1,'Stage 6 Shiny Raid must borrow upgrading friend');
      assert.match(status,/已借入 1 只.*未开战/);
    }else{
      assert.deepEqual(team,['u0','u1','u2','u3','u4','u5']);
      assert.match(status,/保留当前队/);
      assert.equal(await page.evaluate(()=>gestures),0);
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}

(async()=>{
  const engines=process.argv[2]?[process.argv[2]]:['chromium','firefox'];
  for(const engine of engines){
    const browser=await play[engine].launch({headless:true});
    try{
      for(const via of ['banner','emptyGo','allSelected','manualTab']){
        await testChromaEntry(browser,via);
      }
      await testStage6CaptureBorrow(browser,true);
      if(require('./client673.cjs').selected?.liveRage)await testStage6CaptureBorrow(browser,false);
      console.log('PASS shinyraid555',engine);
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
