// Offline: exercise the actual packaged planner. Keep chapter/time/availability assumptions explicit.
'use strict';
process.env.TZ='Asia/Shanghai';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../..'),file=path.join(dir,'AFK-REFERENCE.md');
const version=require('../../version.json').version;
global.self=global;
for(const name of ['core','calc','farm150'])require('../../chrome/'+name+'.js');
const f=PCFarm150, phases=[],pool=new Map();
const names={normal:'一般',fire:'火',water:'水',grass:'草',bug:'虫',electric:'电',rock:'岩石',fairy:'妖精',ground:'地面',ghost:'幽灵',flying:'飞行',steel:'钢',fighting:'格斗',psychic:'超能力',ice:'冰',poison:'毒',dark:'恶',dragon:'龙'};
for(let d=0;d<18;d++)for(const h of [12,22]){
 const now=new Date(2026,11,16+d,h).getTime(),day=PCP.ugDate(now),rows=f.candidates163(day,h);
 const type=rows.find(r=>r.ch===101).type;
 assert.equal(f.cycleDay(day),d);assert(names[type]);assert(rows.length);
 for(const r of rows)pool.set(r.id,r.name);
 phases.push({d,h,day,now,rows,type:names[type]});
}
const s={seed:{id:8,since:11},story:{chapter:83,unlocked:101},team:[1,2,3,4,5,6],under:{slots:[],used:{}},
 mons:[25,1,2,3,4,5,...pool.keys()].map((i,j)=>({u:j+1,i,w:'box',s:true,l:j>=6?100:50,r:5}))};
