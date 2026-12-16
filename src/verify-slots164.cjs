// Optional offline cross-check against the specified public game build.
'use strict';
const fs=require('fs'),assert=require('assert/strict');global.self=global;require('./core.js');
const t=fs.readFileSync(process.argv[2],'utf8');
assert.equal(require('node:crypto').createHash('sha256').update(t).digest('hex'),'c76e4027d8cb338bccb1cdd32c827f92c14a15c3e44d2c3799656d0db03f99ac');
const start=t.indexOf('on=[24348,41597,15337,49222];function sn(');
const rand=new Function('g','const '+t.slice(start,t.indexOf(';function On()',start))+';return Hn');
const i=t.indexOf('const Ie={seven:{pay:220'),body=t.slice(i,t.indexOf(',T=()=>',i)),g=t.indexOf('function gn(S)',i);
const simulate=new Function('const ua=3,w=(i,l)=>(i%l+l)%l;'+body+';'+t.slice(g,t.indexOf('function bn(S)',g))+';return gn;')();
let n=0;
for(const seed of [{since:111,id:27},{since:923110,id:783},{since:3333,id:541}]){
 const fixed=rand({trainer:seed});
 for(const m of [1,5,10,50,100,250])for(let j=0;j<200;j++){
 const stops=[0,1,2].map(k=>Math.min(19,Math.floor(20*fixed('slot',m+'x3:'+j,k))));
 const reward=simulate(stops).total*m;
 assert.equal(reward,PCP.slotWin164({seed},m,j));n++;
 }}
console.log('Official evaluator checks',n);
