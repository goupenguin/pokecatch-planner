'use strict';
// Exercise the real skill picker, its anonymous payload and the real worker.
// The in-memory observer records which battle actually ran after form selection.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createAppRuntime,mkSnap,extractKey}=require('./skillview496.test.cjs');
const rt=createAppRuntime(),C=rt.PCC,app=rt.hook;
const team=[383,74451,473,248,359,212].map((i,j)=>({u:'secret'+j,i,l:100,r:5,s:true,b:[],w:'box'}));
const world={n:3,stage:'capture',captureEnd:Date.now()+3600000,second:true,caught:true,ready:true,types:['ghost','electric','fire'],hpx:[1.28,1.64,1.18,1.27]};
const dexShiny=Object.values(rt.data.species.regions).flatMap(r=>r.ids.slice(0,Math.ceil(r.ids.length*.7)));
const snap=mkSnap({dexShiny,client640:true,world736:world,mons:team,team:team.map(m=>m.u),elite:{493:{ed:3,t:1}}});
rt.setSnap(snap);
const messages=[],samples=[];
const read=f=>fs.readFileSync('chrome/'+f,'utf8');
const w=vm.createContext({console,performance,structuredClone,setTimeout,clearTimeout,navigator:{userAgent:'offline'},onmessage:null,
 postMessage:m=>{if(m.t!=='prog')messages.push(structuredClone(m))},
 fetch:async f=>({ok:true,json:async()=>JSON.parse(read(f))}),samples});
w.self=w;
w.importScripts=(...scripts)=>{for(const f of scripts){
 const src=read(f).replace('const rawParts=new Array(K);',
 'if(n===2000)samples.push({modern:client640,tier:cfg.tier,chroma:cfg.chroma,hp:cfg.bMaxHp,faces:cfg.faces?.map(f=>f.bid),live:cfg.live,ids:team.map(m=>m.i),seed:opt.trialSeed});const rawParts=new Array(K);');
 vm.runInContext(src,w,{filename:f});
}};
w.importScripts('worker.js');
async function run(spec){
 messages.length=samples.length=0;
 await w.onmessage({data:{t:'skillAudit',base:'data/',spec:structuredClone(spec)}});
 assert.equal(messages.length,1);
 return messages[0];
}
const norm=x=>JSON.parse(JSON.stringify(x));
function specOf(t,opts){
 const k=extractKey(app.skill93(t,opts));
 assert.ok(k,'missing audit '+JSON.stringify(opts));
 const spec=app.skillSpecs.get(k);
 assert(!/secret|friendId/.test(JSON.stringify(spec)));
 return {k,spec};
}
async function compare(s,t,opts,label,forms){
 rt.setSnap(s);
 const {k,spec}=specOf(t,opts);
 const saved=structuredClone(spec),old=C.tierKey();
 const m=await run(spec);
 assert.equal(m.t,'skillResult',m.err);
 assert.equal(m.res.current.n,4000);
 assert.equal(w.PCC.is640(),false);
 assert.deepEqual(norm(spec),norm(saved));
 assert(samples.length>=2);
 const sh=C.shinyCtx(s),mode=spec.mode;
 if(opts.bid===493){
   assert(C.setBattleMode(opts.bid,mode?.tier||0,!!mode?.chroma));
   assert.deepEqual(norm(samples[0].faces??null),forms);
   assert.equal(samples[0].tier,mode?.tier||0);
   assert.equal(samples[0].chroma,!!mode?.chroma);
   if(forms)assert.equal(samples[0].live,!!s.world736.live);
   assert.equal(samples[0].modern,true);
 }
 for(const [i,trialSeed] of [7353323,9713291].entries()){
   const r=C.bossWin(opts.bid,t,sh,2000,{trialSeed});
   assert.equal(r.trial.n,2000);
   assert.equal(samples[i].seed,trialSeed);
   assert.equal(samples[i].hp,r.trial.hp);
   assert.equal(r.win,m.res.current.streams[i]);
 }
 C.setTiers(s);assert.equal(C.tierKey(),old);
 app.skillResults.set(k,m.res);
 assert(app.skill93(t,opts).includes(label));
 console.log('PASS',label,m.res.current.streams,samples[0].hp,m.res.simulated);
 return {k,spec,m};
}
(async()=>{
 const ordinary={...snap,world736:{...world,second:false,ready:false,caught:false,types:null}};
 const opts={bid:493};
 const a=await compare(ordinary,team,opts,'普通捕获',null);
 const elite={...snap,elite:{493:{ed:world.n,t:4}}};
 const b=await compare(elite,team,opts,'精英 5 档',[49313,49304,49301]);
 const chroma={...snap,elite:{493:{ed:world.n,t:5}}};
 const c=await compare(chroma,team,opts,'异色捕获',[49313,49304,49301]);
 assert(c.m.res.current.win>0&&c.m.res.current.win<1);
 const active={...chroma,cur:{foe:493,elite:5,chroma:false},world736:{...world,live:['fire','ghost','electric'],phase:2}};
 const d=await compare(active,team,{bid:493,live:{tier:5,chroma:false}},'精英 5 档',[49301,49313,49304]);
 assert.equal(d.spec.active93,true);
 assert.equal(new Set([a.k,b.k,c.k,d.k]).size,4);
 rt.setSnap(elite);
 const owner=rt.PCP.ugOwner(elite);
 app.setPicked({owner,bid:493,ids:snap.team,world736:{n:world.n,tier:5,chroma:false}});
 assert(app.shelf94().includes('第 3 期 · 精英 5 档'));
 rt.setSnap({...elite,world736:{...world,n:4}});
 assert(app.shelf94().includes('请重新选队'));
 assert.notEqual(specOf(team,opts).k,b.k);
 for(const x of [{captureEnd:Date.now()-1},{n:'3'},{stale:true},{stage:'shield'},{types:['fire',null,null]},{second:false}]){
   rt.setSnap({...elite,world736:{...world,...x}});
   assert.equal(app.skill93(team,opts),'',JSON.stringify(x));
   assert.equal((await run({...b.spec,world736:{...world,...x}})).t,'fail',JSON.stringify(x));
 }
 rt.setSnap(elite);
 assert.equal(app.skill93(team,{bid:493,live:{tier:1}}),'');
 const god=[493,49313,49301,49302,49303].map((i,j)=>({u:'secretGod'+j,i,l:j?100:5,r:5,s:j===2,b:[],w:'box',god736:.08,link89:j===3,godAway736:j===4}));
 const own={...snap,mons:god,god736:{faces:god,bonus:.08,away:2}};
 const g=await compare(own,[god[0]],{bid:150},'超梦',null);
 assert.deepEqual(norm(g.spec.god736.faces.map(m=>m.i)),[493,49313]);
 assert.equal(samples[0].ids[0],49313);
 assert.equal(app.skill93([god[2]],{bid:150}),'');
 assert.equal(app.skill93([god[0]],opts),'');
 assert.equal((await run({...b.spec,team:[god[0]]})).t,'fail');
 assert.equal((await run({...g.spec,team:[{...god[0],godAway736:true}]})).t,'fail');
 // A worker reused by another client must not retain a world matchup.
 const classic=await run({bid:150,team:b.spec.team.slice(0,1),status93:true,moves440:true});
 assert.equal(classic.t,'skillResult',classic.err);
 assert.equal(samples[0].modern,false);
 assert.equal(samples[0].faces,undefined);
 console.log('PASS skill736 worker, picker, colour, stale and version isolation');
})().catch(e=>{console.error(e);process.exitCode=1});
