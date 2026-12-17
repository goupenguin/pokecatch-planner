'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.self=global;require('./core');require('./pichu');require('./tower-engine');
const code=fs.readFileSync(__dirname+'/game.js','utf8');
const part=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
const ctx={document:{querySelector:()=>({})},PCP,window:null};
ctx.window=ctx;
vm.runInNewContext(part('function wildDomGuard207','// Shared by foreground actions')+part('function casinoManualGesture207','function watchScreen')+part('  function interrupt166','  const budgets105=').replace(/onWin\([^\n]+/,'')+';this.interrupt166=interrupt166',Object.assign(ctx,{pending169:null,manual166:{},end166(){ctx.manual166=null}}));
const event=(type,control=true,key)=>({type,isTrusted:true,key,target:{closest(q){return q.includes('data-fast166')?null:control?{}:null}}});
for(const type of ['pointerdown','pointermove','touchstart','touchmove','wheel']){ctx.interrupt166(event(type));assert(ctx.manual166,type)}
ctx.interrupt166(event('click',false));assert(ctx.manual166);
ctx.interrupt166(event('keydown',true,'ArrowDown'));assert(ctx.manual166);
ctx.interrupt166(event('click'));assert.equal(ctx.manual166,null);
ctx.manual166={};ctx.interrupt166(event('keydown',true,'Enter'));assert.equal(ctx.manual166,null);
ctx.manual166={};ctx.interrupt166({...event('click'),isTrusted:false});assert(ctx.manual166);
const wild={kind:'wild',wk:42,enemies:[{id:1,shiny:true}]};
for(const [a,expected] of [[{battle:wild},true],[{battle:{...wild,kind:'trainer'}},false],[{battle:{...wild,megaRaid:1}},false],[{battle:{...wild,kind:'raid'}},false],[{zone:{id:1},battle:{...wild,zone:1}},false],[{battle:{...wild,kind:'boss'}},false],[{event:{},battle:wild},false],[{tower:{},battle:wild},false]]){
 const rst=PCP.wildProgress({adv:a});assert.equal(rst.battleShiny,expected);assert.equal(ctx.wildDomGuard207(rst),expected);
}
const engine=createTowerEngine(Math,Date),g=engine.Game,key=require('./data/wild.json').key,dt=14400000;
for(const id of [123,222,456,789,980]){
 const state=g.freshState();state.trainer={id,since:456};
 const p=state.pension={tick:1,egg:0,laid:13,eggs:[],bx:4,open:{eggs:4},mons:[132,26,25].map((n,i)=>({mon:{uid:i+1,id:n,level:80,shiny:i!==2},candy:0}))};
 const snap=PCP.slim(state,{}),roll=PCP.mkRoll(key,456,id),masks=Array.from({length:4},(_,i)=>{const v=roll('egg',13+i,0);return v<1/512?15:v<1/256?14:v<1/16?12:v<1/8?8:0});
 const predicted=PCP.pichu.futureEggs207(snap,{roll,masks,start:13});
 g.sandbox(state,()=>{for(let i=0;i<4;i++){g.pensionTick(p.tick+dt);const e=p.eggs.shift();assert(e);assert.equal(predicted[i].result,g.fixedRoll('egg',e.k,0)<g.eggRate(e));}});
 const html=PCP.pichu.eggTable166(snap,key,true);
 assert.equal((html.match(/data-egg-next=/g)||[]).length,4);
 assert.equal((html.match(/data-egg-result="shiny"/g)||[]).length,predicted.filter(r=>r.result).length);
 assert(PCP.pichu.futureEggs207({...snap,eggWait165:1},{roll,masks,start:13}).every(r=>r.result===null));
}
console.log('PASS touch/scroll, trusted control takeover, wild/raid/boss activity, next four eggs against engine');
if(process.argv[2]){
 const oldSrc=fs.readFileSync(process.argv[2],'utf8');
 const oldPCP={...PCP};vm.runInNewContext(oldSrc,{PCP:oldPCP});
 const s={seed:{since:456,id:123},eggLaid:13,belue:4,eggProgress:.25,mons:[{w:'pension',i:132},{w:'pension',i:26,s:1},{w:'pension',i:25,s:0}],eggs:[]};
 const newPCP={...PCP};vm.runInNewContext(fs.readFileSync(__dirname+'/pichu.js','utf8'),{PCP:newPCP});
 const paths=[oldPCP.pichu,newPCP.pichu],times=[[],[]];
 assert.deepEqual(JSON.parse(JSON.stringify(paths[0].timeline183(s,key))),JSON.parse(JSON.stringify(paths[1].timeline183(s,key))));
 for(let i=0;i<10;i++)for(const j of [i%2,1-i%2]){
  const t=process.cpuUsage();for(let k=0;k<10000;k++)paths[j].timeline183(s,key);
  const d=process.cpuUsage(t);if(i>=2)times[j].push((d.user+d.system)/1000);
 }
 console.log('CPU ms / 10000 identical timeline reads:',times.map(x=>x.sort((a,b)=>a-b)), 'median',times.map(x=>(x[3]+x[4])/2));
}
