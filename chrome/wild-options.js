// An empty period can have a different answer after a weather change.
// This module only reads a local snapshot. It never queues or uses a berry.
(function(P){
'use strict';
const H=3600000;
const choices={rare:['cheri-berry','bluk-berry','nanab-berry'],dex:['enigma-berry'],
  capture:['razz-berry','golden-razz-berry'],shiny:['starf-berry']};
const fruits=Object.values(choices).flat();
function stock(s,key){
  const n=s.items?.[key];
  return Number.isSafeInteger(n)&&n>0?n:0;
}
// Eat at departure. Replacing the same family resets its timer. A top-up
// must obey both the 8h ceiling and the minimum allowed remaining gain.
function spend(s,family,key,start,end){
  if(!choices[family]?.includes(key)||!Number.isFinite(start)||end<start)return null;
  const old=P.huntActive(s,family,start);
  let left=old?.key===key?old.until-start:0;
  if(start+left>end)return null;
  for(let n=1;n<=Math.min(8,stock(s,key));n++){
    const gain=P.berryGain510(left);
    if(!(gain>0))break;
    left+=gain;
    if(start+left>end)return {key,family,n,until:start+left,replace:old&&old.key!==key?old.key:''};
  }
  return null;
}
function search521(s,W,sp,wx,cap,opt={}){
  const now=opt.now,pace=s?.wildPace,n=s?.wildN,unlocked=s?.story?.unlocked;
  const period=opt.period??0,filter=P.wildFilterNorm(opt.filter),rows=[],stats={frames:0,maps:0,skipped:0};
  const stop=why=>({rows:[],why,stats});
  if(!s?.seed||!P.ugOwner(s)||!Number.isSafeInteger(n)||n<0||!Number.isInteger(unlocked)||
     !Number.isFinite(now)||!Number.isInteger(period)||period<0||period>19||!W?.key||!sp?.sp||!cap)return stop('missing');
  if(s.capture505?.on===false||s.huntCapture===false)return stop('off');
  if(s.capture505?.full)return stop('full');
  if(s.rst?.battleShiny)return stop('shiny');
  const R=opt.R||P.mkRoll(W.key,s.seed.since,s.seed.id);
  if(!P.wildForecast(R,n,W,s,pace,now).timed)return stop('pace');
  const HORIZON=now+8*H,phase=t=>P.wildPhaseAt(t,unlocked),tierOf=i=>+(sp.sp[i]?.y||0);
  const sky=opt.wxOf||((i,name,indoor,t)=>P.wildSky(i,name,indoor,t,s.roam,wx));
  const quests=s.wildGifts||{},side=s.linkSide||s.link?.side,registered=P.wildRegistered(sp,s);
  const regions=sp.regions||{},shinyState=P.wildShinyIndex(s),rate0=W.shinyRate||1/2048;
  const chapters=W.ch.filter(c=>c.i<=unlocked),groups=new Map(),chBy=new Map(chapters.map(c=>[c.i,c]));
  const regs=[...new Set(chapters.map(c=>c.reg))].filter(r=>!opt.regs||opt.regs.includes(r));
  const reserved=opt.reserved||[],seen=new Set(),poolMemo=new Set(),times=new Set([now]);
  const add=t=>{if(Number.isFinite(t)&&t>now&&t<=HORIZON&&!seen.has(t))times.add(t)};
  const travel=left=>Math.max(0,pace.at-now+pace.ms*left);
  const shEnd=P.huntActive(s,'shiny',now)?.until||0;
  // Absolute weather hours, device-local phase, tide at actual chapter
  // entry and strict expiration are separate boundaries. Waiting adds no N.
  const events=new Set();
  function addClock(offset,entry=false){
    const key=offset+':'+entry;
    if(events.has(key))return;
    events.add(key);
    const t=now+offset;
    const step=entry?3*H:H;
    for(let x=(Math.floor(t/step)+1)*step;x<=HORIZON+offset;x+=step)add(x-offset);
    const d=new Date(t);
    for(const h of [0,8,10,20,24,32,34,44]){
      const x=new Date(d);x.setHours(h,0,0,0);add(+x-offset);
    }
    if(!entry){
      for(const b of Object.values(s.buffs||{}))if(b?.until)add(+b.until-offset);
      for(const b of Object.values(s.roam?.at||{}))if(b?.until)add(+b.until-offset);
    }
  }
  for(const reg of regs){
    const done=P.wildRegionDone(regions[reg],registered);
    if(!groups.has(done))groups.set(done,[]);
    groups.get(done).push(reg);
  }
  if(!groups.size)return stop('missing');
  P.setWildMeta(W,quests);
  for(const b of Object.values(s.buffs||{}))if(b?.until)add(+b.until);
  if(shEnd)for(const done of groups.keys()){
    const rate=P.wildRate(rate0,done,2);
    for(const point of P.predictWildShinies(R,n,rate,period+1))add(shEnd-travel(point.left));
  }
  const catchers=new Map(),baseShot=P.wildCatcher505(s,W,sp,cap,{R});
  const familyOptions=(family,start,end)=>[null,...choices[family].map(key=>spend(s,family,key,start,end)).filter(Boolean)];
  const atNeed=new Map();
  function need(at){
    if(!atNeed.has(at))atNeed.set(at,Math.max(...[0,1,2,3].map(i=>R('wildcatch',at,i))));
    return atNeed.get(at);
  }
  function evaluate(start,forecast,buff,done,group,star){
    const rate=P.wildRate(rate0,done,buff),point=forecast.hits(rate,period+1)[period];
    if(!point||point.left<1||!Number.isFinite(point.time))return;
    const {at,left,time:end}=point,offset=travel(left);
    if(star&&end>=star.until)return;
    if(reserved.some(x=>x>=n&&x<=at)){stats.reserved=true;return}
    const threshold=need(at);
    // Neither another map nor a capture berry can beat this ordinal.
    if(threshold>=Math.pow(.9,.25)){stats.skipped++;return}
    addClock(offset);
    const catches=familyOptions('capture',start,end),rares=familyOptions('rare',start,end),dexes=familyOptions('dex',start,end);
    const maxCap=catches.some(v=>v?.key==='golden-razz-berry') ? .9 : catches.length>1 ? .75 : .6;
    const active=P.huntActive(s,'capture',end)?.key;
    if(threshold>=Math.pow(Math.max(maxCap,active==='golden-razz-berry' ? .9 : active==='razz-berry' ? .75 : 0),.25)){stats.skipped++;return}
    const gates=[];
    for(const c of chapters){
      if(!group.includes(c.reg)||!c.routes.some(r=>r.tide||r.day||r.night))continue;
      const count=c.routes.reduce((sum,r)=>sum+(+r.wild||0),0);
      for(let j=Math.max(0,left-count);j<left;j++)addClock(travel(j),true);
      for(const [i,rt] of c.routes.entries()){
        const w=P.wildForecastEntry(c.routes,i,left,forecast);
        gates.push(w?.min??-1);
      }
    }
    const status=b=>b?b.key+':'+b.n+':'+b.replace:'';
    const phaseNow=phase(end);
    const id=[at,group.join(','),Math.floor(end/H),new Date(end).getDate(),phaseNow,gates.join(','),status(star),
      ...['rare','dex','capture'].map(f=>P.huntActive(s,f,end)?.key||''),
      ...[...rares,...dexes,...catches].map(status),...Object.values(s.roam?.at||{}).map(v=>Number(v?.until>end))].join('|');
    if(poolMemo.has(id))return;
    poolMemo.add(id);
    for(const rare of rares)for(const dex of dexes){
      let free=false;
      const buffs={...s.buffs};
      const costs=[star,rare,dex].filter(Boolean);
      for(const item of costs)buffs[item.family]={key:item.key,until:item.until};
      const ctx=P.wildBuffCtx({buffs,dexHere:s.dexHere||{},tierOf,linkSide:side,W,now:end});
      const predictions=P.predictWildRegions(R,n,W,{unlocked,buff,registered,shinyState,regions,regs:group,
        enterAt:start,period,forecast,phaseOf:phase,wxOf:sky,buffOf:()=>ctx,patternZone:s.patternZone});
      stats.maps++;
      for(const region of predictions){
        if(region.next?.at!==at)continue;
        for(const m of region.maps){
          const form=m.formId||m.id,state=m.shinyState;
          if(!m.wildCount||left<=m.wildBefore||!P.wildFilterMatch(state,filter))continue;
          const ch=chBy.get(m.ci),rt=ch?.routes[m.part-1];
          if(!rt||rt.nm!==m.nm)continue;
          let shot=baseShot(form,at,end,region.reg,true,undefined,m),fruit=null;
          if(!shot.ok&&shot.why==='escape')for(const c of catches){
            if(!c)continue;
            if(!catchers.has(c.key)){
              const view={...s,buffs:{...s.buffs,capture:{key:c.key,until:Infinity}}};
              catchers.set(c.key,P.wildCatcher505(view,W,sp,cap,{R}));
            }
            const test=catchers.get(c.key)(form,at,end,region.reg,true,undefined,m);
            if(test.ok){shot=test;fruit=c;break}
          }
          if(!shot.ok)continue;
          const use=fruit?[...costs,fruit]:costs;
          if(!use.length&&(filter!=='all'||state==='miss'))free=true;
          rows.push({id:form,base:m.id,stage:m.stages?.find(x=>x.id===form)?.p??1,state,reg:region.reg,
            ci:m.ci,part:m.part,nm:m.nm,label:m.label,zh:m.zh,start,end,at,left,phase:m.phase,
            sky:m.indoor?'indoor':m.wx||'',use,total:use.reduce((sum,v)=>sum+v.n,0),odds:shot.odds});
        }
      }
      // Nothing in this same group can arrive earlier or cost less.
      if(free)return;
    }
  }
  const boosted=new Map(),grade={miss:0,gone:1,have:2};
  if(stock(s,'starf-berry'))for(const done of groups.keys()){
    const p=P.predictWildShinies(R,n,P.wildRate(rate0,done,2),period+1)[period];
    if(p)boosted.set(done,p);
  }
  let freeAt=Infinity;
  while(times.size){
    const start=Math.min(...times);
    if(start>freeAt)break;
    times.delete(start);seen.add(start);stats.frames++;
    const shifted={...pace,at:pace.at+(start-now)};
    const forecast=P.wildForecast(R,n,W,s,shifted,start);
    if(!forecast.timed)return stop('pace');
    const before=rows.length;
    for(const [done,group] of groups){
      evaluate(start,forecast,P.wildShinyBuff(s,start),done,group,null);
      const earlier=boosted.get(done);
      if(!earlier)continue;
      const star=spend(s,'shiny','starf-berry',start,forecast.timeOf(earlier.left));
      if(star){
        const view={...s,buffs:{...s.buffs,shiny:{key:star.key,until:star.until}}};
        evaluate(start,P.wildForecast(R,n,W,view,shifted,start),2,done,group,star);
      }
    }
    for(let i=before;i<rows.length;i++)if(!rows[i].total&&(filter!=='all'||rows[i].state==='miss'))
      freeAt=Math.min(freeAt,rows[i].end);
  }
  const order=(a,b)=>grade[a.state]-grade[b.state]||a.end-b.end||a.total-b.total||
    a.use.length-b.use.length||b.stage-a.stage||b.odds-a.odds||a.ci-b.ci||a.part-b.part;
  rows.sort(order);
  const chosen=[],seenTargets=new Set();
  function addResult(r){
    if(!r||chosen.length>=3)return;
    const k=r.id+'|'+r.at+'|'+r.ci+'|'+r.part+'|'+(r.total>0);
    if(seenTargets.has(k))return;
    seenTargets.add(k);chosen.push(r);
  }
  addResult(rows[0]);
  addResult(rows.find(r=>!r.total));
  for(const r of rows){
    if(chosen.length>=3)break;
    if(!chosen.some(x=>x.id===r.id))addResult(r);
  }
  return {rows:chosen,stats,why:chosen.length?'':stats.reserved?'reserved':stats.skipped&&!stats.maps?'limit':'empty'};
}
Object.assign(P,{wildOptions521:search521,wildSpend521:spend,wildFruits521:fruits});
})(PCP);
