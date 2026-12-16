// Paired route replays run at build time. Only the user's conversion rates run here.
(function(G){
'use strict';
const fixed=[
{"ch":13,"id":72571,"name":"超级火焰鸡","h":12,"trials":1200,"wins":1199,"down":1,"xp":79175646,"cash":234162,"sales":0,"rare":0,"big":0.0,"xl":0.0,"sec":46,"map":"关都第14章「联盟冠军」"},
{"ch":29,"id":74451,"name":"超级烈咬陆鲨","h":12,"trials":1000,"wins":1000,"down":0,"xp":82178965,"cash":251101,"sales":0,"rare":0,"big":0.0,"xl":0.0,"sec":43,"map":"城都第16章「联盟冠军」"},
{"ch":30,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":38596458,"cash":495730,"sales":77016,"rare":0,"big":0.55,"xl":0.0,"sec":99,"map":"城都第17章「白银山」"},
{"ch":30,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":38849463,"cash":494327,"sales":78351,"rare":0,"big":0.54,"xl":0.0,"sec":99,"map":"城都第17章「白银山」"},
{"ch":47,"id":72571,"name":"超级火焰鸡","h":12,"trials":800,"wins":800,"down":0,"xp":79286248,"cash":249961,"sales":0,"rare":0,"big":0.0,"xl":0.0,"sec":43,"map":"丰缘第17章「联盟冠军」"},
{"ch":56,"id":146,"name":"火焰鸟","h":12,"trials":200,"wins":200,"down":0,"xp":13975933,"cash":535970,"sales":204575,"rare":0,"big":0.0,"xl":3.21,"sec":45,"map":"神奥第9章「银河队基地」"},
{"ch":64,"id":72571,"name":"超级火焰鸡","h":12,"trials":200,"wins":200,"down":0,"xp":70516327,"cash":280080,"sales":0,"rare":0,"big":0.0,"xl":0.0,"sec":46,"map":"神奥第17章「联盟冠军」"},
{"ch":65,"id":643,"name":"莱希拉姆","h":12,"trials":200,"wins":200,"down":0,"xp":43335019,"cash":554203,"sales":276021,"rare":0,"big":0.0,"xl":0.39,"sec":139,"map":"神奥第18章「严酷山」"},
{"ch":65,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":44240566,"cash":550903,"sales":264406,"rare":0,"big":0.0,"xl":0.0,"sec":140,"map":"神奥第18章「严酷山」"},
{"ch":75,"id":409,"name":"战槌龙","h":12,"trials":200,"wins":200,"down":0,"xp":16329567,"cash":644493,"sales":214029,"rare":0,"big":0.0,"xl":0.0,"sec":94,"map":"合众第10章「传说徽章」"},
{"ch":76,"id":409,"name":"战槌龙","h":12,"trials":200,"wins":200,"down":0,"xp":17951649,"cash":519120,"sales":190760,"rare":0,"big":0.6,"xl":0.0,"sec":89,"map":"合众第11章「冠军之路」"},
{"ch":82,"id":74451,"name":"超级烈咬陆鲨","h":12,"trials":800,"wins":800,"down":0,"xp":72676550,"cash":364388,"sales":0,"rare":0,"big":0.0,"xl":0.0,"sec":45,"map":"合众第17章「魁奇思」"},
{"ch":83,"id":72571,"name":"超级火焰鸡","h":12,"trials":1200,"wins":1199,"down":1,"xp":38766005,"cash":602899,"sales":442252,"rare":0,"big":0.743,"xl":0.482,"sec":125,"map":"合众第18章「巨人洞窟」"},
{"ch":83,"id":483,"name":"帝牙卢卡","h":22,"trials":1400,"wins":1400,"down":0,"xp":37736702,"cash":596586,"sales":361476,"rare":0,"big":0.72,"xl":0.274,"sec":150,"map":"合众第18章「巨人洞窟」"},
{"ch":93,"id":409,"name":"战槌龙","h":12,"trials":1400,"wins":1400,"down":1,"xp":15584632,"cash":994182,"sales":145834,"rare":0,"big":0.0,"xl":1.001,"sec":121,"map":"卡洛斯第10章「闪焰队」"},
{"ch":93,"id":409,"name":"战槌龙","h":22,"trials":1400,"wins":1400,"down":1,"xp":15574904,"cash":992605,"sales":148814,"rare":0,"big":0.0,"xl":1.043,"sec":121,"map":"卡洛斯第10章「闪焰队」"},
{"ch":94,"id":146,"name":"火焰鸟","h":12,"trials":200,"wins":200,"down":0,"xp":18692891,"cash":815429,"sales":207661,"rare":0,"big":0.0,"xl":0.61,"sec":89,"map":"卡洛斯第11章「冰山徽章」"},
{"ch":95,"id":71271,"name":"超级凯罗斯","h":12,"trials":200,"wins":200,"down":0,"xp":21403073,"cash":776791,"sales":306593,"rare":0,"big":0.92,"xl":0.31,"sec":118,"map":"卡洛斯第12章「冠军之路」"},
{"ch":100,"id":72571,"name":"超级火焰鸡","h":12,"trials":1200,"wins":1200,"down":0,"xp":75105890,"cash":503028,"sales":0,"rare":0,"big":0.0,"xl":0.0,"sec":43,"map":"卡洛斯第17章「联盟冠军」"}];
const daily=[
{"day":0,"type":"poison","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":43727780,"cash":937292,"sales":124166,"rare":0,"big":0.397,"xl":0.0,"sec":136,"map":"卡洛斯第18章「打败联盟后」"},
{"day":1,"type":"dragon","ch":101,"id":484,"name":"帕路奇亚","h":12,"trials":200,"wins":200,"down":0,"xp":43459496,"cash":927535,"sales":128709,"rare":0,"big":0.0,"xl":0.265,"sec":138,"map":"卡洛斯第18章「打败联盟后」"},
{"day":2,"type":"normal","ch":101,"id":484,"name":"帕路奇亚","h":12,"trials":200,"wins":200,"down":0,"xp":41918466,"cash":926669,"sales":137129,"rare":0,"big":0.0,"xl":0.0,"sec":137,"map":"卡洛斯第18章「打败联盟后」"},
{"day":3,"type":"steel","ch":101,"id":382,"name":"盖欧卡","h":12,"trials":200,"wins":200,"down":0,"xp":41721515,"cash":893898,"sales":142661,"rare":0,"big":0.0,"xl":0.126,"sec":143,"map":"卡洛斯第18章「打败联盟后」"},
{"day":4,"type":"dark","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":42621057,"cash":942056,"sales":147858,"rare":0,"big":0.533,"xl":0.0,"sec":135,"map":"卡洛斯第18章「打败联盟后」"},
{"day":5,"type":"grass","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":43728708,"cash":947390,"sales":144756,"rare":0,"big":0.803,"xl":0.0,"sec":135,"map":"卡洛斯第18章「打败联盟后」"},
{"day":6,"type":"fire","ch":101,"id":484,"name":"帕路奇亚","h":12,"trials":200,"wins":200,"down":0,"xp":43427521,"cash":936526,"sales":115933,"rare":0,"big":0.262,"xl":0.0,"sec":136,"map":"卡洛斯第18章「打败联盟后」"},
{"day":7,"type":"water","ch":101,"id":484,"name":"帕路奇亚","h":12,"trials":200,"wins":200,"down":0,"xp":42840241,"cash":932261,"sales":103259,"rare":0,"big":0.0,"xl":0.396,"sec":136,"map":"卡洛斯第18章「打败联盟后」"},
{"day":8,"type":"bug","ch":101,"id":484,"name":"帕路奇亚","h":12,"trials":200,"wins":200,"down":0,"xp":42197417,"cash":922634,"sales":93936,"rare":0,"big":1.171,"xl":0.259,"sec":138,"map":"卡洛斯第18章「打败联盟后」"},
{"day":9,"type":"electric","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":42273666,"cash":922923,"sales":130469,"rare":0,"big":1.047,"xl":0.0,"sec":138,"map":"卡洛斯第18章「打败联盟后」"},
{"day":10,"type":"rock","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":43009957,"cash":926566,"sales":135820,"rare":0,"big":0.392,"xl":0.0,"sec":137,"map":"卡洛斯第18章「打败联盟后」"},
{"day":11,"type":"fairy","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":199,"down":1,"xp":42298323,"cash":923989,"sales":136192,"rare":0,"big":0.786,"xl":0.654,"sec":137,"map":"卡洛斯第18章「打败联盟后」"},
{"day":12,"type":"ground","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":42477051,"cash":940048,"sales":139549,"rare":0,"big":0.132,"xl":0.0,"sec":135,"map":"卡洛斯第18章「打败联盟后」"},
{"day":13,"type":"ghost","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":42775399,"cash":929967,"sales":149399,"rare":0,"big":0.392,"xl":0.0,"sec":137,"map":"卡洛斯第18章「打败联盟后」"},
{"day":14,"type":"flying","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":43810499,"cash":945374,"sales":125652,"rare":0,"big":0.396,"xl":0.0,"sec":135,"map":"卡洛斯第18章「打败联盟后」"},
{"day":15,"type":"ice","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":43082948,"cash":925809,"sales":153580,"rare":0,"big":1.573,"xl":0.263,"sec":137,"map":"卡洛斯第18章「打败联盟后」"},
{"day":16,"type":"fighting","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":42917649,"cash":936881,"sales":156944,"rare":0,"big":0.0,"xl":0.0,"sec":136,"map":"卡洛斯第18章「打败联盟后」"},
{"day":17,"type":"psychic","ch":101,"id":64602,"name":"焰白酋雷姆","h":12,"trials":200,"wins":200,"down":0,"xp":42846317,"cash":937148,"sales":131108,"rare":0,"big":0.0,"xl":0.0,"sec":136,"map":"卡洛斯第18章「打败联盟后」"},
{"day":0,"type":"poison","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":42964968,"cash":938074,"sales":158575,"rare":0,"big":0.398,"xl":0.0,"sec":136,"map":"卡洛斯第18章「打败联盟后」"},
{"day":1,"type":"dragon","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":44095946,"cash":942787,"sales":138545,"rare":0,"big":0.267,"xl":0.0,"sec":135,"map":"卡洛斯第18章「打败联盟后」"},
{"day":2,"type":"normal","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":42467468,"cash":931861,"sales":140698,"rare":0,"big":0.13,"xl":0.0,"sec":137,"map":"卡洛斯第18章「打败联盟后」"},
{"day":3,"type":"steel","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":42601922,"cash":929981,"sales":108408,"rare":0,"big":0.0,"xl":0.0,"sec":137,"map":"卡洛斯第18章「打败联盟后」"},
{"day":4,"type":"dark","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":42862587,"cash":942718,"sales":135023,"rare":0,"big":0.266,"xl":0.0,"sec":135,"map":"卡洛斯第18章「打败联盟后」"},
{"day":5,"type":"grass","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":43330880,"cash":937964,"sales":124737,"rare":0,"big":0.396,"xl":0.0,"sec":136,"map":"卡洛斯第18章「打败联盟后」"},
{"day":6,"type":"fire","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":42745936,"cash":935945,"sales":105326,"rare":0,"big":0.266,"xl":0.0,"sec":136,"map":"卡洛斯第18章「打败联盟后」"},
{"day":7,"type":"water","ch":101,"id":484,"name":"帕路奇亚","h":22,"trials":200,"wins":200,"down":0,"xp":43029262,"cash":930426,"sales":141809,"rare":0,"big":0.396,"xl":0.0,"sec":137,"map":"卡洛斯第18章「打败联盟后」"},
{"day":8,"type":"bug","ch":101,"id":382,"name":"盖欧卡","h":22,"trials":200,"wins":200,"down":0,"xp":41500259,"cash":914156,"sales":125484,"rare":0,"big":0.772,"xl":0.0,"sec":139,"map":"卡洛斯第18章「打败联盟后」"},
{"day":9,"type":"electric","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":42196549,"cash":924726,"sales":133139,"rare":0,"big":0.39,"xl":0.0,"sec":138,"map":"卡洛斯第18章「打败联盟后」"},
{"day":10,"type":"rock","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":42957006,"cash":920861,"sales":125796,"rare":0,"big":0.649,"xl":0.0,"sec":138,"map":"卡洛斯第18章「打败联盟后」"},
{"day":11,"type":"fairy","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":41597535,"cash":904987,"sales":135591,"rare":0,"big":0.641,"xl":0.0,"sec":141,"map":"卡洛斯第18章「打败联盟后」"},
{"day":12,"type":"ground","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":42897865,"cash":945011,"sales":126731,"rare":0,"big":0.0,"xl":0.268,"sec":135,"map":"卡洛斯第18章「打败联盟后」"},
{"day":13,"type":"ghost","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":42923289,"cash":929084,"sales":158638,"rare":0,"big":0.0,"xl":0.0,"sec":137,"map":"卡洛斯第18章「打败联盟后」"},
{"day":14,"type":"flying","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":43141055,"cash":942745,"sales":129157,"rare":0,"big":0.133,"xl":0.0,"sec":135,"map":"卡洛斯第18章「打败联盟后」"},
{"day":15,"type":"ice","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":42970377,"cash":927033,"sales":120352,"rare":0,"big":0.391,"xl":0.259,"sec":138,"map":"卡洛斯第18章「打败联盟后」"},
{"day":16,"type":"fighting","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":43466680,"cash":948968,"sales":145182,"rare":0,"big":0.0,"xl":0.0,"sec":134,"map":"卡洛斯第18章「打败联盟后」"},
{"day":17,"type":"psychic","ch":101,"id":64602,"name":"焰白酋雷姆","h":22,"trials":200,"wins":200,"down":0,"xp":43129647,"cash":931102,"sales":144453,"rare":0,"big":0.13,"xl":0.0,"sec":137,"map":"卡洛斯第18章「打败联盟后」"}];
const odds=2.310625/2500,fields={spent:'投入币',back:'返币',s:'S 糖',m:'M 糖',xl:'XL 糖',big:'特大糖',rare:'神奇糖果',sale:'树果、进化道具卖价与现金合计 ₽'};
const types={normal:'一般',fire:'火',water:'水',grass:'草',bug:'虫',electric:'电',rock:'岩石',fairy:'妖精',ground:'地面',ghost:'幽灵',flying:'飞行',ice:'冰',fighting:'格斗',psychic:'超能力',poison:'毒',dragon:'龙',steel:'钢',dark:'恶'};
const maps=fixed.concat(daily.filter(x=>x.day===0));
const wan=x=>(x/10000).toFixed(1)+' 万',fmt=x=>x.toFixed(2);
const key=owner=>'pcp.farm150.'+owner;
function get(owner){try{return JSON.parse(localStorage.getItem(key(owner)))||{}}catch(_){return {}}}
function cycleDay(date){
  const days=(Date.parse(date)-Date.UTC(2026,11,16))/86400000;
  return Number.isInteger(days)?((days%18)+18)%18:null;
}
function phaseRows(date,h){
  const d=cycleDay(date);
  return fixed.filter(x=>![30,65,83,93].includes(x.ch)||x.h===h).concat(daily.filter(x=>x.day===d&&x.h===h));
}
function target(level=77){
  const lines=[100,96,89,83,+level===80?80:77];
  // Precomputed using PCC.candyXpTo, all six regions linked. Checked at build time.
  const xp=[112223541,129673479,121512808,119856357,lines[4]===80?144878879:116212516];
  return {lines,xp,need:xp.reduce((a,b)=>a+b,0),count:lines.reduce((n,l)=>n+100-l,0)};
}
function rank(p={},rows=maps){
  const level=+p.level===80?80:77;
  const goal=target(level),{need,count}=goal;
  const numbers=Object.fromEntries(Object.keys(fields).map(k=>[k,Number(p[k]||0)]));
  if(Object.values(numbers).some(v=>!Number.isFinite(v)||v<0||v>1e10))return {err:'请填写非负的实际数量。'};
  const {spent,back,s,m,xl,big,rare,sale}=numbers;
  const net=spent-back-(sale+300*s+1800*m)*odds;
  if(!spent&&Object.values(numbers).some(Boolean)||spent&&net<=0)return {err:'样本未形成净消耗，请扩大样本再计算。'};
  const list=rows.map(row=>{
    const money=row.cash+row.sales,coins=money*odds,cycles=spent?coins/net:0;
    const candy=(row.xl+xl*cycles)*202500+(row.big+big*cycles)*810000;
    const direct=row.rare?row.rare*3600/(row.trials*row.sec):0;
    const hourly=direct+cycles*rare,ready=(row.xp+candy)/need;
    const finish=hourly/count,full=spent?Math.min(ready,finish):null;
    return {...row,money,coins,cycles,candy,hourly,ready,finish,full};
  }).sort((a,b)=>(b.full-a.full)||b.ready-a.ready);
  return {list,level,spent,goal,net};
}
// For one output with two resources the optimum is a single route or
// a pair on which the resource rates coincide. Compare those intersections.
function mix(rows,measured){
  if(!rows.length)return null;
  const maxXP=Math.max(...rows.map(r=>r.ready)),maxCoins=Math.max(...rows.map(r=>r.coins));
  const points=rows.map(r=>({r,x:measured?r.ready:r.ready/maxXP,y:measured?r.finish:r.coins/maxCoins}));
  let best=null;
  function offer(a,b,t){
    const score=Math.min(t*a.x+(1-t)*b.x,t*a.y+(1-t)*b.y);
    if(!best||score>best.score+1e-10)best={a:a.r,b:b.r,t,score};
  }
  for(const a of points)offer(a,a,1);
  for(const a of points)for(const b of points){
    const x=a.x-a.y,y=b.x-b.y;
    if(x>0&&y<0)offer(a,b,-y/(x-y));
  }
  return best;
}
function meter(snap){
  const c=snap?.casino,m=c?.meter160;
  if(!snap?.seed||!m||!Number.isSafeInteger(snap.money)||!Number.isSafeInteger(c.coins))return null;
  const items=snap.items||{},get=k=>+items[k]||0;
  const values={s:get('exp-candy-s'),m:get('exp-candy-m'),xl:get('exp-candy-xl'),big:get('exp-candy-big'),rare:get('rare-candy')};
  const stock={};
  for(const [k,v] of Object.entries(items)){
    const price=PCP.farmSale160(k);
    if(price&&v>0)stock[k]=v;
  }
  return {owner:PCP.ugOwner(snap),money:snap.money,coins:c.coins,values,stock,...m,
    other:JSON.stringify([c.sq,c.mys,c.paid,c.gauge,c.ledger])};
}
function measure(a,b){
  if(!a||!b||a.owner!==b.owner||a.other!==b.other||a.battles!==b.battles)return {err:'记录中换了账号、发生战斗或玩过其他机器，请暂停冒险后重新记录。'};
  const p={spent:b.out-a.out,back:b.in-a.in,sale:b.money-a.money};
  if(!(p.spent>0)||p.back<0||a.coins-b.coins!==p.spent-p.back||p.sale<0)return {err:'投币和余额还没有对上，请等游戏保存后再结束。'};
  for(const k of Object.keys(b.values))p[k]=b.values[k]-a.values[k];
  for(const k of new Set([...Object.keys(a.stock),...Object.keys(b.stock)])){
    const n=(b.stock[k]||0)-(a.stock[k]||0);
    if(n<0)return {err:'记录期间背包有消耗，请重新记录。'};
    p.sale+=n*PCP.farmSale160(k);
  }
  const check=rank(p,[]);
  return check.err?{err:check.err}:p;
}
function results(p,unlocked){
  const h=+p.phase===22?22:+p.phase===12?12:PCP.wildPhaseAt()==='night'?22:12;
  const day=PCP.ugDate(),rows=phaseRows(day,h);
  const {list,err,spent,goal,net}=rank(p,rows);
  if(err)return '<p class="warn">'+err+'</p>';
  const open=list.filter(r=>r.ch<=unlocked),pick=open[0],today=open.find(r=>r.ch===101);
  if(!pick)return '<p>暂无已解锁的对照地图。</p>';
  const measured=spent>0&&pick.full>0;
  const plan=mix(open,measured),mins=Math.round(60*plan.t);
  const text=r=>'<b>'+r.map+'</b> · '+r.name;
  const split=mins>0&&mins<60?text(plan.a)+' '+mins+' 分钟，'+text(plan.b)+' '+(60-mins)+' 分钟':text(mins?plan.a:plan.b);
  const highest=open.reduce((a,b)=>a.coins>b.coins?a:b);
  let msg='<p>一至五阶依次练到 '+goal.lines.join(' / ')+' 级。每只共需 <b>'+(goal.need/1e8).toFixed(3)+' 亿'+'经验 ＋ '+goal.count+' 颗神奇糖果</b>。</p>';
  if(measured){
    msg+='<p>练满优先 · 每小时按此分配<br>'+split+'<br>平均 '+fmt(1/plan.score)+' 小时/只 · 全天约 '+fmt(24*plan.score)+' 只</p>'+
      '<p>只挂一张选 '+text(pick)+'，约 '+fmt(1/pick.full)+' 小时/只。'+(pick.finish<pick.ready?'卡在神奇糖果。':'卡在经验。')+'</p>';
  }else{
    msg+='<p>'+(spent?'样本里还没出神奇糖果。':'还没有推币实收。')+'以下只比较两种资源，暂不估算练满时间。</p>'+
      '<p>糖够先练经验　'+text(pick)+'<br>只缺神奇糖果，优先攒币　'+text(highest)+'</p>'+
      '<p>两边都缺，按一小时平衡分配<br>'+split+'<br>经验与币至少各保留单项最高值的 '+(plan.score*100).toFixed(1)+'%。有样本后按实际短板重排。</p>';
  }
  if(spent)msg+='<p>每千初始币复投后约有 '+wan(((+p.xl||0)*202500 + (+p.big||0)*810000)*1000/net)+'经验、'+fmt((+p.rare||0)*1000/net)+' 颗神奇糖。'+(spent<1000?'样本不足千币，小差距不宜据此换图。':'')+'</p>';
  if(today)msg+='<p>卡洛斯第 18 章 · '+day+' 好友狩猎区轮到 <b>'+types[today.type]+'系</b>。'+(h===12?'白天':'夜间')+'参考 '+today.name+'。第 17 章阵容固定。</p>'+
    '<details><summary>查看 18 属性轮换与车头</summary>'+daily.filter(r=>r.h===h).map(r=>'<p>'+(today===r?'今天 · ':'')+types[r.type]+'系　'+r.name+'<br>战斗 '+wan(r.xp)+' · '+Math.round((r.cash+r.sales)*odds)+' 币/时</p>').join('')+'</details>';
  return msg+'<h4>'+(measured?'按单图练满速度':'按经验速度')+' · '+(h===12?'白天':'夜间')+'每小时</h4>'+
    open.map((r,i)=>'<div style="padding:9px 0;border-top:1px solid #8499b338">'+
      '<b>'+(i+1)+'　'+r.map+'</b><br>车头 '+r.name+' · '+r.sec+' 秒/趟 · '+r.wins+'/'+r.trials+' 胜 · 车头倒下 '+r.down+' 次'+
      '<br>五人战斗 '+wan(r.xp)+' ＋ 经验糖 '+wan(r.candy)+
      '<br>进账 '+wan(r.cash)+' ＋ 变卖 '+wan(r.sales)+' → '+Math.round(r.coins)+' 币'+
      (spent?'<br>神奇糖 '+fmt(r.hourly)+' 颗/时'+(r.full?' · 练满 <b>'+fmt(1/r.full)+' 小时/只</b>':''):'')+'</div>').join('');
}
let current=null;
function html(snap){
  current=meter(snap);
  const owner=PCP.ugOwner(snap)||'local',p=get(owner),unlocked=+snap.story?.unlocked||0;
  return '<section class="card" id="farm150" style="overflow-wrap:anywhere" data-owner="'+owner+'" data-front="'+unlocked+'"><h3>一拖五 · 一阶到五阶 100 级</h3>'+
    '<p>每阶从 5 级练起，XL、特大糖补经验，再用神奇糖果。升阶宝石另取。巨人洞窟的两颗一次性神奇糖不计入循环。</p>'+
    '<label>时段 <select data-earn="phase"><option value="0">跟随当前</option><option value="12" '+(+p.phase===12?'selected':'')+'>白天</option><option value="22" '+(+p.phase===22?'selected':'')+'>夜间</option></select></label> '+
    '<label>五阶喂糖 <select data-earn="level"><option value="77">77 级</option><option value="80" '+(+p.level===80?'selected':'')+'>80 级</option></select></label>'+
    '<details><summary data-sample>推币机复投 · '+(+p.spent?'已套用样本':'记录实收或手填')+'</summary>'+
    (current?'<p>暂停冒险并等存档更新。记下起点后只玩推币机，等掉落结算后再回这里结束。期间不要买卖、领奖、喂糖或用其他机器。</p><button type="button" data-record="start">记下起点</button> <button type="button" data-record="finish">结束并套用</button><p data-status role="status">'+(get(owner+'.start').owner?'有待结算的记录。':'')+'</p>':'')+
    '<p>手填时，投币包括返币再次投入。卖价不含 S、M 糖，它们按每颗 300、1800 自动折算。返币和卖款循环复投，只计算，不操作背包。</p>'+
    Object.entries(fields).map(([k,v])=>'<label style="display:flex;align-items:center;justify-content:space-between;margin:5px 0">'+v+'<input type="number" min="0" inputmode="decimal" style="width:86px" data-earn="'+k+'" value="'+(Number(p[k])||'')+'"></label>').join('')+
    '</details><div data-output>'+results(p,unlocked)+'</div>'+
    '<p class="sub">模拟条件为六区连通、卡洛斯通关、晴天、无树果加成、满异色图鉴、满级五阶异色车头和五名 50 级乘客。以中段经验率估算持续换人，不计算同种追级、现有库存、换人、投币用时及喂糖溢出。平均 2500 ₽ 换 2.310625 币。未分昼夜的图沿用白天样本，早晨按白天近似。小幅差异可能来自随机掉落。</p></section>';
}
function update(root){
  const p=Object.fromEntries([...root.querySelectorAll('[data-earn]')].map(x=>[x.dataset.earn,x.value]));
  root.querySelector('[data-output]').innerHTML=results(p,+root.dataset.front);
  root.querySelector('[data-sample]').textContent='推币机复投 · '+(rank(p,[]).err?'样本待核对':+p.spent?'已套用样本':'未计入推币实收');
  try{localStorage.setItem(key(root.dataset.owner),JSON.stringify(p));return true}catch(_){return false}
}
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{
    const root=e.target.closest?.('#farm150');
    if(root&&e.target.dataset.earn)update(root);
  });
  document.addEventListener('click',e=>{
    const root=e.target.closest?.('#farm150');
    if(!root||!e.target.dataset.record)return;
    const label=root.querySelector('[data-status]'),owner=root.dataset.owner;
    if(!current||current.owner!==owner){label.textContent='账号变化，请重新打开页面。';return}
    try{
      if(e.target.dataset.record==='start'){
        localStorage.setItem(key(owner+'.start'),JSON.stringify(current));
        label.textContent='已记录起点，推币结束并保存后再回来。';return;
      }
      const start=get(owner+'.start');
      if(!start.owner){label.textContent='请先记下起点。';return}
      const sample=measure(start,current);
      if(sample.err){label.textContent=sample.err;return}
      for(const [k,v] of Object.entries(sample))root.querySelector('[data-earn="'+k+'"]').value=v;
      if(!update(root))throw Error('storage');
      localStorage.removeItem(key(owner+'.start'));label.textContent='已按实收更新排名。';
    }catch(_){label.textContent='无法保存记录，请手填。'}
  });
}
G.PCFarm150={maps,daily,rank,mix,target,phaseRows,cycleDay,measure,meter,results,html,odds};
})(globalThis);
