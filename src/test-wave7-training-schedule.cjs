const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/app.js','utf8');
const start=src.indexOf('function scheduleVisible(force){'),end=src.indexOf('\nfunction progFor(',start);
assert(start>=0&&end>start);
let last;
const rules={legend:{name:'normal'},elite:{name:'elite'}};
const PCJ={setData(){},allJobs:()=>[],bossJobs:()=>[{k:'boss',bid:145,size:6,rule:rules.legend},{k:'boss',bid:145,size:6,rule:rules.elite,elite:1}]};
const cache={schedule:(...a)=>last=a[4].jobs};
const ctx={syncScope89(){},fullRun:null,UGMODE:'obtainable',PCJ,PCP_CACHE:cache,document:{hidden:false},SNAP:{},D:{guides:{_theo:[1,145],legends:{145:1}},meta:{}},TAB:'lv',trainingView:'scores',GOAL:'boss:145',PKINDS:{lv:['lv']},C:{ugBiomes:()=>['a','b']},bossTier:()=>({elite:false}),window:{PCP_CACHE:cache,PCJ,PCP_VERSION:'test'}};vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);
for(const view of ['scores','types','gems','boss']){
  ctx.trainingView=view;ctx.scheduleVisible();assert.equal(last,undefined);
}
ctx.trainingView='plan';ctx.scheduleVisible();
assert(last.some(j=>j.k==='boss'&&!j.elite));
assert(last.some(j=>j.k==='theo'&&j.bid===145&&!j.elite));
assert(last.some(j=>j.k==='lv'&&j.goal==='boss:145'));
ctx.bossTier=()=>({elite:true});
ctx.scheduleVisible();
assert(last.some(j=>j.k==='theo'&&j.bid===145&&j.elite));
ctx.GOAL='ug:all';
ctx.scheduleVisible();assert.equal(last.filter(j=>j.k==='ug').length,2);
assert(last.some(j=>j.k==='ugult'&&j.mode==='obtainable'));console.log('PASS: training requests its selected reference, including cleared and tiered bosses');
