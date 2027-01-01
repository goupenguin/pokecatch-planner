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
const BIOME_ZH={flooded:'水草电',volcanic:'火山',crystal:'水晶',dark:'幽暗',ancient:'远古',galleries:'矿道',lush:'繁茂',industrial:'工业',frozen:'冰封',ossuary:'骸骨',hideout:'巢穴',meteor:'陨石'};
const space='box-sizing:border-box;max-width:100%;min-width:0;overflow-wrap:anywhere;white-space:normal;';
const soft='color:#b5c6da;font-size:12px;line-height:1.42';

let subView='today'; // today | todo | all | missing | teams
let teamKind='candy'; // candy | bloc | ug
const scopeKey='pcp-eg-scope610';
let scope610='open';
try{if(G.localStorage?.getItem(scopeKey)==='allMega')scope610='allMega'}catch{/* session only */}
const glass='background:linear-gradient(135deg,#1c2238,#161b2e);border:1px solid rgba(138,166,255,.22);';

function ensureStyle566(){
  if(typeof document==='undefined'||document.getElementById('pcp-eg565-style'))return;
  const s=document.createElement('style');
  s.id='pcp-eg565-style';
  s.textContent=`
    [data-endgame565]{font-variant-numeric:tabular-nums;color:var(--text,#eef5ff);background:#161b2e}
    [data-endgame565] .eg610-scope{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;background:#101427;border-radius:14px;padding:4px;margin-bottom:10px}
    [data-endgame565] .eg610-scope>button{font-size:13px!important;min-height:44px!important;padding:5px!important}
    [data-endgame565] .eg610-scope>button:disabled{opacity:.5;cursor:default}
    [data-endgame565] .eg610-mega{display:inline-block;margin-left:5px;padding:2px 5px;border-radius:5px;background:linear-gradient(135deg,#5a37a8,#8b5cf6);color:#fff;font:800 10px/1.2 system-ui;letter-spacing:.05em;vertical-align:middle;white-space:nowrap}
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
  const b=el(parent,text,space+'font:inherit;font-size:12.5px;font-weight:650;padding:6px 10px;min-height:40px;border-radius:10px;cursor:pointer;border:1px solid '+(active?'#8aa6ff':'rgba(138,166,255,.22)')+';background:'+(active?'#354274':'#1c2238')+';color:'+(active?'#fff':'#c5d7ec'),'button');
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
  const [i,s,plus,baseMinus,candy,bloc,ug,raid]=entry;
  const key=i+':'+s,hit=ownedMap.get(key),m=hit?.m||null;
  const minus=m?.taste?.h==='spe'&&plus!=='spe'?'spe':baseMinus;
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
  let rainbow=0,fill=0,unknownTaste638=curTaste<TASTE_FULL&&!other;
  if(curTaste<TASTE_FULL&&!other&&C?.tasteRoute){
    const rt=C.tasteRoute(m,snap.seed,D.live?.key,plus,minus,0,false,true)?.first;
    if(rt?.fill!=null){rainbow=rt.n||0;fill=rt.fill;unknownTaste638=false}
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
  let deficit=cur+' · '+parts.map(p=>p==='经验糖'?'练到 100 级':p==='升5阶'?'升到 5 阶':p).join('、');
  if(other&&!other.full)deficit+='（原喂过'+T_SHORT[other.k]+'）';
  return {key,i,s,plus,minus,candy,bloc,ug,raid,total,where,m,status:'todo',deficit,rainbow,fill,other,unknownTaste638,
    get stockNote(){return stockNote726(this,snap.items||{})}};
}
function stockNote726({plus,fill,rainbow},stock){
  const haveColor=stock[T_ITEM[plus]],haveRb=stock['mystery-candy'];
  const stockNote=[];
  if(fill>0&&haveColor!=null)stockNote.push(T_SHORT[plus]+'有'+haveColor+(haveColor>=fill?'够':'缺'+(fill-haveColor)));
  if(rainbow>0&&haveRb!=null)stockNote.push('彩虹有'+haveRb+(haveRb>=rainbow?'够':'缺'+(rainbow-haveRb)));
  return stockNote.join(' · ');
}
const summaryCache570=new WeakMap();
function summarize(snap,D,C,opts={}){
  const root=D?.endgame565;
  const scope=opts.scope==='allMega'&&root?.allMega?.cores?.length?'allMega':'open';
  const eg=scope==='allMega'?root.allMega:root;
  if(!eg?.cores?.length)return null;
  const today=G.PCP?.ugDate?.()||'';
  const p8=snap?.program8?.day===today?snap.program8:null;
  const todayCandy=opts.todayCandy||p8?.candy||snap?.candy?.run?.type||(snap?.candy?.last?.day===today?snap.candy.last.type:null)||null;
  const todayBloc=+(opts.todayBloc||p8?.bloc?.boss||(snap?.bloc?.last?.day===today?snap.bloc.last.boss:0)||0)||null;
  const cKey=today+'|'+(todayCandy||'')+'|'+(todayBloc||0);
  if(snap&&typeof snap==='object'){
    const hit=summaryCache570.get(snap)?.[scope];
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
  const val={eg,scope,ownedMap,items,byKey,done,todo,missing,todayFocus,todayCandy,todayBloc};
  if(snap&&typeof snap==='object'){
    const cache=summaryCache570.get(snap)||{};
    cache[scope]={key:cKey,eg,val};
    summaryCache570.set(snap,cache);
  }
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
function isMega565(D,i){
  // The alternate sizes of Pumpkaboo/Gourgeist and Hoopa Unbound also set m.
  const sp=D.species?.sp?.[i];
  return i>=70000&&i<80000&&sp?.m&&(sp.b==null||sp.b===Math.floor((i-70000)/10));
}
function megaBadge(D,label,i){
  if(isMega565(D,i))el(label,'MEGA','','span').className='eg610-mega';
}

function exclusiveUg(eg){
  const teams=Object.values(eg?.ug||{});
  return teams.length===12&&teams.every(t=>t.length===3)&&new Set(teams.flat().map(([i,s])=>i+':'+s)).size===36;
}
function ugFloor(n){return Number.isFinite(n)?'约 '+Math.round(n)+' 层 · ':''}
function ugMember(data,snap,D,[i,s]){
  const key=i+':'+s;
  if(!data.byKey.has(key)){
    const [plus,minus]=D.endgame565.tastes?.[i]||[];
    data.byKey.set(key,analyzeMon([i,s,plus,minus,[],[],[],0],data.ownedMap,snap,G.PCC,D));
  }
  return data.byKey.get(key);
}
function ugStatus(m){
  if(m.status==='done')return '✅ 已毕业';
  if(m.status==='missing')return '⬜ 未拥有';
  return '🟡 '+m.deficit.replace(/ · 缺吃?/,' · 还差');
}
function ugFold(parent,key,title,fill){
  const d=el(parent,'','','details');
  d.className='eg631-sub';
  d.dataset.fold631=key;
  el(d,title,'','summary');
  // Only create sprites and check the player's substitutes on first expansion.
  d.ontoggle=()=>{if(d.open){d.ontoggle=null;fill(d)}};
}
// These are fixed, disjoint graduate trios. Leave today's live picker and
// its individual reservations, friend bonus and start-floor goals untouched.
function ugPool663(data){
  const eg=data?.eg,t=eg?.ugTrips;
  if(!t||!exclusiveUg(eg)||eg.ugTripKey!==JSON.stringify(eg.ug))return null;
  const keys=Object.keys(eg.ug),teams=keys.map(b=>eg.ug[b]);
  if(keys.some((b,j)=>!Array.isArray(t[b])||t[b].length!==12||
    !t[b].every(x=>Number.isInteger(x)&&x>0&&x<=32000)||
    Math.round(t[b][j]*10/32)/10!==eg.ugFloors?.[b]))return null;
  const groups=teams.map((pairs,j)=>{
    const members=pairs.map(p=>data.byKey.get(p.join(':')));
    if(members.some(m=>!m))return null;
    const missing=members.filter(m=>m.status==='missing').length;
    const todo=members.filter(m=>m.status==='todo').length;
    const sum=keys.reduce((n,b)=>n+t[b][j],0);
    return {j,members,missing,todo,sum};
  });
  if(groups.includes(null))return null;
  // The smaller lists are prefixes. An upgrade never asks the player to
  // replace a trio they just finished. Avoid extra catches first.
  const order=groups.slice().sort((a,b)=>a.missing-b.missing||a.todo-b.todo||b.sum-a.sum||a.j-b.j).map(g=>g.j);
  return {keys,groups,order,t};
}
// Rectangular Hungarian assignment. Rows are individual occurrences, even
// when several have the same biome. Maximise the unrounded sum of floors.
function ugAssign663(plan,route,size){
  if(!plan||!Array.isArray(route)||!route.length||route.length>10||
     ![10,11,12].includes(size)||route.some(b=>!plan.keys.includes(b)))return [];
  const {order,t}=plan,n=route.length,m=size;
  const u=new Int32Array(n+1),v=new Int32Array(m+1),p=new Uint8Array(m+1),way=new Uint8Array(m+1);
  const min=new Int32Array(m+1),used=new Uint8Array(m+1);
  for(let i=1;i<=n;i++){
    p[0]=i;
    min.fill(1e9);used.fill(0);
    let j=0;
    do{
      used[j]=1;
      const row=p[j],scores=t[route[row-1]];
      let delta=1e9,next=0;
      for(let k=1;k<=m;k++)if(!used[k]){
        const cost=32000-scores[order[k-1]]-u[row]-v[k];
        if(cost<min[k]){min[k]=cost;way[k]=j}
        if(min[k]<delta){delta=min[k];next=k}
      }
      for(let k=0;k<=m;k++){
        if(used[k]){u[p[k]]+=delta;v[k]-=delta}
        else min[k]-=delta;
      }
      j=next;
    }while(p[j]);
    do{
      const prev=way[j];p[j]=p[prev];j=prev;
    }while(j);
  }
  const out=Array(n);
  for(let j=1;j<=m;j++)if(p[j])out[p[j]-1]=order[j-1];
  return out;
}
function ugShown663(snap,keys){
  const u=snap?.under,P=G.PCP;
  if(!u||!P?.ugDate||!P.ugResolveSlots||u.day!==P.ugDate()||!u.used||
     !Array.isArray(u.regionBlocked)||!Array.isArray(u.slots)||!u.next)return [];
  const extra=Math.min(3,Math.max(0,Math.floor(+u.extra||0)));
  const size=Math.max(1+extra,u.slots.length),left=8+Math.min(2,extra)-(+u.sent||0);
  if(size>4||left<=0)return [];
  const {active}=P.ugResolveSlots(u.slots,size),shown=[];
  for(let i=0;i<size&&shown.length<left;i++){
    if(!active.has(i)&&keys.includes(u.next[i]))shown.push(u.next[i]);
  }
  return shown;
}
let rehearsal663;
function ugTraining663(parent,data,snap,D,nm,plan,grid){
  const {groups,keys,order,t}=plan;
  const owner=G.PCP?.ugOwner?.(snap)||snap,day=G.PCP?.ugDate?.();
  if(!rehearsal663||rehearsal663.owner!==owner||rehearsal663.day!==day)
    rehearsal663={owner,day,size:10,manual:null};
  const state=rehearsal663,shown=ugShown663(snap,keys);
  const box=el(parent);
  box.dataset.ug663='1';
  const head=el(box,'⛏️ 地下十趟，先练哪 30 只？','','strong');
  head.className='eg663-heading';
  el(box,'十趟用十队，每只只上一次。先挑少抓、少练就能凑齐的队。条件相同，优先练在 12 张图上平均挖得更深的队。',soft);
  const bar=el(box);
  bar.className='eg663-picks';
  const buttons=[10,11,12].map((size,i)=>{
    const b=btn(bar,['先练 30 只','补到 33 只','全部 36 只'][i],false,()=>{
      if(state.size!==size){state.size=size;refresh()}
    });
    b.dataset.pool663=String(size*3);
    return b;
  });
  const counts=el(box),next=el(box,'',soft);
  counts.dataset.counts663='1';
  let paintRoute,paintList;
  ugFold(box,'study663','看培养顺序和缺口',d=>{
    const list=el(d);
    paintList=()=>{
      list.replaceChildren();
      for(const [i,j] of order.slice(0,state.size).entries()){
        const group=groups[j];
        const row=el(list);
        row.dataset.group663=String(j);
        const caption='第 '+(i+1)+' 队'+(i<10?'':i===10?' · 补到 33 只':' · 补到 36 只');
        el(row,caption+' · '+(BIOME_ZH[keys[j]]||keys[j])+'队 · 已毕业 '+(3-group.missing-group.todo)+'/3','','strong');
        grid(row,data.eg.ug[keys[j]],'wave');
      }
    };
    paintList();
  });
  ugFold(box,'route663','地图重复了？点地图，试排十趟',d=>{
    const label=b=>BIOME_ZH[b]||b;
    el(d,'一张图可以点多次。每次都把选好的地图一起算，在这批固定队伍里找出总层数最高的排法。',soft);
    const selection=el(d),picks=el(d),controls=el(d);
    selection.dataset.route663='1';
    picks.className='eg663-maps';controls.className='eg663-picks';
    function action(where,text,fn){
      const button=btn(where,text,false,fn);
      button.removeAttribute('aria-pressed');
      return button;
    }
    const route=()=>state.manual??shown;
    const mapButtons=keys.map(b=>{
      const button=action(picks,label(b),()=>{
        if(route().length>=10)return;
        state.manual=[...route(),b];paintRoute();
      });
      button.dataset.map663=b;
      return button;
    });
    const undo=action(controls,'撤回一趟',()=>{state.manual=route().slice(0,-1);paintRoute()});
    const clear=action(controls,'清空',()=>{state.manual=[];paintRoute()});
    const reset=action(controls,'带入今日地图',()=>{state.manual=null;paintRoute()});
    reset.disabled=!shown.length;
    const summary=el(d);
    summary.dataset.total663='1';summary.setAttribute('aria-live','polite');
    el(d,'按毕业后从 1 层出发估算，每队每图模拟 32 次。只试排自有队，不计借宠和掉落。今天能派谁、还剩几次，请看地下页。',soft);
    const results=el(d);
    results.className='eg663-results';
    paintRoute=()=>{
      const list=route(),n=list.length;
      selection.textContent=(state.manual===null&&n?'今日空位显示的地图':'试排')+' · '+n+'/10'+(n?'　'+list.map(label).join(' → '):'　点下面的地图开始');
      for(const b of mapButtons)b.disabled=n===10;
      undo.disabled=clear.disabled=!n;
      results.replaceChildren();
      const rows=[10,11,12].map(size=>{
        const assignment=ugAssign663(plan,list,size);
        const sum=assignment.reduce((s,j,i)=>s+t[list[i]][j],0);
        return {assignment,sum};
      });
      const {assignment,sum}=rows[state.size-10];
      const gain=i=>{
        const delta=(rows[i].sum-rows[i-1].sum)/32;
        return '补到 '+(i+10)*3+' 只'+(!delta?'，这组图没有提升':delta<.1?'，多不到 0.1 层':'，合计多约 '+delta.toFixed(1)+' 层');
      };
      summary.textContent=n?state.size*3+' 只 · '+n+' 趟共约 '+(sum/32).toFixed(1)+' 层。'+(state.size<12?gain(state.size-9)+'。':''):'';
      const away=new Set((snap?.under?.slots||[]).flatMap(s=>s?.mons||[]).map(String));
      for(const [i,j] of assignment.entries()){
        const b=list[i],row=el(results);
        row.dataset.trip663=String(j);
        el(row,(i+1)+'. '+label(b)+' · 用第 '+(order.indexOf(j)+1)+' 队 · 约 '+(t[b][j]/32).toFixed(1)+' 层','','strong');
        for(const m of groups[j].members){
          const line=el(row);line.dataset.pick663=m.key;
          chip(line,m.i,m.s,nm,27);
          el(line,(m.s?'异色 ':'普通 ')+nm(m.i));
          const busy=m.m&&(away.has(String(m.m.u))||/^under\d+$/.test(m.m.w));
          const sent=m.m&&day&&snap?.under?.day===day&&snap.under.used?.[m.m.u];
          const status=busy?'地下未回':sent?'今天已派':m.status==='done'?'已毕业':m.status==='todo'?'待练':'未拥有';
          el(line,status).className='eg631-'+(busy||sent?'todo':m.status);
        }
      }
    };
    paintRoute();
  });
  function refresh(){
    const members=order.slice(0,state.size).flatMap(j=>groups[j].members);
    const todo=members.filter(m=>m.status==='todo'),missing=members.filter(m=>m.status==='missing');
    const done=members.length-todo.length-missing.length;
    counts.textContent='已毕业 '+done+'/'+members.length+' 只 · 待练 '+todo.length+' 只 · 未拥有 '+missing.length+' 只';
    const m=todo[0]||missing[0];
    next.textContent=m?(todo.length?'先练':'还缺')+(m.s?'异色 ':'普通 ')+nm(m.i)+(todo.length?' · '+m.deficit:''):'这批已经练齐，点地图试排就行。';
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(state.size===i+10));
    });
    paintList?.();paintRoute?.();
  }
  refresh();
}
function ugRoster(parent,data,snap,D,nm,b,starter=false){
  const {eg}=data;
  const grid=(root,team,kind,labels)=>{
    const wrap=el(root);
    wrap.className='eg631-'+kind+'-grid';
    team.forEach((pair,index)=>{
      const m=ugMember(data,snap,D,pair),cell=el(wrap);
      cell.dataset.mon631=m.key;
      if(labels)el(cell,labels[index]);
      chip(cell,m.i,m.s,nm,34);
      megaBadge(D,el(cell,(m.s?'✨':'普 ')+nm(m.i),'','strong'),m.i);
      el(cell,T_SHORT[m.plus]||'口味待确认',soft);
      el(cell,ugStatus(m)).className='eg631-'+m.status;
    });
  };
  if(!b){
    if(!exclusiveUg(eg))return;
    const plan=ugPool663(data);
    if(plan)ugTraining663(parent,data,snap,D,nm,plan,grid);
    const panel=el(parent),teams=Object.entries(eg.ug),team=teams.flatMap(([,t])=>t);
    panel.className='eg631-summary';
    const counts={done:0,todo:0,missing:0};
    for(const pair of team)counts[ugMember(data,snap,D,pair).status]++;
    el(panel,'12 个主题的首发队 · 36 只互不重复','','strong');
    el(panel,'已毕业 '+counts.done+' / 36 只 · 待练 '+counts.todo+' 只 · 未拥有 '+counts.missing+' 只').className='eg631-done';
    const extras=teams.every(([k])=>eg.ugWaves?.[k]?.length===3&&eg.ugBench?.[k]?.length===15);
    el(panel,'每张图各有一支首发队。'+(extras?'每区还能看第 2、3 队和 15 只替补，替补可能也是别区主力。':''),soft);
    ugFold(panel,'all','📋 查看 36 只不撞车主力总名单',d=>grid(d,team,'bench',teams.flatMap(([k,t])=>t.map(()=>BIOME_ZH[k]||k))));
    return;
  }
  if(starter){
    el(parent,'首发 3 只 · '+ugFloor(eg.ugFloors?.[b])+'按已开放的宝可梦配队');
    grid(parent,eg.ug[b],'wave');
  }
  const waves=eg.ugWaves?.[b]?.slice(1,3),bench=eg.ugBench?.[b]?.slice(0,15);
  if(waves?.length)ugFold(parent,b+'-waves','🔄 同区连出替补队（第 2 队 / 第 3 队）',d=>{
    el(d,'替补可能在别区当主力，派出前先看谁还空着。',soft);
    waves.forEach(({team,floor},i)=>{
      el(d,'第 '+(i+2)+' 队'+(Number.isFinite(floor)?' · 约 '+Math.round(floor)+' 层':''));
      grid(d,team,'wave');
    });
  });
  if(bench?.length)ugFold(parent,b+'-bench','🧰 本区强力替补池（前 '+bench.length+' 名）',d=>{
    el(d,'从前往后挑还没派出的队员，每队最多带一只超级进化。',soft);
    grid(d,bench,'bench',bench.map((_,i)=>'第 '+(i+1)+' 名'));
  });
}
function mountUg(parent,snap,D,nm,b){
  const data=summarize(snap,D,G.PCC);
  if(!data?.eg.ug?.[b])return;
  ugRoster(parent,data,snap,D,nm,b,true);
}

// Convert an already tested member back to the exact individual in this save.
// A tower trial changes level/rank only. It must not charge for a new taste.
const goalRows642=new WeakMap();
function measured642(data,snap,D,info){
  const empty={stamp:'',plans:[]};
  if(!data||!snap||!G.PCInvestView?.readGoals642)return empty;
  const evidence=G.PCInvestView.readGoals642(snap,info);
  if(!evidence.length)return empty;
  const stamp=JSON.stringify(evidence),old=goalRows642.get(data);
  if(old?.stamp===stamp)return old;
  const rows=new Map(),plans=[];
  function resolve(x){
    const key=x.i+':'+Number(x.s),tag=[x.id,x.plus,x.minus,!!x.levelOnly].join('|');
    if(rows.has(tag))return rows.get(tag);
    const m=data.ownedMap.get(key)?.m;
    if(!m||m.protected||m.w&&m.w!=='box'&&m.w!=='team'||G.PCP_UI570?.queueId641?.({m})!==x.id)return null;
    const core=data.byKey.get(key);
    const row=x.levelOnly?{key,m,i:m.i,s:+!!m.s,candy:[],bloc:[],ug:[],total:0,fill:0,rainbow:0,levelOnly:true}:
      analyzeMon([m.i,+!!m.s,x.plus,x.minus,core?.candy||[],core?.bloc||[],core?.ug||[],core?.raid||0],data.ownedMap,snap,G.PCC,D);
    if(x.levelOnly?m.r>=5&&m.l>=100:row.status!=='todo'||row.other)return null;
    const target={...row,goal642:tag,todayHit:[]};
    rows.set(tag,target);
    return target;
  }
  for(const p of evidence){
    const targets=p.members.map(resolve);
    if(targets.some(x=>!x)||new Set(targets.map(x=>String(x.m.u))).size!==targets.length)continue;
    plans.push({...p,targets});
  }
  const result={plans,stamp};
  goalRows642.set(data,result);
  return result;
}

function queueCard641(spot,q,nm,badge,change){
  const actions=parent=>el(parent,'',space+'display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin-top:5px');
  function control(parent,op,title,x=null,active=false){
    const b=btn(parent,title,active,()=>change(op,x));
    b.dataset.action641=op;
    b.style.minHeight='42px';
    if(x)b.setAttribute('aria-label',title+' '+(x.s?'异色':'普通')+nm(x.i));
    return b;
  }
  const info=(parent,txt,color='#b5c6da')=>el(parent,txt,soft+';color:'+color+';margin-top:3px');
  const name=x=>(x.s?'异色 ':'普通 ')+nm(x.i);
  const labels={auto:'综合',candy:'糖厂',bloc:'方块',tower:'对战塔',ug:'地下',raid:'团战'};
  const head=el(spot,'',space+'display:flex;justify-content:space-between;gap:4px;flex-wrap:wrap;align-items:center');
  el(head,q.paused?'培养已暂停':'今天先练谁 · '+(q.focus==='auto'?'综合推荐':labels[q.focus]+'优先'),space+'font-size:14px;font-weight:760;color:#99efda');
  control(head,q.paused?'resume':'pause',q.paused?'继续安排':'暂停队列');
  const finished=q.finished.length;
  const cap=finished>=q.limit;
  if(q.paused)info(spot,'已保留你的顺序。暂停期间不优先带队列成员。');
  else if(cap)info(spot,'今天计划的 '+q.limit+' 只已经练好。游戏换日后再排。','#a0f2cd');
  else{
    const budget=snapCount(q.left['rare-candy'])+snapCount(q.used['rare-candy']);
    const after=Math.max(0,budget-q.reserve-snapCount(q.used['rare-candy']));
    info(spot,'已练好 '+finished+' / '+q.limit+' 只 · '+(q.reserve?'预留 '+q.reserve+' 颗神奇糖 · ':'')+
      '可用 '+Math.max(0,budget-q.reserve)+' 颗神奇糖 → 计划后剩 '+after+' 颗');
    for(const plan of q.gains||[]){
      const benefit=info(spot,(plan.targets.length>1?'两只合练 · ':'单练'+name(plan.targets[0])+' · ')+plan.note,'#9ef2d2');
      benefit.dataset.gain642=plan.kind;
    }
    for(const plan of q.pendingGains726||[]){
      const benefit=info(spot,'补齐材料后再练 · '+(plan.targets.length>1?'两只合练':'单练'+name(plan.targets[0]))+' · '+plan.note,'#ffda94');
      benefit.dataset.pendingGain726=plan.kind;
    }
    if(q.focus==='tower'&&!q.gains?.length&&!q.pendingGains726?.length)info(spot,'还没有能提高目标层达成次数的结果。先去对战塔复核。');
    for(const [index,r] of q.rows.entries()){
      const {x}=r;
      const row=el(spot,'',space+'display:flex;align-items:flex-start;gap:8px;margin-top:7px;padding:8px 0 1px;border-top:1px solid #325064');
      row.dataset.slot641=String(index+1);
      chip(row,x.i,x.s,nm,38);
      const body=el(row,'',space+'flex:1');
      const label=(index?'接着练':'先练')+' · '+name(x)+(r.pinned?' · 已置顶':'');
      badge(el(body,label,space+'font-weight:740;font-size:14px;color:'+(x.s?'#ffdf87':'#f1f8ff')),x.i);
      const where=[x.candy?.length?'糖厂':'',x.bloc?.length?'方块':'',x.ug?.length?'地下':'',x.raid?'团战':''].filter(Boolean);
      info(body,x.m.l+' 级 '+x.m.r+' 阶 · '+(x.levelOnly?'只升到 5 阶 100 级，保留口味':x.goal642?
        '目标 5 阶 100 级，'+T_SHORT[x.plus]+'满':x.todayHit?.length?x.todayHit.join('、'):where.join('、')+'可用'));
      const taste=[x.fill?(T_SHORT[x.plus]||'口味')+'方块 × '+x.fill:'',x.rainbow?'彩虹方块 × '+x.rainbow:''].filter(Boolean);
      const gems=Object.values(r.paid||{}).reduce((sum,n)=>sum+n,0);
      const cost=[r.tag,...(r.readyNow?taste:[]),gems?'升阶宝石 × '+gems:''].filter(Boolean).join(' · ');
      info(body,(r.prior?'扣除前一只后，':'')+cost,r.readyNow?'#9ef2d2':'#ffda94');
      if(r.manual726)info(body,r.manual726,'#ffda94');
      const buttons=actions(body);
      control(buttons,r.pinned&&!index?'unpin':'pin',r.pinned&&!index?'取消置顶':index?'排第一':'置顶',x,r.pinned&&!index);
      control(buttons,'skip','今天跳过',x);
    }
    if(q.rows.length>1)info(spot,'两只共用库存，按顺序分配。');
    if(q.follow&&q.rows.length)info(spot,'已设为挂机优先。外出、已到换人等级或受保护的成员会跳过。','#b8d7ff');
  }
  if(q.skipped.length||q.waiting.length){
    const pending=el(spot,'',space+'margin-top:6px','details');
    pending.dataset.fold631='pending641';
    el(pending,[q.skipped.length?'今天跳过 '+q.skipped.length+' 只':'',q.waiting.length?'外出中 '+q.waiting.length+' 只':''].filter(Boolean).join(' · '),soft+';cursor:pointer;color:#c2d9ff;padding:7px 0','summary');
    for(const x of q.skipped.concat(q.waiting)){
      const row=actions(pending);
      chip(row,x.i,x.s,nm,28);
      el(row,name(x),space+soft+';flex:1');
      if(q.skipped.includes(x))control(row,'restore','恢复',x);
      else info(row,x.m.w==='pension'?'在培育屋':x.m.w==='candy'?'在糖厂':'等回来');
    }
  }
  const opts=el(spot,'',space+'margin-top:5px','details');
  opts.dataset.fold631='options641';
  el(opts,'调整目标 · 每天 '+q.limit+' 只 · '+labels[q.focus],soft+';cursor:pointer;color:#b8d7ff;font-size:13px;padding:8px 0','summary');
  if(!q.paused&&!cap&&q.spare){
    const row=actions(opts);
    chip(row,q.spare.i,q.spare.s,nm,28);
    el(row,'备选 · '+name(q.spare),space+soft+';flex:1');
    control(row,'pin','排第一',q.spare);
  }
  info(opts,'材料暂时不够的成员会等待，不扣库存。');
  const limits=actions(opts);
  control(limits,'one','每天 1 只',null,q.limit===1);
  control(limits,'two','每天 2 只',null,q.limit===2);
  if(cap)control(limits,'restart','再排一轮');
  control(limits,q.follow?'unfollow':'follow',q.follow?'挂机优先带队列 · 开':'挂机优先带队列 · 关',null,q.follow);
  info(opts,'只影响已开启的乘客轮换。保留首位，练到设定等级再换。今天跳过的成员也不补位。');
  const choices=actions(opts);
  for(const [op,label] of Object.entries(labels))control(choices,op,label,null,q.focus===op);
  info(opts,'置顶优先。按玩法筛选毕业队成员，实际奖励看相应玩法的测算。');
  function snapCount(value){return Number.isSafeInteger(+value)&&+value>0?+value:0}
}

// Resolve only the requested wave. Reward floors have no enemy team.
function floorPreview654(card,snap,D,type,nm,live){
  const F=G.PCF,day=G.PCP.ugDate(),cap=F.maxDexFromSnap(snap);
  if(!F.ready()&&(!D.bloc||!D.moves||!D.evo))return;
  const fold=el(card,'',space+'margin-top:6px','details');
  fold.dataset.fold631='foes654-'+type;
  el(fold,'查看逐层对手',soft+';cursor:pointer;padding:6px 0','summary');
  fold.addEventListener('toggle',()=>{
    if(!fold.open||fold.childElementCount>1)return;
    if(!F.ready())F.set(D.bloc,D.moves,D.species,D.evo);
    const nav=el(fold,'',space+'display:flex;gap:6px;align-items:center;flex-wrap:wrap');
    const prev=btn(nav,'上一层',false,()=>show(floor-1));
    const field=el(nav,'',space+'background:#0c192d;color:#fff;border:1px solid #506588;border-radius:7px;padding:6px;width:75px;height:40px;font-size:16px;text-align:center','input');
    field.type='number';field.inputMode='numeric';field.min='1';field.step='1';field.setAttribute('aria-label','查看第几层');
    const next=btn(nav,'下一层',false,()=>show(floor+1));
    const out=el(fold,'',space+'line-height:1.55;font-size:12px;margin-top:6px');
    out.setAttribute('aria-live','polite');
    let floor=1;
    function show(value){
      if(day!==G.PCP.ugDate()){out.textContent='游戏日已更新，请重新打开糖厂。';return}
      floor=Number.isSafeInteger(value)&&value>=1&&value<=10000?value:floor;
      field.value=String(floor);prev.disabled=floor===1;next.disabled=floor===10000;
      out.replaceChildren();
      if(floor%F.RULES.STEP===0){out.textContent='第 '+floor+' 层 · 领取糖果并回满体力，无需对战';return}
      el(out,'第 '+floor+' 层 · '+F.levelOf(floor)+' 级 '+F.rankOf(floor)+' 阶 · 图鉴上限 #'+cap,'color:#a5e2dc');
      const grid=el(out);grid.className='eg565-team-grid';
      for(const id of F.foes(day,floor,type,cap)){
        const cell=el(grid,'',space+'display:flex;align-items:center;flex-direction:column;min-width:0;text-align:center;overflow-wrap:anywhere');
        chip(cell,id,false,nm,32);el(cell,nm(id));
      }
    }
    field.addEventListener('change',()=>show(field.valueAsNumber));
    field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();show(field.valueAsNumber)}});
    const start=Math.floor(live.floor)+1;show(start%F.RULES.STEP?start:start+1);
    el(fold,'对手按游戏日、属性和已通关地区确定。双打、暴击等仍有随机性。',soft+';margin-top:6px');
  });
}

function render(box,snap,D,api={}){
  if(!box)return;
  ensureStyle566();
  const data=summarize(snap,D,G.PCC,{...api,scope:scope610});
  const hasAll=!!D?.endgame565?.allMega?.cores?.length;
  const ui=G.PCP_UI570,prefs=ui?.queuePrefs641?.(snap);
  const evidence=measured642(data,snap,D,api.info);
  const live=subView==='teams'&&teamKind==='candy'&&data?.todayCandy?api.daily654?.():null;
  const stock=ui?.queueInput726?.(snap,api.reserve);
  const rKey578=data?[data.scope,hasAll,subView,teamKind,teamKind==='ug'?G.PCP?.ugDate?.():'',live?.message||'',live?.at315||'',live?.team?.join(',')||'',live?.trials314||0,data.todayCandy||'',data.todayBloc||0,api.reserve||0,prefs?.key,prefs?.stamp||'',evidence.stamp,stock].join('|'):'loading';
  if(box._snap===snap&&box._eg610===data?.eg&&box._rKey578===rKey578&&box.childElementCount)return;
  box._eg610=data?.eg;
  const openFolds578=new Set([...box.querySelectorAll('details[open]')].map(d=>d.dataset.fold631||d.querySelector('summary')?.textContent?.trim()).filter(Boolean));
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
      const t=d.dataset.fold631||d.querySelector('summary')?.textContent?.trim();
      if(t&&openFolds578.has(t))d.open=true;
    }
  };
  queueMicrotask(restoreFolds578);
  const {eg,items,byKey,done,todo,missing,todayFocus,todayCandy,todayBloc}=data;
  const ugCount=Object.keys(eg.ug||{}).length;
  const pct=Math.round(done.length*100/Math.max(1,items.length));
  const badge=(label,i)=>megaBadge(D,label,i);

  // The live queue stays first. Until a list is requested there is no second
  // rendering of the same pair or a long roster for the browser to lay out.
  const spot=el(box,'',space+glass+'padding:9px 10px;border-radius:10px;margin-bottom:8px');
  const today=subView==='today';
  const hero=el(box,'',space+glass+'padding:5px 10px;border-radius:12px;margin-bottom:8px',today?'details':'div');
  if(today){
    hero.dataset.fold631='progress699';
    el(hero,(data.scope==='allMega'?'含全传说 Mega':'已开放终极')+' · 已毕业 '+done.length+'/'+items.length+' 只',
      space+'cursor:pointer;min-height:44px;align-content:center;font-weight:650;color:#c8daff','summary');
  }
  const scopes=el(hero);
  scopes.className='eg610-scope';
  for(const [scope,label] of [['open','已开放终极'],['allMega','含全传说 Mega']]){
    const button=btn(scopes,label,data.scope===scope,()=>{
      scope610=scope;
      try{G.localStorage?.setItem(scopeKey,scope)}catch{/* session only */}
      render(box,snap,D,api);
    });
    button.dataset.egScope610=scope;
    button.disabled=scope==='allMega'&&!hasAll;
    if(button.disabled)button.title='当前数据仅含已开放终极';
  }
  const head=el(hero,'',space+'display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap');
  el(head,'🏆 全游戏终极毕业进度','font-size:16px;font-weight:780;color:#ffe48d','div');
  el(head,done.length+' / '+items.length+' 只已毕业（'+pct+'%）','font-size:14px;font-weight:750;color:#8bf3d4','div');
  const barBg=el(hero,'','height:7px;border-radius:99px;background:#0e1222;overflow:hidden;margin:8px 0');
  el(barBg,'','height:100%;width:'+pct+'%;background:linear-gradient(90deg,#8b5cf6,#8aa6ff,#62dfcd);border-radius:99px');
  el(hero,'持有待练 '+todo.length+' 只 · 待收集 '+missing.length+' 只 · 覆盖 18 系糖厂 + 16 方块首领 + '+ugCount+' 个地下主题',soft+';color:#d0e6f5');
  el(hero,(data.scope==='allMega'?'含尚未开放的传说 Mega，仅供规划。':'含已预告的原始固拉多。')+'普通形态和 Mega 分开算，各有固定口味。',soft+';margin-top:3px');

  // 2. VX581: Unified Today + Inventory-Aware Top-3 Priority Card (merges spot + roi570 into 1 card)
  const queue=ui?.trainingQueue641?.(data,snap,api.reserve,prefs,evidence,stock);
  api.onQueue?.(ui?.passengerPlan645?.(snap,queue));
  const change=(op,x)=>{
    if(box._snap!==snap)return;
    ui.changeQueue641(snap,op,x);
    render(box,snap,D,api);
    if(op==='pin')box.querySelector('[data-roi570]')?.scrollIntoView?.({block:'nearest'});
  };
  spot.className='roi570';
  spot.dataset.endgameToday565='1';
  spot.dataset.roi570='1';
  if(queue&&(todo.length||queue.rows.length||queue.paused||queue.finished.length||queue.focus==='tower')){
    queueCard641(spot,queue,nm,badge,change);
  }else if(todo.length){
    const top=todo[0];
    badge(el(spot,'🎯 下一步推荐练：'+(top.s?'✨':'普通 ')+nm(top.i)+'（通用 '+top.total+' 场）','font-size:13.5px;font-weight:750;color:#8ff2d5'),top.i);
    const note=top.stockNote;
    el(spot,top.deficit+(note?' · '+note:''),soft+';color:#ffd98a;margin-top:2px');
  }else{
    el(spot,missing.length?'持有的核心都已毕业，点「未拥有」查看还缺哪些。':'所有核心都已毕业。','font-size:13.5px;font-weight:750;color:#8ff2d5');
  }
  // VX600: compact collapsible cross-mode priority surface inside the unified card
  // (no new top-level card, so the VX581 consolidation invariants stay intact).
  const pri600=G.PCPStore569?.dailyPriority600?.(snap,api.modeSummaries||api.summaries||{});
  if(pri600&&Array.isArray(pri600.items)&&pri600.items.length){
    const priBox=el(spot,'',space+glass+'margin-top:7px;padding:6px 8px;border-radius:8px','details');
    priBox.dataset.pri600='1';
    el(priBox,'📈 今日跨玩法最优行动 Top '+pri600.items.length,space+'cursor:pointer;font-size:12.5px;font-weight:700;color:#8ff2d5','summary');
    for(const it of pri600.items){
      el(priBox,it.title+' · '+it.delta,soft+';color:#d0e6f5');
    }
  }

  if(api.jump){
    const quick=today?el(spot,'',space,'details'):spot;
    if(today){
      quick.dataset.fold631='jumps699';
      el(quick,'试算糖厂、方块和对战塔收益',soft+';cursor:pointer;min-height:42px;align-content:center;color:#c0d7ff','summary');
    }
    const acts=el(quick,'','display:flex;gap:6px;flex-wrap:wrap;margin-top:7px');
    btn(acts,'去今日糖厂看多打几层',false,()=>api.jump('candy'));
    btn(acts,'去今日方块看多拿几个',false,()=>api.jump('bloc'));
    btn(acts,'对战塔冲目标层',false,()=>api.jump('tower'));
  }

  // 3. Sub-view tabs
  const nav=el(box,'','margin-bottom:9px');
  nav.className='eg565-tabs';
  const setView=v=>{
    if(v===subView)return;
    subView=v;
    render(box,snap,D,api);
    const next=box.querySelector('.eg565-tabs');
    next?.querySelector('button[aria-pressed="true"]')?.focus({preventScroll:true});
    if(next&&subView!=='today'&&next.getBoundingClientRect().bottom>innerHeight-120)next.scrollIntoView({block:'start'});
  };
  btn(nav,'🔥 待练优先 ('+todo.length+')',subView==='todo',()=>setView('todo'));
  btn(nav,'✅ 全部核心 ('+items.length+')',subView==='all',()=>setView('all'));
  btn(nav,'🔍 未拥有 ('+missing.length+')',subView==='missing',()=>setView('missing'));
  btn(nav,'📋 各玩法最强队',subView==='teams',()=>setView('teams'));

  if(today)return;
  const back=btn(nav,'收起列表',false,()=>{setView('today');box.querySelector('[data-roi570]')?.scrollIntoView?.({block:'start'})});
  back.removeAttribute('aria-pressed');
  const body=el(box,'',space);
  if(subView==='teams'){
    const tNav=el(body,'','display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px');
    const setKind=k=>{teamKind=k;render(box,snap,D,api)};
    btn(tNav,'糖果工厂 · 18系(6人)',teamKind==='candy',()=>setKind('candy'));
    btn(tNav,'宝可方块 · 16首领(10人)',teamKind==='bloc',()=>setKind('bloc'));
    btn(tNav,'地下通道 · '+ugCount+'生态(3人)',teamKind==='ug',()=>setKind('ug'));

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
      ugRoster(body,data,snap,D,nm);
      groups=Object.entries(eg.ug).map(([b,team])=>({
        id:b,title:(BIOME_ZH[b]||b)+'通道',today:false,team
      }));
    }
    for(const g of groups){
      const underground=teamKind==='ug';
      const members=underground?g.team.map(pair=>ugMember(data,snap,D,pair)):g.team.map(([i,s])=>byKey.get(i+':'+s)).filter(Boolean);
      const doneN=members.filter(x=>x.status==='done').length;
      const card=el(body,'',space+glass+'padding:7px 9px;border-radius:10px;margin-bottom:6px;'+(g.today?'border-color:#8aa6ff':''),'details');
      if(underground)card.dataset.fold631=g.id;
      if(g.today)card.open=true;
      const sum=el(card,'','display:flex;justify-content:space-between;align-items:center;gap:6px;cursor:pointer;list-style:none','summary');
      el(sum,(g.today?'⭐ 今天 · ':'')+g.title,'font-weight:750;font-size:13.5px;color:'+(g.today?'#8ff2d5':'#eaf4ff'),'span');
      el(sum,(underground?ugFloor(eg.ugFloors?.[g.id]):g.today&&teamKind==='candy'&&live?'长期培养 ':'')+doneN+'/'+members.length+(g.today&&teamKind==='candy'&&live?'':' 已毕业'),'font-size:12px;font-weight:700;color:'+(doneN===members.length?'#7ee8c3':'#ffd98a'),'span');
      let target=card;
      if(g.today&&teamKind==='candy'&&live){
        card.style.scrollMarginTop='calc(var(--hdrh,50px) + var(--tabsh,120px) + 12px)';
        const F=G.PCF;
        const byId=new Map(snap.mons.map(m=>[String(m.u),m]));
        const lineup=live.team?.map(u=>byId.get(String(u)));
        const same=lineup?.length===6&&lineup.every((m,i)=>m&&m.i===g.team[i][0]&&+!!m.s===g.team[i][1]);
        const title=el(card,'',space+'margin-top:7px;font-size:12px;line-height:1.55;color:#a5e2dc');
        title.dataset.daily654='';
        if(lineup?.length===6&&lineup.every(Boolean)){
          const forecast=F.forecast414(live.floors);
          el(title,'今日出战 · '+live.trials314+' 趟平均 '+live.floor.toFixed(1)+' 层'+(forecast?'（'+forecast.lo+'～'+forecast.hi+' 层）':''),'font-weight:750;color:#88ebcb;font-size:13px');
          const why=F.reason654(live.graduation654,live.team,live.floors,nm);
          if(why)el(title,why);
          const delta=F.rewardDelta654(live.graduation654,live.floors);
          if(delta)el(title,'平均每趟 · '+delta,soft);
          if(!same){
            const grid=el(card);grid.className='eg565-team-grid';grid.dataset.lineup654='';
            for(const [i,m] of lineup.entries()){
              const cell=el(grid,'',space+'display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 3px;background:#0f1b2c;border-radius:8px;text-align:center;overflow-wrap:anywhere');
              chip(cell,m.i,m.s,nm,38);
              badge(el(cell,(i+1)+' · '+(m.s?'✨':'普 ')+nm(m.i),'font-size:11.5px;font-weight:650;color:'+(m.s?'#ffdf87':'#e2eefb')),m.i);
            }
            const label=m=>(m.s?'✨':'普通')+nm(m.i);
            const diff=(a,b)=>a.filter(m=>!b.some(x=>x.i===m.i&&!!x.s===!!m.s)).map(label).join('、');
            const old=diff(members,lineup),added=diff(lineup,members);
            if(old&&added)el(card,'换下 '+old+'，换上 '+added,soft+';margin-top:5px;line-height:1.6');
          }
          if((snap.autoSwitch??snap.training?.autoSwitch)===false)el(card,'模拟按开启自动替换计算，游戏里还没开。',soft+';color:#ffd084');
        }else{
          title.textContent=live.message||'等待今日复核';
          if(live.retry)btn(title,'重试复核',false,live.retry);
        }
        if(!same){
          target=el(card,'',space+'margin-top:6px','details');
          target.dataset.fold631=(lineup?'candy654-':'pending654-')+g.id;
          el(target,'查看长期毕业队 · '+doneN+'/6 已毕业',soft+';cursor:pointer;padding:6px 0','summary');
          if(!lineup)target.open=true;
        }
      }
      const proof=eg.proof846?.[teamKind]?.[g.id],samples=D.endgame565.samples846?.[teamKind];
      if(proof&&samples){
        const candy=teamKind==='candy',hasMega=g.team.some(([i])=>isMega565(D,i));
        const value=r=>r[candy?1:0].toFixed(2)+(candy?' 层':' 块');
        const tag=has=>has?'带 Mega':'不带 Mega';
        const intro=candy?'满培养模拟':'满培养模拟 · 六种口味等权';
        const note=el(target,intro+' '+samples+' 趟，奖励优先。'+tag(hasMega)+' 平均 '+value(proof.best)+
          '，'+tag(!hasMega)+' 的对照队平均 '+value(proof.other)+'。',soft+';margin-top:5px;line-height:1.55');
        note.dataset.proof846=g.id;
      }
      const grid=el(target,'','');
      grid.className='eg565-team-grid';
      for(const m of members){
        const cell=el(grid,'',space+'display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 4px;border-radius:8px;background:#0f1b2c;text-align:center');
        chip(cell,m.i,m.s,nm,38);
        badge(el(cell,(m.s?'✨':'普 ')+nm(m.i),space+'font-size:11.5px;font-weight:650;color:'+(m.s?'#ffdf87':'#e2eefb')),m.i);
        const stColor=m.status==='done'?'#7ee8c3':m.status==='todo'?'#ffd98a':'#8ea4be';
        const stTxt=underground?ugStatus(m):m.status==='done'?'✅ 已毕业':m.status==='todo'?'🟡 '+m.deficit.replace(/^已满级满阶 · /,'').slice(0,14):'⬜ 未拥有';
        el(cell,stTxt,'font-size:10.5px;color:'+stColor);
      }
      if(g.today&&teamKind==='candy'&&live?.team)floorPreview654(card,snap,D,g.id,nm,live);
      if(underground)ugRoster(card,data,snap,D,nm,g.id);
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
    badge(el(top,(x.s?'异色 ':'普通 ')+nm(x.i),space+'font-weight:740;font-size:14px;color:'+(x.s?'#ffdf87':'#edf5ff'),'span'),x.i);
    const covParts=[x.candy.length?'糖厂'+x.candy.length:'',x.bloc.length?'方块'+x.bloc.length:'',x.ug.length?'地下'+x.ug.length:''].filter(Boolean);
    el(top,'🏆 通用 '+x.total+' 场（'+covParts.join('·')+'）','font-size:11.5px;font-weight:700;color:#8bf3d4','span');
    const stColor=x.status==='done'?'#7ee8c3':x.status==='todo'?'#ffd98a':'#9eb2c9';
    const note=x.stockNote;
    el(meta,(x.todayHit.length?'⭐ '+x.todayHit.join('、')+' · ':'')+x.deficit+(note?' · '+note:''),soft+';color:'+stColor+';margin-top:2px');
    el(meta,'终极口味：'+(T_ZH[x.plus]||x.plus)+' 25 · 减'+(T_STAT[x.minus]||x.minus)+(x.status==='missing'&&x.where?' · 来源：'+x.where:''),soft);
    if(queue&&x.status==='todo'){
      const id=ui.queueId641(x),pinned=queue.pins.includes(id),skip=queue.skip.includes(id);
      if(id){
        const b=btn(meta,skip?'恢复到队列':pinned?'取消置顶':'放在第一位',pinned,()=>change(skip?'restore':pinned?'unpin':'pin',x));
        b.dataset.queuePin641='1';b.style.marginTop='5px';
      }
    }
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

G.PCEndgameView565={ugPool663,ugAssign663,ugShown663,bestOwnedMap,summarize,render,measured642,activeScope:()=>scope610,exclusiveUg,mountUg,openFromPlanner:null,
  openUg(){scope610='open';subView='teams';teamKind='ug';this.openFromPlanner?.()}};
})(globalThis);
