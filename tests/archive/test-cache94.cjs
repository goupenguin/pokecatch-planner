const fs=require('fs'),assert=require('node:assert/strict');
const app=fs.readFileSync(__dirname+'/app.js','utf8'),game=fs.readFileSync(__dirname+'/game.js','utf8');
const between=(source,a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const test=new Function('assert',`
let listener,workerCount=0,towerTrial,week='w',TAB='tower',gate7=.8,route7,duel7,choice7,job7,err7;
const seen=new Map(),PCP={inputHash:s=>s,ugOwner:s=>s.seed.id};
const SNAP={seed:{id:12},mons:[{u:'a',i:1,l:33,r:4,w:'box'}],story:{unlocked:1},tower:{runFloor:195},team:['a']};
const D={meta:{},story:{chapters:[{reg:'r',i:1,gyms:[{leader:'a'}]}]}};
const localStorage={getItem:k=>seen.get(k),setItem:(k,v)=>seen.set(k,v)};
const window={addEventListener(){}},document={addEventListener:(k,f)=>{if(k==='click')listener=f}};
const C={storyRoster:()=>({scope:'a'})},PCC={bossStage:()=>1},PCT={weekKey:()=>week,signature:()=>1};
const CFST={plan:{'last|tower|w':{key:'t'},t:{res:{signature:1,roster:['a'],samples:32,model:3}}}};
const render=()=>{},storySelectedItem=()=>({key:'r',target:{ch:1,reg:'r',leader:'a'}}),storyTargetList=()=>[];
PCP.storyState=()=>({});
class Worker{
 constructor(){workerCount++}
 terminate(){}
 postMessage(m){
   if(m.kind==='tower')this.onmessage({data:{res:{floor:120}}});
   else this.onmessage({data:{t:'sevenDone',result:{rows:[{pass:true}]}}});
 }
}
${between(app,'const memo94=','function swapTrial(')}
${between(app,"document.addEventListener('click',event=>{\n  if(event.target.closest?.('[data-tower-stop]'))","function towerCard()")}
${between(app,'let ownerMemo210;','const pct7=')}
${between(game,'const sim94=', 'const pcpDead=')}
const e={target:{closest:q=>q==='[data-tower-train]'?{dataset:{trialKey:'w|1',towerTrain:'1'}}:null}};
listener(e);listener(e);assert.equal(workerCount,1);
compute7('route');compute7('route');assert.equal(workerCount,2);
SNAP.mons[0].l++;compute7('route');assert.equal(workerCount,3);
const k=()=>sim94.key('zone',SNAP,100,['a'],1);
sim94.put(k(),0);assert.equal(sim94.get(k()),0);
SNAP.mons[0].b=['sleep-powder'];assert.equal(sim94.get(k()),undefined);
compute7('route');assert.equal(workerCount,4);
assert.equal(owner7(),12);SNAP.seed.id=18;assert.equal(owner7(),18);
console.log('PASS tower, story, HUD cache and invalidation')
`);test(assert)
