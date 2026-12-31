'use strict';
// Offline 0.6.40. The native quick sets, inventory, battles guards, pointer drag,
// save and party confirmation run in an isolated touch-enabled browser context.
process.env.PCP_CLIENT='0640';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const ids=Object.keys(require('../chrome/data/species.json').sp).map(Number);
const team=i=>Array.from({length:6},(_,j)=>'m'+(i*6+j));
const dir=process.env.PCP_QA_743;
async function start(p){
  await p.evaluate(ids=>{
    const a=client633,g=a.Game,s=g.S;
    const owned=new Set(s.mons.map(m=>m.id+'_'+Number(!!m.shiny)));
    for(const shiny of [false,true])for(const id of ids){
      if(s.mons.length===1544)break;
      if(!g.DEX[id]||owned.has(id+'_'+Number(shiny)))continue;
      s.mons.push({uid:'extra'+s.mons.length,id,rank:s.mons.length%6,level:80+s.mons.length%21,xp:0,shiny});
    }
    if(s.mons.length!==1544)throw Error('incomplete game fixture');
    const sets=Array.from({length:5},(_,i)=>s.mons.slice(i*6,i*6+6).map(m=>m.uid));
    s.teamSets={list:structuredClone(sets),on:0};s.team=sets[0].slice();
    g.save();
    const log=window.party743={gestures:[],taps:[],blocked:[],sets,receipts:[],hold:false,pending:0};
    const save=g.save;
    g.save=function(...args){
      // A slow native save never licenses a second attempt. Delay its final
      // acknowledgment, without replacing the stored row or inventing a reply.
      if(log.hold&&log.hold.join()===s.team.join()){
        log.pending++;
        window.release743=()=>{
          if(!log.pending)return;
          log.hold=false;log.pending=0;return save.apply(g,args);
        };
        return;
      }
      return save.apply(this,args);
    };
    document.addEventListener('pointerdown',e=>{
      const slot=e.target.closest('#team-slots>.slot,#pc-grid .pc-cell');
      if(slot&&!e.isTrusted){
        log.gestures.push(slot.dataset.uid);
        if(log.drop===log.gestures.length)e.stopImmediatePropagation();
      }
      const preset=e.target.closest('#team-sets [data-set]');
      if(preset&&e.isTrusted)log.taps.push(e.pointerType);
    },true);
    document.addEventListener('click',e=>{
      const start=e.target.closest('#evt-go,[data-raid-go],[data-mr-go],[data-lz-go],[data-wb-atk],[data-zone],[data-trade]');
      if(start){log.blocked.push(start.outerHTML.slice(0,80));e.preventDefault();e.stopImmediatePropagation()}
    },true);
  },ids);
  await inject(p);
  await p.evaluate(()=>{
    const a=client633,g=a.Game,s=g.S;
    // Enter the team screen directly. App.show would also grant the synthetic
    // trainer unrelated story rewards and stack announcement modals.
    document.querySelectorAll('.screen.active').forEach(el=>el.classList.remove('active'));
    document.querySelector('#screen-team').classList.add('active');window.screen633='team';
    a.App.refresh=()=>a.Screens.team.render();
    a.Screens.team.init();a.Screens.team.enter();a.Screens.team.render();
    window.request743=async uids=>{
      const before=party743.gestures.length;
      const ids=uids.map(u=>s.mons.find(m=>m.uid===u)?.id);
      const result=await test633.party(uids,ids);
      const row={...result,n:party743.gestures.length-before,saved:saved633().team,actual:s.team.slice()};
      party743.receipts.push(row);return row;
    };
  });
  await p.locator('#screen-team.active #team-sets [data-set="4"]').waitFor();
}
async function row(p){
  return p.evaluate(()=>{
    const g=client633.Game,s=saved633(),q='#team-sets [data-set].on';
    return {slots:[...document.querySelectorAll('#team-slots>.slot')].map(e=>e.dataset.uid).filter(Boolean),
      saved:s.team,live:g.S.team.slice(),on:g.S.teamSets.on,pressed:+document.querySelector(q)?.dataset.set,
      list:g.S.teamSets.list,query:document.querySelector('#pc-search')?.value,gestures:party743.gestures.slice(),
      blocked:party743.blocked,taps:party743.taps.slice(),receipts:party743.receipts.slice(-2)};
  });
}
async function check(p,uids){
  const v=await row(p);
  for(const key of ['slots','live','saved'])assert.deepEqual(v[key],uids,key);
  assert.deepEqual(v.blocked,[]);assert.equal(v.pressed,v.on);
  assert.deepEqual(p.errors,[]);
}
async function request(p,target,count){
  const r=await p.evaluate(t=>request743(t),target);
  assert(r.ok,JSON.stringify(r));
  if(count!==undefined)assert.equal(r.n,count);
  await check(p,target);
  return r.n;
}
async function quick(p,width,engine){
  const control=i=>p.locator('#team-sets [data-set="'+i+'"]');
  for(const i of [1,1,2,3,4,3,0,4,2,1,0]){
    await control(i).tap();
    await check(p,team(i));
    const v=await row(p);assert.equal(v.on,i);
    assert.deepEqual(v.list,Array.from({length:5},(_,i)=>team(i)));
  }
  assert.deepEqual((await row(p)).taps,Array(11).fill('touch'));
  // Rapid consecutive touches use the same button coordinates after re-render.
  const points=await p.locator('#team-sets [data-set]').evaluateAll(nodes=>nodes.map(el=>{
    const b=el.getBoundingClientRect();
    return [b.left+b.width/2,b.top+b.height/2];
  }));
  for(const i of [2,1,4,0,3,1,0])await p.touchscreen.tap(...points[i]);
  await check(p,team(0));
  assert.deepEqual((await row(p)).taps,Array(18).fill('touch'));
  if(dir){
    await p.evaluate(()=>Promise.all(document.querySelector('#screen-team').getAnimations({subtree:true})
      .filter(a=>a.effect?.getComputedTiming().endTime<1000).map(a=>a.finished.catch(()=>{}))));
    fs.mkdirSync(dir,{recursive:true});
    await p.screenshot({path:path.join(dir,'party-'+engine+'-'+width+'.png')});
  }
  const reversed=team(0).reverse(),one=reversed.with(3,'m31');
  await request(p,reversed,3);
  await request(p,reversed,0);
  await request(p,one,1);
  await request(p,one,0);
  await request(p,team(4),6);
  await request(p,team(0),6);
  const v=await row(p);assert.deepEqual(v.list.slice(1),[1,2,3,4].map(team));
  const bad=await p.evaluate(t=>request743(t),team(0).with(1,'m0'));
  assert(!bad.ok);assert.equal(bad.n,0);await check(p,team(0));
}
async function races(p){
  const hold=t=>p.evaluate(t=>{party743.hold=t},t);
  const pending=()=>p.waitForFunction(()=>party743.pending>0);
  const release=()=>p.evaluate(()=>release743());
  const launch=t=>p.evaluate(t=>request743(t),t);
  const one=team(0).with(3,'m31');
  await hold(one);
  const slow=launch(one);
  await pending();
  const busy=await launch(team(3));
  assert(!busy.ok);assert.equal(busy.n,0);
  assert.deepEqual((await row(p)).saved,team(0));
  await release();const ok=await slow;
  assert(ok.ok&&ok.n===1);await check(p,one);
  const two=one.with(5,'m34');
  await hold(two);
  const timeout=await launch(two);
  assert(!timeout.ok);assert.match(timeout.msg,/尚未确认/);assert.equal(timeout.n,1);
  await release();await request(p,two,0);
  const changed=two.with(0,'m16').with(4,'m17');
  await p.evaluate(()=>{party743.drop=party743.gestures.length+2});
  const lost=await launch(changed);
  assert(!lost.ok);assert.equal(lost.n,2);
  assert.equal(lost.saved.filter((u,i)=>u!==changed[i]).length,1);
  await request(p,changed,1);
  const later=changed.with(5,'m18');
  await hold(later);
  const old=launch(later);
  await pending();
  await p.locator('#team-sets [data-set="2"]').tap();
  const stopped=await old;
  assert(!stopped.ok);assert.match(stopped.msg,/停止|变化|接管/);
  await release();await check(p,team(2));
  await request(p,team(2).with(1,'m33'),1);
  // A preset chosen while a distant PC tile is loading must keep ownership.
  const target=await p.evaluate(()=>{
    document.addEventListener('input',e=>{
      if(e.target.id!=='pc-search'||e.isTrusted||!e.target.value||party743.waiting)return;
      party743.waiting=e.target.value;e.stopImmediatePropagation();
    },true);
    return [357,407,468,526,625,689].map(id=>client633.Game.S.mons.find(m=>m.id===id&&!m.shiny).uid);
  });
  const selecting=launch(target);
  await p.waitForFunction(()=>party743.waiting);
  await p.locator('#team-sets [data-set="4"]').tap();
  const takeover=await selecting;
  assert(!takeover.ok);assert.equal(takeover.n,0);await check(p,team(4));
  assert.equal((await row(p)).query,'','native preset should not leave an automation search');
  await request(p,target,6);
  assert.equal((await row(p)).query,'','retry must not retain an automation search');
}
async function run(b,width,height){
  const p=await open(b,width,height),engine=b.browserType().name();
  p.setDefaultTimeout(16000);
  try{
    await start(p);await quick(p,width,engine);
    if(width===360)await races(p);
    const v=await row(p);
    console.log('PASS SW743 main party',engine,width,v.taps.length+' preset taps',v.gestures.length+' gestures');
  }catch(e){console.error(engine,width,await row(p).catch(()=>null));throw e}
  finally{await p.close()}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[engine].launch({headless:true});
    try{
      for(const [width,height] of [[360,780],[390,844],[820,1180],[1280,800]])await run(b,width,height);
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
