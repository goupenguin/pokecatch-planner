const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm');
const game=fs.readFileSync(__dirname+'/game.js','utf8'),app=fs.readFileSync(__dirname+'/app.js','utf8');
function load(src,start,end,ctx={}){
 const i=src.indexOf(start),j=src.indexOf(end,i);
 assert(i>=0&&j>i);
 vm.runInNewContext(src.slice(i,j),ctx);return ctx;
}
const {actionOwner}=load(game,'function actionOwner','const tabOwner=');
const {noteNightState}=load(game,'function noteNightState','function nightEvent');
async function tabs(locks){
 let now=100000,store=new Map(),hidden=false,busy=false;
 const env={store:()=>({getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}),
  now:()=>now,hidden:()=>false,dead:()=>false,paused:()=>false,busy:()=>false,notify(){},locks};
 const a=actionOwner({...env,id:'A',hidden:()=>hidden,busy:()=>busy}),b=actionOwner({...env,id:'B'});
 const wait=()=>new Promise(r=>setImmediate(r));
 a.tick();b.tick();await wait();assert(a.tick());assert(!b.tick());
 busy=true;hidden=true;now+=2000;assert(!a.tick());b.tick();await wait();assert(!b.tick());
 busy=false;a.tick();await wait();now+=3000;b.tick();await wait();assert(b.tick());
 hidden=false;a.tick();await wait();assert(!a.tick());
 b.leave();await wait();now+=2000;a.tick();await wait();assert(a.tick());a.leave();
}
async function run(){
 let held=false;
 await tabs({async request(key,opts,cb){assert.equal(opts.ifAvailable,true);if(held)return cb(null);held=true;try{await cb({})}finally{held=false}}});
 await tabs(null);
 const s={};noteNightState(s,10,true,false);noteNightState(s,15,true,true);noteNightState(s,25,false,true);noteNightState(s,30,false,false);
 assert.deepEqual(s,{hiddenMs:15,offlineMs:15,hiddenCount:1,offlineCount:1});
 const D={species:require('./data/species.json'),obtainable:require('./data/obtainable.json')};
 const SNAP={story:{unlocked:2},dexShiny:[],mons:[{i:47901,s:true},{i:47901},{i:47902}]};
 const ctx={D,SNAP,esc:String,nm:i=>D.species.sp[i].n,wildName:String,wildLocation:m=>m.nm};
 const html=load(app,'function dexForms','function dex()',ctx).dexForms();
 assert.match(html,/两色齐全 1 \/ /);assert.match(html,/缺异色 · 1/);
 const f=load(app,'function wildRoutes','function wildResults',ctx).wildRoutes;
 const row=(id,ci=1,at=2)=>({entry:{ci,nm:'A',label:'地图'},id,state:'miss',region:{next:{at,left:2}}});
 assert.equal(f([row(1),row(2,3),row(3,1,4)]),'');assert.match(f([row(1),row(2)]),/1、2/);
 console.log('PASS ownership, handoff, offline, background, forms, route alignment');
}
run().catch(e=>{console.error(e);process.exitCode=1});
const choose=load(app,'function trainingChoices(','function trainingChoicesCard').trainingChoices;
const choices=[{b:'ice',id:4,kind:'catch'},{b:'ice',id:4,kind:'replace',before:1,after:2},{b:'ice',id:2,kind:'rank',before:2,after:90},{b:'fire',id:9,kind:'rank',before:1,after:20}];
assert.equal(choose(choices,1)[0].id,9);
assert.equal(choose(choices,2)[0].id,4);
assert(choose(choices,2)[0].catchFirst);
assert.equal(choose(choices,2)[1].id,2);
assert.equal(choose([],5).length,0);
