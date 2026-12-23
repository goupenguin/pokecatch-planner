
// Build data/whole403.json: every obtainable species with its real "just obtained" level and where to get it.
const fs=require('fs'),path=require('path');
const D=process.argv[2]||process.env.WORK_DIR + '/data';
const rd=f=>JSON.parse(fs.readFileSync(path.join(D,f),'utf8'));
const src=fs.readFileSync(process.env.GAME_SRC,'utf8');
const obt=rd('obtainable.json'), dex=rd('dex.json').loc, lp=rd('legplaces.json'), evo=rd('evo.json'), mega=rd('mega.json').stones, sp=rd('species.json').sp;
const fossils={};{const m=/FOSSILS:\{(.+?)\}\}/.exec(src); if(m){for(const mm of m[1].matchAll(/\[(\d+),(\d+)\]/g))fossils[+mm[1]]=+mm[2];}}
const ITEM=evo.items||{};
const megaBase=new Map(mega.map(s=>[+s.mega,s]));
const REGION={kanto:'关都',johto:'城都',hoenn:'丰缘',sinnoh:'神奥',unova:'合众',kalos:'卡洛斯'};
const memo=new Map();
function baseOfForm(id){ if(id>10000&&id<70000) return Math.floor(id/100); return null; }
function info(id,depth=0){
  if(memo.has(id))return memo.get(id);
  if(depth>8)return null;
  let r=null;
  if(lp[id]){const p=lp[id];r={l:100,how:p.roam?'fight':'fight',where:(p.roam?'游走神兽巢穴（烧焦塔等）· ':'传说巢穴 · ')+(p.zoneZh||p.place||p.chapter||'')+(p.regZh?'（'+p.regZh+'）':''),src:'legend-zone Lv100'};}
  else if(id===493){r={l:100,how:'fight',where:'世界 Boss 阿尔宙斯（神奥）',src:'worldboss'};}
  else if(megaBase.has(id)){const mb=megaBase.get(id);const bi=info(mb.base,depth+1);r={l:bi?bi.l:5,how:'mega',where:'用「'+(mb.zh||mb.k)+'」超级进化'+(sp[mb.base]?'（'+sp[mb.base].n+'）':'')+(bi&&bi.where?'；本体来源：'+bi.where:''),src:'mega<-'+mb.base};}
  else if(fossils[id]){r={l:fossils[id],how:'mine',where:'地下挖矿复活化石（复活等级 '+fossils[id]+'）',src:'fossil'};}
  else if(dex[id]&&dex[id].length){let best=null;for(const e of dex[id]){const lv=e[3];if(Array.isArray(lv)&&lv.length){if(!best||lv[0]<best.lv[0])best={lv,ch:e[0]};}}
    r=best?{l:best.lv[0],how:'catch',where:'野外捕捉 · '+best.ch+'（出现等级 '+best.lv[0]+'–'+best.lv[1]+'）',src:'wild'}:{l:5,how:'catch',where:'野外捕捉',src:'wild?'};}
  else if(evo.from[id]&&evo.from[id].length){const e=evo.from[id][0];const pi=info(e.from,depth+1);const pl=pi?pi.l:5;
    const l=e.level?Math.max(e.level,pl):pl;
    const howTxt=e.level?('练到 '+e.level+' 级进化'):(e.item?('用'+(ITEM[e.item]||e.item)+'进化'):'进化');
    r={l,how:'evolve',where:'由'+(sp[e.from]?sp[e.from].n:'#'+e.from)+howTxt+(pi&&pi.where?'；前身来源：'+pi.where:''),src:'evo<-'+e.from};}
  else {const bf=baseOfForm(id);if(bf&&bf!==id&&sp[bf]){const bi=info(bf,depth+1);if(bi)r={l:bi.l,how:bi.how,where:'形态 · 同'+(sp[bf].n)+'：'+bi.where,src:'form<-'+bf};}}
  if(!r&&id>=49301&&id<=49316){r={l:100,how:'fight',where:'世界 Boss 阿尔宙斯 + 对应石板换形态',src:'arceus-plate'};}
  memo.set(id,r);return r;
}
const out={version:1,note:'whole-game obtainable species; l = level when first obtained per game rules; rank 0',mons:{}};
const ids=[...new Set([...obt.ids,...obt.megas])];
const unknown=[];
for(const id of ids){const r=info(id);if(!r){unknown.push(id);continue;} out.mons[id]={l:r.l,r:0,how:r.how,where:r.where,src:r.src};}
out.unknown=unknown;

