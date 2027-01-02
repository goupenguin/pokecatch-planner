'use strict';
// Offline public client. Click with actual viewport coordinates before any scroll.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {setupPension710}=require('./pen710-feed.ui.cjs');
const root=path.resolve(process.env.PCP_EXT712||'chrome'),script=process.env.PCP_USER728;
const out=process.env.PCP_SHOTS;
async function exercise(browser,engine,w,h){
  const p=await open(browser,w,h);
  const hint='[data-pcp-pen-pair730]',toggle='[data-pcp-pen-toggle]',button='[data-pcp-pen-ditto678]';
  const wait=async text=>p.waitForFunction(([sel,label])=>document.querySelector(sel)?.textContent.includes(label),[hint,text]);
  const click=async sel=>{
    const pos=await p.evaluate(sel=>{
      const el=document.querySelector(sel),r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return {x,y,ok:!el.disabled&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&el.contains(document.elementFromPoint(x,y))};
    },sel);
    assert(pos.ok,sel+' '+JSON.stringify(pos));
    await p.touchscreen.tap(pos.x,pos.y);
  };
  const shot=async label=>{
    const result=await p.evaluate(async hint=>{
      const el=document.querySelector(hint),box=el.parentElement;
      const rect=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]};
      const first=rect(box),scroll=window.scrollY;
      for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r));
      const targets=[el,...box.querySelectorAll('button,[data-pcp-pen-status678]')];
      const bad=targets.filter(t=>{
        const [x,y,w,h]=rect(t),center=document.elementFromPoint(x+w/2,y+h/2);
        return x<0||x+w>innerWidth+.5||y<0||y+h>innerHeight||t.scrollWidth>t.clientWidth+1||!t.contains(center);
      }).map(t=>[t.textContent,rect(t)]);
      return {first,last:rect(box),scroll,after:window.scrollY,bad,label:el.textContent};
    },hint);
    assert.deepEqual(result.bad,[],JSON.stringify(result));
    assert.deepEqual(result.first,result.last);
    assert.equal(result.scroll,result.after,'the shortcut must not scroll the game off the toolbar');
    if(out)await p.screenshot({path:path.join(out,[engine,w,label].join('-')+'.png')});
    return result.label;
  };
  try{
    await p.evaluate(setupPension710);
    const {modern,v41}=await p.evaluate(()=>({modern:!!client633.Game.penSupports,v41:!!client633.Game.penLay}));
    await p.evaluate(()=>{
      const a=client633,G=a.Game,S=G.S;
      S.pension.mons=[];S.pension.egg=0;
      S.mons.push({uid:'d-first',id:132,level:80,rank:1,xp:0,reg:'kanto',shiny:true});
      S.mons.push({uid:'d-lower',id:132,level:95,rank:5,xp:0,reg:'kanto',shiny:false});
      window.setResidents730=(list,bx=0,full=false)=>{
        S.pension.mons=list.map(([id,shiny=false,noEgg=false],i)=>({mon:{id,level:70,reg:'kanto',uid:'res'+i,rank:2,xp:0,shiny,noEgg},candy:0}));
        if(G.penSupports){
          const pair=S.pension.mons.find(x=>x.mon.id===132);
          if(pair)Object.assign(pair,{sup:1,...G.penLay&&!pair.mon.shiny?{lay:1}:{}});
        }
        S.pension.bx=bx;
        S.pension.eggs=full?Array.from({length:4},(_,i)=>({id:25,uid:'e'+i,k:i,laidAt:G.time(),hatchAt:G.time()+14000000})):[];
        G.save();a.Screens.pension.render();
      };
      G.save();a.Screens.pension.render();
      window.events730={cell:0,fruit:0};
      document.addEventListener('click',e=>{
        if(e.target.closest('#pen-grid .pc-cell'))events730.cell++;
        if(e.target.closest('#pen-berries [data-berry]'))events730.fruit++;
      },true);
    });
    if(script)await p.addScriptTag({path:path.resolve(script)});
    else for(const file of require(path.join(root,'manifest.json')).content_scripts[0].js)await p.addScriptTag({path:path.join(root,file)});
    await wait('缺百变怪');
    await p.waitForSelector('[data-pcp-pen-shiny679]');
    await shot('empty');
    await click(button);
    await p.waitForFunction(()=>saved633().pension.mons[0]?.mon.uid==='d-first');
    await wait(modern?'异色蛋概率 ×':'异色百变怪配对');
    await p.waitForFunction(()=>!document.querySelector('[data-pcp-pen-stop678]'));
    // App.refresh is stubbed in open(). Refresh the native slots from their
    // own receipt as well, then inspect both the client and extension.
    await p.evaluate(()=>client633.Screens.pension.render());
    await p.waitForSelector(modern?'#pen-sup [data-uid="d-first"]':'#pen-res .pen-res[data-uid="d-first"]');
    assert.match(await p.locator('[data-pcp-pen-status678]').innerText(),/已放入百变怪 1 只/);
    assert.match(await shot('single'),modern?/异色百变怪.*异色蛋概率 ×1\.\d+.*还缺产蛋亲本/:/颜色不加成.*还缺产蛋亲本/);
    await click(toggle);
    await p.waitForFunction(()=>document.querySelector('[data-pcp-pen-toggle]')?.getAttribute('aria-expanded')==='true');
    assert.doesNotMatch(await p.locator('body').innerText(),/可继续下蛋/);
    await click(toggle);
    await p.evaluate(()=>setResidents730([[132],[132,true],[25],[150]],2,true));
    await wait('普通皮卡丘');
    assert.equal(await p.locator(modern?'#pen-res .pen-guest[data-uid]':'#pen-res .pen-res[data-uid]').count(),modern?3:4);
    assert.match(await shot('mixed'),modern?/普通百变怪.*可以产蛋.*产蛋(?:位|亲本) 异色百变怪、普通皮卡丘.*超梦不能产蛋.*槽已满.*靛莓果.*2 颗新蛋/:/第一只普通百变怪配对.*产蛋位 异色百变怪、普通皮卡丘.*超梦不能产蛋.*槽已满.*靛莓果.*2 颗新蛋/);
    await p.evaluate(()=>setResidents730([[132,true],[47901,true],[25],[132,true,true]]));
    await wait('任务未完成');
    const locked=await p.locator(hint).innerText();
    assert.match(locked,/产蛋(?:位|亲本) 普通皮卡丘.*百变怪不能产蛋/);
    assert.doesNotMatch(locked,/靛莓果|槽已满/);
    await p.evaluate(()=>{
      client633.Game.S.adv.gifts={'rotom-tv':true,'rotom-heat':true};
      setResidents730([[132,true],[47901,true],[25],[132,true,true]]);
    });
    await wait(v41?'产蛋亲本 异色':'产蛋位 异色');
    assert.doesNotMatch(await p.locator(hint).innerText(),/任务未完成/);
    await p.evaluate(()=>{window.Cloud.eggServer=true;setResidents730([[132],[132,true]])});
    await wait('闪光待孵化结算');
    assert.doesNotMatch(await p.locator(hint).innerText(),/预计|1\//);
    assert.deepEqual(await p.evaluate(()=>events730),{cell:1,fruit:0});
    assert.deepEqual(p.errors,[]);
    console.log('PASS PEN730',engine,w,h,script?'userscript':'extension');
  }finally{await p.close()}
}
(async()=>{
  if(out)fs.mkdirSync(out,{recursive:true});
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[engine].launch({headless:true});
    try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await exercise(b,engine,w,h)}
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
