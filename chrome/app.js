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
async function loadData(){await (window.PCP_DATA_PROBE||Promise.resolve());const BASE=(window.PCP_DATA_BASE||'data/');const f=['meta','species','ug','boss','xp','mega','guides','dex','farm','taste','breed','evo'];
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
function monTag(m,extra=''){if(!m)return '';const ex=String(extra||'').replace(/^\s*·\s*/,'');const fav=m.fav?'<i class="ch fav" title="收藏">★</i>':'';
  return `<span class="mon${m.s?' shiny':''}${m.fav?' fav':''}">${sprImg(m.i,m.s)}<span class="mt"><b class="mn">${esc(nm(m.i))}</b><span class="chips">${fav}<i class="ch lv">${m.l} 级</i><i class="ch rk r${m.r}">${m.r} 阶</i>${m.s?'<i class="ch sh">异色</i>':''}${ex?`<i class="ch ex">${esc(ex)}</i>`:''}</span></span></span>`}
function ownedBest(){const o={};for(const m of SNAP.mons){const k=m.i;const s=C.statMult(m,SH);if(!o[k]||s>o[k]._s){m._s=s;o[k]=m}}return o}
function guideTeam(ids,own){return '<div class="gteam n'+Math.min(6,ids.length)+'">'+ids.map((id,i)=>{const m=own[id];
  return `<span class="slot ${m?'ok':'miss'}"><b>${i+1}</b>${sprImg(id,m&&m.s)}<span class="sn">${esc(nm(id))}</span>${m?`<small>有了 · ${m.l} 级 · ${m.r} 阶${m.s?' · 异色':''}</small>`:'<small>还没抓到</small>'}</span>`}).join('')+'</div>'}
function ourTeam(list,fmt){const arr=list.map(x=>x.m||x);return '<div class="gteam n'+Math.min(6,arr.length)+'">'+arr.map((m,i)=>`<span class="slot ok"><b>${i+1}</b>${sprImg(m.i,m.s)}<span class="sn">${esc(nm(m.i))}</span><small>${m.l} 级 · ${m.r} 阶${m.s?' · 异色':''}${fmt?fmt(list[i]):''}</small></span>`).join('')+'</div>'}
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
  <section class="card"><h3>✨ 异色图鉴加成（自己的异色按所属地区异色图鉴每满10%加2%，最多20%）</h3><table><tr><th>地区</th><th>异色图鉴</th><th>现在加成</th><th>下一档</th></tr>${shR}</table><ul>${nextSh.join('')||'<li>各地区都已满档</li>'}</ul><p class="note">自己的异色：按所属地区异色图鉴每满10%加2%，最多20%。抓哪个优先 = 该地区离下一档还差几只，优先列出现率高的普通野生种。</p></section>
  <section class="card"><h3>🆕 攻略数据和游戏的变化</h3><ul>${ch}</ul></section>
  <section class="card"><h3>📚 数据来源（上次更新，北京时间）</h3><table><tr><th>来源</th><th>版本</th><th>上次更新</th><th>用在哪</th></tr>${src}</table>
  <p class="note">游戏现在是 v${esc(M.game.version)}；攻略站有些表还是旧版本算的，下面凡是跟源码不一致的地方都标了「与网站差异」。</p></section>`}

// ---------- 共用小工具：地点写法、队伍卡（固定 6 格一排）、缓存 ----------
const REGCH={'关都':14,'城都':17,'丰缘':17,'神奥':18,'合众':18,'卡洛斯':18};
let CHNAME=null;
function chNames(){if(CHNAME)return CHNAME;CHNAME={};for(const fn of ['dex','mega','farm']){try{const txt=JSON.stringify(D[fn]||{});for(const m of txt.matchAll(/(关都|城都|丰缘|神奥|合众|卡洛斯)第(\d+)章「([^」]+)」/g))CHNAME[m[1]+'|'+m[2]]=m[3]}catch(e){}}return CHNAME}
// 攻略站的「#76 合众·传说徽章」是全游戏连着数的章节号；换成地区自己的第几章：合众第10章「传说徽章」
function place(x){let t=String(x??'');
  t=t.replace(/#(\d+)\s*(关都|城都|丰缘|神奥|合众|卡洛斯)[·\s]*/g,(all,n,rg)=>{let g=+n;for(const r of ['关都','城都','丰缘','神奥','合众','卡洛斯']){if(r===rg)break;g-=REGCH[r]}const nm=chNames()[rg+'|'+g];return nm?`${rg}第${g}章「${nm}」`:rg});
  t=t.replace(/((关都|城都|丰缘|神奥|合众|卡洛斯)第(\d+)章「([^」]+)」)\s*\4/g,'$1');
  return t}
const cacheGet=tag=>{try{return window.PCP_CACHE&&PCP_CACHE.getTag(tag)}catch(e){return null}};
const monBy=u=>SNAP.mons.find(m=>m.u===u);
const pct=w=>(Math.round(w*10000)/100).toFixed(2)+'%';
function monCard(m,i,opt={}){if(!m)return `<span class="slot empty"></span>`;
  return `<span class="slot ok${opt.cls?' '+opt.cls:''}">${i!=null?`<b>${i+1}</b>`:''}${sprImg(m.i,m.s)}<span class="sn">${esc(nm(m.i))}</span><small>${m.l} 级 · ${m.r} 阶${m.s?' · 异色':''}</small>${opt.note?`<small class="why">${opt.note}</small>`:''}</span>`}
// 固定一排 6 格（面板窄时自动 3+3），不够 6 只就补空格，卡片不会错位
function team6(list,opt={}){const arr=(list||[]).slice();const n=opt.slots||6;while(arr.length<n)arr.push(null);
  return `<div class="gteam six">${arr.map((x,i)=>monCard(x&&(x.m||x),opt.nonum?null:i,opt.note?{note:opt.note(x)}:{})).join('')}</div>`}
const ICON={rank:'💎',level:'📈',shiny:'✨',shinyWish:'✨',taste:'🍬',swap:'🔁'};
// ---------- 首领 / 团体战 ----------
let BGEN=localStorage.getItem('pcp-bgen')||'all';
let BOPEN=localStorage.getItem('pcp-bopen')||'';
const GENZ=[['kanto','关都'],['johto','城都'],['hoenn','丰缘'],['sinnoh','神奥'],['unova','合众'],['kalos','卡洛斯']];
const FORMBASE=()=>{const o={};for(const [f,b] of (D.species.forms||[]))o[f]=b;return o};
function genOf(id){const fb=FORMBASE();let x=+id;for(let k=0;k<4&&fb[x];k++)x=fb[x];
  for(const [k,r] of Object.entries(D.species.regions))if(x>=r.lo&&x<=r.hi)return k;
  for(const [k,r] of Object.entries(D.species.regions))if(+id>=r.lo&&+id<=r.hi)return k;return 'other'}
function bossRule(kind){const B=C.BOSSRULE;return kind==='mega'?B.mega:kind==='legend'||kind==='elite'?B.legend:B.plain}
function bossPlanFor(bid,size,rule){const hit=cacheGet('boss|'+bid+'|'+size);
  if(hit&&hit.res&&hit.res.team){const team=hit.res.team.map(monBy).filter(Boolean);if(team.length)return {team,win:hit.res.win,dealt:hit.res.dealt,cached:1,cand:null}}
  const p=C.bossPlan(bid,Object.values(ownedBest()),SH,size,rule);return p}
function winText(p){if(!p)return '';return p.win>=0.99995?'模拟 10,000 场全部打赢，胜率 100.00%':p.win<=0?`模拟 10,000 场里一次都没赢（平均打掉首领 ${(p.dealt*100).toFixed(0)}% 的血）`:`模拟胜率 <b>${pct(p.win)}</b>`}
function upLine(u){const m=monBy(u.u);
  const chg=u.w1>u.w0+0.005?`胜率 ${pct(u.w0)} → <b>${pct(u.w1)}</b>`:`胜率都是 ${pct(u.w0)}，但每回合多打首领 <b>${(u.dp*100).toFixed(1)}%</b> 的血`;
  return `<li class="${u.hypo?'hypo':''}"><span class="u-ic">${ICON[u.kind]||''}</span>${m?sprImg(m.i,m.s):''}<span class="u-t">${esc(u.txt)}${u.hypo?'（你现在没有，只是算给你看）':''}</span><span class="u-g">${chg}</span></li>`}
function bossDetail(b){const p=b.plan;if(!p)return `<p class="sub">你的宝可梦里暂时凑不出这只首领的队伍。</p>`;
  const size=b.size;let h=`<div class="hero-mini"><div class="hm-t">🏆 用你的宝可梦排的最好队伍：${winText(p)}</div>${team6(p.team,{slots:size>6?6:6})}</div>`;
  if(size>6)h+=`<div class="gteam six">${p.team.slice(6).map((m,i)=>monCard(m,i+6)).join('')}</div>`;
  const stable=p.win>=0.995;
  const ups=C.bossUps(b.bid,{...p,cand:p.cand||C.bossPlan(b.bid,Object.values(ownedBest()),SH,size,b.rule)?.cand||[]},SNAP.mons,SH,b.rule);
  const real=ups.filter(u=>!u.hypo);
  const seen=new Set();const steps=[];
  for(const u of ups.filter(u=>!u.hypo).concat(ups.filter(u=>u.hypo))){const key=(u.kind||'')+'|'+(monBy(u.u)||{}).i+'|'+(u.out||'');if(seen.has(key))continue;seen.add(key);
    const helps=u.w1>=u.w0-1e-9&&(u.w1>u.w0||(u.dd||0)>0.01||(u.dp||0)>0.01);if(!helps)continue;steps.push(u);if(steps.length>=3)break}
  const ord=['接下来第 1 步','接下来第 2 步','接下来第 3 步'];
  const stepGain=u=>{const dmg=(u.dd!=null?u.dd:u.dp)||0;return u.w1>u.w0+1e-9?`胜率从 ${pct(u.w0)} 升到 <b>${pct(u.w1)}</b>${dmg>0.005?`，平均打掉首领的血多 <b>${(dmg*100).toFixed(2)}%</b>`:''}`:`胜率都是 ${pct(u.w0)}，但平均打掉首领的血多 <b>${(dmg*100).toFixed(2)}%</b>`};
  if(!steps.length)h+=`<div class="next-card ok"><span class="nc-ic">✅</span><div class="nc-b"><div class="nc-t">${stable?'这队已经稳赢，没有还能让它更稳的升级。':'你现在的宝可梦里，没有哪一只升一升、换一换能让胜率变高。'}</div></div></div>`;
  else{h+=`<div class="steps"><div class="steps-h">想更稳，按这个顺序来</div><ol class="steplist">${steps.map((u,i)=>{const m=monBy(u.u);return `<li class="step ${u.hypo?'hypo':''}"><span class="step-n">${i+1}</span>${m?sprImg(m.i,m.s):''}<span class="step-t"><b>${ord[i]}：</b>${esc(u.txt)}${u.hypo?'（你现在没有，只是算给你看）':''}<br><span class="step-g">${stepGain(u)}</span></span></li>`}).join('')}</ol>${steps.length<3?`<p class="sub">除了上面这 ${steps.length} 步，没有别的升级能让它更稳了。</p>`:''}</div>`}
  h+=`<details class="why"><summary>看详情</summary><p class="sub">胜率是本规划器用你这些宝可梦的真实等级、阶数、异色，按游戏规则模拟 10,000 场算出来的，不是攻略站写的胜率。组队限制按游戏里的规则：每队最多 1 只超级进化；同一物种只能 1 只；莱希拉姆和焰白酋雷姆、捷克罗姆和暗黑酋雷姆不能同队；精英和传说超级团体战每队最多 1 只传说或幻兽。</p></details>`;
  return h}
function bossList(){const G=D.guides;const L=[];const kind=id=>(D.boss.kind||{})[id]||'legend';
  for(const [id,t] of Object.entries(G.legends))L.push({bid:+id,title:nm(+id),cat:'传说首领',size:6,rule:bossRule('legend')});
  for(const b of G.megaRaids)L.push({bid:+b.foe,title:b.zh,cat:'传说超级团体战',size:6,rule:bossRule('mega')});
  for(const b of G.bloc.bosses)L.push({bid:+b.id,title:b.zh,cat:'宝可方块首领',size:10,rule:bossRule('plain')});
  if(G.world&&G.world.boss!=null)L.push({bid:+G.world.boss,title:'阿尔宙斯（世界首领）',cat:'世界首领',size:6,rule:bossRule('plain')});
  for(const b of L){b.gen=genOf(b.bid);b.plan=bossPlanFor(b.bid,b.size,b.rule);b.model=C.bossIdx(b.bid)>=0}
  return L}
let RGEN=localStorage.getItem('pcp-rgen')||'all';
const RAIDCATS=['传说超级团体战','宝可方块首领'];
function bosses(mode){const G=D.guides;const isRaid=mode==='raid';const dr=G.dailyRaids;const day=dr.latest;const today=dr.days[day]||{};
  const RZ=Object.fromEntries(GENZ);const nToday=Object.keys(today).length;
  const open=localStorage.getItem('pcp-daily-open')==='1';
  let h=`<details class="card daily" id="dailydet" ${open?'open':''}><summary><span>✨ 今日异色团体战：${nToday} 个 · 点开看</span><span class="info" title="数据来自攻略站的每日录入，上次更新 ${esc(dr.at)}（北京时间）；每天北京时间 07:00 换新">ⓘ</span></summary>
    <div class="dgrid">${Object.entries(today).map(([rg,id])=>`<span class="dmini">${sprImg(+id,true)}<small>${esc(RZ[rg]||rg)}</small><b>${esc(nm(+id))}</b></span>`).join('')}</div></details>`;
  const L=bossList().filter(b=>isRaid?RAIDCATS.includes(b.cat):!RAIDCATS.includes(b.cat));
  const GENX=isRaid?RGEN:BGEN;
  const cant=b=>b.plan&&b.plan.win<0.5;
  const chips=[['all','全部'],...GENZ,['cant','我还打不过的']];
  h+=`<div class="chips-row">${chips.map(([k,z])=>`<button class="chip ${GENX===k?'on':''}" data-bg="${k}">${k==='cant'?'😣 ':''}${z}${k!=='all'&&k!=='cant'?` <small>${L.filter(b=>b.gen===k).length}</small>`:k==='cant'?` <small>${L.filter(cant).length}</small>`:''}</button>`).join('')}</div>`;
  h+=progFor(['boss'],'正在后台算首领队伍');
  const groups=GENX==='cant'?[['cant','😣 我还打不过的']]:GENX==='all'?[...GENZ]:GENZ.filter(g=>g[0]===GENX);
  const secs=[];
  if(isRaid){const shown=L.filter(b=>GENX==='cant'?cant(b):GENX==='all'?true:b.gen===GENX);
    for(const c of RAIDCATS){const sub=shown.filter(b=>b.cat===c);if(sub.length)secs.push([c==='传说超级团体战'?'⚔️ 传说超级团体战':'🍬 宝可方块首领',sub])}}
  else for(const [gk,gz] of groups){const list=L.filter(b=>gk==='cant'?cant(b):b.gen===gk);if(list.length)secs.push([gz,list])}
  for(const [gz,list] of secs){
    h+=`<section class="card bgen"><h3>${gz}</h3><div class="bgrid2">`+list.map(b=>{const p=b.plan;
      const badge=!p?'<span class="pill">凑不出队</span>':p.win>=0.995?'<span class="pill ok">稳赢</span>':p.win>=0.5?`<span class="pill ok">胜率 ${pct(p.win)}</span>`:`<span class="pill bad">胜率 ${pct(p.win)}</span>`;
      return `<button class="bmini ${BOPEN===String(b.bid)?'sel':''} ${p&&p.win<0.5?'weak':''}" data-bo="${b.bid}">${sprImg(b.bid,false)}<span class="bn">${esc(b.title)}</span><small class="bc">${esc(b.cat)}</small>${badge}</button>`}).join('');
    const ob=list.find(b=>String(b.bid)===BOPEN);if(ob)h+=`<div class="bdetail card" id="bdetail"><div class="dhead"><h3>${sprImg(ob.bid,false)} ${esc(ob.title)} <small class="bc">${esc(ob.cat)}</small></h3><button class="dclose" data-dclose="boss" title="收起这个详情">✕ 关闭</button></div>${bossDetail(ob)}</div>`;
    h+=`</div></section>`}
  return h}
// ---------- 地下 ----------
let ugCache=null;
const UG_ICON={flooded:'🌊',volcanic:'🌋',crystal:'💎',dark:'🌑',ancient:'🏛️',galleries:'🖼️'};
function underground(){const all=SNAP.mons;
  const prog=window.PCP_CACHE?PCP_CACHE.progress():{running:false};
  if(!ugCache){ugCache={};for(const b of C.ugBiomes()){const hit=cacheGet('ug|'+b);
    if(hit&&hit.res&&hit.res.team){const team=hit.res.team.map(monBy).filter(Boolean);ugCache[b]={r100:{team,floor:hit.res.floor},up:hit.res.up,cached:1}}
    else if(!prog.running){ugCache[b]={r100:C.ugBest(b,all,SH,100)}}
    else ugCache[b]={r100:null,pending:1}}}
  const day=cacheGet('ugday');
  const slots=(SNAP.under&&SNAP.under.slots||[]).map(s=>({theme:s.theme,mons:(s.mons||[]).map(monBy).filter(Boolean),floor:s.floor}));
  const todayKeys=new Set();try{JSON.stringify([SNAP.under&&SNAP.under.next,SNAP.under&&SNAP.under.shown]).replace(/"(flooded|volcanic|crystal|dark|ancient|galleries)"/g,(_,k)=>todayKeys.add(k))}catch(e){}
  let h=progFor(['ug','cur'],'正在算地下各区');
  const monTagS=m=>`${esc(nm(m.i))}（${m.l} 级 · ${m.r} 阶${m.s?' · 异色':''}）`;
  if(day&&day.res&&day.res.plan&&day.res.plan.length){const P=day.res.plan;const tot=P.reduce((a,p)=>a+(p.floor||0),0);
    const ztxt=(day.res.zones||P.map(p=>p.b)).map(b=>BIOME[b]||b).join('、');
    h+=`<section class="card hero-card"><h3>🗓️ 今天地下全天计划</h3>
    <p>游戏规定每只宝可梦每天只能去地下一次，按每只算，每天北京时间 07:00 重新算一天（冬令时）。下面把${day.res.zonesKnown?`今天可选的区（${esc(ztxt)}）`:`所有区（存档里还没读到今天开了哪几个区，先按全部 ${(day.res.zones||[]).length} 个区排）`}放在一起排，同一只不会分给两个区，今天已经去过的也不会再排。${day.res.joint?`这是一起排出来的最好结果，比一个区一个区挑最好的多打 <b>${Math.max(0,day.res.total-day.res.greedyTotal).toFixed(0)}</b> 层。`:'这是一个区一个区挑最好的结果。'}</p>
    <div class="daygrid">${P.map(p=>{const ms=p.team.map(monBy).filter(Boolean);return `<div class="dayz"><div class="dayz-h">${UG_ICON[p.b]||''} <b>${BIOME[p.b]||p.b}</b>　平均到第 <b>${p.floor.toFixed(0)}</b> 层</div>${team6(ms,{slots:3})}</div>`}).join('')}</div>
    <div class="daytot">全天合计：平均 <b>${tot.toFixed(0)}</b> 层</div>
    <p class="sub">今天还能派 ${day.res.runs} 趟（每天 ${day.res.perDay} 趟，已经派了 ${(SNAP.under&&SNAP.under.sent)||0} 趟）。</p>`;
    const ups=(day.res.ups||[]).filter(u=>u.d>0.3);
    if(ups.length){h+=`<h4>想让全天更多层，先做这些（按全天多打的层数排）</h4><table class="uptab"><tr><th>顺序</th><th>做什么</th><th>全天合计</th><th>多打</th></tr>${ups.map((u,i)=>{const m=monBy(u.u);return `<tr><td>${i+1}</td><td>${ICON[u.kind]||''} ${m?sprImg(m.i,m.s,'ti'):''}${esc(u.txt)}</td><td>${u.before.toFixed(1)} → <b>${u.after.toFixed(1)}</b> 层</td><td><b>+${u.d.toFixed(1)}</b> 层</td></tr>`}).join('')}</table><p class="sub">升阶要到 100 级才能升，升完会回到 5 级，要重新练满，上面的提升才算数。</p>`}
    else h+=`<p class="sub">现在手里的宝可梦，升阶、练级、换异色、喂口味糖，都不会让全天合计明显变多。</p>`;
    h+=`</section>`}
  else if(prog.running) h+=`<section class="card"><h3>🗓️ 今天地下全天计划</h3>${progFor(['ugday'],'正在算今天的全天计划')}</section>`;
  // 顶部结论：你现在的地下队伍
  if(slots.length){h+=`<section class="card hero-card"><h3>⛏️ 你现在的地下队伍</h3>`+slots.map(t=>{const d=t.mons.length?C.ugDepth(t.theme,t.mons,SH):null;
      return `<div class="cur-ug"><div class="cur-h">${UG_ICON[t.theme]||''} <b>${BIOME[t.theme]||t.theme||'?'}</b>　你现在的地下队伍平均能打到<b>第 ${d?d.toFixed(0):'?'} 层</b></div>${team6(t.mons,{slots:3})}</div>`}).join('')+`</section>`}
  else h+=`<section class="card hero-card"><h3>⛏️ 你现在没有派出去的地下队伍</h3><p>下面按每个区列出用你的宝可梦能排出的最好队伍，以及先升谁能多打几层。</p></section>`;
  // 今天的派出计划
  h+=resourceCard();
  for(const b of C.ugBiomes()){const R=ugCache[b].r100,B=D.ug.biomes[b];
    const typ=B.types.map(t=>TYPEZ[String(t).toLowerCase()]||t).join('/');
    const mine=slots.find(t=>t.theme===b);const mineD=mine&&mine.mons.length?C.ugDepth(b,mine.mons,SH):null;
    // 全天计划已经把一些宝可梦派给别的区（一天一只只能去一次），单独看这区时不能再用它们
    const dayP=day&&day.res&&day.res.plan?day.res:null;
    if(dayP&&dayP.zoneExcl&&dayP.zoneExcl[b]){const ex=dayP.zoneExcl[b];const et=ex.team.map(monBy).filter(Boolean);
      const other=[...new Set(dayP.plan.filter(p=>p.b!==b).flatMap(p=>p.team.map(String)))];
      const clash=R&&R.team.some(m=>other.includes(String(m.u)));
      if(clash||dayP.plan.some(p=>p.b===b)){const inPlan=dayP.plan.find(p=>p.b===b);
        h+=`<details class="card" ${todayKeys.has(b)||mine?'open':''}><summary>${UG_ICON[b]||''} <b>${BIOME[b]}（${typ}）</b>${todayKeys.has(b)?' <span class="pill ok">今天可选</span>':''} → 不算派去别的区的，最好平均到 <b>第 ${ex.floor.toFixed(0)} 层</b></summary>`;
        h+=`<div class="hero-mini"><div class="hm-t">🏆 ${inPlan?'全天计划里这一区派这三只':'这区最好的队伍（不算全天计划里已经派给别的区的宝可梦）'}：平均到第 <b>${ex.floor.toFixed(0)}</b> 层</div>${team6(et,{slots:3})}</div>`;
        if(clash)h+=`<p class="sub">这一区单看的最好队伍里有已经排进全天计划别的区的宝可梦，所以这里换成上面这队。</p>`;
        h+=`</details>`;continue}}
    h+=`<details class="card" ${todayKeys.has(b)||mine?'open':''}><summary>${UG_ICON[b]||''} <b>${BIOME[b]}（${typ}）</b>${todayKeys.has(b)?' <span class="pill ok">今天可选</span>':''} ${R?`→ 你的最好队伍平均到 <b>第 ${R.floor.toFixed(0)} 层</b>`:''}</summary>`;
    if(R){
      // 比较基准：这一区你现在派的队伍；没有就用最好队伍本身
      const baseTeam=mine?mine.mons:R.team;const base=mine?mineD:R.floor;
      const gain=R.floor-base;
      if(!mine||gain>0.5){h+=`<div class="hero-mini"><div class="hm-t">🏆 ${mine?'比你现在这一区的队伍更好的':'用你的宝可梦能排的最好队伍'}${mine?`：<b>比你现在多打 +${gain.toFixed(0)} 层</b>`:`：平均到第 <b>${R.floor.toFixed(0)}</b> 层`}</div>${team6(R.team,{slots:3})}</div>`}
      else h+=`<div class="hero-mini ok"><div class="hm-t">✅ 你现在这一区的队伍已经是最好的，不用动</div></div>`;
      const up=(ugCache[b].up||[]).filter(u=>u.d>0.3);
      const top=up.find(u=>!u.hypo);
      if(top){const m=monBy(top.gu)||all.find(x=>x.i===top.i);
        h+=`<div class="next-card"><span class="nc-ic">${ICON[top.kind]||'⬆️'}</span><div class="nc-b"><div class="nc-t">下一步：${esc(top.t)}，预计<b>平均多打 ${top.d.toFixed(1)} 层</b></div></div>${m?sprImg(m.i,m.s,'nc-spr'):''}</div>`}
      else h+=`<div class="next-card ok"><span class="nc-ic">✅</span><div class="nc-b"><div class="nc-t">你现在这队已经是最好的，不用动</div></div></div>`;
      if(up.length){h+=`<h4>想打更深，可以这样做（按多打的层数排）</h4><ol class="up ups">${up.map(u=>{const m=monBy(u.gu);return `<li class="${u.hypo?'hypo':''}"><span class="u-ic">${ICON[u.kind]||''}</span>${m?sprImg(m.i,m.s):''}<span class="u-t">${esc(u.t)}${u.hypo?'（你现在没有，只是算给你看）':''}</span><span class="u-g">比你现在多打 <b>+${u.d.toFixed(1)}</b> 层</span></li>`}).join('')}</ol>`}
    }
    h+=`<details class="why"><summary>看详情</summary><p class="sub">层数都是本规划器用你存档里这些宝可梦的真实等级、阶数和异色，按游戏里的规则模拟出来的，不照搬攻略站写的层数。规则：100 层起对手满级，100 层后每 50 层对手多 1 阶（最多 5 阶）；每 10 层一个守卫；每层 17% 遇到营地回满。</p></details>`;
    h+='</details>'}
  return h}
// ---------- 给谁用：手里能花的资源（晶洞、传说属性宝石）----------
const GEODES_ZH=['普通晶洞','少见晶洞','稀有晶洞','传说晶洞','至高晶洞'];
const gemTierOf=id=>{const y=(D.species.sp[id]||{}).y??2;return y===5?4:Math.max(0,Math.min(3,y))};
const fl1=x=>(Math.round(x*10)/10).toString();
function resourceCard(){const U=SNAP.under||{};const gems=U.gems||{};const geo=U.geodes||[];
  const legendGems=Object.entries(gems).filter(([k,v])=>/:3$/.test(k)&&v>0);
  const geoN=geo.reduce((a,b)=>a+(+b||0),0);
  if(!legendGems.length&&!geoN)return '';
  let h=`<section class="card hero-card rescard"><h3>🎁 手里的资源给谁用</h3>`;
  if(geoN)h+=`<p class="res-line">🪨 你有${geo.map((n,i)=>n?` ${GEODES_ZH[i]||'晶洞'} ${n} 个`:'').filter(Boolean).join('、')}。晶洞敲开以后出什么宝石是随机的，属性和稀有度都是随机的，所以没法提前指定给谁。敲出来是宝石，就按下面的办法分。</p>`;
  if(!legendGems.length)h+=`<p class="res-line">💎 你现在手里没有传说属性的宝石。</p>`;
  for(const [k,n] of legendGems){const ty=k.split(':')[0].toLowerCase();const tz=TYPEZ[ty]||ty;
    const cands=SNAP.mons.filter(m=>m.l>=100&&m.r<5&&gemTierOf(m.i)===3&&((D.species.sp[m.i]||{}).t||[]).map(t=>String(t).toLowerCase()).includes(ty)&&m.r+1<=n);
    const res=[];
    for(const m of cands){const up={...m,_o:{rank:m.r+1}},now5={...m,_o:{rank:m.r+1,level:5}};const chips=[];let score=0;
      let ug=0,ugNow=0;
      for(const b of C.ugBiomes()){const uc=ugCache&&ugCache[b]&&ugCache[b].r100;if(!uc||!uc.team)continue;const team=uc.team;if(team.length<3)continue;
        const base=C.ugDepth(b,team,SH,100,60,3);let bd=0,bn=0;const kk=team.findIndex(x=>x.u===m.u);
        for(let i=0;i<3;i++){if(kk>=0&&kk!==i)continue;const t1=team.slice(),t2=team.slice();if(kk<0){t1[i]=up;t2[i]=now5}else{t1[i]={...team[i],_o:{rank:m.r+1}};t2[i]={...team[i],_o:{rank:m.r+1,level:5}}}
          if(!C.teamLegal(t1,C.BOSSRULE.ug||{}))continue;bd=Math.max(bd,C.ugDepth(b,t1,SH,100,60,3)-base);}
        if(bd>0.3){ug+=bd;chips.push(`地下${BIOME[b]||''} +${fl1(bd)} 层`)}}
      const bosses=bossList().filter(bo=>bo.model);
      let bn=0,bsum=0;const btxt=[];
      for(const bo of bosses){const bid=bo.bid;const p=bo.plan;if(!p||!p.team||!p.team.length)continue;
        const team=p.team;const base=C.bossWin(bid,team,SH).win;let best=0;
        for(let i=0;i<team.length;i++){const t=team.slice();if(team.some(x=>x.u===m.u)){if(team[i].u!==m.u)continue;t[i]={...team[i],_o:{rank:m.r+1}}}else t[i]=up;
          if(!C.teamLegal(t,bo.rule))continue;best=Math.max(best,C.bossWin(bid,t,SH).win-base)}
        if(best>0.02){bn++;bsum+=best;btxt.push(`${bo.title} 胜率 +${Math.round(best*100)}%`)}}
      if(bn)chips.push(`首领 ${bn} 个胜率变高${btxt.length?'（'+btxt.slice(0,2).join('，')+'）':''}`);
      score=ug*10+bsum*20;
      res.push({m,ug,chips,score})}
    res.sort((a,b)=>b.score-a.score);
    const top=res[0];
    const need=(top&&top.m.r+1)||1;
    if(top&&top.score>0)h+=`<div class="next-card"><span class="nc-ic">💎</span><div class="nc-b"><div class="nc-t">把手里的 ${n} 颗传说${esc(tz)}属性宝石拿 ${need} 颗给 <b>${esc(nm(top.m.i))}</b> 升到 ${top.m.r+1} 阶，预计${esc(top.chips.join('、'))}</div><div class="nc-s">升阶以后它会回到 5 级，要重新练到 100 级，上面的提升才算数。</div>${res.length>1&&res[1].score>0?`<div class="nc-s">如果想给别的，第二选择是 ${esc(nm(res[1].m.i))}，给它升到 ${res[1].m.r+1} 阶的话，预计${esc(res[1].chips.join('、'))}。</div>`:''}</div>${sprImg(top.m.i,top.m.s,'nc-spr')}</div>`;
    else if(!cands.length)h+=`<p class="res-line">💎 传说${esc(tz)}属性宝石 ${n} 颗：你手里没有 100 级、还没到 5 阶、而且要用传说${esc(tz)}属性宝石升阶的宝可梦，先留着。</p>`;
    else h+=`<p class="res-line">💎 你有 ${n} 颗传说${esc(tz)}属性宝石，给谁用还在核算，下一版补上。</p>`}
  h+=`<details class="why"><summary>看详情</summary><p class="sub">升阶要用和这只宝可梦属性相同、稀有度相同的宝石，颗数等于目标阶数。必须 100 级才能升，升完回到 5 级。这些提升是本规划器拿你存档里的宝可梦，按游戏里的规则模拟出来的。「传说电」指的是游戏里的「传说电属性宝石」。</p></details></section>`;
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
function lvData(goal){const hit=cacheGet('lv|'+goal);if(hit&&hit.res&&hit.res.c)return hit.res.c;
  if(window.PCJ&&goal.startsWith('boss:')){try{return PCJ.run({k:'lv',goal},SNAP,'page').c}catch(e){return null}}
  return null}
function lvSentence(x,goal){const m=x.m;const T=levelTimes(m);const f=T.t.f;const time=f&&!f.done?`，要 ${f.hm!=null?fh(f.hm):fh(f.hs)}`:'';
  const act=x.mode==='rank'?`给它升到 ${x.to} 阶`:'练满它';
  if(goal.startsWith('ug:'))return `${act}，地下平均多打 <b>${x.g.toFixed(1)} 层</b>${x.why?`（${esc(x.why)}）`:''}${time}。`;
  const tgt=nm(+goal.slice(5));
  if(x.dw>0.005)return `${act}，打${esc(tgt)}的胜率 <b>+${(x.dw*100).toFixed(0)}%</b>${time}。`;
  return `${act}，打${esc(tgt)}胜率不变，但每回合多打首领 <b>${((x.dp||0)*100).toFixed(1)}%</b> 的血${time}。`}
function leveling(){const all=SNAP.mons;let opts='<option value="ug:all">地下（全部6个区）</option>'+C.ugBiomes().map(b=>`<option value="ug:${b}">地下：${BIOME[b]}</option>`).join('');
  const day=D.guides.dailyRaids.days[D.guides.dailyRaids.latest]||{};
  opts+=Object.values(day).map(id=>`<option value="boss:${id}">今日团体战：${esc(nm(id))}</option>`).join('')+D.guides.megaRaids.map(b=>`<option value="boss:${b.foe}">超级团体战：${esc(b.zh)}</option>`).join('')+Object.keys(D.guides.legends).filter(id=>C.bossIdx(+id)>=0).map(id=>`<option value="boss:${id}">传说：${esc(nm(id))}</option>`).join('');
  opts=opts.replace(`value="${GOAL}"`,`value="${GOAL}" selected`);
  const prog=window.PCP_CACHE?PCP_CACHE.progress():{running:false};
  let data=lvData(GOAL);
  if(!data&&window.PCP_CACHE&&window.PCJ){try{PCP_CACHE.schedule(SNAP,D.guides,D.meta,(window.PCP_VERSION||'0')+'|calc4',{jobs:[{k:'lv',goal:GOAL}]})}catch(e){}}
  const list=(data||[]).map(x=>({...x,m:monBy(x.u)})).filter(x=>x.m);
  const good=list.filter(x=>x.g>0.0005).sort((a,b)=>b.g-a.g);
  const rest=list.filter(x=>!(x.g>0.0005));
  const top=good[0];
  let h=`<section class="card"><h3>📈 练级：先练谁</h3><label>先为哪件事练：<select id="goal">${opts}</select></label></section>`;
  if(!data)return h+`<section class="card">${(progFor(['lv'],'正在算练级帮助')||'<p class="sub">正在算练级帮助…</p>')}</section>`;
  if(top)h+=`<div class="next-card"><span class="nc-ic">${top.mode==='rank'?'💎':'📈'}</span><div class="nc-b"><div class="nc-t">下一步：${lvSentence(top,GOAL)}</div></div>${sprImg(top.m.i,top.m.s,'nc-spr')}</div>`;
  else h+=`<div class="next-card ok"><span class="nc-ic">✅</span><div class="nc-b"><div class="nc-t">这个目标下，练级或升阶都不会让结果变好，不用为它专门练谁。</div></div></div>`;
  h+=`<div class="lvlist">${good.map(x=>levelRow(x.m,`<span class="lead">${lvSentence(x,GOAL)}</span>`)).join('')}</div>`;
  if(false&&rest.length)h+=`<details class="card rest"><summary>其他（没帮助）：${rest.length} 只</summary><div class="lvlist">${rest.sort((a,b)=>(b.m.fav|0)-(a.m.fav|0)||b.m.l-a.m.l).map(x=>levelRow(x.m,'')).join('')}</div></details>`;
  h+=`<details class="card why"><summary>看详情</summary><p class="sub">排序按「这只练满或升一阶后，对你选的目标提升多少」从大到小。地下看平均多打几层；首领看模拟胜率，胜率已经 100% 时看每回合多打首领多少血。时间分两种：按游戏规则算的模拟速度（巨人洞窟、关动画、开凰梨果、在线、不跳过阿戴克、自动换人关），和按你最近真实涨的经验算的实测速度。</p></details>`;
  return h}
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
  const data=lvData(GOAL);
  if(!data)return `<section class="card strip"><h3>⏱️ 快到线了</h3><p class="sub">正在算哪些宝可梦练了真的有用，算好了再列出来。</p></section>`;
  const gain=new Map(data.filter(x=>x.g>0.0005).map(x=>[x.u,x]));
  for(const m of SNAP.mons){if(m.l>=100)continue;const gx=gain.get(m.u);if(!gx)continue;const T=levelTimes(m);
    for(const [k,nameZ] of [['y','黄糖线'],['r','红糖线'],['f','100 级']]){const v=T.t[k];if(!v||v.done)continue;items.push({m,nameZ,L:v.L,hs:v.hs,hm:v.hm,me:T.me,gx});break}}
  items.sort((a,b)=>b.gx.g-a.gx.g);const top=items.slice(0,5);
  const rows=top.map(x=>`<div class="strip-i">${monTag(x.m)}<div class="strip-t"><span class="to">离${x.nameZ}（${x.L} 级）还差：</span><span class="tm s">按规则算大约 <b>${fh(x.hs)}</b></span><span class="tm m">${x.me.ok?(x.hm!=null?'按你最近的速度大约 <b>'+fh(x.hm)+'</b>':'最近没涨经验'):'你自己的速度还在记录中'}</span><span class="tm g">${lvSentence({...x.gx,m:x.m},GOAL)}</span></div></div>`).join('');
  return `<section class="card strip"><h3>⏱️ 快到线了（练了真的有用的）</h3>${rows||'<p class="sub">队伍里没有值得盯的。</p>'}<p class="sub">只列练到下一条线以后，对你选的练级目标（${esc(goalName(GOAL))}）模拟有提升的宝可梦，按提升从大到小排。完整表格在「练级」页。</p></section>`}
function goalName(g){if(g==='ug:all')return '地下全部 6 个区';if(g.startsWith('ug:'))return '地下'+(BIOME[g.slice(3)]||'');if(g.startsWith('boss:'))return nm(+g.slice(5));return g}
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
/* 白天/夜晚：游戏源码 DAYTIME（bundle）——早上从 8 点、白天从 10 点、夜晚从 20 点；野生判定里早上算作白天。
   这里的钟点按北京时间（与 weather-7d.json 的 bj/hour 一致）。只按白天/夜晚拼连续时段；有天气要求的石头另看推荐路线。 */
const DAYRULE={morning:8,day:10,night:20,src:'游戏源码 DAYTIME + weather-7d.json（北京时间 hour）'};
function phaseAt(h){h=((h%24)+24)%24;return (h>=DAYRULE.night||h<DAYRULE.morning)?'night':(h>=DAYRULE.day?'day':'morning')}
function wildPhase(h){const p=phaseAt(h);return p==='morning'?'day':p}
function tagsOfStone(s){const t=new Set();for(const sp of s.spots||[])for(const f of sp.f||[])for(const w of (f.w||[])||[])t.add(w);if(s.when)t.add(s.when);return t}
function availRanges(s){const tags=tagsOfStone(s);const times=[...tags].filter(x=>x==='day'||x==='night');
  const weather=[...tags].filter(x=>x!=='day'&&x!=='night');
  if(s.raidWin&&s.raidWin.length&&!(s.spots&&s.spots.length))return {kind:'raid',ranges:[],weather,note:'只靠团体战掉落'};
  // 有的地点不看天气（夜里就行，或者任何时候都行）时，不算“要等天气”
  const freeSpot=(s.spots||[]).some(sp=>(sp.f||[]).some(f=>{const w=f.w||[];return !w.some(x=>x!=='day'&&x!=='night')}));
  if(weather.length&&freeSpot){const times2=times.length?times:['day','night'];
    const want2=new Set(times2.map(x=>x==='morning'?'day':x));const on2=Array.from({length:24},(_,h)=>want2.has(wildPhase(h)));
    const ranges2=[];let i2=0;while(i2<24){if(!on2[i2]){i2++;continue}let j2=i2;while(j2<24&&on2[j2])j2++;
      const lab=(want2.has('night')&&!want2.has('day'))?'每天 夜晚':(want2.has('day')&&!want2.has('night'))?'每天 白天（含早上）':'每天';
      ranges2.push({a:i2,b:j2,label:`${lab} ${String(i2).padStart(2,'0')}:00–${String(j2%24).padStart(2,'0')}:00（北京时间）`});i2=j2}
    const hh2=+new Date().toLocaleString('en-US',{timeZone:'Asia/Shanghai',hour12:false,hour:'2-digit'});
    if(want2.size===2)return {kind:'always',ranges:[{label:'全天都可以刷（不限白天夜晚）',live:true}],weather:[]};
    return {kind:'tod',ranges:ranges2,weather:[],live:on2[hh2],hour:hh2}}
  if(weather.length)return {kind:'weather',ranges:[],weather,note:'要特定天气，请看下面「推荐路线」'};
  if(!times.length)return {kind:'always',ranges:[{label:'全天都可以刷（不限白天夜晚）',live:true}],weather};
  const want=new Set(times.map(x=>x==='morning'?'day':x));
  // 合并一天里满足的小时为连续段
  const on=Array.from({length:24},(_,h)=>want.has(wildPhase(h)));
  const ranges=[];let i=0;while(i<24){if(!on[i]){i++;continue}let j=i;while(j<24&&on[j])j++;
    const lab=(want.has('night')&&!want.has('day'))?'每天 夜晚':(want.has('day')&&!want.has('night'))?'每天 白天（含早上）':'每天';
    ranges.push({a:i,b:j,label:`${lab} ${String(i).padStart(2,'0')}:00–${String(j%24).padStart(2,'0')}:00（北京时间）`});i=j}
  const h=new Date().toLocaleString('en-US',{timeZone:'Asia/Shanghai',hour12:false,hour:'2-digit'});
  const hh=+h;const live=on[hh];
  return {kind:'tod',ranges,weather,live,hour:hh}}
// 天气预报里的超级石时段（site/data/mega.json windows，北京时间）。note 里按小时分段写了每段的天气和这一段能刷的石头；
// 一段时间里天气变了时，只取这段石头真正能掉的那几个小时。
function megaForecastEnd(){const W=(D.mega&&D.mega.windows)||[];let e=0;for(const w of W){const t=new Date(w.e.replace(' ','T')+':00+08:00').getTime();if(t>e)e=t}return e}
function stoneForecast(zh){const W=(D.mega&&D.mega.windows)||[];const out=[];
  const P=x=>new Date(x.replace(' ','T')+':00+08:00').getTime();
  for(const w of W){if(!(w.st||[]).includes(zh))continue;
    const ws=P(w.s),we=P(w.e);const wd=w.s.slice(0,10);
    const segs=[];const re=/(\d\d:\d\d)-(\d\d:\d\d) ((?:白天|夜间|清晨|黄昏|早上)[^：:]*?)[：:]\s*([^。；;]+)/g;let m;
    while((m=re.exec(w.note||'')))segs.push({a:m[1],b:m[2],wx:m[3],list:m[4].split(/[；;]/)[0].split('、').map(x=>x.trim())});
    const mine=segs.filter(g=>g.list.includes(zh));
    if(!mine.length){if(!segs.length)out.push({s:ws,e:we,ch:w.ch,wx:''});continue}
    for(const g of mine){let st=new Date(wd+'T'+g.a+':00+08:00').getTime();if(st<ws-60000)st+=86400e3;let en=new Date(wd+'T'+g.b+':00+08:00').getTime();if(en<=st)en+=86400e3;
      if(st<ws)st=ws;if(en>we)en=we;if(en<=st)continue;
      out.push({s:st,e:en,ch:w.ch,wx:g.wx})}}
  out.sort((a,b)=>a.s-b.s);
  // 同一地点前后相接的时段合成一段
  const mg=[];for(const x of out){const l=mg[mg.length-1];if(l&&l.ch===x.ch&&x.s<=l.e+60000&&l.wx===x.wx){l.e=Math.max(l.e,x.e)}else mg.push({...x})}
  return mg}
// 超级石刷取进度（只读存档里的判定次数）。n=打倒对应家族的判定，q=拾取点判定。
function megaSeenStore(){try{return JSON.parse(localStorage.getItem('pcp-mega-seen')||'{}')||{}}catch(e){return {}}}
function noteMegaSeen(k,x){const S=megaSeenStore();if(!S[k]||S[k].x>x){if(!S[k])S[k]={t:Date.now(),x};else S[k].x=Math.min(S[k].x||x,x);S[k].last=Date.now();try{localStorage.setItem('pcp-mega-seen',JSON.stringify(S))}catch(e){}}return S[k]}
function megaFarmLine(s0,spotU){const M=(SNAP&&SNAP.mega)||{};const key=s0.k;const n=+(M.n&&M.n[key]||0),q=+(M.q&&M.q[key]||0);
  // 有拾取点概率时用「地点份额 × 掉率」估期望场次；否则用家族掉率
  let p=0,ch='';if(s0.rate&&spotU&&spotU.length){p=spotU[0].p*(s0.rate||0);ch=spotU[0].ch}else if(s0.rate)p=s0.rate;
  const X=Math.max(n,q); // 两种计数都是判定次数；有拾取点时 q 更贴近拾取，n 贴近家族
  const which=q>0&&spotU&&spotU.length?'拾取点':'家族';
  const trials=q>0&&spotU&&spotU.length?q:n;
  if(trials>0)noteMegaSeen(key,trials);
  const seen=megaSeenStore()[key];
  const expect=p>0?Math.round(1/p):null;
  const got=p>0&&trials>0?1-Math.pow(1-p,trials):0;
  let h='';
  if(expect)h+=`🎯 ${ch?`在 ${esc(ch)} `:''}平均还要约 <b>${expect}</b> 场判定出一颗（每场约 ${(p*100).toFixed(p*100>=1?1:3)}%）`;
  else if(s0.rate)h+=`🎯 打倒这一种族的野生宝可梦，约 ${(s0.rate*100).toFixed(0)}% 掉一颗`;
  if(trials>0){h+=(h?'<br>':'')+`📊 已经刷了 <b>${trials}</b> 次${which}判定${SNAP.battles?`（存档里一共打了 ${SNAP.battles} 场战斗）`:''}；按现在这个概率，到现在本该出到的机会大约是 <b>${(got*100).toFixed(1)}%</b>`}
  else h+=(h?'<br>':'')+`📊 存档里还没有这颗石头的判定次数（读档后打过才会记）`;
  if(seen&&seen.t){const mins=Math.max(0,Math.round((Date.now()-seen.t)/60000));const dd=new Date(seen.t+8*3600e3);const z=n=>String(n).padStart(2,'0');
    h+=`<br><small class="sub">本机从 ${z(dd.getUTCMonth()+1)}-${z(dd.getUTCDate())} ${z(dd.getUTCHours())}:${z(dd.getUTCMinutes())} 起开始记（北京时间）${mins?`，已经过了 ${mins<60?mins+' 分钟':(mins/60).toFixed(1)+' 小时'}`:''}。时长只按本机记录，不猜一场打多久。</small>`}
  return h}
function mega(){const now=Date.now();const parse=x=>new Date(x.replace(' ','T')+':00+08:00').getTime();
  const sd=t=>{const d=new Date(t+8*3600e3);const z=n=>String(n).padStart(2,'0');return `${z(d.getUTCMonth()+1)}-${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`};
  const st=D.mega.stones.map(s=>{const g=!!SNAP.mega.g[s.k],sh=!!SNAP.mega.s[s.k];
    const av=availRanges(s);
    const raids=[];for(const [a,b] of (s.raidWin||[])){if(parse(b)>now)raids.push({s:a,e:b})}
    raids.sort((x,y)=>parse(x.s)-parse(y.s));const r0=raids[0];
    const live=!!(av.live)||!!(r0&&parse(r0.s)<=now&&parse(r0.e)>now);
    let soon=Infinity;if(r0)soon=Math.min(soon,parse(r0.s));
    if(av.kind==='tod'&&av.ranges.length&&!av.live){const hh=av.hour;for(const rg of av.ranges){let a=rg.a;if(a<=hh)a+=24;const t=new Date();const bj=new Date(t.toLocaleString('en-US',{timeZone:'Asia/Shanghai'}));bj.setHours(a%24,0,0,0);if(a>=24)bj.setDate(bj.getDate()+1);soon=Math.min(soon,bj.getTime())}}
    if(av.kind==='always')soon=0;
    // 天气预报时段（按 note 分段，只算这颗石头真正能掉的小时）
    const fc=stoneForecast(s.zh).filter(x=>x.e>now);const fcNow=fc.find(x=>x.s<=now);const fcNext=fc.find(x=>x.s>now);
    let live2=live;if(fcNow)live2=true;
    let soon2=soon;if(av.kind==='weather'){soon2=fcNow?0:(fcNext?fcNext.s:Infinity)}
    return {s,g,sh,av,raids,live:live2,soon:soon2,fc,fcNow,fcNext,done:g&&sh}});
  st.sort((a,b)=>(a.done-b.done)||(b.live-a.live)||(a.soon-b.soon)||a.s.zh.localeCompare(b.s.zh,'zh'));
  const ng=st.filter(x=>x.g).length,ns=st.filter(x=>x.sh).length,tot=st.length;
  const card=r=>{const cls=r.done?'full'+(r.sh?' sh2':''):(r.g||r.sh)?'part':'none';
    let when='';if(r.done)when='<div class="when">已经集齐了</div>';
    else if(r.av.kind==='weather'){const shortCh=x=>{const t=place(x||'');const m=t.match(/^(.*?第\d+章「[^」]+」)/);return m?m[1]:t};
      if(r.fcNow)when=`<div class="when now" title="${esc(place(r.fcNow.ch))}">🌧️ 现在可刷 · 到 ${esc(sd(r.fcNow.e).slice(6))}<br><small class="ch1">${esc(shortCh(r.fcNow.ch))}</small></div>`;
      else if(r.fcNext)when=`<div class="when soon" title="${esc(place(r.fcNext.ch))}">下次 ${esc(sd(r.fcNext.s))}–${esc(sd(r.fcNext.e).slice(6))}<br><small class="ch1">${esc(shortCh(r.fcNext.ch))}</small></div>`;
      else when=`<div class="when">天气预报只到 ${esc(sd(megaForecastEnd()))}</div>`}
    else if(r.live)when='<div class="when now">现在可刷</div>';
    else if(r.av.kind==='tod'&&r.av.ranges[0])when=`<div class="when soon">${esc(r.av.ranges[0].label)}</div>`;
    else if(r.raids[0]){const w0=r.raids[0];when=parse(w0.s)<=now?`<div class="when now">团体战进行中 · 到 ${esc(w0.e.slice(11))}</div>`:`<div class="when soon">下次团体战 ${esc(sd(parse(w0.s)))}<br>${cd(parse(w0.s)-now)}</div>`}
    else when='<div class="when">看详情里的来源说明</div>';
    return `<button class="stc ${cls}${r.live&&!r.done?' live':''}${MSEL===r.s.k?' sel':''}" data-st="${esc(r.s.k)}" title="${esc(r.s.zh)}"><span class="art"><img class="stn" src="${itemUrl(r.s.k)}" alt=""><img class="mgs" src="${sprUrl(r.s.mega,false)}" alt=""></span>
      <span class="mnm">${esc(r.s.megaZh)}</span><span class="snm">${esc(r.s.zh)}</span>
      <span class="dots"><span class="dp${r.g?' on':''}">普通</span><span class="dp${r.sh?' on s':''}">异色</span></span>${when}</button>`};
  let det='';const sel=st.find(r=>r.s.k===MSEL);
  if(sel){const r=sel,s0=r.s;
    const hh=+new Date().toLocaleString('en-US',{timeZone:'Asia/Shanghai',hour12:false,hour:'2-digit'});
    const nightNow=(hh>=DAYRULE.night||hh<DAYRULE.morning),dayNow=!nightNow;
    // 时间：合并跨午夜的夜晚成一段
    let when;
    if(r.av.kind==='always')when='🕐 全天都可以刷';
    else if(r.av.kind==='tod'){const tags=tagsOfStone(s0);const night=tags.has('night'),day=tags.has('day');
      if(night&&!day)when=`🌙 ${nightNow?'现在是夜晚，可以刷。':''}每晚 20:00 到第二天早上 8:00（北京时间）`;
      else if(day&&!night)when=`☀️ ${dayNow?'现在是白天，可以刷。':''}每天早上 8:00 到晚上 20:00（北京时间）`;
      else when='🕐 全天都可以刷'}
    else if(r.av.kind==='weather'){const wz=esc((r.av.weather||[]).map(x=>({rain:'下雨',storm:'雷暴',sun:'烈日',fog:'雾',snow:'下雪'}[x]||x)).join('、'));
      const list=r.fc.slice(0,6);
      when=`🌦️ 要${wz}才能刷`+(r.fcNow?`，现在就可以（到 ${esc(sd(r.fcNow.e).slice(6))}）`:'');
      if(list.length)when+=`<ol class="fc-list">${list.map(x=>`<li>${x.s<=now?'<b>现在</b> · ':''}${esc(sd(x.s))}–${esc(sd(x.e).slice(6))}　📍 ${esc(place(x.ch))}${x.wx?'　'+esc(x.wx):''}</li>`).join('')}</ol><p class="sub">以上都是北京时间，来自天气预报（到 ${esc(sd(megaForecastEnd()))} 为止）。</p>`;
      else when+=`<br>天气预报只到 ${esc(sd(megaForecastEnd()))}，这段时间里没有合适的天气。`}
    else when='⚔️ 只靠团体战';
    if(r.raids.length){const w0=r.raids[0];when+=parse(w0.s)<=now?`<br>⚔️ 团体战进行中，到 ${esc(w0.e.slice(5,16))}（北京时间）`:`<br>⚔️ 下次团体战 ${esc(w0.s.slice(5,16))}（北京时间）`}
    // 地点
    const spots=(s0.spots||[]).map(p=>({ch:place(p.ch),p:p.f.reduce((a,f)=>a+(f.p||0),0)})).sort((a,b)=>b.p-a.p);
    const seenCh=new Set();const spotU=spots.filter(x=>!seenCh.has(x.ch)&&seenCh.add(x.ch));
    const story=(s0.src||[]).filter(x=>/必得|剧情/.test(x)).map(place);
    let where=spotU.length?spotU.slice(0,3).map(x=>`📍 ${esc(x.ch)}`).join('<br>'):'';
    if(s0.raidCh)where+=(where?'<br>':'')+`⚔️ ${esc(place(s0.raidCh))}`;
    if(story.length)where+=(where?'<br>':'')+`📖 ${esc(story[0].replace(/：.*$/,''))}（剧情必得）`;
    if(!where)where='📍 '+(s0.src||[]).map(x=>esc(place(x))).slice(0,1).join('');
    // 多久出一颗
    let how=megaFarmLine(s0,spotU);
    det=`<section class="card mdet"><div class="dhead"><h3><img class="stn" src="${itemUrl(s0.k)}" alt=""> ${esc(s0.zh)}（${esc(s0.megaZh)}）</h3><button class="dclose" data-dclose="mega" title="收起这个详情">✕ 关闭</button></div>
      <div class="mrows"><div class="mrow">${when}</div><div class="mrow">${where}</div>${how?`<div class="mrow">${how}</div>`:''}</div>
      <details class="why"><summary>看详情</summary><p class="sub">${(s0.src||[]).map(x=>esc(place(x))).join('；')}</p>${(s0.srcS||[]).length?`<p class="sub">异色：${s0.srcS.map(x=>esc(place(x))).join('；')}</p>`:''}</details></section>`}
  const liveN=st.filter(x=>x.live&&!x.done).length;
  return `<section class="card"><div class="mg-top"><h3 style="margin:0">💎 超级石图鉴</h3><span>普通 <b class="num">${ng}</b>/${tot}</span><span>异色 <b class="num">${ns}</b>/${tot}</span>${liveN?`<span class="pill ok">现在可刷 ${liveN} 颗</span>`:''}</div>
   </section>${det}<div class="mgrid">${st.map(card).join('')}</div>`}
// ---------- 刷钱/糖 ----------
function farmPlace(map){return place(map)}
function teamHave(ids,own){const miss=ids.filter(id=>!own[id]);return {ok:ids.length-miss.length,all:ids.length,miss}}
function farm(){const F=D.farm;const own=ownedBest();
  const money=[...(F.money||[])].map(r=>({...r,map:farmPlace(r.map)}));
  const bestMoney=money.find(r=>/巨人洞窟/.test(r.map)&&/Rank 5/.test(r.tier))||money[0];
  const altMoney=money.find(r=>/传说徽章/.test(r.map)&&/Rank 5/.test(r.tier))||money.find(r=>/传说徽章/.test(r.map));
  const candy=F.candy||[];
  const candyBest=candy.slice().sort((a,b)=>(b.big||0)-(a.big||0))[0];
  const candyRows=candy.map(c=>{
    const th=teamHave(c.ids,own);
    const bare=/裸面|Rank 0|0 阶/.test(c.label)&&!/神兽|传说/.test(c.label);
    const legend=/神兽|传说/.test(c.label);const rank5=/Rank 5|满口味|养成/.test(c.label);
    let who=bare?'没有传说的普通队伍，全部要到 100 级、0 阶，而且没喂口味糖':legend&&rank5?'全是传说神兽，全部 100 级、5 阶，并且口味糖喂满':legend?'全是传说神兽，全部 100 级、0 阶，没喂口味糖':esc(c.label);
    const candyLine=`这一趟糖果工厂平均能打到大约第 ${c.avg} 层；大概能拿到 ${c.xl} 颗 XL 经验糖，还有大约 ${c.big} 颗特大经验糖。`;
    const mons=c.ids.map(id=>own[id]||{i:id,l:100,r:0,s:0,miss:!own[id]});
    return `<div class="ccard ${c===candyBest?'hero':''}"><h4>${c===candyBest?'🍬 先用这队 · ':''}${who}</h4>
      <p>${candyLine}${th.miss.length?`你还缺：${th.miss.map(id=>esc(nm(id))).join('、')}。`:`这 6 只你都有。`}</p>
      <div class="gteam six">${mons.map((m,i)=>m.miss?`<span class="slot miss"><b>${i+1}</b>${sprImg(m.i,false)}<span class="sn">${esc(nm(m.i))}</span><small>还没抓到</small></span>`:monCard(m,i)).join('')}</div></div>`}).join('');
  const teamMons=(SNAP.team||[]).map(u=>SNAP.mons.find(m=>m.u===u)).filter(Boolean);
  const r5ok=teamMons.length>=6&&teamMons.every(m=>m.l>=100&&m.r>=5);
  const tasteOk=teamMons.length>=6&&teamMons.every(m=>{const up=(m.taste&&m.taste.up)||{};const vals=Object.values(up).map(Number).filter(x=>x>0);return vals.length>=1&&Math.max(0,...vals)>=16});
  const meet=r5ok?(tasteOk?'你现在的队伍已经是 100 级、5 阶，口味也基本喂满了，可以直接按「Rank 5 满口味」那一档来看。':'你现在的队伍已经是 100 级、5 阶，但口味糖还没喂满，速度会比表上那一档慢一些。'):'你现在的队伍还没到「100 级、5 阶、满口味」，可以先按 Rank 0 那一档估，或者先去练级页补。';
  const dnIcon=/夜/.test(bestMoney.map)?'🌙':'☀️';
  const moneyHero=`<section class="card hero-card"><h3>💰 刷钱 · 先去这里</h3>
    <p class="big">${dnIcon} <b>${esc(bestMoney.map)}</b></p>
    <p>${meet}</p>
    <p>在线挂机、把掉落卖掉的话，攻略站写的大约是 <b>${esc(bestMoney.onlineWithSell)}</b> 每小时；只算路上直接进账大约 <b>${esc(bestMoney.onlineDirect)}</b>。</p>
    <p>想再快一点：打开游戏里的 <b>3× 速度</b>并关掉特效动画；树果开 <b>兰萨果</b>（直接进账的钱 ×1.25）和 <b>凰梨果</b>（经验 ×1.25），两种可以一起开。</p>
    ${altMoney&&altMoney.map!==bestMoney.map?`<p class="sub">备选：${esc(altMoney.map)}（${esc(altMoney.tier)}），在线含卖大约 ${esc(altMoney.onlineWithSell)}。</p>`:''}
    <p class="note">数字来自攻略站刷钱刷糖表 v${esc(F.ver)}（${esc(F.at)}）。</p></section>`;
  const candyHero=`<section class="card hero-card"><h3>🍬 刷糖 · 糖果工厂</h3>
    <p>每天打一趟糖果工厂。下面按「这一趟能拿到的特大经验糖」从多到少排；最上面那队最划算。</p>
    ${candyRows}
    <p class="note">XL / 特大 = 这一趟结束时结算到的经验糖数量（攻略站模拟，v${esc(F.ver)}）。</p></section>`;
  const tips=`<section class="card"><h3>还可以更快的小技巧</h3><ul>${(F.tips||[]).map(x=>`<li><b>${esc(x.title)}</b>：${esc(x.desc)}</li>`).join('')}</ul></section>`;
  const table=`<details class="card"><summary>看全部地点（攻略站原表）</summary>
    <table><tr><th>地点</th><th>队伍条件</th><th>在线直钱</th><th>在线含卖</th></tr>${money.map(r=>`<tr><td>${esc(r.map)}</td><td>${esc(r.tier)}</td><td>${esc(r.onlineDirect)}</td><td>${esc(r.onlineWithSell)}</td></tr>`).join('')}</table>
    <p class="sub">${esc(F.note)}</p></details>`;
  return moneyHero+candyHero+tips+table}
// ---------- 口味 ----------
let TSORT=localStorage.getItem('pcp-tsort')||'need';
const SUGAR_COLOR={atk:'#e8553e',def:'#f2d43b',spa:'#4a78e0',spd:'#4caf50',spe:'#f28fc0'};
const dot=k=>`<i class="sdot" style="background:${SUGAR_COLOR[k]||'#999'}"></i>`;
const pc1=x=>(Math.abs(x)*100).toFixed(x*100%1?1:0);
// 各栏目的提升：地下（最好那区多打几层）、首领（用练级页同一个目标的胜率；没有就用今天的传说首领）
function tasteGains(m){const out={};const t=C.tasteOf(m);if(!t||t.left<=0||t.ratio<=1.002)return out;
  if(t.stat!=='atk'&&t.stat!=='spa')return out; // 防御、速度类口味在这两个模型里不改变伤害和花费
  const cm=1/t.ratio;
  let best=0;for(const b of C.ugBiomes()){const hit=cacheGet('ug|'+b);if(!hit||!hit.res||!hit.res.team)continue;const team=hit.res.team.map(monBy).filter(Boolean);if(team.length<3)continue;
    const k=team.findIndex(x=>x.u===m.u);let bd=0;const base=C.ugDepth(b,team,SH,100,60,5);
    if(k>=0)bd=C.ugDepth(b,team.map((x,j)=>j===k?{...x,_o:{...(x._o||{}),cm}}:x),SH,100,60,5)-base;
    else for(let i=0;i<3;i++){const tt=team.slice();tt[i]={...m,_o:{cm}};if(!C.teamLegal(tt,C.BOSSRULE.ug))continue;bd=Math.max(bd,C.ugDepth(b,tt,SH,100,60,5)-base)}
    best=Math.max(best,bd)}
  if(best>0.3)out.ug=best;
  const bid=GOAL.startsWith('boss:')?+GOAL.slice(5):null;
  if(bid&&C.bossIdx(bid)>=0){const kind=(D.boss.kind||{})[bid]||'legend';const rule=bossRule(kind);const plan=bossPlanFor(bid,6,rule);
    if(plan){const team=plan.team;const k=team.findIndex(x=>x.u===m.u);const base=C.bossWin(bid,team,SH);const bp=C.bossPower(bid,team,SH);
      const tries=k>=0?[team.map((x,j)=>j===k?{...x,_o:{...(x._o||{}),taste:t.ratio}}:x)]:team.map((_,i)=>team.map((x,j)=>j===i?{...m,_o:{taste:t.ratio}}:x));
      let dw=0,dp=0;for(const tt of tries){if(!C.teamLegal(tt,rule))continue;const r=C.bossWin(bid,tt,SH);dw=Math.max(dw,r.win-base.win);const pp=C.bossPower(bid,tt,SH);dp=Math.max(dp,bp>0?(pp-bp)/bp:0)}
      if(dw>0.005)out.boss=dw;else if(dp>0.01)out.bossP=dp}}
  return out}
function taste(){const T=D.taste,R=T.rules,own=Object.values(ownedBest());
  const rows=own.map(m=>{
    const g=T.by[m.i];const hate=m.taste&&m.taste.h;const up=(m.taste&&m.taste.up)||{};
    const rec=g?g.up:null;const need=rec?Math.max(0,(R.MAX||25)-(+up[rec]||0)):0;
    const cur=rec?C.tasteGain(+up[rec]||0):0;const full=C.tasteGain(25);
    let line='';
    if(rec&&need>0){line=`<span class="tf">${dot(rec)}喂${esc(R.flavors[rec])}糖：${esc(R.stats[rec])} ${cur>0?`现在 +${pc1(cur)}%，喂满`:''}<b>+${pc1(full)}%</b>；再喂 <b>${need}</b> 颗到顶。</span>`}
    else if(rec)line=`<span class="tf ok">${dot(rec)}${esc(R.flavors[rec])}糖已经喂满，${esc(R.stats[rec])} +${pc1(full)}%。</span>`;
    else line=`<span class="tf none">这只适合喂哪种，社区还没有定论。</span>`;
    const hz=hate?`<span class="tf hate">别喂${esc(R.flavors[hate])}糖：这只嫌弃这个口味，喂了不会加任何能力；而且它的${esc(R.stats[hate])}天生就是 −${pc1(R.DIS0||0.2)}%。</span>`:'';
    const gains=tasteGains(m);const chips=[gains.ug?`<i class="gch">地下 +${gains.ug.toFixed(1)} 层</i>`:'',gains.boss?`<i class="gch">首领胜率 +${(gains.boss*100).toFixed(0)}%</i>`:'',gains.bossP?`<i class="gch">首领每回合多打 ${(gains.bossP*100).toFixed(0)}%</i>`:''].join('');
    const score=(gains.ug||0)/10+(gains.boss||0)+(gains.bossP||0)*0.1;
    return {m,score,fav:m.fav?1:0,need,html:`<div class="trow">${monTag(m)}<div class="tchips">${line}${hz}${chips?`<span class="gains">${chips}</span>`:''}</div></div>`}});
  rows.sort((a,b)=>(b.score-a.score)||(b.fav-a.fav)||(b.need-a.need)||(b.m.r-a.m.r));
  return `<section class="card"><h3>🍬 口味糖：该喂谁、喂什么</h3>
    <p>按「喂满口味糖后，在地下和首领里能多提升多少」从大到小排。每条写清楚喂哪种颜色的糖、加哪项能力、这只天生嫌弃哪种口味。</p></section>
    <section class="card">${rows.slice(0,80).map(x=>x.html).join('')||'<p class="sub">暂时没有需要喂的。</p>'}</section>`}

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
function evoHow(rule){if(!rule)return '';const parts=[];
  if(rule.item){const zh=(D.evo&&D.evo.items&&D.evo.items[rule.item])||rule.item;parts.push(`用「${zh}」`)}
  if(rule.party)parts.push(`队伍里带着${nm(rule.party)}`);
  if(rule.weather)parts.push(`在${(rule.weather||[]).map(x=>({rain:'下雨',storm:'雷暴',fog:'有雾',snow:'下雪',sun:'大晴天'}[x]||x)).join('或')}的天气里`);
  if(rule.level&&rule.level>1)parts.push(`升到 ${rule.level} 级`);
  return parts.length?parts.join('、')+'进化':'进化'}
function bestWild(id){const lc=(D.dex.loc&&D.dex.loc[id])||[];if(!lc.length)return null;return lc.slice().sort((a,b)=>b[1]-a[1])[0]}
const ROAM={243:'雷雨',244:'大晴天',245:'下雨',380:'微风',381:'微风',641:'烈风',642:'雷雨'};
const ROAM_RG={243:'城都',244:'城都',245:'城都',380:'丰缘',381:'丰缘',481:'神奥',641:'合众',642:'合众'};
function specialSource(id){const mega=(D.mega.stones||[]).find(s=>+s.mega===+id);
  if(mega){const base=mega.base;return `超级进化来的：给 ${nm(base)} 用「${mega.zh}」超级进化就有了。${bestWild(base)?nm(base)+'在 '+place(bestWild(base)[0])+' 能抓。':''}`}
  if(ROAM[id])return ` roaming在${ROAM_RG[id]}野外四处游荡的传说，只在${ROAM[id]}天气出现，碰到了就能抓。`.replace(' roaming','');
  const G=D.guides;
  if(G.legends&&G.legends[id])return '传说首领：在传说区域挑战它，打赢后有机会抓到（精英难度另算）。';
  const dr=G.dailyRaids;const today=dr.days[dr.latest]||{};if(Object.values(today).map(Number).includes(+id))return '今天的异色团体战就是它，打赢团体战可以抓。';
  return ''}
function howToGet(id){const sp=D.species.sp[id]||{};const head=`${sprImg(id,false)}<span class="dex-n">${esc(sp.n||('#'+id))}</span><small class="dex-id">#${id}</small>`;
  const loc=bestWild(id);
  if(loc){const cond=(loc[2]||[]).map(x=>({day:'白天',night:'夜晚',rain:'下雨',storm:'雷暴',morning:'早上'}[x]||x));
    return `${head}<span class="dex-how">🌿 野外能抓：去 ${esc(place(loc[0]))}${cond.length?'（'+cond.map(esc).join('/')+'）':''}，出现率大约 ${(loc[1]*100).toFixed(1)}%。</span>`}
  const prev=(D.evo&&D.evo.from&&D.evo.from[id])||[];
  if(prev.length){const p=prev[0];const fromId=p.from;let fromLoc=bestWild(fromId);let chain='';
    if(!fromLoc){const pp=(D.evo.from[fromId]||[])[0];if(pp){const l2=bestWild(pp.from);chain=`${nm(fromId)} 是由 ${nm(pp.from)} ${evoHow(pp)}来的。`;if(l2)chain+=`${nm(pp.from)} 在 ${place(l2[0])} 能抓。`}}
    return `${head}<span class="dex-how">🔁 进化来的：${esc(nm(fromId))} ${esc(evoHow(p))}就变成它。${fromLoc?esc(nm(fromId))+' 在 '+esc(place(fromLoc[0]))+' 能抓。':esc(chain)}</span>`}
  const s2=specialSource(id);if(s2)return `${head}<span class="dex-how">${esc(s2)}</span>`;
  const fb=(D.species.forms||[]).find(p=>+p[0]===+id);
  if(fb){const lc=bestWild(fb[1]);if(lc)return `${head}<span class="dex-how">🌿 它的原本形态在 ${esc(place(lc[0]))} 能遇到。</span>`}
  if(sp.L)return `${head}<span class="dex-how">传说或幻之宝可梦：来源是团体战、剧情或活动，具体地点还没查到。</span>`;
  return `${head}<span class="dex-how">还没查到来源。</span>`}
function dex(){const caught=new Set(SNAP.dexCaught),shiny=new Set(SNAP.dexShiny);const rows=[];
  for(const [k,r] of Object.entries(D.species.regions)){for(let id=r.lo;id<=r.hi;id++){const sp=D.species.sp[id];if(!sp)continue;
    const miss=DEXF==='normal'?!caught.has(id):!shiny.has(id);if(!miss)continue;
    rows.push(`<div class="dex-row">${howToGet(id)}<span class="dex-rg">${r.zh}</span></div>`)}}
  const sr=DEXF==='shiny'?`<p class="sub">异色加成只算非传说、非幻、非交换任务的种类；每个地区每满 10% 加 2%。异色率基础 1/2048，地区图鉴全齐后该地区 ×2。</p>`:'';
  return `<section class="card"><h3>📖 图鉴：还缺哪些</h3><label><select id="dexf"><option value="normal"${DEXF==='normal'?' selected':''}>缺普通</option><option value="shiny"${DEXF==='shiny'?' selected':''}>缺异色</option></select></label>
  <p class="sub">能野外抓的会写出地点；进化来的会写清从谁、怎么进化、前置在哪抓。来源：游戏出现表 + 游戏进化表。</p>${sr}
  <div class="dex-list">${rows.join('')||'<p>全齐了 🎉</p>'}</div></section>`}

// ---------- 我的宝可梦 ----------
let BOXF=localStorage.getItem('pcp-boxf')||'all';
let BOXSORT=localStorage.getItem('pcp-boxsort')||'fav';
function monRoles(m){const roles=[];
  if((SNAP.team||[]).includes(m.u))roles.push('在你当前队伍里');
  if(SNAP.buddy===m.u)roles.push('拍档');
  // 地下缓存队伍
  try{const Cch=window.PCP_CACHE;if(Cch){for(const b of (window.PCC&&PCC.ugBiomes&&PCC.ugBiomes())||[]){const hit=Cch.getTag('ug|'+b);if(hit&&hit.res&&hit.res.team&&hit.res.team.includes(m.u))roles.push('地下·'+(BIOME[b]||b)+'推荐')}}}catch(e){}
  return roles}
function monLack(m){const lack=[];if(m.l<100)lack.push(`还要练到 100 级（现在 ${m.l} 级）`);if(m.r<5)lack.push(`还能升到 ${m.r+1} 阶`);
  const g=D.taste&&D.taste.by[m.i];if(g){const up=(m.taste&&m.taste.up)||{};const cur=+up[g.up]||0;if(cur<(D.taste.rules.MAX||25))lack.push(`口味糖「${D.taste.rules.flavors[g.up]}」还没喂满`)}
  if(!m.s)lack.push('还不是异色');return lack}
function box(){const own=ownedBest();
  let list=SNAP.mons.slice();
  const used=new Set();
  for(const m of list){if((SNAP.team||[]).includes(m.u)||SNAP.buddy===m.u)used.add(m.u)}
  const filt=BOXF;
  if(filt==='grow')list=list.filter(m=>m.l<100||m.r<5||(D.taste&&D.taste.by[m.i]&&((m.taste&&m.taste.up&&m.taste.up[D.taste.by[m.i].up])||0)<(D.taste.rules.MAX||25)));
  if(filt==='used')list=list.filter(m=>used.has(m.u)||monRoles(m).length);
  if(filt==='idle')list=list.filter(m=>!used.has(m.u)&&!monRoles(m).length&&m.l>=100&&m.r>=5);
  const cmp={
    fav:(a,b)=> (b.fav|0)-(a.fav|0)||b.l-a.l||b.r-a.r,
    level:(a,b)=> b.l-a.l||b.r-a.r||a.i-b.i,
    rank:(a,b)=> b.r-a.r||b.l-a.l||a.i-b.i,
    dex:(a,b)=> a.i-b.i,
    recent:(a,b)=> (b.c||0)-(a.c||0),
    shiny:(a,b)=> (b.s|0)-(a.s|0)||b.l-a.l,
    name:(a,b)=> nm(a.i).localeCompare(nm(b.i),'zh')||b.l-a.l,
    rarity:(a,b)=> ((D.species.sp[b.i]||{}).y??-1)-((D.species.sp[a.i]||{}).y??-1)||b.l-a.l
  }[BOXSORT]||((a,b)=> (b.fav|0)-(a.fav|0)||b.l-a.l);
  list.sort(cmp);
  const cards=list.slice(0,200).map(m=>{
    const roles=monRoles(m);const lack=monLack(m);
    let line=roles.length?`用处：${roles.join('、')}。`:'目前没有进推荐配队，可以先不管。';
    if(lack.length&&(BOXF==='grow'||roles.length))line+=`还缺：${lack.slice(0,2).join('；')}。`;
    return `<div class="bcard" data-name="${esc(nm(m.i))}">${monTag(m)}<p class="bline">${esc(line)}</p></div>`}).join('');
  return `<section class="card"><h3>📦 我的宝可梦（${SNAP.mons.length} 只，这里显示 ${Math.min(200,list.length)} 只）</h3>
    <p>排序照游戏电脑里的那几种：最近获得、图鉴编号、名字、稀有度、等级、阶数；收藏的默认排在最前面。</p>
    <div class="boxctl"><label>筛选 <select id="boxf"><option value="all"${BOXF==='all'?' selected':''}>全部</option><option value="grow"${BOXF==='grow'?' selected':''}>还能变强的</option><option value="used"${BOXF==='used'?' selected':''}>被配队用到的</option><option value="idle"${BOXF==='idle'?' selected':''}>闲置的</option></select></label>
    <label>排序 <select id="boxsort"><option value="fav"${BOXSORT==='fav'?' selected':''}>收藏优先</option><option value="level"${BOXSORT==='level'?' selected':''}>等级</option><option value="rank"${BOXSORT==='rank'?' selected':''}>等阶</option><option value="dex"${BOXSORT==='dex'?' selected':''}>图鉴编号</option><option value="recent"${BOXSORT==='recent'?' selected':''}>最近获得</option><option value="shiny"${BOXSORT==='shiny'?' selected':''}>异色</option><option value="name"${BOXSORT==='name'?' selected':''}>名字</option><option value="rarity"${BOXSORT==='rarity'?' selected':''}>稀有度</option></select></label>
    <input id="q" placeholder="搜名字"></div>
    <div class="bgrid" id="boxg">${cards||'<p class="sub">这一筛没有宝可梦。</p>'}</div></section>`}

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
  const wc=$('#widthctl');if(wc)wc.hidden=true}
