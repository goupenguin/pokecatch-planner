'use strict';
// Synthetic page only. Observe the production watch and action controller in
// their actual scopes, including events that arrive between slow watch ticks.
const assert=require('node:assert/strict'),fs=require('node:fs'),run=require('./page407.cjs');
const engine=process.env.ENGINE407||'chromium';
async function prepare407(page){
  await page.evaluate(()=>{
    // This probe is a daytime job. During the nine-hour overnight window
    // only overnight jobs may run, regardless of foreground activity.
    const epoch=Date.parse('2027-01-02T12:00:00+08:00'),origin=performance.now();
    Date.now=()=>epoch+Math.floor(performance.now()-origin);
    const root=id=>document.getElementById(id)||Object.assign(document.body.appendChild(document.createElement('div')),{id});
    root('modal-root');root('arena').appendChild(root('enemy-slot'));
    document.getElementById('screen-adventure').classList.add('active');
    const set=Storage.prototype.setItem;
    window.measured723={writes:0,clicks:0,reads:0};
    Storage.prototype.setItem=function(k,v){
      if(k==='gachamon-save-v1')throw Error('unexpected game write '+(++measured723.writes));
      return set.call(this,k,v);
    };
    const read=Storage.prototype.getItem;
    Storage.prototype.getItem=function(k){
      if(k==='gachamon-save-v1')measured723.reads++;
      return read.call(this,k);
    };
    document.addEventListener('click',e=>{if(e.target.closest('#modal-root button'))measured723.clicks++},true);
    // The real queue controls validation, cancellation and completion. Only
    // its timer and the long-running calculation are replaced for this test.
    Object.defineProperty(navigator,'getBattery',{configurable:true,value:async()=>Object.assign(new EventTarget(),{charging:true,level:1})});
    Object.defineProperty(window,'PCPIdle416',{configurable:true,set(api){
      const create=api.create;
      api.create=o=>{
        let time=0,next=0,finish;
        const pending=new Map(),events=[];
        const task={kind:'probe',prepare:x=>({key:x.cycle}),run:(item,signal,valid)=>new Promise(done=>{
          events.push('started');
          finish=()=>{if(valid())events.push('accepted');done(true)};
          signal.addEventListener('abort',()=>{events.push('cancelled');done(false)},{once:true});
        })};
        const queue=create({...o,jobs:[task],now:()=>time,limited:()=>false,
          schedule(fn,ms){pending.set(++next,{fn,at:time+ms});return next},clear:id=>pending.delete(id)});
        window.testQueue723={
          events,queue,allow:()=>o.allow(api.AFTER),
          start(){
            const [id,timer]=[...pending].sort((a,b)=>a[1].at-b[1].at)[0];
            pending.delete(id);time=timer.at;timer.fn();
            return queue.state().running;
          },
          finish:()=>finish()
        };
        return queue;
      };
      Object.defineProperty(window,'PCPIdle416',{configurable:true,writable:true,value:api});
    }});
  });
  const add=page.addScriptTag.bind(page);
  page.addScriptTag=o=>{
    if(o.path!=='chrome/game.js')return add(o);
    let src=fs.readFileSync(o.path,'utf8');
    function expose(mark,code){
      assert.equal(src.split(mark).length,2,mark);
      src=src.replace(mark,()=>code+'\n'+mark);
    }
    expose('function watchTick(){',`
      window.night723={
        state:()=>[watchPeriod,deepIdleActive583],ready:()=>!saveBusy&&!!saveSnapshot&&tabOwner.tick(),
        priorBattle(){saveSnapshot.rst={battle:true,wildBattle:false,why:'活动'}},
        wildGuard:()=>wildDomGuard207(saveSnapshot.rst),
        take:()=>autoTake('reset',10000),valid:l=>control20.valid(l),free:l=>autoFree('reset',l),
        session:()=>control20.state(),wait:ms=>control20.wait(ms),conflict:conflict103,
        switchOwner(){
          saveSnapshot={...saveSnapshot,seed:{...saveSnapshot.seed,id:saveSnapshot.seed.id+1}};
          window.dispatchEvent(new CustomEvent('pcp-save-ready'));
        },
        idle(){
          this.clear();lastUserInput583=monoNow583()-180000;syncWatch();return this.state();
        },
        resetWatch(){syncWatch();return this.state()},
        snapshot(k){
          if(k==='boss')saveObject.adv.battle={kind:'boss'};
          else if(k==='raid')saveObject.adv.battle={raid:true};
          else if(k==='world')saveObject.adv.battle={kind:'worldBoss'};
          else if(k==='raidSnapshot')saveSnapshot.rst={raidBattle:true};
          else if(k==='zone')saveObject.adv.battle={zone:0};
          else if(k==='story')saveSnapshot.story={pending:true};
          else if(k==='shiny')saveSnapshot.rst={battleShiny:true};
          else if(k==='five')saveWild={next:{left:5}};
          window.dispatchEvent(new CustomEvent('pcp-save-ready'));
          return this.state();
        }
      };
    `);
    expose('function roamOwner222(S){',`
      night723.clear=()=>{
        pilot7=null;hunt=null;wildLock=null;wildNav=false;wildPending84=false;travelling=false;huntBusy=false;
        wildLockRec=null;wildLockQueue=PCP.wildLockQueueClear();saveWild=null;wildPace=null;
        saveObject.adv={chapter:0,unlocked:101,node:0,nodes:[{name:'Route 1',type:'wild'}]};
        saveSnapshot.rst={battleShiny:false};saveSnapshot.story={pending:false};
      };
      night723.scheduled=(ms,field)=>{
        pilot7={on:true,end:Date.now()+3600000};
        if(field==='plan')pilot7.plan={until:Date.now()+ms};
        else pilot7[field]=Date.now()+ms;
        return night723.resetWatch();
      };
      night723.lock=(left,wait,pace)=>{
        wildLock={ci:77777,nm:'Route 1'};wildData=wildData||{ch:[]};
        wildLockRec={status:'free',left,wait};wildPace={ms:pace,at:Date.now()};
        return night723.resetWatch();
      };
    `);
    return add({content:src});
  };
}
const cases={
  async changes(page){
    const got=await page.evaluate(()=>{
      const out={};
      for(const k of ['boss','raid','zone','story','shiny','five','world','raidSnapshot']){
        out[k+'Before']=night723.idle();out[k]=night723.snapshot(k);
      }
      night723.idle();
      return out;
    });
    console.log('events',JSON.stringify(got));
    for(const [k,v] of Object.entries(got))assert.deepEqual(v,k.endsWith('Before')?[40000,true]:[1000,false],k);
  },
  async precompute(page){
    // Wait for the asynchronous power check before moving the idle clock.
    await page.evaluate(()=>night723.idle());
    await page.waitForFunction(()=>testQueue723.allow(),null,{timeout:4500});
    const result=await page.evaluate(async()=>{
      const q=testQueue723,root=document.getElementById('modal-root'),slot=document.getElementById('enemy-slot');
      const step=()=>new Promise(resolve=>setTimeout(resolve,0)),rows={};
      for(const kind of ['boss','zone','story','five','shiny','world','dom','dialog','account']){
        night723.idle();
        const n=q.events.length,start=q.start();
        if(!start)throw Error('precompute did not start '+kind+' '+JSON.stringify([q.allow(),q.queue.state()]));
        slot.innerHTML='<span><img src="/assets/pokemon/6.png"></span>';await step();
        const ordinary=q.queue.state().running;
        if(kind==='dom')slot.querySelector('img').src='/assets/pokemon/shiny/6.png';
        else if(kind==='dialog'){
          root.innerHTML='<div class="tab-modal"></div>';root.classList.add('open');
        }else if(kind==='account')night723.switchOwner();
        else night723.snapshot(kind);
        await step();
        const stopped=q.queue.state().running;
        q.finish();await step();
        rows[kind]=[start,ordinary,stopped,q.events.slice(n),q.queue.state().finished];
        root.classList.remove('open');root.replaceChildren();slot.replaceChildren();
        await step();
      }
      night723.idle();q.start();q.finish();await step();
      return {rows,finished:q.queue.state().finished,accepted:q.events.filter(x=>x==='accepted').length};
    });
    console.log('queue',JSON.stringify(result));
    for(const [k,v] of Object.entries(result.rows))assert.deepEqual(v,['probe','probe','',['started','cancelled'],[]],k);
    assert.deepEqual(result.finished,['probe']);assert.equal(result.accepted,1);
  },
  async deadlines(page){
    const x=await page.evaluate(()=>{
      const out={};
      for(const key of ['end','nextMap','plan']){
        night723.idle();out[key+'Far']=night723.scheduled(120000,key);
        out[key+'Soon']=night723.scheduled(70000,key);out[key]=night723.scheduled(45000,key);
      }
      night723.idle();out.lockFar=night723.lock(600,580,2500);
      out.close=night723.lock(97,72,2500);out.fast=night723.lock(600,580,400);
      out.recovered=night723.idle();
      return out;
    });
    console.log('schedule',JSON.stringify(x));
    for(const [k,v] of Object.entries(x)){
      if(k.endsWith('Far')||k==='recovered')assert(v[1]&&v[0]>=15000,k);
      else if(k.endsWith('Soon'))assert(v[1]&&v[0]>=9000&&v[0]<=10000,k);
      else assert.deepEqual(v,[1000,false],k);
    }
  },
  async enemy(page){
    const result=await page.evaluate(async()=>{
      const slot=document.getElementById('enemy-slot'),step=()=>new Promise(r=>setTimeout(r,0));
      const img=shiny=>'<div class="enemy"><div class="wrap"><img src="/assets/pokemon/'+(shiny?'shiny/':'')+'25.png"></div></div>';
      const initial=night723.idle(),start=measured723.reads;
      for(let n=0;n<25;n++){slot.innerHTML=img(false);await step()}
      const plain=night723.state(),reads=measured723.reads-start;
      slot.innerHTML=img(true);await step();const wild=night723.state();
      slot.replaceChildren();await step();const back=night723.idle();
      slot.innerHTML=img(false);await step();slot.querySelector('img').src='/assets/pokemon/shiny/6.png';await step();
      const changed=night723.state();slot.replaceChildren();await step();
      night723.idle();night723.priorBattle();
      slot.innerHTML=img(true);await step();
      const prior=night723.state(),wildGuard=night723.wildGuard();
      slot.replaceChildren();await step();night723.idle();
      return {initial,plain,reads,wild,back,changed,prior,wildGuard};
    });
    console.log('enemy',JSON.stringify(result));
    for(const k of ['initial','plain','back'])assert.deepEqual(result[k],[40000,true],k);
    for(const k of ['wild','changed','prior'])assert.deepEqual(result[k],[1000,false],k);
    assert.equal(result.wildGuard,false,'activity is not a wild encounter');
    assert(result.reads<=2,'normal opponents triggered extra reads');
  },
  async dialogs(page){
    const rows=await page.evaluate(async()=>{
      const tick=()=>new Promise(resolve=>setTimeout(resolve,0)),root=document.getElementById('modal-root');
      const result={};
      for(const [k,cls,body] of [
        ['saves','cl-modal','<div class="cl-saves"></div>'],['warn','cl-modal cl-warn',''],
        ['cloudClose','cl-modal','<button class="dc-x">×</button>'],
        ['cloudCancel','cl-modal','<div class="modal-actions"><button class="btn ghost">取消</button></div>'],
        ['otherTab','tab-modal',''],['gift','tab-modal merge-dlg',''],['normal','normal','']]){
        night723.idle();
        const lease=night723.take(),start=night723.session().epoch;
        const pending=night723.wait(70);
        root.innerHTML='<div class="modal dexcard-modal '+cls+'">'+body+'<button>ok</button></div>';
        root.classList.add('open');
        const immediate=night723.valid(lease);
        await tick();const conflict=night723.conflict(),during=night723.valid(lease);
        const revoked=night723.session().epoch-start;
        root.classList.remove('open');root.replaceChildren();await tick();
        const after=night723.valid(lease);night723.free(lease);
        const next=night723.take(),fresh=night723.valid(next);night723.free(next);
        result[k]={lease:!!lease,immediate,during,conflict,revoked,after,fresh,completed:await pending};
      }
      return result;
    });
    console.log('modal',JSON.stringify(rows));
    for(const [k,item] of Object.entries(rows)){
      const blocked=!['gift','normal'].includes(k);
      assert.deepEqual(item,{lease:true,immediate:!blocked,during:!blocked,conflict:blocked,revoked:+blocked,after:!blocked,fresh:true,completed:!blocked},k);
    }
  }
};
(async()=>{
  let bad=0;
  for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(cases)){
    try{
      await run(async(page,errors)=>{
        await page.waitForFunction(()=>night723.ready());
        await cases[name](page);
        const stats=await page.evaluate(()=>measured723);
        assert.equal(stats.writes,0);assert.equal(stats.clicks,0);assert.deepEqual(errors,[]);
        console.log('PASS',engine,name);
      },{economy:true,prepare407});
    }catch(e){console.error('FAIL',engine,name,e);bad++}
  }
  if(bad)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
