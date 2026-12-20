'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;
for(const name of ['core','calc','farm150'])require('./'+name+'.js');
const s=fs.readFileSync(__dirname+'/farm150.js','utf8');
const table=id=>JSON.parse(s.split(id+"??=JSON.parse('")[1].split("');")[0]);
const old=table('switchCache215'),extra=table('lateCache216');
assert.equal(old.length,56);assert.equal(extra.length,56);
const F=PCFarm150;
let triggers=0,diff=0,stable=0;
for(const [i,[label,ch,h,d,,rows]] of old.entries()){
 const off=rows.filter(r=>r[1]===0);
 assert.equal(rows.length,26);assert.equal(off.length,13);
 assert.equal(extra[i].length,13);
 const late=off.map(([name,,...before],j)=>{
   const row=extra[i][j];assert.equal(row.length,5);
   assert(row.every(x=>Number.isSafeInteger(x)&&x>=0));
   assert(row[2]<=32&&row[4]<=32);
   triggers+=row[4];
   if(!row[4])assert.deepEqual(before,row.slice(0,4));
   if(before.some((x,k)=>row[k]!==x))diff++;
   if(row[2]===32&&!row[3])stable++;
   return [name,2,...row];
 });
 for(const coin of [0,1]){
   const report=F.switchReport216(i,coin);
   assert.deepEqual([report.label,report.ch,report.h,report.d],[label,ch,h,d]);
   const all=[...rows,...late].filter(r=>r[4]===32&&r[5]===0);
   const ordered=all.sort((a,b)=>b[2+coin]-a[2+coin]||a[1]-b[1]||a[0].localeCompare(b[0]));
   const first=xs=>xs.filter((r,j)=>j===xs.findIndex(other=>other[0]===r[0]));
   assert.deepEqual(report.all,first(ordered));
   assert.deepEqual(report.best,first(ordered.filter(r=>r[1]!==2)));
   for(const mode of [0,1,2])assert.deepEqual(report.groups[mode],ordered.filter(r=>r[1]===mode));
   assert.equal(report,F.switchReport216(i,coin));
 }
}
assert(triggers>0&&stable>0&&diff>0);
assert.equal(F.switchReport216(56,0),null);assert.equal(F.switchReport216(0,2),null);
const party={seed:{id:1,since:1},team:[1,2,3,4,5,6],under:{slots:[]},mons:[64602,1,2,3,4,5,72571].map((i,j)=>({i,u:j+1,w:'box',l:100,r:5,s:true}))};
const available=()=>[...F.availableLeads216(party)].sort();
assert.deepEqual(available(),['焰白酋雷姆','超级火焰鸡'].sort());
party.under.slots=[{mons:[7]}];assert.deepEqual(available(),['焰白酋雷姆']);
party.candy={run:{mons:[1]}};assert.deepEqual(available(),[]);
party.under.slots=[];assert.deepEqual(available(),['超级火焰鸡']);
party.mons[6].protected=true;assert.deepEqual(available(),[]);
party.mons[6].protected=false;party.mons[6].s=false;assert.deepEqual(available(),[]);
party.mons[6].s=true;party.mons[6].r=4;assert.deepEqual(available(),[]);
party.mons[6].r=5;party.under.slots=[{mons:[2]}];assert.deepEqual(available(),[]);
console.log('PASS switch replay table, 112 reports, eligibility, player protection and occupancy',{triggers,diff,stable});
