'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/app.js','utf8');
const rate=vm.runInNewContext(src.slice(src.indexOf('function theoreticalRate222('),src.indexOf('function theoBossSection('))+';theoreticalRate222',{pct:v=>(v*100).toFixed(2)+'%'});
assert.match(rate({win:1,trial:{n:400,wins:400}}),/样本全胜，非必胜.*400\/400.*99.05%–100.00%/);
assert.match(rate({win:0.5,trial:{n:100,wins:50}}),/40.38%–59.62%/);
assert.match(rate({win:0,trial:{n:100,wins:0}}),/0.00%–3.70%/);
assert.doesNotMatch(rate({win:0.99999}),/100|全胜/);
assert.doesNotMatch(rate({win:1}),/100|区间/);
assert.doesNotMatch(rate({win:0.5,trial:{n:100,wins:99}}),/区间/);
assert.match(rate({win:NaN}),/暂无/);
console.log('PASS theoretical raid samples, near-perfect rounding, Wilson limits and legacy data');
// Both consumers must get exactly the same lineups, ordering and damage.
// The opt-in payload adds only the two counts from each measured trial.
global.self=global;
require('./core');require('./calc');require('./compute');
const data={};
for(const k of ['bloc','moves','farm','story','wild','rewards','species','ug','boss','xp','taste','evo','live'])data[k]=require('./data/'+k+'.json');
PCJ.setData(data);
const snap=PCP.slim({trainer:{id:222,since:123},adv:{chapter:83,unlocked:101},mons:[],team:[],elite:{}});
const job={k:'theo',scope:'boss',bid:145,size:6,rule:{},ids:Object.keys(data.species.sp).map(Number)};
const plain=PCJ.run(job,structuredClone(snap),'both');
const full=PCJ.run({...job,reportTrials:true},structuredClone(snap),'both');
assert(full.trial&&full.alts.length===10);
for(const r of [full,full.ok,...full.alts].filter(Boolean)){
 assert.deepEqual(Object.keys(r.trial),['wins','n']);
 assert(r.trial.n>0&&r.win===r.trial.wins/r.trial.n);
 assert.match(rate(r),/95% 区间/);
 delete r.trial;
}
assert.deepEqual(full,plain);
