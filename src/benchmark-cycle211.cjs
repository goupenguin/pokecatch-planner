// Offline comparison only. Invoke in a fresh Node process with a source directory.
// Keep the normal phone test intact. A longer outer timeout here allows a complete
// old-version reference even when its original 29 s scheduling window truncates it.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]||__dirname),file=path.join(dir,'test-phone-064.cjs');
const req=require('node:module').createRequire(file);
let code=fs.readFileSync(file,'utf8');
function inject(from,to){assert(code.includes(from),from);code=code.replace(from,to)}
inject("if(m.t==='done')completed++;","if(m.t==='done'){completed++;results.push([m.tag,m.res])}");
inject('deadline:start+29000','deadline:start+290000');
inject('const start=Date.now()',`
const totals={cpuMs:0,wallMs:0};
let reference;
for(let round=0;round<5;round++){
  completed=0;results=[];
  if(round){snap=structuredClone(snap);snap.money=(snap.money||0)+100;snap.readAt=round*60000}
  const cpu=process.cpuUsage();
  const start=Date.now()`);
inject("assert(elapsed<30000,'batch over 30 seconds');",`
  const cost=process.cpuUsage(cpu),ms=(cost.user+cost.system)/1000;
  totals.cpuMs+=ms;totals.wallMs+=elapsed;
  assert.equal(completed,125);
  const digest=req('node:crypto').createHash('sha256').update(JSON.stringify(results)).digest('hex');
  if(!round)reference=digest;
  assert.equal(digest,reference,'Unexpected difference on refresh');
  console.log({round,ms,elapsed,digest});
}
console.log('cycle',totals);`);
global.results=[];
new Function('require','__filename','__dirname',code)(req,file,dir);
