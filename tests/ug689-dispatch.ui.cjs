'use strict';
// Real public client, isolated trainers, blocked network. Only the four proposals
// and screen navigation are supplied by this fixture. The client owns saves.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
async function exercise(browser,scenario,width=390,height=844){
  const page=await open(browser,width,height);
  try{
    if(scenario==='zh'){
      const strings=fs.readFileSync(path.join(process.env.PCP_DIST633,'public-'+(process.env.PCP_CLIENT||'06354')+'-zh.js'),'utf8');
      await page.evaluate(dict=>{
        const original=client633.UI.confirm;
        client633.UI.confirm=(html,label,cls)=>{
          const key=html.replace(/^<b>[^<]+<\/b>/,'{name}');
          if(!dict[key]||!dict[label]||!dict['Kyurem Blanc'])throw Error('missing Chinese expedition text');
          return original(dict[key].replace('{name}','<b>'+dict['Kyurem Blanc']+'</b>'),dict[label],cls);
        };
      },Object.fromEntries(Array.from(strings.matchAll(/"([^"]+)":"([^"]*)"/g),v=>[v[1],v[2]]).filter(([k])=>k.includes('combat en ce moment')||k==='Kyurem Blanc'||k==='Envoyer quand même')));
    }
    await page.evaluate(kind=>{
      const a=client633,G=a.Game,S=G.S;
      window.record689={send:[],answers:[],resets:[],clicked:[],at:[]};
      const rec=record689;
      window.screen633='underground';
      a.Cloud.friends.test?.([]);
      window.Cloud.friends.list=[];window.Cloud.friends.isTest=true;
      S.under.extra=3;S.under.next.push('ancient');
      S.mons[10].id=kind==='other'?64601:64602;
      Object.assign(S.mons[35],{id:643,level:100,rank:5,shiny:true});
      S.team=['m10','m1','m2','m3','m4','m5'];
      S.road=kind==='pace'?[]:S.team.slice();
      if(kind==='multi')S.road.push('m11');
      if(kind==='elsewhere')S.adv.chapter=82;
      S.adv.nodes=Array.from({length:8},()=>({type:'wild'}));S.adv.node=3;
      a.Screens.team.init?.();
      a.Screens.map.init?.();
      a.App.refresh=()=>a.Screens[screen633].render();
      const show=id=>{
        window.screen633=id;
        document.querySelectorAll('.screen.active').forEach(e=>e.classList.remove('active'));
        document.querySelector('#screen-'+id).classList.add('active');
        a.Screens[id].enter?.();a.Screens[id].render?.();
      };
      for(const key of ['team','adventure','map']){
        const tab=document.querySelector('#tabs [data-screen="'+key+'"]');
        if(tab)tab.onclick=()=>show(key);
      }
      document.querySelector('#chapter-btn').onclick=()=>{
        show('map');a.Screens.map.open(S.adv.chapter);
      };
      show('underground');G.save();
      document.addEventListener('click',ev=>{
        const t=ev.target.closest('button');if(!t)return;
        if(t.matches('[data-ug-go]')){
          rec.send.push(+t.dataset.ugGo);rec.at.push(performance.now());
          if(kind==='stop'&&rec.send.length===2){
            ev.stopImmediatePropagation();
            window.dispatchEvent(new Event('pcp-interrupt200'));
          }
          if(kind==='owner'&&rec.send.length===1)queueMicrotask(()=>{S.trainer.id++;G.save()});
        }
        if(t.matches('#chapter-btn')&&kind==='late'){
          window.__pcpWildLockBlockManual=()=>true;
          window.__pcpWildHandoff=()=>({yield:true,gap:0});
        }
        if(t.matches('#modal-root .modal-actions button'))rec.answers.push(t.textContent.trim());
        if(t.matches('.mp-restart'))rec.resets.push(+t.dataset.restart);
        if(t.matches('[data-screen]'))rec.clicked.push(t.dataset.screen);
      },true);
      if(kind==='unrelated'){
        document.addEventListener('click',ev=>{
          if(!ev.target.closest('[data-ug-go]'))return;
          ev.stopImmediatePropagation();
          a.UI.confirm('<b>Kyurem Blanc</b> · autre action','Envoyer quand même','primary');
        },true);
      }
      if(kind==='near'){
        window.near689=true;
      }
    },scenario);
    await inject(page,s=>s.replace("const rows=['dark','crystal','volcanic'].map","const rows=['dark','crystal','volcanic','ancient'].map")
      .replace('10+bay*3+i',scenario==='last'?'10+(3-bay)*3+i':'10+bay*3+i')
      .replace("await batch8('prepare');","window.get689=()=>({note:note8,busy:busy8,rows:ticket8?.rows.length,prepared:ticket8?.prepared});await batch8('prepare');"));
    const prepared=await page.evaluate(()=>batch633());
    assert.ok(prepared[0],JSON.stringify(prepared));
    await page.evaluate(()=>{
      if(window.near689){
        window.__pcpWildLockBlockManual=()=>true;
        window.__pcpWildHandoff=()=>({yield:true,gap:0});
      }
    });
    const button=page.locator('[data-batch8=send]').first();
    if(scenario!=='pace'){
      const note=await page.locator('[data-follow689]').innerText();
      assert.match(note,/临近闪光/);
      assert.equal(note.includes('焰白酋雷姆'),scenario!=='other');
    }
    if(scenario==='normal'&&process.env.UG689_SHOTS){
      await button.evaluate(b=>b.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForFunction(()=>{
        const b=document.querySelector('[data-batch8=send]'),r=b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      });
      const file=path.join(process.env.UG689_SHOTS,browser.browserType().name()+'-'+width+'.png');
      await page.screenshot({path:file});
    }
    await button.click();
    await page.waitForFunction(()=>!get689().busy,null,{timeout:30000});
    const got=await page.evaluate(()=>({
      ...record689,...get689(),modal:document.querySelector('#modal-root.open')?.textContent.trim().slice(0,36),
      count:saved633().under.sent,team:saved633().team,road:saved633().road,
      chapter:saved633().adv.chapter,node:saved633().adv.node,
      slots:saved633().under.slots.map(s=>s.mons.map(m=>m.uid)),
      status:document.querySelector('[data-pcp=lead503-note]')?.textContent
    }));
    assert.deepEqual(page.errors,[]);
    const ms=got.at.length>1?Math.round(got.at.at(-1)-got.at[0]):0;
    console.log(browser.browserType().name(),width,scenario,ms+'ms',JSON.stringify([got.count,got.answers,got.team[0],got.resets,got.note]));
    if(scenario==='pace'){
      assert.equal(got.count,4);
      assert.deepEqual(got.answers,[]);
      return;
    }
    if(scenario==='stop'||scenario==='owner'){
      assert.equal(got.count,scenario==='stop'?1:0);
      assert.equal(got.answers.length,scenario==='stop'?1:0);
      assert.deepEqual(got.resets,[]);assert.deepEqual(got.clicked,[]);
      return;
    }
    if(['other','multi','unrelated'].includes(scenario)){
      assert.equal(got.count,0);assert.ok(got.modal);assert.deepEqual(got.answers,[]);assert.deepEqual(got.resets,[]);
      return;
    }
    assert.equal(got.count,4);assert.equal(got.answers.length,1);
    assert.deepEqual(got.send,[0,1,2,3]);assert.equal(new Set(got.slots.flat()).size,12);
    assert.deepEqual(got.team,['m35','m1','m2','m3','m4','m5']);
    const reset=['normal','last','zh'].includes(scenario);
    assert.deepEqual(got.resets,reset?[83]:[]);
    assert.equal(got.node,reset?0:3);
    if(reset)assert.deepEqual(got.road,got.team);
    if(scenario==='zh')assert.deepEqual(got.answers,['仍然派出']);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of (process.env.ENGINES||'chromium,firefox').split(',')){
    const browser=await play[engine].launch({headless:true});
    try{
      for(const name of process.argv.length>2?process.argv.slice(2):['normal','zh','last','near','late','elsewhere','other','multi','unrelated','owner','stop'])
        await exercise(browser,name);
      if(process.argv.length===2)for(const [w,h] of [[820,1180],[1280,800]])await exercise(browser,'normal',w,h);
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
