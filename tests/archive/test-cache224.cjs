const fs=require('fs'),assert=require('assert');
const script=fs.readFileSync('chrome/game.js','utf8');
const PCP={farmSale160:()=>3000},saveSnapshot={mons:Array.from({length:1200},(_,i)=>({i:i+1}))};
const estimate=Function('PCP','saveSnapshot',script.slice(script.indexOf('const evo224='),script.indexOf('let reason169='))+script.slice(script.indexOf('  function pending224'),script.indexOf('  function time222'))+'return pending224')(PCP,saveSnapshot);
function run(cache){
 const start=process.cpuUsage();let total=0;
 for(let i=1;i<=500;i++){
   const a={gains:{'razz-berry':i,'exp-candy-m':3,'exp-candy-s':4,'moon-stone':1,'thunder-stone':1,'link-cable':1}};
   for(let j=0;j<12;j++){if(!cache)a.estimate=null;total+=estimate(a)}
 }
 const t=process.cpuUsage(start);return [total,t.user+t.system]
}
run(false);run(true);
for(let i=0;i<4;i++){const a=run(!!(i%2)),b=run(!(i%2));assert.equal(a[0],b[0]);console.log(i%2?[b,a]:[a,b])}
