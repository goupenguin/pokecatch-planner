const assert=require('assert'),fs=require('fs');global.self=global;require('./core.js');
const save=JSON.parse(fs.readFileSync('../save/save-real.json','utf8'));const snap=PCP.slim(save);assert.deepStrictEqual(snap.legTries,save.legTries||{});
const copy=JSON.parse(JSON.stringify(save));copy.legTries={'150':4,'bad':3,'151':-2};assert.deepStrictEqual(PCP.slim(copy).legTries,{'150':4});
const app=fs.readFileSync('app.js','utf8');assert(app.includes('legendCaptureInfo(b,T)'));assert(app.includes('1/rate'));assert(fs.readFileSync('sync.js','utf8').includes("'wildN','legTries'"));console.log('真实存档传说投球计数、异常值过滤及展示接入通过');
