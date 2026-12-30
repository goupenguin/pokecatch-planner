'use strict';
// Exercise the shipped content script using an isolated local game. The
// instrumentation exposes sizes and equality only, never the save.
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require('./heat515.ui.cjs'),engine=process.env.ENGINE407||'chromium';
const baseline=process.argv.includes('--baseline'),size=Number(process.env.BOX515=process.env.BOX515||1544);
assert.equal(require('./client673.cjs').selected?.id,'06354');
async function prepare(p){
  await p.evaluate(()=>{
    const a=real440,s=a.Game.S;
    s.stats.battles=1000;s.team[1]=7;s.mons[6].rank=5;s.mons[6].taste={h:'atk',up:{spa:10},sw:{},n:10};
    a.Game.save();a.Screens.team.render();
    window.index724={work:0,groups:0};
    // Match the native page life cycle. No repeated init on return.
    window.show724=id=>{
      a.Screens[current515].leave?.();window.current515=id;
      a.App.refresh=()=>a.Screens[id].render();
      document.querySelectorAll('.screen').forEach(el=>el.classList.toggle('active',el.id==='screen-'+id));
      a.Screens[id].enter?.();a.Screens[id].render();
    };
  });
  const add=p.addScriptTag.bind(p);
  p.addScriptTag=o=>{
    if(!o.path?.endsWith('game.js'))return add(o);
    let source=fs.readFileSync(o.path,'utf8');
    const replace=(from,to)=>{
      assert.equal(source.split(from).length,2,from);
      source=source.replace(from,()=>to);
    };
    const unified=source.includes('function positions724(');
    if(unified){
      replace('positions.set(String(mons[i].u),i);','{index724.work++;positions.set(String(mons[i].u),i);}');
    }else{
      replace('byUid=new Map(s.mons.map(', 'index724.work+=s.mons.length;byUid=new Map(s.mons.map(');
      replace('const uid=String(m.u);byUid.set(uid,m);','const uid=String(m.u);index724.work++;byUid.set(uid,m);');
    }
    replace('function quickGroups693(s){','function quickGroups693(s){index724.groups++;');
    const mark='function syncQuickPage694(){';
    replace(mark,`
      index724.read=()=>{
        const rows=saveSnapshot?.mons;
        const index=${unified?'teamPositions724.get(PCP.quickBox693(rows))':'byUid'};
        let retained=0,wrong=0;
        for(const [uid,val] of index||[]){
          const mon=typeof val==='number'?rows[val]:val;
          if(typeof val==='object')retained++;
          if(String(mon?.u)!==uid)wrong++;
        }
        return {work:index724.work,groups:index724.groups,retained,wrong,ready:saveApplied===saveSequence&&!saveBusy,
          size:index?.size||0,train:groups693?.train.length||0,visible:!!bar?.isConnected,
          same:!!groupBox693&&groupBox693===PCP.quickBox693(rows),score:document.querySelectorAll('[data-pcp-native-score]').length};
      };
      `+mark);
    return add({content:source});
  };
}
async function trial(p){
  p.setDefaultTimeout(18000);
  const tab=k=>p.locator('[data-qtab679="'+k+'"]');
  const settle=async()=>{await p.waitForTimeout(180);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))};
  const read=async label=>{
    await settle();const v=await p.evaluate(()=>index724.read());
    console.log(label,JSON.stringify(v));assert.equal(v.wrong,0);assert(v.ready);
    return v;
  };
  const save=async(kind)=>{
    await p.evaluate(kind=>{
      const a=real440,s=a.Game.S;
      if(kind==='xp')s.mons[6].xp++;
      if(kind==='level')s.mons.find(m=>m.uid===8).level=100;
      if(kind==='swap')[s.mons[6],s.mons[7]]=[s.mons[7],s.mons[6]];
      if(kind==='owner')s.trainer={...s.trainer,id:s.trainer.id+1};
      if(kind==='gem')s.under.gems={...s.under.gems,water:33};
      s.stats.battles++;a.Game.save();window.next724=s.stats.battles;
      if(current515==='team')a.Screens.team.render();
      window.ack724=false;
      const done=()=>{if(window.__pcpFastSave?.(['stats'])?.stats?.battles===next724){
        window.ack724=true;window.removeEventListener('pcp-save-ready',done);
      }};
      window.addEventListener('pcp-save-ready',done);
    },kind);
    await p.waitForFunction(()=>ack724&&index724.read().ready);
  };
  const view=async()=>{
    await tab('train').waitFor();
    await p.locator('#pc-grid').evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-350));
    await p.locator('[data-pcp-native-score]').first().waitFor();
  };
  await view();
  const initial=await read('initial');
  assert.equal(initial.size,size);assert.equal(initial.train,size);
  await tab('tb').tap();await p.locator('[data-pcp-taste679]').first().waitFor();
  await tab('train').tap();assert.equal(await p.locator('[data-quid679]').count(),36);
  const opened=await read('badges');
  assert.equal(opened.work,initial.work);
  for(const kind of ['save','xp','gem','swap']){
    await save(kind);const next=await read(kind);
    if(['save','xp'].includes(kind))assert.equal(next.work,initial.work,kind+' rebuilt index');
    if(kind==='swap')assert(next.work>initial.work);
    assert.equal(next.train,size);
    assert.equal(await p.locator('[data-uid="7"] [data-pcp-taste679]').count()>0,true,'correct UID');
  }
  const before=await read('before hiding');
  await p.evaluate(()=>show724('underground'));await settle();
  await save('level');const hidden=await read('hidden level');
  assert.equal(hidden.work,before.work);assert(!hidden.visible);
  await save('owner');const owner=await read('hidden owner');assert.equal(owner.work,before.work);
  await p.evaluate(()=>show724('team'));await view();
  const after=await read('reopen');assert.equal(after.train,size-1);
  assert.equal(await tab('train').getAttribute('aria-pressed'),'false');
  await tab('train').tap();
  assert.equal(await p.locator('[data-quid679="8"]').count(),0,'graduated member visible');
  assert.equal(await p.locator('[data-quid679]').count(),36);
  assert.equal(await p.locator('[data-uid="7"] [data-pcp-taste679]').count()>0,true);
  if(!baseline){
    assert.equal(initial.work,size);assert.equal(initial.retained,0);
    assert.equal(hidden.train,0);assert.equal(owner.train,0);
    assert.equal(after.work-before.work,size);
    assert.equal(after.retained,0);
  }
  // A keyboard user must be able to reverse a toggle on the next keystroke.
  // Record the old focus loss without giving the new build a second focus().
  const keyboard=async(name,initial)=>{
    const button=tab(name);
    await button.focus();
    await button.evaluate(el=>{window.caps724=[...el.parentElement.children]});
    for(const [key,on] of [['Space',!initial],['Enter',initial]]){
      await p.keyboard.press(key);await settle();
      const result=await button.evaluate(el=>({
        pressed:el.getAttribute('aria-pressed'),focused:document.activeElement===el,
        replaced:caps724.filter(n=>!n.isConnected).length
      }));
      console.log('keyboard',name,key,JSON.stringify(result));
      assert.equal(result.pressed,String(on));
      if(!baseline){assert(result.focused);assert.equal(result.replaced,0)}
      else if(!result.focused)await button.focus();
    }
    await p.evaluate(()=>delete window.caps724);
  };
  await keyboard('train',true);await keyboard('tb',true);
  assert.equal(await p.locator('[data-quid679]').count(),36);
  console.log('PASS',engine,baseline?'baseline':'candidate',initial.work,after.work);
}
(async()=>{
  const b=await pw[engine].launch({headless:true});
  try{await setup(b,390,trial,prepare)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
