'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
class El{
 constructor(){this.style={};this.dataset={};this.children=[];this.isConnected=true;this.textContent=''}
 append(x){this.children.push(x)}
 replaceChildren(...x){this.children=x}
 before(e){e.nextElementSibling=this;e.isConnected=true;this.inserted=e}
 remove(){this.isConnected=false}
 closest(){return this}
 get text(){return this.textContent+this.children.map(x=>x.text).join('\n')}
}
(async()=>{
const src=fs.readFileSync('chrome/game.js','utf8'),start=src.indexOf('const rewardNative174=(()=>{'),end=src.indexOf('\n(function nativeRoutes169',start);
assert(start>=0&&end>start);
let calls=0,script={src:'https://pokecatch-online.app/bundle/app.4fd8e4e847.js'};
const c={document:{hidden:false,createElement:()=>new El(),querySelector:()=>script},paused:false,pureAFK:false,dead:()=>false,saveApplied:1,saveSequence:1,conflict103:()=>false,
 saveSnapshot:{seed:{id:1,since:2},story:{unlocked:101},mons:[],under:{stoneDry:10,slots:[],geodes:[]}},saveObject:{reward174:{opened:[0,0,0,0,11]}},PCT:{weekKey:()=>1},
 loadDataOnce:async k=>k==='species'?{sp:{1:{n:'妙蛙种子'}}}:{arceus:{}},
 PCP:{rewards174:()=>{calls++;return {rows:[],stones:[],unlocked:true,missing:true,dry:10,chance:.15,active:[]}},ugKnownSettlement252:()=>({rows:[{bay:0,last:200,geo:[0,0,0,3,2],candy:4}],total:{geo:[0,0,0,3,2],candy:4,money:120,shards:5}})}};
 vm.createContext(c);vm.runInContext(src.slice(start,end)+'\nglobalThis.render=rewardNative174;',c);
 const anchor=new El();c.render('ug',anchor);await new Promise(setImmediate);
 assert(anchor.inserted);const e=anchor.inserted;assert.match(e.text,/连续未出 10 次/);assert.match(e.text,/游戏已记录结果/);assert.match(e.text,/通过 200 层/);assert.match(e.text,/待结算合计 · 至尊 2 · 传说 3 · 神奇糖果 4 · 金币 120 · 碎片 5/);
 for(let i=0;i<30;i++)c.render('ug',anchor);assert.equal(calls,1);
 script.src='https://pokecatch-online.app/bundle/app.unknown.js';c.render('ug',anchor);assert.equal(e.isConnected,false);
 assert.match(src,/plan.findIndex\(p=>!row.wave/);assert.match(src,/当前顺序条件试算/);
 console.log('PASS native settlement labels, 30 unchanged paints, version mismatch hides forecast, planned order checks (synthetic DOM)');
})().catch(e=>{console.error(e);process.exitCode=1});
