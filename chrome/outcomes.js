/* Local prediction receipts. No timers, network access, game writes or game controls. */
(()=>{
'use strict';
const P=globalThis.PCP;
const list=x=>Array.isArray(x)?x:[],positive=n=>Number.isSafeInteger(n)&&n>0;
const outcomes=Object.freeze({match:'接单',none:'到期退回',target:'无目标',cap:'名额已满'});
const actual=Object.freeze({done:'match',back:'none',none:'target',cap:'cap'});
const kinds={wild:'野闪',egg:'孵蛋',ug:'地下',npc:'NPC',candy:'糖果工厂',tower:'对战塔'};
const colour=x=>x?'异色':'普通';
const item=(kind,at,label,detail,result=null)=>({kind,at,label,detail,result});
const label=state=>Object.hasOwn(outcomes,state)?outcomes[state]:'条件待确认';
const storeKey=owner=>'pcpChecks520_'+owner;
const validRef=ref=>typeof ref==='string'&&/^[0-9a-z]{2,16}$/.test(ref);
function sample(s,page,key){
  if(!s?.seed||s.lockOnly||s.linkSide==='to'||!page)return null;
  const eggs=s.eggServer?[]:P.pichu.eggSlots741(list(s.eggs)).filter(e=>Number.isSafeInteger(e.k)&&e.k>=0&&positive(e.id));
  const orders=list(page.npc409).filter(o=>validRef(o.ref520)&&positive(o.id)&&positive(o.sourceAt)&&o.expires>o.sourceAt)
    .map(o=>({ref:o.ref520,id:o.id,shiny:o.shiny===true,at:o.sourceAt,expires:o.expires,
      state:Object.hasOwn(outcomes,o.state)?o.state:'unknown',due:positive(o.at)?o.at:0}));
  return {server:!!s.eggServer,eggs:eggs.map(e=>({k:e.k,id:e.id,laid:e.laidAt||0,known:!!e.known,
      value:!!e.shiny,boost:!!e.bx,parent:e.sp?(+e.sp===2?2:1):0})),orders,
    hatches:list(page.hatched520),trades:list(page.orders520),
    predict:()=>P.pichu.eggForecast520(s,key)};
}
function reduce(owner,old,frame,now){
  const next=old?.owner===owner&&old.v===1?list(old.rows).map(x=>({...x})):[];
  const add=x=>{next.unshift(x);return x};
  // Read an explicit colour or a matching egg serial in the box. Re-running
  // the predictor after an egg vanishes cannot confirm the hatch.
  for(const r of next){
    if(r.kind!=='egg'||r.end||r.changed)continue;
    const exclude=reason=>{r.changed=true;r.reason=reason};
    if(frame.server){exclude('服务器判定');continue}
    const current=frame.eggs.filter(e=>e.k===r.k);
    const box=frame.hatches.filter(e=>e.k===r.k);
    if(current.length>1||box.length>1||current.length&&box.length){exclude('蛋序重复');continue}
    const e=current[0],m=box[0];
    if(e&&(e.id!==r.id||e.laid&&r.laid&&e.laid!==r.laid)||m&&m.id!==r.id){exclude('蛋序或形态变化');continue}
    const evidence=e||m;
    if(evidence&&(r.boost!==evidence.boost||r.parent!==evidence.parent)){
      exclude('用果或亲本条件已变');continue
    }
    if((m||e?.known)&&typeof evidence.value==='boolean'){
      r.value=m?m.value:e.value;r.end=now;r.source=m?'入箱':'蛋槽';delete r.reason;
    }else if(!e)r.reason='蛋已离槽，未见同序号入箱';
    else delete r.reason;
  }
  if(!frame.server&&frame.eggs.length){
    const unresolved=frame.eggs.filter(e=>!e.known&&!next.some(r=>r.kind==='egg'&&r.k===e.k));
    if(unresolved.length)for(const row of frame.predict()){
      if(typeof row.expect!=='boolean'||!unresolved.some(e=>e.k===row.k)||frame.eggs.filter(e=>e.k===row.k).length!==1||
        frame.hatches.some(m=>m.k===row.k))continue;
      add({kind:'egg',k:row.k,id:row.id,laid:row.laid,parent:row.parent,boost:row.boost,
        expect:row.expect,seen:now});
    }
  }
  // Only compare forecasts made while an order was live. Never infer a
  // match from an expiry, a quota change or an order disappearing.
  for(const order of frame.orders){
    const prev=next.find(r=>r.kind==='npc'&&r.ref===order.ref&&r.at===order.at);
    if(prev){
      if(prev.id!==order.id||prev.shiny!==order.shiny||prev.expires!==order.expires)prev.changed=true;
      if(!prev.end&&order.state!=='unknown'){
        if(prev.state==='unknown'){prev.state=order.state;prev.due=order.due;prev.seen=now}
        else if(prev.state!==order.state||prev.due!==order.due)prev.changed=true;
      }
      continue;
    }
    if(!frame.trades.some(e=>e.ref===order.ref&&e.at>=order.at))
      add({kind:'npc',...order,seen:now});
  }
  for(const r of next){
    if(r.kind!=='npc')continue;
    const receipts=frame.trades.filter(t=>t.ref===r.ref&&t.id===r.id&&t.shiny===r.shiny&&
      t.at>=r.at&&t.at>=r.seen&&t.at>=(r.end||0));
    // world-done is logged before final delivery, which may still fail.
    const receipt=receipts.at(-1);
    if(receipt){
      r.step=receipt.step;r.end=receipt.at;delete r.reason;
    }else if(!r.end){
      if(!frame.orders.some(o=>o.ref===r.ref&&o.at===r.at))r.reason='挂单已离开列表，缺少交易记录';
      else delete r.reason;
    }
  }
  // Keep each category bounded and independent. Pending slots have priority.
  const rows=[];
  for(const kind of ['egg','npc']){
    const entries=next.filter(r=>r.kind===kind);
    rows.push(...entries.filter(r=>!r.end&&!r.reason).slice(0,8),
      ...entries.filter(r=>r.end||r.reason).sort((a,b)=>(b.end||b.seen)-(a.end||a.seen)).slice(0,30));
  }
  return {v:1,owner,rows};
}
function createTracker({read,write,alive=()=>true}){
  let signature='',queue=Promise.resolve();
  return function observe(s,page,key,now=Date.now()){
    const owner=P.ugOwner(s),frame=owner&&sample(s,page,key);
    if(!frame||!alive()){signature='';return queue}
    const next=owner+'|'+JSON.stringify(frame);
    if(signature===next)return queue;
    signature=next;
    queue=queue.then(async()=>{
      if(!alive())return;
      const name=storeKey(owner),old=(await read([name]))?.[name];
      if(!alive())return;
      const data=reduce(owner,old,frame,now);
      if(!data.rows.length&&!old||JSON.stringify(old)===JSON.stringify(data))return;
      await write({[name]:data});
    }).catch(()=>{if(signature===next)signature=''});
    return queue;
  };
}
function describe(r){
  if(r.kind==='egg'){
    const expected='预报'+colour(r.expect),reason=r.reason||'等待孵化记录';
    return item('egg',r.end||r.seen,'第 '+(r.k+1)+' 颗 · #'+r.id,
      expected+'，'+(r.end?r.source+'为'+colour(r.value):reason),r.end?r.expect===r.value:null);
  }
  const title=(r.shiny?'异色 ':'')+'#'+r.id,expected='预计'+label(r.state);
  if(!r.end||r.step==='withdraw'||r.step==='fail')return item('npc',r.end||r.seen,title,
    expected+'，'+(r.step==='withdraw'?'已撤单':r.step==='fail'?'交付未完成':r.reason||'等待结算'));
  const observed=actual[r.step],delta=r.end-r.due;
  const when=observed==='match'&&r.due&&r.state==='match'?
    '，'+(Math.abs(delta)<1000?'按时记录':(delta>0?'晚':'早')+Math.round(Math.abs(delta)/1000)+' 秒记账'):'';
  const changed=r.changed||r.state==='unknown'||!observed;
  return item('npc',r.end,title,expected+'，实际'+label(observed)+when+(r.changed?'，期间条件有变':''),
    changed?null:observed===r.state);
}
function wild(r){
  const d=r.report||{},name='#'+r.id+' · 序号 '+r.at;
  const routeNote=Number.isInteger(d.encounterCh)&&Number.isInteger(d.target)&&d.encounterCh!==d.target?'（切图不符：章 #'+d.encounterCh+' ≠ #'+d.target+'）':
    d.encounterNodeName&&d.targetRoute&&d.encounterNodeName!==d.targetRoute?'（路段不符：'+d.encounterNodeName+' ≠ '+d.targetRoute+'）':'';
  const condNote=[d.phase&&({day:'昼',night:'夜',morning:'晨'})[d.phase],Array.isArray(d.buffs)&&d.buffs.length?'果:'+d.buffs.join('+'):''].filter(Boolean).join(' · ');
  if(d.actualId&&+d.actualId!==r.id){
    const sameSpot=!routeNote&&Number.isInteger(d.encounterCh)&&Number.isInteger(d.target)&&d.encounterCh===d.target;
    return item('wild',r.when,name,'实际遇到 #'+d.actualId+(routeNote||'，跳过投球比较')+(condNote?' · '+condNote:''),sameSpot&&r.status!=='missed'?false:null);
  }
  if(r.status==='converted')return item('wild',r.when,name,'重复转糖，未核实投球');
  if(r.status==='disabled'||d.off)return item('wild',r.when,name,'目击时捕捉已关闭');
  if(r.status==='missed')return item('wild',r.when,name,'未赶上目标，不计投球偏差'+routeNote);
  const outcome=({caught:'入箱',landed:'捕获',escaped:'挣脱'})[r.status];
  const canCompare=!!d.sighted&&d.actualId===r.id&&Number.isInteger(d.shakes)&&d.shakes>=0&&d.shakes<=4;
  if(!outcome||!canCompare)return item('wild',r.when,name,outcome?'已'+outcome+'，缺目击时预判':'缺少明确投球结果');
  const predicted=d.shakes===4;
  const oddsTxt=Number.isFinite(d.odds)?'（单球 '+(Math.round(d.odds*1000)/10)+'%）':'';
  return item('wild',r.when,name,'目击时预计'+(predicted?'捕获':'挣脱')+oddsTxt+'，实际'+outcome+(condNote?' · '+condNote:''),predicted===(r.status!=='escaped'));
}
function underground(r){
  const name=(r.from||1)+' 层出发'+(r.loanBonus520!=null?' · 好友 +'+r.loanBonus520+'%':'');
  if(!r.done)return item('ug',r.end,name,'派遣未结算');
  const elapsed=r.actualSeconds>0&&r.expectedSeconds>0?'，预计 '+Math.round(r.expectedSeconds/60)+' 分钟，实际 '+Math.round(r.actualSeconds/60)+' 分钟':'';
  if(!r.unverifiedOrder&&!Number.isFinite(r.fixed)&&Number.isInteger(r.reach)&&
     Array.isArray(r.range)&&r.range.length===2&&r.range.every(x=>Number.isInteger(x)&&x>0&&x<=1000)&&r.range[0]<=r.range[1]){
    const hit=r.reach>=r.range[0]&&r.reach<=r.range[1];
    return {...item('ug',r.end,name,'预计 80% 在 '+r.range.join('–')+' 层，实际 '+r.reach+' 层'+elapsed),band:hit};
  }
  const valid=!r.unverifiedOrder&&Number.isFinite(r.fixed)&&Number.isFinite(r.reach);
  if(!valid)return item('ug',r.end,name,r.unverifiedOrder?'出发顺序不明':'缺固定楼层预报');
  const geo=list(r.geoDelta218),delta=geo.length===5&&geo.every(Number.isFinite)?geo.reduce((a,b)=>a+b,0):null;
  const more=delta==null?'，晶洞待核':delta?'，晶洞合计 '+(delta>0?'+':'')+delta:geo.some(Boolean)?'，晶洞档位有变':'，晶洞一致';
  return item('ug',r.end,name,'预计 '+r.fixed+' 层，实际 '+r.reach+' 层'+
    (r.firstDiff?'，第 '+r.firstDiff+' 层起有偏差':'')+more+elapsed,r.fixed===r.reach&&!r.firstDiff&&(delta==null||!geo.some(Boolean)));
}
const candyTypeZh558={normal:'一般',fire:'火',water:'水',electric:'电',grass:'草',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
function candyAudit558(e){
  const ty=candyTypeZh558[e.type]||e.type||'糖厂';
  const name=ty+'属性 · 预计 '+e.expected+' 层';
  const at=positive(e.actualAt)?e.actualAt:e.t;
  if(!e.closed)return item('candy',at,name,'等待本场结算');
  if(e.closed==='expired')return item('candy',at,name,'超时未见匹配回执，不计偏差');
  if(e.closed==='mismatch')return item('candy',at,name,'未纳入对照（'+(e.reason||'场次或阵容已变')+'）');
  if(e.closed==='result'&&Number.isFinite(e.actual)&&Number.isFinite(e.expected)){
    const d=e.actual-e.expected,s=d>0?'+'+d:String(d);
    if(Array.isArray(e.range)&&e.range.length===2&&e.range[0]<=e.range[1]){
      return {...item('candy',at,name,'预计区间 '+e.range.join('–')+' 层，实得 '+e.actual+' 层（差值 '+s+' 层）'),band:e.actual>=e.range[0]&&e.actual<=e.range[1]};
    }
    return item('candy',at,name,'实得 '+e.actual+' 层（比预报 '+s+' 层）',d===0);
  }
  return item('candy',at,name,'缺少完整结算楼层');
}
function towerAudit558(e){
  const head=(e.week?e.week+' 周 · ':'')+(Number.isFinite(e.expected)?'预计中位 '+e.expected+' 层':'原纪录 '+(e.base||0)+' 层');
  const at=positive(e.actualAt)?e.actualAt:e.t;
  if(!e.closed)return item('tower',at,head,'等待本周结算刷新纪录');
  if(e.closed==='expired')return item('tower',at,head,'超时未刷新纪录，不计偏差');
  if(e.closed==='mismatch')return item('tower',at,head,'未纳入对照（'+(e.reason||'跨周重置')+'）');
  if(e.closed==='record'&&Number.isFinite(e.actual)){
    if(Number.isFinite(e.expected)){
      const d=e.actual-e.expected,s=d>0?'+'+d:String(d);
      if(Array.isArray(e.range)&&e.range.length===2&&e.range[0]<=e.range[1]){
        return {...item('tower',at,head,'预计 P10–P90 为 '+e.range.join('–')+' 层，实得 '+e.actual+' 层（差值 '+s+' 层）'),band:e.actual>=e.range[0]&&e.actual<=e.range[1]};
      }
      return item('tower',at,head,'实得 '+e.actual+' 层（比预报 '+s+' 层）',d===0);
    }
    return item('tower',at,head,'刷新至 '+e.actual+' 层（原纪录 '+(e.base||0)+' 层）');
  }
  return item('tower',at,head,'缺少完整对战塔回执');
}
function rowsFor(data,owner,extraAudit=null){
  const log=data[storeKey(owner)],ug=data['pcpUgAudit:'+owner]||data.pcpUgAudit;
  const rows=log?.owner===owner&&log.v===1?list(log.rows).filter(r=>r?.kind==='npc'||r?.kind==='egg').map(describe):[];
  for(const r of list(data['pcpSnipeLog_'+owner]).slice(0,50))
    if(r&&!r.normal506&&positive(r.id)&&Number.isSafeInteger(r.at))rows.push(wild(r));
  if(ug?.owner===owner){
    for(const r of list(ug.items).slice(0,30))if(r)rows.push(underground(r));
    for(const e of list(ug.excluded).slice(0,8))if(e)rows.push(item('ug',e.at||e.start,'未纳入对照',
      ({recall:'提前召回',gone:'队伍离开槽位',stats:'缺实战记录',order:'出发顺序不明',loan:'借宠或加成有变',swap:'队员有变',missing:'未见领取或召回记录'})[e.reason]||'条件不完整'));
  }
  const hist=extraAudit||data['pcp7-history-'+owner];
  if(hist?.owner===owner){
    for(const e of list(hist.events).slice(-30)){
      if(!e||!positive(e.t))continue;
      if(e.kind==='candy'&&Number.isFinite(e.expected))rows.push(candyAudit558(e));
      else if(e.kind==='tower')rows.push(towerAudit558(e));
    }
  }
  return rows.filter(r=>positive(r.at)&&r.at<8640000000000000).sort((a,b)=>b.at-a.at);
}
function getLocal(keys){
  const api=globalThis.browser||globalThis.chrome;
  if(globalThis.browser)return api.storage.local.get(keys);
  return new Promise((resolve,reject)=>{
    api.storage.local.get(keys,o=>api.runtime.lastError?reject(Error('local read')):resolve(o||{}));
  });
}
function keysFor(owner){return [storeKey(owner),'pcpUgAudit:'+owner,'pcpUgAudit','pcpSnipeLog_'+owner]}
function draw(host,rows,guard=null){
  const doc=host.ownerDocument;
  function add(parent,tag,text){
    const node=doc.createElement(tag);node.textContent=text;parent.append(node);return node;
  }
  const visible=new Map([...host.querySelectorAll('details[data-receipt][open]')]
    .map(el=>[el.dataset.receipt,el.querySelectorAll('[data-result]').length]));
  const wrap=doc.createDocumentFragment();
  if(guard?.summary){
    const warn=add(wrap,'p','安全暂停 · '+guard.summary);
    warn.dataset.guard558='1';
    warn.style.cssText='color:#ffcd75;font-weight:700;margin:4px 0';
  }
  const groups=Object.keys(kinds).map(key=>[key,rows.filter(r=>r.kind===key)]);
  for(const [key,group] of groups){
    const checked=group.filter(r=>r.result!==null),off=checked.filter(r=>!r.result);
    const line=add(wrap,'details','');
    line.dataset.receipt=key;
    const count=checked.length?'一致 '+(checked.length-off.length)+'/'+checked.length+
      (off.length?' · 偏差 '+off.length:''):'暂无可比记录';
    const bands=group.filter(r=>r.band!=null),pending=group.length-checked.length-bands.length;
    const range=bands.length?'区间内 '+bands.filter(r=>r.band).length+'/'+bands.length:'';
    const tally=bands.length?[checked.length?'精确'+count:'',range].filter(Boolean).join(' · '):count;
    const title=add(line,'summary',kinds[key]+' · '+tally+(pending?' · 未计 '+pending:''));
    title.style.cssText='cursor:pointer;padding:10px 0;overflow-wrap:anywhere';
    if(!group.length){line.remove();add(wrap,'p',kinds[key]+' · 暂无记录').className='sub';continue}
    const order=[...off,...group.filter(r=>r.result!==false)];
    let limit=0;
    const more=add(line,'button','再看 5 条');
    more.type='button';more.className='chip';
    function fill(){
      for(const r of order.slice(limit,limit+5)){
        const el=add(line,'p','');
        const mark=r.band!=null?(r.band?'区间内':'区间外'):r.result===null?'未计':r.result?'一致':'偏差';
        const stamp=new Date(r.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
        add(el,'strong',mark+' · '+r.label);
        const detail=add(el,'span',r.detail+' · '+stamp);detail.className='sub';detail.style.display='block';
        el.style.overflowWrap='anywhere';el.dataset.result=mark;
      }
      limit+=5;line.append(more);more.hidden=limit>=order.length;
    }
    line.ontoggle=()=>{if(line.open&&!limit)fill()};
    more.onclick=e=>{e.stopPropagation();fill()};
    if(visible.has(key)){
      line.open=true;
      do{fill()}while(limit<visible.get(key)&&limit<order.length);
    }
  }
  add(wrap,'p','仅统计本机回执 · 缺回执或改版不计入').className='sub';
  host.replaceChildren(wrap);
}
function bindView(currentOwner,read=getLocal,extra=null){
  const api=globalThis.browser||globalThis.chrome;
  let rev=0;
  async function refresh(node){
    const owner=currentOwner(),host=node?.querySelector('[data-checks520]');
    if(!owner||!node?.open||!host||!node.isConnected)return;
    const token=++rev,active=()=>rev===token&&node.isConnected&&node.open&&owner===currentOwner();
    try{
      const data=await read(keysFor(owner));
      const info=typeof extra==='function'?extra(owner):null;
      if(active())draw(host,rowsFor(data,owner,info?.audit||null),info?.guard||null);
    }catch{if(active())host.textContent='暂时读不到本机记录，收起后可重试。'}
  }
  document.addEventListener('toggle',e=>{
    if(e.target?.dataset?.fold!=='checks520')return;
    if(e.target.open)refresh(e.target);
    else{rev++;e.target.querySelector('[data-checks520]')?.replaceChildren()}
  },true);
  api?.storage?.onChanged?.addListener?.((changes,area)=>{
    if(area!=='local'||!Object.keys(changes).some(k=>/^pcp(?:Checks520_|UgAudit|SnipeLog_)/.test(k)))return;
    const box=document.querySelector('details[data-fold="checks520"][open]');
    if(box&&keysFor(currentOwner()).some(k=>changes[k]))refresh(box);
  });
  return refresh;
}
P.outcomes520={storeKey,sample,reduce,rowsFor,createTracker,bindView,getLocal,draw};
})();
