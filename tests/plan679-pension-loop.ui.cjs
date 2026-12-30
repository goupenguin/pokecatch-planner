'use strict';
// PLAN679 end-to-end UI verification across Chromium & Firefox at 390x844, 820x1180, 1280x800:
// 1. Borrow-from-Pension -> Finish Candy Factory runs -> "一键放回培育屋" closed loop (official UI clicks + read-only save receipt).
// 2. Native #screen-pension "🥚 一键配缺闪亲本" (pairs shiny Ditto + missing-shiny 1/16 shiny parent in one click).
// 3. Zero horizontal overflow, zero auto-battle clicks, zero direct writes to gachamon-save-v1.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const run=require('./page407.cjs');

async function prepare407(page){
  await page.evaluate(()=>{
    sessionStorage.removeItem('pcp.afk');
    const day=JSON.parse(localStorage.getItem('pokecatch.dayfile')).day;
    localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,candy:{day,type:'steel'},bloc:{day,boss:71,taste:'atk'}}));
    const mk=(id,uid,level=100,rank=5,shiny=true,taste={h:'atk',up:{spa:25},sw:{},n:25})=>({id,uid,level,rank,shiny,xp:0,reg:'kalos',taste});
    const freeTeam=[
      mk(383,'g1',100,5,true,{h:'spa',up:{atk:25},sw:{},n:25}),
      mk(643,'r1',100,5,true),
      mk(485,'h1',100,5,true),
      mk(250,'ho1',100,5,true,{h:'spa',up:{atk:25},sw:{},n:25}),
      mk(73821,'k1',100,5,true),
      mk(643,'r0',100,5,false)
    ];
    const pgPen=mk(73831,'pg_lv',60,5,true,{h:'spa',up:{atk:25},sw:{},n:25});
    const dittoS=mk(132,'ditto_s',25,2,true,{h:'atk',up:{},sw:{},n:0});
    const pikaS=mk(25,'pika_s',70,3,true,{h:'atk',up:{},sw:{},n:0}); // breeds Pichu #172 (missing from dexShiny!)
    mock.mons=[...freeTeam,dittoS,pikaS];
    mock.dex={[4]:{caught:1,shiny:true},[25]:{caught:1,shiny:true},[172]:{caught:1}}; // 172 NOT shiny!
    mock.pension={tick:Date.now(),laid:0,eggs:[],open:{slots:4,eggs:4},mons:[{mon:pgPen,candy:0}]};
    mock.under={day,extra:0,best:150,used:{},sent:0,next:['industrial'],slots:[]};
    mock.travel={to:['kanto','johto','hoenn','sinnoh','unova','kalos']};
    mock.team=[];
    mock.eventTeams={candy:freeTeam.map(m=>m.uid)};
    mock.candy={played:day,day,runs:1}; // 1 attempt left!
    window.pcpTestBattles679=0;
    window.pcpUnauthorizedSaveWrite679=0;
    let inOfficialSave=false;
    window.pcpGameSave679=()=>{inOfficialSave=true;try{store161()}finally{inOfficialSave=false}};
    pcpGameSave679();
    const origSet=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k==='gachamon-save-v1'&&!inOfficialSave)window.pcpUnauthorizedSaveWrite679++;
      return origSet.call(this,k,v);
    };

    document.body.innerHTML=`
      <style>
        *{box-sizing:border-box}
        body{margin:0;background:#112338;color:#f5f5f5;font:14px system-ui}
        .screen{display:none;width:min(100%,720px);margin:96px auto 420px;padding:8px}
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
      <section id="screen-raid" class="screen active">
        <div id="raid-root">
          <div class="cr" id="candy-root">
            <div class="cr-hero"><span class="type" data-type="steel">钢</span></div>
            <button data-cr-team>选队</button>
            <button data-cr-go>开始</button>
          </div>
        </div>
      </section>
      <section id="screen-pension" class="screen">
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
      document.getElementById('pen-res').innerHTML=mock.pension.mons.map(({mon:m})=>`<button class="pen-res" data-uid="${m.uid}" title="领回#${m.id}"><div class="meta"><b>#${m.id}${m.shiny?' <i>✨</i>':''} <small class="pen-lv">Lv${m.level}</small></b></div></button>`).join('');
      const q=(document.getElementById('pc-search').value||'').trim().toLowerCase();
      document.getElementById('pen-grid').innerHTML=mock.mons.filter(m=>!q||String(m.id)===q||String(m.uid).toLowerCase().includes(q))
        .map(m=>`<div class="pc-cell" data-uid="${m.uid}">${m.shiny?'✨':''}#${m.id} Lv${m.level}</div>`).join('');
    }
    renderPension();
    document.getElementById('pc-search').addEventListener('input',renderPension);
    document.getElementById('pen-grid').addEventListener('click',e=>{
      const cell=e.target.closest('.pc-cell[data-uid]');
      if(!cell||mock.pension.mons.length>=(mock.pension.open?.slots||4))return;
      const idx=mock.mons.findIndex(m=>String(m.uid)===String(cell.dataset.uid));
      if(idx<0)return;
      const [mon]=mock.mons.splice(idx,1);
      mock.pension.mons.push({mon,candy:0});
      pcpGameSave679();renderPension();
    });
    document.getElementById('pen-res').addEventListener('click',e=>{
      const card=e.target.closest('.pen-res[data-uid]');
      if(!card)return;
      const modal=document.getElementById('modal-root');
      const name=card.querySelector('.meta b').firstChild.textContent.trim();
      modal.innerHTML=`<div class="modal"><div class="modal-body"><p>要领回${name}吗？它会回到电脑，进度会重新计算。</p></div><div class="modal-actions"><button class="btn ghost" data-cancel>取消</button><button class="btn" data-confirm="${card.dataset.uid}">领回</button></div></div>`;
      modal.classList.add('open');
    });
    document.getElementById('modal-root').addEventListener('click',e=>{
      const modal=document.getElementById('modal-root');
      if(e.target.closest('[data-cancel]')){modal.classList.remove('open');modal.innerHTML='';return}
      const ok=e.target.closest('[data-confirm]');
      if(!ok)return;
      const idx=mock.pension.mons.findIndex(x=>String(x.mon.uid)===String(ok.dataset.confirm));
      if(idx>=0){const [entry]=mock.pension.mons.splice(idx,1);mock.mons.push(entry.mon);pcpGameSave679();renderPension()}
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
    document.querySelector('[data-cr-team]').addEventListener('click',()=>document.getElementById('evt-pick').classList.add('open'));
    document.addEventListener('click',e=>{if(e.target.closest('#evt-go,[data-cr-go]'))window.pcpTestBattles679++},true);
  });
}

