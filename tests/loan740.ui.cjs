'use strict';
// Same open native picker, synthetic accounts. No refresh, fight or dispatch.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),{setup}=require('./friends472.ui.cjs');
const engine=process.env.ENGINE407||'chromium',shots=process.env.PCP_SHOTS;
const width=+process.argv[2]||390,baseline=process.argv.includes('--baseline');
async function run(b,mode,change){
  const {page:p,state,errors}=await setup(b,mode,width,'',{
    current:!!process.env.PCP_CLIENT,root:process.env.PCP_ROOT740,bundle:process.env.PCP_USER740,
    beforeOpen:page=>page.evaluate(change=>{
      window.reads740=0;
      const send=browser.runtime.sendMessage;
      browser.runtime.sendMessage=async msg=>{
        if(msg.pcp!=='readFriends570')return send(msg);
        reads740++;
        if(!window.bridge740)return {};
        const value=PCP.friendPage662(msg.owner,'local',real440);
        if(window.hold740)await new Promise(done=>window.reply740=done);
        return value;
      };
      if(!['gone','slot','bridge','late','retry','unrelated'].includes(change)){
        window.Cloud=real440.Cloud;
      }
    },change)
  });
  try{
    await p.waitForFunction(()=>document.querySelector('[data-friend472]')?.textContent.includes('已借入'),null,{timeout:25000});
    const snapshot=()=>p.evaluate(()=>{
      const note=document.querySelector('[data-friend472]'),retry=document.querySelector('[data-pcp-resume="1"]');
      const r=note?.parentElement.getBoundingClientRect(),panel=document.querySelector('#evt-pick .evt-pick')?.getBoundingClientRect();
      const toast=document.querySelector('#toasts .toast')?.getBoundingClientRect();
      return {toastClear:!toast||!r||r.top>=toast.bottom-1,caption:note?.textContent,diff:document.querySelector('[data-plan640]')?.textContent||'',
        retry:!!retry,fit:!!r&&!!panel&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=panel.top+1,
        reads:reads740,comparisons,gestures,started,sentPersonal,tab:document.querySelector('#evt-seg .on')?.dataset.tab};
    });
    await p.waitForTimeout(100);
    const initial=await snapshot(),before=await state();
    if(process.env.PCP_USER740)assert(await p.evaluate(()=>!!window.__PCP_USERSCRIPT_3015_STABLE__));
    await p.evaluate(()=>{window.noisy740=0;const el=document.querySelector('[data-friend472]');
      new MutationObserver(()=>noisy740++).observe(el.parentElement,{childList:true,subtree:true,characterData:true})});
    assert(initial.toastClear,JSON.stringify(initial));
    assert.equal(initial.comparisons,1);assert.equal(initial.tab,'pc');assert.equal(initial.retry,false);
    assert.equal(before[2],0);assert.deepEqual(before[0],before[1]);
    await p.evaluate(()=>{
      const root=document.querySelector('#evt-lend'),grid=root.querySelector('.evt-lend-grid');
      const stranger=document.createElement('div');
      stranger.className='pc-cell';stranger.dataset.uid='f:other:b';grid.append(stranger);
      for(let i=0;i<40;i++){
        stranger.title='unrelated'+i;
        root.querySelector('img')?.style.setProperty('--avatar-offset',String(i));
        document.querySelector('#evt-pick').dispatchEvent(new Event('scroll'));
      }
      stranger.remove();
    });
    await p.waitForTimeout(125);
    const afterNoise=await snapshot();
    assert.equal(await p.evaluate(()=>noisy740),0,'unchanged chip must not repaint');
    assert.equal(afterNoise.caption,initial.caption);assert.equal(afterNoise.reads,initial.reads,'noise must not query list');
    await p.evaluate(change=>{
      const list=real440.Cloud.friends.list,root=document.querySelector('#evt-lend');
      const slots=[...document.querySelectorAll('#evt-team > .slot.lent')],slot=slots.at(-1);
      const [,from,id]=slot.dataset.uid.split(':'),owner=list.find(f=>f.uid===from),offer=owner.lend.find(m=>m.u===id);
      window.backup740=structuredClone(list);
      if(['used','limit','money','copy','owner'].includes(change)){
        const a=real440.Game,s=a.S;
        if(change==='used')s.fl.used[slot.dataset.uid]=1;
        if(change==='limit')s.fl.used['f:demo:other']=1;
        if(change==='money')s.money=(s.money||0)+123;
        // Native rebuilds copies from the lender on save, so update the offer.
        if(change==='copy')offer.level--;
        if(change==='owner')s.trainer.id++;
        window.addEventListener('pcp-save-ready',()=>{window.read740=true},{once:true});
        a.save();
        const fl=JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)).fl;
        if(change==='copy'&&fl.copies[slot.dataset.uid]?.level!==offer.level)throw Error('missing native copy receipt');
        if(change==='used'&&!fl.used[slot.dataset.uid])throw Error('missing native daily use');
        if(change==='limit'&&!fl.used['f:demo:other'])throw Error('missing native lender cap');
        return;
      }
      if(change==='gone'||change==='retry'){
        for(const f of list)f.lend=[];
        root.replaceChildren();return;
      }
      if(change==='slot'){slot.classList.add('evt-gone');return}
      if(change==='tier')owner.pts=owner.pts?0:80;
      if(change==='taste')offer.taste={h:'def',up:{atk:25}};
      if(change==='power')offer.sb=17;
      if(change==='rank')offer.rank--;
      if(change==='shiny')offer.shiny=!offer.shiny;
      if(change==='level')offer.level--;
      if(change==='species')offer.id++;
      if(change==='one'||change==='bridge'||change==='late')owner.lend=owner.lend.filter(m=>m!==offer);
      if(change==='bridge'||change==='late'){window.bridge740=true;window.hold740=change==='late'}
      if(change==='unrelated'||change==='same'){
        const stranger=document.createElement('div');
        stranger.className='evt-lend-grid';stranger.innerHTML='<div class="pc-cell" data-uid="f:other:b"></div>';
        root.append(stranger);
      }
      // A native repaint can produce identical markup. Selected cards are absent even when available.
      for(let i=0;i<4;i++)root.replaceChildren(...root.childNodes);
    },change);
    if(['used','limit','money','copy','owner'].includes(change))
      await p.waitForFunction(()=>!!window.read740,null,{timeout:13000});
    let expected=before;
    if(change==='late'&&!baseline){
      await p.waitForFunction(()=>!!window.reply740);
      assert.deepEqual(await state(),before,'no change while reading the list');
      await p.locator('#evt-pick [data-evt-close]').first().click();
      // Native can prune a withdrawn guest on close. Freeze the native receipt
      // before the isolated-world reply arrives, so it may not alter that result.
      expected=await state();
      assert.deepEqual(expected[0],expected[1]);assert.equal(expected[2],0);
      assert.deepEqual(expected[0].filter(uid=>!uid.startsWith('f:')),before[0].filter(uid=>!uid.startsWith('f:')));
      await p.evaluate(()=>reply740());
    }
    await p.waitForTimeout(410);
    const end=await snapshot();
    const passThrough=change==='unrelated'||change==='same'||change==='money';
    if(baseline||passThrough){
      assert.equal(end.caption,initial.caption);assert.equal(end.retry,false);
    }else if(change==='late'||change==='owner')assert.equal(end.caption,undefined);
    else{
      assert.match(end.caption,/核对借宠|借宠.*变化|借宠.*核实/);
      assert.doesNotMatch(end.caption,/估胜|已借入|好友收益|预计|金币|撤回/);
      assert(end.toastClear,JSON.stringify(end));
      assert.equal(end.diff,'');assert.equal(end.retry,true);assert(end.fit,JSON.stringify(end));
      if(change==='bridge')assert.equal(end.reads-afterNoise.reads,1);
      if(shots&&change==='gone')await p.screenshot({path:path.join(shots,engine+'-'+width+'-'+mode+'.png')});
    }
    assert.equal(end.comparisons,initial.comparisons);assert.equal(end.gestures,initial.gestures);
    assert.equal(end.sentPersonal,false);assert.equal(end.started,0);
    assert.deepEqual(await state(),expected);
    if(change==='retry'&&!baseline){
      await p.evaluate(()=>{real440.Cloud.friends.list=backup740;window.Cloud=real440.Cloud});
      await p.locator('[data-pcp-resume="1"]').click();
      await p.waitForFunction(()=>/已核对当前队|保留当前队|当前队模拟全胜/.test(document.querySelector('[data-friend472]')?.textContent),null,{timeout:15000});
      const next=await snapshot();
      assert.equal(next.gestures,initial.gestures);assert.equal(next.retry,false);assert.deepEqual(await state(),before);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,mode,change,end.caption,'reads',end.reads-initial.reads);
  }finally{await p.close()}
}
(async()=>{
  const b=await pw[engine].launch({headless:true});
  const cases=(process.argv[3]||'legend.gone,raid.gone,under.gone').split(',');
  try{for(const c of cases)await run(b,...c.split('.'))}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
