'use strict';
// Fresh offline client for each race. Synthetic navigation and friends only.
// EventTeam, pointer operations, Game.save, the planner and its worker are real.
process.env.PCP_CLIENT='0640';
const assert=require('node:assert/strict');
const {installBossTransport}=require('./world736-picker.ui.cjs');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const modes=['map','away','chapter','mega','daily','borrow','close','owner','leave','occupied','fast','repeat','same','disabled','dailyDone'];
async function start(p,mode){
  await p.evaluate(mode=>{
    const a=client633,g=a.Game,s=g.S;
    const ids=[248,473,461,464,471,131,149,373,445,376,130,212,230,65,9,3,6,68];
    s.mons=ids.map((id,i)=>({...g.makeMon(id,mode==='daily'?25:100,{shiny:false}),
      rank:mode==='daily'?1:5,uid:'m'+i,reg:i>=6?'johto':'kanto'}));
    s.team=s.mons.slice(0,6).map(m=>m.uid);
    s.eventTeams={'zone:150':[],'zone:249':[],'zone:9071301':[],'zone:71501':[],'raid:johto':[]};
    if(mode==='away'||mode==='chapter')s.link={side:'from',to:'johto'};
    if(mode==='occupied')s.under.slots=[{mons:s.mons.splice(9,3),bay:0,start:Date.now(),end:Date.now()+3600000,theme:'dark',from:1,res:{at:[1],floors:1}}];
    if(mode==='borrow'){
      // Six own members and one much stronger option. Force no result or loan preference.
      s.mons=s.mons.slice(0,6);
      s.mons[0].id=68;
      s.mons[2].level=16;
    }
    if(!['borrow','daily'].includes(mode)){
      if(a.Cloud.friends.test)a.Cloud.friends.test([]);else a.Cloud.friends.list=[];
      Cloud.friends.list=[];
    }
    g.save();
    window.trace743={edits:[],forbidden:[],requests:0,replies:0,holds:[],drops:0};
    document.addEventListener('click',e=>{
      const action=e.target.closest('[data-zone],[data-raid-go],[data-mr-go],#evt-go,[data-lz-go],[data-ug-go],[data-trade]');
      if(action){e.preventDefault();e.stopImmediatePropagation();trace743.forbidden.push(action.outerHTML.slice(0,80))}
    },true);
    document.addEventListener('pointerup',e=>{if(!e.isTrusted)trace743.drops++},true);
    const raid=mode==='mega'||mode==='daily'||mode==='dailyDone';
    // The official 1s ticker would reload the unbooted day's raid home over
    // this synthetic navigation when the offline day-file fetch fails.
    if(raid)a.Raids.ready=()=>true;
    const where=raid?'raid':'map';
    const host=document.querySelector('#screen-'+where),root=host.querySelector('#'+where+'-root');
    document.querySelectorAll('.screen.active').forEach(el=>el.classList.remove('active'));
    host.classList.add('active');window.screen633=where;
    const button=(label,dataset)=>{
      const b=document.createElement('button');b.textContent=label;
      Object.assign(b.dataset,dataset);return b;
    };
    root.replaceChildren();const menu=document.createElement('div');
    menu.style.cssText='position:fixed;z-index:1000;left:30px;top:40vh;display:flex;gap:8px;flex-wrap:wrap;color:white';
    root.append(menu);
    window.make743=(zone,bid=zone)=>{
      const key='zone:'+zone,attr=mode==='mega'?{mrTeam:zone,mrTier:1}:{lzTeam:zone};
      const edit=button('Edit '+zone,attr);
      edit.onclick=()=>{
        trace743.edits.push(key);
        const config={key,size:6,zone,cap:100,label:'Équipe'};
        if(mode==='mega')Object.assign(config,{elite:1,stage:1,label:'Élite I'});
        if(mode==='borrow')config.borrow=a.FriendLend.stepBorrow(key,'kanto');
        a.EventTeam.open(bid,config);
      };
      const entry=button('Zone '+zone,{ch:'Z'+zone});entry.className='mp-row';
      entry.onclick=()=>{
        for(const row of root.querySelectorAll('.mp-row'))row.classList.remove('sel');
        entry.classList.add('sel');
        for(const other of root.querySelectorAll('[data-lz-team]'))other.remove();
        menu.append(edit);
      };
      if(mode==='mega')menu.append(edit);else menu.append(entry);
    };
    if(mode==='daily'||mode==='dailyDone'){
      const entry=button('Raid',{raidPage:'chroma'});
      entry.onclick=()=>{
        const panel=document.createElement('div');
        panel.className='rh-pn';panel.dataset.pn='chroma';root.append(panel);
        panel.innerHTML='<div id="chroma-root"><div class="rc-det" data-rc="johto"><img src="/shiny/179.png?v=4"><button data-raid-edit="johto">Edit</button></div></div>';
        if(mode==='dailyDone')panel.querySelector('.rc-det').classList.add('done');
        panel.querySelector('[data-raid-edit]').onclick=()=>{trace743.edits.push('raid:johto');daily633()};
      };
      menu.append(entry);
    }else if(mode==='mega')make743(71501);
    else if(mode==='chapter')make743(9071301,71301);
    else {make743(150);make743(249)}
  },mode);
  await inject(p,source=>source.replace('window.test633={','window.test633={current:()=>cur?.rec?.team,'));
  await p.evaluate(()=>{window.snap736=test633.snapshot});
  await installBossTransport(p);
  await p.evaluate(async mode=>{
    if(mode==='disabled')await browser.storage.local.set({pcpRem:{mark:false}});
    const send=browser.runtime.sendMessage;
    browser.runtime.sendMessage=async m=>{
      if(m.pcp==='readFriends570')return PCP.friendPage662(m.owner,'local',client633);
      if(m.pcp!=='bossPlan')return send(m);
      trace743.requests++;
      if(mode==='repeat'?trace743.edits.length<8:['close','owner','leave','fast','same'].includes(mode)&&m.bid===150&&trace743.requests===1)
        await new Promise(res=>trace743.holds.push(res));
      const answer=await send(m);
      trace743.replies++;
      return answer;
    };
  },mode);
}
async function inspect(p){
  return p.evaluate(()=>{
    const s=test633.status(),key=s.target;
    return {target:key,done:s.done,running:s.running,cancelled:s.cancelled,message:s.message,
      friend:s.friend,confirmed:s.confirmed,chip:document.querySelector('.pm-chip')?.innerText,open:!!document.querySelector('#evt-pick.open'),
      slots:[...document.querySelectorAll('#evt-team > .slot')].map(el=>el.dataset.uid||''),
      planned:test633.current(),plans:plans736,saved:saved633().eventTeams,native:client633.Game.S.eventTeams,
      active:key?.startsWith('zone:')?client633.Game.zoneTeam(+key.slice(5)).slice():null,
      trace:{...trace743,holds:trace743.holds.length}};
  });
}
async function run(b,mode){
  const p=await open(b,390,844),engine=b.browserType().name();
  p.setDefaultTimeout(16000);
  try{
    await start(p,mode);
    const expected=mode==='daily'?'raid:johto':'zone:'+({mega:71501,away:249,chapter:9071301,fast:249,repeat:249}[mode]||150);
    const click=async id=>p.locator('.mp-row[data-ch="Z'+id+'"]').click();
    if(mode==='daily'||mode==='dailyDone')await p.click('[data-raid-page="chroma"]');
    else if(mode==='mega')await p.click('[data-mr-team="71501"]');
    else await click(mode==='away'?249:mode==='chapter'?9071301:150);
    if(mode==='disabled'||mode==='dailyDone'){
      await p.waitForTimeout(750);
      const v=await inspect(p);
      assert(!v.open);assert.deepEqual(v.trace.edits,[]);assert.deepEqual(v.trace.forbidden,[]);
      assert.equal(v.trace.drops,0);assert.deepEqual(p.errors,[]);
      console.log('PASS SW743',engine,mode,'no automatic entry');return;
    }
    const editLog=[mode==='repeat'||mode==='fast'?'zone:150':expected];
    await p.locator('#evt-pick.open').waitFor();
    if(['close','owner','leave','fast','same','repeat'].includes(mode)){
      await p.waitForFunction(()=>trace743.holds.length);
      if(['close','fast','same','repeat'].includes(mode)){
        await p.locator('#evt-pick.open [data-evt-close]').first().click();
        await p.waitForFunction(()=>!document.querySelector('#evt-pick.open'));
      }else if(mode==='leave'){
        await p.evaluate(()=>{document.querySelector('#screen-map').classList.remove('active');document.querySelector('#screen-team').classList.add('active');window.screen633='team'});
      }else{
        await p.evaluate(()=>{client633.Game.S.trainer.id++;client633.Game.save();test633.refresh()});
        await p.waitForFunction(()=>test633.snapshot()?.seed?.id===634);
      }
      if(['fast','same','repeat'].includes(mode)){
        const series=mode==='repeat'?[249,150,249,150,249,150,249]:mode==='same'?[150]:[249];
        for(const [index,id] of series.entries()){
          await click(id);
          await p.waitForFunction(id=>test633.status().target==='zone:'+id&&document.querySelector('#evt-pick.open'),id);
          editLog.push('zone:'+id);
          if(index<series.length-1){
            await p.locator('#evt-pick.open [data-evt-close]').first().click();
            await p.waitForFunction(()=>!document.querySelector('#evt-pick.open'));
          }
        }
      }
      await p.evaluate(()=>trace743.holds.splice(0).reverse().forEach(reply=>reply()));
      await p.waitForFunction(()=>trace743.replies>0&&trace743.requests===trace743.replies);
      if(!['fast','same','repeat'].includes(mode)){
        await p.waitForTimeout(600);
        const v=await inspect(p);
        assert.deepEqual(v.saved['zone:150'],[]);assert.equal(v.trace.drops,0);
        assert.deepEqual(v.trace.forbidden,[]);assert.deepEqual(p.errors,[]);
        assert(!v.chip?.includes('已核对出战队伍'));
        console.log('PASS SW743',engine,mode,'late response ignored');return;
      }
    }
    await p.waitForFunction(()=>{const s=test633.status();return s.done&&!s.running&&(s.message||s.friend||document.querySelector('.pm-chip')?.textContent.includes('已核对出战队伍'))||plans736.at(-1)?.err},null,{timeout:35000});
    let v=await inspect(p);
    if(/沿用冒险队|保留当前队/.test(v.message||'')){
      assert.equal(v.trace.drops,0);
      await p.locator('.pm-chip [data-pcp-resume="1"]').click();
      await p.waitForFunction(()=>test633.status().done&&!test633.status().running&&test633.status().message?.includes('已核对出战队伍'));
      v=await inspect(p);
    }
    const actual=v.slots.filter(Boolean);
    assert.equal(v.target,expected);assert.equal(actual.length,6);
    assert.equal(new Set(actual).size,6);assert.deepEqual(v.saved[expected],actual);
    assert.deepEqual(v.native[expected],actual);
    if(v.active)assert.deepEqual(v.active,actual);
    assert.deepEqual(v.trace.forbidden,[]);assert.deepEqual(p.errors,[]);
    if(mode==='daily'||mode==='borrow'){
      assert(v.confirmed);assert(actual.some(u=>u.startsWith('f:')));
      if(mode==='daily')assert.equal(actual.filter(u=>u.startsWith('f:')).length,4);
    }else{
      assert.match(v.message||v.chip,/已核对出战队伍/);
      assert.deepEqual(v.planned,actual);
      assert(v.plans.some(x=>x.ok&&x.bid===+(expected.split(':')[1])%9000000));
      if(mode==='fast'||mode==='repeat')assert.deepEqual(v.saved['zone:150'],[]);
      if(mode==='away'||mode==='chapter')assert(actual.every(u=>+u.slice(1)>=6));
      if(mode==='occupied')assert(actual.every(u=>!['m9','m10','m11'].includes(u)));
    }
    assert.deepEqual(v.trace.edits,editLog);
    console.log('PASS SW743',engine,mode,actual.join(','),v.trace.drops+' drops');
  }catch(e){console.error(engine,mode,await inspect(p).catch(()=>null));throw e}
  finally{await p.close()}
}
(async()=>{
  for(const kind of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await play[kind].launch({headless:true});
    try{
      const names=process.env.CASE743?.split(',')||modes;
      let failures=0;
      for(let i=0;i<names.length;i+=2){
        const outcomes=await Promise.allSettled(names.slice(i,i+2).map(k=>run(b,k)));
        for(const x of outcomes)if(x.status==='rejected'){failures++;console.error(x.reason.message)}
      }
      assert.equal(failures,0,kind+' cases failed');
    }
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
