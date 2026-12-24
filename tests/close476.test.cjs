'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8').replace(/\r\n/g,'\n');
function load(src){
  new vm.Script(src);
  return vm.runInNewContext('('+src.slice(src.indexOf('function close441('),src.indexOf('function todo('))+')',
    {MIN:60000,CLOSING441:10800000,HM:String});
}
const current=load(read('../chrome/reminders.js'));
const a={bay:0,end:61000},b={bay:1,end:121000},quota=[1,9];
function run(fn,slots,allowed,wait=0,extra=1){
  const calls=[];
  const row=fn({under:{slots,extra}},{pilotUntil441:wait,canSend441(i){calls.push(i);return i===allowed}},
    1000,600000,'2026-12-25',quota,String);
  return {calls,row};
}
let count=0;
function check(slots,allowed,expected,note,wait,extra){
  const {calls,row}=run(current,slots,allowed,wait,extra);
  assert.deepEqual(calls,expected);
  if(note===null)assert.equal(row,null);
  else{
    assert.equal(row.progress,quota);
    assert.equal(row.txt,'今日收尾 · 地下余 8 趟');
    assert.equal(row.sub,'北京时间 600000 重置'+(wait?' · 挂机还剩 '+wait+'，结束后再安排':'')+(note?' · '+note:''));
  }
  count++;
}
check([a,b],1,[0,1],'地下等到 121000 领队');
check([b,a],0,[0],'地下等到 61000 领队');
check([b],1,[null,1],'地下等到 121000 领队');
check([b],null,[null],'');
check([b],1,[null,1],'地下等到 121000 领队',0,3);
check([{...b,end:a.end},a],1,[0,1],'地下等到 61000 领队');
check([a,b],-1,[0,1],null);
check([a,b],1,[],null,540001);
check([a,b],1,[0,1],'地下先领队',540000);
check([a,{...b,end:540001}],1,[0],null);
check([a,{...b,end:540000}],1,[0,1],'地下等到 540000 领队');
check([a,a],0,[],null);
check([{bay:2,end:12000}],null,[],null);
check([{...b,rc:0},a],1,[1],'地下先领队');
check([{bay:0},b],1,[1],'地下等到 121000 领队');
check([a,b,{bay:2,end:3000},{bay:3,end:65000}],1,[2,0,3,1],'地下等到 121000 领队',0,3);
console.log('PASS close476 returning teams and reset boundaries:',count);
