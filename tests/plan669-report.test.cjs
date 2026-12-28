'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const diag=require('../chrome/diag569.js');
const game=fs.readFileSync(path.join(__dirname,'../chrome/game.js'),'utf8');
const picker=game.slice(game.indexOf('  function pickerProblem669'),game.indexOf('  fillOpenPicker=async('));
const classify=vm.runInNewContext(picker+';pickerProblem669',{swallow588:diag.swallow});
diag.clear();
for(const message of ['好友今日可借次数不足','训练家已切换','已停止自动选队','手动接管'])classify(new Error(message));
assert.deepEqual(diag.recent(),[]);
for(const [reason,expected] of [['格子已核对，存档尚未确认','team.receipt'],['尚未确认队伍保存，请检查 6 个位置和顺序','team.receipt'],
 ['找不到可上场的队员，请检查筛选、占用和组队限制','team.find'],['无法选入 PRIVATE_09，请检查占用或地区限制','team.find'],
 ['最终成员或出战顺序与推荐不一致，请在活动编队窗口核对','team.order'],['队伍页面未加载','team.window']]){
  diag.clear();classify(new Error(reason));assert.equal(diag.recent()[0].tag,expected);
}
classify(new TypeError('PRIVATE'));assert.equal(diag.recent().at(-1).tag,'team.unexpected');
assert.doesNotThrow(()=>classify({get message(){throw Error('PRIVATE')}}));
assert.doesNotThrow(()=>vm.runInNewContext(picker+';pickerProblem669(new TypeError("PRIVATE"))',{swallow588(){throw Error()}}));
const raw='PRIVATE_09',secret='somebody@example.org';
diag.swallow(raw,new Error(secret));diag.swallow('ui.myfile.js:192',new Error(secret));
diag.record(raw,raw,10,{label:secret});diag.record('guard','release:'+raw,10);
const info=diag.publicBundle({version:raw});
assert.equal(info.version,'unknown');
assert(!JSON.stringify(info).match(/PRIVATE|somebody|myfile|example\.org/));
assert.equal(info.events[1].c,'other');
const fake=diag.publicErrors([{tag:'ui.app.js:93',name:secret,message:raw,count:'1634235',t:-7,stack:raw},{tag:raw,name:'SyntaxError'}]);
assert.deepEqual(fake,[{tag:'ui.app.js:93',name:'Error'},{tag:'other',name:'SyntaxError'}]);
for(const name of [...fs.readFileSync(path.join(__dirname,'../chrome/planner.html'),'utf8').matchAll(/<script src="([^"]+)"/g)]){
  assert.equal(diag.publicTag('ui.'+name[1]+':9'),'ui.'+name[1]+':9','unmapped script '+name[1]);
}
for(let i=0;i<10000;i++)diag.swallow('ui.app.js:93',new TypeError(secret));
assert.equal(diag.recent().at(-1).count,9999);
assert.equal(diag.publicBundle().swallowed.filter(r=>r.tag==='ui.app.js:93').length,1);
diag.clear();assert.equal(diag.recent().length,0);
console.log('PASS PLAN669 classified picker failures, normal stops untouched, shared labels only, unknowns, capped repetition, clear, no payloads');
