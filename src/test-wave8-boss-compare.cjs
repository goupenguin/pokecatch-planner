const fs=require('fs'),path=require('path'),cp=require('child_process');
if(process.argv[2]){
 const dir=path.resolve(process.argv[2]);global.self=global;
 for(const n of ['core.js','calc.js','compute.js'])require(path.join(dir,n));
 const data=Object.fromEntries(['bloc','moves','farm','story','wild','rewards','species','ug','boss','xp','taste','evo','live'].map(n=>[n,JSON.parse(fs.readFileSync(path.join(dir,'data',n+'.json'),'utf8'))]));PCJ.setData(data);
 const snap=PCP.slim(JSON.parse(fs.readFileSync(path.join(__dirname,'../save/save-real.json'),'utf8')));
 const jobs=[{bid:145,rule:PCC.BOSSRULE.elite,elite:1},{bid:144,rule:PCC.BOSSRULE.legend},{bid:16,rule:PCC.BOSSRULE.plain},...[71501,73801,73821,77191,71502,73841,73811,73831].map(bid=>({bid,rule:PCC.BOSSRULE.mega}))];
 console.log(JSON.stringify(jobs.map(job=>({bid:job.bid,result:PCJ.run({k:'boss',size:6,...job},snap,'wave8-team-compare')}))));
}else{
 const run=dir=>JSON.parse(cp.execFileSync(process.execPath,[__filename,dir],{encoding:'utf8'}));
 const a=run(path.join(__dirname,'../baseline-2.0.26')),b=run(__dirname);
 const changes=a.filter((x,i)=>JSON.stringify(x.result)!==JSON.stringify(b[i].result)).map(x=>x.bid);
 require("node:assert/strict").deepStrictEqual(changes,[],"All replayed boss plans must match 2.0.26");
 console.log(JSON.stringify({jobs:a.length,unchanged:a.length-changes.length,changed:changes,scope:'complete PCJ boss result objects for real-save sample; not all planner output'}));
}
