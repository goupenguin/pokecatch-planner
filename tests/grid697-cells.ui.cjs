'use strict';
// Native client, synthetic data only. TRACE697=1 records the old build without
// expecting it to invalidate the two stale scores. See QA-GRID697.md.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const setup=require('./heat515.ui.cjs'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const trace=process.env.TRACE697==='1';
const engine=process.env.ENGINE407;
const script=process.env.SCRIPT697;
if(script)process.env.REF515='off';
process.env.BOX515||='1544';
async function prepare(page){
  await page.evaluate(()=>{
    const a=real440,E=a.Game,s=E.S;
    // Repeated species, both forms, different ranks, favourite stars and moves.
    for(const [i,m] of s.mons.entries()){
      m.level=i%3===0?72:100;m.rank=i%3;m.fav=i%7===0;m.taste=null;
    }
    // The standalone script is already running against the initial roster.
    // Wait for this exact replacement to reach the save reader before timing.
    s.stats.battles=(s.stats.battles||0)+1;window.expected697=s.stats.battles;
    E.save();a.Screens.team.render();
    window.cost697={grid:0,marks:0,badges:0,score:0,computed:0,max:0};
    const multi=Element.prototype.querySelectorAll,single=Element.prototype.querySelector;
    Element.prototype.querySelectorAll=function(sel){
      const result=multi.call(this,sel);
      if(this.id==='pc-grid'&&sel==='.pc-cell[data-uid]')cost697.grid+=result.length;
      if(this.id==='screen-team'&&sel.startsWith('#pc-grid .pc-cell[data-uid],#team-slots'))cost697.marks+=result.length;
      return result;
    };
    Element.prototype.querySelector=function(sel){
      if(sel===':scope > [data-pcp-taste679]')cost697.badges++;
      return single.call(this,sel);
    };
    const create=PCC.scoreIndex;
    PCC.scoreIndex=(...a)=>{
      const score=create(...a);
      return (...args)=>{
        const r=score(...args),count=args[0].length;
        cost697.score+=count;cost697.computed+=r.computed;cost697.max=Math.max(cost697.max,count);
        return r;
      };
    };
    window.take697=()=>{
      const v={...cost697};for(const k in cost697)cost697[k]=0;return v;
    };
    window.view697=()=>{
      const g=document.getElementById('pc-grid');
      return [...g.getElementsByClassName('pc-cell')].filter(el=>{
        const r=el.getBoundingClientRect();
        return r.bottom>0&&r.top<innerHeight&&r.width>0&&el.dataset.uid;
      });
    };
    window.read697=el=>[el.dataset.uid,el.dataset.pcpNativeScore||'',el.querySelector('.pcp-tb679')?.textContent||''];
  });
}
async function check(page){
  await page.waitForFunction(()=>window.__pcpFastSave?.(['stats'])?.stats?.battles===expected697,null,{timeout:20000});
  const w=page.viewportSize().width,browser=page.context().browser().browserType().name();
  const name='grid697-'+(trace?'old-':script?'script-':'')+browser+'-'+w;
  const bar=page.locator('[data-qtab679=tb]'),grid=page.locator('#pc-grid');
  const move=()=>grid.evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-350));
  const flush=async()=>{
    await page.waitForTimeout(190);
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
  };
  const settle=async(taste=false)=>{
    await flush();
    if(trace)return page.waitForFunction(()=>view697().filter(x=>x.dataset.pcpNativeScore).length>=4);
    await page.waitForFunction(t=>{
      const cells=view697();
      return cells.length>0&&cells.every(el=>el.dataset.pcpNativeScore&&!!el.querySelector('.pcp-tb679')===t);
    },taste).catch(async err=>{
      await page.screenshot({path:'dist/'+name+'-unexpected.png'});
      console.log('cells on timeout',await page.evaluate(()=>{
        const g=document.getElementById('pc-grid'),cells=view697();
        return JSON.stringify({query:document.getElementById('pc-search').value,top:g.getBoundingClientRect().top,
          height:g.clientHeight,count:g.getElementsByClassName('pc-cell').length,
          visible:cells.length,missing:cells.filter(el=>!el.dataset.pcpNativeScore||!el.querySelector('.pcp-tb679')).slice(0,3).map(read697),
          first:cells.slice(0,2).map(read697)});
      }));
      throw err;
    });
  };
  const work=async step=>{
    await flush();
    const c=await page.evaluate(()=>take697());console.log(name,step,JSON.stringify(c));
    if(!trace)assert.ok(c.max<=48,'more than 48 shown members in one score call');
    return c;
  };
  const snap=async(phase,taste)=>{
    await settle(taste);
    await page.screenshot({path:'dist/'+name+'-'+phase+'.png'});
    if(trace)return;
    const geo=await page.evaluate(t=>{
      const cells=view697(),reasons=new Set(),px=parseFloat;
      const rect=x=>x.getBoundingClientRect();
      const got=Array.from(document.querySelectorAll('#team-slots>.slot.filled'));
      for(const el of cells){
        const r=rect(el),css=getComputedStyle(el),score=getComputedStyle(el,'::before');
        const top=r.top+px(css.borderTopWidth)+px(score.top),bottom=top+px(score.height);
        const tag=el.querySelector('.pcp-tb679'),edge=tag?rect(tag).bottom:bottom;
        if(!score.content.includes(el.dataset.pcpNativeScore)||score.position!=='absolute'||score.pointerEvents!=='none'||!Number.isFinite(bottom))reasons.add('score not painted');
        for(const child of el.querySelectorAll('.lvl,.pc-xp,.sprbox')){
          if(rect(child).bottom>top+0.5)reasons.add('level, experience or sprite hidden');
        }
        if((css.contentVisibility==='auto'||css.contain.includes('paint'))&&px(css.overflowClipMargin)+r.bottom<edge)reasons.add('paint clipped');
        const block=el.closest('.vg-block');
        if(block&&getComputedStyle(block).contentVisibility==='auto'){
          const margin=px(getComputedStyle(block).overflowClipMargin),b=rect(block);
          if(!Number.isFinite(margin)||b.bottom+margin<edge)reasons.add('last row clipped');
          if(block.checkVisibility?.({contentVisibilityAuto:true})===false)reasons.add('visible block skipped');
        }
        if(tag&&(rect(tag).top<bottom-0.5||tag.scrollWidth>tag.clientWidth+1||getComputedStyle(tag).pointerEvents!=='none'))reasons.add('taste overlap');
        const next=cells.find(x=>rect(x).top>r.bottom+1);
        if(next&&rect(next).top<edge-0.5)reasons.add('next row collision');
        const badgeCount=el.querySelectorAll('.pcp-tb679').length;
        if(badgeCount!==Number(t))reasons.add('badge count');
        if(!el.querySelector('.lvl')||!el.querySelector('.pc-xp')||!el.querySelector('.sprbox img'))reasons.add('native contents missing');
      }
      for(const slot of got){
        const tag=slot.querySelector('.pcp-tb679');
        if(t!==!!tag)reasons.add('missing or extra team label');
        if(!tag)continue;
        const r=rect(slot),b=rect(tag);
        if(b.top<r.bottom-0.5||b.bottom>rect(document.getElementById('team-slots')).bottom+0.5)reasons.add('team badge outside row');
        if(got.some(x=>rect(x).top>=r.bottom-0.5&&rect(x).top<b.bottom-0.5))reasons.add('team row collision');
      }
      const grid=document.getElementById('pc-grid');
      const marked=Array.from(grid.querySelectorAll('.pcp-tb679'),tag=>tag.parentElement);
      if(!t&&marked.length)reasons.add('hidden taste tags left behind');
      if(t&&marked.some(el=>!el.dataset.pcpNativeScore))reasons.add('unscored buffer cell tagged');
      return {n:cells.length,team:got.length,marked:marked.length,reasons:[...reasons]};
    },taste);
    assert.ok(geo.n>0&&geo.team===6,JSON.stringify(geo));
    assert.deepEqual(geo.reasons,[],name+' '+phase+' '+JSON.stringify(geo));
  };
  await bar.waitFor();await flush();await move();await snap('score',false);await work('initial');
  await bar.tap();await snap('taste',true);await work('taste');
  const before=await page.evaluate(()=>{
    const rows=view697().filter(x=>x.dataset.pcpNativeScore&&x.querySelector('.pcp-tb679'));
    const a=rows[0],b=rows.find(el=>read697(el)[1]!==read697(a)[1]&&read697(el)[2]!==read697(a)[2]);
    if(!b)return null;
    window.pair697=[a,b];window.swap697=()=>{[a.dataset.uid,b.dataset.uid]=[b.dataset.uid,a.dataset.uid]};
    const old=pair697.map(read697);swap697();return old;
  });
  assert.ok(before,'two different scores and tastes required');
  const swap=await work('swap'),after=await page.evaluate(()=>pair697.map(read697));
  console.log(name,'two rows',JSON.stringify({before,after}));
  if(!trace){
    assert.deepEqual(after,[before[1],before[0]],'labels follow the new occupants');
    assert.deepEqual([swap.grid,swap.marks,swap.badges,swap.score],[0,0,2,2]);
  }
  await page.evaluate(()=>{for(const n of pair697)n.appendChild(document.createElement('b'))});
  const extra=await work('unrelated');
  if(trace)return;
  assert.deepEqual(Object.values(extra),Object.values(extra).map(()=>0));
  await page.evaluate(()=>{pair697[0].dataset.uid='missing';pair697[1].removeAttribute('data-uid')});
  await flush();
  assert.deepEqual(await page.evaluate(()=>pair697.map(read697).map(row=>row.slice(1))),[['',''],['','']]);
  await page.evaluate(old=>pair697.forEach((el,i)=>{el.dataset.uid=old[i][0]}),before);
  await settle(true);
  assert.deepEqual(await page.evaluate(()=>pair697.map(read697)),before);
  // Check the native selection layer survives and does not become the score.
  const check=await page.evaluate(()=>{
    const el=pair697[0];el.classList.add('selected');
    const content=getComputedStyle(el,'::after').content;
    el.classList.remove('selected');return content;
  });
  assert.ok(check.includes('✓'),check);
  const change=async key=>{
    const target=await page.evaluate(key=>{
      const E=real440.Game,s=E.S,m=s.mons.find(m=>String(m.uid)===pair697[0].dataset.uid);
      if(key==='xp')m.xp=(m.xp||0)+1;
      if(key==='level')m.level=15;
      if(key==='taste')m.taste={h:'atk',up:{spa:1},sw:{},n:1};
      s.stats.battles=(s.stats.battles||0)+1;E.save();return s.stats.battles;
    },key);
    await page.waitForFunction(n=>window.__pcpFastSave?.(['stats'])?.stats?.battles===n,target,{timeout:20000});
    return work(key);
  };
  await work('restore');
  assert.equal((await change('xp')).score,0,'XP inside the same level');
  assert.ok((await change('level')).score>0,'level changed');
  assert.notEqual(await page.evaluate(()=>read697(pair697[0])[1]),before[0][1]);
  await change('taste');
  assert.notEqual(await page.evaluate(()=>read697(pair697[0])[2]),before[0][2]);
  await page.evaluate(()=>scrollTo(0,0));await flush();
  await page.screenshot({path:'dist/'+name+'-team.png'});
  // Native virtual rows, bottom return, real input and rotation. No synthetic
  // scrolling event or manual render of the cell contents in this phase.
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await settle(true);
  const bottom=await page.evaluate(()=>{
    const g=document.getElementById('pc-grid'),end=Array.from(g.getElementsByClassName('pc-cell')).at(-1);
    return {end:read697(end),bottom:end.getBoundingClientRect().bottom,h:innerHeight};
  });
  assert.ok(bottom.end.every(Boolean)&&bottom.bottom<=bottom.h+1,JSON.stringify(bottom));
  await snap('end',true);
  // Exercise the boundary of adjacent virtual blocks far from the sticky
  // controls, with a large backwards jump and no intermediate scroll events.
  await grid.evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top+el.clientHeight/2));
  await snap('middle',true);
  await move();await settle(true);
  const search=page.locator('#screen-team #pc-search');
  await search.fill('杰尼龟');await move();await settle(true);
  const result=await page.evaluate(()=>{
    const mons=real440.Game.S.mons,rows=view697();
    return rows.map(el=>mons.find(m=>String(m.uid)===el.dataset.uid)?.id);
  });
  // The client uses famHit for text searches. This fixture contains #7 and
  // #9 from that family, not just the typed species.
  assert.deepEqual([...new Set(result)].sort((a,b)=>a-b),[7,9]);
  await search.fill('');await move();await settle(true);
  await bar.tap();await move();await snap('reset',false);
  if(w===390){
    await page.setViewportSize({width:820,height:1180});await flush();await move();
    await snap('rotated',false);await bar.tap();await flush();
    await page.setViewportSize({width:390,height:844});await flush();await move();
    await snap('back',true);
  }
  await work('scroll-search');
}
(async()=>{
  fs.mkdirSync('dist',{recursive:true});
  for(const eng of engine?[engine]:['chromium','firefox']){
    const browser=await pw[eng].launch({headless:true});
    try{
      for(const w of [390,820,1280]){
        if(script)await setup(browser,w,async page=>{
          await page.evaluate(()=>{delete window.browser});
          await page.addScriptTag({path:script});
          await page.waitForFunction(()=>window.PCC?.scoreIndex&&window.__pcpFastSave?.(['stats'])?.stats);
          await prepare(page);
          await check(page);
        });
        else await setup(browser,w,check,prepare);
        console.log('PASS GRID697',eng,w,trace?'trace':script?'userscript':'extension');
      }
    }finally{await browser.close()}
  }
})().catch(err=>{console.error(err);process.exitCode=1});