const p=f.config162({},'smart'),hour=x=>x===12?'昼':'夜';
const line=(...x)=>'| '+x.join(' | ')+' |';
const table=(head,rows)=>[line(...head),line(...head.map(()=>'---')),...rows.map(a=>line(...a))].join('\n');
function route(o){
 const row=r=>r.map.replace(/[「」]/g,'').replace('第',' ').split('章')[0]+' '+r.name;
 return o.minutes===60?row(o.a):row(o.a)+' '+o.minutes+' 分 ＋ '+row(o.b)+' '+(60-o.minutes)+' 分';
}
const sample=[],rotations=[],raw=[],choices=[];
const guide=fs.readFileSync(path.join(dir,'AFK-GUIDE.md'),'utf8'),goal=f.target();
const amount=x=>x.toLocaleString('en-US');
goal.lines.forEach((l,i)=>assert(guide.includes(line('一二三四五'[i],l,amount(goal.xp[i]),100-l)),'guide rank '+(i+1)));
assert(guide.includes(line('合计','一至五阶',amount(goal.need),goal.count)));
for(const {d,h,day,now,rows,type} of phases){
 const o=f.smart163(p,s,now),home=f.home164(s,p,now);
 assert(o&&home?.team);assert.equal(o.teams.size,pool.size);
 const chosen=pool.get(home.carry);
 const m=f.rank(p,rows).list.filter(x=>x.ch===101),r=m.find(a=>a.id===home.carry);
 assert(r);
 const earn=x=>[Math.round((x.xp+x.candy)/1e4),Math.round(x.coins)];
 const label=type+' · '+hour(h);
 rotations.push([d,label,chosen,home.backup||'无',...earn(r)]);
 choices.push([label,route(o)]);
 if(d===0){
  for(const [title,receipt] of [['未填实收',{}],['假设 10＋10',{spent:1000,big:10,rare:10}],['假设 10＋4',{spent:1000,big:10,rare:4}]]){
   const ref=f.smart163(f.config162(receipt,'smart'),s,now);
   sample.push([hour(h),title,route(ref),ref.score>0?(1/ref.score).toFixed(2):'不估算']);
   if(receipt.rare===(h===12?10:4)){
     const limited=f.rank(receipt,f.phaseRows(day,h).filter(r=>[93,95,101,83].includes(r.ch))).list;
     const four=f.whole165(limited,true,60,0);
     for(const plan of [four,ref]){
       const time=plan.minutes===60?'':' '+plan.minutes+' 分＋10 章 '+(60-plan.minutes)+' 分';
       assert.equal(plan.a.ch,h===12?101:93);assert.equal(plan.b.ch,93);
       assert(guide.includes('卡洛斯 '+(h===12?18:10)+' 章'+time+'，'+(1/plan.score).toFixed(2)+' 小时/只'));
     }
   }
  }
  for(const x of f.rank(p,rows).list.sort((a,b)=>a.ch-b.ch||b.coins-a.coins)){
   const shared=f.phaseRows(day,22).find(y=>y.ch===x.ch).h===f.phaseRows(day,12).find(y=>y.ch===x.ch).h;
   if(h===22&&shared)continue;

   raw.push([x.map,shared?'共用':hour(h),x.name,...earn(x),x.wins+'/'+x.trials,x.down]);
  }
 }
}
const title='# 挂机数据对照表 · '+version;
const body=[title,'[返回挂机机制解读](AFK-GUIDE.md) · 数据直接取自发行包。这里列的是规划器会用到的样本，不是账号实测或全游戏排行榜。',
'## 怎么读',
'合成队伍有五名乘客，可选车头 '+pool.size+' 种，全部五阶 100 级、异色、可用。六区已连通，地图解锁到卡洛斯第 18 章。参与比较的车头为 '+[...pool.values()].join('、')+'。',
'按北京时间 2026 年 12 月 16 日起连续 18 天，取每天 12 点和 22 点。只用于复现模型。日期和昼夜边界另见主文。每小时经验单位为万，含五位乘客和地图保留经验糖。币按长期换币均值估算。未扣换图、换人、投币及喂糖时间。约数显示相同不代表原值相同。',
'## 黄线下的地图与练满时间',
'下表跑完整候选。假设 10＋4 表示每净消耗 1,000 币取得 10 颗特大经验糖和 4 颗神奇糖。一至五阶按黄线补满，共计 '+amount(goal.need)+' 经验和 '+goal.count+' 颗神奇糖。小时数是稳定连续刷图的等价资源耗时，不保证一轮就养满。',
table(['时段','实收条件','一小时内的选择','小时/只'],sample),
'## 空闲固定回卡洛斯第 18 章',
'不填推币实收，按综合平衡挑车头。偏移 0 是 2026 年 12 月 16 日，后续按 18 天循环。每行只在本图比较。替补为当前表内次选，实战中占用、队伍变化和实收会改变排序。',
table(['偏移','属性与时段','首选','替补','经验万/时','币/时'],rotations),
'## 神奇糖果专用补测',
'仅用于神奇糖果模式。每只车头昼夜各半。下方综合表保留原样本。',
table(['地图','车头','趟数','昼币/时','夜币/时'],[['闪焰队','超级赫拉克罗斯',7400,1074,1069],['闪焰队','战槌龙',7400,1072,1068],['巨人洞窟','超级赫拉克罗斯',1920,974,922],['巨人洞窟','超级火焰鸡',1920,946,949],['巨人洞窟','焰白酋雷姆',1920,964,934]]),
'## 智能练级跨图比较',
'同一批候选，未填推币实收。时间以满一小时为例。若首选不在列表，需要先核对模式、可用车头、队伍、游戏日与输入。',
table(['属性与时段','综合平衡方案'],choices),
'## 毒属性样例的全部可比较车头',
'按地图与时段分组，组内按币量降序。共用表示模型没有拆分昼夜。列出样本规模，避免把短测全胜当成必胜。当前轮仅更新卡洛斯 10、12、18 与合众 18 的毒属性日对照，其他沿用既有数据。',
table(['地图','时段','车头','经验万/时','币/时','胜/趟','车头倒下'],raw),
'由 tests/archive/guide-data.cjs 在本地生成。执行时不会读取玩家存档、访问网络或操作游戏。更新方法见主文。'].join('\n\n')+'\n';
// Keep hand-reviewed release notes above the generated tables.
const link='[返回挂机机制解读]';
const old=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
assert(old.includes(link)&&body.includes(link));
const reviewed=old.slice(0,old.indexOf(link)).replace(/^# .*$/m,title)+body.slice(body.indexOf(link));
if(process.argv.includes('--write'))fs.writeFileSync(file,reviewed);
else assert(fs.existsSync(file)&&fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')===reviewed,'AFK-REFERENCE.md 过期。请运行 node src/guide-data.cjs --write 并复核正文');
console.log('PASS reference',version,'phases',phases.length,'sample plans',sample.length,'route rows',raw.length);
