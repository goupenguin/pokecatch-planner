// A single training card shared by the native event sheet and the planner.
(function(G){
'use strict';
const fmt=n=>Number.isFinite(n)?(+n.toFixed(2)).toString():'—',signed=n=>(n>0?'+':'')+fmt(n);
const tastes={atk:'红·辣 / 物攻',spa:'蓝·涩 / 特攻',def:'黄·酸 / 防御',spd:'绿·苦 / 特防',spe:'粉·甜 / 速度',all:'五色'};
const items={'taste-spicy':'红·辣','taste-dry':'蓝·涩','taste-sour':'黄·酸','taste-bitter':'绿·苦','taste-sweet':'粉·甜','mystery-candy':'彩虹','exp-candy-big':'特大糖','exp-candy-xl':'XL 糖','rare-candy':'神奇糖'};
const soft='color:#bdd3e7;font-size:12px;line-height:1.6',strong='font-weight:750;color:#96efd6',warn='color:#ffda93';
const space='box-sizing:border-box;max-width:100%;min-width:0;overflow-wrap:anywhere;white-space:normal;';
const rowCSS=space+'border-top:1px solid #40566c;padding:8px 0;';
function add(el,text='',css='',tag='div'){
  const node=document.createElement(tag);node.style.cssText=css;node.textContent=text;el.append(node);return node;
}
function fold(el,title,open=false){
  const details=add(el,'',rowCSS,'details');details.open=open;
  add(details,title,'cursor:pointer;font-weight:700;color:#f1f8ff;line-height:1.6;padding:3px 0','summary');
  return details;
}
function button(el,text,onClick){
  const b=add(el,text,space+'font:inherit;line-height:1.35;font-weight:650;border:1px solid #568b98;border-radius:9px;padding:8px 10px;background:#174d58;color:white;cursor:pointer;min-height:36px','button');
  b.type='button';b.onclick=e=>{e.stopPropagation();onClick(b)};return b;
}
function hash(text){
  let a=2166136261,b=5381;
  for(let i=0;i<text.length;i++){a=Math.imul(a^text.charCodeAt(i),16777619);b=Math.imul(b,33)^text.charCodeAt(i)}
  return (a>>>0).toString(36)+'-'+(b>>>0).toString(36);
}
function signature(job){
  const {snap:s,kind:k,day,arg,taste,used,left,held}=job;
  return hash(JSON.stringify(['g404.2',G.PCP.eventSignature(s,k),k,day,arg,taste,used,left,held,s.eventTeams?.[k],
    s.story?.badges,s.story?.unlocked,s.under?.slots?.map(x=>x.mons),s.mons.filter(m=>m.td||m.protected).map(m=>[m.u,m.td,!!m.protected])]));
}
function priceLabel(cost){
  const p=cost?.p,words=[];
  if(p)for(const [k,t]of [['big','特大糖'],['xl','XL 糖'],['rare','神奇糖']])if(p[k])words.push(t+' '+p[k]);
  if(p?.short)words.push('还缺 '+Math.ceil(p.short/10000)+' 万经验');
  if(p?.missing)words.push('缺升阶宝石 '+p.missing);
  if(cost?.gems)words.push('升阶宝石 '+cost.gems);
  for(const [k,v] of Object.entries(cost?.need||{}))if(v)words.push(items[k]+' '+v+'（有 '+cost.have[k]+'）');
  if(cost?.unknown||!p||p.missing==null)words.push('部分成本待核实');
  else if(words.length)words.push(cost.ok?'库存够':'暂时不够或被占用');
  return words.join(' · ')||'无需投入';
}
const payout=delta=>Object.entries(delta||{}).filter(([,v])=>Math.abs(v)>.0001).map(([k,v])=>(items[k]||k)+' '+signed(v)).join('、')||'奖励不变';
const labelKey=k=>{const [i,s]=k.split(':');return {i:+i,s:+s}};
function screen(box,res,job,api){
  const {name,portrait,picks,run,stop,inspect,accurate,cacheHit}=api;
  const candy=res.kind==='candy',unit=candy?'层':'档',gate=res.gate,now=accurate?.rows?.[0]||res.now,world=res.reference;
  const measured=(x)=>{
    if(!candy||!accurate||!x?.after)return x;
    const row=accurate.rows.find(q=>q.keys&&q.keys.join()===x.keys?.join());
    if(!row)return x;
    return {...x,baseline:now,after:{...row,n:accurate.n,gate:accurate.gate,gain:row.score-now.score,screen:false},improves:row.improves,paid:row.improves&&!x.modeled};
  };
  const nm=m=>(m.s?'✨':'普通 ')+name(m.i),names=keys=>keys.map(k=>nm(labelKey(k))).join('、');
  const shot=m=>m.team.map(nm).join('、');
  const reward=r=>candy?Object.entries(r.pay||{}).map(([k,v])=>items[k]+' '+fmt(v)).join(' · '):tastes[job.taste].split(' / ')[0]+' '+fmt(r.got)+' · 彩虹 '+fmt(r.rb);
  const cross=r=>r.screen?'快算，待逐趟复核':r.hits+'/'+r.n+' 次达到 '+(r.gate??gate)+unit;
  const difference=r=>candy?payout(r.delta):payout({[tastes[job.taste].split(' / ')[0]]:r.reward,'mystery-candy':r.rainbow});
  const team=(el,title,roster)=>{
    const a=fold(el,title);strip(a,roster);
  };
  const chip=(el,m,size=44)=>{
    const shell=add(el,'','position:relative;flex:none;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:'+size+'px;height:'+size+'px;min-width:0;border:1px solid '+(m.s?'#6b5834':'#425675')+';border-radius:12px;background:radial-gradient(ellipse at 48% 58%,'+(m.s?'#53442b,#272b39':'#344b69,#1c293e')+')','span');
    shell.title=nm(m);shell.setAttribute('aria-label',nm(m));
    const img=add(shell,'','position:relative;z-index:1;display:block;width:100%;height:100%;max-width:100%;max-height:100%;image-rendering:pixelated;object-fit:contain;filter:drop-shadow(0 2px 1px #0005)','img');
    img.alt='';img.loading=size>=54?'eager':'lazy';img.decoding='async';img.referrerPolicy='no-referrer';
    if(G.PCP_APP){img.className='spr';img.crossOrigin='anonymous';img.style.padding='3px';img.style.boxSizing='border-box'}
    else {img.style.transform='translateY(-10%) scale(1.32)';img.style.clipPath='inset(10% 9% 0)';}
    const src='https://pokecatch-online.app/assets/pokemon/';
    img.onerror=()=>{
      if(m.s&&!img.dataset.fb){img.dataset.fb='1';img.title='异色图片暂缺，显示普通图作参照';img.src=src+Number(m.i)+'.png';return}
      img.onerror=null;img.remove();add(shell,'#'+Number(m.i),'color:#c4d3e8;font:600 10px system-ui','small');
    };
    const load=()=>{img.src=src+(m.s?'shiny/':'')+Number(m.i)+'.png'};
    const hidden=el.closest('details:not([open])');
    if(hidden){const onOpen=()=>{if(hidden.open){hidden.removeEventListener('toggle',onOpen);load()}};hidden.addEventListener('toggle',onOpen)}else load();
    if(m.s)add(shell,'✦','position:absolute;top:-6px;right:-4px;font:700 15px system-ui;color:#ffdb60;text-shadow:0 0 4px #261d09;z-index:2','span');
    return shell;
  };
  const strip=(el,ms,showNames=true)=>{
    const collapsed=el.closest('details:not([open])');
    if(collapsed){
      const open=()=>{if(collapsed.open){collapsed.removeEventListener('toggle',open);strip(el,ms,showNames)}};
      collapsed.addEventListener('toggle',open);return;
    }
    const list=add(el,'',space+'display:grid;grid-template-columns:repeat(auto-fit,minmax('+ (showNames?'78':'42')+'px,1fr));gap:6px;margin:7px 0');
    for(const [i,m] of ms.entries()){
      const cell=add(list,'',space+'display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center');
      chip(cell,m,showNames?50:40);
      if(showNames)add(cell,(i+1)+'. '+(m.s?'':'普 ')+name(m.i),soft+';line-height:1.3');
    }
  };
  const prior=box.scrollTop;box.replaceChildren();box.dataset.graduate403='loaded';
  box.style.background='linear-gradient(155deg,#19273d 0%,#101927 480px)';
  box.style.color='#eef5ff';box.style.padding='12px';box.style.border='1px solid #33435f';
  const top=add(box,'','display:flex;align-items:center;gap:12px;margin:2px 0 10px');
  const heading=candy?'糖果工厂 · '+(G.PCF?.ZH?.[job.arg]||job.arg)+'系':name(+job.arg)+' · '+tastes[job.taste].split(' / ')[0];
  if(!candy)chip(top,{i:+job.arg,s:0},58);
  else if(world?.team?.length)chip(top,world.team[0],54);
  const head=add(top,'',space);
  add(head,candy?'糖厂培养':'能量方块','color:#8cdbce;letter-spacing:1px;font-size:11px;font-weight:750');
  add(head,heading,'font-size:17px;font-weight:800;line-height:1.4;letter-spacing:.3px');
  const time=new Date(job.snap.lastTick||job.snap.readAt||Date.now()).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  add(head,time+' 北京 · 剩 '+job.left+' 次'+(cacheHit?' · 已缓存':''),soft);
  if(!now){add(box,res.unavailable?'没有可用的出战成员。':'本轮已结束，今天没有额外收益。',warn);return}
  const immediate=res.rows.find(x=>x.paid&&x.cost.ok);
  const tested=accurate?.rows?.slice(1)||[];
  const winner=tested.filter(x=>x.improves&&!x.modeled&&x.affordable).sort((a,b)=>b.reward-a.reward)[0];
  const advice=accurate?(winner?(accurate.n<32?'有提升迹象，先补到 32 趟':winner.title+' · 样本收益较高'):'本次对比先省下材料'):'先比奖励，再花糖';
  const msg=candy?advice:gate>now.cap?'已到最高奖励档':immediate?'优先练 '+nm(immediate):'先省下材料';
  const hero=add(box,'',space+'padding:12px 13px;background:#0d192a;border:1px solid #263f52;border-radius:12px;margin:9px 0');
  const metrics=add(hero,'','display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:8px');
  for(const [k,v,tint] of [['不培养',fmt(now.score),'#f8fcff'],['下一档',gate>now.cap?'已满':gate,'#ffdb78'],['全图鉴参考',fmt(world.score),'#a7d3ff']]){
    const cell=add(metrics,'','text-align:center;min-width:0');add(cell,k,soft+';font-size:12px');
    const value=add(cell,String(v),'font:750 clamp(17px,4vw,23px)/1.4 system-ui;font-variant-numeric:tabular-nums;color:'+tint);
    if(v!=='已满')add(value,' '+unit,'font:500 12px system-ui','span');
  }
  const track=add(hero,'','height:6px;background:#2d405b;border-radius:6px;margin:6px 0 12px;overflow:hidden');
  add(track,'','height:100%;border-radius:6px;background:linear-gradient(90deg,#5eaff9,#62e3c0);width:'+Math.max(0,Math.min(100,100*(1-(gate-now.score)/(candy?5:1))))+'%');
  add(hero,msg,strong+';font-size:15px;margin-bottom:3px');
  add(hero,'每次 '+reward(now),soft);
  if(!candy){
    add(hero,'奖励上限 '+now.cap+' 档 · '+(gate>now.cap?'已到顶':cross(now))+' · 小数只表示下一档进度',soft);
    add(hero,immediate?'单练每次 '+difference(immediate.after):'当前可练的单项里，没找到能多拿奖励的方案。',immediate?strong:warn);
  }else if(accurate){
    add(hero,'不培养 · '+now.hits+'/'+accurate.n+' 趟达到 '+gate+' 层',soft);
    if(winner)add(hero,winner.title+' 每趟 '+payout(winner.delta),strong);
    else if(tested.length)add(hero,'已复核的方案中，未找到材料够且奖励更高的组合。',warn);
  }else add(hero,'快算只用于初筛。下方可选成员，用相同的战斗样本复核。',warn);
  if(res.previous?.team?.length)add(hero,'原预设'+(candy&&!accurate?.prior?'快算':'')+' '+fmt(accurate?.prior?.score??res.previous.score)+unit+' · 换队收益不计入培养',soft);
  const player=fold(box,'查看不花材料的参照队');
  strip(player,now.team);
  if(!candy)add(player,'按顺序编队。当天出战次数和成员顺序都会影响结果。',soft);
  function result(el,x,more=false){
    if(!x?.after){add(el,x?.reason==='conflict'?'不能同队，已排除这组。':'没有能让所选成员一起上场的队。',warn);return}
    const r=x.after;
    add(el,(candy?(r.screen?'快算 ':'复核 '):'')+fmt(x.baseline.score)+' → '+fmt(r.score)+unit+'（'+signed(r.gain)+'） · 每次 '+difference(r),x.paid&&!x.modeled?strong:'color:#ebf5ff');
    if(!candy||!r.screen)add(el,(x.modeled?'模拟 · ':'')+(gate>r.cap?'已封顶':cross(r))+(x.modeled?' · 获取后需要重算':''),soft);
    if(!x.improves&&!x.modeled&&!r.screen)add(el,'未超过不培养的队伍，保留原队。',warn);
    if(x.cost&&!x.cost.ok&&!x.modeled)add(el,'当前材料不足或费用待核。',warn);
    if(more){
      add(el,priceLabel(x.cost),soft);
      const t=fold(el,'上场顺序与替换');
      const dropped=x.baseline.team.filter(a=>!r.team.some(b=>a.u===b.u));
      if(dropped.length)add(t,'换下 '+dropped.map(nm).join('、'),soft);
      strip(t,r.team);
    }
  }
  const controls=add(box,'','display:flex;gap:6px;flex-wrap:wrap;margin:8px 0');
  const cta=button(controls,'',()=>run([...picks],false));
  const status=add(box,'',soft);status.dataset.status403='1';
  const update=()=>{cta.textContent=picks.size?'合练 '+picks.size+' 只':'勾选后合练';cta.disabled=!picks.size;cta.style.opacity=picks.size?'1':'.65'};
  const checks=[];
  const select=(el,x,text)=>{
    const line=add(el,'',space+'display:flex;gap:10px;align-items:center;cursor:pointer;font-weight:700;padding:6px 0;min-height:44px','label');
    const cb=document.createElement('input');cb.type='checkbox';cb.checked=picks.has(x.key);cb.dataset.key403=x.key;
    cb.style.cssText='flex:0 0 auto;width:21px;height:21px;margin:0 2px 0 0;accent-color:#46c4ae;cursor:pointer';
    checks.push(cb);chip(line,x,54);
    const meta=add(line,'','flex:1;min-width:0','span');
    add(meta,text.replace('✨','异色 '),'font-size:14px;line-height:1.45;font-weight:750;display:block;color:#f0f6ff','span');
    if(x.now)add(meta,x.now.l+' 级 · '+x.now.r+' 阶'+(x.ready?' · 已练满':''),soft+';display:block;font-weight:500','span');
    else add(meta,'未拥有',warn+';display:block;font-size:12px','span');
    if(x.after)add(line,signed(x.after.gain)+' '+unit,'font-weight:700;font-size:13px;font-variant-numeric:tabular-nums;color:'+(x.after.gain>0?'#7de8c4':'#b6c6db'),'span');
    line.append(cb);
    cb.onchange=()=>{
      if(cb.checked)picks.add(x.key);else picks.delete(x.key);
      for(const node of checks)node.checked=picks.has(node.dataset.key403);update();
    };
  };
  update();button(controls,'清空',()=>{picks.clear();checks.forEach(cb=>cb.checked=false);update()});
  if(candy)button(controls,'逐趟复核',()=>inspect(status));
  button(controls,'重新计算',()=>run([...picks],true));
  if(res.chosen){
    const chosen=add(box,'',rowCSS);chosen.dataset.combo403='1';add(chosen,'所选合练 · '+names(res.chosen.keys),strong);
    strip(chosen,res.chosen.keys.map(labelKey),false);result(chosen,measured(res.chosen),true);
    if(candy&&res.chosen.after&&!accurate)add(chosen,'点击「逐趟复核」比较不练、练后及换回原个体。',soft);
  }
  if(accurate)api.showExact(status,accurate);
  const paid=res.rows.filter(x=>x.paid&&x.cost.ok);
  const solo=fold(box,'今天练谁 · '+res.rows.length+' 项对比',true);
  if(!paid.length)add(solo,'以下是对比结果。未跨档或材料不足时，先不投入。',soft);
  if(!res.rows.length)add(solo,'候选均已练满或暂不可用。',soft);
  function option(list,x,i){
    const el=add(list,'',space+'background:#1a2940;border:1px solid #304561;padding:6px 10px;border-radius:12px;margin:8px 0;');el.dataset.row403=x.key;
    x=measured(x);
    select(el,x,(i+1)+'. '+nm(x));
    add(el,'目标 100 级 5 阶 · '+tastes[x.plus]+' '+fmt(x.level)+' → 25',soft);
    result(el,x);const costs=fold(el,'材料与上场顺序');
    add(costs,'目标减项 '+tastes[x.minus]+' · '+priceLabel(x.cost),soft);
    if(x.after)strip(costs,x.after.team);
    if(x.reuse?.length)add(costs,'同口味也入围 '+x.reuse.join('、')+'，需按当期复算。',strong);
  }
  res.rows.forEach((x,i)=>option(solo,x,i));
  if(res.alternates?.length){
    const more=fold(box,'更多对比 · '+res.alternates.length+' 只');
    const expand=()=>{if(more.open){
      more.removeEventListener('toggle',expand);
      res.alternates.forEach((x,i)=>option(more,x,i+res.rows.length));
    }};
    more.addEventListener('toggle',expand);
  }
  const joint=fold(box,'前 1 至 4 名一起练');
  if(!res.joint.length)add(joint,'没有可合练的成员。',soft);
  for(const row of res.joint){
    const el=add(joint,'',rowCSS);strip(el,row.keys.map(labelKey),false);add(el,names(row.keys),strong);result(el,measured(row),true);
  }
  const route=fold(box,'长期路线 · 每轮最多两只');
  add(route,'同一主题再次出现时按累计队伍复算。没跨档可以攒材料，不必每轮练满两只。',soft);
  if(!res.route.length)add(route,'该参考队已练成。',strong);
  for(const [i,row] of res.route.entries()){
    const el=add(route,'',rowCSS);add(el,'第 '+(i+1)+' 轮　'+names(row.add),strong);strip(el,row.add.map(labelKey),false);result(el,row,true);
  }
  const ref=fold(box,'全图鉴候选 · '+res.sources.length+' 只');
  add(ref,'全图鉴独立初筛，按满图鉴加成和满培养估算。只比较合法队伍，未穷举所有组合。',soft);
  add(ref,'每次 '+reward(world)+' · '+(candy?'模型快算':cross(world))+' · 仅供长期参考',soft);
  team(ref,'参考队上场顺序',world.team);
  for(const [idx,x]of res.sources.entries()){
    const el=add(ref,'',rowCSS);select(el,x,(idx+1)+'. '+nm(x));
    const have=x.now?(x.can?'已有':'暂时占用')+' · '+x.now.l+' 级 '+x.now.r+' 阶'+(x.ready?' · 已练满':''):'未拥有';
    add(el,have+' · '+tastes[x.plus]+' '+fmt(x.level)+' / 25',soft);
    if(!x.now)add(el,x.where,soft);else if(!x.can)add(el,'等派遣或占用结束后再核对。',warn);
    if(x.reuse?.length)add(el,'同口味也入围 '+x.reuse.join('、'),strong);
  }
  add(box,'普通和异色分开计算，已练满的个体不占培养名额。结果只适用于这次活动与当前存档。',soft);
  if(prior)box.scrollTop=prior;
}
function controller(makeWorker,url,name,portrait){
  const store=(G.browser||G.chrome)?.storage?.local;
  const cache=new Map(),picks=new Set();
  let context,serial=0,worker,timer,el,summary,activeKey='',latest,exact,storedKey='',stockKey='',hadCache=false;
  function cancel(){serial++;clearTimeout(timer);worker?.terminate();worker=null}
  function stop(){cancel();picks.clear();activeKey='';el=latest=exact=context=summary=null}
  const current=id=>serial===id&&el?.isConnected&&context&&context.day===PCP.ugDate()&&!document.hidden;
  function save(o){try{store?.set(o)?.catch?.(()=>{})}catch{}}
  function writeProof(r,trialCount=0){
    const j=context;
    if(!j||!r||!PCP.ugOwner(j.snap)||!j.left||r.team.length!==(j.kind==='bloc'?10:6))return;
    if(j.kind==='candy'&&!trialCount)return;
    const proof={day:j.day,kind:j.kind,arg:j.arg,taste:j.taste,used:j.used,sig:PCP.eventSignature(j.snap,j.kind),
      team:r.team.map(m=>m.u),got:r.got,rb:r.rb,lo:r.low,hi:r.high,score:r.score,pay:r.pay,n:trialCount,at:Date.now()};
    if(PCP.checkedTeam403(j.snap,j.kind,j.arg,j.taste,proof))save({['pcpChecked403_'+j.kind]:proof});
  }
  function showExact(status,data){
    status.replaceChildren();
    add(status,'同一批 '+data.n+' 趟完整战斗 · 过 '+data.gate+' 层',strong);
    for(const row of data.rows){
      const el=add(status,'',rowCSS);
      add(el,row.title+'　'+fmt(row.score)+' 层 · '+row.hits+'/'+data.n+'（'+fmt(row.hits/data.n*100)+'%）','font-weight:700;color:#e3f9f9');
      if(row.delta)add(el,'每趟 '+payout(row.delta)+(row.improves?'':' · 保留不培养的队伍'),row.improves?strong:warn);
      else add(el,'每趟 '+Object.entries(row.pay).map(([k,v])=>items[k]+' '+fmt(v)).join('、'));
      add(el,row.team.map(m=>(m.s?'✨':'普通 ')+name(m.i)).join('、'));
    }
    add(status,'复算有波动，样本差距小时不建议花材料。'+(data.n<32?' 可接着补 20 趟。':''),soft);
    if(data.n<32)button(status,'继续补到 32 趟',()=>inspect(status,32));
  }
  function paint(){
    if(!latest||!el?.isConnected)return;
    screen(el,latest,context,{name,portrait,picks,run,stop,inspect,showExact,accurate:exact,cacheHit:hadCache});
    if(summary)summary.textContent=latest.now?'今日培养 · 当前 '+fmt(latest.now.score)+(latest.kind==='bloc'?' 档':' 层')+' · 展开对比':'查看今日培养';
  }
  function memo(){
    if(!latest)return;
    const entry={key:storedKey,res:latest,exact};
    if(cache.size>=6)cache.delete(cache.keys().next().value);
    cache.set(storedKey,entry);
    if(PCP.ugOwner(context.snap))save({['pcpGraduate403_'+context.kind]:entry});
  }
  function fail(id,text){
    if(!current(id))return;
    cancel();el.dataset.graduate403='error';el.replaceChildren();
    add(el,text,warn);button(el,'重试',()=>run([...picks],true));
    if(summary)summary.textContent='培养计算未完成 · 展开重试';
  }
  async function run(keys=[],force=false){
    cancel();const id=serial,job=context;
    if(!current(id))return;
    const slot='pcpGraduate403_'+job.kind;
    storedKey=activeKey+'|'+keys.join(',');
    latest=exact=null;hadCache=false;
    el.dataset.graduate403='loading';el.replaceChildren();
    add(el,keys.length?'正在重新组队，核对合练后能否上场…':'正在比较不花材料的队伍和全图鉴参考队…',soft);
    button(el,'停止计算',()=>fail(id,'已停止'));
    if(!force){
      let hit=cache.get(storedKey);
      if(!hit&&store&&PCP.ugOwner(job.snap))try{hit=(await store.get(slot))?.[slot]}catch{}
      if(!current(id))return;
      if(hit?.key===storedKey&&hit?.res?.kind===job.kind){
        latest=hit.res;exact=hit.exact;hadCache=true;refreshPrices();paint();
        if(job.kind==='bloc')writeProof(latest.now);
        else if(exact?.n>=32)writeProof(exact.rows[0],exact.n);
        return;
      }
    }
    timer=setTimeout(()=>fail(id,'本次计算超时，请重试。'),45000);
    try{
      const w=await makeWorker('evtworker.js');
      if(!current(id)){w.terminate();return}
      worker=w;
      w.onerror=w.onmessageerror=()=>fail(id,'计算中断，请重试。');
      w.onmessage=({data})=>{
        if(!current(id))return;
        if(data.t==='fail')return fail(id,'未能核对活动和阵容，请重试。');
        if(data.t!=='done')return;
        clearTimeout(timer);w.terminate();worker=null;
        latest=data.res;refreshPrices();memo();paint();
        if(job.kind==='bloc')writeProof(latest.now);
      };
      w.postMessage({...job,base:url,graduate403:true,picks:keys,deep:force});
    }catch{fail(id,'当前无法启动培养模拟。')}
  }
  async function inspect(status,n=12){
    const job=context,r=latest;
    if(!r||r.kind!=='candy'||!r.now||worker)return;
    if(exact?.n>=n){showExact(status,exact);return}
    cancel();const id=serial;
    const targets=[],before=[],after=[],signature=t=>JSON.stringify(t.map(m=>[m.i,m.u,m.l,m.r,m.s,m.taste,m.b]));
    const seen=new Map();
    function addTeam(group,title,row,source){
      if(!row?.team?.length||row.team.length!==6||!PCF.legal(row.team))return;
      const key=signature(row.team);let obj=seen.get(key);
      if(!obj){obj={team:row.team,title};seen.set(key,obj);targets.push(obj)}
      if(source)Object.assign(obj,{keys:source.keys,affordable:!!source.cost?.ok,modeled:!!source.modeled});
      if(!group.includes(obj))group.push(obj);
      return obj;
    }
    const snap=job.snap;
    addTeam(before,'当前参照',r.now);
    addTeam(before,'关卡对策',r.matchup);
    const prior=addTeam(before,'原预设',r.previous);
    addTeam(before,'当前推荐',r.actual);
    if(r.chosen?.after){
      addTeam(before,'同队未培养',r.chosen.baseline);
      const restore=t=>t.map(m=>snap.mons.find(x=>String(x.u)===String(m.u))).filter(Boolean);
      addTeam(before,'换回原个体',{team:restore(r.chosen.after.team)});
      addTeam(after,r.chosen.modeled?'合练后（假设获得）':'合练后',r.chosen.after,r.chosen);
    }else{
      for(const row of (r.challengers||[]).slice(0,2))addTeam(before,'已有替补队',row);
      const byUid=new Map(snap.mons.map(m=>[String(m.u),m]));
      for(const x of r.rows.filter(x=>x.cost.ok&&x.after).slice(0,2)){
        addTeam(before,'同队未培养',{team:x.after.team.map(m=>byUid.get(String(m.u))).filter(Boolean)});
        addTeam(after,'练满 '+(x.s?'异色 ':'普通 ')+name(x.i),x.after,x);
      }
    }
    if(!before.length){status.textContent='当前可用成员不足六只。';return}
    status.replaceChildren();const stat=add(status,'正在准备完整战斗…');
    const abort=text=>{if(!current(id))return;cancel();status.textContent=text};
    button(status,'停止复核',()=>abort('已停止。已核对的进度会保留，下次从断点继续。'));
    let j=0,resume404;
    const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>abort('本次复核超时，可重新复核。'),90000)};
    try{
      const w=await makeWorker('candy-worker.js');
      if(!current(id)){w.terminate();return}
      worker=w;
      const checkpoints=targets.map(t=>PCF.replay404(snap,t.team,job.day,job.arg,n,store));
      if(store?.get){
        try{
          const saved=await store.get(checkpoints.filter(Boolean).map(x=>x.name));
          for(const record of checkpoints)record?.load(saved);
        }catch{}
      }
      if(!current(id)){w.terminate();return}
      function next(){
        resume404=checkpoints[j];
        arm();stat.textContent='复核第 '+(j+1)+' / '+targets.length+' 组 · '+(resume404?.count||0)+' / '+n+' 趟';
        if(resume404?.count===n)return w.onmessage({data:resume404.prefix});
        const story=snap.story||{},mons=targets[j].team.map(({u,i,l,r,s,taste,b})=>({u,i,l,r,s,taste,b,x:0}));
        w.postMessage({experiment:{mode:'candy',day:job.day,type:job.arg,native224:true,paired403:n,prefix404:resume404?.prefix,floors313:true,mons,team:mons.map(m=>m.u),
          seed:snap.seed,chapter:story.chapter||0,unlocked:story.unlocked||0,badges:story.badges||[],autoSwitch:snap.autoSwitch!==false,
          dexCaught:snap.dexCaught||[],dexShiny:snap.dexShiny||[],buddy:snap.buddy,items:{},wildN:0,buffs:{},roam:{at:{},caught:[]}}});
      }
      w.onerror=w.onmessageerror=()=>abort('复核失败，未采用不完整的结果。');
      w.onmessage=({data})=>{
        if(!current(id))return;
        if(data.partial){resume404?.record(data);arm();stat.textContent='复核第 '+(j+1)+' 组 · '+data.n+' / '+n+' 趟';return}
        const cur=targets[j],result=PCF.settle314(cur.team,data,n);
        if(!result)return abort('战斗结果与糖果结算未对上，已停止推荐。');
        resume404?.record(data);
        const pay=G.PCGraduate.candyPay(PCF,result.floors);
        Object.assign(cur,{score:result.avg,low:result.lo,high:result.hi,pay,reward:result.payout.mean,hits:result.floors.filter(x=>x>=r.gate).length});
        if(++j<targets.length)return next();
        clearTimeout(timer);w.terminate();worker=null;
        const best=before.sort((a,b)=>b.reward-a.reward||b.score-a.score)[0];
        best.title='不培养 · 本批最佳';
        for(const x of after)if(x!==best){
          x.delta=Object.fromEntries(Object.keys(pay).map(k=>[k,x.pay[k]-best.pay[k]]));x.improves=x.reward>best.reward;
        }
        exact={n,gate:r.gate,prior:prior&&{score:prior.score,pay:prior.pay},rows:[best,...after.filter(x=>x!==best)]};
        if(n>=32)writeProof(best,n);
        memo();paint();
      };
      next();
    }catch{abort('无法载入完整战斗。')}
  }
  function refreshPrices(){
    if(!latest||!G.PCC?.trainingPrice172)return;
    const s=context.snap,by=new Map(s.mons.map(m=>[String(m.u),m]));
    for(const r of [...latest.rows,...(latest.alternates||[]),...latest.joint,...latest.route,latest.chosen].filter(Boolean)){
      if(!r.cost||!r.keys)continue;
      const ms=r.keys.map(k=>by.get(String(latest.costIds?.[k]))).filter(Boolean);
      if(ms.length!==r.keys.length)continue;
      const c=r.cost;
      const p=G.PCC.trainingPrice172(ms,s);
      if(p&&p.missing!=null)c.p=p;
      for(const k of Object.keys(c.need))c.have[k]=s.items?.[k]||0;
      c.ok=!c.unknown&&!r.modeled&&c.p?.missing===0&&c.p?.short===0&&Object.keys(c.need).every(k=>c.have[k]>=c.need[k]);
      const checked=exact?.rows?.find(x=>x.keys&&x.keys.join()===r.keys.join());
      if(checked)checked.affordable=c.ok;
    }
  }
  function mount(node,job,head,plans){
    const key=signature(job);
    // A picker result is optional input for the next comparison. Its arrival must
    // never remount a live comparison or reset the active progress indicator.
    const prior=plans?.[plans?.['last|'+job.kind+'|'+job.arg]?.key]?.res;
    if(prior?.eventSignature===PCP.eventSignature(job.snap,job.kind)&&!prior.preview314&&
        (job.kind==='candy'?prior.type===job.arg:prior.taste===job.taste&&prior.attempt===job.used+1))job.team=prior.team;
    const stock=JSON.stringify([job.snap.under?.gems,Object.keys(items).map(k=>job.snap.items?.[k])]);
    if(activeKey===key&&el===node){
      context=job;summary=head;
      if(stockKey!==stock&&latest&&!worker){stockKey=stock;refreshPrices();paint()}
      return;
    }
    stop();context=job;summary=head;el=node;activeKey=key;stockKey=stock;
    node.style.maxHeight=head?'65vh':'none';node.style.overflow=head?'auto':'visible';
    if(head)head.textContent='今日培养 · 正在比较奖励';
    run();
  }
  return {mount,stop};
}
G.PCGraduateView={controller,signature,priceLabel};
})(globalThis);
