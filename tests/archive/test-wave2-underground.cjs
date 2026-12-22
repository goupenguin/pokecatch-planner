const assert=require('assert'),fs=require('fs'),path=require('path');
global.self=global;require('./core.js');require('./calc.js');require('./compute.js');
const read=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'data',n+'.json'),'utf8'));
const data=Object.fromEntries(['bloc','moves','farm','story','wild','rewards','species','ug','boss','xp','taste','evo','live'].map(n=>[n,read(n)]));PCJ.setData(data);
const original=PCP.slim(JSON.parse(fs.readFileSync(path.join(__dirname,'../save/save-real.json'),'utf8')));
for(const count of [2,3,4]){
  const s=structuredClone(original),zones=PCC.ugBiomes().slice(0,count);
  s.under={...(s.under||{}),shown:zones,next:zones,slots:[],sent:0,used:{},extra:count-1,day:PCP.ugDate()};
  PCJ.BUDGET_MS=3000;const result=PCJ.run({k:'ugday'},s,'wave2');
  assert.equal(result.plan.length,count,`${count} 条通道应各有一支队伍`);
  const used=new Set();for(const p of result.plan){assert.equal(p.team.length,3);assert(Number.isFinite(p.floor)&&p.floor>0);
    const team=p.team.map(u=>s.mons.find(m=>String(m.u)===String(u)));assert(team.every(Boolean));assert(PCC.teamLegal(team,PCC.BOSSRULE.ug));
    for(const m of team){assert(!used.has(String(m.u)));assert(!m.w||m.w==='box');used.add(String(m.u))}}
  console.log(`真实存档 ${count} 条通道：${result.plan.length} 队、每队 3 只、成员不重复；${result.over?'搜索限时':'搜索完成'}`);
}
