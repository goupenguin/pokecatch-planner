// Counts completed trial loops, independent of JIT or clock jitter. Only the
// mobile fixture's eight raid jobs run. This is not the timed phone gate.
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]||__dirname),file=path.join(dir,'test-phone-064.cjs');
const req=require('node:module').createRequire(file);
global.count212={all:0,screen:0};
global.rows212=[];
global.source212=f=>{
 const s=fs.readFileSync(path.join(dir,f),'utf8');
 if(f!=='calc.js')return s;
 const mark='ran++;totalTurns+=turn;';
 assert.equal(s.split(mark).length,2);
 return s.replace(mark,mark+'G.count212.all++;if(seed===570141)G.count212.screen++;');
};
let test=fs.readFileSync(file,'utf8');
function inject(a,b){assert(test.includes(a));test=test.replace(a,b)}
inject("req('fs').readFileSync(__dirname+'/'+f,'utf8')",'source212(f)');
inject("if(m.t==='done')completed++;","if(m.t==='done'){completed++;rows212.push([m.tag,m.res])}");
inject('const start=Date.now()',`jobs.splice(0,16);jobs.splice(8);assert.equal(jobs.length,8);
assert(jobs.every(x=>x.k==='boss'));const start=Date.now()`);
inject('deadline:start+29000','deadline:start+290000');
inject("assert(elapsed<30000,'batch over 30 seconds');",`
assert(count212.all>0&&count212.screen>0);
const digest=req('node:crypto').createHash('sha256').update(JSON.stringify(rows212)).digest('hex');
console.log({counts:count212,digest});`);
new Function('require','__filename','__dirname',test)(req,file,dir);
