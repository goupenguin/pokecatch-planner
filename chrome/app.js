/* 页面：读快照 → 算 → 显示。全程只读。 */
(function(){
'use strict';
const C=window.PCC,$=s=>document.querySelector(s);
const BJ=t=>t?new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false,month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
const esc0=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
// 攻略站数据里的巴黎时间说法一律换成北京时间（冬令时差 7 小时，夏令时差 6 小时）
const BJTXT=t=>String(t??'').replace(/巴黎时间的?周二全天/g,'北京时间周二 07:00 到周三 07:00').replace(/每周二巴黎时间/g,'每周北京时间周二 07:00').replace(/巴黎时间每周五 ?18:00/g,'北京时间每周六 01:00').replace(/按巴黎时间换日/g,'按北京时间 07:00 换日').replace(/巴黎时间/g,'北京时间（冬令时晚7小时）');
const esc=x=>esc0(BJTXT(x));
let D={},SNAP=null,SH=null,TAB='home';
async function loadData(){await (window.PCP_DATA_PROBE||Promise.resolve());const BASE=(window.PCP_DATA_BASE||'data/');const f=['meta','species','ug','boss','xp','mega','guides','dex','farm','taste','breed'];
  const got=await Promise.all(f.map(n=>fetch(BASE+n+'.json',{cache:'no-cache'}).then(r=>r.json())));f.forEach((n,i)=>D[n]=got[i]);C.setData(D)}
const nm=id=>(D.species.sp[id]&&D.species.sp[id].n)||('#'+id);
const BIOME={flooded:'水淹',volcanic:'火山',crystal:'水晶',dark:'幽暗',ancient:'远古',galleries:'长廊'};
const TYPEZ={normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'};
const GAME='https://pokecatch-online.app/assets/';
const sprUrl=(id,sh)=>GAME+'pokemon/'+(sh?'shiny/':'')+id+'.png';
const itemUrl=k=>GAME+'items/'+k+'.png';
const sprImg=(id,sh,cls)=>`<img class="spr${cls?' '+cls:''}" src="${sprUrl(id,sh)}" alt="" loading="lazy" decoding="async">`;
// 图片加载失败：异色图没有就退回普通图，还不行就隐藏（不影响布局）
document.addEventListener('error',e=>{const t=e.target;if(!t||t.tagName!=='IMG')return;if(t.src.includes('/shiny/')&&!t.dataset.fb){t.dataset.fb=1;t.src=t.src.replace('/shiny/','/')}else t.classList.add('x')},true);
function monTag(m,extra=''){if(!m)return '';const ex=String(extra||'').replace(/^\s*·\s*/,'');return `<span class="mon${m.s?' shiny':''}">${sprImg(m.i,m.s)}<span class="mt"><b class="mn">${esc(nm(m.i))}</b><span class="chips"><i class="ch lv">Lv<span class="px">${m.l}</span></i><i class="ch rk r${m.r}"><span class="px">${m.r}</span>阶</i>${m.s?'<i class="ch sh" title="异色">✨</i>':''}${ex?`<i class="ch ex">${esc(ex)}</i>`:''}</span></span></span>`}
function ownedBest(){const o={};for(const m of SNAP.mons){const k=m.i;const s=C.statMult(m,SH);if(!o[k]||s>o[k]._s){m._s=s;o[k]=m}}return o}
function guideTeam(ids,own){return '<div class="gteam">'+ids.map((id,i)=>{const m=own[id];return `<span class="slot ${m?'ok':'miss'}"><b>${i+1}</b>${sprImg(id,m&&m.s)}<span>${esc(nm(id))}${m?`<small>✓ ${m.l}级 ${m.r}阶${m.s?' ✨':''}</small>`:'<small>✗ 没有</small>'}</span></span>`}).join('')+'</div>'}
function ourTeam(list,fmt){return '<ol class="our">'+list.map((x,i)=>`<li><b>第${i+1}位</b> ${monTag(x.m||x)}${fmt?fmt(x):''}</li>`).join('')+'</ol>'}
const ago=min=>min<2?'刚刚':min<90?min+' 分钟前':min<60*48?Math.round(min/60)+' 小时前':Math.round(min/1440)+' 天前';
const cd=ms=>{if(ms<=0)return '正在进行';const m=Math.round(ms/60000);return m<60?`还有 ${m} 分钟`:`还有 ${Math.floor(m/60)} 小时 ${m%60} 分`};
function dailyTable(){const H=JSON.parse(localStorage.getItem('pcp-daily')||'{}');const ks=Object.keys(H).sort().slice(-7).reverse();if(!ks.length)return '';
  return `<section class="card"><h3>📅 每天进度（只存在这台设备上）</h3><table><tr><th>日期</th><th>宝可梦</th><th>异色</th><th>5阶</th><th>满级</th><th>超级石</th><th>图鉴</th><th>异色图鉴</th></tr>${ks.map(k=>{const x=H[k];return `<tr><td>${k.slice(5)}</td><td>${x.mons}</td><td>${x.shiny}</td><td>${x.r5}</td><td>${x.lv100}</td><td>${x.mega}</td><td>${x.dex}</td><td>${x.dexS}</td></tr>`}).join('')}</table></section>`}
// ---------- 总览 ----------
function home(){const M=D.meta;const sav=SNAP.lastTick;const age=sav?Math.round((Date.now()-sav)/60000):null;
  const shR=Object.entries(SH.reg).map(([k,r])=>`<tr><td>${r.zh}</td><td>${r.n}/${r.all}</td><td>+${Math.round(r.bonus*100)}%</td><td>${r.need?`再收 ${r.need} 种异色 → +${Math.round((r.step+1)*2)}%`:'已满 20%'}</td></tr>`).join('');
  const nextSh=[];for(const [k,r] of Object.entries(SH.reg)){if(!r.need)continue;const have=new Set((SNAP.dexShiny||[]).map(Number));const miss2=D.species.regions[k].ids.filter(id=>!have.has(id));
    const picks=miss2.map(id=>{const lc=(D.dex.loc[id]||[])[0];return {id,ch:lc?lc[0]:'',p:lc?lc[1]:0,w:lc?lc[2]:[]}}).sort((a,b)=>b.p-a.p).slice(0,r.need);
    nextSh.push(`<li><b>${r.zh}</b>再收 ${r.need} 种就到下一档：`+picks.map(x=>`${esc(nm(x.id))}${x.ch?`（${esc(x.ch)}${x.w.length?'·'+x.w.map(esc).join('/'):''} ${(x.p*100).toFixed(1)}%）`:''}`).join('、')+`</li>`)}
  const ch=(M.changes||[]).slice(0,5).map(c=>`<li>${esc(c.at)}：${c.items.map(esc).join('；')}</li>`).join('')||'<li>暂无</li>';
  const src=M.sources.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.ver||'')}</td><td>${esc(s.at||'—')}</td><td>${esc(s.use)}</td></tr>`).join('');
  return `<section class="card fresh"><div class="big">数据读取时间（北京时间）：<b>${BJ(SNAP.readAt)}</b></div>
  <div>存档里最后一次走动时间：<b>${BJ(sav)}</b>${age!=null?`（${ago(age)}）`:''}　来源：${esc(SNAP.src||'')}</div>
  ${age!=null&&age>30?'<div class="warn">这份存档已经超过半小时没更新了。如果你刚在别的设备上玩过，先在这台设备上让游戏同步一下云存档，再点「刷新」。</div>':''}
  <div class="sub">宝可梦 ${SNAP.mons.length} 只 · 异色 ${SNAP.mons.filter(m=>m.s).length} 只 · 超级石 普通 ${Object.keys(SNAP.mega.g).length} / 异色 ${Object.keys(SNAP.mega.s).length}</div></section>
  ${levelStrip()}
  ${berryCard()}
  ${dailyTable()}
  <section class="card"><h3>✨ 异色图鉴加成（游戏源码：自己的异色按所属地区异色图鉴每满10%加2%，最多20%）</h3><table><tr><th>地区</th><th>异色图鉴</th><th>现在加成</th><th>下一档</th></tr>${shR}</table><ul>${nextSh.join('')||'<li>各地区都已满档</li>'}</ul><p class="note">自己的异色：按所属地区异色图鉴每满10%加2%，最多20%（游戏源码）。抓哪个优先 = 该地区离下一档还差几只，优先列出现率高的普通野生种。</p></section>
  <section class="card"><h3>🆕 攻略数据和游戏的变化</h3><ul>${ch}</ul></section>
  <section class="card"><h3>📚 数据来源（上次更新，北京时间）</h3><table><tr><th>来源</th><th>版本</th><th>上次更新</th><th>用在哪</th></tr>${src}</table>
  <p class="note">游戏现在是 v${esc(M.game.version)}；攻略站有些表还是旧版本算的，下面凡是跟源码不一致的地方都标了「与网站差异」。</p></section>`}
// ---------- 首领 / 团体战 ----------
function bossBlock(title,bid,guideTeams,size=6,note='',rule={}){const own=ownedBest();const mons=Object.values(own);const r=C.bossTeam(bid,mons,SH,size,[],rule);
  const g=(guideTeams||[]).slice(0,3).map((t,i)=>`<div class="gl">攻略站第${i+1}名${t.win!=null?`（胜率 ${t.win}%）`:''}${t.tier?' · '+esc(t.tier):''}</div>${guideTeam(t.ids,own)}`).join('')||'<div class="gl">攻略站没有这只的队伍</div>';
  const fullOwned=(guideTeams||[]).find(t=>t.ids.every(id=>own[id]));
  return `<details class="card boss"><summary>${sprImg(bid,false)}<b>${esc(title)}</b> ${fullOwned?'<span class="pill ok">攻略队你都有</span>':''}</summary>
   <div class="cols"><div><h4>攻略站推荐</h4>${g}</div><div><h4>按你的宝可梦估算（Scorer 首领模型）</h4>${r&&r.team.length?ourTeam(r.team,x=>`<small> 输出 ${(x.off*100).toFixed(2)}%/回合</small>`)+`<div class="sub">估计 ${isFinite(r.rounds)?r.rounds.toFixed(1):'∞'} 回合打完（6只全员在场，顺序按输出排）</div>`:'<div class="sub">没有可用数据</div>'}</div></div>${note?`<p class="note">${note}</p>`:''}</details>`}
function bosses(){const G=D.guides;let h='';
  const dr=G.dailyRaids;const day=dr.latest;const today=dr.days[day]||{};
  h+=`<section class="card"><h3>🌟 今日异色团体战（${esc(day)}，每天北京时间 07:00 换新）</h3><p class="sub">数据来自攻略站的每日录入，上次更新 ${esc(dr.at)}</p></section>`;
  const RZ={kanto:'关都',johto:'城都',hoenn:'丰缘',sinnoh:'神奥',unova:'合众',kalos:'卡洛斯'};
  for(const [rg,id] of Object.entries(today))h+=bossBlock(`${RZ[rg]||rg}：${nm(id)}`,id,null,6,'团体战没有攻略站队伍，右边是按你的宝可梦估算。');
  h+=`<section class="card"><h3>🔱 传说超级团体战（每周北京时间周二 07:00 轮换）</h3><p class="sub">${esc(G.megaRaidsMeta.rule||'')}</p></section>`;
  for(const b of G.megaRaids){const e=b.elites['5']||b.elites[Object.keys(b.elites).pop()]||[];h+=bossBlock(`${b.zh}（${b.zone||''}）`,b.foe,e,6,'限制（攻略站按源码整理）：每队最多1只传说或幻兽、最多1只超级进化，不能带同一基础种类；传说/幻只能用非异色。右边已经按这些限制挑。',{maxLeg:1,maxMega:1,legNoShiny:1})}
  h+=`<section class="card"><h3>🐉 传说宝可梦首领</h3><p class="sub">攻略站口径：${esc(G.legendsMeta.base||'')}（游戏 v${esc(G.legendsMeta.ver)}）</p></section>`;
  for(const [id,t] of Object.entries(G.legends))h+=bossBlock(nm(id),id,t);
  h+=`<section class="card"><h3>🧊 宝可方块首领（10只上场，${esc(G.bloc.mech.unlock||'')}）</h3></section>`;
  for(const b of G.bloc.bosses)h+=bossBlock(b.zh,b.id,[b.team&&{ids:b.team,tier:'攻略站（含传说）'},b.teamNL&&{ids:b.teamNL,tier:'攻略站（不用传说）'}].filter(Boolean),10);
  h+=`<section class="card"><h3>🌍 世界首领（${esc(G.world.mech.scheduleZh||'')}）</h3></section>`+bossBlock('阿尔宙斯（捕获战）',G.world.boss,Object.entries(G.world.speed).map(([k,ids])=>({ids,tier:k==='legend'?'含传说':'不用传说'})));
  h+=`<section class="card"><h3>🗼 对战塔</h3><p class="sub">还没做：攻略站和 Scorer 都没有对战塔的可用数据，等有了再加。</p></section>`;
  return h}
// ---------- 地下 ----------
let ugCache=null;
function underground(){const own=Object.values(ownedBest());const all=SNAP.mons;
  if(!ugCache){ugCache={};for(const b of C.ugBiomes()){const r100=C.ugBest(b,all,SH,100);let cur=null;ugCache[b]={r100}}}
  const curTeams=(SNAP.under&&SNAP.under.slots||[]).map(s=>({theme:s.theme,mons:s.mons.map(u=>all.find(m=>m.u===u)).filter(Boolean)}));
  const todayKeys=new Set();try{JSON.stringify([SNAP.under&&SNAP.under.next,SNAP.under&&SNAP.under.shown]).replace(/"(flooded|volcanic|crystal|dark|ancient|galleries)"/g,(_,k)=>todayKeys.add(k))}catch(e){}
  let h=`<section class="card"><h3>⛏️ 地下探索：每个区今天的最好队伍</h3><details class="why"><summary>怎么算的</summary><p class="sub">按游戏 v${esc(D.meta.game.version)} 源码规则模拟：100层起对手满级，100层后每50层对手多1阶（最多5阶），350层后每层再+1%；250–400层每层会多打最多2场；每10层一个守卫（能力×2，打守卫前回满）；每层17%遇到营地回满。伤害、属性克制、状态用 PokeCatch Scorer 的模型。</p>
  <p class="note">与网站差异：Scorer 仍用旧规则（100层后每层+0.7%、200层后+0.2%，没有对手阶级和加场），还把所有候选都当成异色+10%；攻略站的地下表是 v${esc(D.guides.ugMeta.ver)} 算的。我们照游戏 v${esc(D.meta.game.version)} 源码，并按你真实的异色加成和阶级算。同一套打法跟 Scorer 引擎对照过，差约1层。</p></details>
  ${curTeams.length?'<p>你现在派出去的：'+curTeams.map(t=>`${BIOME[t.theme]||t.theme||'?'}：${t.mons.map(m=>esc(nm(m.i))).join('、')}（模拟到 ${(C.ugDepth(t.theme,t.mons,SH)||0).toFixed(0)} 层）`).join('；')+'</p>':''}</section>`;
  for(const b of C.ugBiomes()){const R=ugCache[b].r100,B=D.ug.biomes[b],G=D.guides.underground[b]||{};
    const typ=B.types.map(t=>TYPEZ[String(t).toLowerCase()]||t).join('/');
    h+=`<details class="card" ${todayKeys.has(b)?'open':''}><summary><b>${BIOME[b]}（${typ}）</b>${todayKeys.has(b)?' <span class="pill ok">今天可选</span>':''} ${R?`→ 你的最好队伍平均到 <b>${R.floor.toFixed(0)} 层</b>`:'（你的宝可梦里不够3只能用的）'}</summary>`;
    if(R){h+=`<div class="cols"><div><h4>按你的宝可梦（从100层出发）</h4>${ourTeam(R.team)}<p class="sub">自动派人：每场派花费最小的那只，所以顺序不影响结果；第1位放最常用的那只就行。</p>`;
      const up=upgrades(b,R.team,all);h+=`<h4>想打更深，先升谁（宝石给谁）</h4><p class="sub">来源：本规划器按游戏源码模拟（升阶 = 该宝可梦属性的宝石，数量 = 目标阶数；必须 Lv100 才能升，升完回 Lv5）。攻略站的阶级优先表是按满级标准队算的，不是你的队伍，这里不照搬；单人建议一律不采用。</p><ol class="up">${up.map(u=>`<li>${esc(u.t)}：<b>+${u.d.toFixed(1)} 层</b>${u.g?`<br><small>${esc(u.g)}</small>`:''}</li>`).join('')||'<li>已经没有明显的提升</li>'}</ol></div>`;
      h+=`<div><h4>攻略站推荐（v${esc(D.guides.ugMeta.ver)}）</h4>${(G.withLegend||[]).slice(0,2).map(t=>`<div class="gl">含传说，攻略站说 R0 从${t.from}层起平均到 ${t.floor} 层</div>${guideTeam(t.ids,ownedBest())}`).join('')}${(G.nonLegend||[]).slice(0,1).map(t=>`<div class="gl">不用传说，攻略站说平均到 ${t.floor} 层</div>${guideTeam(t.ids,ownedBest())}`).join('')}</div></div>`}
    h+='</details>'}
  return h}
const GT=['普通','少见','稀有','传说','至高'];
function gemInfo(m){const sp=D.species.sp[m.i]||{};const tier=sp.y??2;const keys=(sp.t||[]).map(t=>t+':'+tier);const have=keys.reduce((a,k)=>a+((SNAP.under&&SNAP.under.gems||{})[k]||0),0);
  const need=m.r+1;const relv=C.hours(C.xpTo({l:5,x:0,r:m.r+1},100),false);
  return `要 ${need} 颗${(sp.t||[]).map(t=>TYPEZ[String(t).toLowerCase()]||t).join('或')}·${GT[tier]}宝石（你有 ${have} 颗）；升阶后回到 Lv5，重新练满约 ${relv.toFixed(0)} 小时`}
function upgrades(b,team,all){const base=C.ugDepth(b,team,SH,100,200,5),out=[];
  team.forEach((m,i)=>{if(m.r<5){const t=team.map((x,j)=>j===i?{...x,_o:{rank:x.r+1}}:x);out.push({g:gemInfo(m),t:`${nm(m.i)} 升到 ${m.r+1} 阶`,d:C.ugDepth(b,t,SH,100,200,5)-base})}
    if(m.l<100){const t=team.map((x,j)=>j===i?{...x,_o:{level:100}}:x);out.push({t:`${nm(m.i)} 练到 100 级`,d:C.ugDepth(b,t,SH,100,200,5)-base})}});
  const pool=C.ugPool(b,all,SH,10).filter(p=>!team.some(t=>t.u===p.u)).slice(0,5);
  for(const p of pool){if(p.r>=5)continue;let best=-1e9,slot=0;for(let i=0;i<3;i++){const t=team.slice();t[i]={...p,_o:{rank:p.r+1}};const v=C.ugDepth(b,t,SH,100,150,5)-base;if(v>best){best=v;slot=i}}
    if(best>0.5)out.push({g:gemInfo(p),t:`${nm(p.i)} 升到 ${p.r+1} 阶 换下 ${nm(team[slot].i)}`,d:best})}
  return out.filter(u=>u.d>0.3).sort((a,b)=>b.d-a.d).slice(0,6)}
// ---------- 练级 ----------
let GOAL=localStorage.getItem('pcp-goal')||'ug:all';
function leveling(){const all=SNAP.mons;let opts='<option value="ug:all">地下（全部6个区）</option>'+C.ugBiomes().map(b=>`<option value="ug:${b}">地下：${BIOME[b]}</option>`).join('');
  const day=D.guides.dailyRaids.days[D.guides.dailyRaids.latest]||{};
  opts+=Object.values(day).map(id=>`<option value="boss:${id}">今日团体战：${esc(nm(id))}</option>`).join('')+D.guides.megaRaids.map(b=>`<option value="boss:${b.foe}">超级团体战：${esc(b.zh)}</option>`).join('')+Object.keys(D.guides.legends).map(id=>`<option value="boss:${id}">传说：${esc(nm(id))}</option>`).join('');
  opts=opts.replace(`value="${GOAL}"`,`value="${GOAL}" selected`);
  const cand=levelCands(all);const seen=new Set(cand.map(x=>x.m.u));for(const m of all.filter(m=>m.l<100&&!seen.has(m.u)).sort((a,b)=>b.l-a.l).slice(0,30))cand.push({m,g:0,why:'<small>对这个目标没有明显帮助</small>'});
  const rows=cand.map(x=>levelRow(x.m,x.why)).join('');
  const lg=window.PCP_XPLOG,n=lg&&lg.s?lg.s.length:0;
  const meas=n?`已记录 ${n} 次读档，最早 ${BJ(lg.s[0].t)}（北京时间）`:'还没有读档记录';
  return `<section class="card"><h3>📈 练级队列：到黄糖线、红糖线、100 级各要多久</h3><label>先为哪件事练：<select id="goal">${opts}</select></label>
  <details class="why"><summary>怎么算的</summary><p class="sub">排序 = 这只练满后对你选的目标帮助多大（地下：多打几层；首领：输出和存活）。每个目标并排给两种时间：<b>模拟速度</b>是按游戏规则算的（巨人洞窟、关动画、开凰梨果、在线、不跳过阿戴克、自动换人关）；<b>实测速度</b>是按你自己这几个小时里真实涨的经验算的。</p>
  <p class="sub">位置说明：领队每场都上场，经验多 10%；第 2 位约多 2.1%、第 3 位约多 0.6%（只有双打、三打才会上场）；后排没有这个加成。拍档再乘 1.3。比较时拍档只跟拍档比：拍档放第 2 位只比拍档放后排快约 2.1%，不是 30%。位置不在队里的按后排算。</p>
  <p class="sub">实测依据：${meas}。只用游戏开着、两次读档相隔 15 分钟以内的时段，用过糖果的时段不算；可用时间不到 30 分钟显示「数据不够」。</p></details>
  <div class="lvlist">${rows||'<p class="sub">没有需要练的</p>'}</div>
  <p class="note">黄糖线：0–5 阶分别是 98/91/85/79/73/67 级；红糖线：2–5 阶分别是 96/89/83/77 级，0、1 阶没有红糖线（照你的图）。每升 1 阶所需经验 ×1.5（游戏源码）。到线之后剩下的靠神奇糖果。</p></section>`}
const SLOTZ=['领队','第 2 位','第 3 位','后排','后排','后排'];
function slotOf(m){const t=SNAP.team||[];const i=t.indexOf(m.u);return {slot:i,buddy:SNAP.buddy===m.u}}
const fh=h=>h<0.05?'不到 3 分钟':h<1?Math.round(h*60)+' 分钟':h<48?h.toFixed(1)+' 小时':(h/24).toFixed(1)+' 天';
function levelTimes(m){const {slot,buddy}=slotOf(m);const sim=C.simRate(slot,buddy);const lg=window.PCP_XPLOG;const me=lg?C.measure(lg,m.u):{ok:false};
  const tg=[['y',C.YELLOW[m.r]],['r',m.r>=2?C.RED[m.r]:null],['f',100]];const out={slot,buddy,sim,me,t:{}};
  for(const [k,L] of tg){if(L==null){out.t[k]=null;continue}if(m.l>=L){out.t[k]={done:1,L};continue}const xp=C.xpTo(m,L);out.t[k]={L,xp,hs:xp/sim,hm:me.ok&&me.rate>0?xp/me.rate:null}}return out}
function levelRow(m,why){const T=levelTimes(m);const cs=(k,which)=>{const v=T.t[k];if(v==null)return '<span class="na">没有</span>';if(v.done)return '<span class="done">已到</span>';const h=which==='s'?v.hs:v.hm;
    if(which==='m'){if(!T.me.ok)return '<span class="na">数据不够</span>';if(!(T.me.rate>0))return '<span class="na">最近没涨经验</span>'}
    return `${fh(h)}<small>到 ${v.L} 级</small>`};
  const pos=(T.slot>=0?SLOTZ[Math.min(T.slot,5)]:'不在队里')+(T.buddy?' · 拍档':'');
  const rate=T.me.ok&&T.me.rate>0?` · 实测 ${(T.me.rate/1e6).toFixed(2)}M/小时`:'';
  const line=(k,nameZ)=>`<div class="lvc-z">${nameZ}</div><div class="lvc-s">${cs(k,'s')}</div><div class="lvc-m">${cs(k,'m')}</div>`;
  return `<div class="lvc"><div class="lvc-h">${monTag(m)}</div>
  <div class="lvc-p">${pos} · 模拟 ${(T.sim/1e6).toFixed(2)}M/小时${rate}${why?'<br>'+why:''}</div>
  <div class="lvg"><div></div><div class="lvg-s">模拟速度<br><small>（规则算的）</small></div><div class="lvg-m">实测速度<br><small>（你真实的进度）</small></div>
  ${line('y','到黄糖线')}${line('r','到红糖线')}${line('f','到 100 级')}</div></div>`}
// 总览上的「快到线了」小条：队伍里（或最近实测在涨经验）的宝可梦，下一个要到的线
function levelStrip(){const items=[];const inTeam=new Set(SNAP.team||[]);
  for(const m of SNAP.mons){if(m.l>=100)continue;const T=levelTimes(m);const trained=inTeam.has(m.u)||(T.me.ok&&T.me.rate>0);if(!trained)continue;
    for(const [k,nameZ] of [['y','黄糖线'],['r','红糖线'],['f','100 级']]){const v=T.t[k];if(!v||v.done)continue;items.push({m,nameZ,L:v.L,hs:v.hs,hm:v.hm,me:T.me});break}}
  items.sort((a,b)=>a.hs-b.hs);const top=items.slice(0,5);
  const rows=top.map(x=>`<div class="strip-i"><span>${monTag(x.m)}</span><span class="to">→ ${x.nameZ}（${x.L} 级）</span><span class="tm s">模拟 <b>${fh(x.hs)}</b></span><span class="tm m">实测 <b>${x.me.ok?(x.hm!=null?fh(x.hm):'最近没涨'):'数据不够'}</b></span></div>`).join('');
  return `<section class="card strip"><h3>⏱️ 快到线了（队伍里正在练的）</h3>${rows||'<p class="sub">队伍里没有还没到 100 级的宝可梦。</p>'}<p class="sub">完整表格在「练级」页。</p></section>`}
function levelCands(all){const low=all.filter(m=>m.l<100);if(!low.length)return [];const out=[];
  if(GOAL.startsWith('ug:')){const bs=GOAL==='ug:all'?C.ugBiomes():[GOAL.slice(3)];
    for(const b of bs){const best=(ugCache&&ugCache[b]&&ugCache[b].r100)||C.ugBest(b,all,SH,100);if(!best)continue;const base=best.floor;
      const pool=C.ugPool(b,all.map(m=>m.l<100?{...m,_o:{level:100}}:m),SH,14).filter(p=>p.l<100);
      for(const p of pool){let g=-1e9;for(let i=0;i<3;i++){const t=best.team.slice();if(t.some(x=>x.u===p.u)){t[t.findIndex(x=>x.u===p.u)]=p}else t[i]=p;g=Math.max(g,C.ugDepth(b,t,SH,100,120,5)-base)}
        const o=out.find(x=>x.m.u===p.u);if(g>0.3){if(o){o.g+=g;o.why+=`、${BIOME[b]} +${g.toFixed(1)}层`}else out.push({m:all.find(x=>x.u===p.u),g,why:`${BIOME[b]} +${g.toFixed(1)}层`})}}}}
  else{const bid=GOAL.slice(5);const own=Object.values(ownedBest());const cur=C.bossTeam(bid,own,SH);if(cur){
    for(const m of low){const alt=own.map(x=>x.u===m.u?{...x,l:100}:x);const r=C.bossTeam(bid,alt.some(x=>x.u===m.u)?alt:[...alt,{...m,l:100}],SH);const g=r.cover-cur.cover;if(g>1e-4)out.push({m,g,why:`练满后进首发，打掉的血 +${(g*100).toFixed(1)}%`})}}}
  return out.sort((a,b)=>b.g-a.g).slice(0,15)}
// ---------- 超级石（图鉴格子）----------
let MSEL=null;
function mega(){const now=Date.now();const parse=x=>new Date(x.replace(' ','T')+':00+08:00').getTime();
  const sd=t=>{const d=new Date(t+8*3600e3);const z=n=>String(n).padStart(2,'0');return `${z(d.getUTCMonth()+1)}-${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`};
  const st=D.mega.stones.map(s=>{const g=!!SNAP.mega.g[s.k],sh=!!SNAP.mega.s[s.k];
    const wins=[];for(const [a,b] of s.raidWin){if(parse(b)>now)wins.push({s:a,e:b,t:'团体战'})}
    for(const w of D.mega.windows)if(w.st.includes(s.zh)&&parse(w.e)>now)wins.push({s:w.s,e:w.e,t:w.ch});
    wins.sort((x,y)=>parse(x.s)-parse(y.s));const w0=wins[0];const live=!!w0&&parse(w0.s)<=now;
    return {s,g,sh,wins,live,soon:w0?parse(w0.s):Infinity,done:g&&sh}});
  st.sort((a,b)=>(a.done-b.done)||(b.live-a.live)||(a.soon-b.soon));
  const ng=st.filter(x=>x.g).length,ns=st.filter(x=>x.sh).length,tot=st.length;
  const card=r=>{const cls=r.done?'full'+(r.sh?' sh2':''):(r.g||r.sh)?'part':'none';const w0=r.wins[0];
    const when=r.done?'<div class="when">已集齐 🎉</div>':w0?(r.live?`<div class="when now">正在进行 到 ${esc(w0.e.slice(11))}</div>`:`<div class="when soon">下一段 ${esc(sd(parse(w0.s)))}<br>${cd(parse(w0.s)-now)}</div>`):'<div class="when">近期没有固定时段</div>';
    return `<button class="stc ${cls}${MSEL===r.s.k?' sel':''}" data-st="${esc(r.s.k)}" title="${esc(r.s.zh)}"><span class="art"><img class="stn" src="${itemUrl(r.s.k)}" alt=""><img class="mgs" src="${sprUrl(r.s.mega,r.sh)}" alt=""></span>
      <span class="mnm">${esc(r.s.megaZh)}</span><span class="snm">${esc(r.s.zh)}</span>
      <span class="dots"><span class="dp${r.g?' on':''}">普通</span><span class="dp${r.sh?' on s':''}">异色</span></span>${when}</button>`};
  let det='';const sel=st.find(r=>r.s.k===MSEL);
  if(sel){const r=sel;let exp='';const s0=r.s;if(s0.rate&&s0.spots.length){const best=s0.spots.map(p=>({ch:p.ch,p:p.f.reduce((a,f)=>a+f.p,0),w:p.f[0]&&p.f[0].w})).sort((a,b)=>b.p-a.p)[0];
      exp=`${best.ch}${best.w&&best.w.length?'（'+best.w.map(x=>({day:'白天',night:'夜晚',rain:'下雨'})[x]||x).join('/')+'）':''}：这一家族出现率 ${(best.p*100).toFixed(1)}%，每打倒一只掉石 ${(s0.rate*100).toFixed(1)}%，平均约 <b>${Math.round(1/(best.p*s0.rate))}</b> 场野生战出一颗`}
    det=`<section class="card mdet"><h3>${esc(s0.zh)}（${esc(s0.megaZh)}）</h3>${exp?`<p>${exp}</p>`:''}${r.wins.length?'<ul>'+r.wins.slice(0,6).map(w=>`<li>${esc(w.s.slice(5))}–${esc(w.e.slice(11))}　${esc(w.t)}　<small>${parse(w.s)<=now?'正在进行':cd(parse(w.s)-now)}</small></li>`).join('')+'</ul>':''}
      ${s0.raidCh?`<p class="sub">团体战地点：${esc(s0.raidCh)}${s0.weatherZh?'，天气：'+esc(s0.weatherZh):''}</p>`:''}<p class="sub">来源：${s0.src.map(esc).join('；')}</p></section>`}
  return `<section class="card"><div class="mg-top"><h3 style="margin:0">💎 超级石图鉴</h3><span>普通 <b class="num">${ng}</b>/${tot}</span><span>异色 <b class="num">${ns}</b>/${tot}</span></div>
   <p class="sub" style="margin:4px 0 0">缺的排前面，最快能刷的最靠前；亮着的是已有，点一张看详情。时间都是北京时间。</p></section>${det}<div class="mgrid">${st.map(card).join('')}</div>`}
// ---------- 刷钱/糖 ----------
function farm(){const F=D.farm;const own=ownedBest();
  let h=`<section class="card"><h3>💰 刷钱 / 🍬 刷糖 · 去哪挂</h3><p class="sub">来源：攻略站刷钱刷糖表（v${esc(F.ver)}，${esc(F.at)}）。${esc(F.note)}</p></section>`;
  h+=`<section class="card"><h3>纯刷钱榜（在线）</h3><table><tr><th>地点</th><th>队伍条件</th><th>在线直钱</th><th>在线含卖</th></tr>${(F.money||[]).map(r=>`<tr><td>${esc(r.map)}</td><td>${esc(r.tier)}</td><td>${esc(r.onlineDirect)}</td><td>${esc(r.onlineWithSell)}</td></tr>`).join('')}</table>
  <p class="note">合众第18章「巨人洞窟」是现版本公认刷钱点；关动画、开兰萨果（直钱×1.25）和凰梨果可同时开。</p></section>`;
  h+=`<section class="card"><h3>各区推荐挂机点（攻略站）</h3>`+(F.regions||[]).map(r=>{
    const cell=s=>!s?'—':`${esc(s.ch)}（${esc(s.name||'')}）<br><small>钱 ${s.money||'—'} · 经验 ${s.xp||'—'}</small>${s.team?guideTeam(s.team,own):''}`;
    return `<details class="card"><summary><b>${esc(r.zh)}</b></summary><table><tr><th>通联盟前刷钱</th><th>通联盟后</th><th>刷经验</th></tr><tr><td>${cell(r.pre)}</td><td>${cell(r.post)}</td><td>${cell(r.xp)}</td></tr></table></details>`}).join('')+'</section>';
  h+=`<section class="card"><h3>糖果工厂队伍（攻略站）</h3>${(F.candy||[]).map(c=>`<div class="gl">${esc(c.label)} · 平均 ${c.avg} 层 · XL ${c.xl} / 特大 ${c.big}</div>${guideTeam(c.ids,own)}`).join('')}</section>`;
  h+=`<section class="card"><h3>效率提醒</h3><ul>${(F.tips||[]).map(t=>`<li><b>${esc(t.title)}</b>：${esc(t.desc)}</li>`).join('')}</ul></section>`;
  return h}
// ---------- 口味 ----------
function taste(){const T=D.taste,R=T.rules,own=Object.values(ownedBest());
  const FK={atk:'atk',def:'def',spa:'spa',spd:'spd',spe:'spe'};
  const hdr=`<section class="card"><h3>🍬 口味糖：该喂什么</h3><p class="sub" style="margin:0">每只最多抬高 ${R.RAISED} 项，每项最多喂 ${R.MAX} 颗（约 +${Math.round(R.CAP*100)}%）；喂它嫌弃的口味没有用。</p></section>`;
  const rows=own.filter(m=>m.l>=80||m.r>=3).slice(0,40).map(m=>{
    const g=T.by[m.i];const hate=m.taste&&m.taste.h;const up=m.taste&&m.taste.up||{};
    const fed=Object.entries(up).filter(([k,v])=>v>0).map(([k,v])=>`${R.flavors[k]||k} ${Math.round(v)}/${R.MAX}`).join(' ');
    const rec=g?`<span class="tf ${FK[g.up]||''}">喂 ${esc(R.flavors[g.up]||'')}<small>${esc(R.stats[g.up]||'')}</small></span>`:'<span class="tf none">没有定论</span>';
    const hz=hate?`<span class="tf hate ${FK[hate]||''}" title="嫌弃的口味，喂了没用">嫌 ${esc(R.flavors[hate])}</span>`:(g?`<span class="tf hate">嫌 ${esc((g.hateZh||'').split('（')[0])}</span>`:'');
    return `<div class="trow">${monTag(m)}<div class="tchips">${rec}${hz}${fed?`<small class="sub">已喂 ${esc(fed)}</small>`:''}</div></div>`});
  return hdr+`<section class="card">${rows.join('')||'<p class="sub">没有合适的</p>'}</section>`}
// ---------- 培育 ----------
function breed(){const B=D.breed;const now=Date.now();
  const eggs=(SNAP.eggs||[]).map(e=>{const left=e.hatchAt?Math.max(0,e.hatchAt-now):null;return `<tr><td>${esc(nm(e.id||'?'))}${e.shiny?' ✨':''}</td><td>${left==null?'—':left<=0?'可以领了':cd(left)}</td></tr>`}).join('')||'<tr><td colspan=2>培育屋里没有蛋</td></tr>';
  return `<section class="card"><h3>🥚 培育屋</h3><p class="sub">${esc(B.note)}</p>
  <p>基础孵化 <b>${B.hatchMin} 分钟</b>（4小时）。树果加速：${B.berries.map(x=>`${x.zh} −${x.min}分`).join('、')}。栏位 ${B.slots}，孵化器 ${B.incubators}。</p>
  <p>异色蛋：基础 1/${Math.round(1/B.shiny)}；父母有异色 → 1/${Math.round(1/B.shinyParent)}；喂${B.belue}再×${B.belueMult}（最多${B.belueMax}次）。</p>
  <h4>现在的蛋</h4><table><tr><th>蛋</th><th>还要多久（北京时间倒计时）</th></tr>${eggs}</table>
  <p class="note">「孵什么拿去换最值」：游戏里的市场目前是关着的（MARKET.OPEN=false），交易列表要登录才能看，规划器不会用你的登录信息去问服务器。没有定论，等有公开行情或你打开交易页我们再只读页面上的内容。</p></section>`}
// ---------- 图鉴 ----------
let DEXF=localStorage.getItem('pcp-dexf')||'normal';
function dex(){const caught=new Set(SNAP.dexCaught),shiny=new Set(SNAP.dexShiny);const L=D.dex.loc;const rows=[];
  for(const [k,r] of Object.entries(D.species.regions)){for(let id=r.lo;id<=r.hi;id++){const sp=D.species.sp[id];if(!sp)continue;
    const miss=DEXF==='normal'?!caught.has(id):!shiny.has(id);if(!miss)continue;const lc=L[id]||[];
    rows.push(`<tr><td>#${id} ${esc(sp.n)}${sp.L?' <small>传说/幻</small>':''}</td><td>${r.zh}</td><td>${lc.length?lc.slice(0,3).map(x=>`${esc(x[0])}${x[2].length?'（'+x[2].map(esc).join('/')+'）':''} <small>${(x[1]*100).toFixed(2)}% · Lv${x[3]?x[3].join('–'):'?'}</small>`).join('<br>'):'<small>野外抓不到（进化、蛋、交换、团体战或剧情）</small>'}</td></tr>`)}}
  const sr=DEXF==='shiny'?`<p class="sub">异色加成只算非传说、非幻、非交换任务的种类；每个地区每满10%加2%。异色率基础 1/2048，地区图鉴全齐后该地区×2（游戏源码）。</p>`:'';
  return `<section class="card"><h3>📖 图鉴：还缺哪些</h3><label><select id="dexf"><option value="normal"${DEXF==='normal'?' selected':''}>缺普通</option><option value="shiny"${DEXF==='shiny'?' selected':''}>缺异色</option></select></label>
  <p class="sub">出现率是那一段地点里遭遇的占比（游戏 zonePool），括号是时段/天气条件。${esc(D.dex.note)}</p>${sr}
  <table><tr><th>宝可梦</th><th>地区</th><th>去哪抓（地区+章节+徽章）</th></tr>${rows.join('')||'<tr><td colspan=3>全齐了 🎉</td></tr>'}</table></section>`}
// ---------- 我的宝可梦 ----------
function box(){const m=SNAP.mons.slice().sort((a,b)=>(b.s-a.s)||(b.r-a.r)||(b.l-a.l));const got=Object.keys(SNAP.mega.g).length+Object.keys(SNAP.mega.s).length;
  return `<section class="card"><h3>📦 我的宝可梦（${m.length}）</h3><input id="q" placeholder="搜名字"><div class="grid" id="boxg">${m.map(x=>monTag(x,x.w!=='box'?(x.w==='pension'?' · 培育屋':' · 地下中'):'')).join('')}</div></section>
  <section class="card"><h3>💎 已有超级石（${got}）</h3><div class="grid">${D.mega.stones.filter(s=>SNAP.mega.g[s.k]||SNAP.mega.s[s.k]).map(s=>`<span class="mon"><img class="spr" style="width:36px;height:36px" src="${itemUrl(s.k)}" alt=""><span class="mt"><b class="mn">${esc(s.zh)}</b><span class="chips">${SNAP.mega.g[s.k]?'<i class="ch">普通✓</i>':''}${SNAP.mega.s[s.k]?'<i class="ch sh">异色✓</i>':''}</span></span></span>`).join('')}</div></section>`}
// ---------- 新捉到 / 新石头提示 ----------
function daily(s){const k=new Date(s.readAt).toLocaleDateString('sv',{timeZone:'Asia/Shanghai'});const H=JSON.parse(localStorage.getItem('pcp-daily')||'{}');
  H[k]={mons:s.mons.length,shiny:s.mons.filter(m=>m.s).length,r5:s.mons.filter(m=>m.r>=5).length,lv100:s.mons.filter(m=>m.l>=100).length,mega:Object.keys(s.mega.g).length+Object.keys(s.mega.s).length,dexS:s.dexShiny.length,dex:s.dexCaught.length};
  const ks=Object.keys(H).sort().slice(-30);const o={};ks.forEach(x=>o[x]=H[x]);localStorage.setItem('pcp-daily',JSON.stringify(o));return o}
function diffNotify(s){const prev=JSON.parse(localStorage.getItem('pcp-prev')||'null');localStorage.setItem('pcp-prev',JSON.stringify({u:s.mons.map(m=>m.u),g:Object.keys(s.mega.g),s:Object.keys(s.mega.s)}));if(!prev)return [];
  const pu=new Set(prev.u),msg=[];const nw=s.mons.filter(m=>!pu.has(m.u));if(nw.length)msg.push('新捉到：'+nw.slice(0,8).map(m=>nm(m.i)+(m.s?'✨':'')).join('、')+(nw.length>8?` 等${nw.length}只`:''));
  const ng=Object.keys(s.mega.g).filter(k=>!prev.g.includes(k)),ns=Object.keys(s.mega.s).filter(k=>!prev.s.includes(k));const zh=k=>(D.mega.stones.find(x=>x.k===k)||{}).zh||k;
  if(ng.length)msg.push('新超级石：'+ng.map(zh).join('、'));if(ns.length)msg.push('新异色超级石：'+ns.map(zh).join('、'));
  if(msg.length&&'Notification' in window&&Notification.permission==='granted')try{new Notification("Poke'Catch 规划器",{body:msg.join('\n')})}catch(e){}
  return msg}
// ---------- 树果续期提醒（只提醒，不点、不吃树果） ----------
const BERRY={min:60,stack:8,belueMax:4,
  names:{'razz-berry':'蔓莓果','golden-razz-berry':'金色蔓莓果','cheri-berry':'樱子果','bluk-berry':'墨莓果','nanab-berry':'蕉香果','enigma-berry':'谜芝果','pinap-berry':'凰梨果','lansat-berry':'兰萨果','starf-berry':'星桃果','rowap-berry':'雾莲果','pomeg-berry':'榴石果'},
  fam:{capture:'捕捉率',rare:'稀有种类出现率',dex:'未捕获种类出现率',xp:'战斗经验',money:'金钱',shiny:'野生异色率',roam:'游走宝可梦',horde:'宝可梦群'},
  famOf:{'razz-berry':'capture','golden-razz-berry':'capture','cheri-berry':'rare','bluk-berry':'rare','nanab-berry':'rare','enigma-berry':'dex','pinap-berry':'xp','lansat-berry':'money','starf-berry':'shiny','rowap-berry':'roam','pomeg-berry':'horde'}};
function berryStates(snap,now=Date.now()){const out=[];const b=(snap&&snap.buffs)||{};const unit=BERRY.min*60000;
  for(const [fam,v] of Object.entries(b)){if(!v||!Number.isFinite(+v.until))continue;const left=+v.until-now;if(left<=-30*60000)continue;
    const stacks=Math.max(0,left/unit);const full=left+unit>BERRY.stack*unit;const key=v.key;const f=BERRY.famOf[key]||fam;
    out.push({fam:f,key,name:BERRY.names[key]||key,effect:BERRY.fam[f]||f,until:+v.until,left,stacks,max:BERRY.stack,full,
      state:left<=0?'gone':left<=10*60000?'soon':'on'})}
  out.sort((a,b)=>a.left-b.left);return out}
const fmtLeft=ms=>{if(ms<=0)return '已结束';const m=Math.round(ms/60000);return m<60?`${m} 分钟`:`${Math.floor(m/60)} 小时 ${m%60} 分`};
const hhmm=t=>new Date(t).toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false,hour:'2-digit',minute:'2-digit'});
function berryCard(){const L=berryStates(SNAP);const bx=SNAP.belue||0;
  const rows=L.map(x=>{const pct=Math.max(0,Math.min(100,x.stacks/x.max*100));
    return `<tr><td><img class="icn" src="${itemUrl(x.key)}" alt=""><b>${esc(x.name)}</b><br><small>${esc(x.effect)}</small></td><td>${x.state==='gone'?'<span class="pill miss">已结束</span>':`还剩 <b>${fmtLeft(x.left)}</b><br><small>北京时间 ${hhmm(x.until)} 结束</small>`}</td>
    <td><span class="pips${x.full?'':' low'}">${Array.from({length:x.max},(_,i)=>`<i class="${i<Math.round(x.stacks)?'on':''}"></i>`).join('')}</span> 约 ${x.stacks.toFixed(1)} / ${x.max} 层${x.full?' <span class="pill ok">已叠满</span>':' <span class="pill new">没满，可以续</span>'}</td></tr>`}).join('');
  return `<section class="card"><h3>🫐 树果续期提醒</h3><p class="sub">来源：你的存档（只读）。游戏规则：每种树果管 60 分钟，同一种可以叠加，最多 8 层（8 小时）；同一类效果的不同树果会互相顶替。提醒只提示，不会替你吃树果。</p>
  <table><tr><th>树果</th><th>剩余时间</th><th>叠加层数</th></tr>${rows||'<tr><td colspan=3>现在没有生效中的树果加成</td></tr>'}</table>
  <p><img class="icn" src="${itemUrl('belue-berry')}" alt="">培育屋靛莓果（提高异色蛋几率）：已叠 <b>${bx}</b> / ${BERRY.belueMax} 层${bx<BERRY.belueMax?'，还没叠满':''}。<small class="sub">靛莓果是按窝算的叠加，没有倒计时。</small></p></section>`}
