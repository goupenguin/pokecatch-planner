'use strict';
// Audit the two real indexes independently. This is a coverage ledger, not
// evidence of a click. The listed browser scripts supply the receipts.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
function array(text,anchor,ctx={}){
 const i=text.indexOf(anchor);assert(i>=0,anchor);
 const start=text.indexOf('[',i+anchor.length),end=text.indexOf('];',start);
 assert(start>i&&end>start,anchor);
 return vm.runInNewContext(text.slice(start,end+1),ctx,{timeout:1000});
}
const app=read('app.js'),game=read('game.js');
const groups=array(app,'const GROUPS=');
const tasks=array(app.slice(app.indexOf('function findTask218(')),'const source=');
const PCR={KINDS:array(read('reminders.js'),'const KINDS=')};
const remFields216=array(game,'const remFields216=',{PCR});
const finder=array(game,'const nativeTargets216=',{remFields216});
const fields=new Set(finder.map(r=>r[0]));
assert.equal(fields.size,finder.length);
const mapping={
 'candy:train':['candy','操作','单练合练、增益、宝石缺口、重算和停止，奖励档仍待实战核对','finder raise fold'],
 'tower:train':['tower','部分','可试算、停算和重试，缺 195 层原档','tower'],
 'bloc:train':['bloc','操作','培养收益、站位、库存变化、停止和重算，待实战对账','finder raise'],
 lv:['level training passenger improve','部分','喂糖线、满级时间、到线补位，按地下与首领目标比较练级与升阶，缺宝石预算与超级形态覆盖判定','training swap swap-multi swap-reload improve'],
 bloc:['bloc rem-mark','操作','十人应用、停配、关闭自动、冲突撤销、批量档位回放','events batch-bloc'],
 candy:['candy rem-mark','操作','六人应用、停配、关闭自动、冲突撤销','events'],
 tower:['tower','部分','完整名单、三模式重打、本轮战况开关续算和停止，缺实战逐格对账','tower tower-pair'],
 'bosses:target-493':['world-team rem-mark','操作','护盾和捕获分开配队、停配，保留开战确认','world'],
 bosses:['rem-tip improve','部分','首领换队提示、六人应用与停止、自动配队开关和培养试算，缺全首领实绩对账','reminders events improve'],
 raids:['raid raid-team skills','部分','轮换、八首领各十二只备选、六人复测、双人位应用与停止，缺实际战绩对账','finder raid-list events guides'],
 ug:['under route','操作','奖励目标、选队与留队冲突拦截，出发需确认','ug-picker ug-night finder'],
 story:['story story-fill','操作','道馆试算、单练合练、队伍页手动应用和停止，保留禁用项与开战确认','battle story-fill'],
 league:['league','部分','地区、档位、六人连战试算、下一档放入队伍和停止，首胜奖励实绩待验','battle league-fill'],
 breed:['parents','部分','可筛亲本、补缺和核对空位，寄养仍手动','collection'],
 'breed:eggs':['egg','查看','原生蛋槽与特殊形态、缺序和更正，待实战对账','finder hatch'],
 'breed:eta':['eta','查看','寄养时间与展开','finder'],
 wild:['wild dex-card day','操作','地图锁闪、愿望、队列与撤销','map dex day'],
 'wild:hunt':['wild stone','操作','指定重置、停刷和取消续刷','map-reset'],
 'wild:results':['results','操作','最近五十条、筛选、捕获与经过，可预览和复制单条脱敏诊断，不上传','book'],
 mega:['stone dex-card','操作','排石、置顶、移除和停止','dex map-reset'],
 dex:['dex-card gaps','操作','地图按图鉴、持有和地下形态筛选、改预约，原生详情可排石','dex gaps'],
 trade:['trade rem-trade wishes','查看','仅统计与提醒，禁止代提交','finder reminders guides'],
 casino:['slots forecast','操作','六档、预算、复投、预测、停止和未确认防重','finder casino'],
 box:['box','操作','名称、编号与占用筛选，按潜力、培养进度或满练提升排序，原生格定位','collection'],
 'home:pilot':['shift goal routes','操作','八小时、暂停、继续、停止、重设目标和空档路线','night quick schedule reload shortcuts'],
 farm:['passenger training routes carry','部分','换人和切换成本、三模式车头历史回放，缺当前版本实战','training swap carry'],
 gain:['balance','部分','点 HUD 状态查本班收支、在途与到点简报，缺全历史对账','balance-hud end'],
 rem:['hud-size hud-opacity hud-reset hud-power hud-pause hud-tools opt-trade opt-dock opt-test opt-backup','部分','显示、提醒、交换标注、侧栏、备份页回执。双包无系统通知权限，备份导出仍需本人确认','view reminders options'],
 giant:['giant carry','部分','历史一拖五前十、果前后、持有和三模式比较，仍缺最新实战','battle carry']
};
const labels=new Map(tasks.map(([,title,key])=>[key,title]));
assert.equal(labels.size,tasks.length);
const tabs=groups.flatMap(row=>row[2]);
assert.deepEqual(Array.from(new Set(tabs)).sort(),Array.from(new Set([...labels.keys()].map(k=>k.split(':')[0]).concat('giant'))).sort());
labels.set('giant','巨人洞窟（独立页）');
assert.deepEqual([...labels.keys()].sort(),Object.keys(mapping).sort());
const counts={},checked=new Set(),testFiles=new Set();
const rows=['| 规划入口 | 搜索标识 | 范围 | 已核对与缺口 | 双浏览器用例 |','| --- | --- | --- | --- | --- |'];
const runner=read('verify-release.py').split('    native={')[1].split('\n')[0];
for(const [key,title] of labels){
 const [ids,state,note,tests]=mapping[key];
 counts[state]=(counts[state]||0)+1;
 assert.equal(!ids,state==='待补');assert.equal(!tests,!ids);
 for(const id of ids.split(' ').filter(Boolean)){assert(fields.has(id),id);checked.add(id)}
 for(const test of tests.split(' ').filter(Boolean)){
   assert(runner.includes("'"+test+"'"),test);
   assert.match(read('test-'+test+'216.cjs'),/require\(['"]\.\/native-fixture216\.cjs['"]\)/,test);
   testFiles.add(test);
 }
 rows.push('| '+[title,ids||'—',state,note,tests||'—'].join(' | ')+' |');
}
// All host scenarios must be registered in both directions. A test
// written outside the release list or missing from the ledger is a gap.
const roots=fs.readdirSync(__dirname).filter(name=>/^test-.*216\.cjs$/.test(name)&&
  name!=='test-inventory216.cjs'&&/require\(['"]\.\/native-fixture216\.cjs['"]\)/.test(read(name)))
  .map(name=>name.slice(5,-7)).sort();
assert.deepEqual([...testFiles].sort(),roots);
assert.deepEqual([...runner.split('in (')[1].matchAll(/'([^']+)'/g)].map(m=>m[1]).sort(),roots);
assert.deepEqual(Array.from(remFields216,r=>r[0]).sort(),'banner berry daily egg lead mark mega notify ring tip trade weekly world'.split(' '));
for(const [id] of remFields216)checked.add('rem-'+id);
assert.deepEqual([...checked].sort(),[...fields].sort());
assert.equal([...fields].filter(id=>!['skills','wishes'].includes(id)).length,57);
assert.equal(fields.size,59);
console.log('PASS static inventory only',tabs.length,'pages',tasks.length,'planner tasks',fields.size,'HUD results',counts,testFiles.size,'referenced browser cases');
if(process.argv.includes('--table'))console.log(rows.join('\n'));
