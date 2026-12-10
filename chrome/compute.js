/* 重计算（地下、首领、练级队列）：不碰界面。可在后台（扩展后台）、Web Worker 或页面里运行。
   只读：输入是存档的副本和攻略数据，输出是纯数据。结果按「输入指纹」缓存，输入没变就不重算。 */
(function(G){
'use strict';
const J={};let D=null;const C=()=>G.PCC;
const BIOME={flooded:'水淹',volcanic:'火山',crystal:'水晶',dark:'幽暗',ancient:'远古',galleries:'长廊'};
J.setData=d=>{D=d;C().setData(d)};
function hash(s){let a=0x811c9dc5,b=0x9e3779b1;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b+c,2246822519);b^=b>>>13}return (a>>>0).toString(36)+(b>>>0).toString(36)}
const mk=m=>m.u+','+m.i+','+m.l+','+m.r+','+(m.s?1:0)+(m.taste?','+JSON.stringify(m.taste.up||{})+(m.taste.h||''):'');
const shKey=SH=>Object.entries(SH.reg).map(([k,r])=>k+r.step).join('');
function ownedBest(snap,SH){const o={};for(const m of snap.mons){const s=C().statMult(m,SH);if(!o[m.i]||s>o[m.i]._s){m._s=s;o[m.i]=m}}return o}
const nm=id=>(D.species.sp[id]&&D.species.sp[id].n)||('#'+id);
// 版本指纹：游戏版本 + 游戏包 + 本扩展版本（算法一变就整体作废）
J.verOf=(meta,codeVer)=>[(meta&&meta.game&&meta.game.version)||'',(meta&&meta.game&&meta.game.bundle)||'',codeVer||''].join('|');
// ---- 任务清单（总览/后台预算用）----
J.bossJobs=g=>{const BR=C().BOSSRULE;const out=[];const dr=g.dailyRaids,today=(dr&&dr.days[dr.latest])||{};
  for(const id of Object.values(today))out.push({k:'boss',bid:+id,size:6,rule:BR.plain});
  for(const b of g.megaRaids||[])out.push({k:'boss',bid:+b.foe,size:6,rule:BR.mega});
  for(const id of Object.keys(g.legends||{}))out.push({k:'boss',bid:+id,size:6,rule:BR.legend});
  for(const b of (g.bloc&&g.bloc.bosses)||[])out.push({k:'boss',bid:+b.id,size:10,rule:BR.plain});
  if(g.world&&g.world.boss!=null)out.push({k:'boss',bid:+g.world.boss,size:6,rule:BR.plain});return out};
J.allJobs=(snap,guides)=>{const out=C().ugBiomes().map(b=>({k:'ug',b}));out.push({k:'ugday'});
  for(const s of (snap.under&&snap.under.slots)||[])if(s&&s.mons&&s.mons.length)out.push({k:'cur',theme:s.theme,uids:s.mons});
  out.push({k:'lv',goal:'ug:all'});return out.concat(J.bossJobs(guides))};
// ---- 指纹（只算很便宜的东西）----
J.keyOf=(job,snap,SH,ver)=>{const base=ver+'|'+shKey(SH);
  if(job.k==='ug')return 'ug|'+job.b+'|'+hash(C().ugPool(job.b,snap.mons,SH).map(mk).join(';')+base);
  if(job.k==='ugday')return 'ugday|'+hash(C().ugBiomes().map(b=>C().ugPool(b,snap.mons,SH).map(mk).join(';')).join('|')+Object.keys((snap.under&&snap.under.used)||{}).sort().join(',')+base);
  if(job.k==='cur')return 'cur|'+job.theme+'|'+hash(job.uids.map(u=>{const m=snap.mons.find(x=>x.u===u);return m?mk(m):u}).join(';')+base);
  if(job.k==='boss')return 'boss|'+job.bid+'|'+job.size+'|'+hash(JSON.stringify(job.rule||{})+Object.values(ownedBest(snap,SH)).map(mk).sort().join(';')+base);
  if(job.k==='lv')return 'lv|'+job.goal+'|'+hash(snap.mons.map(mk).sort().join(';')+base);
  return job.k+'|'+hash(JSON.stringify(job)+base)};
