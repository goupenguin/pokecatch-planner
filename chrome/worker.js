/* 后台计算线程：不占用界面。只读存档副本，纯计算。按任务让出时间并报告进度。 */
importScripts(...['combat-core569.js','core.js','calc.js','compute.js'].map(file=>(self.__PCP_BASE||'')+file));
let marketData72,loaded=null,base=null,loadedData874,eliteSh876;
// VX590: zero-PII, zero-spam error telemetry. diag569's PCPD lives in the page and
// is normally absent in this Web Worker, so fall back to a bounded ring of {time,
// tag} only — never messages, stacks, saves or paths.
const workerLastError590=new Map();
function swallowWorker(tag,err){
  try{
    const now=Date.now(),last=workerLastError590.get(tag);
    if(last!==undefined&&now-last<30000)return;
    if(workerLastError590.size>=64&&!workerLastError590.has(tag))workerLastError590.delete(workerLastError590.keys().next().value);
    workerLastError590.set(tag,now);
    if(typeof globalThis.PCPD?.swallow==='function'){globalThis.PCPD.swallow(tag,err);return}
    const ring=self.__pcpWorkerErrors590??(self.__pcpWorkerErrors590=[]);
    ring.push({t:now,tag});
    if(ring.length>32)ring.splice(0,ring.length-32);
  }catch{return}
}
const MOBILE=/Android|iPhone|iPad|iPod|Mobile/i.test((self.navigator&&navigator.userAgent)||'');
let phone=MOBILE, snapshot=null, frame212=null;
let ia=null;{try{ia=new Int32Array(new WebAssembly.Memory({initial:1,maximum:1,shared:true}).buffer)}catch(e){try{ia=new Int32Array(new SharedArrayBuffer(4))}catch(e2){ia=null}}}
PCJ.MOBILE=false;
// Brief idle periods leave scheduling opportunities for the game while avoiding
// the former 50% duty-cycle delay. Atomics.wait is available only on devices
// that allow shared memory; it never blocks the page thread.
let RUN_MS=phone?8:40,SLEEP_MS=phone?20:2;let last=Date.now(),lastPost=0,calls=0,curTag='',curGen=0,cancelGen=0;
let nightPaced689=false,nightWait689=0,nightRest843=9;
PCJ.setCancel(()=>curGen<cancelGen);
let stage=0,stageEnd=1,stageStart=0,estimate=1,started=0,routeStage689=null;
const routeSteps689=['筛选队员','试排队伍','复核替补','比较出发顺序','比较换队','核对路线'];
function routeProgress689(index,done=0,total=0){
  const count=routeSteps689.length;
  const label=routeSteps689[index],now=Date.now();
  const fraction=(index+(total?done/total:0))/count;
  if(routeStage689&&(fraction<routeStage689.fraction||
     index===routeStage689.index&&(done===routeStage689.done||now-lastPost<40&&done<total)))return;
  routeStage689={index,count,label,done,total,fraction};
  lastPost=now;
  postMessage({t:'prog',tag:curTag,calls,fraction,elapsed:now-started,route:routeStage689,gen:curGen});
}
PCC.ugStage=(from,to,count)=>{stage=from;stageEnd=to;estimate=count;stageStart=calls};
PCC.tick=()=>{
  calls++;
  const now=Date.now();
  if(!PCC.ugRouteStage689&&now-lastPost>=40){
    lastPost=now;
    const work=calls-stageStart;
    const fraction=stage+(stageEnd-stage)*work/(work+estimate);
    postMessage({t:'prog',tag:curTag,calls,fraction,elapsed:now-started,th:!!ia,gen:curGen});
  }
  if(now-last>=RUN_MS){
    if(ia)try{
      // Measure work between yields, including slower-than-average battles.
      // This sleep is on the disposable route worker, never the game thread.
      Atomics.wait(ia,0,0,nightPaced689?nightRest843*(now-last):SLEEP_MS);
      if(nightPaced689)nightWait689+=Date.now()-now;
    }catch(e){ia=null;swallowWorker('worker.sleep',e)}
    last=Date.now();
  }
};
const OPT_FILES=new Set(['obtainable','ug-ult']);
async function fetchJson(url,optional){
  for(let attempt=0;attempt<2;attempt++){
    try{
      const r=await fetch(url);
      if(!r.ok)throw new Error('HTTP '+r.status+' '+url);
      return await r.json();
    }catch(err){
      if(attempt===0){await new Promise(resolve=>setTimeout(resolve,400));continue}
      if(optional)return null;
      throw new Error('数据加载失败('+url.split('/').pop()+')');
    }
  }
  return null;
}
async function ensure(b,underground=false,boss=false,needStory=true,generation=null){
  if(base===b&&(loaded==='all'||(loaded==='ug'||loaded==='ugLite'&&!needStory)&&underground||loaded==='boss'&&boss))return;
  const f=boss?['species','boss','xp','taste','evo','live','bloc','moves']:underground?['species','ug','rewards',...(needStory?['story']:[]),'xp','live','taste','evo','bloc','moves']:['species','ug','rewards','boss','xp','taste','evo','live','bloc','moves','obtainable','ug-ult','farm','story'];const D={};
  const got=await Promise.all(f.map(n=>fetchJson(b+n+'.json',OPT_FILES.has(n))));
  if(generation!=null&&generation<cancelGen)return;
  f.forEach((n,i)=>{if(got[i]!=null)D[n==='ug-ult'?'ugUlt':n]=got[i]});PCC.validateCombat(D);PCJ.setData(D);loadedData874=D;base=b;loaded=boss?'boss':underground?(needStory?'ug':'ugLite'):'all'}
