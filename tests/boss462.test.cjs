'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=file=>require('node:child_process').execFileSync('git',['show','e4da195:chrome/'+file],{cwd:path.dirname(__dirname),encoding:'utf8',maxBuffer:8e6});
const app=read('app.js'),compute=read('compute.js');
const patched=fs.readFileSync('chrome/app.js','utf8'),now=fs.readFileSync('chrome/compute.js','utf8');
new Function(patched);
function slice(s,a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i);
  assert(i>=0&&j>i,a);
  return s.slice(i,j);
}
const C={isDrive93:()=>false,BOSSRULE:{plain:1,legend:2,elite:3,mega:4},bossZone:id=>id,ugBiomes:()=>['x','y'],zoneTeam164:s=>s.team};
const D={species:{sp:{102:{b:101}}},live:{raids:[{mega:200},{mega:300}]},guides:{
  legends:Object.fromEntries(Array.from({length:60},(_,i)=>[101+i,{}])),
  dailyRaids:{latest:1,days:{1:{a:200,b:201}}},megaRaids:[{foe:200},{foe:71501}],
  bloc:{bosses:[{id:500}]},world:{boss:400},_theo:[1,2]}};
function runner(src){
  const J={stat:{eliteSkip:0},setData:d=>assert.equal(d,D)};
  new Function('J','C','D',slice(src===app?compute:now,'J.bossJobs=','// ----'))(J,()=>C,D);
  let built=0,all=0;
  if(src!==app){
    const cleared=J.cleared;
    J.cleared=(s,j)=>{assert.equal(j.bid,s.open);return cleared(s,j)};
  }
  const orig=J.bossJobs,origAll=J.allJobs;
  J.bossJobs=(...args)=>{const jobs=orig(...args);built+=jobs.length;return jobs};
  J.allJobs=(...args)=>{all++;return origAll(...args)};
  const run=new Function('C','D','PCJ','SNAP','BOPEN','TAB','ordinary440','list','F',`
    const PKINDS={raids:[],bosses:[]},fullRun=false,document={},syncScope89=()=>{},bossList=()=>list,bfilt=()=>F;
    const RAIDCATS=['raid'],MEGA_RAID_L=PCJ.MEGA_RAID_IDS,console={warn:e=>{throw e}};
    let result=[];
    const PCP_CACHE={schedule:(s,g,m,v,o)=>result=o.jobs},window={PCP_CACHE,PCJ};
    ${slice(src,'function bossTier(','// 读取存档')}
    ${slice(src,'function bossScope(','// The official schedule')}
    ${slice(src,'function scheduleVisible(force)','function calcDuration(')}
    scheduleVisible(true);return result;`);
  return {run:(...args)=>run(C,D,J,...args),counts:()=>({built,all})};
}
const before=runner(app),after=runner(patched);
const inputs=Array.from({length:1000},(_,i)=>{
  const n=Math.floor(i/10),bid=[101,102,200,300,400,71501,500,103,104,105][i%10];
  const isLeg=bid<200,elite=isLeg&&n%2===1;
  const snap={open:bid,dexCaught:elite?[bid===102?101:bid]:[],elite:n%13===0?{[bid]:{r:{t:5},cx:{caught:true}}}:{},
    cur:{foe:n%4?bid:999,elite:+elite,chroma:n%2},team:n%7?[{u:'a'},{u:'b'}]:[],under:{slots:[{mons:['u']}]}};
  const b={bid,isLeg,tier:{elite:+elite},rule:isLeg?elite?3:2:1,cat:bid===500?'宝可方块首领':'raid',gen:'I',
    model:n%17!==0,cleared:n%19===0,roaming222:n%11===0,size:bid===500?10:6,
    plan:n%23?{anyBusy:n%3,altQuick:n%5,win:[.995,.996,.2][n%3],ups:n%4===2?[]:null}:null};
  return [snap,n%29?String(bid):'',n%3?'raids':'bosses',n%4===1,[{...b,bid:999},b],{cat:'all',gen:n%31?'all':'I2'}];
});
const seen=new Set();
for(const input of inputs){
  const expected=before.run(...input),actual=after.run(...input);
  assert.deepEqual(actual,expected);
  for(const j of actual){assert.equal(j.bid,input[4][1].bid);seen.add(j.k+(j.elite||''))}
}
for(const k of ['boss','boss1','bossCur','bossAlt','bossUps','bossAlt1','bossUps1'])assert(seen.has(k),k);
assert(before.counts().built>0);assert.equal(after.counts().all,0);
console.log({matched:inputs.length,seen,baseline:before.counts(),patched:after.counts()});


const fixed=inputs.find(args=>{
  const kinds=before.run(...args).map(j=>j.k);
  return args[0].dexCaught.length&&['bossCur','boss','bossAlt','bossUps'].every(k=>kinds.includes(k));
});
assert(fixed);
const oldRun=runner(app),newRun=runner(patched);
for(let i=0;i<1000;i++)assert.deepEqual(newRun.run(...fixed),oldRun.run(...fixed));
assert.equal(newRun.counts().built,1000);
assert.equal(oldRun.counts().all,1000);
console.log({fixed:1000,baseline:oldRun.counts(),patched:newRun.counts()});
