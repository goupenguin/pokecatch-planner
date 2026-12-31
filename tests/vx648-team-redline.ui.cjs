'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const width=Number(process.argv[2])||390;
const height=width<500?844:width<1000?1180:800;
const shotDir=process.env.PCP_SHOTS||'';

function parseMinutes(txt){
  if(/<1分|不到1分/.test(txt))return 0.5;
  const h=Number(txt.match(/(\d+)时/)?.[1]||0);
  const m=Number(txt.match(/(\d+)分/)?.[1]||0);
  return h*60+m;
}

require('./page407.cjs')(async(page,errors)=>{
  const fold='[data-pcp="team-eta-fold"]',cardBtn='.dc-head [data-pcp="candy-green"]',modeBtn='[data-pcp="team-eta-mode"]';
  await page.evaluate(()=>{
    const s=mock;
    s.candyRare=true;
    s.team=[1,2,3,4,5,6];
    s.travelTo=['johto','hoenn','sinnoh','unova','kalos'];
    s.items={'rare-candy':80,'exp-candy-xl':20};
    // Exact squad from user screenshots: lead Lv.100 + ranks 2,5,3,4,0
    const specs=[
      {id:64601,level:100,rank:5,shiny:true},
      {id:382,level:78,rank:2,shiny:false},
      {id:144,level:62,rank:5,shiny:true},
      {id:248,level:75,rank:3,shiny:true},
      {id:373,level:67,rank:4,shiny:true},
      {id:490,level:62,rank:0,shiny:true},
    ];
    for(let i=0;i<specs.length;i++)Object.assign(s.mons[i],specs[i],{xp:0});
    const screen=document.createElement('section');
    screen.className='screen active';screen.id='screen-team';
    screen.style.cssText='background:#0f172a;color:#e2e8f0;padding:8px';
    const names=['焰白酋雷姆','原始盖欧卡','急冻鸟','班基拉斯','暴飞龙','玛纳霏'];
    screen.innerHTML='<div id="team-slots" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px">'+
      s.team.map((u,i)=>'<div class="slot filled" data-uid="'+u+'" style="width:auto;height:52px;padding:4px"><div class="name">'+names[i]+'</div></div>').join('')+'</div>';
    document.body.prepend(screen);
    const modal=document.createElement('div');modal.id='modal-root';document.body.append(modal);
    window.openCard648=(uid)=>{
      const m=s.mons.find(x=>x.uid===uid);
      const rk=['','I','II','III','IV','V'][m.rank]||'';
      document.querySelector('#team-slots [data-uid="'+uid+'"]')?.click();
      modal.className='open';
      modal.innerHTML='<div class="modal mon-modal"><div class="mon-card" data-uid="'+uid+'"><div class="dc-head"><h2>'+names[uid-1]+'</h2>'+(m.shiny?'<span class="shiny-mk">✨</span>':'')+'</div>'+
        '<div class="dc-hero"><img class="art" src="/art/'+m.id+'.png">'+(rk?'<span class="rk-n">'+rk+'</span>':'')+'</div>'+
        '<div class="dc-facts"><span class="lvl">Lv.'+m.level+'</span></div>'+
        '<div class="dc-sec dc-xp"><div class="xpbar"><span>0 / 2,827,494</span></div><div class="dc-candies">'+
        ['big','xl','m','s'].map(k=>'<button class="dc-candy" disabled><img src="/items/exp-candy-'+k+'.png"><i>0</i></button>').join('')+
        '<button class="dc-candy"><img src="/items/rare-candy.png"><i>'+(s.items['rare-candy']||0)+'</i></button>'+
        '<button class="dc-candy dc-candy-max">最大</button></div></div></div></div>';
    };
    window.closeCard648=()=>{modal.replaceChildren();modal.className=''};
    window.__pcpSetMini(false);
    store161();
    window.owner648=PCP.ugOwner(PCP.slim(s,{}));
  });

  const readSummary=()=>page.locator(fold+' summary > span').evaluateAll(rows=>rows.map(e=>({
    name:e.querySelector('span')?.textContent||'',
    time:e.querySelector('b')?.textContent||'',
    goal:e.querySelector('small')?.textContent||'',
    overflowB:(e.querySelector('b')?.scrollWidth||0)-e.clientWidth,
    overflowS:(e.querySelector('small')?.scrollWidth||0)-e.clientWidth,
  })));
  const readTable=()=>page.locator(fold+' [data-pcp="team-eta"] > div').evaluateAll(rows=>rows.map(r=>({
    who:r.children[0]?.textContent||'',
    line:r.children[1]?.firstChild?.textContent||'',
    sub:r.children[1]?.querySelector('small')?.textContent||'',
    full:r.children[2]?.textContent||'',
  })));

  // 1. Default yellow mode matches expected 5 passengers
  await page.waitForFunction(f=>document.querySelectorAll(f+' summary small').length===5&&document.querySelector(f+' summary')?.dataset.mode==='yellow',fold,{timeout:6000});
  await page.waitForFunction(()=>window.__pcpLv?.list?.filter(x=>!x.lead).length===5,null,{timeout:6000});
  await page.evaluate(()=>window.__pcpSetMini(true));
  const saveBefore=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
  const yellowRows=await readSummary();
  assert.deepEqual(yellowRows.map(r=>r.goal),['黄线 85级','黄线 67级','黄线 79级','黄线 73级','黄线 98级']);
  for(const r of yellowRows){
    assert.match(r.time,/\d[时分]/);
    assert(r.overflowB<=1&&r.overflowS<=1,JSON.stringify(r));
  }
  await page.locator(fold+' summary').click({force:true});
  await page.waitForFunction(f=>document.querySelector(f)?.open&&document.querySelector(f+' [data-pcp="team-eta-mode"]')?.textContent==='黄线 ⇄',fold);
  const yellowTable=await readTable();
  assert.deepEqual(yellowTable.map(r=>r.sub),['到 85 级','到 67 级','到 79 级','到 73 级','到 98 级']);
  if(shotDir){
    fs.mkdirSync(shotDir,{recursive:true});
    await page.screenshot({path:path.join(shotDir,`vx648-yellow-${process.env.ENGINE407||'chromium'}-${width}.png`)});
  }

  // 2. Cycle from the detail card. Each mode must reach the table and HUD.
  await page.evaluate(()=>openCard648(2));
  await page.waitForFunction(q=>document.querySelector(q)?.textContent==='黄线 85 级'&&!document.querySelector(q)?.disabled,cardBtn);
  await page.locator(cardBtn).click();
  await page.waitForFunction(q=>document.querySelector(q)?.textContent==='橙线 91 级',cardBtn);
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='orange',fold);
  const orangeRows=await readSummary(),orangeTable=await readTable();
  assert.deepEqual(orangeRows.map(r=>r.goal),['橙线 91级','橙线 72级','橙线 84级','橙线 78级','橙线 99级']);
  assert.deepEqual(orangeTable.map(r=>r.sub),['到 91 级','到 72 级','到 84 级','到 78 级','到 99 级']);
  assert.equal(await page.locator(modeBtn).textContent(),'橙线 ⇄');
  assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),saveBefore);
  const hud=await page.evaluate(()=>{
    const line=document.createElement('div');
    window.__pcpPaintLv(line);
    return [...line.querySelectorAll('.pcp-lc')].map(x=>x.textContent);
  });
  assert.equal(hud.length,5);
  for(const [i,level] of [91,72,84,78,99].entries())assert(hud[i].includes('橙'+level+'级'),hud[i]);
  await page.locator(cardBtn).click();
  await page.waitForFunction(q=>document.querySelector(q)?.textContent==='红线 96 级',cardBtn);
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='red',fold);

  const redRows=await readSummary();
  assert.deepEqual(redRows.map(r=>r.goal),['红线 96级','红线 77级','红线 89级','红线 83级','满级 · 不喂']);
  const redTable=await readTable();
  assert.equal(await page.locator(modeBtn).textContent(),'红线 ⇄');
  assert.deepEqual(redTable.map(r=>r.sub),['到 96 级','到 77 级','到 89 级','到 83 级','']);
  assert.equal(redTable[4].line,'不喂');
  // 0-rank Manaphy must show full 100-level countdown in summary (never hide remaining XP time)
  assert.equal(redRows[4].time,redTable[4].full);
  // Ranks 2..5 red line countdowns must be strictly longer than yellow line countdowns
  for(let i=0;i<4;i++){
    assert(parseMinutes(redRows[i].time)>parseMinutes(yellowRows[i].time),`slot ${i}: red ${redRows[i].time} <= yellow ${yellowRows[i].time}`);
    assert(parseMinutes(orangeRows[i].time)>parseMinutes(yellowRows[i].time));
    assert(parseMinutes(orangeRows[i].time)<parseMinutes(redRows[i].time));
    assert(redRows[i].overflowB<=1&&redRows[i].overflowS<=1,JSON.stringify(redRows[i]));
  }
  assert(redRows[4].overflowB<=1&&redRows[4].overflowS<=1,JSON.stringify(redRows[4]));

  await page.evaluate(()=>closeCard648());
  if(shotDir){
    await page.screenshot({path:path.join(shotDir,`vx648-red-${process.env.ENGINE407||'chromium'}-${width}.png`)});
  }

  // 3. Open modal again and switch back to yellow -> outside restores exact yellow countdowns
  await page.evaluate(()=>openCard648(2));
  await page.waitForFunction(q=>document.querySelector(q)?.textContent==='红线 96 级'&&!document.querySelector(q)?.disabled,cardBtn);
  await page.locator(cardBtn).click();
  await page.waitForFunction(q=>document.querySelector(q)?.textContent==='黄线 85 级',cardBtn);
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='yellow',fold);
  const backYellow=await readSummary();
  assert.deepEqual(backYellow.map(r=>[r.time,r.goal]),yellowRows.map(r=>[r.time,r.goal]));
  await page.evaluate(()=>closeCard648());

  // 4. Reverse direction: click outside table header button -> syncs back to detail card
  await page.locator(modeBtn).click();
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='orange',fold);
  assert.deepEqual((await readSummary()).map(r=>[r.time,r.goal]),orangeRows.map(r=>[r.time,r.goal]));
  for(const r of orangeRows)assert(r.overflowB<=1&&r.overflowS<=1,JSON.stringify(r));
  if(shotDir)await page.screenshot({path:path.join(shotDir,`feed759-team-${process.env.ENGINE407||'chromium'}-${width}.png`)});
  await page.evaluate(()=>openCard648(2));
  await page.waitForFunction(q=>document.querySelector(q)?.textContent==='橙线 91 级'&&!document.querySelector(q)?.disabled,cardBtn);
  await page.evaluate(()=>closeCard648());
  await page.locator(modeBtn).click();
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='red',fold);
  await page.evaluate(()=>openCard648(2));
  await page.waitForFunction(q=>document.querySelector(q)?.textContent==='红线 96 级'&&!document.querySelector(q)?.disabled,cardBtn);
  await page.evaluate(()=>closeCard648());
  await page.locator(modeBtn).click();
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='yellow',fold);

  // 5. Boundary: rank 2 at Lv.88 is feedable on yellow (85) but still counting down on red (96)
  await page.evaluate(()=>{mock.mons[1].level=88;store161()});
  await page.waitForFunction(f=>document.querySelector(f+' summary > span:first-child b')?.textContent==='可喂糖',fold);
  await page.locator(modeBtn).click();
  await page.waitForFunction(f=>document.querySelector(f+' summary > span:first-child small')?.textContent==='橙线 91级',fold);
  assert.match((await readSummary())[0].time,/\d[时分]/);
  await page.locator(modeBtn).click();
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='red'&&document.querySelector(f+' summary > span:first-child small')?.textContent==='红线 96级',fold);
  const lv88Red=(await readSummary())[0];
  assert.match(lv88Red.time,/\d[时分]/);
  assert.notEqual(lv88Red.time,'可喂糖');

  // 6. Low stock red-line allocation + reserve429:
  // Slot 2 (rank 2 Kyogre, Lv.96, needs 4 rare) + Slot 6 (rank 1 shiny fav Mega Rayquaza, Lv.98, higher priority on yellow, needs 2 rare; not fed on red).
  // With 4 rare candies total: yellow feeds slot 6 (2) leaving 2 -> Kyogre is 未分糖;
  // red skips rank 1 -> Kyogre gets all 4 -> 可喂糖; reserve=1 leaves 3 -> Kyogre becomes 未分糖.
  await page.evaluate(()=>{
    mock.mons[1].level=96;
    Object.assign(mock.mons[5],{id:73841,rank:1,level:98,shiny:true,fav:1});
    mock.items={'rare-candy':4};
    store161();
  });
  await page.waitForFunction(f=>document.querySelector(f+' summary > span:first-child b')?.textContent==='可喂糖',fold,{timeout:6000});
  await page.locator(modeBtn).click();
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='yellow'&&document.querySelector(f+' summary > span:first-child small')?.textContent==='满级 · 未分糖',fold,{timeout:6000});
  await page.locator(modeBtn).click();
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='orange'&&document.querySelector(f+' summary > span:first-child small')?.textContent==='满级 · 未分糖',fold);
  await page.locator(modeBtn).click();
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='red'&&document.querySelector(f+' summary > span:first-child b')?.textContent==='可喂糖',fold,{timeout:6000});
  await page.evaluate(()=>browser.storage.local.set({['pcpReserve429-'+owner648]:1}));
  await page.waitForFunction(f=>document.querySelector(f+' summary > span:first-child small')?.textContent==='满级 · 未分糖',fold,{timeout:6000});
  await page.evaluate(()=>browser.storage.local.set({['pcpReserve429-'+owner648]:0}));
  await page.waitForFunction(f=>document.querySelector(f+' summary > span:first-child b')?.textContent==='可喂糖',fold,{timeout:6000});

  // 7. Trainer isolation & no save mutation
  await page.evaluate(()=>browser.storage.local.set({'pcpCardLine615-other-trainer':'yellow'}));
  await page.waitForTimeout(80);
  assert.equal(await page.locator(fold+' summary').getAttribute('data-mode'),'red');
  await page.evaluate(()=>{mock.trainer.id=999;store161()});
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='yellow',fold,{timeout:6000});
  await page.evaluate(()=>{mock.trainer.id=45;store161()});
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='red',fold,{timeout:6000});

  // Reset mutated mock fields only in memory check: game save was only written by test harness store161, verify no extra writes after last step
  const saveAfterSwitch=await page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
  await page.locator(modeBtn).click();
  await page.waitForFunction(f=>document.querySelector(f+' summary')?.dataset.mode==='yellow',fold);
  assert.equal(await page.evaluate(()=>localStorage.getItem('gachamon-save-v1')),saveAfterSwitch);
  assert(saveBefore&&saveAfterSwitch);
  assert.deepEqual(errors,[]);
  console.log('PASS vx648-team-redline',process.env.ENGINE407||'chromium',width,height);
},{width,height,mini:width<1000,economy:false}).catch(e=>{console.error(e);process.exitCode=1});