window.PCP_APPLY_PREF=applyPref;
function savePref(){try{localStorage.setItem('pcp-pref',JSON.stringify(PREF))}catch(e){}if(window.PCP_PREF_SAVE)window.PCP_PREF_SAVE(PREF);else if(window.parent!==window)window.parent.postMessage({pcp:'pref',pref:PREF},'*')}
document.addEventListener('change',e=>{if(e.target.id==='pwidth'){PREF.width=e.target.value;applyPref();savePref()}});
window.addEventListener('resize',()=>applyPref());
try{const lp=JSON.parse(localStorage.getItem('pcp-pref')||'null');if(lp)applyPref(lp)}catch(e){}
setInterval(()=>{berryBanner()},60000);
// ---------- 提醒设置 ----------
function reminderPage(){const R=PCR.norm(window.PCP_REM);const ev=PCR.events(SNAP,R,{mega:D.mega,species:D.species},Date.now()).filter(e=>e.at>Date.now()-20*60000).slice(0,14);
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
const TABS=[['home','总览'],['bosses','首领'],['raids','团体战·方块'],['ug','地下'],['lv','练级'],['mega','超级石'],['farm','刷钱糖'],['taste','口味糖'],['breed','培育屋'],['dex','图鉴'],['box','我的'],['rem','提醒']];
let LASTTAB=null;

// 首领详情：插在点开的那张卡所在行的后面（按实际列数/位置算），窗口变宽变窄时重新放
function placeBossDetail(scroll){const d=document.getElementById('bdetail');if(!d)return;const grid=d.parentElement;if(!grid||!grid.classList.contains('bgrid2'))return;
  const sel=grid.querySelector('.bmini.sel');if(!sel)return;const cards=[...grid.querySelectorAll('.bmini')];const top=sel.offsetTop;
  let last=sel;for(const c of cards){if(Math.abs(c.offsetTop-top)<=2)last=c}
  if(last.nextElementSibling!==d)last.after(d);
  if(scroll)setTimeout(()=>{try{d.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(e){}},30)}
let BSCROLL=false;
function syncHdrH(){const hd=document.querySelector('header');if(hd)document.documentElement.style.setProperty('--hdrh',hd.offsetHeight+'px');const tb=document.getElementById('tabs');if(tb)document.documentElement.style.setProperty('--tabsh',(tb.offsetHeight+8)+'px')}
window.addEventListener('resize',syncHdrH);setTimeout(syncHdrH,0);
window.addEventListener('resize',()=>{clearTimeout(window.__bdt);window.__bdt=setTimeout(()=>placeBossDetail(false),120)});
function render(){const sy=window.scrollY,same=LASTTAB===TAB;LASTTAB=TAB;if(!SNAP){$('#main').innerHTML=`<section class="card"><h3>还没有存档数据</h3><p>${window.PCP_HOWTO||'在游戏页点「刷新」读取。'}</p></section>`;return}
  const f={home,bosses,raids:()=>bosses('raid'),ug:underground,lv:leveling,mega,farm,taste,breed,dex,box,rem:reminderPage}[TAB];$('#tabs').innerHTML=TABS.map(([k,v])=>`<button data-t="${k}" class="${k===TAB?'on':''}">${v}</button>`).join('');
  $('#main').innerHTML='<div class="busy">计算中…</div>';setTimeout(()=>{try{$('#main').innerHTML=f();if(same)window.scrollTo(0,sy)}catch(e){$('#main').innerHTML='<section class="card warn">这一页算的时候出错了：'+esc(e.message)+'</section>';console.error(e)}
    const g=$('#goal');if(g)g.onchange=()=>{GOAL=g.value;localStorage.setItem('pcp-goal',GOAL);render()};const df=$('#dexf');if(df)df.onchange=()=>{DEXF=df.value;localStorage.setItem('pcp-dexf',DEXF);render()};
    const bf=$('#boxf');if(bf)bf.onchange=()=>{BOXF=bf.value;localStorage.setItem('pcp-boxf',BOXF);render()};syncHdrH();placeBossDetail(BSCROLL);BSCROLL=false;const bs=$('#boxsort');if(bs)bs.onchange=()=>{BOXSORT=bs.value;localStorage.setItem('pcp-boxsort',BOXSORT);render()};
    const q=$('#q');if(q)q.oninput=()=>{const v=q.value.trim();for(const el of document.querySelectorAll('#boxg .bcard'))el.style.display=!v||(el.dataset.name||'').includes(v)?'':'none'}},20)}
const PKINDS={bosses:['boss'],raids:['boss'],ug:['ug','ugday','cur'],lv:['lv'],home:['ug','ugday','cur','boss','lv']};
function progFor(kinds,label){if(!window.PCP_CACHE||!PCP_CACHE.progressFor)return '';const P=PCP_CACHE.progressFor(kinds);if(!P.running)return '';
  return progBar(`${label} ${P.done}/${P.total}`,P.done,P.total,P,kinds)}
function progBar(label,done,total,P,kinds){if(!total)return '';const pct=P&&P.pct!=null?P.pct:Math.max(0,Math.min(100,Math.round(100*done/total)));
  const eta=P&&P.eta!=null&&P.eta>0?` · 大概还要 ${P.eta<60?P.eta+' 秒':Math.ceil(P.eta/60)+' 分钟'}`:(pct<3?' · 正在估算还要多久':'');
  return `<div class="prog pcp-prog" data-kinds="${(kinds||[]).join(',')}" data-label="${esc(String(label).replace(/ \d+\/\d+$/,''))}"><div class="prog-h">${esc(label||'正在后台计算')} · <b>${pct}%</b>${eta}</div><div class="prog-bar"><i style="width:${pct}%"></i></div></div>`}
function setSnap(s,src){if(!s||!s.mons)return;s.src=src||s.src||'';SNAP=s;SH=C.shinyCtx(s);ugCache=null;localStorage.setItem('pcp-snap',JSON.stringify(s));
  daily(s);berryBanner();buddyIcon();const msg=diffNotify(s);$('#notice').innerHTML=msg.map(m=>`<div class="pill new">${esc(m)}</div>`).join('');$('#stamp').textContent='读取于 '+BJ(s.readAt);
  try{if(window.PCP_CACHE&&window.PCJ){PCJ.setData(D);const ver=(window.PCP_VERSION||'0')+'|calc4';PCP_CACHE.schedule(s,D.guides,D.meta,ver)}}catch(e){console.warn(e)}
  render()}
function buddyIcon(){const b=$('#buddy');if(!b||!SNAP)return;const m=(SNAP.mons||[]).find(x=>x.u===SNAP.buddy)||(SNAP.team&&(SNAP.mons||[]).find(x=>x.u===SNAP.team[0]));if(m){b.src=sprUrl(m.i,m.s);b.title='你的拍档：'+nm(m.i)+'（点我一下）'}}
function hopBuddy(){const b=$('#buddy');if(!b)return;b.classList.remove('hop');void b.offsetWidth;b.classList.add('hop')}
async function showPubBanner(){const el=document.getElementById('pubbanner');if(!el)return;el.hidden=true;el.innerHTML='';
  try{const B=window.browser||window.chrome;if(!B||!B.storage||!B.storage.local)return;
    const o=await new Promise(r=>{try{B.storage.local.get('pcpPubUpdate',x=>r(x||{}))}catch(e){r({})}});
    const u=o.pcpPubUpdate;if(!u||!u.version)return;
    const cur=window.PCP_VERSION||'';if(u.version===cur)return;
    el.hidden=false;el.innerHTML=`<div class="pubban">有新版本 <b>v${esc(u.version)}</b>，<a href="${esc(u.zip||'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip')}" target="_blank" rel="noopener">点这里下载</a>。解压覆盖扩展文件夹后，到 chrome://extensions 点一下刷新。想自动更新的话，在解压出来的文件夹里双击一次「安装自动更新.bat」就行（不用令牌）。</div>`}catch(e){}}
function showVer(){const v=$('#ver');if(v&&window.PCP_VERSION){v.hidden=false;v.textContent='v'+String(window.PCP_VERSION).replace(/(\.0)+$/,'')}const u=$('#updatebtn');if(u&&window.PCP_UPDATE)u.hidden=false;showPubBanner()}
document.addEventListener('click',e=>{if(e.target.id==='buddy'||e.target.id==='refresh')hopBuddy();if(e.target.id==='updatebtn'&&window.PCP_UPDATE){e.target.textContent='更新中…';window.PCP_UPDATE()}});
window.PCP_APP={setSnap,render,data:()=>D};
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='dailydet')localStorage.setItem('pcp-daily-open',e.target.open?'1':'0')},true);
document.addEventListener('click',e=>{const bg=e.target.closest&&e.target.closest('[data-bg]');if(bg){if(TAB==='raids'){RGEN=bg.dataset.bg;localStorage.setItem('pcp-rgen',RGEN)}else{BGEN=bg.dataset.bg;localStorage.setItem('pcp-bgen',BGEN)}render();return}
  const dc=e.target.closest&&e.target.closest('[data-dclose]');if(dc){if(dc.dataset.dclose==='boss'){BOPEN='';localStorage.setItem('pcp-bopen','');BSCROLL=false}else MSEL=null;render();return}
  const bo=e.target.closest&&e.target.closest('[data-bo]');if(bo){BOPEN=BOPEN===bo.dataset.bo?'':bo.dataset.bo;localStorage.setItem('pcp-bopen',BOPEN);BSCROLL=!!BOPEN;render();return}
  const sc=e.target.closest&&e.target.closest('[data-st]');if(sc){MSEL=MSEL===sc.dataset.st?null:sc.dataset.st;render();return}const t=e.target.closest('[data-t]');if(t){TAB=t.dataset.t;render()}if(e.target.id==='refresh'){if(window.PCP_REFRESH)window.PCP_REFRESH();else alert('网站版没法直接读游戏存档：请回到游戏页面，再点一次书签「PC规划器」。')}});
