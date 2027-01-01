'use strict';
// Exercise actual item deductions in the pinned public client with a synthetic party.
const assert=require('node:assert/strict'),run=require('./candy514.ui.cjs');
const levels=[99,96,91,84,78,72];
function prepare({rank,line,kind}){
  const a=real440,E=a.Game,s=E.S,m=E.getMon(2);
  m.rank=rank;m.level=line+(kind==='above'?2:kind==='at'?0:-1);
  m.xp=m.level>=line?0:E.xpForNext(m.level,m)-(kind==='short'?50000:1);
  s.candyRare=true;s.items={'rare-candy':40,'exp-candy-s':kind==='short'?1:5};
  E.save();a.Screens.team.render();
  const use=E.useItem;
  window.doses759=[];
  E.useItem=(...args)=>{
    const level=m.level,rare=s.items['rare-candy'],small=s.items['exp-candy-s'];
    const ok=use(...args);
    if(ok)doses759.push([level,rare-s.items['rare-candy'],small-s.items['exp-candy-s']]);
    return ok;
  };
}
async function probe(page,button,kind){
  const rank=/^[0-5]$/.test(kind)?Number(kind):3,line=levels[rank];
  const toggle=page.locator('.dc-head [data-pcp=candy-green]'),action=page.locator('[data-pcp=feed503]'),row=page.locator('[data-pcp=feed514]');
  const save=()=>page.evaluate(()=>localStorage.getItem('gachamon-save-v1'));
  const before=await save(),pos=await toggle.boundingBox();
  assert.equal(await toggle.getAttribute('data-next'),'换橙线');
  await toggle.tap();
  assert.equal(await toggle.textContent(),'橙线 '+line+' 级');
  assert.equal(await toggle.getAttribute('data-next'),'换红线');
  assert.equal(await save(),before);
  const key=await page.evaluate(()=>'pcpCardLine615-'+PCP.ugOwner(PCP.slim(real440.Game.S,{})));
  assert.equal(await page.evaluate(async k=>(await browser.storage.local.get(k))[k],key),'orange');
  const rect=await toggle.boundingBox();
  assert(Math.abs(rect.y-pos.y)<=1&&rect.height>=32&&rect.x>=0&&rect.x+rect.width<=page.viewportSize().width,JSON.stringify({pos,rect}));
  assert(await toggle.evaluate(b=>{const r=b.getBoundingClientRect();return b.scrollWidth<=b.clientWidth+1&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b}));
  if(kind==='reserve')await page.evaluate(k=>browser.storage.local.set({[k.replace('pcpCardLine615-','pcpReserve429-')]:37}),key);
  if(kind==='off')await row.locator('input').uncheck();
  const rare=kind==='short'||kind==='off'?0:kind==='reserve'?3:100-line-(kind==='above'?2:0);
  const info=kind==='short'?'经验糖不足':kind==='off'?'只用经验糖':'神奇糖至多 '+rare+' 颗';
  await page.waitForFunction(t=>document.querySelector('[data-pcp=feed514]').textContent.includes(t),info);
  assert(await row.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert.deepEqual(await page.evaluate(()=>doses759),[]);
  if(kind==='short'){
    assert.equal(await action.isDisabled(),true,'insufficient XP must hard-disable one-click feeding');
    assert.match(await row.innerText(),/经验糖不足 · 暂不喂糖/);
    assert.deepEqual(await page.evaluate(()=>({doses:doses759,level:real440.Game.getMon(2).level,rare:real440.Game.S.items['rare-candy'],small:real440.Game.S.items['exp-candy-s']})),{doses:[],level:line-1,rare:40,small:1});
    console.log('PASS FEED759 short blocked with zero deductions');
    return;
  }
  if(kind==='5'&&process.env.PCP_SHOTS){
    await page.screenshot({path:process.env.PCP_SHOTS+'/feed759-card-'+process.env.ENGINE407+'-'+page.viewportSize().width+'.png'});
  }
  console.log('DEBUG before tap',kind,await action.isDisabled(),await row.innerText());
  await action.tap();
  await page.waitForTimeout(300);
  console.log('DEBUG after tap',kind,await action.isDisabled(),await action.textContent(),await row.innerText(),await page.evaluate(()=>doses759));
  await page.waitForFunction(()=>doses759.length>0&&document.querySelector('[data-pcp=feed503]')?.textContent!=='取消喂糖',null,{timeout:12000});
  const result=await page.evaluate(()=>({level:real440.Game.getMon(2).level,rare:real440.Game.S.items['rare-candy'],doses:doses759,plans:window.plans}));
  const start=kind==='above'?line+2:line;
  const exp=kind==='above'||kind==='at'?[]:[[line-1,0,1]];
  assert.deepEqual(result.doses,exp.concat(Array.from({length:rare},(_,i)=>[start+i,1,0])));
  assert.equal(result.rare,40-rare);
  assert.equal(result.level,kind==='short'?line-1:start+rare);
  assert.equal(result.plans,1);
  console.log('PASS FEED759',kind,'target',line,'final',result.level,'rare',rare);
}
(async()=>{
  const cases=process.argv.slice(3);
  for(const kind of cases.length?cases:['0','1','2','3','4','5','at','above','off','reserve','short']){
    const rank=/^[0-5]$/.test(kind)?Number(kind):3;
    await run(kind,{prepare,prepareArg:{kind,rank,line:levels[rank]},probe});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