async function test(engine,width,height){
  process.env.ENGINE407=engine;
  await run(async(page,errors)=>{
    const checkOverflow=async label=>{
      const bad=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);
      assert.equal(bad,false,`no horizontal overflow (${engine} ${width}x${height} ${label})`);
    };

    // 1. Publish Candy Factory plan with pg_lv in pension -> click [data-cr-team] -> approve withdrawal
    await page.evaluate(async()=>{
      const s=PCP.slim(mock),day=PCP.ugDate(),type='steel';
      const availTeam=['g1','r1','h1','ho1','k1','r0'];
      const floors=Array(12).fill(98),receipts=floors.map(f=>PCF.predictRewards(f));
      const win=PCF.settle314(availTeam,{floors,receipts},12);
      const res={kind:'candy',type,eventSignature:PCP.eventSignature(s,'candy'),maxDex:721,cal:1,
        before495:availTeam,trials314:12,light314:true,deep314:false,rows314:[{team:availTeam,floors}],
        ...win,stamp150:PCP.candyStamp150(s,availTeam),
        full:{team:['g1','r1','h1','pg_lv','ho1','r0'],avg:102.0,gain:4.0,busy:[{u:'pg_lv',i:73831,s:1,w:'pension'}]}};
      const plans={'last|candy|steel':{key:'k679'},k679:{res,at:Date.now()}};
      await browser.storage.local.set({pcpEvtPlan:plans,pcpEvtDay:{candy:{day,type}}});
    });

    await page.locator('[data-cr-team]').click();
    await page.locator('[data-pcp-pen-pull678]').waitFor({timeout:6000});
    await page.locator('[data-pcp-pen-pull678]').click();
    await page.waitForFunction(()=>mock.mons.some(m=>m.uid==='pg_lv')&&setup407.pcpPenLoan679?.uids?.includes('pg_lv'),{timeout:8000});
    await page.waitForFunction(()=>document.getElementById('screen-raid')?.classList.contains('active')&&document.getElementById('evt-pick')?.classList.contains('open'),{timeout:6000});

    // 2. Finish today's last Candy Factory run (runs: 2/2, left: 0) -> return-to-pension prompt appears on #screen-raid!
    await page.evaluate(()=>{
      document.getElementById('evt-pick').classList.remove('open');
      mock.candy.runs=2;
      pcpGameSave679();
      window.dispatchEvent(new Event('pcp-picker-end414'));
    });
    const retBar=page.locator('[data-pcp-pen-return679]');
    await retBar.waitFor({timeout:6000});
    assert.match(await retBar.innerText(),/今日糖果工厂次数已打完.*原始固拉多.*放回培育屋/);
    await checkOverflow('raid-return-bar');
    if(process.env.PCP_SHOTS&&engine==='chromium'){
      await page.screenshot({path:path.join(process.env.PCP_SHOTS,`plan679-return-bar-${width}x${height}.png`)});
    }

    // Click "一键放回培育屋" -> navigates to #screen-pension, deposits pg_lv, clears pcpPenLoan679!
    await retBar.locator('[data-pcp-pen-return-go679]').click();
    await page.waitForFunction(()=>mock.pension.mons.some(x=>x.mon.uid==='pg_lv')&&!setup407.pcpPenLoan679,{timeout:8000});
    assert.equal(await page.evaluate(()=>document.getElementById('screen-pension')?.classList.contains('active')),true);

    // 3. On #screen-pension, test "🥚 一键配缺闪亲本" (pairs shiny Ditto + shiny Pikachu 1/16 missing-shiny Pichu!)
    const shinyBtn=page.locator('[data-pcp-pen-shiny679]');
    await shinyBtn.waitFor({timeout:6000});
    assert.match(await shinyBtn.innerText(),/一键配缺闪亲本（百变怪\+\d+只）/);
    await checkOverflow('pension-shiny-bar');
    if(process.env.PCP_SHOTS&&engine==='chromium'){
      await page.screenshot({path:path.join(process.env.PCP_SHOTS,`plan679-pension-shiny-${width}x${height}.png`)});
    }
    await shinyBtn.click();
    await page.waitForFunction(()=>mock.pension.mons.some(x=>x.mon.uid==='ditto_s')&&mock.pension.mons.some(x=>x.mon.uid==='pika_s'),{timeout:8000});

    assert.equal(await page.evaluate(()=>window.pcpTestBattles679),0,'never auto-starts battle');
    assert.equal(await page.evaluate(()=>window.pcpUnauthorizedSaveWrite679),0,'never directly writes gachamon-save-v1');
    assert.deepEqual(errors,[],'zero page errors');
    console.log(`PASS PLAN679 UI ${engine} ${width}x${height}`);
  },{width,height,mini:true,economy:false,prepare407});
}

module.exports=prepare407;
if(require.main===module)(async()=>{
  if(process.env.PCP_SHOTS)fs.mkdirSync(process.env.PCP_SHOTS,{recursive:true});
  for(const engine of ['chromium','firefox']){
    for(const [w,h] of [[390,844],[820,1180],[1280,800]]){
      await test(engine,w,h);
    }
  }
})().catch(e=>{console.error(e);process.exitCode=1});