function berryBanner(){const el=$('#berrybanner');if(!el)return;if(!SNAP){el.innerHTML='';return}
  const L=berryStates(SNAP);const msgs=[];
  for(const x of L){if(x.state==='gone')msgs.push(`<div class="bb gone">🫐 <b>${esc(x.name)}</b>（${esc(x.effect)}）已经结束了，需要的话自己去续上。</div>`);
    else if(x.state==='soon')msgs.push(`<div class="bb soon${x.full?'':' low'}">🫐 <b>${esc(x.name)}</b>（${esc(x.effect)}）还有 <b>${fmtLeft(x.left)}</b> 结束（北京时间 ${hhmm(x.until)}）${x.full?'':'，而且没叠满，可以续上'}。</div>`)}
  el.innerHTML=msgs.join('')}
// ---------- 大小 / 面板宽度 ----------
let PREF={scale:'100',width:'50'};
function applyPref(p){if(!p)return;PREF={...PREF,...p};
  /* 大小：不再自己缩放，直接跟 Chrome 自带的 Ctrl +/- 缩放（浏览器重新排版，文字和精灵图都保持清晰）*/
  const pw=$('#pwidth');if(pw)pw.value=String(PREF.width);
  const wc=$('#widthctl');if(wc){let wide=false;try{wide=window.parent!==window&&window.parent.innerWidth>=900}catch(e){wide=false}wc.hidden=!wide}}
