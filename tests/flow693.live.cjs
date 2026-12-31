'use strict';
// Run through boss677.chrome.cjs with: keep runtime live first flow693 [script] [tablet|desktop] [fx].
// Stock Firefox with a temporary XPI: boss677.firefox.cjs keep first flow693 [tablet|desktop] [fx].
// One temporary, proxy-blocked profile, one load and a single native save.
const assert=require('node:assert/strict');

function settings(fx){
  if(location.origin!=='https://pokecatch-online.app')return;
  localStorage.setItem('pokecatch-perf',JSON.stringify({reward:fx}));
  window.flow693={autoTrade:0,offers:0,wishes:0,dispatch:0,start:0,manualStart:0,confirm:0,candy:0,switches:0};
  document.addEventListener('click',e=>{
    const hit=sel=>e.target.closest(sel);
    if(!e.isTrusted&&hit('.ot-tile,[data-oid],.ot-box.add,.ot-wish-t,.ot-sp'))flow693.autoTrade++;
    if(hit('.ot-tile,[data-oid],.ot-box.add'))flow693.offers++;
    if(hit('.ot-wish-t'))flow693.wishes++;
    if(hit('[data-ug-go]'))flow693.dispatch++;
    if(hit('.mp-go[data-zone]')){flow693.start++;if(e.isTrusted)flow693.manualStart++}
    if(hit('.rk-modal .modal-actions button.gold'))flow693.confirm++;
    if(hit('button.dc-candy'))flow693.candy++;
    if(hit('[data-pcp-resume]'))flow693.switches++;
  },true);
}
function prepare(s,a){
  const G=a.Game;
  G.sandbox(s,()=>{
    s.trainer.name='Flow';
    // Keep the zone's original boss counter, enter it only after the team work.
    s.adv.zone=null;s.adv.paused=true;
    const roster=s.team.slice();
    const add=(uid,id,level,rank)=>{
      const m=G.makeMon(id,level);Object.assign(m,{uid,rank});s.mons.push(m);return m;
    };
    const student=add('learn693',130,99,3);
    s.team[1]=student.uid;s.road=s.team.slice();
    s.candyRare=true;s.candyBig=true;
    Object.assign(s.items,{'rare-candy':31,'exp-candy-xl':30,'exp-candy-big':30,'exp-candy-m':3});
    a.Underground.today();
    const gem=a.Underground.rankOf(student).key;
    s.under.gems={[gem]:8};
    s.eventTeams['under:0']=[3,6,9].map((id,i)=>add('dig693'+i,id,100,3).uid);
    s.eventTeams['zone:150']=roster.slice().reverse();
    s.tradeWish=[];
    for(let id=1;id<=721;id++){
      if(id===150)continue;
      s.dex[id]={n:1,caught:1};s.seen[id]=true;
    }
  });
}
function open({g,wait,until,tag,loads}){
  const evalPage=(fn,...args)=>g.js('('+fn+')(...'+JSON.stringify(args)+')');
  const check=(fn,label,ms)=>until(()=>evalPage(fn),label,ms);
  const mouse=g.mouse||((type,x,y)=>g.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1}));
  const point=async(selector,scroll=true)=>{
    const p=await evalPage((sel,scroll)=>{
      const el=[...document.querySelectorAll(sel)].find(el=>el.offsetWidth&&el.offsetHeight&&!el.disabled);
      if(!el)return;
      if(scroll)el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
      const r=el.getBoundingClientRect();
      for(const y of [r.y+r.height/2,r.y+6,r.bottom-6])for(const x of [r.x+r.width/2,r.x+6,r.right-6]){
        if(el.contains(document.elementFromPoint(x,y)))return [x,y];
      }
    },selector,scroll);
    return p;
  };
  const tap=async(selector,ms=5200)=>{
    const xy=await until(()=>point(selector),'visible control '+selector,ms);
    for(const type of ['mousePressed','mouseReleased'])await mouse(type,...xy);
  };
  const shot=title=>g.shot('flow693-'+tag+'-'+title);
  const report=async err=>{
    console.log('stopped',await evalPage(()=>[window.client677?.App?.current,window.flow693]));
    await shot('stop');throw err;
  };
  const dismissGuide=async()=>{
    // The 0.6.40 update card can queue behind an open monster sheet.
    for(const sel of ['.gd-tip-modal .gd-ok','.nw-modal .dc-x']){
      if(await point(sel)){await tap(sel);await wait(280)}
    }
  };
  const tab=async name=>{
    const selector='#tabs [data-screen="'+name+'"]';
    if(!await point(selector)&&['underground','trade'].includes(name)){
      await tap('#tabs [data-grp="activities"] .nav-grp-h');await wait(260);
      if(name==='trade'&&process.argv.includes('sheet693')){
        // Leave the menu open through the next background hunt tick. Opening
        // it a second time would hide the accidental switch back to the map.
        const screen=await evalPage(()=>client677.App.current);
        assert.equal(screen,'adventure');
        await wait(2300);
        assert.equal(await evalPage(()=>client677.App.current),screen);
        assert(await point(selector,false),'exchange stays clickable without reopening the menu');
      }
    }
    await tap(selector);
    await until(()=>evalPage(n=>client677.App.current===n&&!!document.querySelector('#screen-'+n+'.active'),name),'screen '+name);
    await wait(300);await dismissGuide();
  };
  const initial=['m0','learn693','m2','m3','m4','m5'],swapped=['m2','learn693','m0','m3','m4','m5'];
  const diggers=['dig6930','dig6931','dig6932'],prior=['m5','m4','m3','m2','m1','m0'];
  let selected,manual=0;
  const receipt=()=>evalPage(()=>{
    const a=client677,g=a.Game;
    const read=v=>{
      const m=v.mons.find(x=>x.uid==='learn693');
      const stock=Object.entries(v.items).reduce((n,[k,c])=>n+(/candy/.test(k)?c:0),0);
      return {level:m.level,rank:m.rank,stock,gems:v.under.gems['water:2'],team:v.team,
        sent:v.under.sent,away:v.under.slots[0]?.mons?.map(x=>x.uid)||[],event:v.eventTeams['zone:150'],
        caught:v.mons.filter(x=>x.id===150&&x.caughtAt&&!x.shiny).length,
        wish:(v.tradeWish??[]).map(x=>x.id+':'+Number(!!x.shiny)),offers:!!v.tradeOut||!!v.worldOuts?.length};
    };
    return [g.S,JSON.parse(localStorage.getItem(a.CONFIG.SAVE_KEY))].map(read);
  });
  // Story combat can keep adding experience after a rank-up. Lock the resource
  // deltas, party order and rank on each step without freezing the client.
  const verify=async (stage,expected)=>{
    const rows=await receipt();
    for(const [i,row] of rows.entries()){
      for(const [k,v] of Object.entries(expected))assert.deepEqual(row[k],v,stage+' '+(i?'saved ':'live ')+k);
      assert.equal(row.offers,false,stage+' unexpected listing');
    }
    return rows[0];
  };
  const drag=async (from,to)=>{
    const [x,y]=await until(()=>point(from),'drag start '+from),[u,v]=await until(()=>point(to,false),'drag target '+to);
    await mouse('mousePressed',x,y);await wait(360);
    for(let i=1;i<=10;i++){await mouse('mouseMoved',x+(u-x)*i/10,y+(v-y)*i/10);await wait(20)}
    await mouse('mouseReleased',u,v);await wait(560);
  };
  const base={team:initial,sent:0,caught:0,wish:[],event:prior};
  const raised={rank:4,stock:93,gems:4};
  const dispatched={...raised,team:swapped,sent:1,away:diggers};
  const onTeam=async team=>{
    await check(()=>!document.querySelector('#modal-root.open,body.mon-sorting,.dragging,.drop-over'),'closed dialogs and drag');
    const slots=await evalPage(()=>[...document.querySelectorAll('#team-slots > .slot[data-uid]')].map(e=>e.dataset.uid));
    assert.deepEqual(slots,team);
  };
  const beforeCapture=async()=>{
    await check(()=>!!(window.client677?.Game?.S?.trainer&&document.querySelector('.screen.active')&&document.querySelector('[data-pcp=btn]')),'startup',20000);
    await wait(820);
    try{
      await dismissGuide();
      // The announcement can open several seconds after startup. A fast
      // non-animated run must not start dragging just as it takes focus.
      await until(async()=>{
        await dismissGuide();
        return evalPage(()=>!client677.WhatsNew?.due?.()&&!document.querySelector('#modal-root.open .nw-modal,#modal-root.open .gd-tip-modal'));
      },'startup guide and news',17000);
      await tab('team');
      await verify('initial',{...base,level:99,rank:3,stock:94,gems:8});
      await tap('#team-slots > .slot[data-uid="learn693"]');
      const feed='[data-pcp=feed503]';
      await tap(feed);
      await check(()=>document.querySelector('[data-pcp=feed503]')?.dataset.state==='rank','level cap');
      const fed={...base,level:100,rank:3,stock:93,gems:8};
      await verify('feed',fed);
      await tap(feed);
      await check(()=>!!document.querySelector('.rk-modal .modal-actions'),'native confirmation');
      await verify('before confirmation',fed);
      if(await evalPage(()=>client677.Perf.on('reward'))){
        await tap('.rk-modal .modal-actions button.ghost');
        await check(()=>!document.querySelector('.rk-modal')&&document.querySelector('[data-pcp=feed503]')?.dataset.state==='rank','cancel rank');
        await verify('rank cancelled',fed);
        await tap(feed);
        await check(()=>!!document.querySelector('.rk-modal .modal-actions'),'confirmation reopened');
      }
      await tap('.rk-modal .modal-actions button.gold');
      await check(()=>client677.Game.getMon('learn693').rank===4,'rank');
      await verify('rank',{...base,...raised});
      if(await evalPage(()=>!!document.querySelector('.rk-fx')))await tap('.rk-fx .rk-ok',13000);
      await wait(400);await dismissGuide();
      if(await point('.mon-modal .dc-x'))await tap('.mon-modal .dc-x');
      await wait(280);await dismissGuide();await onTeam(initial);
      await drag('#team-slots .slot[data-uid="m0"]','#team-slots .slot[data-uid="m2"]');
      await onTeam(swapped);
      await verify('drag',{...base,...raised,team:swapped});
      await tab('underground');
      await tap('[data-ug-go="0"]');
      await check(()=>client677.Game.S.under.sent===1&&!!document.querySelector('#screen-underground [data-ug-stop="0"]'),'dispatch');
      await verify('dispatch',{...base,...dispatched});
      await shot('sent');
      await tab('map');
      if(await point('[data-pcp=minbar]:not(.mini) [data-pcp=hud-tl]')){await tap('[data-pcp=minbar] [data-pcp=hud-tl]');await wait(360)}
      if(!await point('.mp-row[data-ch="Z150"]')){
        await tap('#screen-map .rg.open[data-rg="kanto"]');await wait(390);
      }
      await tap('.mp-row[data-ch="Z150"]');
      await wait(780);
      if(!await evalPage(()=>!!document.querySelector('#evt-pick.open')))await tap('[data-lz-team="150"]');
      await check(()=>!!document.querySelector('#evt-pick.open'),'team panel');
      await wait(450);await dismissGuide();
      const row=()=>evalPage(()=>[...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(x=>x.dataset.uid));
      const changed=async()=>{
        const team=await row();
        return team.length===6&&team.join()!==prior.join()&&team;
      };
      await until(async()=>await changed()||await point('[data-pcp-resume]'),'recommended team',27000);
      if(!await changed()){await tap('[data-pcp-resume]');manual++}
      await until(changed,'team changed',15000);
      await check(()=>!document.querySelector('[data-step640]'),'switch settled');
      await wait(900);
      selected=await row();
      assert.notDeepEqual(selected,prior);assert.equal(new Set(selected).size,6);
      assert(await evalPage(()=>!client677.Game.S.adv.zone&&!flow693.start));
      await verify('switch',{...dispatched,event:selected,caught:0});
      await shot('team');
      await tap('#evt-pick [data-evt-close]');
      await check(()=>!document.querySelector('#evt-pick.open'),'team closed');
      await wait(320);
      await tap('.mp-go[data-zone="150"]');
      await check(()=>client677.Game.S.adv.zone?.id===150&&client677.App.current==='adventure','native start',4000);
      await dismissGuide();
      // Screen navigation precedes the first battle receipt. The clock can
      // still be hidden or moving until the boss card has been mounted.
      const expand='[data-pcp=minbar].mini [data-pcp=hud-tl][aria-label="显示悬浮条"]';
      await check(()=>!!document.querySelector('[data-pcp=boss-live] [data-pcp=away-keep]'),'capture controls mounted');
      const ready=await until(async()=>await point(expand,false)?'clock':await point('[data-pcp=away-keep]')&&'open','clock or open capture controls');
      if(ready==='clock')await tap(expand);
      await until(()=>point('[data-pcp=away-keep]'),'unfolded away button');
    }catch(e){await report(e)}
  };
  const afterCapture=async()=>{
    try{
      assert.equal(loads(),1);
      const done={...dispatched,event:selected,caught:1,wish:[]};
      await verify('capture',done);
      await tap('[data-pcp=away-toggle]');
      await wait(310);
      if(await point('.oc-modal .modal-actions button.gold'))await tap('.oc-modal .modal-actions button.gold');
      await wait(420);await dismissGuide();
      await check(()=>!document.querySelector('[data-pcp=away-auto],#modal-root.open .oc-modal'),'closed settlement');
      await tab('trade');
      const key=await check(()=>[...document.querySelectorAll('#ot-offers .ot-sp[data-k]')]
        .find(e=>e.offsetWidth&&+e.dataset.n>0&&/^[1-9][0-9]*:0$/.test(e.dataset.k))?.dataset.k,'native exchange offers');
      const offer='#ot-offers .ot-sp[data-k="'+key+'"]',heart='.ot-dr .ot-wish-t';
      await tap(offer);await tap(heart);
      await until(()=>evalPage(sel=>document.querySelector(sel)?.hasAttribute('data-pcp-hard'),offer),'wish mark',8500);
      await verify('wish added',{...done,wish:[key]});
      await shot('wish');
      await tap(heart);
      await check(()=>!document.querySelector('#trade-root [data-pcp-hard]'),'wish cleared');
      await verify('wish removed',done);
      await tap('.ot-dr .dc-x');await wait(300);
      await tab('team');await onTeam(swapped);
      await check(()=>!document.querySelector('#evt-pick.open,.ot-dr.open,[data-pcp=want688],[data-pcp=market72],[data-pcp-hard]'),'no stale overlays');
      await verify('return',done);
      const counts=await evalPage(()=>flow693);
      assert.deepEqual(counts,{autoTrade:0,offers:0,wishes:2,dispatch:1,start:1,manualStart:1,confirm:1,candy:1,switches:manual});
      assert.equal(loads(),1);
      await shot('return');
      console.log('PASS FLOW693',tag,JSON.stringify(counts));
    }catch(e){await report(e)}
  };
  return {beforeCapture,afterCapture};
}
module.exports={settings,prepare,open};