// --- supplement: gifts, static encounters, eggs, prizes, trades, encounter tables from game source ---
const enc={};
for(const mm of src.matchAll(/\[(\d+),(\d+),(\d+),(\d+),"([^"]+)"\]/g)){const id=+mm[1];(enc[id]=enc[id]||[]).push({lo:+mm[2],hi:+mm[3],how:mm[5]});}
const stat={};
for(const mm of src.matchAll(/kind:"(static|gift|egg)",name:"([^"]+)"[^{}]{0,260}?/g)){
  const seg=mm[0];const idm=/id:(\d+)/.exec(seg);if(!idm)continue;const lv=/level:(\d+)/.exec(seg);
  (stat[+idm[1]]=stat[+idm[1]]||[]).push({kind:mm[1],name:mm[2],lv:lv?+lv[1]:null});
}
const gift={};
for(const mm of src.matchAll(/gift:\{key:"[^"]+",choices:\[([\d,]+)\],level:(\d+)/g))for(const x of mm[1].split(','))(gift[+x]=gift[+x]||[]).push(+mm[2]);
const prize={};
for(const mm of src.matchAll(/\{id:(\d+),level:(\d+),price:/g))(prize[+mm[1]]=prize[+mm[1]]||[]).push(+mm[2]);
function supplement(id){
  const cands=[];
  for(const e of enc[id]||[]){
    const h=e.how;
    if(/gift-egg/.test(h))cands.push({l:5,how:'breed',where:'领蛋孵化（蛋孵出等级 5）',src:'egg'});
    else if(/gift/.test(h))cands.push({l:e.lo,how:'gift',where:'剧情赠送（等级 '+e.lo+'）',src:'gift'});
    else if(/npc-trade/.test(h))cands.push({l:e.lo,how:'trade',where:'NPC 交换（等级 '+e.lo+'）',src:'npc-trade'});
    else if(/pokemon-ranger/.test(h))cands.push({l:5,how:'breed',where:'蛋孵化（孵出等级 5）',src:'egg'});
    else cands.push({l:e.lo,how:'catch',where:'野外捕捉（出现等级 '+e.lo+'–'+e.hi+'）',src:'wild'});
  }
  for(const g of gift[id]||[])cands.push({l:g,how:'gift',where:'剧情赠送（等级 '+g+'）',src:'gift'});
  for(const st of stat[id]||[]){
    if(st.kind==='egg')cands.push({l:5,how:'breed',where:'领蛋孵化 · '+st.name+'（孵出等级 5）',src:'egg'});
    else cands.push({l:st.lv||20,how:st.kind==='static'?'catch':'gift',where:(st.kind==='static'?'定点遭遇 · ':'赠送 · ')+st.name+'（等级 '+(st.lv||20)+'）',src:st.kind});
  }
  for(const p of prize[id]||[])cands.push({l:p,how:'prize',where:'游戏城兑奖（等级 '+p+'）',src:'prize'});
  if(id===489)cands.push({l:5,how:'breed',where:'玛纳霏放在饲育屋生蛋孵出（孵出等级 5）',src:'egg'});
  if(id===490)cands.push({l:5,how:'breed',where:'神奥海上路线拾到玛纳霏蛋孵化（孵出等级 5）',src:'egg'});
  if(id===17201)cands.push({l:5,how:'breed',where:'饲育屋皮卡丘/雷丘 1% 生出刺刺耳皮丘蛋（孵出等级 5）',src:'egg'});
  if(!cands.length){const bf=id>10000&&id<70000?Math.floor(id/100):null;if(bf&&bf!==id){const bi=info(bf)||supplement(bf);if(bi)cands.push({l:bi.l,how:bi.how,where:'形态 · 同'+(sp[bf]?sp[bf].n:bf)+'：'+bi.where,src:'form'});}}
  if(!cands.length)return null;
  cands.sort((a,b)=>a.l-b.l);return cands[0];
}
for(const id of unknown.slice()){
  const r=supplement(id);if(!r)continue;
  out.mons[id]={l:r.l,r:0,how:r.how,where:r.where,src:r.src};
}
out.unknown=unknown.filter(id=>!out.mons[id]);

fs.writeFileSync(path.join(D,'whole403.json'),JSON.stringify(out));
const bySrc={};for(const v of Object.values(out.mons)){const k=v.src.split('<-')[0];bySrc[k]=(bySrc[k]||0)+1}
console.log('ids',ids.length,'written',Object.keys(out.mons).length,'unknown',unknown.map(i=>i+':'+(sp[i]&&sp[i].n)).join(' '));
console.log(bySrc, 'fossils',fossils);
for(const id of [25,150,384,243,3,68,134,70031,72481,138,47901,49301,66601,351,479,489,490,17201]) console.log(id, sp[id]&&sp[id].n, JSON.stringify(out.mons[id]));