window.PCP_APPLY_PREF=applyPref;
function savePref(){try{localStorage.setItem('pcp-pref',JSON.stringify(PREF))}catch(e){}if(window.PCP_PREF_SAVE)window.PCP_PREF_SAVE(PREF);else if(window.parent!==window)window.parent.postMessage({pcp:'pref',pref:PREF},'*')}
document.addEventListener('change',e=>{if(e.target.id==='pwidth'){PREF.width=e.target.value;applyPref();savePref()}});
window.addEventListener('resize',()=>applyPref());
try{const lp=JSON.parse(localStorage.getItem('pcp-pref')||'null');if(lp)applyPref(lp)}catch(e){}
setInterval(()=>{berryBanner()},60000);
// ---------- 提醒设置 ----------
function reminderPage(){const R=PCR.norm(window.PCP_REM);const ev=PCR.events(SNAP,R,{mega:D.mega},Date.now()).filter(e=>e.at>Date.now()-20*60000).slice(0,14);
  const rows=PCR.KINDS.map(([k,name,def,desc])=>`<label class="tg"><input type="checkbox" data-rk="${k}" ${R.on[k]?'checked':''}><span><b>${esc(name)}</b><br><small>${esc(desc)}</small></span></label>`).join('');
  const list=ev.map(e=>`<tr><td>${PCR.BJ(e.at)}</td><td>${esc(e.title)}${e.urgent?' <span class="pill new">优先</span>':''}</td><td><small>${esc(e.body)}</small></td></tr>`).join('');
  return `<section class="card"><h3>🔔 提醒设置：哪些事到点要提醒你</h3>
  <p class="sub">提醒只负责提示，不会在游戏里点任何东西、不会吃树果。到点时会：① Windows 屏幕右下角弹出系统通知（即使游戏页面关了，只要 Chrome 还开着）；② 游戏页面顶部出现一条可以关掉的横幅；③ 右下角「规划」按钮上出现红色数字，并且越接近最近一条提醒，按钮底部填得越满。所有时间都是北京时间。</p>
  <div class="tgl">${rows}</div>
  <p><label>提前多久提醒（树果、世界首领、超级石时段、交换报价）：<select id="leadmin">${[5,10,20,30].map(v=>`<option value="${v}"${R.leadMin===v?' selected':''}>${v} 分钟</option>`).join('')}</select></label></p>
  <p><label class="tg"><input type="checkbox" id="r-notify" ${R.notify?'checked':''}><span><b>Windows 右下角系统通知</b><br><small>需要在 Windows「设置 → 系统 → 通知」里允许 Chrome 发通知，并且不要开「勿扰」。</small></span></label>
  <label class="tg"><input type="checkbox" id="r-banner" ${R.banner?'checked':''}><span><b>游戏页面顶部横幅</b></span></label>
  <label class="tg"><input type="checkbox" id="r-ring" ${R.ring?'checked':''}><span><b>「规划」按钮上显示填充程度和红色数字</b></span></label></p>
  <p><button id="r-test">发一条测试通知</button> <small class="sub">只有点这个按钮才会发测试通知。</small></p></section>
  <section class="card"><h3>📅 接下来的提醒（北京时间）</h3><table><tr><th>时间</th><th>什么事</th><th>说明</th></tr>${list||'<tr><td colspan=3>暂时没有。</td></tr>'}</table>
  <p class="note">这些时间都是从你最近一次读到的存档里算出来的：存档读得越新越准。树果续上、蛋领走之后，下一次读档时旧提醒会自动消失。游戏没开着的时候读不到新存档，所以提醒按「最后一次读到的存档」来。</p></section>`}
