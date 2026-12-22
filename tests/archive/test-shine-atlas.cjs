global.self=global;require('./core.js');
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),D={};
for(const k of ['species','evo','wild','mega','capture','legplaces'])D[k]=require('./data/'+k+'.json');
const source=fs.readFileSync(__dirname+'/app.js','utf8');
const ctx={D,PCP,huntLink:id=>String(id),SNAP:{story:{unlocked:0},dexShiny:[25],wildGifts:{}},nm:id=>D.species.sp[id]?.n,esc:String};
for(const [a,b] of [['const FOSSIL_IDS=','\nconst MEGA_RAID_L='],['const MEGA_RAID_L=',';'],['const GOLD_RAZZ=', 'function wildOrder('],['let atlasCache=',"document.addEventListener('toggle'"]]){
 const i=source.indexOf(a);assert(i>=0);vm.runInNewContext(source.slice(i,source.indexOf(b,i)),ctx)
}
let start=performance.now();const rows=ctx.atlasRows(101,false);
console.log('ms',performance.now()-start,rows.length,rows.filter(r=>r.cost).length);
assert.equal(rows.length,new Set(rows.map(r=>r.id)).size);
assert(Object.keys(D.species.sp).every(id=>D.species.sp[id].L||rows.some(r=>r.id===+id)));
for(const id of [20126,20127,479,47901,47902,47903,47904,47905,71003,71103,442,66601,25,70031]){
 const r=rows.find(x=>x.id===id);assert(r);console.log(id,r.band,Math.ceil(r.cost||0),r.detail);
}
assert(!rows.some(x=>x.id===144));
assert(rows.every(r=>!r.cost||r.p>0&&r.p<=1.000001&&r.cap>0&&Number.isFinite(r.cost)));
assert(ctx.atlasRows(0,true).find(r=>r.id===71003).blocked);
assert(rows.find(r=>r.id===25).have);
const data={key:String(D.wild.key),version:require('./data/meta.json').game.version,rows:ctx.atlasPools(D.wild)};
const encoded=JSON.stringify(data);
if(process.argv.includes('--build')){
  for(const dir of ['src','chrome'])fs.writeFileSync(__dirname+'/../'+dir+'/data/atlas.json',encoded);
}else assert.equal(fs.readFileSync(__dirname+'/data/atlas.json','utf8'),encoded);
D.meta=require('./data/meta.json');D.atlas=data;
vm.runInNewContext('atlasCache=null;atlasData=atlasRows(101,false)',ctx);
assert.equal(JSON.stringify(vm.runInNewContext('atlasData',ctx)),JSON.stringify(rows));
assert(ctx.atlasList().includes('下一页'));
console.log('counts',Object.fromEntries([...new Set(rows.map(x=>x.band))].map(b=>[b,rows.filter(x=>x.band===b).length])));
assert.equal(rows.filter(r=>r.name.includes('洛托姆')).length,6);
assert.equal(rows.find(r=>r.id===71103).cost,rows.find(r=>r.id===71003).cost);
assert.equal(rows.find(r=>r.id===66601).fraction,.6);
const csv=[['编号','宝可梦及形态','难度','来源','估算闪点数（单次普通捕获）','最佳池占比','普通捕获率','路线与条件（全章节，闪点数不含等待与进化成本）']];
const pct=n=>n?(100*n).toFixed(4)+'%':'';
for(const r of rows)csv.push([r.id,r.name,r.band,r.kind,r.cost?Math.ceil(r.cost):'',pct(r.p),pct(r.cap),r.detail.replace('需确认前置事件','需前置事件')]);
const output='\uFEFF'+csv.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\n')+'\n';
const filename=__dirname+'/../shiny-atlas.csv';
if(process.argv.includes('--build'))fs.writeFileSync(filename,output);
else assert.equal(fs.readFileSync(filename,'utf8'),output);
