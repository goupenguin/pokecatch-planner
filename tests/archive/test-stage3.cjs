const assert=require('assert'),fs=require('fs'),path=require('path');
global.self=global;
require('./core.js');require('./calc.js');
const read=p=>JSON.parse(fs.readFileSync(path.join(__dirname,p),'utf8'));
const save=JSON.parse(fs.readFileSync(path.join(__dirname,'../save/save-real.json'),'utf8'));
const snap=PCP.slim(save),live=read('data/live.json');
const game=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const ids=(game.match(/const MEGA_IDS=\[([^\]]+)\]/)||[])[1].split(',').map(Number);
assert.equal(live.raids.length,10);
for(const raid of live.raids)assert(ids.includes(+raid.mega),raid.key);
assert(!app.includes('每把约 40 秒'));assert(!game.includes('每把约 40 秒'));
assert(game.includes('const progress=x.pred?'));assert(game.includes('canTxt(S,g)'));
const roll=PCP.mkRoll(live.key,save.trainer.since,save.trainer.id);
for(const raid of live.raids){const n=snap.mega.r[raid.key]||0;const p=PCP.predictRaid(roll,raid.key,n,raid.gem??live.raidGem,live.raidShiny,snap.mega,!!raid.shiny);assert(p);}
for(const [a,b] of [[643,64602],[644,64601],[64601,64602],[70031,70061]])assert(!PCC.teamLegal([{i:a},{i:b}]));
assert(PCC.teamLegal([{i:643},{i:644}]));
console.log('阶段 3 真实存档：10 场团体战预测和选人识别、互斥规则、悬浮框标记通过');
