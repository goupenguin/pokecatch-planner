'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('chrome/game.js','utf8');
const excerpt=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const seed={id:9,since:4};
const env={saveSnapshot:{seed,rst:{},wildN:15},hunt:{owner:JSON.stringify(seed)},huntBusy:false,huntCache:{},
  travelling:false,conflict103:()=>false,pureAFK:false,stoneBusy106:()=>false,candyOwns166:()=>false,
  wildFresh:()=>true,wildNav:false,wildPending84:false,wildLock:null,WL_MARGIN:6,document:{querySelector:()=>true}};
vm.runInNewContext(excerpt('function slotsFree182()','// A picker can write'),env);
assert.equal(env.manualSafe166(),true,'queued hunt blocks arcade');
assert.equal(env.slotsFree182(),false,'idle pilot must not borrow the manual exception');
for(const patch of [{huntBusy:true},{wildNav:true},{wildPending84:true},{wildLock:{}},{hunt:{...env.hunt,pending:{}}},
  {hunt:{owner:'other'}},{document:{querySelector:()=>null}},{travelling:true},{pureAFK:true},{wildFresh:()=>false},
  {saveSnapshot:{seed,rst:{battleShiny:true}}},{huntCache:{hit:{rule:{},at:19,entry:{max:3}}}}]){
  const memory={};for(const k in patch){memory[k]=env[k];env[k]=patch[k]}
  assert.equal(env.manualSafe166(),false,JSON.stringify(patch));
  Object.assign(env,memory);
}
env.huntCache={hit:{rule:{},at:910,entry:{max:3}}};
assert.equal(env.manualSafe166(),true);
const end=excerpt('  function end166(msg)','  function enabled222()');
assert(!end.includes('data-screen="adventure"'));
console.log('PASS manual arcade with waiting hunt, active lease, close target, shiny, view and pending receipt');
