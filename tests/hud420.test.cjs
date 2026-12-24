'use strict';
// Exercise open -> temporarily covered / interrupted -> same picker -> close.
// Only the initial trusted edit can fill. Every recovery is display-only.
const assert=require('node:assert/strict');
const width=Number(process.argv[2]||820),height=width===390?844:width===820?1180:800;
const modes=process.argv.slice(3);
const defaults=['frame','empty','marked','late','switched','manual','refresh','storage','off','detach','partial','overlay','idle','early'];
require('./page407.cjs')(async(page,errors)=>{
  await page.evaluate(()=>{
    const root=document.createElement('section');root.className='screen active';root.id='screen-map';
    root.innerHTML='<button data-lz-team="717">换人</button>';document.body.prepend(root);
    const modal=document.createElement('div');modal.id='modal-root';document.body.append(modal);
    const p=window.picker,head=p.querySelector('#evt-pick-head'),row=p.querySelector('#evt-team');
    p.className='evt-pick-back';p.querySelector('.evt-pick').insertAdjacentHTML('beforeend','<button data-evt-close="1">×</button>');
    const style=document.createElement('style');
    style.textContent='#evt-pick.open{display:flex;position:fixed;inset:0;margin:0;padding:12px;align-items:center;z-index:20;background:#333e}#evt-pick .evt-pick{background:#222;width:100%;height:100vh;color:white;position:relative;overflow:auto}#evt-pick [data-evt-close]{position:absolute;top:0;right:0;width:38px;height:38px}';
    document.head.append(style);
    window.choose420=root.firstChild;
    window.cover420=()=>{modal.className='open';modal.innerHTML='<div class="modal mon-modal"><div class="mon-card"><div class="dc-sec dc-xp"><div class="dc-candies"><button class="dc-candy">经验糖</button></div></div></div></div>'};
    window.uncover420=()=>{modal.className='';modal.replaceChildren()};
    window.hide420=hidden=>{
      if(hidden)Object.defineProperty(document,'hidden',{configurable:true,value:true});
      else delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    };
    window.count420={moves:0,plans:0};
    document.addEventListener('pointerdown',e=>{if(!e.isTrusted)count420.moves++},true);
    window.target='zone:717';
    const fill=()=>row.innerHTML=mock.team.map(n=>'<div class="slot" data-uid="'+n+'">格</div>').join('');
    choose420.onclick=()=>{
      head.innerHTML='<h2>精英 · 伊裴尔塔尔</h2><div class="evt-leg"><img data-id="717"></div><div class="evt-legends">传说 1/1</div>';
      fill();p.classList.add('open');
      if(window.early420)setTimeout(()=>hide420(true),0);
    };
    p.querySelector('[data-evt-close]').onclick=()=>p.classList.remove('open');
    window.setup420=async mode=>{
      count420.moves=0;count420.plans=0;window.early420=mode==='early';
      const slow=['late','switched','manual'].includes(mode);
      mock.team=[4,5,9,11,13,16];mock.eventTeams[target]=mock.team.slice();store161();
      const s=PCP.slim(mock),tag='boss|717|6|e';
      const res={team:mock.team.slice(),win:.875,dealt:.9,bossModel:PCC.BOSS_MODEL,bossNight:!!s.bossNight,bossWeather:s.bossWeather?.[717]||null,bossStage:PCC.bossStage(tag,s)};
      if(['late','manual','marked'].includes(mode))res.team.reverse();
      const cache={byTag:{[tag]:'known'},byKey:{known:{res}}};
      window.saveCache420=()=>browser.storage.local.set({pcpCalcCache026:cache});
      browser.runtime.sendMessage=async m=>{
        if(m.pcp!=='bossPlan')return {};
        count420.plans++;
        await new Promise(resolve=>setTimeout(resolve,480));
        if(mode!=='switched')await saveCache420();
        return {ok:1,owner:m.owner,...res};
      };
      await browser.storage.local.set({pcpRem:{mark:!['marked','off'].includes(mode),bossTip:mode!=='off'},pcpSnap:s,pcpCalcCache026:slow?{}:cache});
    };
  });
  const read=()=>page.evaluate(()=>{
    const visible=selector=>[...document.querySelectorAll(selector)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
    const chips=visible('.pm-chip'),chip=chips[0],r=chip?.getBoundingClientRect(),btn=picker.querySelector('[data-evt-close]'),b=btn?.getBoundingClientRect();
    return {...count420,chips:chips.length,boxes:visible('.pm-box').length,tips:visible('[data-pcp=bosstip]').length,room:picker.hasAttribute('data-pcp-room'),
      text:chip?.innerText?.slice(0,92),fits:r&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=b.top&&btn.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))};
  });
  const quiet=async()=>{await page.waitForTimeout(160);const a=await read();assert.equal(a.chips+a.boxes+a.tips,0,JSON.stringify(a));assert.equal(a.room,false);assert.equal(a.moves,0)};
  const shown=async()=>{
    await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('87.5%'),null,{timeout:2900});
    await page.waitForTimeout(125);
    const a=await read();assert(a.fits,JSON.stringify(a));assert.equal(a.chips,1);assert.equal(a.moves,0);
    return a;
  };
  const tap=async s=>page.locator(s)[width<1200?'tap':'click']({timeout:2200});
  for(const mode of modes.length?modes:defaults){
    try{
      await page.evaluate(m=>setup420(m),mode);await tap('[data-lz-team]');
      if(mode==='early'){
        await page.waitForFunction(()=>document.hidden,null,{timeout:1200});
        await quiet();await page.evaluate(()=>hide420(false));await shown();
      }else if(['late','switched','manual'].includes(mode)){
        await page.waitForFunction(()=>count420.plans>0,null,{timeout:3000});
        if(mode==='manual')await tap('#evt-search');
        else{
          await page.evaluate(()=>hide420(true));await quiet();
          if(mode==='switched')await page.evaluate(()=>{picker.querySelector('.evt-leg img').dataset.id='716'});
          await page.waitForTimeout(500);await page.evaluate(()=>hide420(false));
        }
        if(mode==='switched'){await page.waitForTimeout(450);await quiet()}
        else{const r=await shown();assert.match(r.text,/推荐队胜率/);assert.equal(r.plans,1)}
      }else if(mode==='off'){await page.waitForTimeout(450);await quiet()}
      else{
        const before=await shown();
        if(mode==='idle'){
          await page.waitForFunction(()=>document.querySelector('.pm-chip')?.innerText.includes('已核对出战队伍'),null,{timeout:4600});
          const calls=await page.evaluate(async()=>{
            let large=0;
            const storage=browser.storage.local,get=storage.get;
            storage.get=async keys=>{if([].concat(keys).includes('pcpCalcCache026'))large++;return get(keys)};
            try{
              for(let i=0;i<40;i++)await storage.set({pcpSnap:{...setup407.pcpSnap,money:i+42}}).then(()=>new Promise(resolve=>setTimeout(resolve,10)));
              await new Promise(resolve=>setTimeout(resolve,100));
              return large;
            }finally{storage.get=get}
          });
          console.log('reads',width,calls);assert.equal(calls,0);
          const r=await shown();assert.equal(r.plans,before.plans);
        }else if(mode==='marked'){
          assert.equal(before.boxes,0);assert.match(before.text,/推荐队胜率/);
        }else if(mode==='storage'){
          await page.evaluate(()=>browser.storage.local.set({pcpRem:{mark:false,bossTip:false}}));
          await quiet();await page.evaluate(()=>browser.storage.local.set({pcpRem:{mark:true,bossTip:true}}));await shown();
        }else if(mode==='detach'){
          await page.evaluate(()=>document.querySelector('.pm-chip').parentElement.remove());
          await shown();
        }else if(mode==='overlay'){
          await page.evaluate(()=>{cover420();picker.setAttribute('aria-hidden','true')});await quiet();
          await page.evaluate(()=>uncover420());await quiet();
          await page.evaluate(()=>picker.removeAttribute('aria-hidden'));await shown();
        }else if(mode==='partial'){
          await page.evaluate(()=>{const t=picker.querySelector('#evt-team');window.last420=t.lastChild;t.lastChild.remove()});await quiet();
          await page.evaluate(()=>picker.querySelector('#evt-team').append(last420));await shown();
        }else if(mode==='frame'||mode==='empty'){
          await page.evaluate(m=>{const node=picker.querySelector(m==='frame'?'.evt-pick':'#evt-team');window.restore420=[node,node.parentNode,node.nextSibling];node.remove()},mode);
          await quiet();
          await page.evaluate(()=>{const [n,p,s]=restore420;p.insertBefore(n,s)});await shown();
        }else if(mode==='refresh'){
          await page.evaluate(()=>{cover420();picker.classList.remove('open');picker.classList.add('open')});await quiet();
          await page.evaluate(()=>uncover420());await shown();
        }
      }
      await tap('[data-evt-close]');await quiet();
      assert.deepEqual(errors,[]);
      console.log('PASS',width,mode);
    }catch(e){console.log('FAIL',width,mode,e.message.slice(0,95),JSON.stringify(await read()));throw e}
  }
},{width,height,mini:width<1200}).catch(e=>{console.error(e.message.slice(0,140));process.exitCode=1});
