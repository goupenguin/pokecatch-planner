'use strict';
const assert=require('node:assert/strict');
const page407=require('./page407.cjs');

// In the official drawer a tab preview can differ from the committed pick.
// The extension may only open the matching team editor and never "Fight".
async function scenario(pick,preview,expected){
  await page407(async(page,errors)=>{
    await page.evaluate(id=>{
      window.entries736=[];
      const screen=document.createElement('section');
      screen.id='screen-raid';screen.className='screen active';
      screen.innerHTML='<div id="raid-root"><button data-raid-drawer="mega">Mega</button></div>';
      document.body.prepend(screen);
      screen.addEventListener('click',e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.dataset.raidDrawer){
          entries736.push('open');
          screen.querySelector('#raid-root').insertAdjacentHTML('beforeend',
            '<div class="rh-pn" data-pn="mega"><button data-mr-go>Fight</button><button data-mr-team="'+id+'">Team</button></div>');
        }else entries736.push(b.dataset.mrTeam||'fight');
      });
    },preview);
    await page.locator('[data-raid-drawer="mega"]').click();
    await page.waitForFunction(()=>entries736.length>0);
    if(expected)await page.waitForFunction(()=>entries736.length>1,null,{timeout:3500});
    await page.waitForTimeout(expected?250:950);
    assert.deepEqual(await page.evaluate(()=>entries736),expected?['open',String(expected)]:['open']);
    assert.deepEqual(errors,[]);
  },{prepare407:async page=>{
    await page.clock.install({time:new Date('2026-12-29T06:00:00Z')});
    await page.evaluate(id=>{
      const day='2026-12-29';
      mock.pension={pts:2500,supIn:1,mons:[],eggs:[]};
      mock.under.day=day;
      mock.megaRaid=id?{pick:{w:day,id}}:{};
      localStorage.setItem('pokecatch.dayfile',JSON.stringify({v:1,day,mega:{week:day,boss:73821}}));
      store161();
    },pick);
  }});
}
(async()=>{
  for(const [pick,preview,want] of [[0,73821,0],[73831,73821,0],[73831,73831,73831]]){
    await scenario(pick,preview,want);
    console.log('PASS MegaRaid entry',pick,preview,want);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
