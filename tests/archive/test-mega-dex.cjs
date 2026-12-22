const assert=require('node:assert/strict');
const fs=require('node:fs');
global.self=global;
require('./core.js');
const game=fs.readFileSync(`${__dirname}/game.js`,'utf8');
const rows=Function('PCP',game.slice(game.indexOf('function dexMegaRows'),game.indexOf('function installDexMega'))+';return dexMegaRows')(PCP);
const data=['mega','live','route'].map(name=>require(`./data/${name}.json`));
const now=Date.parse('2026-12-13T06:00:00+08:00');
const trainer={id:123,since:456};
const get=(id,mega={},extra={})=>rows(id,{trainer,mega,...extra},...data,now);
let windows=0;
for(const stone of data[0].stones){
  const row=get(stone.mega)[0];
  assert.equal(row.key,stone.k);
  assert.ok(row.lines.length);
  assert.ok(get(stone.base).some(item=>item.key===stone.k));
  assert.deepEqual(get(stone.mega,{g:{[stone.k]:[1,0]},s:{[stone.k]:[0,1]}}),[]);
  if(stone.cat.some(kind=>['wild','spot','chapter_raid'].includes(kind)))assert.match(row.progress,/预计再/);
  for(const [start] of stone.raidWin){
    const hour=Date.parse(start.replace(' ','T')+':00+08:00');
    assert.equal(PCP.nextMegaHour(stone.k,hour),hour);
    windows++;
  }
}
assert.deepEqual(get(25),[]);
const pair=get(6,{g:{'charizardite-x':[0,1]},n:{charizardite:22}});
assert.equal(pair.length,2);
assert.match(pair[0].progress,/22 次有效击败.*异色石/);
assert.match(pair[1].progress,/22 次有效击败/);
assert.match(get(94,{q:{gengarite:32},wait:{gengarite:0}})[0].progress,/32 次判定.*普通已生成/);
assert.match(get(94,{qb:{gengarite:100}},{stats:{battles:102}})[0].lines.at(-1),/13 场/);
assert.match(get(130,{r:{gyaradosite:9}})[0].progress,/9 胜/);
assert.match(get(448)[0].progress,/再 1 胜.*异色石/);
assert.equal(get(448,{s:{lucarionite:[0,1]}})[0].lines.length,1);
assert.match(get(65,{},{casinoCount:686})[0].progress,/686\/3,300/);
assert.match(get(531,{au:[15,0]})[0].lines[0],/15\/25/);
assert.match(get(214,{},{trainer:null})[0].progress,/暂不能预测/);
if(process.argv[2]){
  const save=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  const before=JSON.stringify(save);
  for(const stone of data[0].stones){
    const actual=rows(stone.mega,save,...data,now);
    assert.equal(actual.length,PCP.ownCnt(save.mega,stone.k,false)&&PCP.ownCnt(save.mega,stone.k,true)?0:1);
  }
  assert.equal(JSON.stringify(save),before);
}
console.log('Mega HUD:',data[0].stones.length,'stones,',windows,'raid windows OK');
