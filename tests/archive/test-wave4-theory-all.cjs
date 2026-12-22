const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const here=__dirname, base=path.join(here,'..','baseline-2.0.26');
const data={};for(const n of ['bloc','moves','farm','story','wild','rewards','species','ug','boss','xp','taste','evo','live'])data[n]=JSON.parse(fs.readFileSync(path.join(here,'data',n+'.json')));
const raw=JSON.parse(fs.readFileSync(path.join(here,'..','save','save-real.json')));
function load(dir){const c={console,Date:class extends Date{static now(){return 1000}}};c.self=c;vm.createContext(c);
 // Resolve hot intrinsics once per sandbox, using each realm's own bindings.
 vm.runInContext('const {Math,Number,Array,Object,Map,Set,JSON,String,Uint8Array,Int32Array,Float64Array}=globalThis;',c);
 for(const f of ['core.js','calc.js','compute.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c,{filename:dir+'/'+f});c.PCJ.setData(structuredClone(data));return c}
const before=load(base),after=load(here);const ids=Object.keys(data.species.sp).map(Number), save=after.PCP.slim(raw);
for(const bid of shard210(data.boss.bosses)){const job={k:'theo',scope:'boss',bid:+bid,size:6,rule:{},ids};const a=before.PCJ.run(job,structuredClone(save),'w4-test'),b=after.PCJ.run(job,structuredClone(save),'w4-test');assert.strictEqual(JSON.stringify(b),JSON.stringify(a),'boss '+bid);process.stdout.write('.');}


function shard210(rows){
 const n=Number(process.argv[3]||1),index=Number(process.argv[2]||0);
 assert(Number.isInteger(n)&&n>=1&&Number.isInteger(index)&&index>=0&&index<n);
 const subset=rows.filter((_,i)=>i%n===index);
 assert(subset.length);console.log('coverage',index,n,subset.length,rows.length);
 return subset;
}
