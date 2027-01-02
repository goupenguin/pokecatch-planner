'use strict';
// Public offline client, disposable trainer, native residents / confirmation /
// save and EventTeam. The fixture supplies navigation because App.init is off.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {setupPension710}=require('./pen710-feed.ui.cjs');
const root=path.resolve(process.env.PCP_EXT728||'chrome'),script=process.env.PCP_USER728;
async function exercise(browser,engine,width,height){
  const p=await open(browser,width,height);
  try{
    await p.evaluate(setupPension710);
    await p.evaluate(()=>{
      const q=s=>document.querySelector(s),a=client633,G=a.Game;
      const clicks=window.clicks728={resident:0,confirmed:0,edit:0,start:0};
      window.requests728=[];
      browser.runtime.onMessage={addListener:fn=>requests728.push(fn),removeListener(){}};
      const entry=document.createElement('div');
      q('#candy-root')?.remove();
      entry.id='candy-root';entry.innerHTML='<button data-cr-team>Équipe</button>';
      q('#screen-raid').append(entry);
      entry.firstChild.onclick=()=>{
        clicks.edit++;
        a.EventTeam.open('candy',{key:'candy',size:6,noBoss:true,cap:100,
          head:()=>'<h2>Fabrique de Bonbons</h2><span class="type" data-type="steel"></span>'});
      };
      let raid=q('[data-screen=raid]');
      if(!raid){raid=document.createElement('button');raid.dataset.screen='raid';document.body.append(raid)}
      raid.onclick=()=>{
        window.screen633='raid';
        q('#screen-pension').classList.remove('active');
        q('#screen-raid').classList.add('active');
      };
      document.addEventListener('click',e=>{
        if(e.target.closest('#pen-res .pen-res,#pen-res .pen-guest[data-take]'))clicks.resident++;
        if(e.target.closest('#modal-root .modal-actions button:not(.ghost)'))clicks.confirmed++;
        if(e.target.closest('#evt-go,[data-cr-go]'))clicks.start++;
      },true);
      G.S.candy={day:JSON.parse(localStorage.getItem('pokecatch.dayfile')).day,runs:0};G.save();
    });
    let panel=p;
    if(script){
      await p.addScriptTag({path:path.resolve(script)});
      await p.locator('[data-pcp=btn]').evaluate(b=>b.click());
      panel=await(await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
      await panel.waitForFunction(()=>window.PCP_APP?.data()?.moves);
    }else{
      for(const f of require(path.join(root,'manifest.json')).content_scripts[0].js)await p.addScriptTag({path:path.join(root,f)});
    }
    const data=await p.evaluate(()=>({name:document.querySelector('#pen-res [data-uid=t25] :is(.meta,.pen-name) b')?.firstChild.textContent.trim(),
      modern:!!client633.Game.penSupports,
      initial:saved633().pension.mons.map(x=>x.mon.uid)}));
    assert.ok(data.name);
    const reply=await panel.evaluate(asScript=>{
      const snap=PCP.slim(PCP.unpack(JSON.parse(localStorage.getItem('gachamon-save-v1'))));
      const msg={pcp:'pensionWithdraw678',owner:PCP.ugOwner(snap),day:PCP.ugDate(),target:'candy',
        members:[{u:'t25',i:25,s:1}],uids:['t25']};
      if(asScript)return browser.runtime.sendMessage(msg);
      return new Promise(resolve=>{
        for(const fn of requests728)if(fn(msg,{id:browser.runtime.id,url:browser.runtime.getURL('bg.js')},resolve)===true)return;
        throw Error('No game listener');
      });
    },!!script);
    const result=await p.evaluate(()=>{
      const s=saved633();
      return {clicks:clicks728,pen:s.pension.mons.map(x=>x.mon.uid),
        box:client633.Game.S.mons.filter(m=>m.uid==='t25'&&m.shiny&&m.id===25).length,
        open:!!document.querySelector('#evt-pick.open'),modal:document.querySelector('#modal-root.open')?.textContent.trim().slice(0,120)};
    });
    console.log(engine,script?'script':'extension',width,JSON.stringify({data,reply,result}));
    assert.deepEqual(data.initial,['t132','t25']);
    assert.equal(reply?.withdrawn,1);assert.equal(reply.ok,true);
    assert.deepEqual(result.clicks,{resident:1,confirmed:data.modern?0:1,edit:1,start:0});
    assert.deepEqual(result.pen,['t132']);assert.equal(result.box,1);assert.ok(result.open);
    assert.deepEqual(p.errors,[]);
  }finally{await p.close()}
}
(async()=>{
  const engine=process.env.ENGINE407||'chromium',browser=await pw[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await exercise(browser,engine,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
