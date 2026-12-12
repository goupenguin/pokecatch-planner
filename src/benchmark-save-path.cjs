// Node microbenchmark of the existing game-page save reader, using a copy of the real save.
// This is not a browser/game frame-time benchmark and never writes the game save.
const fs=require('fs'),vm=require('vm'),path=require('path');
const game=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const original=fs.readFileSync(path.join(__dirname,'..','save','save-real.json'),'utf8');
let raw=original;
const context={window:{},JSON,rawSave:()=>raw,parsedSave:s=>JSON.parse(s)};
vm.createContext(context);
const start=game.indexOf('const FAST='),end=game.indexOf('window.__pcpFastSave=fastSave;',start);
if(start<0||end<0)throw Error('legacy fastSave path not present; benchmark needs updating');
vm.runInContext(game.slice(start,end)+'window.fastSave=fastSave;',context);
const fast=context.window.fastSave;
fast(['adv','mega']);
const t0=process.hrtime.bigint();for(let i=0;i<20000;i++)fast(['adv','mega']);
const unchanged=Number(process.hrtime.bigint()-t0)/1e6;
const pos=original.lastIndexOf('"updatedAt":');
if(pos<0)throw Error('updatedAt missing in fixture');
const variants=Array.from({length:100},(_,i)=>original.slice(0,pos)+original.slice(pos).replace(/^("updatedAt":)\d+/,`$1${1000000000000+i}`));
const times=[];for(const s of variants){raw=s;const t=process.hrtime.bigint();fast(['adv','mega']);times.push(Number(process.hrtime.bigint()-t)/1e6)}
times.sort((a,b)=>a-b);const sum=times.reduce((a,b)=>a+b,0);
console.log(JSON.stringify({fixtureBytes:Buffer.byteLength(original),unchangedCount:20000,unchangedTotalMs:unchanged,changedCount:times.length,changedMeanMs:sum/times.length,changedMedianMs:times[49],changedP95Ms:times[94],changedMaxMs:times.at(-1)},null,2));
