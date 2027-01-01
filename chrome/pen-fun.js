// Public 0.6.41 park interactions. Keep presentation out of the save worker.
(function(PCP){
'use strict';
const types=[
  ['normal','一般',16,'深呼吸，吐出两口气'],['flying','飞行',16,'飞一圈，落下羽毛'],
  ['grass','草',1,'脚边开出一圈花'],['poison','毒',1,'冒出毒泡泡'],
  ['fire','火',256,'喷火，最后吐出火圈'],['fighting','格斗',256,'连拳接上勾拳'],
  ['water','水',87,'吹出一串泡泡'],['ice','冰',87,'吐出冷气，地面结霜'],
  ['rock','岩石',74,'跳起，顶出三块岩石'],['ground','地面',74,'钻入地下，从另一边探头'],
  ['electric','电',81,'蓄力后向四周放电'],['steel','钢',81,'身上闪过金属光泽'],
  ['psychic','超能力',280,'飘起，星星围着转'],['fairy','妖精',280,'跳舞，撒下星光'],
  ['dark','恶',633,'潜入影子再跳出来'],['dragon','龙',633,'咆哮，震出波纹'],
  ['bug','虫',292,'振翅悬停'],['ghost','幽灵',292,'变透明，悄悄飘过去']
];
const solos=[
  [39,'唱歌哄睡伙伴，发现大家都睡着了又生气。'],
  [54,'头痛时爆发念力，让伙伴飘起来。'],
  [79,'发呆半天，突然吓一跳。'],
  [100,'先虚惊一场，等大家围回来才爆炸。'],
  [129,'连跳三次后跃出画面，落地溅起水花。'],
  [132,'点击公园里的百变怪，等它变身。普通百变怪放产蛋位，无需等到生蛋。'],
  [143,'跳起来躺下，伙伴把它的肚皮当蹦床。'],
  [175,'挥指会出现漂浮、落花、打盹或波浪舞，任一效果就算发现。'],
  [202,'伙伴撞上来，被一只只弹回去。'],
  [225,'扔出礼物盒，打开还有小一号的盒子。'],
  [235,'抛出颜料球，最后连自己也染上颜色。'],
  [272,'领着伙伴排队跳舞。'],
  [351,'点击任意形态，切换公园天气，不用等下雨。'],
  [352,'隐身，再点一次就现身。'],
  [401,'演奏音乐，伙伴跟着节拍蹦跳。'],
  [425,'带着伙伴飘上天，独自也能起飞。'],
  [439,'立起透明墙，自己走出去时也撞上了。'],
  [446,'把球吞下再吐出来。4 级起公园有球，之前点它也能计数。'],
  [529,'钻到伙伴脚下，把它们顶起来。'],
  [554,'滚成保龄球，撞飞沿路的伙伴。'],
  [568,'放出臭气，追着伙伴求抱抱。'],
  [613,'一打喷嚏，周围的伙伴都冻住了。'],
  [672,'驮着场上体型小的伙伴奔跑。'],
  [701,'摆好姿势飞身扑击，偶尔会扑空。'],
  [707,'用钥匙打开两扇传送门，让伙伴穿过去。'],
  [710,'悄悄靠近伙伴，突然发光吓它们。用普通尺寸。']
];
const groups=[
  [[52,25],'喵喵偷袭，被皮卡丘电飞。'],
  [[335,336],'两只宿敌对视，接着扭打在一起。'],
  [[631,632],'熔蚁兽追铁蚁，蚁群赶来反追。'],
  [[380,381],'一起飞到空中画出爱心。'],
  [[383,382],'晴雨大战。烈空坐可加入劝架，不另计进度。'],
  [[243,244,245],'任意两只即可。三只一起跑也只算一次。']
];
const total=types.length+solos.length+groups.length;
const special=new Set(solos.map(s=>s[0]));
const code=id=>id>=35101&&id<=35103?351:id;
const allKeys=new Set([...types.map(t=>t[0]),...special,...groups.map(g=>g[0][0])]);
function status(snap){
  const p=snap?.pen734,list=p?.found860;
  const found=Array.isArray(list)&&list.every(id=>allKeys.has(id))?new Set(list):null;
  const n=found?found.size:Number.isInteger(p?.fun)&&p.fun>=0&&p.fun<=total?p.fun:null;
  return {found,n,progress:n===null?'待同步':n+' / '+total};
}
function changed(a,b){
  const x=a.pen734,y=b.pen734;
  if(x?.fun!==y?.fun)return true;
  const f=Array.isArray(x?.found860)?x.found860:null,g=Array.isArray(y?.found860)?y.found860:null;
  return f!==g&&(f?.length!==g?.length||!!f?.some((k,i)=>k!==g[i]));
}
function entry(snap){
  const s=status(snap);
  return '<button type="button" data-action302="breed:fun" class="park-entry860"><span>互动彩蛋 <b>'+s.progress+'</b></span><span>'+
    (s.n===total?'✓ 已集齐':'开心果头像框')+'  ›</span></button>';
}
// A single roster index per snapshot. Filter changes never touch the box.
function index(snap,sp){
  const park=new Set(),owned=new Set(),assist=new Set(),available=new Set(),possible=new Map();
  const team=new Set((snap.team||[]).map(String));
  for(const m of snap.mons||[]){
    if(!m||String(m.u).startsWith('f:'))continue;
    const id=code(+m.i);
    owned.add(id);
    if(m.w==='pension'){
      if(!m.penSupport)park.add(id);
      else assist.add(id);
    }
    if(m.w==='box'&&!team.has(String(m.u))&&!special.has(id)&&!sp[id]?.m)available.add(id);
  }
  const ditto=!!snap.pen734?.lay||!!snap.pen734?.aid?.some(m=>+m.id===132);
  if(ditto)owned.add(132);
  const blocked=new Set(),wouldPair=new Set();
  for(const [ids] of groups){
    const present=ids.filter(id=>park.has(id));
    if(present.length>=2)for(const id of ids)blocked.add(id);
    if(present.length)for(const id of ids)if(!park.has(id))wouldPair.add(id);
  }
  if(park.has(383)&&park.has(382)){blocked.add(384);wouldPair.add(384)}
  // A suggested guest must still perform a type action after joining this park.
  for(const id of available){
    if(wouldPair.has(id)||blocked.has(id))continue;
    for(const k of sp[id]?.t||[]){
      const t=k.toLowerCase();
      if(!possible.has(t))possible.set(t,id);
    }
  }
  const active=new Map();
  for(const id of park)if(!special.has(id)&&!blocked.has(id))
    for(const k of sp[id]?.t||[])if(!active.has(k.toLowerCase()))active.set(k.toLowerCase(),id);
  return {park,owned,assist,ditto,active,possible,available};
}
function list(snap,sp,roster=index(snap,sp)){
  const {found}=status(snap),{park,owned,assist,ditto,active,possible,available}=roster;
  const name=id=>sp[id]?.n||'#'+id,rows=[];
  function add(group,key,ids,label,tip,where,ready,extra=''){
    rows.push({group,key,ids,label,tip,where,ready,done:found?found.has(key):null,
      search:[label,tip,where,extra,...ids.flatMap(i=>[name(i),String(i).padStart(3,'0')])].join(' ').toLowerCase()});
  }
  for(const [key,zh,sample,effect] of types){
    const here=active.get(key),id=here||(available.has(sample)?sample:possible.get(key))||sample;
    const attrs=sp[id]?.t||[],pair=attrs.length>1;
    const step=pair?'双属性会轮换，等动作结束再点。':'点一次即可。';
    const where=here?'点'+name(id):available.has(id)?'可寄养'+name(id):'例如'+name(id);
    add('type',key,[id],zh+' · '+effect,where+'。'+step,here?'已在场':owned.has(id)?'已持有':'可换同属性',!!here,key+' '+name(sample));
  }
  for(const [id,tip] of solos){
    const here=id===132?ditto:park.has(id);
    const where=here?'已在场':assist.has(id)?'在辅助位':owned.has(id)?'已持有':'未持有';
    let text=tip;
    if(id===132&&!snap.client641)text='百变怪放在辅助位，点击公园里的百变怪让它变身。';
    if(id!==132&&!here&&assist.has(id))text='需要普通寄养位。'+tip;
    add('solo',id,[id],name(id),text,where,here);
  }
  for(const [ids,tip] of groups){
    const present=ids.filter(id=>park.has(id)),have=ids.filter(id=>owned.has(id));
    const left=ids.filter(id=>!park.has(id)),here=present.length>=2;
    const needed=left.filter(id=>!owned.has(id));
    const where=here?'已在场':have.length<2?'缺伙伴':present.length?'差一只':'已持有';
    let next=here?(present.length<ids.length?'点'+present.map(name).join('或')+'。':'点其中任意一只。'):(snap.penSlots107??2)<2?'先将饲育屋升到 2 级，开放第二个寄养位。':
      have.length<2?'还缺'+needed.map(name).join('、')+(ids.length===3?'中的'+(2-have.length)+'只':'')+'。':
      '还需寄养'+left.filter(id=>owned.has(id)).slice(0,2-present.length).map(name).join('、')+'。';
    if(!here&&left.some(id=>assist.has(id)))next+='辅助位不计。';
    add('pair',ids[0],ids,ids.map(name).join(ids.length===3?' / ':' + '),next+tip,where,here,ids[0]===383?'烈空坐':ids[0]===243?'三圣兽':'');
  }
  return rows;
}
const titles={type:'属性',solo:'专属',pair:'组合'};
const instructions={
  type:'点普通寄养位的宝可梦。双属性等动作结束再点一次。组合和专属动作优先，没出属性动作就换一只。',
  solo:'按名字寄养，点公园里走动的那只。进化后的宝可梦不能替代。旁边有伙伴，有些演出会更完整。',
  pair:'同时放进普通寄养位，等它们都空闲，再点其中一只。辅助位不参与组合。'
};
function motionText(state){
  const reduced=state?.reduced||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const off=state?.alive===false;
  const path='设置 → 动画 → 氛围 → 生动的宝可梦';
  if(reduced)return ['系统正在减少动态效果。先在设备的辅助功能里恢复动画。'+(off?'再打开「'+path+'」。':''),true];
  if(off)return ['游戏关了公园动画。请打开「'+path+'」。',true];
  if(state?.alive===true)return ['「生动的宝可梦」已开启。让游戏保持在前台。',false];
  return ['公园不动？请检查「'+path+'」。',false];
}
function checkMotion(root,manual=false){
  const status=root.querySelector('[data-park-motion]'),button=root.querySelector('[data-park-check]');
  const paint=state=>{
    const [msg,warning]=motionText(state);
    status.textContent=!state&&!warning&&manual?'没读到游戏的动画设置。请到「设置 → 动画 → 氛围」查看「生动的宝可梦」。':msg;
    status.parentNode.classList.toggle('park-off860',warning);
    button.disabled=false;
  };
  if(parent===window||!window.PCP_TK||typeof MessageChannel!=='function'){paint(null);return}
  if(!status.textContent)status.textContent='正在检查游戏动画…';
  button.disabled=true;
  const channel=new MessageChannel(),finish=state=>{
    clearTimeout(timer);channel.port1.close();
    if(root.isConnected&&root.contains(status))paint(state);
  };
  const timer=setTimeout(()=>finish(null),1000);
  channel.port1.onmessage=e=>finish(e.data);
  try{parent.postMessage({pcp:'pen-motion860',tk:window.PCP_TK},'https://pokecatch-online.app',[channel.port2])}
  catch(_){finish(null)}
}
function mount(root,snap,sp,sprite,esc){
  if(!root)return;
  const owner=PCP.ugOwner(snap),progress=status(snap);
  let view=root._park860;
  if(!view||view.owner!==owner){
    view=root._park860={owner,filter:progress.found&&progress.n<total?'todo':'all',group:'all'};
    root.innerHTML='<section class="park-head860">'+
      '<div class="park-title860"><button type="button" data-action302="breed">‹ 饲育屋</button><h2>互动彩蛋</h2><strong data-park-count aria-live="polite"></strong></div>'+
      '<progress max="'+total+'" aria-label="已发现互动"></progress><p data-park-reward></p>'+
      '<div class="park-motion860"><span data-park-motion role="status"></span><button type="button" data-park-check>检查动画</button></div>'+
      '</section><div class="park-tools860">'+
      '<div data-park-groups role="group" aria-label="互动类别"></div>'+
      '<div data-park-filters role="group" aria-label="发现状态"></div>'+
      '<div class="park-find860"><input type="search" aria-label="搜索互动彩蛋" placeholder="搜名称、编号或动作" maxlength="40" autocomplete="off">'+
      '<button type="button" data-park-help aria-controls="park-how860" aria-expanded="false">触发说明</button></div></div>'+
      '<section id="park-how860" hidden>'+
      '<p>点上方公园里的宝可梦，别点下方的寄养卡。等它醒来、吃完树果或演出结束后再试。首次触发会提示「发现互动」，普通和异色共用进度。</p>'+
      '<p>在游戏「设置 → 动画 → 氛围」打开「生动的宝可梦」。省电预设会关掉它。系统开启「减少动态效果」时也会停，电脑切到其他窗口后请先点回游戏。</p>'+
      '<p>进度跟随本机游戏存档。发现后若数字没变，等游戏保存，再点规划器的刷新按钮。集齐后在训练家卡里佩戴头像框。</p>'+
      '</section><div data-park-list></div>';
    const q=sel=>root.querySelector(sel);
    const input=q('input');
    view.paint=()=>{
      const {rows,progress:p}=view;
      const chip=(kind,key,label,on,disabled=false)=>'<button type="button" data-park-'+kind+'="'+key+'" aria-pressed="'+on+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
      const subset=view.group==='all'?rows:rows.filter(r=>r.group===view.group);
      const num=rs=>p.found?rs.filter(r=>r.done).length+'/'+rs.length:'—/'+rs.length;
      const update=(el,html)=>{if(el._last860!==html){el.innerHTML=html;el._last860=html}};
      update(q('[data-park-groups]'),chip('group','all','总览',view.group==='all')+
        Object.entries(titles).map(([k,v])=>chip('group',k,v+' <b>'+num(rows.filter(r=>r.group===k))+'</b>',view.group===k)).join(''));
      const ready=subset.filter(r=>r.ready&&!r.done).length;
      const filters=[['todo','未发现'],['here','在场 '+ready],['done','已发现'],['all','全部']];
      update(q('[data-park-filters]'),filters.map(([k,v])=>chip('filter',k,v,view.filter===k,!p.found&&k!=='all'&&k!=='here')).join(''));
      const word=input.value.trim().toLowerCase(),number=/^#?\d+$/.test(word)?Number(word.replace(/^#/,'')):null;
      const matches=subset.filter(r=>(view.filter==='all'||(view.filter==='here'?r.ready&&!r.done:view.filter==='done'?r.done:!r.done))&&
        (number!==null?r.ids.includes(number):r.search.includes(word)));
      const card=r=>{
        const tag=r.done?'✓ 已发现':r.done===null?'待同步':r.where;
        return '<li data-park-key="'+r.key+'" data-state="'+(r.done?'done':r.done===null?'unknown':r.ready?'here':'todo')+'">'+
          '<div class="park-art860">'+r.ids.map(id=>sprite(id,false,'park-face860')).join('')+'</div>'+
          '<div class="park-copy860"><div><b>'+esc(r.label)+'</b><span>'+esc(tag)+'</span></div><p>'+esc(r.tip)+'</p></div></li>';
      };
      let body='';
      const first=view.group==='all'&&(view.filter==='todo'||view.filter==='here');
      if(first){
        const here=matches.filter(r=>r.ready);
        if(here.length)body='<section class="park-block860 park-now860"><h3>在场可补 <small>'+here.length+' 项</small></h3><ul>'+here.map(card).join('')+'</ul></section>';
      }
      for(const [k,v] of Object.entries(titles)){
        const hits=matches.filter(r=>r.group===k&&(!first||!r.ready));
        if(!hits.length)continue;
        if(view.filter==='todo')hits.sort((a,b)=>Number(b.ready)-Number(a.ready));
        body+='<section class="park-block860"><h3>'+v+'互动 <small>'+hits.length+' 项</small></h3><p>'+instructions[k]+'</p><ul>'+hits.map(card).join('')+'</ul></section>';
      }
      if(!body){
        const why=word?'没有匹配的互动':view.filter==='here'?'场上暂时没有可补的互动':view.filter==='todo'?'这一组已经集齐':'暂时没有发现记录';
        body='<div class="park-empty860">'+why+'<button type="button" data-park-reset>查看全部攻略</button></div>';
      }
      update(q('[data-park-list]'),body);
    };
    input.oninput=view.paint;
    root.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      if(btn.hasAttribute('data-park-check')){checkMotion(root,true);return}
      if(btn.hasAttribute('data-park-help')){
        const help=q('#park-how860');help.hidden=!help.hidden;
        btn.setAttribute('aria-expanded',String(!help.hidden));return;
      }
      if(btn.hasAttribute('data-park-reset')){input.value='';view.group=view.filter='all'}
      else if(btn.dataset.parkGroup)view.group=btn.dataset.parkGroup;
      else if(btn.dataset.parkFilter)view.filter=btn.dataset.parkFilter;
      else return;
      view.paint();
    };
    checkMotion(root);
  }
  if(view.last===snap)return;
  if(view.last&&view.last.mons===snap.mons&&view.last.penSlots107===snap.penSlots107&&
    view.last.client641===snap.client641&&!changed(view.last,snap)&&
    JSON.stringify(view.last.team)===JSON.stringify(snap.team)&&
    JSON.stringify(view.last.pen734?.lay)===JSON.stringify(snap.pen734?.lay)&&
    JSON.stringify(view.last.pen734?.aid)===JSON.stringify(snap.pen734?.aid))return;
  view.last=snap;view.progress=progress;
  if(!progress.found&&view.filter!=='here')view.filter='all';
  const meter=root.querySelector('progress');
  meter.hidden=progress.n===null;meter.value=progress.n||0;
  root.querySelector('[data-park-count]').textContent=progress.progress;
  root.querySelector('[data-park-reward]').textContent=!progress.found?
    (progress.n===null?'尚未读到互动记录。':'旧快照只有总数。')+'回游戏刷新存档，仍可先看攻略。':
    progress.n===total?'✓ 已解锁「开心果」头像框，去训练家卡佩戴。':
    '再发现 '+(total-progress.n)+' 种，解锁「开心果」头像框。';
  view.rows=list(snap,sp);
  view.paint();
}
PCP.penFun860={status,changed,entry,list,mount,motionText};
})(PCP);
