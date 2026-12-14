// Run from the repository root. Synthetic snapshots, same workload in both builds.
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const D=Object.fromEntries(['mega','species','wild','evo','route','wx'].map(k=>[k,require('../src/data/'+k+'.json')]));
const start=Date.parse(D.wx.t0.replace(' ','T')+':00+08:00')+86400000;
const all=Object.fromEntries(D.mega.stones.map(s=>[s.k,1]));
const sample={mons:Array.from({length:1000},(_,u)=>({i:u%721+1,u,s:u%4===0})),dexShiny:[2,3,7],team:[917,918,919,920,921,922],eggs:[{id:25,hatchAt:start+600000}],buffs:{rare:{key:'nanab-berry',until:start+600000}},under:{sent:3}};
const saves=[{g:{},s:{}},{g:all,s:{}},{g:all,s:all}].map(mega=>({...sample,mega}));
const routes=D.wild.ch.flatMap(c=>c.routes).filter(r=>r.dims?.safari||r.dims?.spots?.length);
function build(old){
 const get=f=>old?cp.execFileSync('git',['show','be3542f:src/'+f+'.js'],{encoding:'utf8',maxBuffer:5000000}):fs.readFileSync('src/'+f+'.js','utf8');
 const g={};new Function('self','window',get('core')+'\n'+get('reminders'))(g,g);
 const {PCP,PCR}=g,app=get('app'),slice=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
 const ui=new Function('D','PCP',`let SNAP;
 const travelButton=()=>'',esc=String,fmtB=String,megaNextOf=()=>null;
 ${slice('let indexedMons','function monBy(')}${slice('function monBy(', '\n}')} }
 ${slice('function wxIdx(','const todZh=')}
 ${slice('const trims=','function patternInfo(')}
 ${slice('let familyMemo','function familyStatus(')}
 return {combo(s,i){SNAP=s;wxIdx=()=>i;return comboCard()},family(s){SNAP=s;return familyIndex()}}`)(D,PCP);
 const prefs={on:{mega:true}};
 return {
  hud:i=>PCR.hud(saves[i%3],D,start+1000*i,prefs),
  alerts:i=>PCR.events(saves[i%3],{on:{mega:false}},D,start+1000*i),
  rotations:i=>routes.map(r=>PCP.wildVariantKey(r,start+60000*i,D.wild)),
  family:i=>ui.family(saves[i%3]),
  combo:i=>ui.combo(saves[i%2],i%48),date:i=>PCP.ugDate(start+1000*i)
 };
}
const a=build(true),b=build(false);
const counts={hud:3000,alerts:500,rotations:300,family:150,combo:24,date:3000};
for(const name in counts)for(let i=0;i<(name==='combo'?48:12);i++){
 const x=a[name](i),y=b[name](i);
 if(name==='family')assert.deepEqual(x.families,y.families);
 else assert.deepEqual(x,y);
}
let old=0,now=0;
for(const [name,n] of Object.entries(counts)){
 function test(build){const t=performance.now();for(let i=0;i<n;i++)build[name](i);return performance.now()-t}
 const x=[],y=[];
 for(let k=0;k<5;k++){if(k%2){y.push(test(b));x.push(test(a))}else{x.push(test(a));y.push(test(b))}}
 const median=v=>v.sort((a,b)=>a-b)[2],p=median(x),q=median(y);
 console.log(name,n,p.toFixed(2),q.toFixed(2),Math.round(q/p*100)+'%');old+=p;now+=q;
}
console.log('sum of medians (ms)',old.toFixed(1),now.toFixed(1),Math.round(now/old*100)+'%');
