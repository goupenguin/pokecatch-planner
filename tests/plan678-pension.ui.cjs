'use strict';
// PLAN678 UI verification across Chromium & Firefox at 390x844, 820x1180, 1280x800:
// 1. Native #screen-pension: one-click shiny Ditto + one-click fill leveling mons (preview -> official clicks -> read-only receipt).
// 2. Native #evt-pick Candy Factory: wait banner for underground mons + explicit-consent pension withdrawal -> return to candy picker without starting battle.
// 3. Extension never directly writes gachamon-save-v1 (only official game handlers do).
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const run=require('./page407.cjs');

async function prepare407(page){
  await page.evaluate(()=>{
    sessionStorage.removeItem('pcp.afk');
    const day=JSON.parse(localStorage.getItem('pokecatch.dayfile')).day;
    localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'steel'},bloc:{day,boss:71,taste:'atk'}}));
    const mk=(id,uid,level=100,rank=5,shiny=true,taste={h:'atk',up:{spa:25},sw:{},n:25})=>({id,uid,level,rank,shiny,xp:0,reg:'kalos',taste});
    // Box mons: 6 trained free candy mons + shiny Ditto + normal Ditto + 3 strong leveling mons (<Lv100) + 1 low-priority mon
    const freeTeam=[
      mk(383,'g1',100,5,true,{h:'spa',up:{atk:25},sw:{},n:25}),
      mk(643,'r1',100,5,true),
      mk(485,'h1',100,5,true),
      mk(250,'ho1',100,5,true,{h:'spa',up:{atk:25},sw:{},n:25}),
      mk(73821,'k1',100,5,true),
      mk(643,'r0',100,5,false)
    ];
    const extraBox=[
      mk(132,'ditto_n',30,1,false,{h:'atk',up:{},sw:{},n:0}),
      mk(132,'ditto_s',25,2,true,{h:'atk',up:{},sw:{},n:0}),
      mk(73831,'pg_lv',87,5,true,{h:'spa',up:{atk:25},sw:{},n:25}),
      mk(647,'kel_lv',72,5,true),
      mk(717,'yv_lv',78,4,true),
      mk(10,'cat_lv',39,5,true,{h:'atk',up:{},sw:{},n:0})
    ];
    const ugMon=mk(483,'dia_ug',100,5,true);
    mock.mons=[...freeTeam,...extraBox];
    mock.pension={tick:Date.now(),laid:0,eggs:[],open:{slots:4,eggs:4},mons:[]};
    mock.under={day,extra:0,best:150,used:{},sent:1,next:['flooded'],slots:[{bay:0,mons:[ugMon],end:Date.now()+900000}]};
    mock.travel={to:['kanto','johto','hoenn','sinnoh','unova','kalos']};
    mock.team=[];
    mock.eventTeams={candy:freeTeam.map(m=>m.uid)};
    mock.candy={day,runs:0};
    window.pcpTestBattles678=0;
    window.pcpTestSaveWrites678=0;
    window.pcpGameSave678=()=>{window.pcpTestSaveWrites678++;store161()};
    store161();

    // Build realistic official-matching DOM for nav tabs, #screen-pension, #screen-raid, #evt-pick, #modal-root
    document.body.innerHTML=`
      <style>
        *{box-sizing:border-box}
        body{margin:0;background:#112338;color:#f5f5f5;font:14px system-ui}
        .screen{display:none;width:min(100%,720px);margin:12px auto 0;padding:8px}
        .screen.active{display:block}
        .pen-panel{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
        #pen-res,#pen-grid{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
        .pen-res,.pc-cell{padding:6px 10px;border:1px solid #486;border-radius:8px;cursor:pointer;background:#1b3552}
        #pc-search{width:100%;height:38px;padding:4px 8px}
        #modal-root{display:none;position:fixed;inset:0;background:rgba(0,0,0,.6);align-items:center;justify-content:center;z-index:50}
        #modal-root.open{display:flex}
        .modal{background:#19283c;padding:16px;border-radius:12px;min-width:240px}
        .modal-actions{display:flex;gap:8px;margin-top:12px}
        #evt-pick{display:none;margin:12px auto;width:min(100%,720px);padding:10px;background:#16283e;border-radius:10px}
        #evt-pick.open{display:block}
      </style>
      <nav id="tabs">
        <button data-screen="adventure">冒险</button>
        <button data-screen="raid">团体战</button>
        <button data-screen="pension">培育屋</button>
      </nav>
      <section id="screen-adventure" class="screen"></section>
      <section id="screen-raid" class="screen">
        <div id="raid-root">
          <div class="cr" id="candy-root">
            <div class="cr-hero"><span class="type" data-type="steel">钢</span></div>
            <button data-cr-team>选队</button>
            <button data-cr-go>开始</button>
          </div>
        </div>
      </section>
      <section id="screen-pension" class="screen active">
        <div class="pen-panel">
          <div class="pen-top">培育屋</div>
          <div id="pen-tabs"><button data-pen-tab="res" class="on">居住中</button></div>
          <div id="pen-res"></div>
          <div id="pen-eggs"></div>
        </div>
        <div id="pen-pc">
          <div class="pc-sticky">
            <input type="search" id="pc-search" placeholder="搜索宝可梦">
            <button id="pc-fav"></button><button id="pc-shiny"></button>
            <div id="pc-active"></div>
          </div>
          <div id="pen-grid"></div>
        </div>
      </section>
      <div id="evt-pick">
        <div class="evt-pick">
          <div id="evt-pick-head"><h2>糖果工厂 · 队伍</h2><span class="type" data-type="steel">钢</span><button data-evt-close>关闭</button></div>
          <div id="evt-team">${freeTeam.map(m=>`<div class="slot" data-uid="${m.uid}">#${m.id}</div>`).join('')}</div>
          <input id="evt-search">
          <div id="evt-pc"></div>
          <button id="evt-go">出发</button>
        </div>
      </div>
      <div id="modal-root"></div>
    `;

    function renderPension(){
      const resEl=document.getElementById('pen-res');
      resEl.innerHTML=mock.pension.mons.map(({mon:m})=>`<button class="pen-res" data-uid="${m.uid}" title="领回#${m.id}"><div class="meta"><b>#${m.id}${m.shiny?' <i>✨</i>':''} <small class="pen-lv">Lv${m.level}</small></b></div></button>`).join('');
      const q=(document.getElementById('pc-search').value||'').trim().toLowerCase();
      const busyUg=new Set((mock.under?.slots||[]).flatMap(s=>s.mons||[]));
      const gridEl=document.getElementById('pen-grid');
      gridEl.innerHTML=mock.mons.filter(m=>{
        if(busyUg.has(m.uid))return false;
        if(!q)return true;
        return String(m.id)===q||String(m.uid).toLowerCase().includes(q);
      }).map(m=>`<div class="pc-cell" data-uid="${m.uid}">${m.shiny?'✨':''}#${m.id} Lv${m.level}</div>`).join('');
    }
    window.renderPension678=renderPension;
    renderPension();

    document.getElementById('pc-search').addEventListener('input',renderPension);
    document.getElementById('pen-grid').addEventListener('click',e=>{
      const cell=e.target.closest('.pc-cell[data-uid]');
      if(!cell)return;
      if(mock.pension.mons.length>=(mock.pension.open?.slots||4))return;
      const uid=cell.dataset.uid;
      const idx=mock.mons.findIndex(m=>String(m.uid)===String(uid));
      if(idx<0)return;
      const [mon]=mock.mons.splice(idx,1);
      mock.pension.mons.push({mon,candy:0});
      pcpGameSave678();renderPension();
    });
    document.getElementById('pen-res').addEventListener('click',e=>{
      const card=e.target.closest('.pen-res[data-uid]');
      if(!card)return;
      const uid=card.dataset.uid;
      const modal=document.getElementById('modal-root');
      const name=card.querySelector('.meta b').firstChild.textContent.trim();
      modal.innerHTML=`<div class="modal"><div class="modal-body"><p>要领回${name}吗？它会回到电脑，进度会重新计算。</p></div><div class="modal-actions"><button class="btn ghost" data-cancel>取消</button><button class="btn" data-confirm="${uid}">领回</button></div></div>`;
      modal.classList.add('open');
    });
    document.getElementById('modal-root').addEventListener('click',e=>{
      const modal=document.getElementById('modal-root');
      const cancel=e.target.closest('[data-cancel]');
      if(cancel){modal.classList.remove('open');modal.innerHTML='';return}
      const ok=e.target.closest('[data-confirm]');
      if(!ok)return;
      const uid=ok.dataset.confirm;
      const idx=mock.pension.mons.findIndex(x=>String(x.mon.uid)===String(uid));
      if(idx>=0){
        const [entry]=mock.pension.mons.splice(idx,1);
        mock.mons.push(entry.mon);
        pcpGameSave678();renderPension();
      }
      modal.classList.remove('open');modal.innerHTML='';
    });
    document.querySelector('[data-evt-close]').onclick=()=>document.getElementById('evt-pick').classList.remove('open');
    document.getElementById('tabs').addEventListener('click',e=>{
      const btn=e.target.closest('[data-screen]');
      if(!btn)return;
      document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
      document.getElementById('screen-'+btn.dataset.screen)?.classList.add('active');
      document.getElementById('evt-pick').classList.remove('open');
      if(btn.dataset.screen==='pension')renderPension();
    });
    document.querySelector('[data-cr-team]').addEventListener('click',()=>{
      document.getElementById('evt-pick').classList.add('open');
    });
    document.addEventListener('click',e=>{
      if(e.target.closest('#evt-go,[data-cr-go]'))window.pcpTestBattles678++;
    },true);

    // Watch direct localStorage.setItem('gachamon-save-v1') calls outside pcpGameSave678
    window.pcpUnauthorizedSaveWrite678=0;
    const origSet=Storage.prototype.setItem;
    const wrappedGameSave=window.pcpGameSave678;
    let inOfficialSave=false;
    window.pcpGameSave678=()=>{inOfficialSave=true;try{wrappedGameSave()}finally{inOfficialSave=false}};
    Storage.prototype.setItem=function(k,v){
      if(k==='gachamon-save-v1'&&!inOfficialSave&&!window.__pcpTestFixtureSave)window.pcpUnauthorizedSaveWrite678++;
      return origSet.call(this,k,v);
    };
  });
}

