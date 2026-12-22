'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const s=fs.readFileSync(__dirname+'/calc.js','utf8');
const data={bloc:require('./data/bloc.json')};
const pick=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const status=Function('D',s.split('\n').filter(x=>/^const ENG_(SZ|SM|ST_IMM)=|^function rawEff\(/.test(x)).join('\n')+'\n'+pick('function engStatusMoves','const dayZones')+'return {engStatusMoves,ENG_SM,ENG_SZ}')(data);
const {engStatusMoves,ENG_SM,ENG_SZ}=status;
const rates=[75,75,75,75,60,55,75,75,75,75,75,55,75,55,75];
assert.deepEqual(ENG_SZ.map(x=>x[2]),rates);
let n=0;
for(const [id,row] of Object.entries(ENG_SM)){
 if(!row.some((k,j)=>j%2&&k===11))continue;
 assert(engStatusMoves(+id,100,['normal']).some(x=>x.code===2&&x.ch===55));
 for(const t of ['steel','poison'])assert(!engStatusMoves(+id,100,[t])?.some(x=>x.code===2));
 n++;
}
assert(n>0);
for(const engine of ['tower-engine','giant-engine'])assert(fs.readFileSync(__dirname+'/'+engine+'.js','utf8').includes('"poison-gas":["poison",55]'));
console.log({poisonGasUsers:n});