// Only interactive pickers opt in. Legacy clients still supply an absolute deadline.
function startPicker709(m,reply){
  if(!Number.isFinite(m.budgetMs709)||m.budgetMs709<=0)return m.deadline;
  const deadline=Date.now()+Math.min(15000,m.budgetMs709);
  reply({t:'started709',deadline});
  return deadline;
}
onmessage=async e=>{const m=e.data;if(!m)return;
  if(m.t==='cancel'){cancelGen=Math.max(cancelGen,m.gen||0);return}
  if(m.t==='pad881'){
    try{
      await ensure(m.base,false,true);
      if(m.snap)snapshot=m.snap;
      if(!snapshot)throw Error('等待队伍同步');
      const result=PCJ.padTrial881(snapshot,m.entry,m.lineup);
      postMessage({t:'pad881',key:m.entry.key,result});
    }catch(err){postMessage({t:'pad881',key:m.entry.key,error:err.message||'复核未完成'})}
    return;
  }
  if(m.t==='megaGuide879'){
    try{
      if(!self.PCMegaShinyGuide630)importScripts((self.__PCP_BASE||'')+'mega-shiny-guide630.js');
      const dir=m.base||((self.__PCP_BASE||'')+'data/');
      const [,guides]=await Promise.all([ensure(dir,false,true),fetchJson(dir+'guides.json')]);
      loadedData874.guides=guides;
      const plan=PCMegaShinyGuide630.analyze(m.bid,m.snap,loadedData874,PCC,m.options);
      postMessage({t:m.t,plan});
    }catch(err){swallowWorker('mega.guide',err);postMessage({t:m.t,plan:null})}
    return;
  }
  if(m.t==='bossSizes667'){
    try{
      await ensure((self.__PCP_BASE||'')+'data/',false,true);
      const {bid,tier,chroma,team,night,weather}=m;
      PCC.setTiers(null,undefined,m);
      if(!PCC.canBossSizes667(bid,tier)||!PCC.setBattleMode(bid,tier,chroma))throw Error('mode');
      const sh={night,weather:{[bid]:weather},bonus:p=>p.bonus667||0};
      const result=PCC.bossSizes667(bid,team,sh,count=>postMessage({t:'sizeProgress667',count}));
      postMessage({t:'sizeResult667',result});
    }catch(err){swallowWorker('boss.sizes',err);postMessage({t:'sizeResult667',result:null})}
    return;
  }
  if(m.t==='options521'){
    try{
      if(!PCP.wildOptions521)importScripts((self.__PCP_BASE||'')+'wild-options.js');
      const [w,sp,cap]=await Promise.all(['wild','species','capture'].map(n=>fetchJson((self.__PCP_BASE||'')+'data/'+n+'.json')));
      postMessage(PCP.wildOptions521(m.snap,w,sp,null,cap,m.options));
    }catch(_){postMessage({rows:[],why:'missing'})}
    return;
  }
  if(m.t==='wildFind842'){
    try{
      const [w,sp,cap,evo]=await Promise.all(['wild','species','capture','evo'].map(n=>fetchJson((self.__PCP_BASE||'')+'data/'+n+'.json')));
      postMessage(PCP.wildFind842(m.snap,w,sp,null,cap,evo,m.queue,m.options));
    }catch(err){swallowWorker('wild.find',err);postMessage({rows:[],why:'预测资料未载入，请重试'})}
    return;
  }
  if(m.t==='ordinary506'){
    try{
      const [w,sp,cap]=await Promise.all(['wild','species','capture'].map(n=>fetchJson((self.__PCP_BASE||'')+'data/'+n+'.json')));
      postMessage(PCP.ordinaryPlan506(m.snap,w,sp,null,cap,m.queue,m.options));
    }catch(_){postMessage({rows:[],why:'预测资料未就绪，请重试'})}
    return;
  }
  // Compare the current editor's loan offers without adding them to the player's box.
  if(m.t==='friends472'){
    const prevRun582=RUN_MS,prevSleep582=SLEEP_MS,reqId582=m.reqId582;
    const reply582=payload=>postMessage(reqId582!=null?{...payload,reqId582}:payload);
    try{
      // User is actively waiting on an open picker: avoid background 8ms/20ms phone throttle!
      RUN_MS=120;SLEEP_MS=1;
      await ensure(m.base,false,true);
      const story709=m.kind==='league'?await fetchJson(m.base+'story.json'):null;
      if(m.kind==='daily'&&!self.PCMega417)importScripts((self.__PCP_BASE||'')+'raid417.js');
      const ready709=startPicker709(m,reply582);
      const dl582=Number.isFinite(ready709)?ready709:Date.now()+14000;
      PCJ.setDeadline?.(dl582);
      const s=m.snap,bid=+m.bid,blocked=new Set(m.locked||[]);
      const priority=new Set(m.priorityFriends?.groups||[]);
      const lockedOffers=priority.size?m.offers.filter(o=>priority.has(o.group)):[];
      const only=priority.size&&m.priorityFriends.mode==='only';
      const offers=only?lockedOffers:m.offers;
      const usePriority=(normal,pick)=>{
        if(!pick?.team?.some(u=>lockedOffers.some(o=>String(o.u)===String(u))))return normal;
        // The priority allowance still applies to non-perfect teams and
        // other modes. For bosses a perfect team cannot lose a win for it.
        if(m.kind==='boss'&&normal.win===1&&pick.win!==1)return normal;
        return pick.win>=.95||pick.win>=normal.win-.02?{...pick,priorityFriend633:true}:normal;
      };
      const own=(m.kind==='boss'&&PCC.isZoneBoss671(bid)?PCC.bossRoster670(s,bid).pool:PCC.raidPool417(s)).filter(x=>!blocked.has(String(x.u)));
      let result;
      if(m.kind==='daily'){
        const ids=PCC.dailyPair(s,bid,blocked)?.team;
        const by=new Map(own.map(x=>[String(x.u),x]));
        const pair=ids?.map(u=>by.get(String(u)));
        if(!pair?.every(Boolean))throw Error('缺少自有成员');
        const friends=PCMega417.friends472(s,bid,pair,offers,{npcs:m.npcs||[],roster:own,priorityFriends:m.priorityFriends});
        if(!friends)throw Error('好友状态未确认');
        result={...friends,team:friends.own.concat(friends.team)};
      }else if(m.kind==='league'){
        const gyms=story709.chapters.filter(c=>c.league&&c.reg===m.region).flatMap(c=>c.gyms);
        if(s.league89?.active||!(m.tier>=1&&m.tier<=5))throw Error('联盟进度已变化');
        const view={...s,mons:s.mons.filter(x=>!blocked.has(String(x.u)))};
        const solve=list=>PCC.league89(view,gyms,m.tier,m.region,list);
        result=solve(offers);
        if(!only&&lockedOffers.length&&result)result=usePriority(result,solve(lockedOffers));
      }else if(m.kind==='boss'){
        PCC.setTiers(s);
        const mode575=m.mode575&&Number.isInteger(m.mode575.tier)?m.mode575:null;
        if(m.normal){if(!PCC.setBattleMode(bid,0,false))throw Error('难度未确认')}
        else if(mode575)PCC.setBattleMode(bid,mode575.tier,!!mode575.chroma);
        const rule=m.rule,sh=PCC.shinyCtx(s);
        // A preference restricts new loans. An already held, verified guest
        // must still be scored with its actual team, even after a filter change.
        const rows=new Map(own.concat(offers).map(x=>[String(x.u),x]));
        if(only)for(const guest of m.offers){
          if(guest.selected&&guest.borrowed&&!rows.has(String(guest.u)))rows.set(String(guest.u),guest);
        }
        const current=m.current.map(u=>rows.get(String(u)));
        const ready=current.length===6&&current.every(Boolean)&&current.filter(x=>x.borrowed).length<=1&&PCC.teamLegal(current,rule);
        const eligibleBase=ids=>ids.length===6&&ids.every(u=>{
          const row=rows.get(String(u));return row&&!row.borrowed;
        })&&PCC.teamLegal(ids.map(u=>rows.get(String(u))),rule);
        let base=m.team||[];
        let unifiedReplay582=null,tempoReady647=!!m.tempo647;
        // In a zone with only five eligible owners there is no other group
        // to search. Keep the five visible slots in place when adding a guest.
        if(own.length===5&&PCC.isZoneBoss671(bid)&&PCC.teamLegal(own,rule)){
          const shown=current.length===5&&current.every(x=>x&&!x.borrowed)&&PCC.teamLegal(current,rule);
          base=(shown?current:own).map(x=>x.u);
        }else if(!eligibleBase(base)){
          const job560={k:'boss',bid,size:6,rule,...(rule?.elite?{elite:1}:{}),...(mode575?{mode575}:{}),noUps:1};
          const unified560=PCJ.run(job560,PCC.availableBoss496(s,own,bid),m.ver||'unified560');
          PCC.setTiers(s);
          if(m.normal){if(!PCC.setBattleMode(bid,0,false))throw Error('难度未确认')}
          else if(mode575)PCC.setBattleMode(bid,mode575.tier,!!mode575.chroma);
          base=unified560?.team&&eligibleBase(unified560.team)?
            unified560.team:PCC.bossPlan(bid,own,sh,6,rule)?.team?.map(x=>x.u)||[];
          tempoReady647=!!(unified560?.tempo647&&!unified560.tempo647.limited&&!unified560.quick);
          if(unified560?.team?.length===6&&unified560.team.every((u,i)=>String(u)===String(base[i]))&&
             unified560.trial?.n===4000&&Array.isArray(unified560.streams)&&unified560.streams.length===2&&
             Array.isArray(unified560.stepStreams)&&unified560.stepStreams.length===2){
            unifiedReplay582={win:unified560.win,trial:unified560.trial,streams:unified560.streams,stepStreams:unified560.stepStreams,samples:4000};
          }
        }
        // A picker can arrive with six selected members before the full plan.
        // Improve the actual base before evaluating loans, so we never pair the
        // speed of a hypothetical team with another team's six identifiers.
        if(!m.capture&&!tempoReady647&&PCC.bossSeed647&&base.length===6&&Date.now()<dl582){
          const start=base.map(u=>rows.get(String(u)));
          if(start.every(mon=>mon&&!mon.borrowed)&&PCC.teamLegal(start,rule)){
            const r=PCC.bossWin(bid,start,sh,2000,null,1,999);
            const seed=PCC.bossSeed647(bid,sh,rule,start,r,ready?current:null);
            if(PCC.bossPerfect514(seed.result,2000)){
              const fast=PCC.raidTempo(bid,own,sh,rule,seed.team,seed.result);
              const ids=fast.team.map(x=>x.u);
              if(ids.some((u,i)=>String(u)!==String(base[i])))unifiedReplay582=null;
              base=ids;
            }
          }
        }
        const replayMemo582=new Map(),replayKey=uids=>JSON.stringify(uids.map(String));
        const replayOnce582=(uids,teamObjs)=>{
          const rk=replayKey(uids);
          if(replayMemo582.has(rk))return replayMemo582.get(rk);
          const rr=PCC.raidReplay91(bid,teamObjs,sh);
          replayMemo582.set(rk,rr);
          return rr;
        };
        if(unifiedReplay582)replayMemo582.set(replayKey(base),unifiedReplay582);
        const baseTeam560=base.length===6&&base.every(u=>rows.has(String(u)))?base.map(u=>rows.get(String(u))):null;
        if(baseTeam560&&!PCC.teamLegal(baseTeam560,rule))return reply582({reason:'invalid-team',error:'自有队已变化'});
        const baseReplay560=baseTeam560?replayOnce582(base,baseTeam560):null;
        const currentReplay=ready?replayOnce582(m.current,current):null;
        const unbeaten=PCC.bossPerfect514?.(baseReplay560,4000)||PCC.bossPerfect514?.(currentReplay,4000);
        // Reuse only within this request. The preferred subset has the
        // same opponent, stats, ordered IDs and simulation seeds.
        const screenMemo=lockedOffers.length&&!only?new Map():null;
        let limited676=false;
        const canReplay=ids=>Date.now()<dl582-900||replayMemo582.has(replayKey(ids));
        function compareLoans(list,priorityOnly=false){
          const pace=list.length?{teams:[],limited:false,screenMemo}:null;
          const pick=PCC.friends472(bid,own,list,sh,rule,base,dl582,pace);
          if(!pick||!pace)return pick;
          limited676||=pace.limited;
          // A loan can create the first perfect team, including when only
          // five owned members are available. Keep the win-first path for
          // ordinary challengers, but never promote a short perfect score.
          // The quick ranking has no vote in the final time. Compare every
          // qualified challenger to the same real teams, not the last winner.
          let best=null,mostWins=null;
          for(const row of pace.teams.sort((a,b)=>a.steps-b.steps)){
            if(!canReplay(row.team)){limited676=true;continue}
            const team=row.team.map(u=>rows.get(String(u)));
            if(!team.every(Boolean)||!PCC.teamLegal(team,rule))continue;
            const rr=replayOnce582(row.team,team);
            if(!PCC.bossPerfect514(rr,4000)){
              if(!unbeaten&&(!mostWins||rr.win>mostWins.win))
                mostWins={team:row.team,borrowed:row.borrowed,win:rr.win,trial:rr.trial};
              continue;
            }
            if(!priorityOnly){
              if(PCC.bossPerfect514(baseReplay560,4000)&&!PCC.bossUpgrade514(rr,baseReplay560))continue;
              if(ready&&(!PCC.bossUpgrade514(rr,currentReplay)||row.team.every(u=>m.current.includes(String(u)))))continue;
            }
            if(!best||rr.trial.meanWinSteps<best.trial.meanWinSteps)
              best={team:row.team,borrowed:row.borrowed,win:rr.win,trial:rr.trial};
          }
          // Never hand an unconfirmed short-sample winner to the picker.
          if(best)return {...pick,...best};
          if(!unbeaten){
            if(mostWins)return {...pick,...mostWins};
            if(pick.borrowed!=null&&!canReplay(pick.team)){limited676=true;return null}
            return pick;
          }
          const fallback=baseReplay560||currentReplay;
          return {...pick,team:(baseReplay560?base:m.current).slice(),borrowed:null,win:fallback.win,trial:fallback.trial};
        }
        result=compareLoans(offers);
        if(limited676&&result?.team?.length!==6){
          const fallback=currentReplay||baseReplay560;
          if(!fallback){reply582({error:'借宠还没比完',limited676:true});return}
          result={team:(currentReplay?m.current:base).slice(),borrowed:null,win:fallback.win,trial:fallback.trial};
        }
        if(result?.team?.length!==6){
          if(!currentReplay||currentReplay.invalid||currentReplay.trial?.n!==4000)
            return reply582({reason:'short-team',error:'可上场成员不足'});
          // No legal replacement for a complete team. In particular, five
          // owners and a held loan require no sixth owner to stay in place.
          result={team:m.current.slice(),borrowed:null,win:currentReplay.win,trial:currentReplay.trial};
        }
        const zi575=PCC.zoneInfo(bid);
        if(zi575)result.mode575={tier:zi575.tier||0,chroma:!!zi575.chroma};
        if(baseReplay560){
          result.ownedWin560=baseReplay560.win;
          result.ownedTrial560=baseReplay560.trial;
        }
        const candTeam560=result.team.map(u=>rows.get(String(u)));
        const candHasBorrow560=candTeam560.some(m=>m?.borrowed);
        let nextReplay560=null;
        if(candHasBorrow560){
          nextReplay560=replayOnce582(result.team,candTeam560);
          const beatsOwned560=!baseReplay560||nextReplay560.win>baseReplay560.win&&nextReplay560.streams?.every((w,i)=>w>=baseReplay560.streams[i])||
            PCC.bossUpgrade514(nextReplay560,baseReplay560);
          if(!beatsOwned560){
            Object.assign(result,{team:base.slice(),borrowed:null,win:baseReplay560.win,trial:baseReplay560.trial});
            nextReplay560=baseReplay560;
          }else{
            result.win=nextReplay560.win;result.trial=nextReplay560.trial;
          }
        }else if(baseReplay560&&result.team.every((u,i)=>String(u)===String(base[i]))){
          result.win=baseReplay560.win;result.trial=baseReplay560.trial;nextReplay560=baseReplay560;
        }
        // Retain a complete lineup unless both independent streams improve.
        if(ready){
          const keep=()=>Object.assign(result,{team:m.current,retained:true,borrowed:null,
            win:result.currentWin??(result.team.every(u=>m.current.includes(String(u)))?result.win:null)});
          const hasBorrow=result.team.some(u=>rows.get(String(u))?.borrowed);
          if(m.capture&&!hasBorrow||result.team.every(u=>m.current.includes(String(u)))){
            const old=replayOnce582(m.current,current);
            result.currentWin=old.win;result.currentTrial=old.trial;
            result.win=old.win;result.trial=old.trial;
            keep();
          }else{
            const old=replayOnce582(m.current,current);
            const next=replayOnce582(result.team,result.team.map(u=>rows.get(String(u))));
            result.currentWin=old.win;result.win=next.win;
            result.currentTrial=old.trial;result.trial=next.trial;
            if(!PCC.bossUpgrade514(next,old)){keep();result.trial=old.trial}
          }
        }
        // A verified points opportunity is a separate, user-confirmed choice.
        // Its extra simulations must never invalidate the normal comparison.
        const voluntary746=m.normal&&!m.capture&&!mode575?.tier&&!mode575?.chroma&&lockedOffers.length&&
          m.friend746?.zone===PCC.bossZone(bid)&&PCC.bossStage('boss|'+bid+'|6|e',s)===bid+':normal'&&!s.cur?.again;
        if(voluntary746){
          if(!limited676&&Date.now()<dl582-900)try{
            const extra=PCC.friendTeam746(bid,base.map(u=>rows.get(String(u))),lockedOffers,rule,m.friend746,
              result.team,replayOnce582,canReplay);
            if(extra)result.friend746=extra;
          }catch(e){swallowWorker('worker.replay',e)}
        }else if(!only&&lockedOffers.length&&Date.now()<dl582-900){
          const pick=compareLoans(lockedOffers,true);
          if(pick?.team?.length===6&&pick.team.some(u=>priority.has(rows.get(String(u))?.group))){
            const team=pick.team.map(u=>rows.get(String(u)));
            if(team.every(Boolean)&&PCC.teamLegal(team,rule)){
              const replay=replayOnce582(pick.team,team);
              const regular=result.win===1?replayOnce582(result.team,result.team.map(u=>rows.get(String(u)))):null;
              const tie=regular&&replay.win===1&&PCC.bossPerfect514?.(regular,4000)&&PCC.bossPerfect514?.(replay,4000)&&
                regular.stepStreams?.every((v,i)=>v===replay.stepStreams?.[i]);
              const preservesCurrent=!ready||pick.team.every((u,i)=>String(u)===String(m.current[i]))||
                PCC.bossUpgrade514(replay,currentReplay);
              if(preservesCurrent&&Number.isFinite(replay?.win)&&(!regular||tie||PCC.bossUpgrade514(replay,regular))){
                result=usePriority(result,{...result,...pick,win:replay.win,trial:replay.trial,
                  retained:ready&&pick.team.every((u,i)=>String(u)===String(m.current[i]))});
              }
            }
          }
        }else if(!only&&lockedOffers.length)limited676=true;
        if(limited676)result.limited676=true;
      }
      if(!result)throw Error('未完成好友对比');
      reply582({result});
    }catch(e){reply582({error:e?.message||'未完成好友对比'})}
    finally{RUN_MS=prevRun582;SLEEP_MS=prevSleep582;PCJ.setDeadline?.(0)}
    return;
  }
  if(m.t==='compare91'){
    const reply=payload=>postMessage(m.reqId582!=null?{...payload,reqId582:m.reqId582}:payload);
    try{
      await ensure(m.base,false,true);
      const s=m.snap,sh=PCC.shinyCtx(s),by=PCC.isZoneBoss671(m.bid)?PCC.bossRoster670(s,m.bid).byUid:
        new Map(PCC.raidPool417(s).map(x=>[String(x.u),x]));
      PCC.setTiers(s);
      if(m.normal){if(!PCC.setBattleMode(+m.bid,0,false))throw Error('无法核对普通战斗')}
      else if(m.mode575&&Number.isInteger(m.mode575.tier))PCC.setBattleMode(+m.bid,m.mode575.tier,!!m.mode575.chroma);
      const evaluate=ids=>{
        const team=ids.map(u=>ids===m.plan&&m.guest?.borrowed&&m.guest.u===u&&String(u).startsWith('lend440-')?m.guest:by.get(String(u)));
        if(ids.length!==6||new Set(team).size!==6||team.some(x=>!x)||m.rule&&!PCC.teamLegal(team,m.rule))throw Error('队伍已变化');
        return PCC.raidReplay91(m.bid,team,sh);
      };
      const a=evaluate(m.current),same=m.plan.length===6&&m.plan.every((u,i)=>String(u)===String(m.current[i]));
      const b=same?a:evaluate(m.plan),current=a.win,plan=b.win;
      reply({result:{current,plan,currentTrial:a.trial,planTrial:b.trial,upgrade:!same&&PCC.bossUpgrade514(b,a)}});
    }catch(e){reply({error:e.message})}
    return;
  }
  if(m.t==='elite876'){
    try{
      if(m.snap){
        await ensure(m.base,false,true);
        snapshot=m.snap;
        PCC.setTiers(snapshot);
        eliteSh876=PCC.shinyCtx(snapshot);
      }
      const result=PCC.eliteTrial876(snapshot,m.cell,m.n,m.gyms,eliteSh876);
      postMessage({key:m.cell.key,result});
    }catch(e){postMessage({key:m.cell.key,error:e.message||'本关未算完'})}
    return;
  }
  if(m.t==='league89'){
    try{await ensure(m.base,false,true);postMessage({result:PCC.league89(m.snap,m.gyms,m.tier,m.region)})}
    catch(e){postMessage({error:e.message||'无法模拟联盟'})}
    return;
  }
  if(m.t==='market72'){
    try{
      const data=marketData72??=Object.fromEntries(await Promise.all(['species','evo','breed','wild','capture'].map(async k=>[k,await fetchJson(m.base+k+'.json')])));
      const raw=JSON.parse(m.raw);
      raw.client640=m.client640===true;
      raw.client641=m.client641===true;
      if(raw.client640&&!data.market221)data.market221=await fetchJson(m.base+'market221.json');
      data.pace8=m.ms;postMessage({t:'market72',report:PCP.tradeReport72(raw,data,m.now)});
    }catch(_){postMessage({t:'market72',report:null})}
    return;
  }
  if(m.t==='seven'){
    try{postMessage({t:'sevenDone',result:await runSeven(m)})}
    catch(e){postMessage({t:'fail',err:e.message})}
    return;
  }
  if(m.t==='skillAudit'){
    try{await ensure(m.base,!!m.spec.biome,!!m.spec.status93&&!m.spec.biome);postMessage({t:'skillResult',res:m.spec.compareMissing?PCJ.compareMissing(m.spec):PCC.skillAudit(m.spec)})}
    catch(_){postMessage({t:'fail'})}
    return;
  }
  if(m.t==='warm566'){try{await ensure(m.base,true,false,false,0);postMessage({t:'warmed566'})}catch(_){swallowWorker('worker.warm',_)}return}
  if(!['run','bossEval'].includes(m.t))return;
  if(m.t==='bossEval'){
    try{
      await ensure(m.base,false,true);
      const res=PCC.bossEval671(m.snap,m.bid,m.uids,m.mode);
      postMessage(res.err?{t:'fail',err:res.err}:{t:'evalDone',res});
    }catch(err){postMessage({t:'fail',err:String(err&&err.message||err)})}
    return;
  }
  if(m.gen<cancelGen){postMessage({t:"idle",id:m.id,gen:m.gen});return}
  try{await ensure(m.base,m.jobs?.every(j=>j.job.k==='ugPicker'||j.job.k==='ugday'&&j.job.routeOnly||j.job.k==='cur'),m.jobs?.every(j=>j.job.k.startsWith('boss')),m.jobs?.some(j=>j.job.fixed252||j.job.fixedOnly252),m.gen);// A cancelled fetch can finish after the next account has supplied its snapshot.
    if(m.gen<cancelGen){postMessage({t:'idle',id:m.id,gen:m.gen});return}
    if(m.snap){snapshot=m.snap;PCP.trainingSnapshot874(snapshot);frame212={snapshot}}
    if(!snapshot)throw new Error('missing snapshot');
    // Neither the pickup path nor an ordinary fight needs the training
    // catalog. Attach it once to the active data generation when requested.
    const study874=(snapshot.client640||snapshot.under?.rules640)&&m.jobs.some(j=>j.job.k==='ugult'||j.job.scope==='ug');
    if(study874&&!loadedData874.endgame565){
      const data=loadedData874,eg=await fetchJson(m.base+'endgame565.json',true);
      if(m.gen<cancelGen||data!==loadedData874){postMessage({t:'idle',id:m.id,gen:m.gen});return}
      if(eg){data.endgame565=eg;PCC.setData({endgame565:eg})}
    }
    if(m.budgetMs709)m.deadline=startPicker709(m,payload=>postMessage({...payload,id:m.id,gen:m.gen}));
    phone=m.profile?m.profile==='phone':MOBILE;curGen=m.gen;
    for(const j of m.jobs){if(m.gen<cancelGen)break;curTag=j.tag;calls=0;started=last=Date.now();lastPost=0;const jobStart=self.performance?.now()??Date.now();
      const priority=j.job.k==='ugPicker'||j.job.k==='story'||j.job.k==='ug'||j.job.k==='ugday'||j.job.k==='cur'||j.job.k==='ugult'||j.job.scope==='ug'||j.job.goal?.startsWith('ug:');
      RUN_MS=m.background?12:j.job.k==='ugPicker'?120:priority?32:phone?18:40;
      SLEEP_MS=m.background?5:priority?1:phone?2:1;
      nightPaced689=!!(m.background&&j.job.k==='ugday'&&j.job.routeOnly&&j.job.planAt689);
      nightRest843=m.nightRest843===19?19:9;
      nightWait689=0;
      const room=Math.max(1,(m.deadline||started+28500)-started-700);
      // Raid verification includes independent full replays. Share the same
      // overall deadline without treating those as cheap roster lookups.
      const replay=j.job.k==='boss'&&PCJ.MEGA_RAID_IDS?.includes(+j.job.bid);
      const share=priority?room:Math.max(replay?2200:1000,room/Math.max(1,m.remaining||1));
      PCJ.setDeadline?.(started+Math.min(room,share));
      PCC.ugStage(0,1,j.job.k==='ug'?60:j.expected||300);
      routeStage689=null;
      PCC.ugRouteStage689=j.job.k==='ugday'&&j.job.routeOnly?routeProgress689:null;
      PCC.storyPreview=j.job.k==='story'&&!m.background?
        preview=>postMessage({t:'storyPreview',tag:j.tag,gen:m.gen,preview}):null;
      let res;try{
        if(j.job.k==='boss'&&j.job.size===10&&typeof PCB==='undefined')
          importScripts((self.__PCP_BASE||'')+'bloc.js');
        if(study874&&(j.job.k==='ugult'||j.job.scope==='ug')&&!PCJ.ugStudy874(snapshot,j.job.mode))
          throw Error('地下培养表未能读取，请重试');
        res=PCJ.run(j.job,snapshot,m.ver,frame212);
      }catch(err){res={err:String(err&&err.message||err)}}
      finally{PCC.ugRouteStage689=null}
      if(m.gen<cancelGen)break;
      postMessage({t:'done',key:j.key,tag:j.tag,res,gen:m.gen,calls,elapsed:(self.performance?.now()??Date.now())-jobStart,th:!!ia,
        ...(nightPaced689?{waited689:nightWait689}:{})})}
    postMessage({t:'idle',id:m.id,gen:m.gen})}catch(err){postMessage({t:'fail',id:m.id,err:String(err&&err.message||err)})}};