async function test(engine,width,height){
  process.env.ENGINE407=engine;
  await run(async(page,errors)=>{
    const actions=page.locator('[data-pcp-pen-actions678]');
    await actions.waitFor({timeout:8000});

    // Check zero horizontal overflow at empty pension state
    const checkOverflow=async label=>{
      const bad=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);
      assert.equal(bad,false,`no horizontal overflow (${engine} ${width}x${height} ${label})`);
    };
    await checkOverflow('pension-empty');

    // 1. One-click put shiny Ditto
    const dittoBtn=actions.locator('[data-pcp-pen-ditto678]');
    assert.match(await dittoBtn.innerText(),/一键放.*百变怪/);
    await dittoBtn.click();
    await page.waitForFunction(()=>mock.pension.mons.some(x=>x.mon.uid==='ditto_s'),{timeout:6000});
    assert.equal(await page.evaluate(()=>mock.pension.mons.length),1,'shiny Ditto deposited');
    assert.equal(await page.evaluate(()=>mock.pension.mons[0].mon.uid),'ditto_s','preferred shiny Ditto over normal Ditto');

    // 2. One-click fill leveling mons (inline preview visible -> single click fills remaining 3 slots)
    const preview=page.locator('[data-pcp-pen-preview678]');
    await preview.waitFor({timeout:4000});
    assert.match(await preview.innerText(),/将放入：/);
    await checkOverflow('pension-preview');
    if(process.env.PCP_SHOTS&&engine==='chromium'){
      await page.screenshot({path:path.join(process.env.PCP_SHOTS,`plan678-pension-${width}x${height}.png`)});
    }
    const fillBtn=actions.locator('[data-pcp-pen-fill678]');
    assert.match(await fillBtn.innerText(),/一键放升级怪（3只）/);
    await fillBtn.click();
    await page.waitForFunction(()=>mock.pension.mons.length===4,{timeout:8000});
    const inPen=await page.evaluate(()=>mock.pension.mons.map(x=>x.mon.uid));
    assert.deepEqual(inPen,['ditto_s','pg_lv','yv_lv','kel_lv'],'ranked, in descending level order');
    assert(!inPen.includes('cat_lv'),'skipped low-priority Caterpie');
    assert(!inPen.includes('ditto_n'),'skipped normal Ditto');
    await checkOverflow('pension-full');

    // 3. Publish Candy Factory plan with busy ideal team (pg_lv in pension + dia_ug in underground)
    //    Open #screen-raid -> [data-cr-team] -> verify wait banner + explicit-consent pension withdrawal
    await page.evaluate(async()=>{
      const s=PCP.slim(mock),day=PCP.ugDate(),type='steel';
      const availTeam=['g1','r1','h1','ho1','k1','r0'];
      const fullTeam=['g1','r1','h1','pg_lv','dia_ug','ho1'];
      const floors=Array(12).fill(98),receipts=floors.map(f=>PCF.predictRewards(f));
      const win=PCF.settle314(availTeam,{floors,receipts},12);
      const res={kind:'candy',type,eventSignature:PCP.eventSignature(s,'candy'),maxDex:721,cal:1,
        before495:availTeam,trials314:12,light314:true,deep314:false,rows314:[{team:availTeam,floors}],
        ...win,stamp150:PCP.candyStamp150(s,availTeam),
        full:{team:fullTeam,avg:102.5,gain:4.5,busy:[
          {u:'pg_lv',i:73831,s:1,w:'pension',name:'原始固拉多',where:'培育屋'},
          {u:'dia_ug',i:483,s:1,w:'under0',name:'帝牙卢卡',where:'地下通道'}
        ]}};
      const plans={'last|candy|steel':{key:'k678'},k678:{res,at:Date.now()}};
      await browser.storage.local.set({pcpEvtPlan:plans,pcpEvtDay:{candy:{day,type}}});
    });

    await page.locator('#tabs [data-screen="raid"]').click();
    await page.locator('[data-cr-team]').click();
    await page.locator('[data-busy-ug678]').waitFor({timeout:6000});
    await page.locator('[data-busy-pen678]').waitFor({timeout:6000});
    assert.match(await page.locator('[data-busy-ug678]').innerText(),/地下.*等.*回来/);
    assert.match(await page.locator('[data-busy-pen678]').innerText(),/培育屋.*重置寄养进度.*等地下队员/);
    assert.match(await page.locator('[data-busy-subs728]').innerText(),/现在可用 .*盖欧卡.*普通莱希拉姆/);
    await page.locator('[data-pcp-pen-pull678]').evaluate(b=>b.click());
    assert.equal(await page.evaluate(()=>mock.pension.mons.length),4,'synthetic click is not user consent');
    await checkOverflow('evt-pick-busy');
    if(process.env.PCP_SHOTS&&engine==='chromium'){
      await page.screenshot({path:path.join(process.env.PCP_SHOTS,`plan678-picker-busy-${width}x${height}.png`)});
    }

    // Explicit withdrawal only acts on the resident. No underground recall or battle.
    await page.locator('[data-pcp-pen-pull678]').click();
    await page.waitForFunction(()=>!mock.pension.mons.some(x=>x.mon.uid==='pg_lv')&&mock.mons.some(m=>m.uid==='pg_lv'),{timeout:8000});
    await page.waitForFunction(()=>document.getElementById('screen-raid')?.classList.contains('active')&&document.getElementById('evt-pick')?.classList.contains('open'),{timeout:6000});
    assert.equal(await page.evaluate(()=>window.pcpTestBattles678),0,'never auto-starts battle');
    assert.equal(await page.evaluate(()=>mock.under.slots[0].mons[0].uid),'dia_ug','underground member stays in place');
    assert.equal(await page.evaluate(()=>window.pcpUnauthorizedSaveWrite678),0,'extension never directly writes gachamon-save-v1');
    assert.deepEqual(errors,[],'zero page errors');
    console.log(`PASS PLAN678 UI ${engine} ${width}x${height}`);
  },{width,height,economy:false,prepare407});
}

(async()=>{
  if(process.env.PCP_SHOTS)fs.mkdirSync(process.env.PCP_SHOTS,{recursive:true});
  for(const engine of ['chromium','firefox']){
    for(const [w,h] of [[390,844],[820,1180],[1280,800]]){
      await test(engine,w,h);
    }
  }
})().catch(e=>{console.error(e);process.exitCode=1});
