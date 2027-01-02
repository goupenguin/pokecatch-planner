'use strict';
// Browser HUD with a synthetic save. Use deterministic interval observations
// and a fixed replay result. The actual battle worker is tested separately.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const page407=require('./page407.cjs'),engine=process.env.ENGINE407||'chromium';
const dir=process.env.PCP_SHOTS||'dist/boss845';fs.mkdirSync(dir,{recursive:true});
const prepare407=page=>page.evaluate(()=>{
  const script=document.createElement('script');script.type='application/json';
  script.src='/bundle/app.b24eef4629.js';document.head.append(script);window.BUILD='8d943327fc';
  window.now845=Date.now();Date.now=()=>now845;
  document.querySelector('#screen-adventure').classList.add('active');
  Object.assign(mock,{bossN:0,stats:{battles:41,wins:26},legTries:{150:0},road:[1,2,3,4,5,6],lastTick:now845,buffs:{}});
  Object.assign(mock.adv,{speed:4,zone:{id:150,foe:150,tries:1},battle:{kind:'boss',zone:150,enemies:[{id:150,uid:'b1',hp:35,maxHp:45}]}});
  mock.eventTeams['zone:150']=mock.road;
  const owner=JSON.stringify({since:mock.trainer.since,id:mock.trainer.id});
  localStorage.setItem('pcp-wild-lock-queue',JSON.stringify({v:1,updatedAt:now845,items:[],prefs:[{owner,off:true,skip:[]}]}));
  window.save845=(ms=0,threw=false)=>{
    now845+=ms;mock.lastTick=now845;
    if(threw){mock.bossN++;mock.legTries[150]++;mock.stats.wins++}
    if(ms&&mock.adv.battle?.zone){mock.adv.zone.tries++;mock.adv.battle.enemies[0].uid='b'+ ++mock.stats.battles}
    store161();window.raw845=localStorage.getItem('gachamon-save-v1');
  };
  save845();
  window.calls845=0;
  browser.runtime.sendMessage=async m=>{
    if(m.pcp==='bossEval'){calls845++;return {win:.5,steps845:m.mode?.clock845?15:undefined}}
    return {};
  };
});
async function run(width,height){
  await page407(async(page,errors)=>{
    const card=page.locator('[data-pcp=boss-live]'),head=card.locator('[data-pcp=boss-eta]'),mini=page.locator('[data-pcp=mini-boss]');
    const shot=s=>page.screenshot({path:path.join(dir,'boss845-'+engine+'-'+width+'-'+s+'.png')});
    const wait=async text=>{
      try{await page.waitForFunction(t=>document.querySelector('[data-pcp=boss-live]')?.textContent.includes(t),text,{timeout:6000})}
      catch(e){console.error(await card.allTextContents(),await page.evaluate(()=>[calls845,PCP.client640(),setup407.pcpSnap?.client640,setup407.pcpSnap?.bossN]),errors);throw e}
    };
    const fits=async l=>{
      const b=await l.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return [r.width>0&&r.height>0,r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1,
          el.scrollWidth<=el.clientWidth+1,el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];
      });assert.ok(b.every(Boolean),JSON.stringify(b));
    };
    await wait('按本队 4× 模拟');
    const f=await page.evaluate(()=>PCP.bossForecast736({...mock,client640:true}));
    assert.ok(f.first>=3);
    await fits(head);await shot('full');
    assert.match(await head.innerText(),new RegExp('约.+后抓到.*还需 '+f.first+' 球'));
    assert.equal(await page.evaluate(()=>calls845),1);
    await page.evaluate(()=>{for(let i=0;i<15;i++)dispatchEvent(new Event('pcp-hud-view'))});
    assert.equal(await page.evaluate(()=>calls845),1);
    await page.evaluate(()=>save845(7000,true));await wait('投球 1 次');
    await page.evaluate(()=>save845(8000,false));await wait('1负');
    await page.evaluate(()=>save845(12000,true));await wait('按最近 1 次投球间隔');
    const full=await head.innerText();assert.ok(full.includes((f.first-2)+' 球'));
    assert.ok(full.includes('约'+Math.ceil((f.first-2)/3)+'分钟'),full);
    await page.evaluate(()=>__pcpSetMini(true));await mini.waitFor({state:'visible'});
    await fits(mini);assert.match(await mini.innerText(),/约.*球/);await shot('mini');
    await page.evaluate(()=>{__pcpSetMini(false);mock.adv.speed=1;save845()});await wait('按本队 1× 模拟');
    assert.equal(await page.evaluate(()=>calls845),1,'a speed change only rescales the steps');
    await page.evaluate(()=>{mock.road=[2,3,4,5,6,7];mock.eventTeams['zone:150']=mock.road;save845(3000)});
    await page.waitForFunction(()=>calls845===2);
    if(width===390){
      const projected=await page.evaluate(()=>{
        // Find a real roll where the boosted and unboosted outcomes differ.
        for(let k=0;k<250;k++){
          const f=PCP.bossForecast736({...mock,bossN:k,client640:true},{tries:mock.legTries[150],mult:1.5});
          if(f?.first&&f.base>f.first){
            mock.bossN=k;mock.buffs.capture={key:'golden-razz-berry',until:now845+1000};
            save845();return f;
          }
        }
      });
      assert.ok(projected);
      await wait('果效预计会先结束');
      assert.match(await head.innerText(),new RegExp('还需 '+projected.base+' 球（无果）'));
      await page.evaluate(()=>{mock.buffs.capture.until=now845+86400000;save845()});
      await wait('果效持续');
      assert.ok((await head.innerText()).includes(projected.first===1?'下一球':'还需 '+projected.first+' 球'));
      await page.evaluate(()=>{
        mock.buffs={};mock.adv.zone.mcap=true;mock.elite[150]={mc:{tries:7,caught:false}};save845();
      });
      await wait('普通捕捉');await wait('投球 7 次');await fits(head);
      await page.evaluate(()=>{mock.elite[150].mc.caught=true;save845()});await wait('已捕获');
      assert.equal(await head.textContent(),'');
    }
    await page.evaluate(()=>{delete mock.adv.zone.mcap;mock.adv.zone.elite=2;mock.adv.battle.elite=2;save845()});await wait('精英 2');
    assert.equal(await head.textContent(),'');assert.doesNotMatch(await mini.textContent(),/球|分钟/);
    await page.evaluate(()=>{
      mock.adv.zone={id:150,foe:150,elite:5,chroma:2};mock.adv.battle={zone:150,elite:5,chroma:2,enemies:[{id:150,uid:'new',shiny:true}]};
      mock.elite[150]={cx:{tries:3,caught:true}};save845();
    });
    await wait('已捕获');assert.equal(await head.textContent(),'');assert.doesNotMatch(await mini.textContent(),/球|分钟/);
    await page.evaluate(()=>{
      delete mock.adv.zone;mock.adv.event={date:PCP.ugDate(),reg:'kanto',raid:true};
      mock.adv.battle={raid:true,enemies:[{id:25}]};
      mock.raids={pity:{kanto:{date:PCP.ugDate(),n:147}}};
      // Spend the same serial, without conflating a daily raid with a
      // guaranteed capture on a different encounter.
      mock.bossN=0;
      mock.bossN=PCP.bossForecast736({...mock,client640:true},{mode:'fixed'}).first-1;
      save845();
    });
    await wait('最多再投 3 球保底');
    await wait('固定 1% 目标还差 1 球');
    assert.match(await mini.textContent(),/停垫.*1 球/);
    await fits(head);
    await page.evaluate(()=>browser.storage.local.set({pcpRem:{on:{pad:false}}}));
    await page.waitForFunction(()=>!document.querySelector('[data-pcp=boss-eta]').textContent.includes('停垫'));
    await page.evaluate(()=>browser.storage.local.set({pcpRem:{on:{pad:true}}}));
    await wait('固定 1% 目标还差 1 球');
    await page.evaluate(()=>{mock.adv.paused=true;save845()});
    await page.waitForFunction(()=>!document.querySelector('[data-pcp=boss-eta]').textContent.includes('停垫'));
    await page.evaluate(()=>{mock.adv.paused=false;mock.bossN++;save845()});
    await wait('距保底 3 球');
    await page.evaluate(()=>{mock.raids.pity.kanto.n++;save845(5000)});await wait('最多再投 2 球保底');
    await page.evaluate(()=>{mock.raids.pity.kanto.n++;save845(6000)});await wait('下一球保底');
    assert.match(await head.innerText(),/约6秒后到保底.*1 球/);
    assert.doesNotMatch(await head.innerText(),/抓到/);
    await page.evaluate(()=>{delete mock.adv.event;delete mock.adv.battle;delete mock.adv.zone;save845()});
    await card.waitFor({state:'detached'});assert.equal(await mini.count(),0);
    assert.equal(await page.evaluate(()=>raw845===localStorage.getItem('gachamon-save-v1')),true);
    assert.deepEqual(errors,[]);console.log('PASS BOSS845',engine,width,full,'same team replay, loss, speed, team, elite, exit');
  },{width,height,economy:false,prepare407});
}
(async()=>{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(w,h)})().catch(e=>{console.error(e);process.exitCode=1});
