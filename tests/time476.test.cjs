'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const candidate=()=>read(__dirname+'/../chrome/grad-view403.js');
class Node{
  dataset={};style={};children=[];isConnected=true;label='';
  append(x){x.parent=this;this.children.push(x)}
  replaceChildren(){this.children=[];this.label=''}
  set textContent(t){this.replaceChildren();this.label=t}
  get textContent(){return this.label+this.children.map(x=>x.textContent).join('')}
  remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}
  replaceWith(x){const p=this.parent;p.children[p.children.indexOf(this)]=x;x.parent=p}
  querySelector(q){
    const k={'[data-status403]':'status403','[data-late-note476]':'lateNote476'}[q];
    return this.children.find(x=>k in x.dataset);
  }
  removeEventListener(){}
  click(label){const b=this.children.find(x=>x.label===label);assert(b,label);b.onclick({stopPropagation(){}})}
}
const flush=()=>new Promise(setImmediate);
async function main(){
  let time=0,next=0,api,controls=3;
  const box=new Node(),head=new Node(),d=box.dataset,jobs=[],timers=new Map();
  const status=()=>box.querySelector('[data-status403]');
  const env={AbortController,performance:{now:()=>time},document:{createElement:()=>new Node()},
    setTimeout(fn,ms){timers.set(++next,{fn,at:time+ms});return next},clearTimeout:id=>timers.delete(id),
    PCP:{ugOwner:()=>null,ugDate:()=>1,eventSignature:s=>s.id},
    PCGraduate:{compare405(r,s,n){
      const targets=Array.from({length:4},()=>({team:s.mons}));
      return {targets,before:new Set(targets.slice(0,controls)),current:()=>({n,rows:[targets[0]]}),
        joint453:()=>({extra:[]}),refine448:()=>[],finish:()=>({n,rows:targets})};
    },candyPay:()=>({})},
    PCF:{replay404:()=>null,experiment414:(s,t,d,a,n)=>({n}),settle314:()=>({avg:1,floors:[],payout:{}})},
    render(node,res,job,a){
      api=a;node.replaceChildren();const st=new Node();st.dataset.status403='1';node.append(st);
      d.stage440=a.pending?'training':a.accurate?'done':'teams';
      if(a.accurate&&!a.pending)a.showExact(st,a.accurate);
    }};
  // The live controller also consults the daily picker. This fixture has
  // no settled proof. Keep the original synthetic worker and virtual clock.
  const reader={PCP:{...env.PCP,checkedTeam403:()=>null}};
  vm.runInNewContext(read(__dirname+'/../chrome/cf.js'),reader);
  env.PCF.daily654=reader.PCF.daily654;
  const src=candidate();new vm.Script(src);
  vm.runInNewContext(src.replace('function screen(box,res,job,api){','$&return render(box,res,job,api);'),env);
  const view=env.PCGraduateView.controller(()=>({terminate(){this.dead=true},postMessage(data){jobs.push({data,w:this})}}));
  const mount=id=>view.mount(box,{kind:'candy',day:1,snap:{mons:[{}],id}},head);
  async function tick(ms){
    const end=time+ms;
    for(;;){
      const item=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
      if(!item||item[1].at>end)break;
      const [id,t]=item;timers.delete(id);time=t.at;t.fn();await flush();
    }
    time=end;await flush();
  }
  async function reply(data={}){jobs.at(-1).w.onmessage({data});await flush()}
  const search=()=>reply({t:'done',res:{kind:'candy',now:{},rows:[]}});
  mount(1);await tick(150);await search();
  await tick(9850);await reply();mount(1);await tick(9000);await reply();
  await tick(999);assert.equal(d.late476,undefined);await tick(1);
  assert.match(status().textContent,/20 秒.*停止/);assert.equal(d.firstMs476,undefined);
  await tick(8000);await reply();assert.equal(d.firstMs476,'28000');assert.equal(d.fullMs476,undefined);
  assert.doesNotMatch(status().textContent,/20 秒/);assert.equal(d.stage440,'training');
  await tick(5000);await reply();assert.equal(d.fullMs476,'33000');assert.equal(d.late476,'1');
  assert.deepEqual(jobs.slice(1).map(j=>j.data.experiment.n),[12,12,12,12]);
  view.stop();mount(1);await tick(30000);assert.equal(jobs.length,5);
  assert.equal(d.cache476,'1');assert.equal(d.firstMs476,'0');assert.equal(d.fullMs476,'0');assert.equal(d.late476,undefined);
  status().click('加算到 32 趟');await flush();
  for(let i=0;i<4;i++){assert.equal(jobs.at(-1).data.experiment.n,32);await tick(6000);await reply()}
  assert.equal(d.deepMs476,'24000');assert.equal(d.fullMs476,'0');assert.equal(d.firstMs476,'0');
  view.stop();controls=1;mount(2);await tick(150);await search();await tick(1000);await reply();
  await tick(10000);await reply();await tick(10000);assert.equal(d.late476,undefined);
  assert.equal(d.firstMs476,'1150');assert.equal(d.fullMs476,undefined);
  await reply();await reply();assert.equal(d.fullMs476,'21150');
  mount(3);await tick(150);await search();await tick(10000);
  const part={partial:true,floors:[1,2,3,4]};await reply(part);
  await tick(10000);await reply(part);assert.equal(d.late476,'1');
  await tick(9499);assert.equal(d.stall476,undefined);await tick(1);
  assert.match(status().textContent,/无进展/);assert.equal(d.stall476,'1');assert(jobs.at(-1).w.dead);
  status().click('继续模拟');await flush();assert.equal(d.reruns476,'1');
  status().click('停止模拟');await flush();assert(jobs.at(-1).w.dead);
  assert.equal(d.fullMs476,undefined);view.stop();mount(3);await tick(150);
  assert.equal(d.cache476,'1');assert.equal(d.late476,undefined);assert.equal(d.firstMs476,undefined);
  view.stop();mount(4);await tick(20000);assert.match(box.textContent,/20 秒/);
  const late=jobs.at(-1).w.onmessage;box.click('停止计算');late({data:{t:'done',res:{kind:'candy',now:{}}}});
  await tick(50000);assert.equal(d.firstMs476,undefined);assert.equal(timers.size,0);
  box.click('重试');await flush();assert.equal(d.reruns476,'1');await search();
  await tick(10000);await reply(part);await tick(10000);await reply();
  assert.equal(d.firstMs476,'20000');assert.equal(d.late476,'1');assert.equal(d.fullMs476,undefined);
  view.stop();await flush();assert.equal(timers.size,0);
  console.log('PASS cold 28000/33000 ms, cache 0/0, early 1150/21150, partial/stall/resume, reopen, cancel');
}
main().catch(e=>{console.error(e);process.exitCode=1});