document.addEventListener('change',e=>{const t=e.target;if(!window.PCP_REM_SAVE)return;const R=PCR.norm(window.PCP_REM);
  if(t.dataset&&t.dataset.rk){R.on[t.dataset.rk]=t.checked;window.PCP_REM_SAVE(R)}
  else if(t.id==='leadmin'){R.leadMin=+t.value;window.PCP_REM_SAVE(R)}
  else if(t.id==='r-notify'){R.notify=t.checked;window.PCP_REM_SAVE(R)}else if(t.id==='r-banner'){R.banner=t.checked;window.PCP_REM_SAVE(R)}else if(t.id==='r-ring'){R.ring=t.checked;window.PCP_REM_SAVE(R)}});
document.addEventListener('click',e=>{if(e.target.id==='r-test'&&window.PCP_TEST_NOTIFY)window.PCP_TEST_NOTIFY()});
// ---------- 主流程 ----------
const TABS=[['home','总览'],['bosses','首领'],['ug','地下'],['lv','练级'],['mega','超级石'],['farm','刷钱糖'],['taste','口味糖'],['breed','培育屋'],['dex','图鉴'],['box','我的'],['rem','提醒']];
let LASTTAB=null;
function render(){const sy=window.scrollY,same=LASTTAB===TAB;LASTTAB=TAB;if(!SNAP){$('#main').innerHTML=`<section class="card"><h3>还没有存档数据</h3><p>${window.PCP_HOWTO||'在游戏页点「刷新」读取。'}</p></section>`;return}
  const f={home,bosses,ug:underground,lv:leveling,mega,farm,taste,breed,dex,box,rem:reminderPage}[TAB];$('#tabs').innerHTML=TABS.map(([k,v])=>`<button data-t="${k}" class="${k===TAB?'on':''}">${v}</button>`).join('');
  $('#main').innerHTML='<div class="busy">计算中…</div>';setTimeout(()=>{try{$('#main').innerHTML=f();if(same)window.scrollTo(0,sy)}catch(e){$('#main').innerHTML='<section class="card warn">这一页算的时候出错了：'+esc(e.message)+'</section>';console.error(e)}
    const g=$('#goal');if(g)g.onchange=()=>{GOAL=g.value;localStorage.setItem('pcp-goal',GOAL);render()};const df=$('#dexf');if(df)df.onchange=()=>{DEXF=df.value;localStorage.setItem('pcp-dexf',DEXF);render()};const q=$('#q');if(q)q.oninput=()=>{for(const el of document.querySelectorAll('#boxg .mon'))el.style.display=el.textContent.includes(q.value)?'':'none'}},20)}
