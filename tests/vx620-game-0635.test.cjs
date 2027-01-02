'use strict';
// Offline Chromium, synthetic state only. Exercise the loaded content scripts
// against 0.6.35 picker markup and synchronous #evt-go / bay replacement.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PCP_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'../chrome');
const manifest=require('../chrome/manifest.json');
const origin='https://pokecatch-online.app';
const themes=[
  ['flooded','Inondés','Flooded','水淹','Inundados'],
  ['volcanic','Volcaniques','Volcanic','火山','Volcánicos'],
  ['crystal','Cristaux','Crystal','水晶','Cristales'],
  ['dark','Obscurs','Shadowy','幽暗','Oscuros'],
  ['ancient','Anciens','Ancient','远古','Antiguos'],
  ['galleries','Galeries','Tunnels','坑道','Galerías'],
  ['lush','Luxuriants','Overgrown','繁茂','Frondosos'],
  ['industrial','Industriels','Industrial','工业','Industriales'],
  ['frozen','Gelés','Frozen','冰封','Helados'],
  ['ossuary','Ossuaire','Boneyard','骸骨','Osario'],
  ['hideout','Repaire','Hideout','巢穴','Guarida'],
  ['meteor','Météorite','Meteorite','陨石','Meteorito']
];
const html='<!doctype html><meta charset="utf-8"><style>.pc-cell,.slot{display:inline-block;width:48px;height:45px}#evt-pc{height:128px;overflow:auto}#evt-pick:not(.open){display:none}</style>'+
  '<main id="app"><section id="screen-underground" class="screen active"><div id="ug-root"><div data-ug-bays></div></div></section></main>'+
  '<div id="modal-root"></div><div id="evt-pick"><div class="evt-pick"><div id="evt-pick-head"><h2>Équipe 1 · Souterrain</h2><span class="ug-theme">Luxuriants</span></div>'+
  '<div id="evt-team"></div><input id="evt-search"><div id="evt-pc"></div><div id="evt-go"></div></div></div>';

// Only expose private entry points in the test page. Do not create a game save.
const game=fs.readFileSync(path.join(root,'game.js'),'utf8')
  .replace('function solve161(pk){',`
    window.test620={fightOf,ugThemeOk565,ugBayTheme,nativeOptimizing,pickerFloor514,locks161,friendSlots472,
      recommend(pk,mons){
        // Legacy shields still use both physical and special base stats.
        SNAP={mons,client640:false}; SP={}; worldStats=Object.fromEntries(mons.map(m=>[m.i,[100,100]]));
        return recOf(fightOf(pk)).team;
      }};
    function solve161(pk){`)
  .replace('function readFullSaveForTeam(){','Object.assign(window.test620,{doSetEventTeam,setTeamFindCell,setTeamDrag});function readFullSaveForTeam(){return window.source620;');