async function fromHash(){const m=location.hash.match(/#d=([A-Za-z0-9_-]+)/);if(!m)return false;
  const b=atob(m[1].replace(/-/g,'+').replace(/_/g,'/'));const u8=Uint8Array.from(b,c=>c.charCodeAt(0));
  const txt=await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();history.replaceState(null,'',location.pathname);setSnap(JSON.parse(txt),'书签读取');return true}
(async()=>{await loadData();if(window.PCJ)PCJ.setData(D);if(window.PCP_CACHE){await PCP_CACHE.ready();PCP_CACHE.on(p=>{let fin=false;for(const el of document.querySelectorAll('.pcp-prog')){const ks=(el.dataset.kinds||'').split(',').filter(Boolean);if(!ks.length)continue;const h=progFor(ks,el.dataset.label||'正在后台计算');if(h)el.outerHTML=h;else fin=true}
    if(fin&&p.running&&['ug','lv','bosses','raids','home'].includes(TAB)){ugCache=null;render()}
    else if(!p.running&&['ug','lv','bosses','raids','home'].includes(TAB)){ugCache=null;render()}})}
  const ok=await fromHash().catch(e=>{console.error(e);return false});if(!ok){const s=localStorage.getItem('pcp-snap');if(s)setSnap(JSON.parse(s),JSON.parse(s).src);else render()}
  showVer();if(window.PCP_ONREADY)window.PCP_ONREADY();if('Notification' in window&&Notification.permission==='default'){const b=$('#notif');if(b){b.hidden=false;b.onclick=()=>Notification.requestPermission().then(()=>b.hidden=true)}}})();
})();
