'use strict';
const assert=require('node:assert/strict');
const page407=require('./page407.cjs');
const width=Number(process.argv[2]||390);
async function scenario(kind){
  await page407(async(page,errors)=>{
    await page.evaluate(kind=>{
      const section=document.createElement('section');
      section.innerHTML='<nav id="tabs"><button data-screen="adventure">冒险</button><button data-screen="friends">好友</button></nav>'+
        '<div id="screen-casino" class="screen active" data-tab="slots"><div id="cs-root">'+
        '<div class="cs-tabs"><button data-cs-tab="slots">老虎机</button></div>'+
        '<div class="cs-slots"><button class="cs-auto" aria-pressed="false">自动</button><button class="cs-mult">×50</button>'+
        '<button class="cs-start"><small class="cs-betv">125000</small></button></div></div>'+
        '<div class="cs-side"><div class="cs-gains"></div></div></div>';
      document.querySelectorAll('.active').forEach(el=>el.classList.remove('active'));
      document.body.prepend(section);
      Object.assign(mock,{money:12500,casino:{n:{sq:{'5x3':1}}},items:{coin:0}});
      if(kind==='candy')Object.assign(mock.adv,{tower:{kind:'candy',floor:52},battle:{kind:'tower',enemies:[{id:74,shiny:false}]}});
      if(kind==='tower')Object.assign(mock.adv,{tower:{kind:'tower',floor:52},battle:{kind:'tower',enemies:[{id:74,shiny:false}]}});
      if(kind==='wild')mock.adv.battle={kind:'wild',enemies:[{id:19,shiny:true}]};
      const mult=section.querySelector('.cs-mult'),cost=section.querySelector('.cs-betv');
      const levels=[1,5,10,50,100,250];
      let m=50;
      window.bets461=[];
      mult.onclick=()=>{
        m=levels[(levels.indexOf(m)+1)%levels.length];
        mult.textContent='×'+m;cost.textContent=String(2500*m);
      };
      window.wake461=()=>window.dispatchEvent(new Event('pcp-save-ready'));
      section.querySelector('.cs-start').onclick=()=>{
        if(mult.disabled)return; // Native stop, not a new debit.
        bets461.push([m,Number(cost.textContent)]);
        mult.disabled=true;
      };
      store161();document.dispatchEvent(new Event('visibilitychange'));
    },kind);
    await page.waitForFunction(kind=>{
      const s=setup407.pcpSnap,d=__pcpDiagnostics20();
      return !d.busy&&d.applied===d.requested&&s?.money===12500&&
        (kind!=='wild'||s.rst?.battleShiny)&&(kind!=='candy'||s.rst?.battleKind==='tower')&&
        document.querySelector('[data-fast166]:enabled');
    },kind,{timeout:8000});
    const auto=page.locator('[data-auto222]');
    if(await auto.isChecked())await auto.evaluate(b=>b.click());
    assert.match(await page.locator('[data-odds213]').textContent(),/×5\D/);
    assert.equal(await page.locator('.cs-mult').textContent(),'×50');
    await page.evaluate(kind=>{
      if(kind==='auto')document.querySelector('.cs-auto').setAttribute('aria-pressed','true');
      if(kind==='owner'){mock.trainer.id=46;store161();wake461()}
      document.querySelector('[data-fast166]').click();
    },kind);
    const play=kind==='control'||kind==='candy';
    if(play)await page.waitForFunction(()=>bets461.length||document.querySelector('[data-result166]')?.textContent.includes('已让出操作'),null,{timeout:5000});
    else await page.waitForTimeout(1100);
    const read=()=>page.evaluate(()=>({bets:bets461,msg:document.querySelector('[data-result166]')?.textContent}));
    const first=await read();
    console.log(kind,first);
    assert.deepEqual(first.bets,play?[[5,12500]]:[],kind+' '+first.msg);
    if(play){
      // Unlock and duplicate notifications alone are not a receipt.
      await page.evaluate(()=>{document.querySelector('.cs-mult').disabled=false;wake461();wake461()});
      await page.waitForTimeout(400);
      assert.deepEqual((await read()).bets,first.bets);
      await page.evaluate(()=>{
        mock.money-=12500;mock.items.coin+=50;mock.casino.n.sq['5x3']++;
        store161();wake461();wake461();
      });
      await page.waitForFunction(()=>document.querySelector('[data-result166]')?.textContent.includes('本批完成'),null,{timeout:5500});
      assert.deepEqual((await read()).bets,first.bets);
    }
    assert.deepEqual(errors,[]);
  },{width,height:width===820?1180:844,mini:width!==1280});
}
(async()=>{
  for(const kind of ['control','wild','owner','auto','tower','candy']){
    try{await scenario(kind)}catch(e){console.error(kind,e);process.exitCode=1}
  }
})();
