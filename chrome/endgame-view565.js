/* Global Endgame Optimal Roster & Progress Hub (VX565).
   Zero runtime search: reads precomputed chrome/data/endgame565.json and diffs against SNAP. */
(function(G){
'use strict';
const TASTE_FULL=25-1e-6,TASTE_FED=9.5;
const T_ZH={atk:'红·辣(物攻)',spa:'蓝·涩(特攻)',def:'黄·酸(防御)',spd:'绿·苦(特防)',spe:'粉·甜(速度)'};
const T_SHORT={atk:'红·辣',spa:'蓝·涩',def:'黄·酸',spd:'绿·苦',spe:'粉·甜'};
const T_STAT={atk:'物攻',spa:'特攻',def:'防御',spd:'特防',spe:'速度'};
const T_ITEM={atk:'taste-spicy',spa:'taste-dry',def:'taste-sour',spd:'taste-bitter',spe:'taste-sweet'};
const TYPE_ZH={normal:'一般',fire:'火',water:'水',electric:'电',grass:'草',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
const BIOME_ZH={flooded:'水草电',volcanic:'火山',crystal:'水晶',dark:'幽暗',ancient:'远古',galleries:'矿道'};
const space='box-sizing:border-box;max-width:100%;min-width:0;overflow-wrap:anywhere;white-space:normal;';
const soft='color:#b5c6da;font-size:12px;line-height:1.42';

let subView='todo'; // todo | all | missing | teams
let teamKind='candy'; // candy | bloc | ug

function ensureStyle566(){
  if(typeof document==='undefined'||document.getElementById('pcp-eg565-style'))return;
  const s=document.createElement('style');
  s.id='pcp-eg565-style';
  s.textContent=`
    [data-endgame565]{font-variant-numeric:tabular-nums;color:var(--text,#eef5ff)}
    [data-endgame565] .eg565-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:9px}
    [data-endgame565] .eg565-tabs>button{min-height:44px!important;padding:6px 10px!important;font-size:13px!important;border-radius:10px!important;transition:background .15s,border-color .15s}
    [data-endgame565] .eg565-team-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(94px,1fr));gap:6px;margin-top:7px}
    [data-endgame565] .eg565-badge{display:inline-block;padding:1px 7px;border-radius:999px;font-size:12px;font-weight:700;background:#102534;border:1px solid #2b4a62}
    @media (max-width:480px){
      [data-endgame565] .eg565-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px}
      [data-endgame565] .eg565-tabs>button{width:100%;min-height:48px!important;text-align:center;padding:7px 6px!important}
      [data-endgame565] .eg565-team-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
    }
  `;
  (document.head||document.documentElement).append(s);
}
function el(parent,text='',css='',tag='div'){
  const n=document.createElement(tag);n.style.cssText=css;n.textContent=text;parent.append(n);return n;
}
function btn(parent,text,active,onClick){
  const b=el(parent,text,space+'font:inherit;font-size:12.5px;font-weight:650;padding:6px 10px;min-height:40px;border-radius:10px;cursor:pointer;border:1px solid '+(active?'var(--mint,#61d9b4)':'var(--border-2,#3e5673)')+';background:'+(active?'#154c49':'var(--surface-2,#17293f)')+';color:'+(active?'#e8fff8':'#c5d7ec'),'button');
  b.type='button';b.setAttribute('aria-pressed',String(!!active));b.onclick=onClick;return b;
}
function bestOwnedMap(snap){
  const map=new Map();
  for(const m of snap?.mons||[]){
    if(!m||m.u==null||String(m.u).startsWith('f:'))continue;
    const k=m.i+':'+Number(!!m.s);
    const v=(m.l||0)+101*(m.r||0)+Math.max(0,...Object.values(m.taste?.up||{}).map(Number))/30;
    const prev=map.get(k);
    if(!prev||v>prev.v)map.set(k,{v,m});
  }
  return map;
}
function analyzeMon(entry,ownedMap,snap,C,D){
  const [i,s,plus,minus,candy,bloc,ug,raid]=entry;
  const key=i+':'+s,hit=ownedMap.get(key),m=hit?.m||null;
  const total=candy.length+bloc.length+ug.length;
  const where=D.whole403?.mons?.[i]?.where||'';
  if(!m)return {key,i,s,plus,minus,candy,bloc,ug,raid,total,where,m:null,status:'missing',deficit:'未拥有',needTaste:25,rainbow:0};
  const l=+m.l||0,r=+m.r||0,up=m.taste?.up||{};
  const curTaste=+up[plus]||0;
  let other=null;
  for(const [k,raw] of Object.entries(up)){
    if(k===plus)continue;
    const v=+raw||0;
    if(v>TASTE_FED&&(!other||v>other.v))other={k,v,full:v>=TASTE_FULL};
  }
  const done=l>=100&&r>=5&&(curTaste>=TASTE_FULL||!!other?.full);
  if(done){
    const keptOther=curTaste<TASTE_FULL&&other?.full;
    return {key,i,s,plus,minus,candy,bloc,ug,raid,total,where,m,status:'done',keptOther:keptOther?other:null,
      deficit:keptOther?'已毕业（保留已满'+(T_SHORT[other.k]||other.k)+'，不建议重洗）':'已毕业（100级5阶·'+T_SHORT[plus]+'满）'};
  }
  let rainbow=0,fill=0;
  if(curTaste<TASTE_FULL&&!other&&C?.tasteRoute){
    const rt=C.tasteRoute(m,snap.seed,D.live?.key,plus,minus,0,false,true)?.first;
    if(rt?.fill!=null){rainbow=rt.n||0;fill=rt.fill}
    else fill=Math.max(1,Math.ceil(25-curTaste));
  }
  const parts=[];
  if(r<5)parts.push('升5阶');
  if(l<100||r<5)parts.push('经验糖');
  if(curTaste<TASTE_FULL&&!other){
    const blk=T_SHORT[plus]+(fill>0?'×'+fill:'方块');
    parts.push(rainbow>0?'彩虹×'+rainbow+'+'+blk:blk);
  }else if(curTaste<TASTE_FULL&&other&&!other.full){
    parts.push('补满'+(T_SHORT[other.k]||other.k)+'或重洗'+T_SHORT[plus]);
  }
  const cur=l>=100&&r>=5?'已满级满阶':l+'级'+r+'阶';
  const verb=parts.length===1&&parts[0]!=='升5阶'&&!parts[0].startsWith('补满')?'缺吃':'缺';
  let deficit=cur+' · '+verb+parts.join('+');
  if(other&&!other.full)deficit+='（原喂过'+T_SHORT[other.k]+'）';
  const stock=snap.items||{};
  const haveColor=stock[T_ITEM[plus]],haveRb=stock['mystery-candy'];
  const stockNote=[];
  if(fill>0&&haveColor!=null)stockNote.push(T_SHORT[plus]+'有'+haveColor+(haveColor>=fill?'够':'缺'+(fill-haveColor)));
  if(rainbow>0&&haveRb!=null)stockNote.push('彩虹有'+haveRb+(haveRb>=rainbow?'够':'缺'+(rainbow-haveRb)));
  return {key,i,s,plus,minus,candy,bloc,ug,raid,total,where,m,status:'todo',deficit,stockNote:stockNote.join(' · '),rainbow,fill,other};
}
const summaryCache570=new WeakMap();
function summarize(snap,D,C,opts={}){
  const eg=D?.endgame565;
  if(!eg?.cores?.length)return null;
  const today=G.PCP?.ugDate?.()||'';
  const p8=snap?.program8?.day===today?snap.program8:null;
  const todayCandy=opts.todayCandy||p8?.candy||snap?.candy?.run?.type||(snap?.candy?.last?.day===today?snap.candy.last.type:null)||null;
  const todayBloc=+(opts.todayBloc||p8?.bloc?.boss||(snap?.bloc?.last?.day===today?snap.bloc.last.boss:0)||0)||null;
  const cKey=today+'|'+(todayCandy||'')+'|'+(todayBloc||0);
  if(snap&&typeof snap==='object'){
    const hit=summaryCache570.get(snap);
    if(hit&&hit.key===cKey&&hit.eg===eg)return hit.val;
  }
  const ownedMap=bestOwnedMap(snap);
  const items=eg.cores.map(entry=>{
    const row=analyzeMon(entry,ownedMap,snap,C,D);
    const todayHit=[];
    if(todayCandy&&row.candy.includes(todayCandy))todayHit.push('今日'+(TYPE_ZH[todayCandy]||todayCandy)+'糖厂');
    if(todayBloc&&row.bloc.includes(todayBloc))todayHit.push('今日方块');
    row.todayHit=todayHit;
    return row;
  });
  const byKey=new Map(items.map(x=>[x.key,x]));
  const done=items.filter(x=>x.status==='done');
  const todo=items.filter(x=>x.status==='todo').sort((a,b)=>(b.todayHit.length?1:0)-(a.todayHit.length?1:0)||b.total-a.total||b.candy.length-a.candy.length);
  const missing=items.filter(x=>x.status==='missing');
  const todayFocus=todo.filter(x=>x.todayHit.length>0).slice(0,3);
  const val={eg,items,byKey,done,todo,missing,todayFocus,todayCandy,todayBloc};
  if(snap&&typeof snap==='object')summaryCache570.set(snap,{key:cKey,eg,val});
  return val;
}
function chip(parent,i,s,nm,size=38){
  const shell=el(parent,'','position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:'+size+'px;height:'+size+'px;border:1px solid '+(s?'#6b5834':'#425675')+';border-radius:10px;background:radial-gradient(ellipse at 48% 58%,'+(s?'#53442b,#272b39':'#344b69,#1c293e')+')','span');
  shell.title=(s?'异色 ':'普通 ')+nm(i);
  const img=el(shell,'','width:100%;height:100%;image-rendering:pixelated;object-fit:contain;padding:2px;box-sizing:border-box','img');
  img.alt='';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
  const base='https://pokecatch-online.app/assets/pokemon/';
  img.onerror=()=>{
    if(s&&!img.dataset.fb){img.dataset.fb='1';img.src=base+Number(i)+'.png';return}
    img.onerror=null;img.remove();el(shell,'#'+Number(i),'color:#c4d3e8;font:600 10px system-ui','small');
  };
  img.src=base+(s?'shiny/':'')+Number(i)+'.png';
  if(s)el(shell,'✦','position:absolute;top:-5px;right:-3px;font:700 13px system-ui;color:#ffdb60;text-shadow:0 0 4px #261d09','span');
  return shell;
}
function render(box,snap,D,api={}){
  if(!box)return;
  ensureStyle566();
  const data=summarize(snap,D,G.PCC,api);
  const rKey578=data?[snap,subView,teamKind,data.todayCandy||'',data.todayBloc||0].join('|'):'loading';
  if(box._snap===snap&&box._rKey578===rKey578&&box.childElementCount)return;
  const openFolds578=new Set([...box.querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent?.trim()).filter(Boolean));
  const hadContent578=box.childElementCount>0&&box._subView578===subView&&box._teamKind578===teamKind;
  box._snap=snap;box._rKey578=rKey578;box._subView578=subView;box._teamKind578=teamKind;
  const nm=api.name||(id=>D?.species?.sp?.[id]?.n||('#'+id));
  box.replaceChildren();
  box.dataset.endgame565='1';
  if(!data){
    el(box,'正在载入全游戏终极毕业表…',soft);
    return;
  }
  const restoreFolds578=()=>{
    if(!hadContent578)return;
    for(const d of box.querySelectorAll('details')){
      const t=d.querySelector('summary')?.textContent?.trim();
      if(t&&openFolds578.has(t))d.open=true;
    }
  };
  queueMicrotask(restoreFolds578);
  const {eg,items,byKey,done,todo,missing,todayFocus,todayCandy,todayBloc}=data;
  const pct=Math.round(done.length*100/Math.max(1,items.length));

  // 1. Hero progress card
  const hero=el(box,'',space+'padding:10px 11px;border-radius:12px;background:linear-gradient(135deg,#17353d,#15253a);border:1px solid #35636b;margin-bottom:8px');
  const head=el(hero,'',space+'display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap');
  el(head,'🏆 全游戏终极毕业进度','font-size:16px;font-weight:780;color:#ffe48d','div');
  el(head,done.length+' / '+items.length+' 只已毕业（'+pct+'%）','font-size:14px;font-weight:750;color:#8bf3d4','div');
  const barBg=el(hero,'','height:8px;border-radius:99px;background:#0d1a2a;overflow:hidden;margin:6px 0');
  el(barBg,'','height:100%;width:'+pct+'%;background:linear-gradient(90deg,#3ec9a7,#ffd875);border-radius:99px');
  el(hero,'已有待练 '+todo.length+' 只 · 待收集 '+missing.length+' 只 · 覆盖 18 系糖厂 + 16 方块首领 + 6 地下生态',soft+';color:#d0e6f5');
  el(hero,'每只全游戏只定一套唯一口味，练满一次永久毕业、永不洗口味；每练完一只，下次循环直接少练一只。',soft+';margin-top:3px;color:#9cc2db');

  // 2. VX581: Unified Today + Inventory-Aware Top-3 Priority Card (merges spot + roi570 into 1 card)
  const stockRoi=G.PCP_UI570?.endgameStockRoi?.(data,snap)||[];
  const roiByKey=new Map(stockRoi.map(r=>[r.x.key,r]));
  const mergedTop=[],seenTop=new Set();
  for(const x of todayFocus){
    if(seenTop.has(x.key))continue;
    seenTop.add(x.key);
    mergedTop.push({x,tag:roiByKey.get(x.key)?.tag||'',isToday:true});
    if(mergedTop.length>=3)break;
  }
  for(const item of stockRoi){
    if(mergedTop.length>=3)break;
    if(seenTop.has(item.x.key))continue;
    seenTop.add(item.x.key);
    mergedTop.push({x:item.x,tag:item.tag,isToday:item.x.todayHit?.length>0});
  }
  const spot=el(box,'',space+'padding:9px 10px;border-radius:10px;background:#153337;border:1px solid #315862;margin-bottom:8px');
  spot.className='roi570';
  spot.dataset.endgameToday565='1';
  spot.dataset.roi570='1';
  if(mergedTop.length){
    el(spot,'🎯 今日 + 背包库存最值得先练 Top '+mergedTop.length+'（今晚多拿 · 立刻可喂）','font-size:13.5px;font-weight:750;color:#8ff2d5;margin-bottom:5px');
    for(const item of mergedTop){
      const x=item.x;
      const row=el(spot,'',space+'display:flex;align-items:center;gap:8px;padding:5px 0;border-top:1px solid #2b4c53');
      chip(row,x.i,x.s,nm,36);
      const info=el(row,'',space+'flex:1');
      const todayBadge=x.todayHit?.length?' · ⭐ '+x.todayHit.join('、'):'';
      el(info,(x.s?'✨':'普通 ')+nm(x.i)+' · 通用 '+x.total+' 场'+todayBadge,'font-weight:700;font-size:13px;color:'+(x.s?'#ffdf87':'#eef6ff'));
      el(info,(item.tag?item.tag+' · ':'')+x.deficit+(x.stockNote?' · '+x.stockNote:''),soft+';color:'+(item.tag?'#9ef2d2':'#ffd98a'));
    }
  }else if(todo.length){
    const top=todo[0];
    el(spot,'🎯 下一步推荐练：'+(top.s?'✨':'普通 ')+nm(top.i)+'（通用 '+top.total+' 场）','font-size:13.5px;font-weight:750;color:#8ff2d5');
    el(spot,top.deficit+(top.stockNote?' · '+top.stockNote:''),soft+';color:#ffd98a;margin-top:2px');
  }else{
    el(spot,'🎉 手里已有的终极核心已全部毕业！可切到「未拥有待补」继续集齐剩余图鉴。','font-size:13.5px;font-weight:750;color:#8ff2d5');
  }
  // VX600: compact collapsible cross-mode priority surface inside the unified card
  // (no new top-level card, so the VX581 consolidation invariants stay intact).
  const pri600=G.PCPStore569?.dailyPriority600?.(snap,api.modeSummaries||api.summaries||{});
  if(pri600&&Array.isArray(pri600.items)&&pri600.items.length){
    const priBox=el(spot,'',space+'margin-top:7px;padding:6px 8px;border-radius:8px;background:#123033;border:1px solid #2b5860','details');
    priBox.dataset.pri600='1';
    el(priBox,'📈 今日跨玩法最优行动 Top '+pri600.items.length,space+'cursor:pointer;font-size:12.5px;font-weight:700;color:#8ff2d5','summary');
    for(const it of pri600.items){
      el(priBox,it.title+' · '+it.delta,soft+';color:#d0e6f5');
    }
  }

  if(api.jump){
    const acts=el(spot,'','display:flex;gap:6px;flex-wrap:wrap;margin-top:7px');
    btn(acts,'去今日糖厂看多打几层',false,()=>api.jump('candy'));
    btn(acts,'去今日方块看多拿几个',false,()=>api.jump('bloc'));
  }

  // 3. Sub-view tabs
  const nav=el(box,'','margin-bottom:9px');
  nav.className='eg565-tabs';
  const setView=v=>{subView=v;render(box,snap,D,api)};
  btn(nav,'🔥 待练优先 ('+todo.length+')',subView==='todo',()=>setView('todo'));
  btn(nav,'✅ 全部核心 ('+items.length+')',subView==='all',()=>setView('all'));
  btn(nav,'🔍 未拥有 ('+missing.length+')',subView==='missing',()=>setView('missing'));
  btn(nav,'📋 各玩法最强队',subView==='teams',()=>setView('teams'));

  const body=el(box,'',space);
  if(subView==='teams'){
    const tNav=el(body,'','display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px');
    const setKind=k=>{teamKind=k;render(box,snap,D,api)};
    btn(tNav,'糖果工厂 · 18系(6人)',teamKind==='candy',()=>setKind('candy'));
    btn(tNav,'宝可方块 · 16首领(10人)',teamKind==='bloc',()=>setKind('bloc'));
    btn(tNav,'地下通道 · 6生态(3人)',teamKind==='ug',()=>setKind('ug'));

    let groups=[];
    if(teamKind==='candy'){
      groups=Object.entries(eg.candy).map(([type,team])=>({
        id:type,title:(TYPE_ZH[type]||type)+'系糖厂',today:type===todayCandy,team
      })).sort((a,b)=>+b.today-+a.today);
    }else if(teamKind==='bloc'){
      groups=Object.entries(eg.bloc).map(([boss,team])=>({
        id:boss,title:nm(+boss)+'方块',today:+boss===todayBloc,team
      })).sort((a,b)=>+b.today-+a.today);
    }else{
      groups=Object.entries(eg.ug).map(([b,team])=>({
        id:b,title:(BIOME_ZH[b]||b)+'通道',today:false,team
      }));
    }
    for(const g of groups){
      const members=g.team.map(([i,s])=>byKey.get(i+':'+s)).filter(Boolean);
      const doneN=members.filter(x=>x.status==='done').length;
      const card=el(body,'',space+'padding:7px 9px;border-radius:10px;background:'+(g.today?'#17383f':'#142338')+';border:1px solid '+(g.today?'#448a8e':'#2b405a')+';margin-bottom:6px','details');
      if(g.today)card.open=true;
      const sum=el(card,'','display:flex;justify-content:space-between;align-items:center;gap:6px;cursor:pointer;list-style:none','summary');
      el(sum,(g.today?'⭐ 今天 · ':'')+g.title,'font-weight:750;font-size:13.5px;color:'+(g.today?'#8ff2d5':'#eaf4ff'),'span');
      el(sum,doneN+'/'+members.length+' 已毕业','font-size:12px;font-weight:700;color:'+(doneN===members.length?'#7ee8c3':'#ffd98a'),'span');
      const grid=el(card,'','');
      grid.className='eg565-team-grid';
      for(const m of members){
        const cell=el(grid,'',space+'display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 4px;border-radius:8px;background:#0f1b2c;text-align:center');
        chip(cell,m.i,m.s,nm,38);
        el(cell,(m.s?'✨':'普 ')+nm(m.i),'font-size:11.5px;font-weight:650;color:'+(m.s?'#ffdf87':'#e2eefb'));
        const stColor=m.status==='done'?'#7ee8c3':m.status==='todo'?'#ffd98a':'#8ea4be';
        const stTxt=m.status==='done'?'✅ 已毕业':m.status==='todo'?'🟡 '+m.deficit.replace(/^已满级满阶 · /,'').slice(0,14):'⬜ 未拥有';
        el(cell,stTxt,'font-size:10.5px;color:'+stColor);
      }
    }
    return;
  }

  const list=subView==='todo'?todo:subView==='missing'?missing:items;
  if(!list.length){
    el(body,subView==='todo'?'当前持有的终极核心已全部毕业！':'没有符合条件的条目。',soft);
    return;
  }
  for(const [idx,x] of list.entries()){
    const row=el(body,'',space+'padding:7px 0;border-top:1px solid #2b3f57;display:flex;gap:8px;align-items:flex-start');
    row.dataset.coreRow565=x.key;
    el(row,String(idx+1),'width:22px;flex:none;text-align:center;font-weight:700;font-size:12px;padding-top:9px;color:'+(idx<5?'#ffdf87':'#8ea4be'));
    chip(row,x.i,x.s,nm,40);
    const meta=el(row,'',space+'flex:1');
    const top=el(meta,'',space+'display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap');
    el(top,(x.s?'异色 ':'普通 ')+nm(x.i),'font-weight:740;font-size:14px;color:'+(x.s?'#ffdf87':'#edf5ff'),'span');
    const covParts=[x.candy.length?'糖厂'+x.candy.length:'',x.bloc.length?'方块'+x.bloc.length:'',x.ug.length?'地下'+x.ug.length:''].filter(Boolean);
    el(top,'🏆 通用 '+x.total+' 场（'+covParts.join('·')+'）','font-size:11.5px;font-weight:700;color:#8bf3d4','span');
    const stColor=x.status==='done'?'#7ee8c3':x.status==='todo'?'#ffd98a':'#9eb2c9';
    el(meta,(x.todayHit.length?'⭐ '+x.todayHit.join('、')+' · ':'')+x.deficit+(x.stockNote?' · '+x.stockNote:''),soft+';color:'+stColor+';margin-top:2px');
    el(meta,'终极口味：'+(T_ZH[x.plus]||x.plus)+' 25 · 减'+(T_STAT[x.minus]||x.minus)+(x.status==='missing'&&x.where?' · 来源：'+x.where:''),soft);
    const more=el(meta,'',space+'margin-top:2px','details');
    el(more,'查看上场的 '+x.total+' 个玩法',soft+';cursor:pointer;color:#9cc9e8','summary');
    const detailLines=[];
    if(x.candy.length)detailLines.push('糖果工厂：'+x.candy.map(t=>(TYPE_ZH[t]||t)+'系').join('、'));
    if(x.bloc.length)detailLines.push('宝可方块：'+x.bloc.map(id=>nm(id)).join('、'));
    if(x.ug.length)detailLines.push('地下通道：'+x.ug.map(b=>BIOME_ZH[b]||b).join('、'));
    if(x.raid)detailLines.push('高阶超级团战参考上场：'+x.raid+' 场');
    for(const line of detailLines)el(more,line,soft);
  }
}

G.PCEndgameView565={summarize,render,openFromPlanner:null};
})(globalThis);