// Use the bundled battle sandbox only for final story candidates, never for
// the full box scan. This worker has no access to a running game or its save.
function verifyStory(target,snap,mons,levels,autoSwitch,gate,holdout=null,checkpoint=null){
  if(typeof giantEngine==='undefined')importScripts((self.__PCP_BASE||'')+'giant-engine.js');
  const {Game,Adventure,CONFIG,STORY,WEATHER}=giantEngine;
  PCC.ugStage?.(.65,.99,10);PCC.tick?.();
  const ch=+target.ch;
  const gym=STORY.CHAPTERS[ch]?.steps.find(x=>x.kind==='gym'&&x.leader===target.leader);
  if(!gym||JSON.stringify(STORY.gymTeam(ch,gym))!==JSON.stringify(target.team))return null;
  const team=mons.map(m=>m.u);
  const original=Math.random;
  const fixed=Number.isSafeInteger(holdout?.n)&&holdout.n>0;
  let n=fixed?holdout.n:100,need=Math.ceil(gate*n);
  const offset=fixed?holdout.offset:0;
  let firstWins=0;
  let wins=0;
  const base=Object.assign(Game.freshState(),{trainer:{id:'planner',since:1},team,road:team.slice(),
    autoSwitch,items:{},buffs:{},wildN:0,roam:{at:{},caught:[]},
    mons:mons.map((m,i)=>({uid:m.u,id:m.i,level:levels[i],rank:m.r||0,shiny:!!m.s,
      taste:m.taste,ban:m.b,xp:0})),
    adv:{chapter:ch,unlocked:ch,badges:snap.story?.badges||[],node:0,
      nodes:[{type:'gym',gym,name:gym.name,ch,bg:gym.bg}],battle:null,capture:{},speed:4,
      loops:[],paused:false,kept:{},layout:6,runs:0,paidLeaders:{},gifts:{}}});
  for(const id of snap.dexCaught||[])base.dex[id]={caught:1};
  for(const id of snap.dexShiny||[])base.dex[id]={caught:1,shiny:true};
  // In this gym sandbox every dex entry is flat. Rebuild independent objects
  // per trial without traversing hundreds of identical records via structuredClone.
  const dex=Object.entries(base.dex);
  base.dex={};
  WEATHER.force('clear');
  // Only reuse constants within this candidate. Never share HP, dice, stages
  // or status. A win may change badges after the last attack.
  const originalCap=STORY.levelCap;
  const previous=Game.pcpReplay123;
  Game.pcpReplay123={objects:new WeakMap(),ids:new Map(),table:[]};
  // This node has a fixed clear weather throughout the replay.
  const damage=WEATHER.damageMult,mults=Object.create(null);
  WEATHER.damageMult=function(node,type){
    if(node?.type!=='gym'||node.weatherDamage)return damage.call(this,node,type);
    return mults[type]??=damage.call(this,node,type);
  };
  // A replay creates new monster objects each trial. Cache only within one
  // monster, invalidating on level changes. Damage, status and dice remain live.
  const max=Game.maxHp,cur=Game.curHp,mins=Game.minPower;
  const hp=new WeakMap(),minimum=Object.create(null);
  Game.maxHp=function(m){
    const row=hp.get(m);
    if(row&&row.level===m.level&&row.id===m.id&&row.mult===m.statMult&&row.boost===m.hpMult&&row.rank===m.rank&&row.shiny===m.shiny)return row.value;
    const value=max.call(this,m);
    hp.set(m,{level:m.level,id:m.id,mult:m.statMult,boost:m.hpMult,rank:m.rank,shiny:m.shiny,value});
    return value;
  };
  Game.curHp=function(m){
    const limit=Game.maxHp(m);
    return m.hp==null?limit:Math.min(m.hp,limit);
  };
  Game.minPower=function(id){return minimum[id]??=mins.call(this,id)};
  const originalStats=Game.statsOf,originalLearn=Game.learnOf,originalAcc=Game.moveAcc;
  const partyLearn176=new Map();
  const stats=new WeakMap(),moves=new WeakMap(),acc=[Object.create(null),Object.create(null)];
  Game.statsOf=function(m){
    const row=stats.get(m);
    if(row&&row.level===m.level&&row.id===m.id&&row.mult===m.statMult&&row.rank===m.rank&&row.taste===m.taste&&row.shiny===m.shiny)return row.value;
    const value=originalStats.call(this,m);
    stats.set(m,{level:m.level,id:m.id,mult:m.statMult,rank:m.rank,taste:m.taste,shiny:m.shiny,value});
    return value;
  };
  Game.learnOf=function(m){
    const row=moves.get(m);
    if(row&&row.level===m.level&&row.id===m.id&&row.ban===m.ban)return row.value;
    // Every combat caller in this engine discards moves above the current level.
    const baseMon=partyLearn176.get(m.uid);
    const reusable=baseMon&&m.id===baseMon.id&&m.level===baseMon.lv&&m.ban===baseMon.ban&&m.learn===baseMon.learn;
    const value=reusable?baseMon.value:originalLearn.call(this,m).filter(x=>x[0]<=m.level);
    if(!baseMon&&m.uid!=null&&!m.ban&&!m.learn)partyLearn176.set(m.uid,{id:m.id,lv:m.level,ban:m.ban,learn:m.learn,value});
    moves.set(m,{id:m.id,level:m.level,ban:m.ban,value});
    return value;
  };
  Game.moveAcc=function(id,m){
    return acc[m?.learn?1:0][id]??=originalAcc.call(this,id,m);
  };
  const caps=new Map(),power=Game.movePower,normal=Object.create(null),special=Object.create(null);
  Game.movePower=function(id,m){
    const table=m?.learn?special:normal;
    return table[id]??=power.call(this,id,m);
  };
  STORY.levelCap=function(adv){
    // In one replay only the same leader can add a badge, at victory.
    const key=(adv?.unlocked||0)*1024+(adv?.badges?.length||0);
    if(!caps.has(key))caps.set(key,originalCap.call(this,adv));
    return caps.get(key);
  };
  try{
    for(let i=0;i<n;i++){
      if((i&7)===0)checkpoint?.();
      const state=structuredClone(base);
      for(const [id,entry] of dex)state.dex[id]={...entry};
      state._party=new Map(state.mons.map(m=>[m.uid,m]));
      const won=Game.sandbox(state,()=>{
        const roll=offset+i+(!fixed&&i>=300?40000:0);
        Math.random=Game.awayDice(15000+roll);
        Game.setDice(Game.awayDice(roll+1));Game.healTeam();
        for(let step=0;step<1600;step++){
          const events=Adventure.step();Adventure.addTime(Math.max(CONFIG.STEP_MS,CONFIG.ACTION_MS));
          if(!step&&state.adv.battle?.kind!=='gym')return null;
          if(events.some(e=>e.type==='victory'))return true;
          if(events.some(e=>e.type==='defeat'))return false;
        }
        return null;
      });
      if(won==null)return null;
      if(won)wins++;
      if(!fixed){
        if(i===47&&wins>=46&&gate<=.86)return {win:wins/48,n:48,early:true};
        // Do not reject a 100-run sample before it can expand. For narrow
        // passes recheck with a second stream, subject to the same time budget.
        if(i===99&&wins<92){n=300;need=Math.ceil(gate*n)}
        if(i===299&&wins>=need&&wins<270){firstWins=wins;n=400;need=Math.ceil(gate*n)}
        if(n>=300&&wins+n-i-1<need||i<99&&wins+100-i-1<65)return {failed:true};
        if(i===399&&wins-firstWins<Math.ceil((gate-.04)*100))return {failed:true};
      }
      if(i%8===7)PCC.tick();
    }
    return {win:wins/n,n};
  }finally{
    if(previous===undefined)delete Game.pcpReplay123;else Game.pcpReplay123=previous;
    Game.maxHp=max;Game.curHp=cur;Game.minPower=mins;
    Game.statsOf=originalStats;Game.learnOf=originalLearn;Game.moveAcc=originalAcc;
    STORY.levelCap=originalCap;WEATHER.damageMult=damage;Game.movePower=power;Math.random=original;Game.setDice(null)}
}
PCC.verifyStory=verifyStory;
// Planner-only batch. Progress checkpoints are whole fights, never estimates
// for unprocessed chapters. A resume reconstructs training and order by UID.
// Rank legal fixed parties by the weakest matchup, using a separate
// stream for the final check. Levels are goals, never written to the game.
function leaguePick7(s,targets,pool,auto,gate,until){
  const sh=PCC.shinyCtx(s);
  const peak=Math.min(100,Math.max(...targets.flatMap(t=>t.team.map(x=>x[1])))+3);
  const candidates=pool.map(x=>({...x,l:Math.max(x.l,peak)}));
  const strength=new Map(candidates.map(x=>{
    const u=PCC.storyUnit(x,sh);
    return [x.u,u?u.off*Math.sqrt(u.bulk)*(1+u.spe/500):0];
  }));
  const ranked=candidates.sort((a,b)=>strength.get(b.u)-strength.get(a.u));
  const teams=[];
  function add(team){
    if(team.length&&PCC.teamLegal(team,PCC.BOSSRULE.plain))teams.push(team);
  }
  const final=targets.at(-1),power=+final.power||1;
  const foes=final.team.map(([i,l],j)=>({i,l,u:'opponent'+j,r:0,s:0}));
  const opt={hpMult:1.3*power*Math.pow(Math.max(1,6/foes.length),.7),dmgMult:1.3*power,power,double:!!final.double,autoSwitch:auto};
  const counter=PCC.storyBestTeam(foes,candidates,sh,opt,[],new Map(),new Map(),240).team;
  add(counter);
  for(const diversity of [true,false]){
    const team=[],seen=new Set();
    for(const m of ranked){
      const types=PCC.storyUnit(m,sh)?.types||[];
      if(diversity&&types.every(t=>seen.has(t)))continue;
      if(!PCC.teamLegal([...team,m],PCC.BOSSRULE.plain))continue;
      team.push(m);types.forEach(t=>seen.add(t));if(team.length===6)break;
    }
    if(team.length===6){
      add(team);add(team.slice(1).concat(team[0]));
      const mix=counter.slice(0,3);
      for(const mon of team)if(mix.length<6&&!mix.includes(mon)&&PCC.teamLegal([...mix,mon],PCC.BOSSRULE.plain))mix.push(mon);
      if(mix.length===6)add(mix);
    }
  }
  let best,score=-1;
  for(let i=0;i<teams.length;i++){
    if(Date.now()>until-1700&&best)break;
    const team=teams[i];
    if(!team)break;
    let min=1,sum=0;
    for(const t of targets.slice().reverse()){
      const state={...s,story:{...s.story,chapter:t.ch,unlocked:t.ch,badges:t.badges}};
      const levels=team.map(m=>Math.max(pool.find(x=>x.u===m.u).l,Math.min(m.l,PCC.storyCap(state))));
      const w=verifyStory(t,state,team,levels,auto,gate,{n:24,offset:67200})?.win||0;
      min=Math.min(w,min);sum+=w;
      if(min+.01<score)break;
    }
    if(min+sum/targets.length/100>score){score=min+sum/targets.length/100;best=team}
    if(min>=Math.min(1,gate+.12))break;
  }
  return best;
}

