'use strict';
// The original event screen mounts a new six-slot picker from [data-evt-edit].
// A missed zone gesture must never turn a display-only recovery into a drag.
const assert=require('node:assert/strict');
const widths=process.argv.slice(2).map(Number);
async function run(width,economy){
  const height=width===390?844:width===820?1180:800;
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
    const tap=s=>page.locator(s)[width<1200?'tap':'click']({timeout:2000});
    const read=()=>page.evaluate(()=>{
      const chip=document.querySelector('.pm-chip'),v=visualViewport;
      const c=chip?.getBoundingClientRect(),w=wake440.getBoundingClientRect();
      const b=picker.querySelector('[data-evt-close]'),x=b.getBoundingClientRect();
      const slot=picker.querySelector('.slot').getBoundingClientRect();
      const outline=document.querySelector('.pm-box.in')?.getBoundingClientRect();
      return {...count440,count:document.querySelectorAll('.pm-chip').length,text:chip?.innerText,
        fits:!!c&&c.left>=v.offsetLeft&&c.right<=v.offsetLeft+v.width&&c.top>=v.offsetTop&&c.bottom<=v.offsetTop+v.height&&c.bottom<=x.top,
        clear:!!c&&(!w.width||w.left>=c.right||w.bottom<=c.top||w.right<=c.left),
        close:b.contains(document.elementFromPoint(x.x+x.width/2,x.y+x.height/2)),
        marks:!!outline&&Math.abs(slot.top-outline.top-2)<1.5,
        actions:[...chip.querySelectorAll('[data-pcp-resume]')].map(b=>[b.dataset.pcpResume,b.textContent.trim()]),
        same:!window.chip440||window.chip440===chip};
    });
    const shown=async()=>{
      await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('87.5%'),null,{timeout:2400});
      await page.waitForTimeout(330);
      const s=await read();
      assert.match(s.text,/推荐队胜率/);assert.equal(s.count,1);assert.equal(s.moves,0);assert.equal(s.plans,1);
      // Reordering this team is now a manual action. Never offer a stale
      // resume/retry action or drag any member just because the picker opens.
      assert.deepEqual(s.actions,[['1','一键换队']]);
      assert(s.fits&&s.clear&&s.close&&s.marks&&s.same,JSON.stringify(s));
    };
    await tap('[data-evt-edit]');await shown();
    await page.evaluate(()=>{window.chip440=document.querySelector('.pm-chip');wake440.style.display='block'});
    await shown();
    for(const size of [{width:height,height:width},{width,height}]){
      await page.setViewportSize(size);await shown();
      if(process.env.PCP_SHOTS)await page.screenshot({path:process.env.PCP_SHOTS+'/hud440-'+process.env.ENGINE407+'-'+size.width+'-'+size.height+'.png'});
    }
    await tap('.pm-chip [data-pcp-min]');await shown();
    await tap('.pm-chip [data-pcp-min]');await shown();
    const before=await read();
    await page.evaluate(()=>{
      const v=visualViewport;
      for(const [k,value] of Object.entries({width:320,height:400,offsetLeft:27,offsetTop:75}))
        Object.defineProperty(v,k,{value,configurable:true});
      v.dispatchEvent(new Event('scroll'));
    });
    await shown();
    await page.evaluate(()=>{
      for(const k of ['width','height','offsetLeft','offsetTop'])delete visualViewport[k];
      for(let i=0;i<40;i++)visualViewport.dispatchEvent(new Event('resize'));
    });
    await shown();
    const after=await read();
    assert.equal(after.reads,before.reads);
    await tap('[data-evt-close]');await page.waitForTimeout(120);
    assert.equal(await page.locator('.pm-chip,.pm-box:visible,[data-pcp=bosstip],[data-pcp-room]').count(),0);
    assert.equal(await page.evaluate(()=>picker.style.getPropertyValue('--pcp-room')),'');
    assert.deepEqual(errors,[]);
    console.log('PASS',width,economy?'economy':'normal','viewport-only reads',after.reads-before.reads,'plans',after.plans,'moves',after.moves);
  },{width,height,mini:width<1200,economy});
}
(async()=>{for(const w of widths.length?widths:[390,820,1280])await run(w,true);await run(820,false)})().catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1});
