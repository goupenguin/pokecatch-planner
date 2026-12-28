'use strict';
// Run from dist or tests. Compare live implementation with the pinned source.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function source(name,patched){
  const file='chrome/'+name+'.js';
  return patched?fs.readFileSync(file,'utf8'):require('node:child_process').execFileSync('git',['show','6dffb9f:'+file],{encoding:'utf8',cwd:__dirname});
}
class Element{
  dataset={};style={};children=[];isConnected=true;
  append(x){this.children.push(x);x.parentNode=this}
  prepend(x){this.children.unshift(x);x.parentNode=this}
  before(x){
    const p=this.parentNode;if(!p)return;
    p.children=p.children.filter(y=>y!==x);
    p.children.splice(p.children.indexOf(this),0,x);x.parentNode=p;x.nextElementSibling=this;
  }
  insertBefore(x){this.children=this.children.filter(y=>y!==x);this.prepend(x)}
  replaceChildren(){this.children=[]}
  querySelector(q){return q==='[data-status403]'?this.status:null}
  remove(){this.isConnected=false}
  setAttribute(){} removeAttribute(){} removeEventListener(){} addEventListener(){}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function exercise(patched){
  let now=0,seq=0,visibility,api,box,prefix=0;
  const jobs=[],timers=new Map(),host=new Element(),anchor=new Element();
  const document={createElement:()=>new Element(),addEventListener:(e,f)=>visibility=f};
  const env=vm.createContext({document,AbortController,window:{dispatchEvent(){}},Event,
    setTimeout(fn,ms){timers.set(++seq,{fn,at:now+ms});return seq},clearTimeout:id=>timers.delete(id),
    PCP:{ugDate:()=>1,ugOwner:()=>null,eventDaily:()=>({left:1,used:0}),raidGuard106:()=>({held:[]}),eventSignature:s=>String(s.mons[0].u)},
    PCT:{weekKey:()=>1,signature:()=>1,record635:()=>({floor:0,label:'start'}),nextTarget:()=>10},
    PCGraduate:{compare405(r,s,n){
      const row={team:s.mons};
      return {targets:[row],before:new Set([row]),refine448:()=>[],joint453:()=>({extra:[]}),finish:()=>({n,rows:[row]})}
    },candyPay:()=>({})},
    PCF:{replay404:()=>({count:prefix,prefix,record:d=>prefix=d.count}),
      experiment414:(s,t,d,a,n,start)=>({n,start}),settle314:()=>({avg:2,floors:[],payout:{}})},
    render(node,r,j,actions){box=node;api=actions;box.status=new Element()}
  });
  if(patched){
    // The 6.5.10 training view also checks for a deeper settled picker result.
    // Use its real reader with no saved proof, keeping this test's fake worker.
    const workerFixture=env.PCF;
    env.self=env;
    env.PCP.checkedTeam403=()=>null;
    vm.runInContext(source('cf',true),env);
    assert.equal(typeof env.PCF.daily654,'function');
    Object.assign(env.PCF,workerFixture);
  }
  for(const file of ['grad-view403','view140']){
    const code=source(file,patched);
    new vm.Script(code);
    vm.runInContext(code.replace('function screen(box,res,job,api){','function screen(box,res,job,api){return render(box,res,job,api);'),env);
  }
  async function tick(ms){
    now+=ms;
    for(const [id,t] of timers)if(t.at<=now){timers.delete(id);t.fn();await flush()}
  }
  const view=env.PCInvestView.controller(file=>({terminate(){this.dead=true},postMessage(data){jobs.push({file,data,w:this})}}),'base');
  async function mount(kind='candy',u=1,native=false){
    view.mount(host,kind,{mons:[{u}],story:{unlocked:50},program8:{day:1,candy:'fire',bloc:{boss:2,taste:'all'}}},null,null,null,native?anchor:null);
    await flush();
  }
  await mount();await tick(40);await mount('bloc');await tick(40);view.stop();
  await mount('candy',1,true);
  const fold=host.children.find(x=>x.ontoggle),toggle=open=>{fold.open=open;fold.ontoggle({currentTarget:fold})};
  toggle(true);await flush();await tick(40);toggle(false);view.stop();
  await mount('tower');await tick(40);document.hidden=true;visibility();document.hidden=false;
  await mount();await tick(40);await mount('candy',2);await mount('candy',2);await tick(200);
  const searches=jobs.length;
  assert.equal(jobs.at(-1).data.snap.mons[0].u,2);
  assert.equal(searches,patched?1:6);
  jobs.at(-1).w.onmessage({data:{t:'done',res:{kind:'candy',now:{},rows:[]}}});await flush();
  assert.equal(jobs.at(-1).data.experiment.n,12);
  jobs.at(-1).w.onmessage({data:{partial:true,count:4}});
  view.stop();await flush();assert(jobs.at(-1).w.dead);
  const before=jobs.length;
  await mount('candy',2);await tick(40);view.stop();await flush();
  const wasted=jobs.length-before;
  assert.equal(wasted,patched?0:1);
  await mount('candy',2);await tick(200);
  assert.deepEqual({...jobs.at(-1).data.experiment},{n:12,start:4});
  jobs.at(-1).w.onmessage({data:{count:12}});await flush();
  assert.equal(api.accurate.n,12);
  api.inspect(box.status,32);await flush();
  assert.deepEqual({...jobs.at(-1).data.experiment},{n:32,start:12});
  jobs.at(-1).w.onmessage({data:{count:32}});await flush();
  assert.equal(api.accurate.n,32);
  api.run([],true);await flush();assert.equal(jobs.at(-1).data.deep,true);
  view.stop();await mount('tower');await tick(200);assert.equal(jobs.at(-1).data.kind,'tower');
  view.stop();await tick(50000);assert.equal(timers.size,0);
  if(patched){
    // A detached fold may still deliver a queued toggle after a page switch.
    const count=jobs.length;
    await mount('bloc');toggle(false);await tick(150);
    assert.equal(jobs.length,count+1);assert.equal(jobs.at(-1).data.kind,'bloc');
    view.stop();
    await mount('candy',3);await tick(149);
    document.hidden=true;visibility();await tick(1);document.hidden=false;
    assert.equal(jobs.length,count+1);
    await mount('candy',3);await tick(100);await mount('candy',3);await tick(50);
    assert.equal(jobs.length,count+2);
    view.stop();assert.equal(timers.size,0);
  }
  return {searches,wasted,completed:[12,32]};
}
(async()=>console.log({baseline:await exercise(false),candidate:await exercise(true)}))();