async function runSeven(m){
  const until=Date.now()+25800;
  if(m.kind==='flash'){
    const [W,sp,cap,bloc]=await Promise.all(['wild','species','capture','bloc'].map(k=>fetchJson(m.base+k+'.json')));
    return PCP.flashPlan(m.snap,W,sp,null,cap,m.queue,m.mode,Date.now(),20,m.eggs,bloc.sp);
  }
  await ensure(m.base);
  let s=structuredClone(m.snap);
  PCC.tick=()=>{if(Date.now()>=until)throw Error('budget')};
  PCJ.setLate();
  const roster=PCC.storyRoster(s);
  const known=new Map(roster.pool.map(x=>[x.u,x]));
  const gate=m.gate||.8;
  if(m.kind==='duel'){
    const t=m.team.map((u,i)=>({...known.get(u),l:m.levels[i]}));
    if(!t.every(x=>x.u)||!PCC.teamLegal(t,PCC.BOSSRULE.plain))throw Error('队伍已变化');
    const trials=[];
    const cutoff8=Date.now()+13500;
    order8:for(let j=0;j<t.length;j++)for(const auto of [true,false]){
      if(trials.length&&Date.now()>cutoff8)break order8;
      const team=t.slice(j).concat(t.slice(0,j));
      const r=verifyStory(m.target,s,team,team.map(x=>x.l),auto,gate,{n:120,offset:801001});
      if(r)trials.push({auto,ids:team.map(x=>x.i),n:r.n,win:r.win});
    }
    return {trials:trials.sort((a,b)=>b.win-a.win)};
  }
  const rows=m.rows||[],advance=(r)=>{
    if(!r.pass)return;
    s.team=r.members.map(x=>x.u);
    for(const x of r.members){
      const a=known.get(x.u);
      if(!a||x.i!==a.i)throw Error('成员已变化');
      if(x.l>a.l){a.l=x.l;a.x=0}
    }
  };
  rows.forEach(advance);
  try{
    for(const target of m.targets.slice(rows.length)){
      if(Date.now()>=until-1000)break;
      s.story={...s.story,unlocked:target.ch,chapter:target.ch,badges:target.badges};
      const current=s.team.map(u=>known.get(u)).filter(Boolean);
      const auto=!!s.training?.autoSwitch;
      let r={ch:target.ch,leader:target.leaderZh,pass:false};
      const fixed=!!target.league;
      const keep=!fixed&&current.length===6&&PCC.teamLegal(current,PCC.BOSSRULE.plain)&&verifyStory(target,s,current,current.map(x=>x.l),auto,gate,{n:100,offset:721000});
      if(keep?.win>=Math.min(.99,gate+.06))r={...r,pass:true,win:keep.win,members:current.map(({u,i,l})=>({u,i,l})),extra:0,swaps:0,hours:0};
      else if(!fixed){
        const result=PCC.storyPlan(s,target,PCC.shinyCtx(s),{gate,n:500});
        const pick=result?.ready||result,g=pick?.recLevel;
        if(result?.evolution)r.evolve=result.evolution.members.filter(x=>x.before).map(x=>[x.before,x.i,x.at]);
        if(g?.reachable&&g.verified?.win>=gate){
          const members=pick.recTeam.map((x,i)=>({u:x.u,i:x.i,l:g.levels[i]}));
          const win=verifyStory(target,s,pick.recTeam,g.levels,auto,gate,{n:120,offset:721300})?.win;
          r={...r,pass:win>=gate,members,win,extra:g.extra,hours:g.extra?pick.recEta?.hours:0,swaps:members.filter(x=>!s.team.includes(x.u)).length};
        }
      }
      if(target.league){
        const locked=rows.at(-1)?.league||s.rst?.why==='精英联盟';
        const remaining=m.targets.slice(rows.length).filter(t=>t.league);
        const party=locked?current:(leaguePick7(s,remaining,roster.pool,auto,gate,until)||current).map(x=>known.get(x.u));
        if(party.length&&PCC.teamLegal(party,PCC.BOSSRULE.plain)){
          const level=Math.min(PCC.storyCap(s),Math.max(...remaining.flatMap(t=>t.team.map(y=>y[1])))+3);
          const levels=party.map(x=>Math.max(x.l,level));
          const win=verifyStory(target,s,party,levels,auto,gate,{n:200,offset:721300})?.win;
          r={...r,pass:win>=gate,win,hours:null,extra:levels.reduce((v,l,i)=>v+l-party[i].l,0),
            swaps:party.filter(x=>!s.team.includes(x.u)).length,
            members:party.map((x,i)=>({u:x.u,i:x.i,l:levels[i]}))};
        }
        r.league=true;
      }
      rows.push(r);
      postMessage({t:'checkpoint',row:r});
      if(!r.pass)break;
      advance(r);
    }
  }catch(err){if(err.message!=='budget')throw err}
  return {rows};
}
