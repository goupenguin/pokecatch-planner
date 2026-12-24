'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sample=fs.readFileSync(path.join(__dirname,'receipts485.test.cjs'),'utf8');
function lab(root){
 const code=sample.slice(0,sample.indexOf("test('48/49/50 ")).replace("require('node:path').join(__dirname,'../chrome',file+'.js')","require('node:path').join(root,'chrome',file+'.js')");
 return new Function('require','root',code+';return lab;')(require,root);
}
const labs=[lab(process.argv[2]||'dist/base485'),lab('.')];
(async()=>{
 const samples=[[],[]],checks=[0,0];
 for(let r=0;r<9;r++)for(const i of [r%2,1-r%2]){
   const l=labs[i]();l.payload='z'.repeat(500000);
   const t=performance.now();
   for(let n=1;n<=12;n++){l.now++;assert.equal((await l.save(1,n,true)).cloud,'confirmed')}
   if(r>1)samples[i].push(+(performance.now()-t).toFixed(2));
   assert.equal(l.calls.length,12);checks[i]=l.inspections;
 }
 console.log('12 x 500 KB, synthetic receipts',checks,'median ms',samples.map(s=>s.sort((a,b)=>a-b)[3]));
 assert.deepEqual(checks,[24,12]);
})().catch(e=>{console.error(e);process.exitCode=1});
