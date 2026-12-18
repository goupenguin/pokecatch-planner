// Compare all outputs and cold/warm simulation work on the same real-save
// sequence against the calculator saved immediately before Wave 7 edits.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert'),{performance}=require('perf_hooks');
const here=__dirname,root=path.dirname(here);
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live'].map(n=>[n,JSON.parse(fs.readFileSync(path.join(here,'data',n+'.json')))]));
const raw=JSON.parse(fs.readFileSync(path.join(root,'save','save-real.json')));
function context(calc){const c={console,atob,performance};c.self=c;vm.createContext(c);for(const f of ['core.js',calc,'compute.js'])vm.runInContext(fs.readFileSync(path.resolve(here,f),'utf8'),c,{filename:f});c.PCJ.setData(structuredClone(data));return c}
function run(calc){const c=context(calc),s=c.PCP.slim(structuredClone(raw)),sh=c.PCC.shinyCtx(s),out=[];const start=performance.now(),cpu=process.cpuUsage();
  for(const b of c.PCC.ugBiomes()){const pool=c.PCC.ugPool(b,s.mons,sh,18);if(pool.length<3)continue;
    for(let i=0;i<36;i++){let team=[i%pool.length,(i*3+1)%pool.length,(i*7+2)%pool.length].map(j=>pool[j]);if(i%2)team=team.map((m,j)=>j?m:{...m,_o:{level:100,rank:5}});out.push(c.PCC.ugDepth(b,team,sh,1,20,5))}}
  const wall=performance.now()-start,used=process.cpuUsage(cpu);return {out,wall,cpu:(used.user+used.system)/1000,stats:c.PCC.ugStats}}
const a=run('../baseline-2.0.26/calc.js'),b=run('calc.js');assert.deepStrictEqual(b.out,a.out);
console.log(JSON.stringify({comparisons:a.out.length,before:{wallMs:a.wall,cpuMs:a.cpu,stats:a.stats},after:{wallMs:b.wall,cpuMs:b.cpu,stats:b.stats}}));
