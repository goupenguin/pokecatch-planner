'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {JSDOM,VirtualConsole}=require('jsdom');
const path=require('node:path');
const src=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const key=require('./data/wild.json').key;
const fixture='<main><div id="screen-pension" class="active"><div class="pen-panel"><div class="pen-top">游戏操作</div><div id="native-eggs"><div id="pen-eggs"><div class="pen-egg empty"></div><div class="pen-egg empty"></div><div class="pen-egg empty"></div><div class="pen-egg empty locked"></div></div></div></div></div></main>';
const delay=()=>new Promise(r=>setTimeout(r,5));
function setup(pichu,game){
 const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(String(e)));
 const d=new JSDOM(fixture,{runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc}),w=d.window;
 Object.defineProperty(w,'innerWidth',{value:320});
 w.eval(src('core.js'));w.eval(pichu);
 const actual=w.PCP.pensionEstimates;let simulations=0,loads=0,refreshEta;
 w.PCP.pensionEstimates=(...args)=>{simulations++;return actual(...args)};
 const snap={seed:{since:456,id:123},eggLaid:24,eggs:[],mons:[{w:'pension',u:1,i:132,l:80,s:0},{w:'pension',u:2,i:26,l:80,r:0,s:1}],incubators:4,eggProgress:.5,items:{}};
 w.saveSnapshot=snap;w.MEM={};w.dead=()=>false;w.paused=w.pureAFK=false;
 w.PCC={candyPlan:()=>({lines:[95,95,95,95,95,95]})};
 w.loadDataOnce=async name=>{loads++;return require('./data/'+name+'.json')};
 w.watchScreen=(_,f)=>{refreshEta=f;f()};w.onWin=()=>{};w.hudInterval=()=>1;w.clearInterval=()=>{};
 const part=game.slice(game.indexOf('function nativeHint(kind)'),game.indexOf('let localDayPlan='));
 w.eval(part);
 const refreshEgg=w.PCP.pichu.mount(()=>w.saveSnapshot,key,()=>w.dead());
 return {w,d,async close(){w.dead=()=>true;refreshEgg();await delay();assert.deepEqual(errors,[]);d.window.close()},refresh(){refreshEta();refreshEgg()},counts:()=>({simulations,loads}),update(s){w.saveSnapshot=s;this.refresh()}};
}
(async()=>{
 const n=setup(src('pichu.js'),src('game.js')),w=n.w,doc=w.document;await delay();
 const eggs=()=>doc.querySelector('[data-pcp=eggs171]'),eta=()=>doc.querySelector('[data-pcp=pension-eta]'),native=doc.querySelector('#native-eggs');
 assert.equal(doc.querySelector('#pcp-pichu'),null);
 assert(native.compareDocumentPosition(eggs())&w.Node.DOCUMENT_POSITION_FOLLOWING);
 assert(native.compareDocumentPosition(eta())&w.Node.DOCUMENT_POSITION_FOLLOWING);
 assert(eggs().open);assert.equal(eggs().querySelectorAll('[data-order303]').length,8);
 assert.deepEqual(n.counts(),{simulations:1,loads:3});assert.match(eta().textContent,/喂糖.*满级/);
 const grid=doc.querySelector('#pen-eggs');
 assert.equal(grid.querySelectorAll('[data-pcp-egg-mark]').length,3);
 assert(!grid.lastElementChild.hasAttribute('data-pcp-egg-mark'));
 const cell=grid.firstElementChild;cell.className='pen-egg';cell.dataset.egg='uid-1';
 n.update({...w.saveSnapshot,eggs:[{uid:'uid-1',id:172,k:23,known:true,shiny:true}]});
 assert.equal(cell.dataset.pcpEggMark,'✨ 闪');assert(cell.hasAttribute('data-pcp-egg-shiny'));
 cell.dataset.egg='stale';n.refresh();assert.equal(cell.dataset.pcpEggMark,'待同步');assert(!cell.hasAttribute('data-pcp-egg-shiny'));
 cell.dataset.egg='uid-1';n.refresh();assert(cell.hasAttribute('data-pcp-egg-shiny'));

 eggs().open=true;await delay();assert.equal(eggs().querySelectorAll('[data-egg-next]').length,4);assert.equal(eggs().querySelectorAll('[data-egg-slot]').length,0);
 const seq=eggs().querySelector('[data-egg-sequence]');seq.open=true;await delay();assert.equal(eggs().querySelectorAll('[data-order303]').length,24);
 eta().querySelector('button').click();await delay();assert(n.counts().simulations>0);assert.match(eta().textContent,/100 级/);
 eta().querySelector('button').click();const old=n.counts().simulations;eggs().open=false;await delay();
 for(let i=0;i<20;i++)n.update({...w.saveSnapshot,eggLaid:25+i,items:{coins:i}});
 assert.equal(n.counts().simulations,old);assert(!eggs().open);
 eggs().open=true;await delay();assert.match(eggs().textContent,/#45/);
 n.update({...w.saveSnapshot,seed:{id:7,since:9},eggLaid:5});
 assert(eggs().open);assert.equal(eggs().querySelectorAll('[data-order303]').length,8);
 doc.querySelector('.pen-panel').innerHTML='<div class="pen-top">原生操作</div><div id="native-eggs">蛋槽</div>';n.refresh();await delay();
 eggs().querySelector('[data-rare303]').open=true;await delay();assert.equal(doc.querySelectorAll('#pcp-pichu').length,1);assert.equal(doc.querySelectorAll('[data-pcp=eggs171]').length,1);
 w.__pcpAFK=()=>true;w.pureAFK=true;n.refresh();assert.equal(doc.querySelectorAll('[data-pcp=eggs171],[data-pcp=pension-eta],#pcp-pichu').length,0);
 await n.close();console.log('PASS merged Pichu, bottom folds, future four and 24, expanded ETA, snapshot updates, account reset, redraw, AFK');
 if(process.argv[2]){
 const base=process.argv[2],times=[[],[]],calls=[[],[]];
 for(let i=0;i<8;i++)for(const j of [i%2,1-i%2]){
 const c=setup(j?src('pichu.js'):fs.readFileSync(base+'/pichu.js','utf8'),j?src('game.js'):fs.readFileSync(base+'/game.js','utf8'));await delay();
 c.w.document.querySelector('[data-pcp=eggs171]').open=false;await delay();const t=process.cpuUsage(),before=c.counts().simulations;
 for(let k=0;k<30;k++)c.update({...c.w.saveSnapshot,eggLaid:25+k,items:{coins:k}});
 const used=process.cpuUsage(t);if(i>=2){times[j].push((used.user+used.system)/1000);calls[j].push(c.counts().simulations-before)}
 await c.close();
 }
 const med=a=>a.sort((a,b)=>a-b).slice(2,4).reduce((a,b)=>a+b)/2;
 console.log('30 collapsed snapshot updates CPU ms:',times.map(med),'ETA calls:',calls.map(med));
 assert(calls[1].every(x=>x===0));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
