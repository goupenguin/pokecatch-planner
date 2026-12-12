const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=__dirname, old=fs.readFileSync(path.join(root,'..','wave5-baseline','game.js'),'utf8');
const load=n=>JSON.parse(fs.readFileSync(path.join(root,'data',n+'.json'),'utf8'));
const save=JSON.parse(fs.readFileSync(path.join(root,'..','save','save-real.json'),'utf8'));
const date=class extends Date{constructor(...a){super(...(a.length?a:[1765500000000]))}static now(){return 1765500000000}};
function env(){const c={console,Date:date,Intl,Math,Map,Set,JSON,Array,Object,String,Number,Promise,localStorage:{getItem:()=>null,setItem:()=>{}},setTimeout,clearTimeout};c.self=c;c.window=c;c.globalThis=c;vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(root,'core.js'),'utf8'),c);return c}
const c=env();c.__pcpSP=load('species');c.__pcpWX=load('wx');c.B={runtime:{getURL:()=>''},storage:{local:{set:()=>{}}}};c.fetch=()=>new Promise(()=>{});
const phase=old.slice(old.indexOf('  function phaseNow()'),old.indexOf('  function stoneCondition(',old.indexOf('  function phaseNow()')));
const wild=old.slice(old.indexOf('  function shinyBuff(S)'),old.indexOf('\n  function lines(F,S)',old.indexOf('  function shinyBuff(S)')));
const lv=old.slice(old.indexOf('  const LVY='),old.indexOf('\n  const hmTxt=',old.indexOf('  const LVY=')));
vm.runInContext('let LIVE='+JSON.stringify(load('live'))+',WILD='+JSON.stringify(load('wild'))+';'+phase+wild+lv+';XPD='+JSON.stringify(load('xp'))+';this.expectedWild=wildPredict(this.testSave);this.expectedLv=teamLv(this.testSave);',Object.assign(c,{testSave:save}));
const w=env();w.importScripts=()=>{};w.fetch=url=>Promise.resolve({json:()=>Promise.resolve(load(path.basename(url,'.json')))});let message;w.postMessage=m=>message=m;vm.runInContext(fs.readFileSync(path.join(root,'save-worker.js'),'utf8'),w);
(async()=>{await w.onmessage({data:{type:'save',id:1,raw:JSON.stringify(save),active:true,device:'test',why:'test'}});assert.equal(message.type,'result',message.message);assert.deepStrictEqual(JSON.parse(JSON.stringify(message.wild)),JSON.parse(JSON.stringify(c.expectedWild)));assert.deepStrictEqual(JSON.parse(JSON.stringify(message.lv)),JSON.parse(JSON.stringify(c.expectedLv)));const originalKey=vm.runInContext('lvKey',w);for(const [i,mutate] of [x=>{x.stats=x.stats||{};x.stats.battles=(x.stats.battles||0)+1},x=>{x.adv=x.adv||{};x.adv.hp=123;const m=(x.mons||[]).find(m=>m.uid===(x.team||[])[0]);if(m)m.hp=123},x=>{if(x.fmt===2&&x.mz&&x.mz.m&&x.mz.m[0])x.mz.m[0][3]=(x.mz.m[0][3]||0)+1;else if(x.mons&&x.mons[0])x.mons[0].xp=(x.mons[0].xp||0)+1}].entries()){
 const changed=JSON.parse(JSON.stringify(save));mutate(changed);c.testSave=changed;vm.runInContext('this.expectedLv=teamLv(this.testSave)',c);
 await w.onmessage({data:{type:'save',id:i+2,raw:JSON.stringify(changed),active:true,device:'test',why:'test'}});
 assert.deepStrictEqual(JSON.parse(JSON.stringify(message.lv)),JSON.parse(JSON.stringify(c.expectedLv)));if(i<2)assert.strictEqual(vm.runInContext('lvKey',w),originalKey);if(message.observation)assert.strictEqual(message.observation.b,changed.stats&&changed.stats.battles);
 }console.log('PASS: real-save wild prediction and team-level advice match the baseline, including battle, HP and XP changes');})().catch(e=>{console.error(e);process.exitCode=1});
