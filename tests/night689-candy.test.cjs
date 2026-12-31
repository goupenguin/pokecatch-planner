'use strict';
// Native factory tables vs direct selectors on both sides of each HP band.
// Keep a single worker alive so a previous turn's entry can poison the next
// one if any dependency is missing.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const ctx=vm.createContext(vm.constants.DONT_CONTEXTIFY);
function load(f){
  let src=fs.readFileSync(path.join(__dirname,'../chrome',f),'utf8');
  if(f==='candy-engine.js')src=src.replace('const variableSets736=',
    'self.moves689={conditional736,Rt,uncachedMove403,On,originalOn405,base439};const variableSets736=');
  vm.runInContext(src,ctx,{filename:f});
}
Object.assign(ctx,{self:ctx,onmessage:null,performance,console,structuredClone,CustomEvent,postMessage(){},importScripts:(...files)=>files.forEach(load)});
load('candy-worker.js');
const {Game:G,WEATHER}=vm.runInContext('giantEngine',ctx),M=ctx.PCPCombatCore569,O=ctx.moves689;
const snap={mode:'candy',day:'2026-12-29',type:'normal',native224:true,paired403:12,floors313:true,
  seed:{id:'synthetic',since:1},chapter:100,unlocked:101,badges:['Maître Hoenn','Maître Kalos'],autoSwitch:true,
  mons:[486,660,716,184,383,94].map((i,j)=>({u:'m'+j,i,l:95,r:4,s:j%2})),team:Array.from({length:6},(_,i)=>'m'+i),
  dexCaught:[],dexShiny:[],buffs:{},items:{},wildN:0,roam:{at:{},caught:[]}};
const battle={kind:'trainer'},unique=new Set(),out=[];
let checked=0,shared=0,live=0;
for(const client640 of [true,false,true]){
  const job={...snap,client640};
  out.push(JSON.stringify(ctx.replayTeam(job)));
  const s=ctx.prepare(job),memo=vm.runInContext('batch415.memo',ctx);
  G.pcpReplay123=memo;
  G.sandbox(s,()=>{
    WEATHER.force('clear');
    s.adv.tower={kind:'candy'};s.adv.nodes=[{candy:true,indoor:true}];
    s.candy={run:{floor:1}};s.pcpReady403=s.adv;s.pcpFast415={hp:new WeakMap()};s.pcpStats405=new WeakMap();
    const selected=new Set();
    for(const id of Object.keys(G.DEX)){
      const keys=G.DEX[id].learnAll.filter(([lv,key])=>lv<=100&&M.dynamic736(key)).map(row=>row[1]);
      if(!keys.some(k=>!selected.has(k)))continue;
      for(const k of keys){selected.add(k);unique.add(k)}
      for(const ban of [[],keys])for(const foe of [6,94,486]){
        const m={uid:'a',id:+id,level:100,rank:5,ban},d={uid:'d',id:foe,level:98,rank:5,foe:true};
        const a=G.maxHp(m),b=G.maxHp(d);
        for(const status of [null,'burn','poison','paralysis','sleep','freeze',null]){
          m.status=status;d.status=status;
          for(const hp of [a,a-1,Math.ceil(33*a/48),Math.ceil(33*a/48)-1,1,null]){
            m.hp=hp;
            for(const left of [b,b-1,Math.floor(b/2)+1,Math.floor(b/2),1,b]){
              d.hp=left;
              if(O.conditional736(m,d))live++;else shared++;
              const best=O.uncachedMove403(m,d);
              assert.equal(O.Rt(m,d).key,best.key);
              for(const ally of [true,false]){
                const normal=O.originalOn405(battle,m,d,ally,left),hit=O.On(battle,m,d,ally,left);
                assert.equal(hit?.fallback?undefined:hit?.mv?.key,normal?.mv?.key);
                if(hit?.fixed){
                  const mv=normal?.mv||best;
                  assert.equal(hit.mv.key,mv.key);
                  assert.equal(hit.fixed.base,O.base439(m,d,mv,hit.fixed.eff));
                }
                checked++;
              }
            }
          }
        }
      }
    }
  });
  delete G.pcpReplay123;
}
assert.equal(out[0],out[2]);
assert.equal(unique.size,11);
assert.ok(checked>45000&&shared>1000&&live>1000);
console.log('PASS NIGHT-UG689-T',unique.size,'conditional moves,',checked,'KO checks,',shared,'neutral,',live,'live');
