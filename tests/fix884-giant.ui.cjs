'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),open=require('./wild690.ui.cjs');
const shots=process.env.PCP_SHOTS884;
async function test(b,width,height){
  const {page:p,fixture,errors,loc,tap}=await open(b,width,height);
  try{
    await fixture('new');
    await p.evaluate(()=>{
      window.jobs884=[];
      const Old=window.Worker;
      window.Worker=class {
        constructor(url,...args){
          if(!String(url).includes('giant-worker.js'))return new Old(url,...args);
          jobs884.push(this);
        }
        postMessage(input){this.input=structuredClone(input)}
        terminate(){this.dead=true}
      };
      const mons=[64602,643,644].map((i,n)=>({...current690.mons[1],u:'g'+n,i,s:true,l:99,r:5,x:n,w:'box',fav:true}));
      const snap=window.giant884={...current690,mons,team:['g1'],client640:true,items:{'poke-ball':12},autoSwitch:true};
      PCP_APP.setSnap(snap,'manual');
      // Exercise the planner's standard delegated navigation using a fixture shortcut.
      const nav=document.createElement('button');nav.dataset.t='giant';nav.id='open884';nav.textContent='巨人洞窟';
      document.body.appendChild(nav);
      window.rows884=[1,0,2].map((index,n)=>({index,name:['莱希拉姆','酋雷姆','捷克罗姆'][n],training:91,power:92,
        ...(!n?{clean:29,down:3,wins:29,seconds:125.24}:{})}));
      window.packet884=(changes={})=>{
        const w=jobs884.at(-1);
        w.onmessage({data:structuredClone({signature:w.input.signature,minimum:70,total:3,rows:rows884,adjusted:[],completed:1,trials:32,...changes})});
      };
    });
    await loc('#open884').evaluate(n=>n.click());await p.evaluate(()=>document.getElementById('open884').remove());
    await tap('[data-giant-mode=box]');
    await p.waitForFunction(()=>jobs884[0]?.input);
    await p.evaluate(()=>packet884({partial:true}));
    await loc('[data-giant-resume]').waitFor();
    const main=loc('#main');
    assert((await main.innerText()).includes('125.24'));
    await tap('[data-giant-resume]');
    await p.waitForFunction(()=>jobs884[1]?.input);
    assert.equal(await p.evaluate(()=>jobs884[1].input.completedRows.length),1);
    assert.equal(await loc('[data-giant-progress]').innerText(),'1');
    await p.evaluate(()=>packet884({pending:true}));
    assert.equal(await loc('[data-giant-progress]').innerText(),'1');
    assert.match(await main.innerText(),/125\.24/);
    assert.equal(await loc('[data-giant-resume]').count(),0);
    assert(await p.evaluate(()=>[...document.querySelectorAll('#main .giant-row')].every(r=>r.getBoundingClientRect().right<=innerWidth+1)));
    if(shots){
      fs.mkdirSync(shots,{recursive:true});await p.evaluate(()=>scrollTo(0,0));
      await p.screenshot({path:path.join(shots,'giant-'+b.browserType().name()+'-'+width+'.png')});
    }
    await p.evaluate(()=>packet884({rows:rows884.map(r=>({...r,clean:30,wins:30,seconds:123.8,down:2})),completed:3}));
    await p.waitForFunction(()=>document.getElementById('main').textContent.includes('123.80'));
    await p.evaluate(()=>{
      giant884.wildN+=3;
      PCP_APP.setSnap({...giant884},'manual');PCP_APP.render();
    });
    await loc('[data-giant-refresh]').waitFor();assert.equal(await p.evaluate(()=>jobs884.length),2);
    await tap('[data-giant-refresh]');await p.waitForFunction(()=>jobs884[2]?.input);
    assert.equal(await p.evaluate(()=>jobs884[2].input.wildN===giant884.wildN),true);
    await tap('[data-giant-mode=carry]');
    assert.deepEqual(await p.evaluate(()=>[jobs884.every(w=>w.dead),saveWrites]),[true,0]);
    assert.deepEqual(errors,[]);
    console.log('PASS',b.browserType().name(),width,'retained first frame + seconds, refresh and cancel');
  }finally{await p.close()}
}
(async()=>{for(const kind of ['chromium','firefox']){
  const b=await pw[kind].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await test(b,w,h)}
  finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
