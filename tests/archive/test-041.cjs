const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
global.self=global;require('./core.js');
assert.equal(PCP.slim({mons:[{uid:'a',id:25,noEgg:true}]}).mons[0].noEgg,true);
const g=fs.readFileSync(__dirname+'/game.js','utf8');
let a={chapter:5,unlocked:60},clicks=0,collapsed=0,msg='',race=false;
const ctx={onWin(){},PCP,performance,control20:{valid:lease=>lease===true},AUTO:{},routeId106:0,huntBusy:false,saveSnapshot:null,wildData:require('./data/wild.json'),dead:()=>false,paused:false,document:{hidden:false,querySelector:()=>null},fr:{contentWindow:{postMessage:m=>msg=m.msg}},PCP_TK:'test',hunt:null,wildNav:false,wildLock:null,rawSave:()=>JSON.stringify({adv:a}),autoTake:()=>true,autoFree(){},offerSave(){},collapse(){collapsed++},wlWaitDom:f=>f(),wlClickMapChapter:async(ci,reg,type,guard)=>{
  assert.equal(ci,48);assert.equal(reg,'sinnoh');assert.equal(type,'switch');
  if(race)a.battle={kind:'wild',enemies:[{shiny:true}]};
  if(!guard())return {ok:false};
  clicks++;a.chapter=ci;return {ok:true};
}};
vm.runInNewContext(g.slice(g.indexOf('function routeFree106()'),g.indexOf('// Automatic wishes yield')),ctx);
const go=vm.runInNewContext(g.slice(g.indexOf('let travelling=false'),g.indexOf('const PANEL_IDS='))+';travelToChapter',ctx);
(async()=>{
 await go(83);assert.match(msg,/未解锁/);
 await go(5);assert.match(msg,/未重置/);
 ctx.hunt={id:390};await go(48);assert.match(msg,/狙击/);ctx.hunt=null;
 race=true;await go(48);assert.match(msg,/遭遇异色/);assert.equal(clicks,0);
 race=false;a.battle=null;await go(48);assert.equal(clicks,1);assert.equal(collapsed,1);
 console.log('PASS chapter navigation, same chapter, unlock, active hunt and mid-click shiny guard');
})().catch(e=>{console.error(e);process.exitCode=1});
