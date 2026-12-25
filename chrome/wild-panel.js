// Empty-period advice. A worker belongs to the displayed period. A moving
// counter invalidates a result but never starts a new scan every few seconds.
(function(P){
'use strict';
const names={'cheri-berry':'樱子果','bluk-berry':'墨莓果','nanab-berry':'蕉香果','enigma-berry':'谜芝果',
  'razz-berry':'蔓莓果','golden-razz-berry':'金色蔓莓果','starf-berry':'星桃果'};
const skies={rain:'雨',storm:'雷暴',sun:'大晴天',snow:'雪',fog:'雾',gale:'大风',ash:'火山灰',
  sand:'沙暴',blizzard:'暴风雪',indoor:'室内',clear:'晴'};
const messages={full:'仓库已满，先留一个空位。',off:'先打开游戏捕捉开关。',shiny:'先处理眼前的异色。',
  missing:'资料不全，尚未算出组合。',pace:'等遇怪速度稳定后，再比较出发时间和果效。',
  reserved:'这次或更早已有预约，先保留原计划。',limit:'按当前库存和序号，换图或等待也没找到能投中的组合。',
  empty:'未来 8 小时内，按现有库存和筛选没找到能保留的组合。'};
let active=null,attempt='',seq=0;
const cache=new Map();
function input(s,view,filter,now){
  const {wildN,story,patternZone,wildPace,wildGifts,buffs,capture505,linkSide,roam,dexCaught,dexLost,dexHere,dexShiny,huntCapture}=s;
  const snap={seed:{id:s.seed.id,since:s.seed.since},wildN,story:{unlocked:story.unlocked},patternZone,wildPace,wildGifts,buffs,
    capture505,linkSide:linkSide||s.link?.side,roam,dexCaught,dexLost,dexHere,dexShiny,huntCapture,
    items:Object.fromEntries(Object.keys(names).map(k=>[k,s.items?.[k]||0])),
    mons:(s.mons||[]).map(m=>({i:m.i,s:m.s,link89:m.link89,towerRegion:m.towerRegion,lent:!!(m.lent||m.borrowed)})),
    team:[...P.wildShinyIndex(s).monShiny].map(i=>({i,s:1}))};
  const options={filter,period:view.period,regs:view.open521,reserved:[...view.qByAtMap.keys()].map(Number).sort((a,b)=>a-b)};
  const owner=P.ugOwner(s);
  const identity=[owner,filter,view.period,view.reg,view.regions.map(r=>r.next?.at).join(','),options.reserved.join(',')].join('/');
  const stamp=JSON.stringify([snap,options,Math.floor(now/60000),new Date(now).getTimezoneOffset(),
    Object.values(buffs||{}).map(b=>b?.until>now),Object.values(roam?.at||{}).map(x=>x?.until>now)]);
  return {snap,identity,key:identity+'|'+P.inputHash(stamp),options:{...options,now}};
}
function stop(){
  if(active){clearTimeout(active.timer);active.worker.terminate();active=null}
}
function panel({s,view,filter,escape:esc,name,place,isCurrent,refresh,force=false}){
  if(!s?.seed||!view?.open521?.length||view.owner!==P.ugOwner(s)||!s.story)return '';
  const now=Date.now();
  const status=s.rst?.battleShiny?'shiny':s.capture505?.on===false?'off':s.capture505?.full?'full':
    !(s.wildPace?.n===s.wildN&&s.wildPace?.owner===view.owner&&P.wildEta(s.wildPace,100,now))?'pace':'';
  const card=html=>'<div class="wild-empty-rec" data-combo521 style="overflow-wrap:anywhere">'+html+'</div>';
  if(status){stop();return card('<span class="sub">'+messages[status]+'</span>')}
  const req=input(s,view,filter,now);
  if(active&&active.key!==req.key)stop();
  const result=cache.get(req.key);
  const button='<button class="chip" type="button" data-retry521>重查本期组合</button>';
  if(result){
    if(!result.rows?.length)return card('<span class="sub">'+(messages[result.why]||messages.missing)+'</span>'+
      (result.why==='missing'?button:''));
    const time=t=>{const d=new Date(t+28800000).toISOString(),today=new Date(now+28800000).toISOString();
      return (d.slice(0,10)===today.slice(0,10)?'':d.slice(5,10)+' ')+d.slice(11,19)};
    const lines=result.rows.map(r=>{
      const berries=r.use.map(v=>esc(names[v.key])+' ×'+v.n+(v.replace?'（会替换'+esc(names[v.replace]||'同类果')+'）':'')).join('、');
      const where=place(r);
      const changes=r.at!==view.regions.find(x=>x.reg===r.reg)?.next?.at;
      const reg=view.reg!=='all'&&view.reg!==r.reg?'换地区 · ':'';
      return '<div style="padding:4px 0"><b>'+esc(name(r.id))+'</b> · '+({miss:'新图鉴',gone:'曾有',have:'已持有'})[r.state]+
        (r.stage<1?' · 此形态约 '+Math.round(100*r.stage)+'%':'')+'<br>'+reg+esc(r.label)+(where?' · '+esc(where):'')+' · 第 '+r.part+' 段<br>'+
        (r.start<=now?'现在':time(r.start))+'出发 · '+(berries?'出发时用'+berries:'不用新果')+
        '<br>约 '+time(r.end)+' 遇到 · '+({day:'白天',night:'夜间',morning:'清晨'})[r.phase]+' / '+esc(skies[r.sky||'clear']||r.sky)+
        ' · 还差 '+r.left+' 只'+(changes?' · 序号变为 #':' · 序号 #')+r.at+'</div>';
    });
    return card('<b>本期可试</b> · 预计能抓并保留'+lines[0]+(lines.length>1?'<details><summary>其他选法</summary>'+lines.slice(1).join('')+'</details>':'')+
      '<small>北京时间，等候期间不刷野。按当前速度估算，换速或换图后再核对。各选法互斥，不会自动用果。'+
      (req.options.reserved.length?'后面仍有预约，改条件前请核对。':'')+'</small>');
  }
  if(!active&&(force||attempt!==req.identity)&&!document.hidden){
    attempt=req.identity;
    try{
      const worker=new Worker('worker.js'),token=++seq;
      active={worker,key:req.key,token};
      const finish=data=>{
        if(token!==active?.token)return;
        stop();
        if(!isCurrent()||document.hidden||!document.querySelector('#wild-results [data-combo521]'))return;
        if(cache.size>=4)cache.delete(cache.keys().next().value);
        cache.set(req.key,data);
        refresh();
      };
      worker.onerror=()=>finish({why:'missing'});
      worker.onmessage=e=>finish(e.data);
      active.timer=setTimeout(()=>finish({why:'missing'}),13000);
      worker.postMessage({t:'options521',snap:req.snap,options:req.options});
    }catch(_){stop();return card(messages.missing+button)}
  }
  return card(active?'<span role="status">正在比较换图、用果和未来 8 小时的出发时间…</span>':button);
}
function retry(){stop();cache.clear();attempt=''}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
Object.assign(P,{wildPanel521:panel,retryWild521:retry,stopWild521:stop});
})(PCP);
