const assert=require('assert'),fs=require('fs'),path=require('path');
global.self=global;require('./core.js');require('./calc.js');require('./compute.js');
const read=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'data',n+'.json'),'utf8'));
const D=Object.fromEntries(['bloc','moves','farm','story','wild','rewards','species','ug','boss','xp','taste','evo','live','guides'].map(n=>[n,read(n)]));PCJ.setData(D);
const snap=PCP.slim(JSON.parse(fs.readFileSync(path.join(__dirname,'../save/save-real.json'),'utf8')));
const source=fs.readFileSync(path.join(__dirname,'../src-live/app.js'),'utf8');
const block=source.slice(source.indexOf('a.MegaChapters=function'),source.indexOf('];let L=null',source.indexOf('a.MegaChapters=function')));
assert.equal(D.live.raids.length,10);
for(const r of D.live.raids){const escaped=r.key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const m=block.match(new RegExp('key:"'+escaped+'"[^}]*?power:([\\d.]+),hp:([\\d.]+)'));assert(m,r.key);assert.equal(r.power,+m[1]);assert.equal(r.hp,+m[2]);}
for(const [a,b] of [[643,64602],[644,64601],[64601,64602],[70031,70061],[25,25]])assert(!PCC.teamLegal([{i:a},{i:b}]));
assert(PCC.teamLegal([{i:643},{i:644}],PCC.BOSSRULE.plain));
const jobs=PCJ.bossJobs(D.guides);for(const raid of D.live.raids){const j=jobs.find(x=>x.bid===raid.mega);assert(j,raid.key);assert.equal(j.rule.maxLeg,undefined,raid.key);}
console.log('通过：真实存档读取、10 组源码倍率、配队任务及互斥规则');
let missing=0;const sh=PCC.shinyCtx(snap);for(const raid of D.live.raids){const result=PCC.bossTeam(raid.mega,snap.mons,sh,6,[],PCC.BOSSRULE.plain);if(!result){console.error('未通过：'+raid.key+' 缺少首领计算数据，无法生成配队');missing++;}}
if(missing)process.exitCode=1;
