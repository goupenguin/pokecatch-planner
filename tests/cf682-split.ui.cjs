'use strict';
// Exercise native split raids with an already full own or loan side.
const assert=require('node:assert/strict'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
async function run(browser,engine){
  const p=await open(browser,390,844);
  try{
    await inject(p,s=>s.replace('async function doSetEventTeam(', 'window.test633.doSetEventTeam=doSetEventTeam;async function doSetEventTeam('));
    const rows=await p.evaluate(async()=>{
      const a=client633,g=a.Game,s=g.S,key='raid:johto',out=[],offers=a.FriendLend.offers();
      const own=['m6','m7'],guests=['f:guest0:p0','f:guest0:p1','f:guest0:p2','f:guest1:p0'];
      const full=own.concat(guests),other='f:guest5:p0',actions=[];
      document.addEventListener('pointerdown',e=>{
        const card=e.target.closest('#evt-team .slot,#evt-pc .pc-cell,#evt-lend .pc-cell');
        if(card)actions.push(card.dataset.uid);
      },true);
      let snapshots=[];
      const save=g.save;
      g.save=function(...args){snapshots.push(s.eventTeams[key].slice());return save.apply(this,args)};
      for(const [before,target,limit,localOnly] of [
        [own,own.with(0,'m8'),3],[full,full.with(0,'m8'),3],[full,full.with(2,other),3],
        [full,full.slice(0,3),3],[full.slice(1),full,2],[full,full.with(0,'m8').with(2,other),6],
        [own,own.with(0,'m8'),3,true],
        [[...own,guests[1],guests[2],guests[0],guests[3]],[...own,guests[3],guests[1],guests[2],other],2]
      ]){
        window.case633={own:target.slice(0,2),loans:target.slice(2),size:6};
        s.fl.copies={};
        const local=new Map();
        for(const u of new Set([...before,...target].filter(u=>u.startsWith('f:')))){
          const m=offers.find(m=>m.uid===u);
          if(before.includes(u))s.fl.copies[u]=m;
          local.set(u,{u,i:m.id,l:m.level,r:m.rank,s:+!!m.shiny,bonus:15,borrowed:true,selected:before.includes(u),group:PCP.inputHash(u.split(':')[1])});
        }
        s.eventTeams[key]=before.slice();g.save();test633.refresh();daily633();
        const picker=document.querySelector('#evt-pick.open');
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const read=()=>Array.from(picker.querySelectorAll('#evt-team > .slot'),el=>el.dataset.uid).filter(Boolean);
        const ids=target.map(u=>local.get(u)?.i||s.mons.find(m=>m.uid===u).id);
        const initial=read();
        actions.length=0;snapshots=[];
        let error='';
        try{
          await test633.doSetEventTeam(key,6,target,ids,ids.map(i=>g.DEX[i].name),()=>{},{
            picker,check:()=>{},friend472:localOnly?null:{local,day:s.fl.day,daily:true,tab:'pc',rule:PCC.BOSSRULE.plain}
          });
        }catch(e){error=e.message}
        out.push({before,target,initial,error,limit,actual:read(),saved:saved633().eventTeams[key],actions:actions.slice(),snapshots:snapshots.slice()});
        picker.querySelector('[data-evt-close]').click();window.case633=null;
      }
      return out;
    });
    console.log(engine,rows.map(r=>[r.error,r.actions]).flat());
    for(const r of rows){
      assert.deepEqual(r.initial,r.before);
      assert.equal(r.error,'',JSON.stringify(r));
      assert.equal(r.actions.length,r.limit,JSON.stringify(r));
      assert.equal(r.snapshots.length,r.limit,JSON.stringify(r));
      assert.deepEqual(r.actual,r.target);assert.deepEqual(r.saved,r.target);
      for(const kept of r.before.filter(u=>r.target.includes(u)))
        assert(r.snapshots.every(a=>a.includes(kept)),JSON.stringify(r));
    }
    assert.deepEqual(p.errors,[]);
  }finally{await p.close()}
}
(async()=>{for(const name of ['chromium','firefox']){
  const b=await play[name].launch({headless:true});
  try{await run(b,name)}finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