J.tagOf=job=>job.k==='ug'?'ug|'+job.b:job.k==='cur'?'cur|'+job.theme+'|'+job.uids.length:job.k==='boss'?'boss|'+job.bid+'|'+job.size:job.k==='ugday'?'ugday':'lv|'+job.goal;
// ---- 真正的计算 ----
const memo=new Map();
function ugBestMemo(b,snap,SH,key){if(key&&memo.has(key))return memo.get(key);const r=C().ugBest(b,snap.mons,SH,100);if(key){if(memo.size>12)memo.clear();memo.set(key,r)}return r}
function upgrades(b,team,all,SH){const Cc=C(),R=Cc.BOSSRULE.ug;const dep=t=>Cc.ugDepth(b,t,SH,100,200,5);const base=dep(team),out=[];
  const push=(kind,m,t,d,x)=>{if(d>0.3)out.push({kind,gu:m.u,i:m.i,t,d,...x})};
  team.forEach((m,i)=>{const rep=x=>team.map((y,j)=>j===i?x:y);
    if(m.r<5)push('rank',m,`${nm(m.i)} 升到 ${m.r+1} 阶`,dep(rep({...m,_o:{rank:m.r+1}}))-base,{to:m.r+1});
    if(m.l<100)push('level',m,`${nm(m.i)} 练到 100 级`,dep(rep({...m,_o:{level:100}}))-base);
    const t=Cc.tasteOf(m);if(t&&t.left>0&&t.ratio>1.002&&(t.stat==='atk'||t.stat==='spa'))push('taste',m,`${nm(m.i)} 口味糖再喂 ${t.left} 颗`,dep(rep({...m,_o:{...(m._o||{}),cm:1/t.ratio}}))-base,{left:t.left});
    if(!m.s){const sm=all.find(x=>x.i===m.i&&x.s&&x.u!==m.u);
      if(sm)push('shiny',sm,`${nm(m.i)} 换成你已有的异色`,dep(rep(sm))-base,{out:m.u});
      else push('shinyWish',m,`要是有同样等级阶数的异色 ${nm(m.i)}`,dep(rep({...m,s:1}))-base,{hypo:1})}});
  const pool=Cc.ugPool(b,all,SH,12).filter(p=>!team.some(t=>t.u===p.u)).slice(0,8);
  for(const p of pool){let bd=-1e9,slot=0;for(let i=0;i<3;i++){const t=team.slice();t[i]=p;if(!Cc.teamLegal(t,R))continue;const v=Cc.ugDepth(b,t,SH,100,150,5)-base;if(v>bd){bd=v;slot=i}}
    if(bd>0.3)out.push({kind:'swap',gu:p.u,i:p.i,t:`换进 ${nm(p.i)}，换下 ${nm(team[slot].i)}`,d:bd,outi:team[slot].i})}
  const seen=new Set(),res=[];for(const o of out.sort((a,b)=>b.d-a.d)){const k=o.kind+o.gu;if(seen.has(k))continue;seen.add(k);res.push(o)}return res.slice(0,8)}