async function main(){
  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({serviceWorkers:'block',timezoneId:'Asia/Shanghai'});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin)return route.abort();
      if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:html});
      if(u.pathname==='/game.js')return route.fulfill({contentType:'application/javascript',body:game});
      const file=path.join(root,u.pathname);
      if(!/^\/(?:data\/)?[\w.-]+\.(js|json)$/.test(u.pathname)||!fs.existsSync(file))return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto(origin);
    await page.evaluate(version=>{
      const event=()=>{
        const listeners=new Set();
        return {addListener:f=>listeners.add(f),removeListener:f=>listeners.delete(f),emit:(...args)=>listeners.forEach(f=>f(...args))};
      };
      const store={pcpUgStart:100},onChanged=event();
      window.browser={runtime:{id:'offline620',getManifest:()=>({version}),getURL:f=>origin+'/'+f,
        sendMessage:async()=>({}),onConnect:event(),onMessage:event()},
        storage:{onChanged,local:{
          get:async keys=>Object.fromEntries([].concat(keys).filter(k=>k in store).map(k=>[k,store[k]])),
          set:async values=>{
            Object.assign(store,values);
            onChanged.emit(Object.fromEntries(Object.entries(values).map(([k,newValue])=>[k,{newValue}])),'local');
          },remove:async()=>{}
        }}};
      const q=sel=>document.querySelector(sel);
      window.pk=q('#evt-pick');
      const bays=q('[data-ug-bays]'),go=q('#evt-go'),starts=[1,1];
      const select=(bay,floor)=>'<label class="ug-from"><select data-ug-from="'+bay+'">'+
        [1,25,50,75,100,150].map(n=>'<option value="'+n+'"'+(n===floor?' selected':'')+'>'+n+'</option>').join('')+'</select></label>';
      function render(){
        bays.innerHTML=starts.map((f,i)=>'<div class="ug-bay idle" data-bay="'+i+'"><span class="ug-theme">Luxuriants</span>'+select(i,f)+'</div>').join('');
      }
      window.redraw620=floor=>{go.innerHTML=select(0,floor)+'<button class="mp-go">En route</button>'};
      window.changes620=[];
      bays.onchange=e=>{starts[+e.target.dataset.ugFrom]=+e.target.value;render()};
      go.onchange=e=>{changes620.push(+e.target.value);redraw620(+e.target.value)};
      render();redraw620(1);
      q('#evt-team').innerHTML='<div class="slot empty evt-gone" data-slot="0"><img class="pc-ug"></div>'+
        [1,2,3,4,5].map(i=>'<div class="slot empty" data-slot="'+i+'"></div>').join('');
      const available=['a','b','c','d','e','f'];
      q('#evt-pc').innerHTML=['ug','pen','trade','team'].map(out=>
        '<div class="pc-cell away ug-out" data-out="'+out+'" data-uid="'+out+'" '+(out==='ug'?'data-ug="2"':'')+'><span class="pc-ug"></span></div>').join('')+
        '<div class="pc-cell evt-lock" data-uid="lock"></div>'+available.map(uid=>'<div class="pc-cell" data-uid="'+uid+'"></div>').join('');
      window.source620={mons:['ug','pen','trade','team','lock',...available].map((uid,i)=>({uid,id:i+1})),eventTeams:{}};
      window.dragged620=[];
      let active;
      pk.addEventListener('pointerdown',e=>{active=e.target.dataset.uid;dragged620.push(active)});
      document.addEventListener('pointercancel',()=>{active=null});
      document.addEventListener('pointerup',e=>{
        if(!active)return;
        const slot=[...q('#evt-team').children].find(el=>{
          const r=el.getBoundingClientRect();
          return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom;
        });
        if(slot){slot.className='slot filled';slot.dataset.uid=active;slot.textContent=active}
        active=null;
      });
    },manifest.version);
    for(const file of manifest.content_scripts[0].js){
      await page.addScriptTag({url:origin+'/'+file});
      if(file==='game.js')break;
    }
    assert.deepEqual(errors,[]);
    await page.waitForFunction(()=>[...document.querySelectorAll('.ug-bay select')].every(s=>s.value==='100'));
    await page.evaluate(()=>pk.classList.add('open'));
    await page.waitForFunction(()=>document.querySelector('#evt-go select').value==='100');
    const busy=await page.evaluate(()=>{
      const read=()=>test620.nativeOptimizing(pk);
      const opt=document.createElement('button'),fuse=document.createElement('div'),slot=pk.querySelector('#evt-team .slot');
      opt.id='evt-opt';fuse.id='evt-fuse';pk.append(opt,fuse);
      const checks=[read()];
      opt.disabled=true;checks.push(read());opt.disabled=false;
      fuse.classList.add('scan');checks.push(read());fuse.classList.remove('scan');
      slot.classList.add('scan-slot');checks.push(read());slot.classList.remove('scan-slot');
      checks.push(read());opt.remove();fuse.remove();return checks;
    });
    assert.deepEqual(busy,[false,true,true,true,false]);
    const labels=await page.evaluate(rows=>{
      const bay=document.querySelector('.ug-bay .ug-theme'),heading=pk.querySelector('.ug-theme');
      const current=document.createElement('div');
      current.innerHTML='<div class="ug-head"><span class="ug-hn"><b></b></span><span class="ug-ht">水淹</span></div>';
      const name=current.querySelector('b'),read=test620.ugBayTheme;
      return rows.flatMap(([key,...words])=>words.map(word=>{
        heading.textContent=bay.textContent=name.textContent=word;
        const f=test620.fightOf(pk);
        const valid=el=>test620.ugThemeOk565(read(el),key);
        const ok=valid(bay.parentElement)&&valid(current);
        name.textContent='';
        return [ok,!valid(current),f?.b,f?.bay,f?.label];
      }));
    },themes);
    assert.deepEqual(labels,themes.flatMap(([key,,,zh])=>Array.from({length:4},()=>[true,true,key,0,'地下通道 · '+zh])));
    console.log('PASS VX620C Chromium 12/12 legacy and 0.6.42+ bays, unknown map, picker headings in FR, EN, ZH, ES');

    await page.selectOption('#evt-go select','25');
    await page.evaluate(()=>redraw620(25));
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.deepEqual(await page.evaluate(()=>[test620.pickerFloor514(0),test620.pickerFloor514(1),changes620,
      test620.fightOf(pk).key.endsWith('|25')]),[25,100,[100,25],true]);
    await page.evaluate(()=>browser.storage.local.set({pcpUgStart:50}));
    await page.waitForFunction(()=>document.querySelector('#evt-go select').value==='50');
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.ug-bay select')].map(s=>s.value)),['50','50']);
    await page.selectOption('.ug-bay[data-bay="1"] select','75');
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.equal(await page.evaluate(()=>test620.pickerFloor514(1)),75);
    await page.evaluate(()=>{
      pk.querySelector('#evt-go select').disabled=true;
      return browser.storage.local.set({pcpUgStart:150});
    });
    await page.waitForFunction(()=>test620.pickerFloor514(1)===150);
    assert.equal(await page.evaluate(()=>test620.pickerFloor514(0)),50);
    await page.evaluate(()=>browser.storage.local.set({pcpUgStart:0}));
    await page.evaluate(()=>{pk.querySelector('#evt-go select').disabled=false});
    await page.selectOption('#evt-go select','75');
    assert.deepEqual(await page.evaluate(()=>[test620.pickerFloor514(0),changes620]),[75,[100,25,50,75]]);
    await page.evaluate(()=>document.querySelector('#evt-go').hidden=true);
    assert.equal(await page.evaluate(()=>test620.pickerFloor514(0)),150);
    console.log('PASS VX620C pcpUgStart, two rebuilt bays, picker override across redraw, preference update and auto mode');

    const result=await page.evaluate(async()=>{
      const {doSetEventTeam,locks161,friendSlots472,setTeamDrag}=test620;
      pk.querySelector('#evt-pick-head').innerHTML='<span class="wb-leg"></span>';
      const blocked=[...locks161(pk)],rejected=[];
      const fill=uids=>doSetEventTeam('wb',6,uids,uids.map(u=>source620.mons.find(m=>m.uid===u).id),[],()=>{},{picker:pk,check(){}});
      for(const id of blocked){
        try{await fill(['a','b','c','d','e',id])}catch(e){if(/占用/.test(e.message))rejected.push(id);else throw e}
      }
      const gone=pk.querySelector('.evt-gone');
      const invalidDrag=await setTeamDrag(gone,pk.querySelector('#evt-pc'),()=>{},0);
      const stale=pk.querySelector('[data-uid="a"]');
      const race=await setTeamDrag(stale,gone,()=>{stale.dataset.out='trade'},0);
      delete stale.dataset.out;
      const before=dragged620.slice();
      // Every busy member would outrank every available member without the DOM locks.
      const chosen=test620.recommend(pk,source620.mons.map(({uid,id})=>({u:uid,i:id,l:100-id,w:'box'})));
      const ok=(await fill(chosen)).ok;
      return {blocked,rejected,before,invalidDrag,race,ok,dragged:dragged620,ids:friendSlots472(pk)};
    });
    const blocked=['ug','pen','trade','team','lock'],available=['a','b','c','d','e','f'];
    assert.deepEqual(result,{blocked,rejected:blocked,before:[],invalidDrag:false,race:false,ok:true,dragged:available,ids:available});
    console.log('PASS VX620C Chromium skips 4 busyCell reasons and evt-lock, fills evt-gone without dragging it, verifies 6/6 available UIDs');
    const scanned=await page.evaluate(async()=>{
      const grid=pk.querySelector('#evt-pc'),search=pk.querySelector('#evt-search');
      grid.innerHTML='<div style="height:1400px"></div>';
      let scrolls=0;
      grid.onscroll=()=>{
        if(!grid.scrollTop)return;
        scrolls++;
        grid.insertAdjacentHTML('afterbegin','<div class="pc-cell away ug-out" data-out="pen" data-uid="later"></div>');
      };
      let rejected=false;
      try{await test620.setTeamFindCell('later',7,'later',search,()=>{})}catch(e){rejected=/占用/.test(e.message)}
      return {rejected,scrolls,dragged:dragged620};
    });
    assert.deepEqual(scanned,{rejected:true,scrolls:1,dragged:available});
    assert.deepEqual(errors,[]);
    console.log('PASS VX620C virtual grid stops on first busy match, 0 busy drags, 0 page errors');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
