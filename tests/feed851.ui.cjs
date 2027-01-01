'use strict';
// Isolated public client. The Kalos fixture grants 810 XP per S and
// 12,150 per M. Verify actual native uses as well as the two launch buttons.
const assert=require('node:assert/strict'),run=require('./candy514.ui.cjs');
const cases={
  yellowShort:{mode:'yellow',line:79,gap:811},
  orangeEmpty:{mode:'orange',line:96,rank:1,level:72,small:0,rare:0,gap:1},
  redShort:{mode:'red',line:77,rank:5,medium:1,gap:12961},
  yellowExact:{mode:'yellow',line:79,gap:810,exact:true},
  redExact:{mode:'red',line:89,medium:1,gap:12960,exact:true},
  orangeRace:{mode:'orange',line:84,small:2,gap:811,race:true},
  yellowRace:{mode:'yellow',line:79,small:2,gap:811,race:true},
  redRace:{mode:'red',line:89,small:2,gap:811,race:true},
  xpGain:{mode:'yellow',line:79,gap:811,gain:true},
  xpRollback:{mode:'orange',line:84,gap:810,rollback:true},
  frozenStock:{mode:'red',line:89,gap:811,frozen:true},
  changedAfterUse:{mode:'yellow',line:79,small:4,gap:2300,loss:true}
};
function prepare({rank=3,line,level=line-1,gap,small=1,medium=0,rare=40,exact,race,loss,gain,rollback}){
  const {Game:G,Screens}=real440,m=G.getMon(2),s=G.S;
  m.rank=rank;m.level=level;m.xp=G.xpForNext(level,m)-gap;
  s.candyRare=!exact&&!race&&!gain&&!rollback;
  s.items={'rare-candy':rare,'exp-candy-s':small,'exp-candy-m':medium};
  G.save();Screens.team.render();
  const use=G.useItem;
  window.feed851={uses:0,changes:0};
  G.useItem=function(...args){
    feed851.uses++;
    const ok=use.apply(this,args);
    if(ok&&loss&&feed851.uses===1){
      s.items['exp-candy-s']=1;G.save();feed851.changes++;
    }
    return ok;
  };
}
async function probe(page,button,name){
  const spec=cases[name],{mode,line,rank=3,small=1,medium=0,rare=40}=spec;
  const toggle=page.locator('.dc-head [data-pcp=candy-green]'),action=page.locator('[data-pcp=feed503]');
  const row=page.locator('[data-pcp=feed514]'),ws=page.locator('[data-pcp=workshop679]'),second=ws.locator('[data-ws679=feed]');
  const shot=async stage=>{
    if(!process.env.PCP_SHOTS||name!=='orangeRace')return;
    await row.scrollIntoViewIfNeeded();
    await page.screenshot({path:process.env.PCP_SHOTS+'/feed851-'+process.env.ENGINE407+'-'+page.viewportSize().width+'-'+stage+'.png'});
  };
  const read=()=>page.evaluate(()=>{
    const G=real440.Game,m=G.getMon(2),s=G.S.items;
    return {...feed851,level:m.level,xp:m.xp,rank:m.rank,rare:s['rare-candy'],small:s['exp-candy-s'],medium:s['exp-candy-m']};
  });
  for(let n=['yellow','orange','red'].indexOf(mode);n>0;n--)await toggle.tap();
  await page.waitForFunction(mode=>document.querySelector('.dc-head [data-pcp=candy-green]').dataset.mode===mode,mode);
  await ws.locator('summary').tap();
  await second.waitFor();
  const before=await read();
  const cost=await page.evaluate(()=>{const g=real440.Game,m=g.getMon(2);return g.xpForNext(m.level,m)});
  assert.equal(cost-before.xp,spec.gap,'native experience gap');
  assert.deepEqual(before,{uses:0,changes:0,level:spec.level??line-1,xp:before.xp,rank,rare,small,medium});
  if(spec.frozen||spec.gain){
    assert(await action.isDisabled()&&await second.isDisabled());
    await page.evaluate(frozen=>{
      // An adventure can update the saved XP without repainting the native bar.
      const G=real440.Game;
      if(frozen){
        window.raf851=window.requestAnimationFrame;
        window.requestAnimationFrame=()=>7777777;
        G.S.items['exp-candy-s']=2;
        document.querySelector('.dc-candy:has(> img[src*="exp-candy-s"]) i').textContent='2';
      }else{
        const m=G.getMon(2);
        m.xp++;
        // A box sort can also move the member while its old card stays open.
        G.S.mons.push(G.S.mons.splice(G.S.mons.indexOf(m),1)[0]);
      }
      G.save();
    },spec.frozen);
    try{
      await page.waitForFunction(()=>!document.querySelector('[data-pcp=feed503]').disabled&&!document.querySelector('[data-ws679=feed]').disabled,null,{polling:100,timeout:7000});
    }finally{
      if(spec.frozen)await page.evaluate(()=>{window.requestAnimationFrame=window.raf851});
    }
    assert.equal((await read()).uses,0);
    if(spec.gain){
      await action.tap();
      await page.waitForFunction(()=>feed851.uses===1&&document.querySelector('[data-pcp=feed503]').textContent!=='取消喂糖');
      assert.deepEqual(await read(),{...before,level:line,xp:0,small:0,uses:1});
    }
  }else if(!spec.exact&&!spec.race&&!spec.loss&&!spec.rollback){
    assert(await action.isDisabled()&&await second.isDisabled(),await row.innerText());
    assert.match(await row.innerText(),/经验糖不足/);
    assert.match(await ws.innerText(),/经验糖不足/);
    assert.deepEqual(await read(),before);
  }else{
    assert(await action.isEnabled()&&await second.isEnabled(),await row.innerText());
    if(spec.race||spec.rollback)await page.evaluate(rollback=>{
      // The saved preferences are asynchronous. Change stock after pressing,
      // before the first allowed native use, including the visible receipt.
      const store=browser.storage.local,get=store.get;
      window.stock851=n=>{
        const G=real440.Game;
        G.S.items['exp-candy-s']=n;G.save();
        document.querySelector('.dc-candy:has(> img[src*="exp-candy-s"]) i').textContent=String(n);
        feed851.changes++;
      };
      store.get=async keys=>{
        const values=await get(keys);
        if(Array.isArray(keys)&&keys.some(k=>k.startsWith('pcpReserve429-'))){
          store.get=get;
          if(rollback){
            const G=real440.Game;
            G.getMon(2).xp--;G.save();feed851.changes++;
          }else stock851(1);
        }
        return values;
      };
    },spec.rollback);
    await (mode==='orange'?second:action).tap();
    await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]').textContent!=='取消喂糖'&&(feed851.uses||feed851.changes));
    if(spec.race){
      await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]').disabled&&document.querySelector('[data-ws679=feed]').disabled);
      await page.waitForFunction(()=>document.querySelector('[data-pcp=feed514]').innerText.includes('经验糖不足'));
      assert.deepEqual(await read(),{...before,small:1,changes:1});
      await shot('short');
      await page.evaluate(()=>stock851(2));
      await page.waitForFunction(()=>!document.querySelector('[data-pcp=feed503]').disabled&&!document.querySelector('[data-ws679=feed]').disabled);
      assert.doesNotMatch(await row.innerText(),/经验糖不足/);
      assert.doesNotMatch(await ws.innerText(),/经验糖不足/);
      assert.match(await row.innerText(),/只用经验糖/);
      assert.match(await ws.innerText(),/只用经验糖/);
      assert.deepEqual(await read(),{...before,changes:2},'refill must not resume feeding');
      await shot('refilled');
      await action.tap();
      await page.waitForFunction(()=>feed851.uses===2&&document.querySelector('[data-pcp=feed503]').textContent!=='取消喂糖');
    }
    const after=await read();
    if(spec.rollback){
      assert.deepEqual(after,{...before,xp:before.xp-1,changes:1},'stale bar must not authorize spending');
      await page.waitForFunction(()=>document.querySelector('[data-pcp=feed503]').disabled&&document.querySelector('[data-ws679=feed]').disabled);
      await page.evaluate(()=>{const G=real440.Game;G.getMon(2).xp++;G.save()});
      await page.waitForFunction(()=>!document.querySelector('[data-pcp=feed503]').disabled&&!document.querySelector('[data-ws679=feed]').disabled);
      assert.match(await row.innerText(),/只用经验糖/,'the warning must clear once saved XP catches up');
      assert.match(await ws.innerText(),/只用经验糖/);
      assert.deepEqual(await read(),{...before,changes:1},'XP recovery must not resume a cancelled feed');
    }else if(spec.loss){
      assert.deepEqual(after,{...before,xp:before.xp+810,small:1,uses:1,changes:1});
    }else{
      assert.deepEqual(after,{...before,level:line,xp:small*810+medium*12150-spec.gap,
        small:0,medium:0,uses:small+medium,changes:spec.race?2:0});
    }
  }
  console.log('PASS FEED851',process.env.ENGINE407,name);
}
(async()=>{
  const names=process.argv.slice(3);
  for(const name of names.length?names:Object.keys(cases)){
    assert(Object.hasOwn(cases,name),name);
    await run(name,{prepare,prepareArg:cases[name],probe});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
