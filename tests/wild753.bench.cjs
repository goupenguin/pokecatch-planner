'use strict';
// PCP_BASE753 points to a clean previous chrome directory with LF sources.
const P=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const D=Object.fromEntries(['wild','species','capture','evo','endgame565'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
function get(dir){
 const ctx={console,globalThis:null,calls:0};ctx.self=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
 const src=fs.readFileSync(P.join(dir,'core.js'),'utf8').replace('const compare=(a,b)=>{\n    for(let i=0;i<a.rank.length;i++)','const compare=(a,b)=>{globalThis.calls++;\n    for(let i=0;i<a.rank.length;i++)');
 vm.runInContext(src,ctx);return ctx;
}
const prev=get(process.env.PCP_BASE753||'dist/base753/chrome'),now=get('chrome');
const ids=Object.keys(D.species.sp).map(Number).filter(i=>i<=721&&!now.PCP.huntIds.includes(i));
const s={seed:{id:'offline',since:42},wildN:5005,story:{unlocked:101,badges:['Forêt','Maître Johto']},travelTo:['kalos'],mons:[{i:80,s:0}],dexShiny:[],wildGifts:{},capture505:{on:true,shiny:true},rst:{ch:0}};
function pick(ctx,rows,limit){ctx.calls=0;let a=ctx.PCP.wildPicks690(s,D,{items:[]},rows,{limit,now:Date.UTC(2026,11,28,2)});return [Array.from(a,x=>x.id).slice(0,3),ctx.calls]}
for(const modern of [false,true])for(const n of [60,265,800]){
 s.client640=modern;
 const rows=Array.from({length:n},(_,j)=>{let id=ids[(j*101+5)%ids.length];return {entry:{ci:j%101,id,wildCount:4,wildBefore:j%14,part:j%4+1},id,region:{reg:'kanto',next:{at:5034,left:30}},shot:{ok:true,why:'hit'}}});
 assert.equal(new Set(rows.map(r=>r.id)).size,Math.min(ids.length,n));
 const [base,b]=pick(prev,rows,3),[full,f]=pick(now,rows,0),[top,t]=pick(now,rows,3);
 assert.deepEqual(full,top);if(!modern)assert.deepEqual(base,top);
 assert(t>0&&t<f);console.log(modern,n,b,f,t,top);
}