// 练级：把每只没满级的宝可梦「练到 100 级」后代入目标的那支队伍重新模拟，算它对目标的提升（首领：胜率；地下：多打几层）
// 练级：每只没满级的宝可梦，算「练到 100 级」和「升一阶」两种做法对所选目标的提升（首领：胜率；胜率已满时看每回合多打多少；地下：多打几层）
function levelCands(goal,snap,SH,key){const Cc=C(),all=snap.mons;const low=all.filter(m=>m.l<100||m.r<5);if(!low.length)return [];const out=[];
  const opts=m=>{const o=[];if(m.l<100)o.push(['level',{...m,_o:{...(m._o||{}),level:100}}]);if(m.r<5)o.push(['rank',{...m,_o:{...(m._o||{}),rank:m.r+1}}]);return o};
  if(goal.startsWith('ug:')){const bs=goal==='ug:all'?Cc.ugBiomes():[goal.slice(3)];const R=Cc.BOSSRULE.ug;
    const ctx=bs.map(b=>{const best=ugBestMemo(b,snap,SH,J.keyOf({k:'ug',b},snap,SH,J._ver));return best&&{b,team:best.team,base:Cc.ugDepth(b,best.team,SH,100,80,5)}}).filter(Boolean);
    for(const p of low){const res={};
      for(const [mode,pm] of opts(p)){let g=0;const why=[];
        for(const c of ctx){let bd=0;for(let i=0;i<3;i++){const t=c.team.slice();const k=t.findIndex(x=>x.u===p.u);if(k>=0&&k!==i)continue;t[i]=pm;if(!Cc.teamLegal(t,R))continue;bd=Math.max(bd,Cc.ugDepth(c.b,t,SH,100,80,5)-c.base)}
          if(bd>0.3){g+=bd;why.push(`${BIOME[c.b]} +${bd.toFixed(1)} 层`)}}
        res[mode]={g,why:why.join('、')}}
      const lv=res.level||{g:0},rk=res.rank||{g:0};const mode=rk.g>lv.g?'rank':'level';const best=mode==='rank'?rk:lv;
      out.push({u:p.u,g:best.g,kind:'ug',mode,why:best.why,to:mode==='rank'?p.r+1:100})}}
  else{const bid=+goal.slice(5);const kind=(D.boss.kind||{})[bid]||'legend';const R=Cc.BOSSRULE[kind]||Cc.BOSSRULE.legend;
    const plan=Cc.bossPlan(bid,Object.values(ownedBest(snap,SH)),SH,6,R);
    const base=plan?Cc.bossWin(bid,plan.team,SH,300):null;const bp=plan?Cc.bossPower(bid,plan.team,SH):0;
    for(const p of low){const res={};
      if(plan)for(const [mode,pm] of opts(p)){const team=plan.team;const k=team.findIndex(x=>x.u===p.u);
        const tries=k>=0?[team.map((x,j)=>j===k?pm:x)]:[...team.map((_,i)=>team.map((x,j)=>j===i?pm:x)),team.length<6?[...team,pm]:null].filter(Boolean);
        let dw=0,dp=0;for(const t of tries){if(!Cc.teamLegal(t,R))continue;const r=Cc.bossWin(bid,t,SH,300);const pp=Cc.bossPower(bid,t,SH);dw=Math.max(dw,r.win-base.win);dp=Math.max(dp,bp>0?(pp-bp)/bp:0)}
        res[mode]={dw,dp}}
      const lv=res.level||{dw:0,dp:0},rk=res.rank||{dw:0,dp:0};const score=x=>(x.dw>0.005?x.dw:0)+(x.dp>0?x.dp*0.01:0);
      const mode=score(rk)>score(lv)?'rank':'level';const best=mode==='rank'?rk:lv;
      out.push({u:p.u,g:score(best),kind:'boss',mode,dw:best.dw,dp:best.dp,w0:base?base.win:0,to:mode==='rank'?p.r+1:100,stable:base?base.win>=0.995:false})}}
  return out.sort((a,b)=>b.g-a.g)}
