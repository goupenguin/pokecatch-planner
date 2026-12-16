// Paired route replays run at build time. Only the user's conversion rates run here.
(function(G){
'use strict';
const maps=[
 {
  "ch": 56,
  "id": 74451,
  "name": "超级烈咬陆鲨",
  "h": 12,
  "trials": 256,
  "wins": 256,
  "down": 0,
  "xp": 13229277,
  "cash": 499050,
  "sales": 207802,
  "rare": 0,
  "big": 0,
  "xl": 1.46,
  "sec": 48,
  "map": "神奥第9章「银河队基地」"
 },
 {
  "ch": 65,
  "id": 64602,
  "name": "焰白酋雷姆",
  "h": 12,
  "trials": 256,
  "wins": 256,
  "down": 0,
  "xp": 43927976,
  "cash": 559458,
  "sales": 257243,
  "rare": 0,
  "big": 0.41,
  "xl": 0,
  "sec": 137,
  "map": "神奥第18章「严酷山」"
 },
 {
  "ch": 75,
  "id": 409,
  "name": "战槌龙",
  "h": 12,
  "trials": 256,
  "wins": 256,
  "down": 0,
  "xp": 16521494,
  "cash": 661433,
  "sales": 160861,
  "rare": 0,
  "big": 0,
  "xl": 0.15,
  "sec": 91,
  "map": "合众第10章「传说徽章」"
 },
 {
  "ch": 76,
  "id": 409,
  "name": "战槌龙",
  "h": 12,
  "trials": 256,
  "wins": 256,
  "down": 0,
  "xp": 17834903,
  "cash": 513408,
  "sales": 219750,
  "rare": 0,
  "big": 0,
  "xl": 0.16,
  "sec": 90,
  "map": "合众第11章「冠军之路」"
 },
 {
  "ch": 82,
  "id": 72141,
  "name": "超级赫拉克罗斯",
  "h": 12,
  "trials": 256,
  "wins": 256,
  "down": 0,
  "xp": 72951323,
  "cash": 365723,
  "sales": 0,
  "rare": 0,
  "big": 0,
  "xl": 0,
  "sec": 44,
  "map": "合众第17章「魁奇思」"
 },
 {
  "ch": 83,
  "id": 72571,
  "name": "超级火焰鸡",
  "h": 12,
  "trials": 320,
  "wins": 320,
  "down": 0,
  "xp": 39457866,
  "cash": 612825,
  "sales": 466012,
  "rare": 0,
  "big": 2.2,
  "xl": 0.18,
  "sec": 123,
  "map": "合众第18章「巨人洞窟」昼"
 },
 {
  "ch": 83,
  "id": 483,
  "name": "帝牙卢卡",
  "h": 22,
  "trials": 320,
  "wins": 320,
  "down": 0,
  "xp": 38587703,
  "cash": 610881,
  "sales": 407871,
  "rare": 0,
  "big": 0.92,
  "xl": 0.38,
  "sec": 147,
  "map": "合众第18章「巨人洞窟」夜"
 },
 {
  "ch": 93,
  "id": 409,
  "name": "战槌龙",
  "h": 12,
  "trials": 320,
  "wins": 320,
  "down": 0,
  "xp": 15450181,
  "cash": 984081,
  "sales": 162351,
  "rare": 0,
  "big": 0,
  "xl": 0.74,
  "sec": 122,
  "map": "卡洛斯第10章「闪焰队」昼"
 },
 {
  "ch": 93,
  "id": 409,
  "name": "战槌龙",
  "h": 22,
  "trials": 320,
  "wins": 320,
  "down": 0,
  "xp": 15417854,
  "cash": 981116,
  "sales": 157760,
  "rare": 0,
  "big": 0,
  "xl": 0.46,
  "sec": 122,
  "map": "卡洛斯第10章「闪焰队」夜"
 },
 {
  "ch": 94,
  "id": 74451,
  "name": "超级烈咬陆鲨",
  "h": 12,
  "trials": 256,
  "wins": 256,
  "down": 0,
  "xp": 18522330,
  "cash": 811164,
  "sales": 222439,
  "rare": 0,
  "big": 0,
  "xl": 0.16,
  "sec": 89,
  "map": "卡洛斯第11章「冰山徽章」"
 },
 {
  "ch": 95,
  "id": 72571,
  "name": "超级火焰鸡",
  "h": 12,
  "trials": 256,
  "wins": 256,
  "down": 0,
  "xp": 21252829,
  "cash": 775958,
  "sales": 289416,
  "rare": 0,
  "big": 0.6,
  "xl": 0.24,
  "sec": 118,
  "map": "卡洛斯第12章「冠军之路」"
 },
 {
  "ch": 100,
  "id": 72571,
  "name": "超级火焰鸡",
  "h": 12,
  "trials": 320,
  "wins": 320,
  "down": 0,
  "xp": 76933699,
  "cash": 515314,
  "sales": 0,
  "rare": 0,
  "big": 0,
  "xl": 0,
  "sec": 42,
  "map": "卡洛斯第17章「联盟冠军」"
 },
 {
  "ch": 101,
  "id": 64602,
  "name": "焰白酋雷姆",
  "h": 12,
  "trials": 320,
  "wins": 320,
  "down": 0,
  "xp": 44159612,
  "cash": 947843,
  "sales": 143405,
  "rare": 0,
  "big": 0,
  "xl": 0.25,
  "sec": 135,
  "map": "卡洛斯第18章「打败联盟后」昼"
 },
 {
  "ch": 101,
  "id": 64602,
  "name": "焰白酋雷姆",
  "h": 22,
  "trials": 320,
  "wins": 320,
  "down": 0,
  "xp": 43240883,
  "cash": 948658,
  "sales": 131004,
  "rare": 0,
  "big": 0.34,
  "xl": 0,
  "sec": 134,
  "map": "卡洛斯第18章「打败联盟后」夜"
 }
];
const odds=2.310625/2500,fields={spent:'投入币',back:'返币',s:'S 糖',m:'M 糖',xl:'XL 糖',big:'特大糖',rare:'神奇糖果',sale:'树果、进化道具卖价与现金合计 ₽'};
function rank(p={},rows=maps){
  const level=+p.level===77?77:80;
  const need=level===77?116212516:144878879;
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
    const full=spent?Math.min(ready,hourly/(100-level)):null;
    return {...row,money,coins,cycles,candy,hourly,ready,full};
  }).sort((a,b)=>(b.full-a.full)||b.ready-a.ready);
  return {list,level,spent};
}
const wan=x=>(x/10000).toFixed(1)+' 万',pct=x=>x.toFixed(2);
const key=owner=>'pcp.farm150.'+owner;
function get(owner){try{return JSON.parse(localStorage.getItem(key(owner)))||{}}catch(_){return {}}}
function results(p,unlocked){
  const {list,err,level,spent}=rank(p);
  if(err)return '<p class="warn">'+err+'</p>';
  const pick=list.find(x=>x.ch<=unlocked);
  return '<p>'+(pick?(spent&&pick.full>0?'按本次推币样本，练满优先 ':spent?'样本没有神奇糖，按练到喂糖线排序 · ':'只按练到喂糖线排序 · ')+
      '<b>'+pick.map+'</b>':'暂无已解锁的对照地图')+'</p>'+
    list.map((r,i)=>'<div style="padding:9px 0;border-top:1px solid #8499b338">'+
      '<b>'+(i+1)+'　'+r.map+'</b>'+(r.ch>unlocked?'（未解锁）':'')+
      '<br>车头 '+r.name+' · '+r.sec+' 秒/趟 · '+r.trials+' 趟'+
      '<br>五人战斗经验 '+wan(r.xp)+' · 经验糖 '+wan(r.candy)+
      '<br>进账 '+wan(r.cash)+' ＋ 变卖 '+wan(r.sales)+' → '+Math.round(r.coins)+' 币'+
      '<br>到 '+level+' 级 '+pct(r.ready)+' 只/时'+(spent?' · 神奇糖 '+pct(r.hourly)+' 颗/时 · 练满 <b>'+pct(r.full)+' 只/时</b>':'')+'</div>').join('');
}
function html(snap){
  const owner=PCP.ugOwner(snap)||'local',p=get(owner),unlocked=+snap.story?.unlocked||0;
  return '<section class="card" id="farm150" data-owner="'+owner+'" data-front="'+unlocked+'"><h3>一拖五 · 刷钱刷糖每小时对照</h3>'+
   '<p>五阶从 5 级起，XL 和特大糖补经验，最后用神奇糖果。巨人洞窟两处神奇糖只领一次。重刷不计这两颗。</p>'+
   '<label>喂糖起点 <select data-earn="level"><option value="80">80 级 · 留 20 颗</option><option value="77" '+(+p.level===77?'selected':'')+'>77 级 · 留 23 颗</option></select></label>'+
   '<details><summary>推币机复投 · '+(+p.spent?'已套用样本':'缺少实收，暂不猜练满速度')+'</summary>'+
   '<p>填写同一段推币记录。投币含返币再次投入，卖价不含 S、M 糖。按 S 每颗 300、M 每颗 1800 自动卖出折算。返币和所有卖款循环复投。这里只计算，不会操作背包。</p>'+
   Object.entries(fields).map(([k,v])=>'<label style="display:flex;align-items:center;justify-content:space-between;margin:5px 0">'+v+'<input type="number" min="0" inputmode="decimal" style="width:88px" data-earn="'+k+'" value="'+(Number(p[k])||'')+'"></label>').join('')+
   '</details><p class="sub">模拟对照 · 卡洛斯通关、晴天无加成果、满异色图鉴、五阶满级异色车头。用 5 名 50 级乘客估计稳定经验率。只算挂机时长，未扣手动推币、换人时间与喂糖溢出。老虎机按平均每 2500 ₽ 得 2.310625 币。联盟冠军昼夜同值，其他未标昼夜的地图按白天。</p>'+
   '<div data-output>'+results(p,unlocked)+'</div></section>';
}
if(typeof document!=='undefined')document.addEventListener('input',e=>{
  const root=e.target.closest?.('#farm150');
  if(!root||!e.target.dataset.earn)return;
  const p=Object.fromEntries([...root.querySelectorAll('[data-earn]')].map(x=>[x.dataset.earn,x.value]));
  root.querySelector('[data-output]').innerHTML=results(p,+root.dataset.front);
  root.querySelector('summary').textContent='推币机复投 · '+(+p.spent?'按填写的样本估算':'未计入推币实收');
  try{localStorage.setItem(key(root.dataset.owner),JSON.stringify(p))}catch(_){}
});
G.PCFarm150={maps,rank,html,odds};
})(globalThis);
