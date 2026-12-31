'use strict';
// Latest supplied public client, isolated synthetic trainers, no network calls.
// Run the native team picker and real worker. No battle or capture is started.
process.env.PCP_CLIENT='0640';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {installBossTransport}=require('./world736-picker.ui.cjs');
const out=process.env.PCP_QA_746;
async function directory(b){
  const p=await open(b,390,844),name=b.browserType().name();
  try{
    await p.evaluate(()=>{
      delete window.Cloud;
      const a=client633;
      Object.assign(a.Game.S.fl,{raid:1,used:{'f:guest0:t1':1,'f:guest0:t2':1,'f:guest0:t3':1},under:{guest1:1},steps:{}});
      a.Game.save();
      document.querySelector('#screen-raid').classList.remove('active');
      document.querySelector('#screen-friends').classList.add('active');
      a.Screens.friends.render();
    });
    await inject(p,src=>src.replace('window.test633={','window.test633={localFriends662,'));
    const results=await p.evaluate(()=>{
      const owner=PCP.ugOwner(test633.snapshot()),raw=localStorage.getItem(client633.CONFIG.SAVE_KEY);
      const {friends}=test633.localFriends662(owner,'directory');
      const groups=['guest0','guest1'].map(k=>PCP.inputHash(k));
      const data=groups.map(group=>friends.find(x=>x.group===group));
      return {data,groups,day:PCP.ugDate(),unchanged:raw===localStorage.getItem(client633.CONFIG.SAVE_KEY),
        wrong:test633.localFriends662('wrong-owner','directory').ok};
    });
    assert(results.unchanged&&!results.wrong);
    const {data,groups,day}=results;
    assert.deepEqual(data.map(x=>x.today746),[{used:3,day,raid:true,under:false},{used:0,day,raid:true,under:true}]);
    assert.doesNotMatch(JSON.stringify(data),/guest[01]|uid|steps|trainer|token/);
    // Render settings in their own document, as in the extension panel.
    await p.goto('about:blank');
    await p.setContent('<!doctype html><html><body></body></html>');
    await p.addStyleTag({path:path.resolve('chrome/style.css')});
    for(const f of ['core.js','vx570-ui.js'])await p.addScriptTag({path:path.resolve('chrome',f)});
    await p.evaluate(({data,groups})=>{
      const main=document.createElement('main');
      main.style.cssText='display:block;position:fixed;inset:0;overflow:auto;background:#182235;color:white;z-index:999999';
      main.innerHTML=PCP_UI570.priorityFriendsCard633({mode:'prefer',labels:{},groups},data);
      document.body.append(main);
    },{data,groups});
    const card=p.locator('#priority-friends633');
    assert.match(await card.innerText(),/3\/3 只已借完/);
    assert.match(await card.innerText(),/地下已得点/);
    assert.match(await card.innerText(),/今日团战已结算/);
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await p.setViewportSize({width,height});
      assert(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      if(out){
        fs.mkdirSync(out,{recursive:true});
        await card.screenshot({path:path.join(out,'friend746-directory-'+name+'-'+width+'.png')});
      }
    }
    assert.deepEqual(p.errors,[]);
    console.log('PASS FRIEND746',name,'isolated directory, privacy, verified days, three layouts');
  }finally{await p.close()}
}
async function setup(p,mode){
  await p.evaluate(mode=>{
    const a=client633,g=a.Game,s=g.S;
    const list=[6,9,94].map((id,i)=>({uid:'guest'+i,name:'Sample '+i,since:i+1,status:'accepted',pts:10,
      lend:[{u:'demo',id,level:30,rank:0,shiny:false}]}));
    if(a.Cloud.friends.test)a.Cloud.friends.test(list);else a.Cloud.friends.list=list;
    window.Cloud={user:{},friends:{loaded:true,isTest:true,list}};
    s.mons=[248,473,461,464,471,131].map((id,i)=>({...g.makeMon(id,100,{shiny:true}),uid:'m'+i,rank:5,reg:'kanto'}));
    s.team=s.mons.map(x=>x.uid);
    s.eventTeams={'zone:145':s.team.slice()};
    s.fl.steps=mode==='claimed'?{'zone:145':1}:{};
    s.fl.used={'f:guest0:old':1};s.fl.raid=0;
    if(mode==='unknown')for(const f of list)delete f.since;
    g.save();
    window.screen633='map';
    document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
    document.querySelector('#screen-map').classList.add('active');
    const root=document.querySelector('#map-root');
    const edit=document.createElement('button');edit.textContent='Edit';
    edit.dataset.lzTeam='145';edit.style.cssText='position:fixed;top:40vh;left:60px;z-index:1000';
    edit.onclick=()=>a.EventTeam.open(145,{key:'zone:145',size:6,zone:145,label:'Équipe',cap:100,borrow:a.FriendLend.stepBorrow('zone:145','kanto')});
    root.replaceChildren(edit);
    window.forbidden746=0;window.trace746=[];
    document.addEventListener('click',e=>{
      if(e.target.closest('[data-lz-go],[data-raid-go],#evt-go,[data-mr-go],[data-zone],[data-trade]')){
        e.stopImmediatePropagation();e.preventDefault();forbidden746++;
      }
    },true);
    const post=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(m,...args){
      if(m.t==='friends472'){
        const line={n:m.offers.length,eligible:m.friend746?.eligible.length,
          leak:/Sample |f:guest|guest[0-2]/.test(JSON.stringify(m))};
        trace746.push(line);
        this.addEventListener('message',e=>{if(e.data?.result)line.extra=!!e.data.result.friend746});
      }
      return post.call(this,m,...args);
    };
  },mode);
  await inject(p);
  await p.evaluate(async mode=>{
    window.snap736=test633.snapshot;
    const groups=['guest0','guest1'].map(u=>PCP.inputHash(u));
    await browser.storage.local.set({pcpPriorityFriends633:{mode:'prefer',groups:mode==='nostar'?[]:groups,
      labels:{[groups[0]]:'好友甲',[groups[1]]:'好友乙'}}});
  },mode);
  await installBossTransport(p);
  await p.click('[data-lz-team="145"]');
}
async function inspect(p){
  return p.evaluate(()=>({s:test633.status(),trace:trace746,chip:document.querySelector('.pm-chip')?.innerText,
    ids:saved633().eventTeams['zone:145'],slots:[...document.querySelectorAll('#evt-team > .slot')].map(e=>e.dataset.uid),
    forbidden:forbidden746}));
}
async function run(b,width,height,mode){
  const name=b.browserType().name(),p=await open(b,width,height);
  p.setDefaultTimeout(12500);
  try{
    await setup(p,mode);
    await p.waitForFunction(()=>test633.status().done);
    const before=await inspect(p);
    const btn=p.locator('[data-pcp-resume="friend746"]');
    assert.equal(before.forbidden,0);assert(!before.trace.some(x=>x.leak));
    assert.deepEqual(before.ids,before.slots);
    assert(!before.ids.includes('f:guest1:demo'),'voluntary option was not confirmed');
    if(['claimed','unknown','nostar'].includes(mode)){
      assert.equal(await btn.count(),0);assert(!before.trace.some(x=>x.extra));return;
    }
    assert(before.s.confirmed);assert.equal(before.trace[0]?.eligible,2);
    assert.match(before.chip,/好友乙/);assert.match(before.chip,/自有 5 只 4000\/4000/);
    assert.match(before.chip,/加借宠 6 只 4000\/4000/);assert.equal(await btn.count(),1);
    const fit=await btn.evaluate(el=>{
      const chip=el.closest('.pm-chip'),native=document.querySelector('#evt-team'),r=chip.getBoundingClientRect();
      return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=native.getBoundingClientRect().top+1&&
        chip.scrollWidth<=chip.clientWidth+1&&el.getBoundingClientRect().height>0;
    });
    assert(fit,'choice obscures native slots or overflows');
    if(out&&mode==='ok'){
      fs.mkdirSync(out,{recursive:true});
      await p.screenshot({path:path.join(out,'friend746-'+name+'-'+width+'.png')});
    }
    await btn.evaluate(el=>el.click());
    assert.deepEqual((await inspect(p)).ids,before.ids,'scripted click must not change team');
    await p.evaluate(mode=>{
      const f=Cloud.friends.list[1],g=client633.Game;
      if(mode==='withdrawn')f.lend=[];
      if(mode==='stat')f.lend[0].level--;
      if(mode==='owner')g.S.trainer.id++;
      if(mode==='quota')for(const n of [1,2,3])g.S.fl.used['f:guest1:'+n]=1;
      if(mode==='step')g.S.fl.steps['zone:145']=1;
      if(['owner','quota','step'].includes(mode))g.save();
    },mode);
    if(await btn.isVisible())await btn.click({timeout:1800}).catch(e=>{if(mode==='ok')throw e});
    if(mode==='ok')await p.waitForFunction(()=>test633.status().friend?.includes('已换入'));
    else await p.waitForTimeout(360);
    const after=await inspect(p);
    assert.deepEqual(after.ids,after.slots);
    if(mode==='ok'){
      assert.equal(after.ids.length,6);assert.equal(after.ids[5],'f:guest1:demo');assert(after.s.confirmed);
    }else assert.deepEqual(after.ids,before.ids);
    assert.deepEqual(p.errors,[]);assert.equal(after.forbidden,0);
    console.log('PASS FRIEND746',name,width,mode);
  }catch(e){console.error(name,width,mode,await inspect(p).catch(()=>null));throw e}
  finally{await p.close()}
}
(async()=>{
  for(const name of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await play[name].launch({headless:true});
    try{
      await directory(b);
      for(const [w,h] of [[390,844],[820,1180],[1280,800]])await run(b,w,h,'ok');
      for(const mode of ['claimed','unknown','nostar','withdrawn','stat','owner','quota','step'])await run(b,390,844,mode);
      console.log('PASS FRIEND746',name,'all 11 native picker cases');
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