// 地下：今天的派出计划。游戏规则：每只宝可梦每天只能派一次（variants/live.js 约 1262212「Déjà parti aujourd'hui」；出发时记 used，约 1275934），
// 每天巴黎时间 0 点重置（约 1260031 时区 Europe/Paris，约 1260328 换日清空 used）= 北京时间 07:00（冬令时）；每天 8 趟起（UNDERGROUND.PER_DAY，约 750576），买的位置再加。
function ugDayPlan(snap,SH,cur,runs,usedToday){const Cc=C(),R=Cc.BOSSRULE.ug;const bs=Cc.ugBiomes();
  const used=new Set(usedToday||[]);const all=snap.mons.filter(m=>!used.has(m.u));
  const ctx=bs.map(b=>{const best=cur[b]||Cc.ugBest(b,all,SH,100);if(!best)return null;const dep=t=>Cc.ugDepth(b,t,SH,100,60,5);
    const pool=Cc.ugPool(b,all,SH,40);
    // 以最好队伍为起点，尝试换人爬山（合法队）
    let team=best.team.filter(m=>!used.has(m.u));while(team.length<3){const p=pool.find(x=>!team.some(t=>t.u===x.u)&&Cc.canAdd(team,x,R));if(!p)break;team.push(p)}
    if(team.length<3)return null;let bv=dep(team),imp=true,guard=0;
    while(imp&&guard++<3){imp=false;for(let s=0;s<3;s++)for(const p of pool){if(team.some(t=>t.u===p.u))continue;const t=team.slice();t[s]=p;if(!Cc.teamLegal(t,R))continue;const v=dep(t);if(v>bv+1e-9){team=t;bv=v;imp=true}}}
    return {b,team,v:bv,dep,pool}}).filter(Boolean);
  const plan=[];
  for(let k=0;k<runs&&ctx.length;k++){ctx.sort((a,b)=>b.v-a.v);const c=ctx[0];plan.push({b:c.b,team:c.team.map(m=>m.u),floor:Cc.ugDepth(c.b,c.team,SH,100,200,5)});
    for(const m of c.team)used.add(m.u);
    for(const x of ctx){x.pool=x.pool.filter(m=>!used.has(m.u));let team=[];for(const p of x.pool){if(team.length<3&&Cc.canAdd(team,p,R))team.push(p)}
      if(team.length<3){x.v=-1;continue}
      let bv=x.dep(team),imp=true,guard=0;while(imp&&guard++<3){imp=false;for(let s=0;s<3;s++)for(const p of x.pool){if(team.some(t=>t.u===p.u))continue;const t=team.slice();t[s]=p;if(!Cc.teamLegal(t,R))continue;const v=x.dep(t);if(v>bv+1e-9){team=t;bv=v;imp=true}}}
      x.team=team;x.v=bv}
    for(let q=ctx.length-1;q>=0;q--)if(ctx[q].v<0)ctx.splice(q,1)}
  return plan}
J.run=(job,snap,ver)=>{const Cc=C();J._ver=ver;const SH=Cc.shinyCtx(snap);
  if(job.k==='ug'){const key=J.keyOf(job,snap,SH,ver);const r=ugBestMemo(job.b,snap,SH,key);if(!r)return {none:1};
    return {floor:r.floor,team:r.team.map(m=>m.u),up:upgrades(job.b,r.team,snap.mons,SH)}}
  if(job.k==='cur'){const ms=job.uids.map(u=>snap.mons.find(m=>m.u===u)).filter(Boolean);return {d:Cc.ugDepth(job.theme,ms,SH)||0}}
  if(job.k==='boss'){const r=Cc.bossPlan(job.bid,Object.values(ownedBest(snap,SH)),SH,job.size,job.rule||{});if(!r)return {none:1};
    return {team:r.team.map(m=>m.u),win:r.win,dealt:r.dealt}}
  if(job.k==='lv')return {c:levelCands(job.goal,snap,SH)};
  if(job.k==='ugday'){const cur={};for(const b of Cc.ugBiomes()){const hit=null;const r=ugBestMemo(b,snap,SH,J.keyOf({k:'ug',b},snap,SH,ver));if(r)cur[b]=r}
    const perDay=8+(snap.under&&snap.under.extra||0);const runs=Math.max(0,perDay-((snap.under&&snap.under.sent)||0));
    return {plan:ugDayPlan(snap,SH,cur,Math.max(runs,0),Object.keys((snap.under&&snap.under.used)||{})),runs,perDay}}

  return {none:1}};
G.PCJ=J;
})(typeof window!=='undefined'?window:globalThis);
