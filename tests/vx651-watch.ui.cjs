'use strict';
// Offline only. Compare the exact DOM predicates before and after navigation,
// replacement, show/hide and changes to the casino stop button.
const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const base=cp.execFileSync('git',['show','dea524c8:chrome/game.js'],{encoding:'utf8',windowsHide:true,maxBuffer:8<<20});
const current=fs.readFileSync('chrome/game.js','utf8');
const reference=[...base.matchAll(/document\.querySelector\('(#evt-pick\.open,[^']*data-stop425[^']*)'\)/g)].map(m=>m[1]);
assert.equal(reference.length,2);
const start=current.indexOf('function watchControls651('),end=current.indexOf('function urgentRealtime583(',start);
assert(start>0&&end>start);
async function run(name){
 const browser=await pw[name].launch({headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:390,height:844}});
  const result=await page.evaluate(({source,reference})=>{
   const old=modal=>!!document.querySelector(reference[modal?0:1]);
   const active=new Function(source+';return watchControls651')();
   const root=document.body;
   const fixture=(id,cls,html='')=>{
    const node=document.createElement('section');
    node.id=id;node.className=cls;node.innerHTML=html;
    const prev=document.getElementById(id);
    if(prev)prev.replaceWith(node);else root.append(node);
    return node;
   };
   let count=0;
   const check=()=>{
    for(const modal of [false,true]){
     if(old(modal)!==active(modal))throw Error('watch mismatch '+count);
     count++;
    }
   };
   check();
   fixture('unrelated','active','<button data-stop425></button>');
   for(const pick of [false,true])for(const dialog of [true,false]){
    fixture('evt-pick',pick?'open':'');
    fixture('modal-root',dialog?'open':'');
    for(const on of [true,false]){
     const screen=fixture('screen-casino',on?'screen active':'screen');
     check();
     const b=document.createElement('button');b.dataset.stop425='1';screen.append(b);
     check();b.style.display='none';check();b.style.display='flex';check();
     b.remove();check();screen.remove();check();
    }
   }
   document.getElementById('evt-pick').remove();check();
   document.getElementById('modal-root').remove();check();
   const rows=[];
   for(const n of [0,1544]){
    fixture('screen-box','screen','<button><span></span></button>'.repeat(n)).hidden=true;
    fixture('evt-pick','');fixture('modal-root','');fixture('screen-casino','screen');
    const work=(fn,reps)=>{
     const t=performance.now();let hits=0;
     for(let j=0;j<reps;j++)hits+=+fn(true)+ +fn(false);
     if(hits)throw Error('inactive root matched');
     return performance.now()-t;
    };
    const samples=[[],[]];
    for(let i=0;i<7;i++)for(const k of i%2?[1,0]:[0,1]){
     const elapsed=work(k?active:old,i<2?60:1000);
     if(i>=2)samples[k].push(elapsed);
    }
    rows.push([n,...samples.map(a=>+a.sort((x,y)=>x-y)[2].toFixed(2))]);
   }
   return {count,rows};
  },{source:current.slice(start,end),reference});
  assert.equal(result.count,102);
  console.log('PASS',name,result.count,'DOM decisions; median ms per 1000 pairs [hidden buttons, before, now]',JSON.stringify(result.rows));
 }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
