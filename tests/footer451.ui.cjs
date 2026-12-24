'use strict';
// Synthetic native picker, based on hud440. No real save or network required.
const assert=require('node:assert/strict');
async function run(economy){
  await require('./page407.cjs')(async(page,errors)=>{
    await page.evaluate(()=>{
      picker.remove();
      const style=document.createElement('style');
      style.textContent='@keyframes pop{from{transform:scale(.86)}to{transform:none}}'+
        '#evt-pick.open{display:flex;position:fixed;inset:0;margin:0;padding:12px;align-items:center;z-index:60;background:#333e}'+
        '#evt-pick .evt-pick{background:#222;width:100%;height:100vh;color:white;position:relative;overflow:auto;animation:pop .24s}'+
        '#evt-pick [data-evt-close]{position:absolute;top:0;right:0;width:38px;height:38px}';
      document.head.append(style);
      const host=document.createElement('section');
      host.id='screen-event';host.className='screen active';
      host.innerHTML='<div data-evt-id="146"><button data-evt-edit>编辑</button></div>';
      document.body.prepend(host);
      mock.team=[4,5,9,11,13,16];mock.eventTeams[146]=mock.team.slice();store161();
      const s=PCP.slim(mock),tag='boss|146|6';
      const res={team:mock.team.slice().reverse(),win:.875,dealt:.9,bossModel:PCC.BOSS_MODEL,bossNight:!!s.bossNight,bossWeather:s.bossWeather?.[146]||null,bossStage:PCC.bossStage(tag,s)};
      const cache={byTag:{[tag]:'known'},byKey:{known:{res}}};
      window.count440={moves:0,plans:0,reads:0};
      document.addEventListener('pointerdown',e=>{if(!e.isTrusted)count440.moves++},true);
      const get=browser.storage.local.get;
      browser.storage.local.get=async keys=>{if([].concat(keys).includes('pcpCalcCache026'))count440.reads++;return get(keys)};
      browser.runtime.sendMessage=async m=>{
        if(m.pcp!=='bossPlan')return {};
        count440.plans++;
        await new Promise(r=>setTimeout(r,110));
        await browser.storage.local.set({pcpCalcCache026:cache});
        return {ok:1,owner:m.owner,...res};
      };
      browser.storage.local.set({pcpRem:{mark:true,bossTip:true},pcpSnap:s,pcpCalcCache026:{}});
      window.wake440=document.querySelector('[data-pcp=wake-status]');
      wake440.style.display='none';
      wake440.textContent='屏幕常亮不可用（浏览器不支持）';
      host.querySelector('button').onclick=()=>{
        picker.className='evt-pick-back open';
        picker.querySelector('#evt-pick-head').innerHTML='<h2>队伍 对 火焰鸟</h2><span class="evt-leg"><img data-id="146"></span><button data-evt-close>×</button>';
        picker.querySelector('#evt-team').innerHTML=mock.team.map(n=>'<div class="slot" data-uid="'+n+'">格</div>').join('');
        picker.querySelector('[data-evt-close]').onclick=()=>picker.classList.remove('open');
        document.body.append(picker);
      };
    });
    await page.click('[data-evt-edit]');
    await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('87.5%'));
    await page.evaluate(()=>{
      const head=picker.querySelector('#evt-pick-head');
      // Replace the complete header, keeping the same six slots and open dialog.
      const next=head.cloneNode(true);
      next.querySelector('h2').textContent='队伍 对 超梦';
      next.querySelector('img').dataset.id='150';
      next.querySelector('.evt-leg').append('剩余 2 次 · 捕捉 20%');
      head.replaceWith(next);
    });
    await page.waitForTimeout(500);
    const old=await page.locator('.pm-chip').allInnerTexts();
    assert.equal(await page.locator('.evt-leg').innerText(),'剩余 2 次 · 捕捉 20%');
    await page.locator('[data-evt-close]').click({trial:true,timeout:1500});
    await page.evaluate(()=>picker.classList.remove('open'));
    await page.waitForFunction(()=>!document.querySelector('.pm-chip,[data-pcp=bosstip],[data-pcp-room]'));
    assert.deepEqual(errors,[]);
    console.log({economy,old});
    assert.doesNotMatch(old.join(' '),/火焰鸟/);
  },{economy});
}
run(false).then(()=>run(true)).catch(e=>{console.error(e);process.exitCode=1});
