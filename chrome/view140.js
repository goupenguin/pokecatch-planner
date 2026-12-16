// Shared native and planner display. No work until one of the three pages is visible.
(function(G){
'use strict';
const titles={candy:'糖果工厂',tower:'对战塔',bloc:'方块'};
const labels={'exp-candy-xl':'XL 糖','exp-candy-big':'特大糖','rare-candy':'神奇糖果',bp:'过层 BP',stepBP:'里程碑 BP',eggs:'蛋',tower:'塔头像框',towerElite:'金框',look:'外观',rb:'彩虹方块',got:'当日方块'};
const fmt=n=>String(Math.round(n*100)/100),signed=n=>(n>0?'+':'')+fmt(n);
function items(pay,k=1){
  const parts=Object.entries(pay).filter(([,v])=>Math.abs(v*k)>.001).map(([id,v])=>(labels[id]||id)+' '+signed(v*k));
  if(pay.bp&&pay.stepBP&&Math.abs(pay.bp+pay.stepBP)>.01)return '合计 '+signed((pay.bp+pay.stepBP)*k)+' BP（'+parts.slice(0,2).join('、')+'）'+(parts.length>2?'、'+parts.slice(2).join('、'):'');
  return parts.join('、')||'奖励不变';
}
function add(el,txt,css='',tag='div'){
  const v=document.createElement(tag);v.textContent=txt;v.style.cssText=css;el.append(v);return v;
}
function button(el,txt,on,click){
  const b=add(el,txt,'flex:1;min-width:0;border-radius:8px;border:0;padding:7px 2px;color:#fff;font:inherit;cursor:pointer;background:'+(on?'#126959':'#304363'),'button');
  b.type='button';b.setAttribute('aria-pressed',String(on));b.onclick=click;return b;
}
function paint(body,res,job,name){
  const {base,rows,kind,next}=res,{left,snap}=job,tower=kind==='tower',bloc=kind==='bloc';
  const by=new Map(snap.mons.map(m=>[m.u,m])),label=m=>(m?.s?'✨':'')+name(m?.i);
  const unit=bloc?' 档':' 层',times=tower?'本周新纪录才计奖 · 已过 '+res.record+' 层 · 已结至 '+res.paid+' 层':'今天剩 '+left+' 次';
  const mark=g=>(g.label||(g.f-1)+' → '+g.f+unit)+' · '+items(g.extra);
  body.replaceChildren();
  add(body,(bloc?name(job.arg)+' · '+res.flavor+' · ':tower?'':PCT.ZH[job.arg]+' · ')+times);
  add(body,'现有阵容预计 '+fmt(base.mean)+unit+' / 趟 · '+items(base.pay),'color:#c6d6e9');
  if(next)add(body,'下一档 '+mark(next)+' · 现状 '+next.before+'/'+next.n+' 达标','color:#ffda88');
  if(!rows.length){add(body,'可用成员均已五阶满级。');return}
  if(rows[0].score<=.001)add(body,'这批候选单练一只都没有增加预期奖励，先留资源。','color:#ffda88');
  let i=0;
  for(const row of rows){
    const m=by.get(row.u),g=row.gate;
    const card=add(body,'','margin-top:7px;border-radius:9px;background:#0e1e34;padding:7px 9px');
    add(card,(++i)+'　'+label(m)+' · '+(m.r||0)+' 阶 '+m.l+' 级 → 五阶 100 级','color:#fff;font-weight:700');
    add(card,fmt(base.mean)+' → '+fmt(row.mean)+unit+'（'+signed(row.gain)+'） · '+(tower?'每趟预计':'今日预计')+' '+items(row.delta,tower?1:left),'color:'+(row.score>0?'#80e8bc':'#c3cbd9'));
    if(!tower&&left>1)add(card,'平均每趟 '+items(row.delta));
    if(g)add(card,'关键档 '+mark(g)+' · '+(bloc?'可达场次 ':'模拟达标 ')+g.before+'/'+g.n+' → '+g.next+'/'+g.n,'color:#ffd890');
    add(card,(row.need?'还需 '+row.need+' 颗升阶宝石'+(row.lack==null?'':row.lack?'，缺 '+row.lack+' 颗':'，库存足够')+'，升阶后需重练':'只需练级')+(m.w&&m.w!=='box'?' · 当前占用中':''),'color:#a9bbd4');
    if(row.lineups){
      const d=add(card,'','','details');add(d,'查看培养后站位','cursor:pointer','summary');
      row.lineups.forEach((ids,j)=>add(d,'第 '+(job.used+j+1)+' 趟 · '+ids.map(u=>label(by.get(u))).join(' / ')));
    }
  }
  add(body,'已试 '+res.checked+' / '+res.total+' 只候选 · '+(tower?'按本周名单，同种子各跑 '+base.values.length+' 趟，按新增 BP 排序。':bloc?'按剩余各场的顺序和口味模拟，按方块总数排序。':'按今日属性模拟 12 种战况，按糖果经验折算排序。')+'单只独立试算，默认开打前练完，收益不能相加。跨档奖励已计入。','color:#a9bbd4;margin-top:6px');
}
function request(kind,snap,info){
  const day=PCP.ugDate(),p=snap.program8?.day===day?snap.program8:{};
  const d=info?.[kind]?.day===day?info[kind]:null;
  const b=d?.boss?d:p.bloc,ev=kind==='tower'?{left:1,used:0}:PCP.eventDaily(snap,kind);
  const arg=kind==='tower'?PCT.weekKey():kind==='candy'?d?.type||p.candy:b?.boss;
  const taste=kind==='bloc'?(b?.taste||(p.bloc?.boss===arg?p.bloc?.taste:null)):null;
  if(kind==='tower'&&!snap.tower?.bestWeek&&!snap.tower?.runFloor&&!(snap.story?.unlocked>47)&&!snap.story?.badges?.includes('Maître Hoenn'))return '对战塔尚未解锁。';
  if(kind==='tower'&&snap.tower?.runFloor||kind==='candy'&&snap.candy?.run)return '挑战进行中，结束后再比较下一趟。';
  if(!ev.left)return ev.used?'今天次数已用完，今日额外收益为 0。':'当前未解锁或没有可用次数。';
  if(!arg||kind==='bloc'&&!['all','atk','def','spa','spd','spe'].includes(taste))return '请打开今天的'+titles[kind]+'同步活动信息。';
  return {kind,snap,day,arg,taste,left:ev.left,used:ev.used,t:'run',invest:true};
}
function controller(makeWorker,url,name){
  let box,body,active,origin,key='',running=null,ctx,lastStart=0,failed=false;
  const cache=new Map();
  function cancel(){
    if(running){clearTimeout(running.timer);running.w?.terminate();running=null}
  }
  function stop(){cancel();key='';box?.remove();box=body=origin=ctx=null}
  function run(manual=false){
    if(document.hidden||!box?.isConnected||!ctx)return stop();
    const job=request(active,ctx.snap,ctx.info),s=ctx.snap;
    const next=JSON.stringify([PCP.ugOwner(s),active,typeof job==='string'?job:[job.day,job.arg,job.taste,job.left,job.used,s.under?.gems,
      active==='tower'?[PCT.signature(s),s.tower?.bestWeek,s.tower?.bestFloor,s.tower?.paid]:PCP.eventSignature(s,active)]]);
    if(!manual&&key===next)return;
    cancel();key=next;box.replaceChildren();box.scrollTop=0;
    add(box,'五阶培养 · 先看能跨哪一档','font-size:14px;font-weight:750');
    const bar=add(box,'','display:flex;gap:5px;margin:6px 0');
    for(const k of Object.keys(titles))button(bar,titles[k],active===k,()=>{if(k!==active||failed){active=k;run(true)}});
    body=add(box,'');body.setAttribute('aria-live','polite');
    window.dispatchEvent(new Event('pcp-panel140'));failed=false;
    if(typeof job==='string'){body.textContent=job;return}
    if(cache.has(next)){paint(body,cache.get(next),job,name);return}
    if(!manual&&Date.now()-lastStart<30000){
      failed=true;button(body,'阵容有变化，点此重新比较',false,()=>run(true));return;
    }
    lastStart=Date.now();
    // The original event picker has already paid for some of these teams.
    const plans=ctx.plan,r=plans?.[plans?.['last|'+active+'|'+job.arg]?.key]?.res;
    if(r?.kind===active&&r.eventSignature&&r.eventSignature===PCP.eventSignature(s,active)&&
      (active==='candy'?r.type===job.arg:active==='bloc'&&r.taste===job.taste&&r.attempt===job.used+1&&+r.bid===+job.arg))job.team=r.team;
    const work=running={};
    const status=add(body,'正在比较培养前后的奖励…');
    button(body,'停止模拟',false,()=>finish(null,'已停止'));
    function finish(res,msg='本轮未算完'){
      if(running!==work)return;
      cancel();
      if(!box?.isConnected||document.hidden||PCP.ugDate()!==job.day)return stop();
      if(!res){failed=true;body.replaceChildren();button(body,msg+' · 重试',false,()=>run(true));return}
      if(cache.size>=5)cache.delete(cache.keys().next().value);
      cache.set(next,res);paint(body,res,job,name);
    }
    work.timer=setTimeout(()=>finish(null),29000);
    Promise.resolve().then(makeWorker).then(w=>{
      if(work!==running){w.terminate();return}
      work.w=w;w.onmessage=e=>{
        if(e.data.t==='progress'){status.textContent='正在比较 · 已完成 '+e.data.completed+' 只';return}
        finish(e.data.res);
      };
      w.onerror=()=>finish(null);
      w.postMessage({...job,base:url,deadline:Date.now()+25500});
    }).catch(()=>finish(null));
  }
  function mount(host,kind,snap,info,plan){
    if(!host||!kind||!snap?.mons?.length||snap.lockOnly||document.hidden)return stop();
    if(origin!==kind||ctx&&PCP.ugOwner(ctx.snap)!==PCP.ugOwner(snap)){stop();origin=active=kind;lastStart=0}
    ctx={snap,info,plan};
    if(!box){
      box=document.createElement('section');box.dataset.pcp='training140';
      box.style.cssText='display:block;box-sizing:border-box;flex:0 0 auto;width:100%;max-width:100%;min-width:0;max-height:60vh;overflow:auto;margin:9px 0;padding:10px;border-radius:12px;background:#192d45;color:#eff5ff;white-space:normal;overflow-wrap:anywhere;text-align:left;font:500 13px/1.6 system-ui';
    }
    if(box.parentNode!==host)host.append(box);
    run();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  return {mount,stop};
}
G.PCInvestView={controller,request,items,paint};
})(globalThis);
