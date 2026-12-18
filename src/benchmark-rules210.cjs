// Run against an extracted release and a candidate, only with synthetic data.
// Compares page work for a changed budget, not equivalent sampling algorithms.
const path=require('node:path'),{execFileSync}=require('node:child_process');
if(process.argv[2]!=='run'){
 const a=process.argv[2],b=process.argv[3];if(!a||!b)throw Error('expected old and new directory');
 for(const dir of [a,b,b,a])console.log(dir,execFileSync(process.execPath,[__filename,'run',dir],{encoding:'utf8'}).trim());
}else{
 global.self=global;require(path.resolve(process.argv[3],'core.js'));
 const s={seed:{since:17,id:333},money:1e6,casino:{coins:13,sq:{}}};
 function batch(n){for(let i=0;i<n;i++){
   s.money=1000000+i*2500;s.casino.coins=13+i;
   const r=PCP.casinoAnalyze(s,{tab:'slots',lookahead:200});
   if(!Number.isFinite(r?.slots?.portfolio?.tokens?.out))throw Error('missing budget');
 }}
 batch(100);const start=performance.now(),cpu=process.cpuUsage();batch(2000);
 const used=process.cpuUsage(cpu);console.log(JSON.stringify({calls:2000,wallMs:+(performance.now()-start).toFixed(2),cpuMs:(used.user+used.system)/1000}));
}
