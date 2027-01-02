'use strict';
const assert=require('node:assert/strict'),run=require('./page407.cjs');
async function scenario(mode){
  await run(async(page,errors)=>{
    const stats=()=>page.evaluate(()=>({paused:__pcpPaused(),hash:location.hash,paired:paired889,clicks:clicks889,
      snap:setup407.pcpSnap?.seed?.id??null,log:setup407.pcpXpLog?.owner??null,match:PCP.ugOwner(setup407.pcpSnap),
      unchanged:before889===localStorage.getItem('gachamon-save-v1')}));
    if(mode==='delayed'){
      await page.evaluate(()=>{__pcpSetPaused(true);__pcpSetPaused(false);release889()});
    }else if(mode==='paused'){
      await page.waitForFunction(()=>__pcpPaused()&&document.querySelector('[data-pcp=pairfailed]'));
      const s=await stats();
      assert.equal(s.paired,0);assert.equal(s.hash,'#keep');assert.equal(s.snap,null);
      await page.evaluate(()=>__pcpSetPaused(false));
    }else if(mode==='dialog'||mode==='rollback'){
      await page.waitForFunction(()=>__pcpDiagnostics20().applied>0);
      assert.equal((await stats()).snap,null);
      await page.evaluate(()=>document.querySelector('#modal-root').classList.remove('open'));
    }
    await page.waitForFunction(()=>setup407.pcpSnap&&setup407.pcpXpLog?.owner&&setup407.pcpGainLog?.owner,null,{timeout:4000});
    const s=await stats();
    assert.equal(s.paused,false);assert.equal(s.clicks,0);assert.equal(s.snap,45);
    assert.equal(s.log,s.match);assert(s.unchanged);assert.equal(s.paired,0);
    await page.evaluate(async()=>{await browser.storage.local.set({pcpPaused:true});await browser.storage.local.set({pcpPaused:false})});
    assert((await stats()).paused,'another tab cannot restart this page');
    assert.deepEqual(errors,[]);
    console.log('PASS',mode,'extension pause, lease, first snapshot, save and dialog guards');
  },{economy:false,mini:true,ready407:()=>typeof window.__pcpPaused==='function',prepare407:page=>page.evaluate(mode=>{
    window.before889=localStorage.getItem('gachamon-save-v1');
    window.paired889=window.clicks889=0;
    browser.runtime.sendMessage=async m=>{if(m?.pcp==='pairSync884')paired889++;return {}};
    if(mode==='paused'){
      history.replaceState(null,'','#pcp-pair='+'a'.repeat(30)+'&keep');
      setup407.pcpPaused=true;
    }else if(mode==='delayed'){
      const api=browser.storage.local,get=api.get;
      api.get=async k=>{
        const v=await get(k);
        if(Array.isArray(k)&&k.includes('pcpPaused')&&k.includes('pcpSnap')){
          v.pcpPaused=true;
          await new Promise(resolve=>window.release889=resolve);
        }
        return v;
      };
    }else{
      const root=document.createElement('div');
      root.id='modal-root';root.className='open';
      root.innerHTML=mode==='rollback'
        ?'<div class="modal dexcard-modal cl-wiped"><div class="modal-actions solo"><button class="btn primary">重新加载</button></div></div>'
        :'<div class="modal cl-modal"><button class="dc-x">×</button><div class="modal-actions"><button class="btn ghost">取消</button></div></div>';
      root.addEventListener('click',()=>clicks889++);document.body.append(root);
    }
  },mode)});
}
(async()=>{for(const mode of ['dialog','rollback','paused','delayed'])await scenario(mode)})().catch(e=>{console.error(e);process.exitCode=1});
