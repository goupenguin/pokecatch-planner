// A single training card shared by the native event sheet and the planner.
(function(G){
'use strict';
const fmt=n=>Number.isFinite(n)?(+n.toFixed(2)).toString():'—',signed=n=>(n>0?'+':'')+fmt(n);
const tastes={atk:'红·辣 / 物攻',spa:'蓝·涩 / 特攻',def:'黄·酸 / 防御',spd:'绿·苦 / 特防',spe:'粉·甜 / 速度',all:'五色'};
const items={'taste-spicy':'红·辣','taste-dry':'蓝·涩','taste-sour':'黄·酸','taste-bitter':'绿·苦','taste-sweet':'粉·甜','mystery-candy':'彩虹','exp-candy-big':'特大糖','exp-candy-xl':'XL 糖','rare-candy':'神奇糖'};
const soft='color:#b5c6da;font-size:12px;line-height:1.42',strong='font-weight:750;color:#96efd6',warn='color:#ffda93';
const space='box-sizing:border-box;max-width:100%;min-width:0;overflow-wrap:anywhere;white-space:normal;';
const rowCSS=space+'border-top:1px solid #35465c;padding:5px 0;';
function add(el,text='',css='',tag='div'){
  const node=document.createElement(tag);node.style.cssText=css;node.textContent=text;el.append(node);return node;
}
function fold(el,title,open=false){
  const details=add(el,'',rowCSS,'details');details.open=open;
  add(details,title,'cursor:pointer;font-weight:700;color:#f1f8ff;line-height:1.6;padding:3px 0','summary');
  return details;
}
function button(el,text,onClick){
  const b=add(el,text,space+'font:inherit;line-height:1.35;font-weight:650;border:1px solid #568b98;border-radius:9px;padding:5px 9px;background:#163f4f;color:#cff9f4;cursor:pointer;min-height:34px','button');
  b.type='button';b.onclick=e=>{e.stopPropagation();onClick(b)};return b;
}
function hash(text){
  let a=2166136261,b=5381;
  for(let i=0;i<text.length;i++){a=Math.imul(a^text.charCodeAt(i),16777619);b=Math.imul(b,33)^text.charCodeAt(i)}
  return (a>>>0).toString(36)+'-'+(b>>>0).toString(36);
}
function signature(job){
  const {snap:s,kind:k,day,arg,taste,used,left,held}=job;
  return hash(JSON.stringify(['g406.3',G.PCP.eventSignature(s,k),k,day,arg,taste,used,left,held,s.eventTeams?.[k],
    s.story?.badges,s.story?.unlocked,s.under?.slots?.map(x=>x.mons),s.mons.filter(m=>m.td||m.protected).map(m=>[m.u,m.td,!!m.protected])]));
}
// The published ranking compares completed builds. Inventory must never decide the result.
function best406(rows,candy=false){
  return rows.find(x=>x.can!==false&&!x.modeled&&(candy?x.improves:x.after&&x.paid));
}
function rounds406(before,after,used=0){
  if(!before?.runs?.length||before.runs.length!==after?.runs?.length)return '';
  return before.runs.map((v,i)=>'第 '+(used+i+1)+' 场 '+v.step+' → '+after.runs[i].step+' 档').join(' · ');
}
function blocTotal406(r,taste){
  return payout({[taste]:r.reward*r.n,'mystery-candy':r.rainbow*r.n});
}
function blocHeadline406(x,taste){
  const a=x.after,b=x.baseline;
  return '平均 '+fmt(b.score)+' → '+fmt(a.score)+' 档'+(a.gate>a.cap?'':' · 过 '+a.gate+' 档 '+b.hits+'/'+b.n+' → '+a.hits+'/'+a.n)+' · 共计 '+blocTotal406(a,taste);
}
const payout=delta=>Object.entries(delta||{}).filter(([,v])=>Math.abs(v)>.0001).map(([k,v])=>(items[k]||k)+' '+signed(v)).join('、')||'奖励不变';
const labelKey=k=>{const [i,s]=k.split(':');return {i:+i,s:+s}};
function changes406(before,after,keys,nm,legal){
  if(!before?.length||!after?.length)return '';
  const uid=m=>String(m.u),key=m=>m.i+':'+Number(!!m.s);
  const lost=before.filter(a=>!after.some(b=>uid(a)===uid(b)));
  const add=after.filter(a=>!before.some(b=>uid(a)===uid(b)));
  const stay=after.filter(x=>keys.includes(key(x))&&!add.includes(x));
  const moves=stay.map(x=>{
    const from=before.findIndex(a=>uid(a)===uid(x)),to=after.indexOf(x);
    return (keys.length===1?'':nm(x)+' ')+(from===to?'原位提升':'第 '+(from+1)+' → '+(to+1)+' 位');
  });
  if(add.length===1&&lost.length===1){
    moves.push((keys.length===1&&keys.includes(key(add[0]))?'':nm(add[0])+' ')+'换下 '+nm(lost[0]));
  }else{
    if(add.length)moves.push('换上 '+add.map(nm).join('、'));
    if(lost.length)moves.push('换下 '+lost.map(nm).join('、'));
  }
  if(legal)for(const a of add)for(const b of lost)if(!legal([a,b]))moves.push(nm(a)+' 和 '+nm(b)+' 不能同队');
  return moves.join(' · ');
}
function conflict406(keys,capacity,legal,nm){
  if(keys.length>capacity)return '最多上场 '+capacity+' 只，已选 '+keys.length+' 只';
  const members=keys.map(k=>({...labelKey(k),u:k}));
  if(legal)for(let i=1;i<members.length;i++)for(let j=0;j<i;j++){
    if(!legal([members[j],members[i]]))return nm(members[j])+' 和 '+nm(members[i])+' 不能同队';
  }
  return '';
}
function stock406(x,snap,C,nm){
  if(!x.input||!snap)return [];
  const lines=[],describe=(label,need,have)=>label+'要 '+need+(have==null?'，还没读到库存':'，有 '+have+(need>have?'，缺 '+(need-have):'，够了'));
  const stock=snap.items;
  for(const [k,n] of Object.entries(x.input)){
    if(!n||k==='gems'||k.startsWith('unknown'))continue;
    lines.push(describe(items[k]||k,n,stock?Math.max(0,Number(stock[k])||0):null));
  }
  if(x.input.gems&&C?.gemKeys){
    const bag={...snap.under?.gems};
    for(const m of x.gemUsers||[]){
      const k=C.gemKeys(m.i),tier=['普通','少见','稀有','传说','至尊'][C.gemTier(m.i)];
      const need=15-m.r*(m.r+1)/2;
      if(!need)continue;
      const available=tier&&k?.length&&snap.under?.gems?k.reduce((sum,key)=>sum+(+bag[key]||0),0):null;
      const types=k.map(t=>type406[t.split(':')[0]]||'').filter(Boolean).join('或');
      lines.push(describe((x.gemUsers.length>1?nm(m)+' · ':'')+types+(tier||'')+'宝石',need,available));
      if(available!=null&&C.reserveRanks){
        const paid=C.reserveRanks(m,bag);
        if(paid.missing)for(const key of k)bag[key]=0;
      }
    }
  }
  return lines;
}
const type406={normal:'一般',fighting:'格斗',flying:'飞行',poison:'毒',ground:'地面',rock:'岩石',bug:'虫',ghost:'幽灵',steel:'钢',fire:'火',water:'水',grass:'草',electric:'电',psychic:'超能力',ice:'冰',dragon:'龙',dark:'恶',fairy:'妖精'};
function input406(recipe){
  if(!recipe)return '';
  const list=[];
  for(const [k,v] of Object.entries(recipe)){
    if(!v)continue;
    if(k==='unknownXp'||k==='unknownTaste'){list.push(v);continue}
    list.push((k==='gems'?'宝石':items[k]||k)+' ×'+v);
  }
  return list.length?'投入　'+list.join(' · '):'已经练满';
}
function screen(box,res,job,api){
  const {name,portrait,picks,run,stop,inspect,accurate,cacheHit}=api;
  const candy=res.kind==='candy',unit=candy?'层':'档',gate=accurate?.gate??res.gate,now=accurate?.rows?.[0]||res.now,world=res.reference;
  const measured=(x)=>{
    if(!candy||!accurate||!x?.after)return x;
    const row=accurate.rows.find(q=>q.keys&&q.keys.join()===x.keys?.join());
    if(!row)return x;
    return {...x,baseline:now,after:{...row,n:accurate.n,gate:accurate.gate,gain:row.score-now.score,screen:false},improves:row.improves,paid:row.improves&&!x.modeled};
  };
  const nm=m=>(m.s?'✨':'普通 ')+name(m.i),names=keys=>keys.map(k=>nm(labelKey(k))).join('、');
  const legal=candy?G.PCF?.legal:G.PCB?.legal;
  const change=x=>changes406(x.baseline?.team,x.after?.team,x.keys,nm,legal);
  const issue=x=>conflict406(x.keys,candy?6:10,legal,nm);
  const outLabel=r=>candy?'平均每次 '+payout(r.delta):'共 '+r.n+' 场 · '+blocTotal406(r,tastes[job.taste].split(' / ')[0]);
  function stockDetail(el,x){
    if(!x.input||x.modeled)return;
    const list=add(el,'',soft);
    const paint=()=>{
      if(!el.open)return;
      list.replaceChildren();
      for(const line of stock406(x,api.snap?.()||job.snap,G.PCC,nm))add(list,line,soft);
    };
    el.addEventListener('toggle',paint);paint();
  }
  const reward=r=>candy?Object.entries(r.pay||{}).map(([k,v])=>items[k]+' '+fmt(v)).join(' · '):tastes[job.taste].split(' / ')[0]+' '+fmt(r.got)+' · 彩虹 '+fmt(r.rb);
  const cross=r=>r.screen?'还在算':r.hits+'/'+r.n+' 次达到 '+(r.gate??gate)+unit;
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
  const prior=box.scrollTop;
  const openRows=new Set([...box.querySelectorAll('[data-row403] details[open]')].map(x=>x.closest('[data-row403]').dataset.row403));
  box.replaceChildren();box.dataset.graduate403='loaded';
  box.dataset.samples405=String(accurate?.n||0);
  box.style.background='linear-gradient(155deg,#19273d 0%,#101927 480px)';
  box.style.color='#eef5ff';box.style.padding='9px';box.style.border='1px solid #33435f';
  box.style.fontSize='13px';box.style.borderRadius='14px';box.style.lineHeight='1.42';box.style.fontVariantNumeric='tabular-nums';
  const css=document.createElement('style');css.textContent=`
    [data-graduate403] summary{list-style:none;display:flex;align-items:center;gap:5px;min-height:28px}
    [data-graduate403] summary::-webkit-details-marker{display:none}
    [data-graduate403] summary:after{content:'＋';margin-left:auto;font-size:15px;font-weight:500;color:#93abc6}
    [data-graduate403] details[open]>summary:after{content:'−'}
    [data-row403]:has(input:checked){border-color:#52b4ad!important;background:#173d47!important}
    [data-row403] input{cursor:pointer}
    [data-row403] summary{font-size:12px!important;color:#aec7e4!important;min-height:22px;padding:0!important;font-weight:500!important}
    [data-row403]>details{padding:0;border:none;margin-top:3px}
    [data-grad-list405]{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,323px),1fr));gap:6px;align-items:start}
    [data-graduate403] button:focus-visible,[data-graduate403] summary:focus-visible{outline:2px solid #a4eee5;outline-offset:1px}
    [data-graduate403] [data-gain405]{white-space:nowrap;min-width:fit-content}
    [data-graduate403] [data-controls405]{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin:5px 0}
    [data-graduate403] [data-controls405] button{font-size:12px!important}
    [data-graduate403] [data-status403]{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px;margin:5px 0}
    [data-graduate403] [data-status403]:empty{display:none}
    [data-graduate403] [data-status403] button{font-size:12px!important}
    @media(min-width:700px){[data-graduate403]{padding:14px!important}[data-graduate403] [data-row403]{padding:10px 12px!important}}
  `;box.append(css);
  const top=add(box,'','display:flex;align-items:center;gap:9px;margin:0 0 6px');
  const heading=candy?'糖果工厂 · '+(G.PCF?.ZH?.[job.arg]||job.arg)+'系':name(+job.arg)+' · '+tastes[job.taste].split(' / ')[0];
  if(!candy)chip(top,{i:+job.arg,s:0},42);
  else if(now?.team?.length)chip(top,now.team[0],42);
  const head=add(top,'',space);
  head.style.flex='1';
  add(head,(candy?'':'方块 · ')+heading,'font-size:16px;font-weight:800;line-height:1.35');
  const time=new Date(job.snap.lastTick||job.snap.readAt||Date.now()).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  add(head,time+' 北京'+(cacheHit?' · 已算过':''),soft);
  add(top,'剩 '+job.left+' 次','color:#9be5d6;border-radius:8px;border:1px solid #33605f;padding:4px 7px;background:#15333c;font-weight:700;flex-shrink:0');
  if(!now){add(box,res.unavailable?'暂时没人能上场。':'今天的次数用完了。',warn);return}
  const immediate=best406(res.rows);
  const tested=accurate?.rows?.slice(1)||[];
  const sorted=xs=>xs.sort((a,b)=>b.reward-a.reward||b.score-a.score);
  const gains=sorted(tested.filter(x=>x.improves));
  const winner=best406(gains,true);
  const future=gains.find(x=>x.modeled);
  const title=x=>names(x.keys).replaceAll('✨','异色 ');
  const combo=!candy&&best406([res.chosen,...res.joint,...res.route].filter(x=>x?.keys?.length>1)
    .sort((a,b)=>b.after?.reward-a.after?.reward||a.keys.length-b.keys.length));
  const leader=immediate||combo;
  const front=winner||future;
  const advice=!accurate?'正在比较练满后的奖励':!front?'这批练满后没有多拿糖':
    (accurate.n<32?'初算 · ':!front.stable?'小幅变化 · ':'')+(front.modeled?'未拥有 · ':'')+title(front);
  const first=res.previous;
  const free=!candy&&first&&!first.screen&&(now.got+now.rb>first.got+first.rb);
  const msg=candy?advice:gate>now.cap?'已到最高奖励档':leader?(immediate?'单练 ':'合练 ')+title(leader):free?'换队就够了，不用练':'这批练满后方块没增加';
  const hero=add(box,'',space+'padding:9px 10px;background:#101d2d;border:1px solid #30445b;border-radius:11px;margin:5px 0');
  const metrics=add(hero,'','display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:8px');
  for(const [k,v,tint] of [['现在平均',candy&&!accurate?'计算中':fmt(now.score),'#f8fcff'],[candy?'下一档':'目标档',gate>now.cap?'已满':gate,'#ffdb78'],[candy?'满配估算':'全图鉴参考',fmt(world.score),'#a7d3ff']]){
    const cell=add(metrics,'','text-align:center;min-width:0');add(cell,k,soft+';font-size:12px');
    const value=add(cell,String(v),'font:750 clamp(17px,4vw,23px)/1.4 system-ui;font-variant-numeric:tabular-nums;color:'+tint);
    if(v!=='已满'&&v!=='计算中')add(value,' '+unit,'font:500 12px system-ui','span');
  }
  const track=add(hero,'','height:6px;background:#2d405b;border-radius:6px;margin:6px 0 12px;overflow:hidden');
  add(track,'','height:100%;border-radius:6px;background:linear-gradient(90deg,#5eaff9,#62e3c0);width:'+Math.max(0,Math.min(100,100*(1-(gate-now.score)/(candy?5:1))))+'%');
  add(hero,msg,strong+';font-size:15px;margin-bottom:2px');
  if(!candy){
    const tint=tastes[job.taste].split(' / ')[0];
    if(leader){
      add(hero,blocHeadline406(leader,tint),strong);
      const rounds=rounds406(leader.baseline,leader.after,job.used);
      if(rounds)add(hero,rounds,soft);
    }else if(free){
      const delta=blocTotal406({reward:now.got-first.got,rainbow:now.rb-first.rb,n:now.n},tint);
      add(hero,rounds406(first,now,job.used),strong);
      add(hero,'比原队多拿　'+delta+' · 再练没有多拿',soft);
    }else add(hero,(gate>now.cap?'已到顶':cross(now))+' · 最高 '+now.cap+' 档',soft);
    add(hero,'现在平均每场 '+reward(now),soft);
  }else if(accurate){
    const pick=winner||future;
    if(pick){
      add(hero,'平均 '+fmt(now.score)+' → '+fmt(pick.score)+' 层（'+signed(pick.gain)+'）',strong);
      add(hero,'每次 '+payout(pick.delta),strong);
      add(hero,'过 '+gate+' 层 '+now.hits+'/'+accurate.n+' → '+pick.hits+'/'+accurate.n,soft);
    }else add(hero,'过 '+gate+' 层 '+now.hits+'/'+accurate.n+' 次',soft);
    add(hero,'现在平均每次 '+reward(now),soft);
  }
  const player=fold(box,'不花糖换队'+(res.previous?.team?.length&&(!candy||accurate?.prior)?' · '+fmt(accurate?.prior?.score??res.previous.score)+' → '+fmt(now.score)+' '+unit:' · 查看阵容'));
  if(first?.team&&first.team.length!==now.team.length)add(player,'原队 '+first.team.length+' 只可用，新队 '+now.team.length+' 只。',soft);
  strip(player,now.team);
  if(candy)add(player,'这里只换人，不用喂糖。',soft);
  if(!candy)add(player,'按顺序编队。当天出战次数和成员顺序都会影响结果。',soft);
  function result(el,x,more=false){
    if(!x?.after){add(el,(x&&issue(x))||'没有能让所选成员一起上场的队。',warn);return}
    const r=x.after;
    if(candy&&r.screen){add(el,'还在算…',soft);return}
    if(!x.modeled&&x.input)add(el,input406(x.input),soft);
    if(change(x))add(el,change(x),'color:#daeaff;font-size:13px');
    add(el,(candy?'平均 ':'')+fmt(x.baseline.score)+' → '+fmt(r.score)+unit+'（'+signed(r.gain)+'） · 每次 '+difference(r),x.paid&&!x.modeled?strong:'color:#ebf5ff');
    if(!candy||!r.screen)add(el,(x.modeled?'模拟 · ':'')+(gate>r.cap?'已封顶':cross(r))+(x.modeled?' · 获取后需要重算':''),soft);
    if(candy&&r.ownGain!=null&&Math.abs(r.ownGain-r.gain)>.001)add(el,'同一队练前 → 练后 '+fmt(r.ownScore)+' → '+fmt(r.score)+'（'+signed(r.ownGain)+' 层）',soft);
    if(!x.paid&&!x.modeled&&!r.screen&&candy&&!x.improves)add(el,'现在这队拿的糖更多或一样多。',soft);
    if(!candy&&!x.modeled&&rounds406(x.baseline,r,job.used))add(el,rounds406(x.baseline,r,job.used),soft);
    if(more){
      const t=fold(el,'上场顺序与替换');
      stockDetail(t,x);strip(t,r.team);
    }
  }
  const controls=add(box);controls.dataset.controls405='';
  const cta=button(controls,'',()=>run([...picks],false));
  const status=add(box,'',soft);status.dataset.status403='1';
  const update=()=>{cta.textContent=picks.size?'合练 '+picks.size+' 只':'勾选后合练';cta.disabled=!picks.size;cta.style.opacity=picks.size?'1':'.65'};
  const checks=[];
  const select=(el,x,text)=>{
    const line=add(el,'',space+'display:flex;gap:7px;align-items:center;cursor:pointer;font-weight:700;padding:2px 0;min-height:44px','label');
    const cb=document.createElement('input');cb.type='checkbox';cb.checked=picks.has(x.key);cb.dataset.key403=x.key;
    cb.style.cssText='flex:0 0 auto;width:21px;height:21px;margin:0 2px 0 0;accent-color:#46c4ae;cursor:pointer';
    checks.push(cb);chip(line,x,42);
    const meta=add(line,'','flex:1;min-width:0','span');
    add(meta,text.replace('✨','异色 '),'font-size:14px;line-height:1.45;font-weight:750;display:block;color:#f0f6ff','span');
    const state=x.now?'Lv.'+x.now.l+' · '+x.now.r+' 阶':'未拥有';
    add(meta,state+(x.ready?' · 已练满':x.after?' · '+tastes[x.plus].split(' / ')[0]+' '+fmt(x.level)+' → 25':''),soft+';display:block;font-weight:500','span');
    if(x.after)add(line,candy&&x.after.screen?'还在算':candy&&Math.abs(x.after.gain)<1e-8?'持平':signed(x.after.gain)+' '+unit,'font-weight:700;font-size:13px;font-variant-numeric:tabular-nums;color:'+(x.after.gain>0?'#7de8c4':'#b6c6db'),'span');
    if(x.after)line.lastElementChild.dataset.gain405='';
    line.append(cb);
    cb.onchange=()=>{
      if(cb.checked)picks.add(x.key);else picks.delete(x.key);
      for(const node of checks)node.checked=picks.has(node.dataset.key403);update();
    };
  };
  update();button(controls,'清空',()=>{picks.clear();checks.forEach(cb=>cb.checked=false);update()});
  if(candy&&!accurate)button(controls,'开始模拟',()=>inspect(status)).dataset.start405='1';
  button(controls,'重新计算',()=>run([...picks],true));
  if(res.chosen){
    const chosen=add(box,'',rowCSS);chosen.dataset.combo403='1';add(chosen,'所选合练 · '+names(res.chosen.keys),strong);
    strip(chosen,res.chosen.keys.map(labelKey),false);result(chosen,measured(res.chosen),true);
    if(candy&&res.chosen.after&&!accurate)add(chosen,'正在模拟这几只一起上场的结果。',soft);
  }
  if(accurate)api.showExact(status,accurate);
  const compares=res.rows.map(measured);

  const show=accurate?compares.filter(x=>x.after&&!x.after.screen&&x.improves).sort((a,b)=>b.after.reward-a.after.reward||b.after.score-a.after.score):candy?compares:compares.filter(x=>x.paid);
  if(!candy){
    const other=compares.filter(x=>!show.includes(x));
    if(other.length){
      const hidden=fold(box,'奖励没增加 · '+other.length+' 只',other.some(x=>openRows.has(x.key)||picks.has(x.key))||!show.length);
      hidden.dataset.unchanged406='';
    }
  }
  const grid=node=>{const list=add(node);list.dataset.gradList405='';return list};
  const solo=show.length?grid(fold(box,candy&&!accurate?'正在模拟 · '+res.rows.length+' 只':(candy?'今天练谁':'练满能多打多少')+' · '+show.length+' 只',true)):null;

  if(!res.rows.length)add(box,'这批都练满了，或正在派遣。',soft);
  function option(list,x,i){
    const el=add(list,'',space+'background:#1a2940;border:1px solid #304561;padding:5px 9px;border-radius:11px;');el.dataset.row403=x.key;
    x=measured(x);
    select(el,x,(i+1)+'. '+nm(x));
    const r=x.after;
    if(r&&!r.screen){
      add(el,x.modeled?'平均每次 '+difference(r):outLabel(r),x.paid||x.improves?strong+';font-size:12px;line-height:1.5':soft);
    }
    if(!r&&x.reason==='conflict')add(el,issue(x)||'不能同队',warn);
    if(r&&!r.screen&&change(x))add(el,change(x),'color:#daeaff;font-size:13px');
    if(!x.modeled&&x.input)add(el,input406(x.input),soft);
    const costs=fold(el,r&&!r.screen?fmt(x.baseline.score)+' → '+fmt(r.score)+unit+' · 阵容与练法':'阵容与练法',openRows.has(x.key));
    add(costs,'练到 100 级 5 阶 · '+tastes[x.plus]+' 25 · 减'+tastes[x.minus].split(' / ')[1],soft);
    if(x.now&&x.h&&x.h!==x.minus)add(costs,'需要重抽口味',warn);
    if(x.input?.['exp-candy-big']||x.input?.['exp-candy-xl'])add(costs,'经验按每阶用特大糖和 XL 糖升满计算。',soft);
    if(r&&!r.screen){
      add(costs,cross(r)+(x.modeled?' · 获得后请重算':''),soft);
      if(r.ownGain!=null&&Math.abs(r.ownGain-r.gain)>.001)add(costs,'同队单练 '+signed(r.ownGain)+' 层，比现在这队 '+signed(r.gain)+' 层。',soft);
      if(!candy&&!x.modeled&&rounds406(x.baseline,r,job.used))add(costs,rounds406(x.baseline,r,job.used),soft);
    }
    if(x.modeled&&x.where)add(costs,x.where,soft);
    stockDetail(costs,x);
    if(x.after)strip(costs,x.after.team);
    if(x.reuse?.length)add(costs,'这套口味还能用在 '+x.reuse.join('、')+'。',strong);
  }
  show.forEach((x,i)=>option(solo,x,i));
  const unchanged=box.querySelector('[data-unchanged406]');
  if(unchanged){
    if(solo)box.append(unchanged);
    const list=grid(unchanged);compares.filter(x=>!show.includes(x)).forEach((x,i)=>option(list,x,i));
  }
  if(accurate){
    const missing=(res.forecasts||[]).map(measured).filter(x=>x.after&&!x.after.screen&&x.improves)
      .sort((a,b)=>b.after.reward-a.after.reward||b.after.score-a.after.score);
    if(missing.length){
      const catchList=grid(fold(box,'抓到再练 · '+missing.length+' 只',true));
      missing.forEach((x,i)=>option(catchList,x,i));
    }
    const skipped=compares.filter(x=>!show.includes(x)).concat((res.forecasts||[]).map(measured).filter(x=>!missing.some(y=>y.key===x.key)));
    if(skipped.length){
      const hidden=fold(box,'练了没多拿糖 · '+skipped.length+' 只',skipped.some(x=>openRows.has(x.key)||picks.has(x.key)));
      const list=grid(hidden);skipped.forEach((x,i)=>option(list,x,i));
    }
  }
  if(res.alternates?.length){
    const more=fold(box,(candy?'备选 · 勾选后再算 ':'更多对比 · ')+res.alternates.length+' 只');
    const expand=()=>{if(more.open){
      more.removeEventListener('toggle',expand);
      const list=grid(more);res.alternates.forEach((x,i)=>option(list,x,i+res.rows.length));
    }};
    more.addEventListener('toggle',expand);
  }
  const joint=fold(box,candy?'一起练两到四只':'前 1 至 4 名一起练');
  if(!res.joint.length)add(joint,'没有可合练的成员。',soft);
  for(const row of res.joint){
    const el=add(joint,'',rowCSS);strip(el,row.keys.map(labelKey),false);add(el,names(row.keys),strong);result(el,measured(row),true);
  }
  const route=fold(box,'每轮练两只');
  add(route,'下面每一轮都算上前面练好的。下次遇到同一活动，再看当天的奖励。',soft);
  if(!res.route.length)add(route,'这队已经练好了。',strong);
  for(const [i,row] of res.route.entries()){
    const el=add(route,'',rowCSS);add(el,'第 '+(i+1)+' 轮　'+names(row.add),strong);strip(el,row.add.map(labelKey),false);result(el,measured(row),true);
  }
  const ref=fold(box,'全图鉴选队 · '+res.sources.length+' 只');
  add(ref,'按图鉴集齐、全队练满来算。只试了部分队伍，可能还有更强的。',soft);
  add(ref,'每次 '+reward(world)+' · '+(candy?'估算':cross(world))+' · 仅供长期参考',soft);
  team(ref,'参考队上场顺序',world.team);
  for(const [idx,x]of res.sources.entries()){
    const el=add(ref,'',rowCSS);select(el,x,(idx+1)+'. '+nm(x));
    const have=x.now?(x.can?'已有':'暂时占用')+' · '+x.now.l+' 级 '+x.now.r+' 阶'+(x.ready?' · 已练满':''):'未拥有';
    add(el,have+' · '+tastes[x.plus]+' '+fmt(x.level)+' / 25',soft);
    if(!x.now)add(el,x.where,soft);else if(!x.can)add(el,'等派遣或占用结束后再核对。',warn);
    if(x.reuse?.length)add(el,'这套口味还能用在 '+x.reuse.join('、'),strong);
  }

  if(prior)box.scrollTop=prior;
}
function controller(makeWorker,url,name,portrait){
  const store=(G.browser||G.chrome)?.storage?.local;
  const cache=new Map(),picks=new Set();
  let context,serial=0,worker,timer,el,summary,activeKey='',latest,exact,storedKey='',hadCache=false;
  function cancel(){serial++;clearTimeout(timer);worker?.terminate();worker=null;if(el)delete el.dataset.comparing405}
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
    add(status,'每队模拟 '+data.n+' 次',soft);
    if(data.n<32)button(status,'再模拟 20 次',()=>inspect(status,32));
    else add(status,'实战会有波动',soft);
  }
  function auto405(){
    if(context.kind==='candy'&&latest?.now&&!exact&&!worker&&el?.isConnected){
      inspect(el.querySelector('[data-status403]'));
    }
  }
  function paint(){
    if(!latest||!el?.isConnected)return;
    screen(el,latest,context,{snap:()=>context?.snap,name,portrait,picks,run,stop,inspect,showExact,accurate:exact,cacheHit:hadCache});
    if(summary)summary.textContent=latest.now?'今日培养 · 当前 '+(latest.kind==='candy'&&!exact?'还在算':fmt(exact?.rows?.[0]?.score??latest.now.score))+(latest.kind==='bloc'?' 档':' 层')+' · 展开对比':'查看今日培养';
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
    add(el,keys.length?'正在试这几只一起上场…':'正在配队…',soft);
    button(el,'停止计算',()=>fail(id,'已停止'));
    if(!force){
      let hit=cache.get(storedKey);
      if(!hit&&store&&PCP.ugOwner(job.snap))try{hit=(await store.get(slot))?.[slot]}catch{}
      if(!current(id))return;
      if(hit?.key===storedKey&&hit?.res?.kind===job.kind){
        latest=hit.res;exact=hit.exact;hadCache=true;paint();
        if(job.kind==='bloc')writeProof(latest.now);
        else if(exact?.n>=32)writeProof(exact.rows[0],exact.n);
        auto405();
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
        latest=data.res;memo();paint();auto405();
        if(job.kind==='bloc')writeProof(latest.now);
      };
      w.postMessage({...job,base:url,graduate403:true,picks:keys,deep:force});
    }catch{fail(id,'当前无法启动培养模拟。')}
  }
  async function inspect(status,n=12){
    const job=context,r=latest;
    if(!status||!r||r.kind!=='candy'||!r.now||worker)return;
    if(exact?.n>=n){showExact(status,exact);return}
    cancel();const id=serial;
    const snap=job.snap,plan=G.PCGraduate.compare405(r,snap,n),targets=plan.targets;
    if(!plan.before.size){status.textContent='当前可用成员不足六只。';return}
    status.replaceChildren();const stat=add(status,'正在准备模拟…');
    el.dataset.comparing405=String(n);
    const start=el.querySelector('[data-start405]');if(start)start.remove();
    const abort=text=>{
      if(!current(id))return;
      cancel();delete el.dataset.comparing405;status.textContent=text;
      button(status,'继续模拟',()=>inspect(status,n));
    };
    button(status,'停止模拟',()=>abort('已停止，保留已结算的进度。'));
    let j=0,resume404,w;
    const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>abort('模拟暂停，下次接着算。'),90000)};
    try{
      const checkpoints=targets.map(t=>PCF.replay404(snap,t.team,job.day,job.arg,n,store));
      if(store?.get){
        try{
          const saved=await store.get(checkpoints.filter(Boolean).map(x=>x.name));
          for(const record of checkpoints)record?.load(saved);
        }catch{}
      }
      if(!current(id))return;
      const label=count=>'模拟 '+(j+1)+' / '+targets.length+' 组 · '+count+' / '+n+' 次';
      function settle(data){
        const cur=targets[j],result=PCF.settle314(cur.team,data,n);
        if(!result)return false;
        resume404?.record(data);
        Object.assign(cur,{score:result.avg,floors:result.floors,pay:G.PCGraduate.candyPay(PCF,result.floors),reward:result.payout.mean});
        j++;return true;
      }
      async function next(){
        if(!current(id))return;
        while(j<targets.length){
          resume404=checkpoints[j];
          if(resume404?.count!==n)break;
          if(!settle(resume404.prefix))return abort('存档对照失效，未采用这批结果。');
        }
        if(j===targets.length){
          clearTimeout(timer);w?.terminate();worker=null;
          const result=plan.finish();
          if(!result)return abort('未能核实完整结算。');
          delete el.dataset.comparing405;exact=result;
          if(n>=32)writeProof(exact.rows[0],n);
          memo();paint();return;
        }
        arm();stat.textContent=label(resume404?.count||0);
        if(!w){
          w=await makeWorker('candy-worker.js');
          if(!current(id)){w.terminate();return}
          worker=w;
          w.onerror=w.onmessageerror=()=>abort('复核中断，未采用不完整结果。');
          w.onmessage=({data})=>{
            if(!current(id))return;
            if(data.partial){resume404?.record(data);arm();stat.textContent=label(data.n);return}
            if(!settle(data))return abort('逐趟奖励与游戏结算未对上，已停止推荐。');
            next().catch(()=>abort('本次对照未完成。'));
          };
        }
        const story=snap.story||{},mons=targets[j].team.map(({u,i,l,r,s,taste,b})=>({u,i,l,r,s,taste,b,x:0}));
        w.postMessage({experiment:{mode:'candy',day:job.day,type:job.arg,native224:true,paired403:n,prefix404:resume404?.prefix,floors313:true,mons,team:mons.map(m=>m.u),
          seed:snap.seed,chapter:story.chapter||0,unlocked:story.unlocked||0,badges:story.badges||[],autoSwitch:snap.autoSwitch!==false,
          dexCaught:snap.dexCaught||[],dexShiny:snap.dexShiny||[],buddy:snap.buddy,items:{},wildN:0,buffs:{},roam:{at:{},caught:[]}}});
      }
      await next();
    }catch{abort('无法载入完整战斗。')}
  }
  function mount(node,job,head,plans){
    const key=signature(job);
    // A picker result is optional input for the next comparison. Its arrival must
    // never remount a live comparison or reset the active progress indicator.
    const prior=plans?.[plans?.['last|'+job.kind+'|'+job.arg]?.key]?.res;
    if(prior?.eventSignature===PCP.eventSignature(job.snap,job.kind)&&!prior.preview314&&
        (job.kind==='candy'?prior.type===job.arg:prior.taste===job.taste&&prior.attempt===job.used+1))job.team=prior.team;
    if(activeKey===key&&el===node){context=job;summary=head;return}
    stop();context=job;summary=head;el=node;activeKey=key;
    node.style.maxHeight=head?'65vh':'none';node.style.overflow=head?'auto':'visible';
    if(head)head.textContent='今日培养 · 正在比较奖励';
    run();
  }
  return {mount,stop};
}
G.PCGraduateView={controller,signature,best406,rounds406,blocHeadline406,changes406,conflict406,input406,stock406};
})(globalThis);