function setSnap(s,src){if(!s||!s.mons)return;s.src=src||s.src||'';SNAP=s;SH=C.shinyCtx(s);ugCache=null;localStorage.setItem('pcp-snap',JSON.stringify(s));
  daily(s);berryBanner();buddyIcon();const msg=diffNotify(s);$('#notice').innerHTML=msg.map(m=>`<div class="pill new">${esc(m)}</div>`).join('');$('#stamp').textContent='读取于 '+BJ(s.readAt);render()}
function buddyIcon(){const b=$('#buddy');if(!b||!SNAP)return;const m=(SNAP.mons||[]).find(x=>x.u===SNAP.buddy)||(SNAP.team&&(SNAP.mons||[]).find(x=>x.u===SNAP.team[0]));if(m){b.src=sprUrl(m.i,m.s);b.title='你的拍档：'+nm(m.i)+'（点我一下）'}}
function hopBuddy(){const b=$('#buddy');if(!b)return;b.classList.remove('hop');void b.offsetWidth;b.classList.add('hop')}
function showVer(){const v=$('#ver');if(v&&window.PCP_VERSION){v.hidden=false;v.textContent='v'+String(window.PCP_VERSION).replace(/(\.0)+$/,'')}const u=$('#updatebtn');if(u&&window.PCP_UPDATE)u.hidden=false}
document.addEventListener('click',e=>{if(e.target.id==='buddy'||e.target.id==='refresh')hopBuddy();if(e.target.id==='updatebtn'&&window.PCP_UPDATE){e.target.textContent='更新中…';window.PCP_UPDATE()}});
window.PCP_APP={setSnap,render,data:()=>D};
document.addEventListener('click',e=>{const sc=e.target.closest&&e.target.closest('[data-st]');if(sc){MSEL=MSEL===sc.dataset.st?null:sc.dataset.st;render();return}const t=e.target.closest('[data-t]');if(t){TAB=t.dataset.t;render()}if(e.target.id==='refresh'){if(window.PCP_REFRESH)window.PCP_REFRESH();else alert('网站版没法直接读游戏存档：请回到游戏页面，再点一次书签「PC规划器」。')}});
async function fromHash(){const m=location.hash.match(/#d=([A-Za-z0-9_-]+)/);if(!m)return false;
  const b=atob(m[1].replace(/-/g,'+').replace(/_/g,'/'));const u8=Uint8Array.from(b,c=>c.charCodeAt(0));
  const txt=await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();history.replaceState(null,'',location.pathname);setSnap(JSON.parse(txt),'书签读取');return true}
(async()=>{await loadData();const ok=await fromHash().catch(e=>{console.error(e);return false});if(!ok){const s=localStorage.getItem('pcp-snap');if(s)setSnap(JSON.parse(s),JSON.parse(s).src);else render()}
  showVer();if(window.PCP_ONREADY)window.PCP_ONREADY();if('Notification' in window&&Notification.permission==='default'){const b=$('#notif');if(b){b.hidden=false;b.onclick=()=>Notification.requestPermission().then(()=>b.hidden=true)}}})();
})();
