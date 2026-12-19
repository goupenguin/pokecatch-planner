global.self=global.window=global; require('./'+process.argv[2]+'/core.js');
let t=performance.now(),sum=0;
for(let j=1;j<=12;j++)for(let money of [2500,25000,625000,1000000,5000000,30000000]){
 const s={money,seed:{id:'test'+j,since:123456},casino:{coins:j,sq:{'5x3':j}}};
 const x=PCP.casinoAnalyze(s,{tab:'slots',compact:true,lookahead:200});sum+=x.slots.portfolio.tokens.out
}
console.log(process.argv[2],sum,PCP.forecastStats100().slots,Math.round(performance.now()-t))
