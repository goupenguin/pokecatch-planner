'use strict';
const assert=require('node:assert/strict');
global.self=global;
for(const n of ['core','calc','pichu','farm150'])require('./'+n+'.js');
const F=PCFarm150,now=Date.UTC(2026,11,16,5),day=PCP.ugDate(now),p=F.config162({spent:1000,rare:4,big:10},'smart');
const mons=[25,1,2,3,4,5,...new Set(F.candidates163(day,12).map(x=>x.id))].map((i,j)=>({i,u:j+1,w:'box',s:true,l:j>=6?100:50,r:5}));
const s={mons,team:[1,2,3,4,5,6],story:{unlocked:101},seed:{since:2,id:1}};
let scans=0;
const old=PCC.storyRoster;PCC.storyRoster=(...args)=>{scans++;return old(...args)};
const first=F.smart163(p,s,now);
for(let i=0;i<120;i++){
 const copy={...s,money:i,mons:mons.map(m=>({...m,x:i}))};
 const d=F.smart163(p,copy,now+i*1000);
 assert.equal(d.rows,first.rows);assert.equal(d.teams.get(first.a.id)[0].x,i);
}
assert.equal(scans,1);
const lead=first.teams.get(first.a.id)[0];
s.under={slots:[{mons:[lead.u]}]};assert(!F.smart163(p,s,now).teams.has(lead.i));
s.under=null;lead.protected=true;assert(!F.smart163(p,s,now).teams.has(lead.i));
lead.protected=false;assert(F.smart163(p,s,now).teams.has(lead.i));
assert.notEqual(F.smart163(p,{...s,seed:{id:2,since:2}},now).rows,first.rows);
const key=require('./data/wild.json').key;
const roll=PCP.mkRoll(key,2,1);
for(let k=0;k<1000;k++){
 const raw=PCP.slim({trainer:s.seed,pension:{laid:k+1,eggs:[{k,id:172,sp:2,bx:1},{k,id:172,so:0},{k,id:172,shiny:true}]}},{});
 const html=PCP.pichu.eggTable166(raw,key);
 assert.equal(html.includes('本地预计 ✨'),roll('egg',k,0)<1/8);
 assert(html.includes('已记录 普通色')&&html.includes('已记录 ✨'));
}
console.log('PASS 121 snapshots, one roster scan, changed eligibility, 1000 local and stored results');
