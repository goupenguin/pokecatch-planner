'use strict';
// Pinned offline client, native EventTeam, real friends472 and compare91.
// Failed receipt cases also inject a short sample or a mismatched request ID.
process.env.PCP_CLIENT ||= '0640';
const assert = require('node:assert/strict');
const play = require(process.env.PCP_PLAYWRIGHT || 'playwright');
const { open, inject, scene, close, daily } = require('./vx633-all-teamswitch-matrix.test.cjs');
const zone = {key:'zone:150', attr:'lz-team', value:'150', id:150, size:6, loans:['f:guest0:p0'], real:true, trusted:'tap'};

async function run(browser, mode) {
  const p = await open(browser, 390, 844);
  const state = () => p.evaluate(() => ({
    status:test633.status(), trace:{...trace750, release:!!trace750.release},
    actual:client633.Game.zoneTeam(150).slice(), saved:saved633().eventTeams,
    slots:[...document.querySelectorAll('#evt-team > .slot[data-uid]')].map(el=>el.dataset.uid).filter(Boolean),
    borrowed:[...document.querySelectorAll('#evt-team > .slot.lent')].map(el=>el.dataset.uid)
  }));
  try {
    await p.evaluate(mode => {
      const a=client633,g=a.Game,s=g.S;
      const levels=!['late','timeout','ownerLate'].includes(mode);
      const list=Cloud.friends.list;
      const ids=[...(levels?[16,17,18,19,20,21]:[]),49317,473,461,464,471];
      if(mode==='faces')ids.push(49316);
      s.mons=ids.map((id,i)=>({...g.makeMon(id,levels&&i<6?20:100,{shiny:false}),rank:levels&&i<6?0:5,uid:'x'+i,reg:'kanto'}));
      if(mode==='faces')s.mons.at(-1).level=1;
      s.team=s.mons.slice(0,levels?6:1).map(m=>m.uid);
      s.eventTeams={'zone:150':[],'raid:johto':[]};
      if(mode==='shared'){s.mons[6].level=99;s.team[5]='x6'}
      if(mode==='preset')s.eventTeams['zone:150']=s.team.slice();
      if(mode!=='switch')list.splice(1);
      list[0].lend=[{u:'p0',id:248,level:100,rank:5,shiny:true,sb:20}];
      // Native FriendLend must filter the invalid legendary offer before comparing.
      if(mode==='guestFace')list[0].lend.push({u:'p1',id:49317,level:100,rank:5,shiny:false});
      if(mode==='loss'){
        // A rank-4 guest beats the low-level sixth member, then loses to the
        // same rank-5 owner at level 100. Both decisions use real simulations.
        s.mons=[49317,473,461,464,471,248].map((id,i)=>({...g.makeMon(id,i===5?5:100,{shiny:i===5}),rank:5,uid:'x'+i,reg:'kanto'}));
        s.team=s.mons.map(m=>m.uid);
        list[0].lend=[{u:'p0',id:s.mons[5].id,level:100,rank:4,shiny:true,sb:0}];
      }
      if(a.Cloud.friends.test)a.Cloud.friends.test(list);else a.Cloud.friends.list=list;
      g.save();
      const t=window.trace750={starts:0,drops:0,seen:[],held:false,done:false};
      if(mode==='guestFace'){
        t.nativeLendable=a.FriendLend.lendable(s.mons[6]);
        t.nativeOffers=a.FriendLend.offers().map(m=>m.id);
      }
      document.addEventListener('click',e=>{
        if(e.target.closest('[data-raid-go],[data-lz-go],[data-evt-go],#evt-go')){
          t.starts++; e.preventDefault(); e.stopImmediatePropagation();
        }
      },true);
      document.addEventListener('pointerdown',e=>{if(!e.isTrusted&&e.target.closest('#evt-pick'))t.drops++},true);
      const post=Worker.prototype.postMessage;
      Worker.prototype.postMessage=function(m,...rest){
        if(m.t==='friends472'&&m.kind==='boss'&&levels){
          if(mode==='guestFace')t.offers=m.offers.map(m=>m.i);
          this.addEventListener('message',({data})=>{
            if(data.result&&data.reqId582===m.reqId582){
              t.initial=[data.result.currentWin,data.result.win];
              t.shared=m.current.includes('x6')&&data.result.team.includes('x6');
            }
          });
          if(mode==='loss')s.mons[5].level=100;
          else if(mode==='shared')s.mons[6].level++;
          else s.mons[1].level++;
          g.save();test633.refresh();
        }
        if(m.t==='compare91'&&m.reqId582){
          t.seen.push({old:m.current.length,candidate:m.plan.length,loan:m.guest?.i,request:m.reqId582,
            level:m.snap.mons.find(x=>x.u==='x1').l,leak:/LocalName|f:guest/.test(JSON.stringify(m))});
          this.addEventListener('message',({data})=>{
            if(data.reqId582===m.reqId582){t.done=true;t.replay=data.result}
          });
          if(mode==='cap'&&t.seen.length===2){s.mons[1].level++;g.save();test633.refresh()}
          if(mode==='short'||mode==='wrongId'){
            const data={reqId582:m.reqId582+(mode==='wrongId'?100:0),result:{upgrade:true,current:0,plan:1,
              currentTrial:{wins:0,n:4000},planTrial:{wins:2000,n:2000}}};
            if(mode==='wrongId')data.result.planTrial={wins:4000,n:4000};
            t.held=true;
            t.release=()=>this.dispatchEvent(new MessageEvent('message',{data}));
            return;
          }
          if(!t.held){
            t.held=true;
            t.release=()=>post.call(this,m,...rest);
            return;
          }
        }
        return post.call(this,m,...rest);
      };
      const save=g.save;
      g.save=function(...args){
        if(!levels&&s.eventTeams['zone:150']?.length===6&&!t.done){
          t.held=true;
          t.release=()=>{t.done=true;save.apply(g,args);test633.refresh()};
          return;
        }
        return save.apply(this,args);
      };
    },mode);
    await inject(p);
    await scene(p,zone);
    await p.waitForFunction(()=>trace750.held || test633.status().done, null, {timeout:18000});
    const held=await state();
    if(mode==='shared'||mode==='preset'){
      assert.equal(held.trace.seen.length,0);
      assert.equal(held.trace.drops,0);
      assert.equal(held.trace.starts,0);
      assert(!held.status.confirmed);
      assert.match(held.status.friend,/战斗条件已变化/);
      if(mode==='shared')assert(held.trace.shared);
      assert.deepEqual(held.saved[zone.key],mode==='preset'?['x0','x1','x2','x3','x4','x5']:[]);
      assert.deepEqual(p.errors,[]);
      console.log('PASS REG750',browser.browserType().name(),mode,held.status.friend);
      return;
    }
    assert(held.trace.held,'missing pause');
    assert(!held.status.confirmed);
    if(['late','timeout','ownerLate'].includes(mode)){
      assert.equal(held.slots.length,6);
      assert.notDeepEqual(held.saved[zone.key],held.slots);
      assert(held.slots.includes('x0')&&held.borrowed.length===1);
      if(mode==='timeout')await p.waitForFunction(()=>test633.status().done&&!test633.status().running,null,{timeout:12000});
      else await p.waitForTimeout(250);
      assert(!(await state()).status.confirmed);
      await p.evaluate(mode=>{
        if(mode==='ownerLate')client633.Game.S.trainer.id++;
        trace750.release();
      },mode);
    }else{
      assert.equal(held.trace.drops,0);
      if(mode==='switch'){
        await close(p);
        await scene(p,{...daily,real:true});
        await p.evaluate(()=>trace750.release());
      }else await p.evaluate(mode=>{
        const a=client633,g=a.Game,s=g.S;
        if(mode==='owner')s.trainer.id++;
        if(mode==='rank')s.mons[6].rank--;
        if(mode==='faces')s.mons.at(-1).level++;
        if(mode==='quota')s.fl.used['f:guest0:p0']=1;
        if(mode==='latest'||mode==='cap')s.mons[1].level++;
        if(mode==='wild')s.adv.battle={kind:'wild',enemies:[{id:16,shiny:true}]};
        if(mode==='changedSaved')s.eventTeams['zone:150']=s.team.slice();
        if(mode==='withdraw')a.Cloud.friends.list[0].lend.length=0;
        g.save();test633.refresh();
        trace750.release();
      },mode);
      if(mode!=='wrongId')await p.waitForFunction(()=>trace750.done);
    }
    if(['owner','ownerLate','wild'].includes(mode))await p.waitForTimeout(550);
    else await p.waitForFunction(()=>test633.status().done&&!test633.status().running,null,{timeout:14000});
    const v=await state();
    assert.equal(v.trace.starts,0);
    assert.deepEqual(p.errors,[]);
    assert(v.trace.seen.every(r=>r.old===6&&r.candidate===6&&r.loan&&!r.leak));
    assert.equal(new Set(v.trace.seen.map(r=>r.request)).size,v.trace.seen.length);
    if(mode==='late'||mode==='latest'||mode==='guestFace'){
      if(mode==='guestFace'){
        assert.equal(v.trace.nativeLendable,false);
        assert.deepEqual(v.trace.nativeOffers,[248]);
        assert.deepEqual(v.trace.offers,[248]);
        assert.equal(v.trace.seen[0].loan,248);
        assert(v.slots.includes('x6'));
        assert.deepEqual(v.borrowed,['f:guest0:p0']);
      }
      assert(v.status.confirmed);
      assert.equal(v.slots.length,6);
      assert.deepEqual(v.actual,v.saved[zone.key]);
      assert.deepEqual(v.saved[zone.key],v.slots);
      if(mode==='latest'){
        assert(v.slots.includes('x6')&&v.borrowed.length===1);
        assert.deepEqual(v.trace.seen.map(r=>r.level),[21,22]);
      }
    }else if(mode==='ownerLate'){
      assert(!v.status.confirmed);
      assert.doesNotMatch(v.status.friend||'',/已借入|已核对出战队伍/);
    }else if(mode==='timeout'){
      assert(!v.status.confirmed);
      assert.match(v.status.friend,/尚未确认|未确认|暂停/);
    }else{
      assert.deepEqual(v.saved[zone.key],mode==='changedSaved'?['x0','x1','x2','x3','x4','x5']:[]);
      if(mode==='loss'){
        assert(v.trace.initial[1]>v.trace.initial[0]);
        assert.equal(v.trace.replay.upgrade,false);
        assert.equal(v.trace.replay.currentTrial.n,4000);
        assert.equal(v.trace.replay.planTrial.n,4000);
        assert(v.trace.replay.current>v.trace.replay.plan);
      }
      if(mode==='cap')assert.deepEqual(v.trace.seen.map(r=>r.level),[21,22]);
      if(['loss','short','wrongId'].includes(mode))assert.match(v.status.friend,/未确认新队优势/);
      if(mode==='switch'){
        assert.equal(v.status.target,daily.key);
        assert.equal(v.borrowed.length,4);
        assert.equal(v.slots.length,6);
        assert(v.status.confirmed);
        assert.deepEqual(v.saved[daily.key],v.slots);
      }else{
        assert.equal(v.trace.drops,0);
        assert(!v.status.confirmed);
      }
    }
    console.log('PASS REG750',browser.browserType().name(),mode,v.status.friend,
      'replays',v.trace.seen.length,'drops',v.trace.drops,
      mode==='loss'?[v.trace.replay.currentTrial.wins,v.trace.replay.planTrial.wins]:'');
  }catch(e){console.error(mode,await state().catch(()=>null));throw e}
  finally{await p.close()}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await play[engine].launch({headless:true});
    try{
      for(const mode of (process.env.CASE750||'late,timeout,ownerLate,latest,rank,faces,loss,owner,switch,withdraw,quota,cap,short,wrongId,wild,changedSaved,shared,preset,guestFace').split(','))await run(b,mode);
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
